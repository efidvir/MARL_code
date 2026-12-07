"""Bill of materials for the physical testbed, per configuration.

The testbed is fully conducted (galvanic): no radio radiates.  Microwave
(IP-50) hops run through waveguide-coax transitions, fixed pads and one
programmable attenuator per link.  The 60 GHz (TG) radios are cabled
through their RF ports into a V-band RF mesh: each used sector port feeds a
splitter/combiner, and every possible TG link (the pre-event hub links, the
links on spare sectors and every feasible MARL bridge) has its own
programmable attenuator.  The attenuators set each link's loss from the
geometry, cut the paths to the destroyed sites at the event, and keep every
bridge candidate cabled, so a MARL bridge is a path brought up, not a cable
moved.

Quantities are derived from the topology spec and the validator's bridge
candidates, so they stay in step with the figures.
Run:  python3 bom.py   -> out/hardware.md
"""
import os
from collections import Counter

from topologies import CONFIGS
from validate import analyze

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")


def rf_mesh(r, final_only=False):
    """Every TG path the mesh must carry, the sector ports it uses and their fan-out.

    final_only: cable only the final plan (pre-event links + the chosen bridges) instead of
    every feasible bridge candidate; the radios point their own beams, so the bench need
    not emulate steering towards the other candidates."""
    links = {frozenset(e) for e in r["tg_all"]}
    if final_only:
        links |= {frozenset(b) for b in r["cfg"]["bridges"]}
    else:
        links |= {frozenset((c["a"], c["b"])) for c in r["cands"] if c["feasible"]}
    fan = Counter()
    for e in links:
        a, b = tuple(e)
        fan[r["end_sector"](a, b)] += 1
        fan[r["end_sector"](b, a)] += 1
    return dict(links=sorted(tuple(sorted(e)) for e in links), ports=fan,
                splitters=sum(1 for v in fan.values() if v >= 2))


def counts(cfg, r=None, final_only=False):
    r = r or analyze([k for k, v in CONFIGS.items() if v is cfg or v["name"] == cfg["name"]][0])
    n_sites = len(cfg["sites"])
    n_mw = len(cfg["mw"])
    n_ip = 2 * n_mw
    n_dn = sum(1 for v in cfg["tg_units"].values() if v == "DN")
    n_cn = sum(1 for v in cfg["tg_units"].values() if v == "CN")
    n_tg = n_dn + n_cn
    agents = sum(1 for s in cfg["tg_units"] if s not in cfg["destroyed"])
    endpoints = len({x for _, a, b in cfg["flows"] for x in (a, b)}
                    | {x for a, b in cfg.get("service", []) for x in (a, b)})
    ends = {x for _, a, b in cfg["flows"] for x in (a, b)} | {x for a, b in cfg.get("service", []) for x in (a, b)}
    # a site needs a switch when it has wired kit: IP-50s, an agent PC or a traffic host
    # (a TG-only site such as HUB carries its links on its RF ports and takes PoE power only)
    switches = sum(1 for s in cfg["sites"] if r["ip_units"][s] or s in ends
                   or (s in cfg["tg_units"] and s not in cfg["destroyed"]))
    m = rf_mesh(r, final_only)
    return dict(n_sites=n_sites, n_mw=n_mw, n_ip=n_ip, n_dn=n_dn, n_cn=n_cn, n_tg=n_tg,
                agents=agents, endpoints=endpoints, switches=switches, tg_paths=len(m["links"]),
                tg_ports=len(m["ports"]), splitters=m["splitters"],
                tg_jumpers=2 * len(m["links"]) + m["splitters"])


# (number, group, item, quantity rule, note)
ITEMS = [
    (1, "Microwave", "Ceragon IP-50 radio unit (e.g. IP-50C)", lambda c: c["n_ip"],
     "one per microwave link end"),
    (2, "Microwave", "Waveguide-to-coax transition, IP-50 band", lambda c: c["n_ip"],
     "conducted: replaces the dish"),
    (3, "Microwave", "Fixed attenuator pad, ~30 dB, IP-50 band", lambda c: 2 * c["n_mw"],
     "two per link: receiver protection, nominal hop loss"),
    (4, "Microwave", "Programmable attenuator, 0-95 dB, IP-50 band", lambda c: c["n_mw"],
     "one per link: fades for DPIR, cut at the event"),
    (5, "Microwave", "Low-loss coax jumper, IP-50 band", lambda c: 2 * c["n_mw"], ""),
    (6, "60 GHz", "Siklu TG node (N366/N367 class; A7: 1 x 4-sector + 6 x 2-sector), RF-port build", lambda c: c["n_dn"],
     "the hub and every site that steers (A also the core spur)"),
    (7, "60 GHz", "Siklu TG terminal (T265 class), RF-port build", lambda c: c["n_cn"],
     "shelter / field-hospital pockets"),
    (8, "60 GHz", "V-band programmable attenuator (one per cabled TG link)", lambda c: c["tg_paths"],
     "hub links and the chosen bridges (A, A7) or every feasible bridge (B-D); takes links down at the event"),
    (9, "60 GHz", "V-band splitter / combiner", lambda c: c["splitters"],
     "one per sector port that reaches more than one peer"),
    (10, "60 GHz", "V-band fixed pad (one per used sector port)", lambda c: c["tg_ports"], ""),
    (11, "60 GHz", "V-band waveguide / mm-wave cable jumpers", lambda c: c["tg_jumpers"],
     "two per path + one per splitter"),
    (12, "Power", "PoE injector for TG unit (rating per datasheet)", lambda c: c["n_tg"], ""),
    (13, "Power", "Switched, metered PDU (per-outlet, network-controlled)", lambda c: c["n_sites"],
     "switches CORE and HUB off at t0; energy per site"),
    (14, "Network", "Site router / L3 switch, per-flow policy routing, SFP+", lambda c: c["switches"],
     "every site with wired kit (not the TG-only hub); pins DPIR paths"),
    (15, "Compute", "Edge agent PC per surviving TG site", lambda c: c["agents"],
     "frozen MARL actor, local TG control, logs"),
    (16, "Compute", "Traffic generator / sink host (iperf3, TRex)", lambda c: c["endpoints"],
     "at every flow and service endpoint"),
    (17, "Compute", "Servers: DPIR controller + predictor (GPU); TG E2E controller + NMS", lambda c: 2,
     "the TG controller sits at CORE and is lost with it"),
    (18, "Network", "Out-of-band switch (logging only)", lambda c: 1,
     "never a control path for the radios during the event; on PoC 1 it also carries BENCH-CTL's PDU outlet commands at t0"),
    (19, "Network", "PTP / GNSS time server", lambda c: 1, ""),
    (20, "Power", "-48 VDC supply + distribution for IP-50", lambda c: 1, "lab bench supply"),
    (21, "Cabling", "SFP+ 10G modules / LC fibre patch cords", lambda c: f"{2 * c['n_tg']} / {c['n_tg']}",
     "TG data uplinks"),
    (22, "Cabling", "Cat6A cables (PoE + data), approx.",
     lambda c: c["n_ip"] + c["n_tg"] + 2 * c["agents"] + c["endpoints"] + c["switches"], ""),
    (23, "Test", "Microwave + V-band power meters (calibration)", lambda c: 1, "one set"),
]


def table():
    keys = list(CONFIGS)
    # the selected options cable only their final plan (the radios point their own beams);
    # the others are sized for every feasible bridge candidate
    cs = {k: counts(CONFIGS[k], analyze(k), CONFIGS[k].get("bench_final_only", False)) for k in keys}
    rows = [(n, group, item, [rule(cs[k]) for k in keys], note) for n, group, item, rule, note in ITEMS]
    # A7 is built as PoC 1 (fixed pads, no programmable attenuators, no J7204B): its cells say where PoC 1 differs
    if "A7" in keys:
        i = keys.index("A7")
        import bench_spec as BS                        # PoC 1's fixed pads and IF cables, from its bench design
        b1 = BS.Bench(BS.poc1_design())
        st = [v for v in b1.pads.values() if v["chain"] == "if"]
        n_spl = len(b1.split) * b1.tiles
        poc1 = {4: 0, 5: cs["A7"]["n_mw"], 8: 0,      # row 5: one SMA cable per hop between the two pad stacks
                10: f"{sum(len(v['parts']) for v in st)} BW-S pads in {len(st)} stacks",
                11: f"{b1.count('RF')} SMA, one per tile path + {n_spl} splitter S"}
        if b1.data_sw:                                 # PoC 1 data network (owner, 2026-12-07): Ethernet only, 2 x IP-50FX
            cat6 = sum(1 for c in b1.cables if c["pn"].startswith("STP6X"))
            poc1.update({12: f"{len(b1.inj)}, one per node, PoE + data on ETH1",
                         14: f"{len(b1.data_sw)} Ceragon IP-50FX200, L2 VLANs",
                         21: "0 / 0, no optics", 22: f"{cat6}"})
        rows = [(n, g, it, [f"{v} (PoC 1: {poc1[n]})" if j == i and n in poc1 else v for j, v in enumerate(q)], nt)
                for n, g, it, q, nt in rows]
    return keys, cs, rows


def main():
    keys, cs, rows = table()
    head = ("| # | Group | Item | " + " | ".join(f"{k} ({CONFIGS[k]['ip50']}+{CONFIGS[k]['tg']})" for k in keys)
            + " | Note |")
    lines = ["# Testbed hardware (generated by bom.py)", "",
             "Fully conducted (galvanic) bench: no radio radiates. Quantities follow the topology spec and",
             "the validator's bridge candidates.", "", head, "|" + "---|" * (len(keys) + 4)]
    for n, group, item, q, note in rows:
        lines.append(f"| {n} | {group} | {item} | " + " | ".join(str(x) for x in q) + f" | {note} |")
    lines += ["", "A7 is built as PoC 1 (bench_spec.py, out/poc1_parts_list.md), which supersedes its column here: no",
              "programmable attenuators (rows 4 and 8 are 0 for PoC 1, row 5 is one SMA cable per hop, no J7204B, and rows",
              "10-11 count PoC 1's fixed pads and one IF cable per tile path: the 'PoC 1:' figures in the A7 column); every IF",
              "tile path has a fixed BW-S pad stack, and each IP-50 hop is a fixed 70 dB chain (2 x SA18S10W-30 + BW-S10W2+,",
              "one SMA cable). PoC 1 puts the IP-50 hops in the rack, one 3U slot per hop (a 1U StarTech ADJSHELFHDV 4-post",
              "vented shelf with the hop's two radios and its chain), and row 20 is its -48 V rectifier and fuse panel in the",
              "rack (DC-RECT2, DC-DIST2), not a bench supply. Its data network is Ethernet only (owner, 2026-12-07): two",
              "Ceragon IP-50FX200 aggregators split by site (no link between them, L2 VLANs, the agent PCs route) on that -48 V",
              "supply instead of row 14's routers; no SFP optics or fibre (row 21), Cat6A and DACs only; every node on its own",
              "PoE injector carrying its data on ETH1 (row 12)."]
    lines += ["", "## V-band RF mesh per option", ""]
    for k in keys:
        fo = CONFIGS[k].get("bench_final_only", False)
        m = rf_mesh(analyze(k), fo)
        lines.append(f"- **{k}**{' (final plan only)' if fo else ''}: {len(m['links'])} paths "
                     f"({', '.join('–'.join(e) for e in m['links'])}); "
                     f"{len(m['ports'])} sector ports, {m['splitters']} with a splitter.")
    lines += ["", "A and A7 (the selected option and its version on the delivered N367 kit) cable only their",
              "final plan: the pre-event TG links plus the chosen bridges. B, C and D are sized for every",
              "feasible bridge candidate.",
              "", "How the bench emulates the radio layer: each programmable attenuator holds its path at the",
              "loss the geometry gives (the figures' link budget); at t0 the PDUs switch CORE and HUB off, which",
              "takes every path to them down (attenuators drop only links between survivors); a MARL bridge is a cabled candidate path that",
              "the engaged site brings up; on the PoC 1 bench fixed pads hold each path at the model loss, the PDUs",
              "switch the dead devices off at t0, and a bridge is held down with Terragraph ignition until MARL engages it.",
              "Confirm with Siklu that the TG units are available with RF test",
              "ports, and the port type (waveguide or connector) the V-band parts must match."]
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "hardware.md"), "w") as fh:
        fh.write("\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()

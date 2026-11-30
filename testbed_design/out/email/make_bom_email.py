"""Simplified PoC 1 bill of materials for email, condensed from out/poc1_parts_list.csv and the guide's G lines.

Writes poc1_bom_email.txt (email body) and poc1_bom_simple.csv (same lines, for a spreadsheet). One line per thing to
buy or confirm; pads are totalled per part number; on-hand devices are listed apart. TBC = confirm before ordering.
"""
import csv
import os

HERE = os.path.dirname(os.path.abspath(__file__))

# (qty, item, part number, maker, note); note "TBC ..." marks a line to confirm before ordering
SECTIONS = [
    ("On hand in the lab (no purchase; please confirm)", [
        ("2", "Spider box 1U (2 N367 nodes, 2 sectors each), lab label GTS003", "-", "Siklu", ""),
        ("1", "Spider box 1U (1 N367 node, 4 sectors: the hub), lab label GTST002B", "-", "Siklu", ""),
        ("1", "Spider box 1U (2 N367 nodes, 2 sectors each, assumed), lab label GTST003", "-", "Siklu", "TBC"),
        ("8", "IP-50CX radio", "IP-50CX", "Ceragon", "TBC: frequency band"),
        ("6", "MARL agent PC (mini PC, 2 x 1G NIC)", "lab PC", "-", ""),
        ("6", "Traffic host, 1U server with 10G SFP+ NIC, with rails", "lab server", "-", ""),
        ("2", "Rack server: E2E controller (1U), DPIR planner (2U), with rails", "lab servers", "-", ""),
        ("1", "Bench controller PC + monitor + keyboard/mouse", "lab PC", "-", ""),
        ("1", "18 GHz power sensor", "NRP18S", "R&S", ""),
        ("1", "Spectrum analyser", "FPL1026", "R&S", ""),
    ]),
    ("RF / IF (splitters, fixed pads, SMA cables)", [
        ("8", "2-way splitter 2-18 GHz", "ZN2PD-02183-S+", "Mini-Circuits", ""),
        ("9", "Fixed pad 1 dB, SMA M-F, DC-18 GHz 2 W", "BW-S1W2+", "Mini-Circuits", ""),
        ("4", "Fixed pad 2 dB", "BW-S2W2+", "Mini-Circuits", "port-check kit only"),
        ("13", "Fixed pad 3 dB", "BW-S3W2+", "Mini-Circuits", ""),
        ("5", "Fixed pad 4 dB", "BW-S4W2+", "Mini-Circuits", ""),
        ("9", "Fixed pad 5 dB", "BW-S5W2+", "Mini-Circuits", ""),
        ("5", "Fixed pad 7 dB", "BW-S7W2+", "Mini-Circuits", ""),
        ("9", "Fixed pad 8 dB", "BW-S8W2+", "Mini-Circuits", ""),
        ("9", "Fixed pad 10 dB", "BW-S10W2+", "Mini-Circuits", "5 of them in the IP-50 chains"),
        ("5", "Fixed pad 12 dB", "BW-S12W2+", "Mini-Circuits", ""),
        ("18", "Fixed pad 20 dB", "BW-S20W2+", "Mini-Circuits", ""),
        ("22", "Fixed pad 30 dB", "BW-S30W2+", "Mini-Circuits", ""),
        ("4", "SMA cable 18 GHz, 0.30 m", "CBL-1FT-SMSM+", "Mini-Circuits", "IP-50 chains"),
        ("20", "SMA cable 18 GHz, 0.91 m", "CBL-3FT-SMSM+", "Mini-Circuits", ""),
        ("16", "SMA cable 18 GHz, 1.22 m", "CBL-4FT-SMSM+", "Mini-Circuits", ""),
        ("8", "SMA cable 18 GHz, 1.52 m", "CBL-5FT-SMSM+", "Mini-Circuits", "TBC: catalogue length"),
        ("3", "50-ohm SMA load", "ANNE-50+", "Mini-Circuits", "1 + 2 spare"),
        ("1", "N-female to SMA-female adapter (power sensor)", "NF-SF50+", "Mini-Circuits", ""),
    ]),
    ("IP-50 radio chain (bench table, 4 hops, 70 dB fixed per hop)", [
        ("8", "Waveguide-to-SMA transition, WR-62, 12.4-18 GHz", "PEWCA1003", "Pasternack", "TBC: band and flange"),
        ("9", "Fixed pad 30 dB 10 W, DC-18 GHz", "SA18S10W-30", "Fairview", "8 + 1 spare"),
        ("40", "WR-62 flange screws #4-40 with lock washers", "-", "-", "TBC: per the transition datasheet; 32 + 8 spare"),
        ("8", "WR-62 flange gasket", "-", "-", "TBC: only if the radio flange needs one"),
    ]),
    ("AC power", [
        ("3", "Rack PDU 1U, 16 A, 12 x C13, switched per outlet, IEC 60309 16 A cord", "PX3-5260R class", "Raritan", "TBC: model"),
        ("1", "Bench-table mains strip, 6 x C13, C20 inlet 16 A, on/off switch", "-", "-", "TBC: lab-supplied?"),
        ("1", "Power cord IEC 60309 16 A to C19, 3 m (for the strip)", "-", "-", "TBC"),
        ("6", "Power lead C14 to C13, 1.83 m", "P004-006", "Eaton Tripp Lite", ""),
        ("12", "Power lead C14 to C13, 3.05 m", "P004-010", "Eaton Tripp Lite", ""),
        ("1", "Power lead C14 to C13, 4.57 m", "P004-015", "Eaton Tripp Lite", ""),
        ("2", "Power lead C14 to C5, 1.83 m", "P014-006", "Eaton Tripp Lite", ""),
        ("5", "Power lead C14 to C5, 3.05 m", "P014-010", "Eaton Tripp Lite", ""),
        ("1", "Floor cable protector, about 1.5 m", "-", "-", "TBC"),
    ]),
    ("DC power", [
        ("2", "Rectifier shelf 1U", "RCP-1UI", "Mean Well", "one for +48 V (nodes), one for -48 V (radios)"),
        ("3", "Rectifier module 48 V 1 kW", "RCP-1000-48", "Mean Well", "2 for the nodes, 1 for the radios"),
        ("1", "DC distribution, 10 breakers of 5 A or less", "DCD1M", "Eaton", "TBC: suffix"),
        ("1", "-48 V fuse panel 1U, 2 buses x 5 GMT positions", "N250110-N-0803", "Westell", "TBC"),
        ("8", "GMT fuse 3 A", "GMT 3 A", "Bussmann / Littelfuse", "TBC: rating; 6 + 2 spare"),
        ("1", "Fuse-panel bus A-B strap, 2 x 10 AWG with ring lugs", "-", "-", "TBC: not needed if the panel ships strapped"),
        ("1", "Bag of 10 passive DC/PoE adaptors (6 used, 4 spare)", "EH-PoE-DC-Adaptor-10", "Siklu", ""),
        ("1", "AC PoE injector 60 W, 10G (hub node)", "AX-IN-10G-60W-AC-PoE-xx", "Siklu", "plug per region"),
        ("2", "Isolated 48 V AC/DC supply, 100 W or more, floating output", "-", "-", "TBC: for the 2 radios switched off at t0"),
        ("2", "DC barrel plug to screw-terminal adaptor (for those supplies)", "-", "-", "TBC"),
        ("8", "IP-50 DC power cable / connector", "-", "Ceragon", "TBC: may ship with the radios"),
        ("5", "4-pole pluggable screw-terminal plug with flange (Spider-box DC header)", "MSTB 2.5/4-STF-5.08 class", "Phoenix Contact", "TBC: pitch; 4 + 1 spare; skip if the lab has them"),
        ("2", "DC cable 2 x 18 AWG, 100 ft spool (47 m needed)", "8461", "Belden", ""),
        ("80", "Wire ferrule for 18 AWG", "3200519", "Phoenix Contact", ""),
        ("2", "DC bus link 2 x 10 AWG with ring lugs (2.5 m in all)", "-", "-", "TBC"),
    ]),
    ("Earthing", [
        ("1", "Rack grounding kit (earth bar, lugs, star washers, bonding screws)", "-", "rack vendor", "TBC"),
        ("1", "Bench-table earth bar, 9 x M6 studs", "-", "-", "TBC"),
        ("13 m", "Green/yellow earth cable 6 mm2 (10 AWG)", "-", "-", "TBC"),
        ("11 m", "Green/yellow earth cable 2.5 mm2 (14 AWG)", "-", "-", "TBC"),
        ("22", "Insulated ring lug 6 mm2, M6", "-", "-", "TBC: stud size"),
        ("18", "Insulated ring lug 2.5 mm2", "-", "-", "TBC: radio ground-screw size"),
    ]),
    ("Network", [
        ("1", "Data switch, 24 x SFP+ + 4 x SFP28", "M4350-24F4V (XSM4328FV)", "Netgear", ""),
        ("1", "Management switch, 24 x 1G PoE+ + 2 x 1G + 4 x SFP+", "M4250-26G4XF-PoE+ (GSM4230PX)", "Netgear", ""),
        ("6", "1000BASE-T copper SFP", "AGM734-10000S", "Netgear", "TBC: switch compatibility"),
        ("14", "SFP+ SR optic, switch side", "AXM761-10000S", "Netgear", ""),
        ("6", "SFP+ SR optic, node side", "AX-SFP+10G-MM", "Siklu", ""),
        ("8", "SFP+ SR optic, traffic-host side", "-", "-", "TBC: to match the host NICs"),
        ("8", "SFP+ DAC cable 3 m", "AXC763-10000S", "Netgear", ""),
        ("1", "OM4 LC-LC duplex fibre 2 m", "FZ2ERLNLNSNM002", "Panduit", ""),
        ("5", "OM4 LC-LC duplex fibre 3 m", "FZ2ERLNLNSNM003", "Panduit", ""),
        ("6", "OM4 LC-LC duplex fibre 5 m", "FZ2ERLNLNSNM005", "Panduit", ""),
        ("2", "OM4 LC-LC duplex fibre 7 m", "FZ2ERLNLNSNM007", "Panduit", ""),
        ("3", "Cat6A S/FTP patch cord 1 m", "STP6X1MBU", "Panduit", ""),
        ("18", "Cat6A S/FTP patch cord 2 m", "STP6X2MBU", "Panduit", ""),
        ("10", "Cat6A S/FTP patch cord 3 m", "STP6X3MBU", "Panduit", ""),
        ("1", "Cat6A S/FTP patch cord 7 m", "STP6X7MBU", "Panduit", ""),
        ("1", "Video cable DisplayPort / HDMI 1.8 m (bench PC to monitor)", "-", "-", "TBC"),
    ]),
    ("Rack", [
        ("1", "19-inch 4-post rack, 42U (28U used)", "4POSTRACK42", "StarTech", ""),
        ("3", "1U vented shelf, 254 mm deep", "CABSHELFV1U", "StarTech", ""),
        ("7 pairs", "1U adjustable rails 420-1054 mm", "UNIRAILS1U", "StarTech", ""),
        ("2", "Pack of 50 M6 cage nut + screw + washer sets", "CABSCREWM6 (or equal)", "StarTech", ""),
        ("1", "Horizontal cable manager", "NCMHF1", "Panduit", ""),
        ("2", "Blanking panels, pack of 10", "AR8136BLK", "APC", ""),
        ("4", "Cable lacing bar, 19-inch, rear posts", "-", "-", "TBC"),
        ("1", "Rack-to-table cable bridge: wire-basket tray about 300 mm x 150 mm, divider, 2 brackets", "-", "-", "TBC"),
    ]),
    ("GNSS timing (only if the Spider boxes take an external GNSS feed)", [
        ("1", "GNSS antenna", "101898-00", "Protempis", "TBC"),
        ("1", "GNSS 1 x 8 splitter", "RMALDCBS1X8", "GPS Networking", "TBC"),
        ("1", "GNSS antenna lead LMR-400, N connectors, roof to room", "-", "-", "TBC: length to site"),
        ("1", "GNSS surge arrestor, DC pass, N-female, ground lug", "PolyPhaser / Times class", "-", "TBC"),
        ("1", "LMR-240 N jumper 3 m (arrestor to splitter)", "-", "-", "TBC"),
        ("3", "RG-316 SMA jumper 2 m (splitter to node)", "-", "-", "TBC"),
        ("4", "RG-316 SMA jumper 2.5 m (splitter to node)", "-", "-", "TBC"),
    ]),
    ("Consumables", [
        ("250", "Hook-and-loop cable straps 20 x 200 mm (no zip ties on coax or fibre)", "ONE-WRAP (or equal)", "VELCRO", ""),
        ("368", "Self-laminating cable ID labels, 2 per cable (2 cartridges)", "M21-750-427", "Brady", "TBC: count"),
        ("52", "Heat-shrink conductor markers, red (+48 V) and blue (-48 V)", "-", "-", "TBC"),
        ("20", "LC dust caps (spare)", "-", "-", "TBC"),
        ("1 roll", "PVC insulating tape 19 mm", "-", "-", ""),
        ("18", "Yellow flag labels '48 V PoE - NOT ETHERNET'", "-", "-", ""),
    ]),
    ("Tools", [
        ("2", "SMA torque wrench 8 in-lb (0.9 N m), 5/16 in", "ST-SMA3", "Fairview", ""),
        ("2", "SMA 5/16 in open-end backing wrench", "-", "-", "TBC"),
        ("1", "LC one-click fibre cleaner", "-", "-", "TBC"),
        ("2", "ESD wrist strap", "-", "-", ""),
        ("2", "Cage-nut insertion tool", "-", "-", ""),
        ("1", "Torque screwdriver 0.5-5 N m", "-", "-", ""),
        ("1", "Torque wrench 2-25 N m with 10 and 13 mm sockets", "-", "-", ""),
        ("1", "Ferrule crimper 0.25-6 mm2", "CRIMPFOX 6 (1212034)", "Phoenix Contact", ""),
        ("1", "Insulated ring-lug ratchet crimper, 10 AWG", "-", "-", "or order the lugs pre-crimped"),
        ("1", "Wire stripper for 18 and 10 AWG", "-", "-", ""),
        ("1", "Heat gun", "-", "-", ""),
        ("1", "GMT fuse puller", "-", "-", ""),
        ("1", "Digital multimeter, CAT III", "-", "-", ""),
        ("1", "Label printer", "BMP21-PLUS (or on hand)", "Brady", ""),
    ]),
]

# total of the BW-S pads, checked against the parts list's order totals (108)
GNSS_NO = next(i for i, (t, _) in enumerate(SECTIONS, 1) if t.startswith("GNSS"))
PADS = sum(int(q) for _, rows in SECTIONS for q, item, pn, *_ in rows if pn.startswith("BW-S"))
assert PADS == 108, PADS


def line(q, item, pn, mk, note):
    part = " ".join(x for x in (mk if mk != "-" else "", pn if pn != "-" else "") if x)
    # a bare count reads "8 x item"; a quantity with a unit ("13 m", "7 pairs", "1 roll") reads "13 m of item"
    s = f"- {q} x {item}" if q.replace(" + ", "").isdigit() else f"- {q} of {item if item[1:2].isupper() else item[0].lower() + item[1:]}"
    if part:
        s += f": {part}"
    if note:
        s += f" ({note})"
    return s


body = [
    "Subject: PoC 1 (splitter bench) - bill of materials, simplified",
    "",
    "Hi all,",
    "",
    "Below is the simplified bill of materials for PoC 1, the conducted Spider-box bench. It is condensed from the "
    "parts list in the installation guide (111 lines). The fixed pads are totalled per part number, and on-hand "
    "devices are listed first.",
    "",
    "- Quantities include spares.",
    "- \"TBC\" = part number, rating or quantity to confirm before ordering.",
    "- Please mark anything we already have; I will order the rest.",
    "- The same list is attached as a spreadsheet (CSV).",
    "",
]
for i, (title, rows) in enumerate(SECTIONS, 1):
    body.append(f"{i}. {title}")
    body += [line(*r) for r in rows]
    if title.startswith("RF / IF"):
        body.append(f"  (Fixed pads: {PADS} in all, including spares and a 20-pad port-check kit; values may change "
                    "after the port check.)")
    if title.startswith("IP-50"):
        body.append("  (Each hop also uses one 10 dB pad and one 0.30 m SMA cable from section 2. If the radios "
                    "turn out to be 18-26.5 GHz, e.g. 23 GHz, the transitions and pads change to PEWCA1018, "
                    "FMAT4009-30 and a 2.92 mm 10 dB pad.)")
    body.append("")
body += [
    "Please confirm before we order:",
    "1. The IP-50CX frequency band (it decides the waveguide transitions and pads).",
    f"2. Whether the Spider boxes need an external GNSS feed (section {GNSS_NO} is only bought if they do).",
    "3. The PDU model, and which of the above the lab already has.",
    "4. Whether the BW-S and SA18S10W-30 pad bodies have 5/16 in wrench flats (decides the backing wrenches).",
    "",
    "Thanks,",
]
with open(os.path.join(HERE, "poc1_bom_email.txt"), "w") as f:
    f.write("\n".join(body) + "\n")

with open(os.path.join(HERE, "poc1_bom_simple.csv"), "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["Section", "Qty", "Item", "Part number", "Manufacturer", "Note"])
    for title, rows in SECTIONS:
        for r in rows:
            w.writerow([title, *r])
print("ok", PADS, sum(len(r) for _, r in SECTIONS), "lines")

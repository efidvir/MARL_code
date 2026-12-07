"""Simplified PoC 1 bill of materials for email, condensed from out/poc1_parts_list.csv and the guide's G lines.

Writes poc1_bom_email.txt (email body) and poc1_bom_simple.csv (one row per part number, for ordering). In the email,
rows of one product family (pads, SMA cables, power leads, fibres, patch cords, ...) are merged into one line.
Also writes poc1_ceragon_pn_worksheet.csv (the same rows, numbered, with empty Ceragon part-number columns for the
translation), so it cannot drift from the BOM.
Deliberate differences from the parts list: line 4 (GTSTU022/23, not used) is dropped; the guide's G6 flange screws
and G7 gaskets are added; the 50-ohm loads sit with the GNSS kit (their only use); the lug crimper covers the 1.5 and
2.5 mm2 lugs too. Every quantity that is in the parts list is quoted as the parts list has it (the 6 mm2 ring lugs:
25 = 22 + 3 spare). Since 2026-12-07 the data network is Ethernet only (two Ceragon IP-50FX200, no SFP optics) and
every node is on its own PoE injector.
"""
import csv
import os

HERE = os.path.dirname(os.path.abspath(__file__))


def R(q, item, pn="-", mk="-", note="", grp=None, csv_only=False):
    return dict(q=q, item=item, pn=pn, mk=mk, note=note, grp=grp, csv_only=csv_only)


# merged email lines: key -> (header, note after the list); members carry grp=(key, short label)
GROUPS = {
    "spider": ("Spider box 1U, Siklu (7 N367 nodes in all)", ""),
    "pads": ("Fixed pad, SMA male-female, DC-18 GHz, 2 W, Mini-Circuits BW-S<dB>W2+ (e.g. BW-S1W2+ = 1 dB)",
             "includes 20 tuning pads, 4 each of 1, 2, 3, 5 and 10 dB, used to trim the links during commissioning; "
             "5 of the 10 dB pads go in the IP-50 chains, section {IP50}"),
    "sma": ("SMA cable 18 GHz, Mini-Circuits", "TBC: catalogue lengths of the 1.22 m and 1.52 m cables"),
    "c13": ("Power lead C14 to C13, Eaton Tripp Lite", ""),
    "c5": ("Power lead C14 to C5, Eaton Tripp Lite", ""),
    "cat6": ("Cat6A S/FTP patch cord, Panduit", ""),
    "earthcable": ("Green/yellow earth cable", "TBC"),
    "lug": ("Insulated ring lug", "TBC: stud and screw sizes; the 6 mm2 lugs also make up the DC bus links and strap"),
    "gmt": ("GMT fuse for the -48 V panel, Bussmann or Littelfuse", "TBC: ratings"),
    "rg316": ("RG-316 SMA jumper, splitter to node", "TBC"),
}

SECTIONS = [
    ("On hand in the lab (no purchase; please confirm)", "", [
        R("2", "Spider box, 2 N367 nodes x 2 sectors", "GTS003 (lab label)", "Siklu", grp=("spider", "GTS003")),
        R("1", "Spider box, 1 N367 node x 4 sectors (hub)", "GTST002B (lab label)", "Siklu",
          grp=("spider", "GTST002B (hub)")),
        R("1", "Spider box, 2 N367 nodes x 2 sectors (assumed)", "GTST003 (lab label)", "Siklu",
          "sector layout assumed", grp=("spider", "GTST003 (sector layout assumed)")),
        R("8", "IP-50CX radio", "IP-50CX", "Ceragon", "TBC: frequency band"),
        R("6", "MARL agent PC (mini PC, 2 x 1G NIC)"),
        R("6", "Traffic host, 1U server with 10G SFP+ NIC, with rails"),
        R("2", "Rack server with rails, for the E2E controller (1U) and the DPIR planner (2U)"),
        R("1", "Bench controller PC with monitor, keyboard and mouse"),
    ]),
    ("Test equipment (please confirm the lab has these; otherwise borrow or order)", "", [
        R("1", "18 GHz power sensor", "NRP18S", "R&S"),
        R("1", "Spectrum analyser", "FPL1026", "R&S"),
        R("1", "N-female to SMA-female adapter for the power sensor", "NF-SF50+", "Mini-Circuits"),
    ]),
    ("RF / IF (splitters, fixed pads, SMA cables)", "", [
        R("8", "2-way splitter 2-18 GHz", "ZN2PD-02183-S+", "Mini-Circuits"),
        R("9", "Fixed pad 1 dB, SMA M-F, DC-18 GHz 2 W", "BW-S1W2+", "Mini-Circuits", grp=("pads", "1 dB")),
        R("4", "Fixed pad 2 dB (tuning pads only)", "BW-S2W2+", "Mini-Circuits", grp=("pads", "2 dB")),
        R("13", "Fixed pad 3 dB", "BW-S3W2+", "Mini-Circuits", grp=("pads", "3 dB")),
        R("5", "Fixed pad 4 dB", "BW-S4W2+", "Mini-Circuits", grp=("pads", "4 dB")),
        R("9", "Fixed pad 5 dB", "BW-S5W2+", "Mini-Circuits", grp=("pads", "5 dB")),
        R("5", "Fixed pad 7 dB", "BW-S7W2+", "Mini-Circuits", grp=("pads", "7 dB")),
        R("9", "Fixed pad 8 dB", "BW-S8W2+", "Mini-Circuits", grp=("pads", "8 dB")),
        R("9", "Fixed pad 10 dB (5 in the IP-50 chains)", "BW-S10W2+", "Mini-Circuits", grp=("pads", "10 dB")),
        R("5", "Fixed pad 12 dB", "BW-S12W2+", "Mini-Circuits", grp=("pads", "12 dB")),
        R("18", "Fixed pad 20 dB", "BW-S20W2+", "Mini-Circuits", grp=("pads", "20 dB")),
        R("22", "Fixed pad 30 dB", "BW-S30W2+", "Mini-Circuits", grp=("pads", "30 dB")),
        R("4", "SMA cable 18 GHz, 0.30 m (IP-50 chains)", "CBL-1FT-SMSM+", "Mini-Circuits",
          grp=("sma", "0.30 m (CBL-1FT-SMSM+)")),
        R("20", "SMA cable 18 GHz, 0.91 m", "CBL-3FT-SMSM+", "Mini-Circuits", grp=("sma", "0.91 m (CBL-3FT-SMSM+)")),
        R("16", "SMA cable 18 GHz, 1.22 m", "CBL-4FT-SMSM+", "Mini-Circuits", "TBC: catalogue length",
          grp=("sma", "1.22 m (CBL-4FT-SMSM+)")),
        R("8", "SMA cable 18 GHz, 1.52 m", "CBL-5FT-SMSM+", "Mini-Circuits", "TBC: catalogue length",
          grp=("sma", "1.52 m (CBL-5FT-SMSM+)")),
    ]),
    ("IP-50 radio chain (in the rack: one shelf per radio link, 4 radio links, 70 dB fixed loss each)",
     "Each link also uses one 10 dB pad and one 0.30 m SMA cable from section {RF}. If the radios turn out to be "
     "18-26.5 GHz (e.g. 23 GHz), the transitions become Pasternack PEWCA1018 (WR-42), the 30 dB pads Fairview "
     "FMAT4009-30, and the 5 x 10 dB pads and 4 x 0.30 m cables become 2.92 mm (DC-40 GHz) parts; the flange "
     "screws and gaskets then follow the WR-42 flange.", [
        R("8", "Waveguide-to-SMA transition, WR-62, 12.4-18 GHz, right-angle", "PEWCA1003", "Pasternack",
          "TBC: band and flange"),
        R("9", "Fixed pad 30 dB, 10 W, DC-18 GHz", "SA18S10W-30", "Fairview", "8 + 1 spare"),
        R("40", "WR-62 flange screws #4-40 with lock washers", note="32 + 8 spare; TBC: length per the transition "
          "datasheet"),
        R("8", "WR-62 flange gasket", note="TBC: only if the radio flange needs one"),
        R("-", "Alternative set if the radios are 18-26.5 GHz (e.g. 23 GHz): replaces the transitions, the 30 dB pads, "
          "the 5 IP-50 10 dB pads and the 4 x 0.30 m SMA cables", "PEWCA1018 / FMAT4009-30 / 2.92 mm 10 dB pad / "
          "2.92 mm cable", "Pasternack / Fairview / -", "do not order unless the band is 18-26.5 GHz", csv_only=True),
    ]),
    ("AC power", "", [
        R("3", "Rack PDU 1U, 16 A, 12 x C13, switched per outlet, with IEC 60309 16 A cord", "PX3-5260R or equivalent",
          "Raritan", "TBC: model"),
        R("1", "Bench-table mains strip, 6 x C13, C20 inlet 16 A, on/off switch", note="TBC: the lab may have one"),
        R("1", "Power cord IEC 60309 16 A to C19, 3 m, for the strip", note="TBC"),
        R("6", "Power lead C14 to C13, 1.83 m", "P004-006", "Eaton Tripp Lite", grp=("c13", "1.83 m (P004-006)")),
        R("12", "Power lead C14 to C13, 3.05 m", "P004-010", "Eaton Tripp Lite", grp=("c13", "3.05 m (P004-010)")),
        R("5", "Power lead C14 to C5, 1.83 m", "P014-006", "Eaton Tripp Lite", grp=("c5", "1.83 m (P014-006)")),
        R("8", "Power lead C14 to C5, 3.05 m", "P014-010", "Eaton Tripp Lite", grp=("c5", "3.05 m (P014-010)")),
        R("1", "Floor cable protector, about 1.5 m", note="TBC"),
    ]),
    ("DC power", "", [
        R("2", "Rectifier shelf 1U", "RCP-1UI", "Mean Well", "one for +48 V (the Spider-box DC inputs: fans and Raspberry Pi), "
          "one for -48 V (the radios and the two data switches)"),
        R("3", "Rectifier module 48 V, 1 kW", "RCP-1000-48", "Mean Well", "2 for the +48 V shelf, 1 for the -48 V shelf"),
        R("1", "DC distribution, 10 breakers of 5 A or less", "DCD1M", "Eaton", "TBC: suffix; 4 used (Spider-box DC inputs), 6 "
          "spare"),
        R("1", "-48 V fuse panel 1U, 2 buses x 5 GMT positions", "N250110-N-0803", "Westell", "TBC; F1-F6 radios, F7-F8 data "
          "switches, F9-F10 spare"),
        R("8", "GMT fuse 3 A, for the radios", "-", "Bussmann or Littelfuse", "6 + 2 spare; TBC: rating",
          grp=("gmt", "3 A for the radios (6 + 2 spare)")),
        R("3", "GMT fuse 7.5 A, for the data switches", "-", "Bussmann or Littelfuse", "2 + 1 spare; TBC: rating per the "
          "IP-50FX installation guide", grp=("gmt", "7.5 A for the two data switches (2 + 1 spare)")),
        R("7", "AC PoE injector 60 W, 10G, one per node (power and data on the node's ETH1)", "AX-IN-10G-60W-AC-PoE-xx", "Siklu",
          "Ceragon VPSU102 = -IL; the lab had 37 VPSU102 in stock, so maybe on hand; TBC: xx = our mains-plug code"),
        R("2", "Isolated 48 V AC/DC supply, 100 W or more, floating output, one each for 2 of the IP-50 radios (desktop "
          "brick, on the rack shelf beside its radio)", note="TBC: part number"),
        R("2", "DC barrel plug to screw-terminal adaptor, to match the output plug of those isolated supplies",
          note="TBC"),
        R("8", "IP-50 DC power cable / connector", mk="Ceragon", note="TBC: may ship with the radios"),
        R("5", "4-pole pluggable screw-terminal plug with flange, for the Spider-box DC header",
          "MSTB 2.5/4-STF-5.08 or equivalent", "Phoenix Contact", "4 + 1 spare; TBC: pitch; skip if the lab has them"),
        R("1", "DC cable 2 x 18 AWG, 100 ft spool (24.8 m needed)", "8461", "Belden",
          "TBC: a second spool if the runs come out longer at the dry fit"),
        R("56", "Wire ferrule for 18 AWG", "3200519", "Phoenix Contact"),
        R("5 m", "DC cable 2 x 16 AWG (1.5 mm2), stranded, for the two data-switch -48 V feeds", note="TBC: part"),
        R("8", "Wire ferrule for 16 AWG (1.5 mm2)", "AI 1.5-8 class", "Phoenix Contact", "TBC: part"),
        R("6", "Insulated ring lug 1.5 mm2, for the data-switch DC inputs", note="4 + 2 spare; TBC: stud size; skip if the "
          "switch ships a DC plug"),
        R("2", "IP-50FX DC input plug / power cable", mk="Ceragon", note="TBC: may ship with the switches"),
        R("2", "DC bus link, rectifier to distribution, made on site from 2 x 10 AWG (6 mm2) cable, 2.5 m in all",
          note="TBC: cable type; lugs in section {EARTH}"),
        R("1", "Fuse-panel bus A-B strap (both poles): vendor strap kit, or made on site from 10 AWG cable and lugs",
          note="TBC: not needed if the panel ships strapped"),
    ]),
    ("Earthing", "", [
        R("1", "Rack grounding kit (earth bar, lugs, star washers, bonding screws)",
          note="TBC: from the rack vendor (StarTech) or equivalent"),
        R("1", "Vertical rack earth bar, tinned copper, about 1.8 m (1.72 m fitted), 14 or more M6 studs, for the "
          "rack's left rear post (replaces the grounding kit's small bar: a stud beside each IP-50 radio's shelf and each data "
          "switch)", note="TBC"),
        R("11 m", "Green/yellow earth cable 6 mm2 (10 AWG)", note="TBC", grp=("earthcable", "6 mm2 (10 AWG)")),
        R("13 m", "Green/yellow earth cable 2.5 mm2 (14 AWG)", note="TBC", grp=("earthcable", "2.5 mm2 (14 AWG)")),
        R("25", "Insulated ring lug 6 mm2, M6 hole", note="22 + 3 spare; TBC: stud size",
          grp=("lug", "6 mm2, M6 hole (22 + 3 spare)")),
        R("18", "Insulated ring lug 2.5 mm2", note="TBC: radio ground-screw size",
          grp=("lug", "2.5 mm2 (for the radio ground screws and the rack earth bar studs)")),
    ]),
    ("Network", "", [
        R("2", "Data switch / aggregator 1RU, -48 V DC (FibeAir IP-50FX200, OcNOS L2 with VLANs)", "IP-50FX-64-2DC", "Ceragon",
          "Ceragon 36-0001-0; one per side of the bench (sites W1, W2, CORE / E1, E2, S, N), no link between them"),
        R("2", "IP-50FX software licence, one per switch", mk="Ceragon", note="TBC: the item in the Ceragon database"),
        R("2", "Copper SFP 1000BASE-T (RJ-45), for a data-switch SFP port", "SFP-GE-ELC", "Ceragon",
          "Ceragon ER-8003-0; 1 + 1 spare"),
        R("1", "Management switch, 24 x 1G PoE+ + 2 x 1G + 4 x SFP+", "M4250-26G4XF-PoE+ (GSM4230PX)", "Netgear"),
        R("8", "SFP+ DAC cable 3 m", "AXC763-10000S", "Netgear", "TBC: accepted by the IP-50FX SFP+ ports"),
        R("2", "Cat6A S/FTP patch cord 1 m", "STP6X1MBU", "Panduit", grp=("cat6", "1 m (STP6X1MBU)")),
        R("22", "Cat6A S/FTP patch cord 2 m", "STP6X2MBU", "Panduit", grp=("cat6", "2 m (STP6X2MBU)")),
        R("20", "Cat6A S/FTP patch cord 3 m", "STP6X3MBU", "Panduit", grp=("cat6", "3 m (STP6X3MBU)")),
        R("4", "Cat6A S/FTP patch cord 5 m", "STP6X5MBU", "Panduit", grp=("cat6", "5 m (STP6X5MBU)")),
        R("1", "Video cable DisplayPort / HDMI 1.8 m, bench PC to monitor", note="TBC"),
    ]),
    ("Rack", "", [
        R("1", "19-inch 4-post rack, 42U (41U used)", "4POSTRACK42", "StarTech"),
        R("1", "Rack stabiliser feet or floor anchor kit, only if the rack does not ship with one",
          note="TBC: part; mandatory, the IP-50 shelves put about 70 kg at the top of the rack"),
        R("3", "1U vented shelf, 254 mm deep", "CABSHELFV1U", "StarTech"),
        R("4", "1U 4-post adjustable-depth vented shelf, heavy duty, 700 mm platform, 113 kg, one per IP-50 radio link "
          "(its two radios and their chain; 3U slot each)", "ADJSHELFHDV", "StarTech",
          "TBC: part number, platform size and rating"),
        R("20", "Hook-and-loop strap with buckle, 25 mm x about 600 mm, holding the IP-50 radios (2 each) and the two "
          "switched supplies (1 each) on their shelves", note="18 + 2 spare; TBC: part number"),
        R("6 pairs", "1U adjustable rails 420-1054 mm", "UNIRAILS1U", "StarTech"),
        R("3", "Pack of 50 M6 cage nut + screw + washer sets", "CABSCREWM6 or equivalent", "StarTech"),
        R("1", "Horizontal cable manager", "NCMHF1", "Panduit"),
        R("1", "Blanking panels, pack of 10", "AR8136BLK", "APC"),
        R("6", "Cable lacing bar, 19-inch, rear posts", note="TBC"),
        R("1", "Rack-to-table cable bridge: wire-basket tray section about 300 mm long and 150 mm wide, with 2 "
          "brackets (the table's two management cables only)", note="TBC"),
    ]),
    ("GNSS timing (only if the Spider boxes take an external GNSS feed)", "", [
        R("1", "GNSS antenna", "101898-00", "Protempis", "TBC"),
        R("1", "GNSS 1 x 8 splitter", "RMALDCBS1X8", "GPS Networking", "TBC"),
        R("3", "50-ohm SMA load, for the splitter's unused output", "ANNE-50+", "Mini-Circuits", "1 + 2 spare"),
        R("1", "GNSS antenna lead LMR-400, N connectors, roof to the room", note="TBC: length to the site"),
        R("1", "GNSS surge arrestor, DC pass, N-female both ends, ground lug", mk="PolyPhaser or Times Microwave",
          note="TBC: part number"),
        R("1", "LMR-240 N jumper 3 m, arrestor to splitter", note="TBC"),
        R("3", "RG-316 SMA jumper 2 m", note="TBC", grp=("rg316", "2 m")),
        R("4", "RG-316 SMA jumper 2.5 m", note="TBC", grp=("rg316", "2.5 m")),
    ]),
    ("Consumables", "Generic items, any make; part numbers TBC unless given.", [
        R("250", "Hook-and-loop cable straps 20 x 200 mm (no zip ties on coax)", "ONE-WRAP or equivalent",
          "VELCRO"),
        R("2", "Self-laminating cable ID label cartridge (376 labels: 188 cables x 2 ends; about 250 per cartridge)",
          "M21-750-427", "Brady", "TBC: labels per cartridge"),
        R("2", "Heat-shrink conductor marker pack, one red (+48 V) and one blue (-48 V); 44 pieces needed in all"),
        R("1", "Roll of PVC insulating tape 19 mm"),
        R("18", "Yellow flag labels 'PoE 55 V - NODE ETH1 ONLY'"),
    ]),
    ("Tools", "Generic items, any make; part numbers TBC unless given. Skip any the lab already has.", [
        R("2", "SMA torque wrench 8 in-lb (0.9 N m), 5/16 in", "ST-SMA3", "Fairview"),
        R("2", "SMA 5/16 in open-end backing wrench"),
        R("2", "ESD wrist strap with coiled lead and clip"),
        R("2", "Cage-nut insertion tool"),
        R("1", "Torque screwdriver 0.5-5 N m"),
        R("1", "Torque wrench 2-25 N m with 10 and 13 mm sockets"),
        R("1", "Ferrule crimper 0.25-6 mm2", "CRIMPFOX 6 (1212034)", "Phoenix Contact"),
        R("1", "Insulated ring-lug ratchet crimper for 1.5, 2.5 and 6 mm2 lugs", note="or order the bus links and earth "
          "bonds as made-up leads"),
        R("1", "Wire stripper for 18, 16 and 10 AWG"),
        R("1", "Heat gun"),
        R("1", "GMT fuse puller"),
        R("1", "Digital multimeter, CAT III, DC volts and ohms with relative (REL / lead-null) mode"),
        R("1", "Label printer", "BMP21-PLUS", "Brady", "or the lab's own"),
    ]),
]


def sec_no(prefix):
    return next(i for i, (t, *_) in enumerate(SECTIONS, 1) if t.startswith(prefix))


REFS = dict(RF=sec_no("RF / IF"), IP50=sec_no("IP-50"), EARTH=sec_no("Earthing"), GNSS=sec_no("GNSS"))
ROWS = [r for _, _, rows in SECTIONS for r in rows]
PADS = sum(int(r["q"]) for r in ROWS if r["pn"].startswith("BW-S"))
assert PADS == 108, PADS


def ref(s):
    return s.format(**REFS)


def part(r):
    return " ".join(x for x in (r["mk"], r["pn"]) if x and x != "-")


def single(r):
    q, item = r["q"], r["item"]
    s = f"- {q} x {item}" if q.isdigit() else f"- {q} of {item if item[1:2].isupper() else item[0].lower() + item[1:]}"
    if part(r):
        s += f": {part(r)}"
    if r["note"]:
        s += f" ({ref(r['note'])})"
    return s


def merged(key, members):
    head, note = GROUPS[key]
    qs = [m["q"] for m in members]
    if all(q.isdigit() for q in qs):
        s = f"- {sum(int(q) for q in qs)} x {head}: " + ", ".join(f"{m['q']} x {m['grp'][1]}" for m in members)
    else:
        s = f"- {head}: " + ", ".join(f"{m['q']} of {m['grp'][1]}" for m in members)
    if note:
        s += f" ({ref(note)})"
    return s


body = [
    "Subject: PoC 1 (splitter bench) - bill of materials, simplified",
    "",
    "Hi all,",
    "",
    "Below is the simplified bill of materials for PoC 1, the conducted Spider-box bench, condensed from the parts "
    "list in the installation guide. Parts of one family (pads, cables, power leads) are merged into one line; the "
    "attached spreadsheet (CSV) has one row per part number for ordering.",
    "",
    "- Spares are included only where a line says so (e.g. \"6 + 2 spare\"); other quantities are exact counts.",
    "- \"TBC\" = to be confirmed before ordering: the part number, rating, length, or whether the item is needed at "
    "all (what to confirm follows the colon).",
    "- Please mark anything we already have; I will order the rest.",
    "",
]
n_items = 0
for i, (title, note, rows) in enumerate(SECTIONS, 1):
    body.append(f"{i}. {title}")
    if note:
        body.append(f"  Note: {ref(note)}")
    done = set()
    for r in rows:
        if r["csv_only"]:
            continue
        if r["grp"]:
            key = r["grp"][0]
            if key in done:
                continue
            done.add(key)
            body.append(merged(key, [m for m in rows if m["grp"] and m["grp"][0] == key]))
        else:
            body.append(single(r))
        n_items += 1
    body.append("")
body += [
    "Please confirm before we order:",
    "1. The IP-50CX frequency band (it decides the waveguide transitions, the 30 dB pads and the IP-50 cables).",
    f"2. Whether the Spider boxes need an external GNSS feed (section {REFS['GNSS']} is only bought if they do).",
    "3. The PDU model, and which of the items above the lab already has.",
    "4. Whether the Mini-Circuits and Fairview pad bodies have 5/16 in wrench flats (decides the backing wrenches).",
    "5. The IP-50CX's outer size, and whether it may run indoors lying flat (one radio of each pair upside down) with "
    "little air above it: the radio links sit in the rack, one shelf per link, 3U each for a radio about 86 mm thick "
    "(2U only if it is under about 80 mm and may run with about 5 mm of air above it).",
    "6. The IP-50FX data switches: that their 10G SFP+ ports take the Netgear AXC763 DACs, that PoE can be turned off "
    "per port, and the licence item; and that the PoE injector passes 10G and 2.5G data to the node.",
    "",
    "Thanks,",
]
with open(os.path.join(HERE, "poc1_bom_email.txt"), "w") as f:
    f.write("\n".join(body) + "\n")

with open(os.path.join(HERE, "poc1_bom_simple.csv"), "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["Section", "Qty", "Item", "Part number", "Manufacturer", "Note"])
    for title, _, rows in SECTIONS:
        for r in rows:
            w.writerow([title, r["q"], r["item"], r["pn"], r["mk"], ref(r["note"])])
# the part-number translation worksheet: the CSV rows, numbered, with the Ceragon columns left empty for the lookup
with open(os.path.join(HERE, "poc1_ceragon_pn_worksheet.csv"), "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["#", "Section", "Qty", "Item", "Manufacturer", "Manufacturer part number", "Note", "Ceragon part number",
                "Ceragon description", "Match (same part / equivalent / not found)", "Comment"])
    k = 0
    for title, _, rows in SECTIONS:
        for r in rows:
            k += 1
            w.writerow([k, title, r["q"], r["item"], "" if r["mk"] == "-" else r["mk"], "" if r["pn"] == "-" else r["pn"],
                        ref(r["note"]), "", "", "", ""])
print("ok", PADS, "pads;", len(ROWS), "csv rows;", n_items, "email item lines")

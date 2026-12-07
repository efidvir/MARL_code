"""PoC 1 procurement sheet in the layout of the lab's rack sheets (Part Number, status, Description, amounts, origin,
category, ...), built from the simplified BOM in make_bom_email.py.

Part Number holds the Ceragon part number where one is known; rows still to look up in the Ceragon database are
marked in 'Search in Ceragon DB'. Following the lab's practice, generic items (rack, power cords, Cat6A, fibre, tools)
are bought from a local vendor by description and need no Ceragon part number.
"""
import contextlib
import csv
import importlib.util
import io
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("bom", os.path.join(HERE, "make_bom_email.py"))
bom = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()):
    spec.loader.exec_module(bom)

# Ceragon part numbers already known (from the lab's earlier rack sheet), keyed by manufacturer part number or item
KNOWN = {
    "AX-IN-10G-60W-AC-PoE-xx": ("VPSU102", "PDM: VPSU102 = AX-IN-10G-60W-AC-PoE-IL, '10G PoE Injec. 60W, E.L. VI "
                                           "(100-240 VAC), IL cable' (A00 Active), 18 x 9 x 7 cm, 0.42 kg: the 60 W 10G "
                                           "injector, with an Israeli mains cord (confirm the plug suits the lab). The "
                                           "lab's earlier rack sheet had 37 in stock: maybe on hand"),
    "IP-50FX-64-2DC": ("36-0001-0", "PDM: 36-0001-0 = IP-50FX-64-2DC, FibeAir IP-50FX200 aggregator (rev G6R Active, on "
                                    "the price list); packed 60 x 35 x 15 cm, 4.7 kg; the unit is 1RU, about 431.5 x 44 x 250 mm, "
                                    "4 kg, -48 V DC dual feed (-40.5 to -60 V), about 100 W typical without PoE (datasheet Rev "
                                    "A.07 / A.03). Two units, split by site, no link between them; PoE OFF on the 10G RJ-45 ports"),
    "SFP-GE-ELC": ("ER-8003-0", "PDM: ER-8003-0 = SFP-GE-ELC, 'SFP 1000BASE-T 3.3V STAND ALONE' (Active): the copper SFP on "
                                "the IP-50FX approved list; 1 used (AGENT-N on SW-DATA-B SFP1) + 1 spare"),
    "GTST002B (lab label)": ("GTST002B", "provided, on hand (serial SF06000001): nothing to order. PDM: '1U, RPI, N366 "
                                         "(BU), 4RF, 4 ports, Spider TESTER', rev A16 Active"),
}
# candidates to confirm in the database
CANDIDATE = {
    "GTS003 (lab label)": "provided, on hand (2 boxes, serials SF06000007 and SF06000031): nothing to order. 'GTS003' "
                          "is the lab label; PDM has no item by that name",
    "GTST003 (lab label)": "provided, on hand (serial SF06000058): nothing to order. PDM: GTST003 = '1U, RPI, N366 (BU), "
                           "3RF, 4 ports & 1RF, 18 ports, Spider TESTER' (Not to Use for new orders, which does not "
                           "matter for a box in hand)",
    "IP-50CX": "Ceragon PDM (searched by exact model): 50-R003L-0 = IP-50CX-E-18w-H-L (18 GHz ETSI, K4L Active); "
               "50-R018H-0 = IP-50CX-F-18w-H (18 GHz FCC, H29 Active); 50-R010H-0 = IP-50CX-E-23w-H (23 GHz ETSI, J3K "
               "Active). Choose the band first: the bench RF chain (PEWCA1003 WR-62 12.4-18 GHz; SA18S10W-30, BW-S10W2+, "
               "CBL-1FT-SMSM+ all DC-18 GHz) carries a band up to 18 GHz only, so 18 GHz (17.7-19.7) and 23 GHz need other "
               "transitions, pads and cables. Each hop needs a Tx-high and a Tx-low radio (4 + 4). Unit 270 x 230 x 98 mm, "
               "5.3 kg (datasheet Rev F); PDM's 41 x 36.5 x 17.5, 6 kg is the packed size (box GB-0264-3, 380 x 290 x 185 ext.). BOM of 50-R003L-0: basic ODU "
               "50-B18DR-0 (18 GHz, TRX EB-1555), 2 x diplexer ED-B021-2 (DX18-0), accessories kit 03-7092-1 (top radio + "
               "diplexers, ROW), labels kit MP-7951-0: the diplexers come with the radio (dual core: 2 RF ports per "
               "radio, see questions)",

}
# notes for rows without a manufacturer part number, keyed by the item text
ITEM_NOTE = {}
# Ceragon part numbers found for rows without a manufacturer part number, keyed by the item text
KNOWN_BY_ITEM = {
    "IP-50 DC power cable / connector": ("NM-0084-0", "PDM: NM-0084-0 = IP-20C_DC_Conn, 'CONN, FOR CABLE, TB, 1X2, 5mm, "
                                         "screw thread M3, GREEN' (A00 Active, off-the-shelf accessory): one per radio. "
                                         "Not in the radio's kits (accessories kit 03-7092-1 is packing, labels, 2 x M28 "
                                         "IP68 glands, install guide); the cable is the 2 x 18 AWG Belden 8461 listed "
                                         "elsewhere, as the IP-50CX installation guide specifies"),
}
# what each finished database search returned (shown in the 'Search in Ceragon DB' column)
SEARCH_RESULT = {
    1: "searched: IP-50CX-E-18w-H-L / -F-18w-H / -E-23w-H found; band TBC",
    2: "searched: found NM-0084-0 (IP-20C_DC_Conn)",
    3: "searched PEWCA1003: not in PDM, buy from the maker",
    4: "searched SA18S10W-30: not in PDM, buy from the maker",
    9: "not needed: the 4 Spider boxes are provided and on hand",
    10: "searched VPSU102: AX-IN-10G-60W-AC-PoE-IL, Active",
    11: "not needed: no optics (Ethernet only since 2026-12-07; the copper SFP is search 13)",
    13: "searched: IP-50FX-64-2DC = 36-0001-0 (rev G6R Active, price list yes); SFP-GE-ELC = ER-8003-0 (Active); the FX "
        "licence item and the DC input plug still to find",
    5: "searched BW-S10W2+: not in PDM; keyword 'attenuator': only obsolete records (e.g. 87R142-xA = Huber+Suhner "
       "66xx.19.AC SMA 2 W, 87R52-xx Weinschel / Narda / JFW); buy from the maker",
}
# searches whose test part was not in PDM: (the part searched, the maker to buy from)
NOT_IN_PDM = {3: ("PEWCA1003", "Pasternack"), 4: ("SA18S10W-30", "Fairview"), 5: ("BW-S10W2+", "Mini-Circuits")}
# the database searches, in the order we run them: (what to type, what it covers); a row joins the first search whose
# test matches its item text or manufacturer part number
SEARCHES = [
    ("IP-50CX", "IP-50CX radio: part number and frequency band", lambda i, pn: i.startswith("IP-50CX radio")),
    ("IP-50 power cable / DC connector", "IP-50CX DC power cable", lambda i, pn: i.startswith("IP-50 DC power")),
    ("waveguide adapter / WG to coax (band of the radio)", "waveguide-to-coax transition",
     lambda i, pn: i.startswith("Waveguide-to-SMA")),
    ("attenuator 30 dB high power (10 W)", "30 dB 10 W pad", lambda i, pn: pn == "SA18S10W-30"),
    ("attenuator SMA (fixed, 1-30 dB)", "the 11 SMA pad values", lambda i, pn: pn.startswith("BW-S")),
    ("CBL / cable SMA male-male", "SMA cables 0.30-1.52 m", lambda i, pn: pn.startswith("CBL-")),
    ("splitter / power divider 2-way", "2-way splitter", lambda i, pn: pn == "ZN2PD-02183-S+"),
    ("adapter N to SMA; load 50 ohm SMA", "N-SMA adapter and 50-ohm loads", lambda i, pn: pn in ("NF-SF50+", "ANNE-50+")),
    ("GTST", "Spider boxes (confirm GTS003 / GTST003 / GTST002B)", lambda i, pn: i.startswith("Spider box")),
    ("VPSU / PoE", "PoE injectors (VPSU102), one per node", lambda i, pn: pn.startswith("AX-IN-10G")),
    ("VSFP / SFP", "SFP+ SR optics (none any more: no optics)", lambda i, pn: i.startswith("SFP+ SR optic")),
    ("GPS / GNSS antenna, GPS splitter", "GNSS antenna and splitter", lambda i, pn: i.startswith(("GNSS antenna", "GNSS 1 x 8"))
     and "lead" not in i),
    ("IP-50FX / SFP-GE-ELC", "data switches IP-50FX-64-2DC, their licence and DC plug, the copper SFP",
     lambda i, pn: pn in ("IP-50FX-64-2DC", "SFP-GE-ELC") or i.startswith(("IP-50FX software licence", "IP-50FX DC input"))),
]
CERAGON_MAKERS = ("Siklu", "Ceragon")
IT_WORDS = ("switch", "SFP", "fibre", "DAC", "Video cable", "PC", "server", "Traffic host")


def category(sec, r):
    if r["mk"] in CERAGON_MAKERS:
        return "Ceragon"
    if any(w.lower() in r["item"].lower() for w in IT_WORDS) and not sec.startswith("Tools"):
        return "IT"
    return "Telecom"


def length(item):
    m = re.search(r"(\d+(?:\.\d+)?) ?m\b(?! ?m)", item)
    return f"{m.group(1)} m" if m and any(w in item.lower() for w in ("cable", "lead", "cord", "fibre", "jumper")) else ""


out = []
for sec, _, rows in bom.SECTIONS:
    on_hand = sec.startswith("On hand")
    for r in rows:
        if r["csv_only"]:
            continue
        pn = r["pn"] if r["pn"] != "-" else ""
        ceragon, remark = KNOWN.get(pn) or KNOWN_BY_ITEM.get(r["item"]) or ("", "")
        if not remark and pn in CANDIDATE:
            remark = CANDIDATE[pn]
        if not remark:
            remark = ITEM_NOTE.get(r["item"], "")
        hit = next((k for k, (_, _, test) in enumerate(SEARCHES, 1) if test(r["item"], pn)), None)
        origin = "Ceragon Property" if r["mk"] in CERAGON_MAKERS or ceragon else ("Lab" if on_hand else "Local vendor")
        status = "on hand" if on_hand else ("to confirm" if "TBC" in r["note"] and r["item"] not in KNOWN_BY_ITEM
                                            else "to order")
        if hit in NOT_IN_PDM and not remark:
            remark = (f"not in Ceragon PDM (searched '{NOT_IN_PDM[hit][0]}'): buy from {NOT_IN_PDM[hit][1]} or a "
                      "distributor; band TBC")
        need = "0" if on_hand else r["q"]
        out.append([ceragon, status, r["item"], r["mk"] if r["mk"] != "-" else "", pn, r["q"], need,
                    length(r["item"]), bom.ref(r["note"]), origin, category(sec, r), sec,
                    f"{hit}: {SEARCHES[hit - 1][0]}" + (f" ({SEARCH_RESULT[hit]})" if hit in SEARCH_RESULT else "") if hit else
                    ("no (local vendor, by description)" if origin == "Local vendor" else "no"), "", remark])

HEAD = ["Part Number", "status", "Description", "Manufacturer", "Manufacturer P/N", "Amount for PoC 1",
        "Need to order", "length", "Comment", "orgin", "Category", "Group", "Search in Ceragon DB", "In-stock",
        "Remark"]
with open(os.path.join(HERE, "poc1_procurement_sheet.csv"), "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["UNITY-6G POC 1 SPLITTER BENCH (TENTATIVE)"] + [""] * (len(HEAD) - 1))
    w.writerow(HEAD)
    w.writerows(out)
print(len(out), "rows;", sum(1 for r in out if r[0]), "with a Ceragon P/N;",
      sum(1 for r in out if r[12][:1].isdigit()), "rows in", len(SEARCHES), "searches")
for k, (terms, what, _) in enumerate(SEARCHES, 1):
    print(f"  {k}. {terms}  [{what}]:", sum(1 for r in out if r[12].startswith(f"{k}:")), "rows")

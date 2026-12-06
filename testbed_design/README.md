# Joint DPIR + MARL testbed: topologies

Four equipment levels for a physical testbed that demonstrates DPIR
(interference-aware multi-flow routing, Greidi et al., Allerton 2025) before
a catastrophic event and MARL recovery (beam re-steering across islands, this
repository's manuscript) after it.

| | IP-50 | TG | Sites | DPIR flows | Islands after the event | MARL bridges |
|---|---|---|---|---|---|---|
| A | 8 | 8 | 8 | 2 (+2 pocket service flows) | 4 | 3 |
| B | 6 | 6 | 7 | 2 (+1) | 3 | 2 |
| C | 4 | 6 | 7 | 2 (+1) | 3 | 2 |
| D | 4 | 4 | 5 | 2 | 2 | 1 |

**Selected: option A.** Its bench plan (site carts, the attenuator setting of
every V-band path before, at and after the event, the microwave chains) is in
`out/option_A_plan.md`, from `option_a_plan.py`. Because the TG radios point
their own beams, the bench need not emulate steering towards every bridge
candidate: `option_a_sectors.py` cables only the final plan (nine V-band
paths) and writes `out/option_A_sectors.md`: the sectors each node uses before
and after the event (DN/CN, polarity), the 13 programmable attenuators that
take links down (with their settings), and the Ethernet port map of each site
switch. `out/iso_A_final.png` draws that bench.

**On the delivered kit: A7.** The lab has one 4-sector and six 2-sector
Terragraph nodes, all node-class (DN), in four 1U Siklu "Spider" conducted
test boxes: GTS003 (two nodes with two sectors each, twice), GTST002B (one
node with four sectors) and GTST003 (taken to be two 2-sector nodes). A7
(`topologies.py`) keeps option A's sites, IP-50 hops, flows, event, islands
and bridges; the core keeps only its microwave hub, the field hospital is fed
from the hub's otherwise idle fourth sector, and the shelter and hospital are
nodes instead of terminals. `validate.py` checks each unit's sector budget,
`out/option_A7_sectors.md` gives the bench plan, `kit_change.py` draws what
changed from A and `hub_ports.py` how the hub serves six links from four
ports. Each sector is a FATJ0498 module with four SMA ports, so on the bench a
sector has no physical direction: A7 puts each node's hub link on one module
and its bridge on the other, using all 16 modules. With at most two
node-to-node links per sector, a 2-sector node holds at most four links, so 9
of the 12 bridge candidates can be offered and MARL keeps 4 of its 8 recovery
plans. SMA ports cannot carry 60 GHz, so the bench parts (2-way splitters and
fixed SMA pads, DC-18 GHz) must suit the ports' IF frequency (still to be
confirmed with the lab), not the V-band parts sized in `option_a_sectors.py`.
PoC 1 has no programmable attenuators (user, 2026-11-25): every IF tile path
has a fixed pad stack (pad schedule, `out/poc1_blueprint.pdf` sheet 6), and
the bridges are held down with Terragraph ignition until MARL engages them.

The configurations are nested on one site plan. B is A without the W1–W2
IP-50 link (a spare sector of the W1/W2 TG nodes carries it instead) and
without the field-hospital spur. C is B without the E1–E2 IP-50 link
(likewise). D is C without W2 and S.

The hardware each option needs is in `out/hardware.md` (from `bom.py`), and
`out/iso_{A,B,C,D}.png` draw each bench as an exploded isometric technical
illustration with a numbered parts list (from `iso_render.py` and the
device drawings in `hwdraw.py`).

## PoC 2: DPIR on a fixed point-to-point ring (no MARL)

PoC 1 is A7 above: DPIR before the event, MARL recovery after it, 15 radio
units. PoC 2 drops MARL and the event and keeps only what DPIR needs:

- **4 radio units, 2 Spider boxes.** The four 2-sector N367 nodes of the two
  GTS003 boxes form a ring W1–E1–E2–W2 of four fixed DN-DN point-to-point
  links, one peer per sector. No hub, no PtMP, no IP-50. The ring is even, so
  each node takes one polarity with no hybrid; each box holds two nodes of
  the same polarity (W1 + E2 even, E1 + W2 odd), so leakage inside a box is
  harmless.
- **Why DPIR has something to do.** With point-to-point links there is no
  shared sector airtime left, so PoC 2 cables in co-channel interference:
  a 10 dB coupler on each end of the two spans, and two coupling arms
  (KW between W1.E and W2.E, KE between E1.W and E2.W) through their own
  attenuators. In TDD an idle Terragraph link should send no data (to be
  measured), so a span interferes only while it carries traffic. F1 (W1→E1, 1600 Mb/s) and F2
  (E2→W2, 900 Mb/s) both transmit in the even subframe: on their direct
  spans each hits the other. DPIR sends F2 the long way round
  (E2–E1–W1–W2), leaving the south span idle and both couplings silent.
- **Candidates.** The repo's `diverse_paths` gives each flow its direct span
  and the 3-hop way round; on a 4-ring these are every simple path, so DPIR's
  choice is the optimum over all routings.
- **Result (model).** At the nominal coupling (INR 18 dB): hop-count
  970 Mb/s, Terragraph's own MCS-based Open/R routing 1420 Mb/s on average
  (it swings between the spans and the detours), DPIR 2500 Mb/s. DPIR leaves
  the direct spans alone up to INR 10 dB and moves F2 from 12 dB. In a bursty
  run, predictive DPIR delivers 100 % of the offered traffic, Open/R 78 %,
  hop-count 55 %.
- **The risk.** If idle sectors fill their slots with QoS-Null frames, the
  coupling stops depending on load and routing alone gains nothing; DPIR must
  then also take the unused span down (link activation), which brings the
  worst case back from 36 % to 89 %. An idle-versus-loaded emission
  measurement on a coupled port is the bench's first go/no-go test.

`poc2.py` holds the design and checks it (sectors, polarity, couplings,
candidates, the capacity model, baselines, sweeps, the QoS-Null case, the
dynamic runs) and writes `out/poc2_plan.md` (bench plan, run sequence, open
questions) and `out/poc2_hardware.md` (hardware against PoC 1).
`poc2_render.py` draws `out/poc2_topology.png`, `out/poc2_sweep.png` and
`out/poc2_dynamic.png`; `figures/bench_poc2.mjs` draws the bench
(`out/bench_poc2.png`). The capacity model uses Terragraph's open-source
defaults (QTI 10.11 link-adaptation thresholds, CTF rates, the Open/R MCS
metric map); Siklu's values may differ, so the bench calibrates before any
gain is quoted. The coupling is emulated: in this layout the coupled sectors
do not face each other, and its strength is whatever the attenuators set.

## The bench is fully conducted (galvanic)

No radio radiates. On the PoC 1 bench each IP-50 hop runs radio to radio
through a waveguide–coax transition, a 30 dB 10 W pad (plus a 10 dB pad on
the A side), one SMA cable, a 30 dB 10 W pad and a transition: 70 dB fixed.
The hops are in the rack (owner, 2026-12-06): one 3U slot per hop at U29-U40,
a 1U 4-post vented shelf with the hop's two radios lying flat front and back
and its chain beside them; the bench table keeps the operator station and the
analyser. The TG nodes are cabled over the Spider boxes' IF SMA tiles. Every cabled TG
path (the six hub paths and the three MARL bridges) has a fixed pad stack per
tile, sized from the A7 radio model. The hub's W and E modules feed two peers
each through 2-way splitters. At t0 switched PDU outlets cut the hub, CORE's
two radios and the two servers, which takes every path to them down; nothing
RF moves. A bridge is held down with Terragraph ignition disabled until MARL
engages it; SRV-E2E is one of the servers cut at t0, so MARL engages a bridge
at node level from its A-end agent PC (Terragraph minion association, TBC on
the N367 firmware). Nothing is re-cabled or re-tuned during a run. PoC 2
keeps programmable attenuators for its links and coupling arms.

Figures: `out/overview.png` (all four), `out/config_{A,B,C,D}.png` (before the
event / event and islands / MARL recovery, DPIR candidates in the bottom
row); editable `.svg` next to each. Numbers: `out/tables.md`; every check:
`out/validation_report.txt`.

## Design rules

1. **The core is severed.** As in the MARL paper (Sec. III-B, Fig. 2), the
   core sits on the microwave aggregation hub (`CORE`) inside the disaster
   zone and is lost with it; so is the TG PtMP hub (`HUB`).
2. **TG only where a beam steers.** TG units are at the TG hub and at the
   surviving sites it serves; when the hub is lost, those beams re-point
   across the gap. Links that never steer (the core spokes and the links
   inside one side) are fixed IP-50 PtP links. Where the budget has no
   IP-50 for a link inside one side (B, C, D), a spare sector of the two TG
   nodes already installed carries it, so no radio is bought for it.
3. **Every link has a job.** Each link carries a DPIR candidate path, or is
   the only link of a single-homed pocket (S, N) whose traffic is a MARL
   service flow.
4. **DPIR has a real choice and real coupling.** Each DPIR flow has two
   diverse candidates (DPIR's diverse-path heuristic, at most two hops
   longer than the shortest): one through the core over IP-50, one through
   the TG hub. The hub's west sector serves W1 and W2, its east sector E1
   and E2, so two flows on different links still share sector airtime. That
   is the interference coupling DPIR plans around; the IP-50 links are
   treated as interference-free fixed-capacity pipes.
5. **The event breaks every path.** Losing CORE and HUB removes every
   candidate of every flow, so no routing protocol can cross; only new
   physical links can.
6. **MARL bridges follow the paper's rules.** The 60 GHz budget is
   evaluated at the 23 dBm planning power (Table III model; the mesh reach
   does not follow the power the policy commands). Whether a site relays is
   the policy's decision; the peer is the bridge-peer planner's. The
   figures show one valid plan: every island joined with no redundant
   bridge, and one new link per site (an engaged head holds one steerable
   link). It is the plan whose weakest bridge keeps at least 7.5 dB of
   margin, whose steering beams all visibly turn, and whose weakest link
   is strongest. `validate.py` counts all valid plans. The node-class end
   ignites each bridge (a Terragraph CN cannot).

## Hardware notes to confirm with the vendor

- **Unit classes.** Node-class TG (N366/N367 class, 4 × 90° sectors) at the
  hub and every multi-peer or long-turn site; terminal-class (T265 class,
  ±45° scan around its mounting azimuth) only at the pockets, which link to
  node-class units only (no CN–CN links in Terragraph).
- **Polarity.** Every TG link must join an odd and an even sector, and with
  the core gone nothing can re-plan polarity after the event. The checked
  plan in `out/tables.md` sets it beforehand. A W↔E bridge closes an odd
  loop through the hub, so some site must mix polarities across its sectors
  (a Terragraph "hardware hybrid"); Terragraph's planning guide wants one
  polarity per pole and mixing only between sectors more than 90° apart.
  `validate.py` therefore picks the plan with the fewest mixed sites and
  warns if a surviving site mixes adjacent sectors. In option A the only
  mixed site is the hub, which is destroyed at t0, so nothing changes at
  recovery. Terragraph also caps a DN sector at two DN-to-DN links (15 links
  in all); option A's busiest sectors carry exactly two.
- **Ignition without the core.** The E2E controller is lost with the core,
  so each steering site needs a local controller or agent that can ignite a
  pre-declared backup link (declared in the topology, auto-ignition off)
  and run beamforming training. Confirm that the Siklu firmware exposes this
  to an external agent.
- **Mapping the policy's action heads.** The paper's heads act on the FR1
  access layer, which this testbed does not have. Proposed mapping:
  - relay mode → enable / ignite the bridge link;
  - resource split → per-link airtime and QoS queues on the TG sector;
  - MCS offset → TG MCS cap.
  The bridge peer is chosen by the planner, not the policy (Sec. IV-D).
- **Forwarding plane for DPIR.** DPIR pins per-flow paths. Use a router at
  each site with per-flow policy routing (or VLAN / SR steering), and treat
  each TG link as one L2 hop rather than letting the mesh route across
  several TG hops.
- **Distances.** Positions are schematic (scale 0.6 m per drawing unit).
  In the paper's model every pre-event TG hop has at least 15 dB of
  clear-air margin and every chosen bridge at least 8 dB (13.9 dB except
  A's W1–S). Replace these figures with the measured site
  distances and the Siklu link budget.
- **After recovery** the network is a tree, so each flow has one route.
  DPIR only gets a choice again if MARL adds a second, capacity bridge.

## Files

| File | Contents |
|---|---|
| `topologies.py` | The specification: sites, IP-50 links, TG units and links, flows, destroyed sites |
| `validate.py` | Derives DPIR candidates, islands, bridge candidates, the recovery tree, beam turns and the polarity plan, and checks every claim (`python3 validate.py`, non-zero exit on failure) |
| `render.py` | Draws `out/config_*.png|svg` and `out/overview.png|svg` |
| `make_tables.py` | Writes `out/tables.md` |
| `bom.py` | Writes `out/hardware.md`, the bill of materials per option (conducted bench, V-band RF mesh sizing) |
| `hwdraw.py` | Isometric line-art drawings of the devices (carts, IP-50, TG units, attenuators, racks, cables) |
| `iso_render.py` | Writes `out/iso_*.png`, the exploded isometric bench per option, and `out/iso_A_final.png` (final plan only) |
| `animate.py` | Writes `out/anim_*.gif`: normal → broken → reconnected, with the TG beams turning slowly to their new peers |
| `option_a_plan.py` | Writes `out/option_A_plan.md`: the option A bench plan (carts, sector ports, V-band attenuator settings per state, microwave chains) |
| `kit_change.py` | Writes `out/kit_change.png`: option A beside A7 (the delivered N367 kit), each node with its sectors, and the bridges kept, still possible or out of reach |
| `figures/bench_a7.mjs` | Writes `out/bench_a7.html` (and `.svg`; `out/bench_a7.png` is its capture): the A7 bench as one isometric figure drawn with the Anatomy kit, a 19-inch rack with the switch, agent PCs, the four Spider boxes, the hub splitter tray and the links' fixed pad stacks, DC drawer and PDU, front cables per link, and the IP-50 bench (pad - cable - pad chains; drawn before the IP-50 hops moved into the rack on 2026-12-06, so it still shows them on the bench table; its label and caption say so). `node figures/bench_a7.mjs`; the kit and its capture and line-check scripts are vendored in `vendor/anatomy/` (MIT) |
| `poc2.py` | PoC 2 (DPIR only, fixed point-to-point ring on the two GTS003 boxes): design, checks, capacity model, baselines, sweeps, QoS-Null case, dynamic runs; writes `out/poc2_results.json`, `out/poc2_plan.md`, `out/poc2_hardware.md` (`python3 poc2.py`, non-zero exit on failure) |
| `poc2_render.py` | Writes `out/poc2_topology.png|svg` (hop-count against DPIR on the ring), `out/poc2_sweep.png` (delivered against coupling strength) and `out/poc2_dynamic.png` (bursty runs) |
| `figures/bench_poc2.mjs` | Writes `out/bench_poc2.html` (and `.svg`; `out/bench_poc2.png` is its capture): the PoC 2 rack (two Spider boxes, coupler tray, six IF attenuators, coupling arms lit) and the table with controllers, time server and spectrum analyser |
| `hub_ports.py` | Writes `out/hub_ports.png`: how the A7 hub serves six links from four RF ports (point-to-multipoint sectors, splitters on the bench) |
| `option_a_sectors.py` | Writes `out/option_A_sectors.md`: option A with only the final plan cabled (sectors per node, attenuators that take links down, site-switch port map) |
| `bench_spec.py` | The bench as data for PoC 1 (A7) and PoC 2: every cable with an ID, part, length (IF lengths from the rack span) and VLAN; the rack layout; the exploded parts list counted from the cables. Nodes are managed in-band, so no node ETH2 is cabled |
| `blueprint.py` | Writes `out/poc1_blueprint.pdf` and `out/poc2_blueprint.pdf` (7 A3 sheets each, plus one PNG per sheet): rack elevation, front panels and IF cabling, power, data and management (site VLAN clusters), IP-50 hops and bench table, RF ladder with the pad schedule (PoC 1) or the attenuator schedule (PoC 2), parts list; and `out/poc{1,2}_cable_schedule.md|csv` (with switch port plans) and `out/poc{1,2}_parts_list.md|csv` (`python3 blueprint.py`) |

Requires `matplotlib` and `networkx`.

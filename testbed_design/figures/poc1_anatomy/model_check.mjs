// Checks the PoC 1 Anatomy data model (model.mjs) against its inputs and prints:
//   items by type and kind; parts whose drawn count differs from needed minus spares, each explained; every scene
//   device or cable with no part number (must be explained); red / normal totals; the procurement-sheet matches; and
//   the precision checks (cable ends on their ports, pads filling their stacks, port parts on cabled ports, devices
//   at their exact twin boxes, the axis map).
//
//   node figures/poc1_anatomy/model_check.mjs [--scene f] [--parts f] [--stock f] [--json out.json] [--quiet]
// Defaults are the live out/ files. Exits 1 on any unexplained difference or failed precision check.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { load, toKit, boxToKit, naturalCompare } from "./model.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "..", "out");
const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : dflt; };
const scenePath = arg("--scene", join(OUT, "twin", "poc1_scene.json"));
const partsPath = arg("--parts", join(OUT, "poc1_parts_list.csv"));
const stockPath = arg("--stock", join(OUT, "email", "poc1_procurement_sheet.csv"));
const quiet = process.argv.includes("--quiet");

const M = load(scenePath, partsPath, stockPath);
const scene = JSON.parse(readFileSync(scenePath, "utf8"));
const byId = new Map(M.items.map((i) => [i.id, i]));
const fails = [];
const say = (...a) => console.log(...a);
const hr = (t) => say(`\n== ${t} ${"=".repeat(Math.max(0, 100 - t.length))}`);
const fmt = (v) => (Number.isInteger(v) ? String(v) : (+v).toFixed(2));

/* 1. items by type and kind */
hr("1. items by type and kind");
const S = M.summary;
say(`scene: ${S.scene.devices} devices, ${S.scene.ports} ports, ${S.scene.cables} cables  |  parts list: ${S.inputs.parts_lines} lines -> ${S.inputs.components} components -> ${S.parts.total} part numbers  |  sheet: ${S.inputs.sheet_rows} rows`);
say(`items: ${S.items.total}  ` + Object.entries(S.items.by_type).map(([k, v]) => `${k} ${v}`).join(", ") + "   roles: " + Object.entries(S.items.by_role).map(([k, v]) => `${k} ${v}`).join(", "));
const byType = {};
for (const [k, v] of Object.entries(S.items.by_kind)) { const [t, kind] = k.split(":"); (byType[t] ||= []).push(`${kind} ${v}`); }
for (const [t, list] of Object.entries(byType)) say(`  ${t.padEnd(10)} ${list.join(", ")}`);
// every scene device and cable is an item
const missingDev = scene.devices.filter((d) => !byId.has(d.id)).map((d) => d.id);
const missingCab = scene.cables.filter((c) => !byId.has(c.id)).map((c) => c.id);
say(`scene devices without an item: ${missingDev.length}; scene cables without an item: ${missingCab.length}`);
if (missingDev.length || missingCab.length) fails.push(`items missing: ${[...missingDev, ...missingCab].join(", ")}`);

/* 2. parts: drawn vs needed minus spares */
hr("2. parts where drawn != needed - spares (each explained)");
let unexplained = 0;
for (const p of M.parts) {
  const base = +(p.needed - p.spares).toFixed(3);
  const unitDrawn = p.unit === "m" ? p.drawn_m : p.drawn;
  if (p.unit !== "m" && p.drawn === base) continue;
  const why = [];
  let ok = false;
  if (p.not_drawn) { why.push(`not drawn: ${p.not_drawn_why}`); ok = true; }
  else if (p.unit === "m") {
    why.push(`bulk sold by length: ${fmt(p.needed)} m bought (${p.qty_text}); ${p.drawn} runs drawn, ${fmt(p.drawn_m)} m of cut lengths`);
    ok = p.drawn_m <= p.needed + 1e-6;
    if (!ok) why.push(`!! the drawn runs need more cable (${fmt(p.drawn_m)} m) than the list buys (${fmt(p.needed)} m)`);
  } else {
    let expect = p.expect.n;
    if (p.expect.excluded.length) why.push(p.expect.excluded.map((e) => `line ${e.line} (${e.n}) not drawn: ${e.why}`).join("; "));
    if (p.spares) why.push(`${p.spares} spare${p.spares > 1 ? "s" : ""} in the qty`);
    if (p.spares_drawn) { why.push(`${p.spares_drawn} spare${p.spares_drawn > 1 ? "s are" : " is"} drawn (twin devices flagged spare)`); expect += p.spares_drawn; }
    const packs = p.per > 1 && p.drawn < expect && expect - p.drawn < p.per;
    if (packs) why.push(`bought in packs of ${p.per}: ${p.qty_text} = ${p.needed}; ${expect - p.drawn} left in the pack`);
    if (p.contained_in) why.push(`inside the ${p.contained_in} items`);
    ok = p.drawn === expect || packs;
    if (!ok) why.push(`!! expected ${expect} drawn, ${p.drawn} drawn`);
  }
  if (!ok) unexplained++;
  if (!quiet || !ok) say(`${ok ? "  " : "XX"} ${p.key.padEnd(46).slice(0, 46)} lines ${p.lines.join(",").padEnd(8)} needed ${fmt(p.needed)}${p.unit !== "pcs" ? " " + p.unit : ""} (spares ${p.spares})  drawn ${p.drawn}${p.unit === "m" ? ` (${fmt(unitDrawn)} m)` : ""}  : ${why.join("; ")}`);
}
say(`unexplained: ${unexplained}`);
if (unexplained) fails.push(`${unexplained} parts with unexplained drawn counts`);

/* 3. items with no part number */
hr("3. scene devices / cables / items with no part number");
const groups = new Map();
for (const u of S.unmapped.list) {
  const key = `${u.role}: ${u.reason || (u.role === "assembly" ? "drawn as its pads" : "")}`.replace(/part of [^:]+$/, "part of <its end device>");
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(u.follows ? `${u.id}->${u.follows}` : u.id);
}
for (const [k, ids] of groups) say(`  ${String(ids.length).padStart(3)}  ${k}\n       ${ids.join(" ")}`);
say(`no part number: ${S.unmapped.total}; unexplained (role 'part' with no part): ${S.unmapped.unexplained}`);
if (S.unmapped.unexplained) fails.push(`${S.unmapped.unexplained} items with no part number`);
if (S.fallback.length) say(`fallback mappings (review): ${S.fallback.map((f) => `${f.id} -> ${f.pn} (${f.rule})`).join("; ")}`);
else say("fallback mappings: none");

/* 4. red / normal */
hr("4. red (missing) / normal");
say(`items: ${S.red.items} red, ${S.normal.items} normal (of ${S.items.total}); counted instances: ${S.red.counted} red, ${S.normal.counted} normal`);
const redBy = {};
const normBy = {};
for (const i of M.items) { const k = `${i.type}:${i.kind}`; (i.missing ? redBy : normBy)[k] = ((i.missing ? redBy : normBy)[k] || 0) + 1; }
say(`  red by kind:    ${Object.entries(redBy).map(([k, v]) => `${k} ${v}`).join(", ")}`);
say(`  normal by kind: ${Object.entries(normBy).map(([k, v]) => `${k} ${v}`).join(", ")}`);
say("  parts with drawn instances (key: drawn / in stock / red):");
for (const p of M.parts.filter((q) => !q.not_drawn)) say(`    ${p.missing ? "RED " : "ok  "} ${p.key.padEnd(46).slice(0, 46)} drawn ${String(p.drawn).padStart(3)}  in stock ${fmt(p.in_stock).padStart(6)}${p.unit === "m" ? " m" : "  "}  red ${String(p.missing).padStart(3)}   [${p.in_stock_source}]`);
say("  parts not drawn (key: needed / in stock / short / why):");
for (const p of M.parts.filter((q) => q.not_drawn)) say(`         ${p.key.padEnd(46).slice(0, 46)} needed ${fmt(p.needed).padStart(6)} ${p.unit.padEnd(4)} in stock ${fmt(p.in_stock).padStart(5)}  short ${fmt(p.short).padStart(6)}  ${p.not_drawn_why}`);

/* 5. procurement sheet */
hr("5. procurement sheet matches");
for (const p of M.parts) {
  const s = p.sheet.length ? p.sheet.map((h) => `row ${h.row} '${h.mpn || h.desc}' x${h.mult} [${h.how}${h.score != null ? " " + h.score : ""}]${h.in_stock ? ` In-stock '${h.in_stock}'` : ""}`).join(" + ") : "-- no sheet row";
  if (!quiet || !p.sheet.length) say(`  ${p.key.padEnd(46).slice(0, 46)} ${s}${p.ceragon_pn ? `  Ceragon PN ${p.ceragon_pn}` : ""}`);
}
say(`sheet rows with no parts-list part: ${S.sheet.unmatched.length}${S.sheet.unmatched.length ? "\n" + S.sheet.unmatched.map((r) => `    row ${r.row}: ${r.desc} (${r.mpn || "no P/N"}, ${r.amount})`).join("\n") : ""}`);
const conflict = M.parts.filter((p) => p.unit_conflict);
if (conflict.length) { say(`parts merged from lines in different units: ${conflict.map((p) => p.key).join(", ")}`); fails.push("unit conflicts"); }
const badStock = M.parts.filter((p) => p.in_stock_bad);
if (badStock.length) { say(`In-stock values not understood: ${badStock.map((p) => p.key).join(", ")}`); fails.push("In-stock values not understood"); }

/* 6. precision */
hr("6. precision");
const P = new Map(scene.ports.map((p) => [p.id, p]));
const D = new Map(scene.devices.map((d) => [d.id, d]));
const near = (a, b, tol = 0.05) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= tol;
let bad = 0;
// devices: the item's box is the twin box, exactly
for (const d of scene.devices) {
  const it = byId.get(d.id);
  const b = boxToKit(d.pos, d.size);
  if (!near(it.geom.min, b.min, 1e-9) || !near(it.geom.max, b.max, 1e-9) || JSON.stringify(it.twin.pos) !== JSON.stringify(d.pos) || JSON.stringify(it.twin.size) !== JSON.stringify(d.size)) { bad++; say(`  device ${d.id}: box differs from the twin`); }
}
say(`devices at their exact twin box: ${scene.devices.length - bad} of ${scene.devices.length}`);
// cables: route ends on its two ports; length agrees with route_mm; diameter is the twin's
let ends = 0, lens = 0, dias = 0, joints = 0;
for (const c of scene.cables) {
  const it = byId.get(c.id);
  const r = it.geom.route;
  const a = toKit(P.get(c.a).pos), b = toKit(P.get(c.b).pos);
  if (!near(r[0], a) || !near(r[r.length - 1], b)) { ends++; say(`  cable ${c.id}: route does not end on ${c.a} / ${c.b}`); }
  if (Math.abs(it.geom.length - c.route_mm) > 1) { lens++; say(`  cable ${c.id}: route length ${it.geom.length.toFixed(1)} vs route_mm ${c.route_mm}`); }
  if (it.geom.dia !== c.dia) dias++;
  if (it.hints.joint) joints++;
}
say(`cables ending on their two ports: ${scene.cables.length - ends} of ${scene.cables.length}; route length = route_mm (1 mm): ${scene.cables.length - lens}; twin diameter: ${scene.cables.length - dias}; zero-length flange joints: ${joints}`);
bad += ends + lens + dias;
// pads fill their stacks exactly, from IN to OUT
let padBad = 0;
for (const s of M.items.filter((i) => i.kind === "padstack")) {
  const pads = s.members.map((id) => byId.get(id));
  const d = D.get(s.id);
  const pin = P.get(`${s.id}.in`), pout = P.get(`${s.id}.out`);
  const okEnds = near(pads[0].geom.from, toKit(pin.pos), 1e-6) && near(pads[pads.length - 1].geom.to, toKit(pout.pos), 1e-6);
  const okChain = pads.every((p, i) => !i || near(p.geom.from, pads[i - 1].geom.to, 1e-6));
  const okLen = Math.abs(pads.reduce((t, p) => t + p.geom.length, 0) - d.stack_mm) < 0.05 && Math.abs(s.geom.axis.pads_len - d.stack_mm) < 0.05;
  const okPn = pads.every((p, i) => p.pad_pn === d.pads[i].pn && p.pn);
  // each pad inside the stack's twin bounding box
  const bb = boxToKit(d.pos, d.size);
  const inBox = pads.every((p) => [p.geom.from, p.geom.to].every((q) => q.every((v, k) => v >= bb.min[k] - 1e-6 && v <= bb.max[k] + 1e-6)));
  if (!(okEnds && okChain && okLen && okPn && inBox)) { padBad++; say(`  stack ${s.id}: ends ${okEnds} chain ${okChain} length ${okLen} pn ${okPn} in box ${inBox}`); }
}
const stacks = M.items.filter((i) => i.kind === "padstack").length;
say(`pad stacks whose pads run IN to OUT, end to end, at the twin pad lengths and part numbers: ${stacks - padBad} of ${stacks} (${M.items.filter((i) => i.type === "pad").length} pads)`);
bad += padBad;
// port parts sit on a port (cabled, except a load on a free port)
let ppBad = 0;
for (const i of M.items.filter((q) => q.type === "portpart")) {
  const p = P.get(i.hints.port);
  if (!p || !near(i.geom.at, toKit(p.pos), 1e-9)) { ppBad++; say(`  port part ${i.id}: not on its port`); continue; }
  if (i.kind === "load" ? !!i.hints.cable : !i.hints.cable) { ppBad++; say(`  port part ${i.id}: ${i.kind === "load" ? "load on a cabled port" : "port carries no cable"}`); }
}
say(`port parts on their port: ${M.items.filter((q) => q.type === "portpart").length - ppBad} of ${M.items.filter((q) => q.type === "portpart").length}`);
bad += ppBad;
// every cabled port of a drawn device is listed with its cable
const cabledPorts = new Set(scene.cables.flatMap((c) => [c.a, c.b]));
let listed = 0;
for (const i of M.items) for (const p of i.ports || []) if (p.cable) listed++;
say(`cabled ports listed on their device items: ${listed} of ${cabledPorts.size}`);
if (listed !== cabledPorts.size) bad++;
// axis map: proper rotation, rack front faces +y, table runs +x
const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
const front = toKit([0, 0, -1]);
say(`axis map ${M.axes.map}: det ${det(M.axes.matrix)}, twin front (-z) -> kit [${front}], twin up (+y) -> kit [${toKit([0, 1, 0])}], twin right (+x) -> kit [${toKit([1, 0, 0])}]`);
if (det(M.axes.matrix) !== 1) bad++;
if (bad) fails.push(`${bad} precision failures`);

/* 7. missing rule spot checks */
hr("7. missing rule");
let ruleBad = 0;
for (const p of M.parts.filter((q) => !q.not_drawn)) {
  const inst = p.instances.map((id) => byId.get(id));
  const sorted = [...p.instances].sort(naturalCompare);
  if (sorted.join() !== p.instances.join()) { ruleBad++; say(`  ${p.key}: instances not in id order`); }
  // prefix rule: no normal instance after a red one
  const firstRed = inst.findIndex((i) => i.counts.some((c) => c.pn === p.key) && i.missing && i.counts.length === 1);
  if (firstRed >= 0 && inst.slice(firstRed).some((i) => !i.missing)) { ruleBad++; say(`  ${p.key}: a normal instance after a red one`); }
  if (p.unit !== "m" && p.drawn - p.missing !== Math.min(p.drawn, Math.floor(p.in_stock))) { ruleBad++; say(`  ${p.key}: normal ${p.drawn - p.missing} != min(drawn ${p.drawn}, in stock ${p.in_stock})`); }
}
const follow = M.items.filter((i) => i.role === "included");
const followBad = follow.filter((i) => i.missing !== byId.get(i.follows).missing);
say(`parts drawn in id order, first min(in_stock, drawn) normal: ${ruleBad ? "FAIL " + ruleBad : "ok"}; included things red with their host: ${follow.length - followBad.length} of ${follow.length}`);
const asm = M.items.filter((i) => i.role === "assembly");
say(`pad stacks red when any pad is: ${asm.filter((s) => s.missing === s.members.some((m) => byId.get(m).missing)).length} of ${asm.length}`);
if (ruleBad || followBad.length) fails.push("missing rule");

const json = arg("--json", null);
if (json) writeFileSync(json, JSON.stringify(M, null, 1));

hr("result");
say(fails.length ? `FAIL: ${fails.join("; ")}` : "model check passed");
process.exitCode = fails.length ? 1 : 0;

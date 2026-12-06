// PoC 1 conducted Terragraph bench (UNITY-6G) as an Anatomy figure: one card with two views, the rack and bench from
// the front right (Fig 1) and from the rear left (Fig 2), every device, pad, port part and cable at its twin place,
// every missing part (per part number, see model.mjs MISSING RULE) in the red status tone with a hatch, and a panel of
// every part number beside it: select one to light its drawn instances (or click a part in the drawing).
//
//   node figures/poc1_anatomy/build.mjs [--scene f] [--parts f] [--stock f] [--out dir] [--audit] [--view front|rear]
//                                       [--fast] [--cache file]
//
// Defaults read the live out/ files (out/twin/poc1_scene.json, out/poc1_parts_list.csv,
// out/email/poc1_procurement_sheet.csv). Writes out/poc1_anatomy.html (dark), out/poc1_anatomy-light.html (the same
// page starting light; both pages also switch theme with a button) and out/poc1_anatomy_manifest.json.
//   --audit   each view is checked by the kit's audit (audit_run.mjs); the run ends "audit passed" (exit 0) or
//             "audit failed: n problems" (exit 1)
//   --fast    skip the painter's-order settle (a quick look only: the order is not measured)
//   --cache f a development aid for page work: reuse the views an earlier run wrote to f when the inputs and the
//             drawing modules are unchanged (by file time), with that run's audit results; an --audit run never reads
//             the cache (it draws and audits again) but writes it
// The page is checked with the skill's scripts (vendor/anatomy/scripts): lines.mjs on both theme pages (and with
// #view=rear), capture.mjs and drive.mjs; page_check.json is a drive.mjs action list that exercises selection, hash,
// views and zoom.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "./model.mjs";
import { buildView } from "./geometry.mjs";
import { auditView, UNIT, CROWD_DEPTH_MM } from "./audit_run.mjs";
import { pageOf } from "./page.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "..", "out");
const arg = (name, dflt) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : dflt;
};
const scenePath = arg("--scene", join(OUT, "twin", "poc1_scene.json"));
const partsPath = arg("--parts", join(OUT, "poc1_parts_list.csv"));
const stockPath = arg("--stock", join(OUT, "email", "poc1_procurement_sheet.csv"));
const outDir = arg("--out", OUT);
const only = arg("--view", null);
const auditing = process.argv.includes("--audit");
const fast = process.argv.includes("--fast");
const cachePath = arg("--cache", null);

const t0 = Date.now();
const M = load(scenePath, partsPath, stockPath);

// The two views. Fig 1 from the front right: the rack front faces +y (kit), the table runs off along +x, so an
// azimuth of 62 deg shows the rack's front (sin 62 = 0.88 of it) and its right side with the bridge and the table,
// at 26 deg up so the table top reads. Fig 2 from the rear left: azimuth 232 shows the rack's rear (0.79) and its left
// side (0.62) with the power riser and the wall things in front of it, the table behind; 34 deg up to look down onto
// the PDUs past the wall things.
export const VIEWS = [
  { key: "front", fig: "Fig 1", title: "PoC 1 bench · front right", azimuth: 62, elevation: 26, width: 1400 },
  { key: "rear", fig: "Fig 2", title: "PoC 1 bench · rear left", azimuth: 232, elevation: 34, width: 1400 },
];

/* ---- the views: drawn (or, for page work, taken from the cache) ---- */
const r1 = (v) => Math.round(v * 10) / 10;
const stamp = () => Object.fromEntries([scenePath, partsPath, stockPath, ...["model.mjs", "geometry.mjs"].map((f) => join(HERE, f))].map((f) => [f, statSync(f).mtimeMs]));
function summarize(view, V) {
  return {
    ...view,
    width: V.width,
    height: V.height,
    body: V.body,
    drawn: [...V.drawn.entries()].map(([id, d]) => [id, { n: d.n, min: d.min, max: d.max }]),
    px_per_mm: Math.round(V.P.scale * Math.sqrt(1.6) * 1000) / 1000,
    painter_items: V.R.items.length,
    solids: V.R.solids.length,
    tube_runs: V.R.tubes.length,
    cables: V.stats.cables,
    chunks: V.stats.chunks,
    plug_shells: V.stats.shells,
    looms: V.stats.looms,
    short_plugs: V.stats.shortPlugs,
    route_spikes_removed: V.stats.spikes,
    max_route_deviation_mm: r1(Math.max(...V.routes.filter((x) => !x.joint).map((x) => x.dev))),
    max_route_deviation_axis_mm: r1(Math.max(...V.routes.filter((x) => !x.joint).map((x) => x.devAxis))),
    route_deviation_mm: Object.fromEntries(V.routes.filter((x) => !x.joint && x.dev > 3).sort((a, b) => b.dev - a.dev).map((x) => [x.c.id, { drawn: r1(x.dev), axis: r1(x.devAxis) }])),
    elbows: V.stats.elbows ?? 0,
    jogs_smoothed: V.stats.jogs,
    harnesses: V.stats.harnesses,
    depth_breaks: V.stats.depthBreaks ?? {},
    device_precision_mm: V.stats.precision,
    settle_s: V.stats.settleSeconds,
    audit: V.audit ?? null,
  };
}
let cached = null;
if (cachePath && !auditing && existsSync(cachePath)) {
  const c = JSON.parse(readFileSync(cachePath, "utf8"));
  if (JSON.stringify(c.stamp) === JSON.stringify(stamp()) && c.fast === fast) cached = c.views;
  else console.log("cache: inputs or drawing changed, drawing again");
}
const built = [];
let failed = 0;
for (const view of VIEWS) {
  if (only && view.key !== only) continue;
  const hit = cached?.find((v) => v.key === view.key);
  if (hit) {
    built.push(hit);
    console.log(`${view.key}: from the cache · ${hit.width} x ${hit.height} · ${hit.painter_items} painter's items`);
    continue;
  }
  const t = Date.now();
  // a depth-order problem between tube chunks (two cables crossing twice within one chunk each) is met by breaking
  // those chunks in the middle and drawing the view again (at most twice); the breaks are recorded in the manifest
  const extraBreaks = new Map();
  let V = buildView(M, { ...view, fast, extraBreaks });
  let res = null;
  for (let attempt = 0; auditing && attempt < 3; attempt++) {
    if (attempt) console.log(`${view.key}: drawing again with ${[...extraBreaks.values()].flat().length} chunk breaks for depth order (${[...extraBreaks.keys()].join(", ")})`);
    if (attempt) V = buildView(M, { ...view, fast, extraBreaks });
    console.log(`-- audit ${view.key} --`);
    const reviewFile = join(HERE, "crowd_review.json");
    const review = existsSync(reviewFile) ? JSON.parse(readFileSync(reviewFile, "utf8"))[view.key] ?? {} : {};
    res = auditView(V.R, V.P, { crowd: V.crowd, links: V.links, review });
    const chunks = res.result.depth.problems.flatMap((d) => [d.front, d.back]).filter((n) => V.stats.chunkSpans[n]);
    if (!res.count || !chunks.length || attempt === 2) break;
    for (const n of new Set(chunks)) {
      const id = n.slice(0, n.lastIndexOf(":"));
      const [a, b] = V.stats.chunkSpans[n];
      extraBreaks.set(id, [...(extraBreaks.get(id) ?? []), (a + b) / 2]);
    }
  }
  V.stats.depthBreaks = Object.fromEntries([...extraBreaks].map(([id, list]) => [id, list.map((x) => Math.round(x * 10) / 10)]));
  console.log(`${view.key}: az ${view.azimuth} el ${view.elevation} · ${V.width} x ${V.height} · ${(V.P.scale * Math.sqrt(1.6)).toFixed(3)} px/mm · ${V.R.items.length} painter's items · ${V.R.solids.length} solids · ${V.R.tubes.length} tube runs · ${V.stats.cables} cables · ${V.stats.looms.length} looms · settle ${V.stats.settleSeconds}s · ${((Date.now() - t) / 1000).toFixed(1)} s`);
  if (auditing) {
    failed += res.count;
    V.audit = { failures: res.count, times: res.times, crowding_excused: res.excused.map((c) => ({ a: c.a, b: c.b, where: c.where, gap_px: Math.round(c.gap * 100) / 100, depth_mm: Math.round(c.depth * 10) / 10, screen: c.screen.map((v) => Math.round(v * 10) / 10), review: c.review })), crowding_not_reviewed: res.excused.filter((c) => !c.review).length };
    console.log(`${view.key}: ${res.count ? `audit failed: ${res.count} problems` : "audit passed"}`);
  }
  built.push(summarize(view, V));
}
if (cachePath && !cached) writeFileSync(cachePath, JSON.stringify({ stamp: stamp(), fast, views: built }));
for (const v of built) v.drawnMap = new Map(v.drawn);

/* ---- words: true to the model ---- */
const byId = new Map(M.items.map((i) => [i.id, i]));
const count = (f) => M.items.filter(f).length;
const devicesIn = (g) => count((i) => i.type === "device" && i.role !== "assembly" && i.hints?.group === g);
const fileTime = (f) => statSync(f).mtime.toISOString().slice(0, 16).replace("T", " ");
const dates = { scene: fileTime(scenePath), parts: fileTime(partsPath), stock: fileTime(stockPath) };
const nPads = count((i) => i.type === "pad");
const nPortParts = count((i) => i.type === "portpart");
const nCables = count((i) => i.type === "cable");
const nStacks = count((i) => i.role === "assembly");
const units = M.rack?.units ?? byId.get("RACK")?.rack?.units;
// the drawing's precision, from the views: devices against their twin boxes, cable centre lines against the twin polylines
const maxOf = (f) => Math.max(0, ...built.map(f));
const devMm = maxOf((v) => Math.max(0, ...v.device_precision_mm.map((d) => d.mm)));
const axisMm = maxOf((v) => v.max_route_deviation_axis_mm);
const bentMm = maxOf((v) => v.max_route_deviation_mm);
const allTwice = built.length > 1 && M.items.every((it) => built.every((v) => v.drawnMap.has(it.id)) || !built.some((v) => v.drawnMap.has(it.id)));
const CAPTION = {
  front: `The PoC 1 conducted bench (${M.meta.drawing}) from the front right: the ${units}U rack (${devicesIn("rack")} devices) and the bench table (${devicesIn("table")} devices), with every device, every pad of the ${nStacks} pad stacks (${nPads}), every part in a port (${nPortParts}) and every one of the ${nCables} cables of the digital twin drawn at its twin place. Devices sit at their twin position and size (within ${Math.max(0.5, Math.ceil(devMm * 10) / 10)} mm); each cable ends on its two twin ports with its twin diameter, its centre line within ${Math.ceil(axisMm)} mm of the twin route where short lane jogs are eased, and within ${Math.ceil(bentMm)} mm where its corners are bent to the drawing's bend radius.`,
  rear: `The same bench from the rear left: the rear of the rack with its power distribution and rear connectors, and the cabling between rack, wall and table. The lab wall is cut away: a section of it is kept behind its sockets, earth bar and arrestor, and where the GNSS lead comes down inside it from the roof antenna, with the skirting along the floor.${allTwice ? " Every item is drawn in both views." : ""}`,
};
const nMissing = M.parts.filter((p) => p.short > 1e-9).length;
const contained = M.parts.filter((p) => p.in_stock_source === "contained");
const RULE = `Missing, per part number: needed is the parts-list quantity summed over its lines, in stock is the procurement sheet's In-stock value where it is filled, otherwise the whole need when the parts-list status says 'on hand', otherwise 0${contained.length ? `; parts that ship inside drawn lab property (${contained.map((p) => p.pn).join(", ")}) follow their hosts` : ""}; the drawn instances are taken in id order and every one beyond the stock is drawn red (bulk cable run by run, in metres).`;
const DATE_LINE = `Data: twin scene of ${dates.scene}, parts list of ${dates.parts}, procurement sheet of ${dates.stock} (file times, UTC); ${nMissing} of ${M.parts.length} part numbers short today.`;

/* ---- the manifest: per drawn model item its part, kind, views, world box (mm) and red flag; per view the counts ---- */
const items = [];
for (const it of M.items) {
  const per = built.map((v) => ({ view: v.key, d: v.drawnMap.get(it.id) })).filter((x) => x.d);
  if (!per.length) continue;
  const min = [0, 1, 2].map((i) => Math.min(...per.map((x) => x.d.min[i])));
  const max = [0, 1, 2].map((i) => Math.max(...per.map((x) => x.d.max[i])));
  items.push({
    id: it.id,
    pn: it.pn,
    select: it.select,
    kind: it.kind,
    type: it.type,
    role: it.role,
    views: per.map((x) => x.view),
    painter_items: Object.fromEntries(per.map((x) => [x.view, x.d.n])),
    bbox_mm: { min: min.map(r1), max: max.map(r1) },
    red: Boolean(it.missing),
    follows: it.follows ?? null,
  });
}
const drawnIds = new Set(items.map((x) => x.id));
const assemblies = M.items.filter((it) => it.role === "assembly").map((it) => ({ id: it.id, pn: it.pn, kind: it.kind, red: Boolean(it.missing), members: M.items.filter((p) => p.hints?.parent === it.id && p.type === "pad").map((p) => p.id) }));
const notDrawn = M.items.filter((it) => !drawnIds.has(it.id) && it.role !== "assembly").map((it) => ({ id: it.id, kind: it.kind, why: it.type === "cable" ? "zero-length joint drawn as its gasket" : "not drawn" }));
const manifest = {
  generated: new Date().toISOString(),
  inputs: { scene: scenePath, parts: partsPath, stock: stockPath, dates },
  axes: M.axes,
  views: built.map((v) => ({
    key: v.key,
    fig: v.fig,
    azimuth: v.azimuth,
    elevation: v.elevation,
    viewbox: [v.width, v.height],
    px_per_mm: v.px_per_mm,
    drawn_items: v.drawn.length,
    painter_items: v.painter_items,
    solids: v.solids,
    tube_runs: v.tube_runs,
    cables: v.cables,
    chunks: v.chunks,
    plug_shells: v.plug_shells,
    red_items: v.drawn.filter(([id]) => byId.get(id)?.missing).length,
    looms: v.looms,
    short_plugs: v.short_plugs,
    route_spikes_removed: v.route_spikes_removed,
    max_route_deviation_mm: v.max_route_deviation_mm,
    max_route_deviation_axis_mm: v.max_route_deviation_axis_mm,
    route_deviation_mm: v.route_deviation_mm,
    elbows: v.elbows,
    jogs_smoothed: v.jogs_smoothed,
    harnesses: v.harnesses,
    depth_breaks: v.depth_breaks,
    device_precision_mm: v.device_precision_mm,
    audit: v.audit,
  })),
  items,
  assemblies,
  not_drawn: notDrawn,
  parts: M.parts.map((p) => ({ key: p.key, pn: p.pn, group: p.group, needed: p.needed, unit: p.unit, in_stock: p.in_stock, in_stock_source: p.in_stock_source, short: p.short, drawn: p.drawn, missing: p.missing, not_drawn: p.not_drawn, not_drawn_why: p.not_drawn_why || undefined, ceragon_pn: p.ceragon_pn || undefined })),
  page: null,
  audit: auditing
    ? { units_mm: UNIT, crowd_depth_mm: CROWD_DEPTH_MM, failures: failed }
    : built.every((v) => v.audit)
      ? { units_mm: UNIT, crowd_depth_mm: CROWD_DEPTH_MM, failures: built.reduce((s, v) => s + v.audit.failures, 0), from_cache: true }
      : null,
};

/* ---- the pages ---- */
const pageViews = built.map((v) => {
  const ids = v.drawn.map(([id]) => id);
  const red = ids.filter((id) => byId.get(id)?.missing).length;
  return {
    key: v.key,
    fig: v.fig,
    title: v.title,
    caption: `${v.fig}. ${CAPTION[v.key] ?? ""}`,
    width: v.width,
    height: v.height,
    body: v.body,
    ids,
    label: `${v.fig}, ${v.title}: the PoC 1 conducted bench, ${ids.length} items of the digital twin drawn, ${red} of them red (missing).`,
  };
});
mkdirSync(outDir, { recursive: true });
const pageInfo = {};
for (const theme of ["dark", "light"]) {
  const page = pageOf({ theme, M, views: pageViews, data: { title: "PoC 1 bench anatomy", dates, rule: RULE, dateLine: DATE_LINE } });
  const name = theme === "light" ? "poc1_anatomy-light.html" : "poc1_anatomy.html";
  writeFileSync(join(outDir, name), page);
  pageInfo[theme] = { file: name, bytes: Buffer.byteLength(page) };
  console.log("wrote", name, `${(Buffer.byteLength(page) / 1024 / 1024).toFixed(2)} MB`);
}
manifest.page = { ...pageInfo, part_numbers: M.parts.length, part_numbers_short: nMissing, caption: CAPTION, rule: RULE, data_line: DATE_LINE };
manifest.precision = { device_mm: devMm, route_axis_mm: axisMm, route_bent_mm: bentMm, note: "route_axis: the eased polyline before its bends against the twin polyline; route_bent: the drawn centre line with its bends; both two-sided (Hausdorff), per cable in views[].route_deviation_mm" };
writeFileSync(join(outDir, "poc1_anatomy_manifest.json"), JSON.stringify(manifest, null, 1));
console.log(`wrote poc1_anatomy_manifest.json · ${items.length} drawn items · ${M.items.filter((i) => i.missing).length} red in the model · ${M.parts.length} part numbers, ${nMissing} short`);
console.log(`total ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (auditing) {
  console.log(failed ? `audit failed: ${failed} problem${failed === 1 ? "" : "s"}` : "audit passed");
  if (failed) process.exitCode = 1;
}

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
//   --audit   each view is checked by the kit's audit (audit_run.mjs), then the written light page by the page probe
//             (page_probe.mjs, headless Chromium: a farther cable seen on top of a nearer one, a chunk its gap mask
//             cuts away answering hover, a click or the hidden check); the run ends "audit passed" (exit 0) or
//             "audit failed: n problems" (exit 1)
//   --fast    a coarse painter's-order settle (overlaps measured on a 2 px raster instead of 0.25 px): what stands on
//             the table top or a shelf is still drawn after it, but items that only touch may overlap in the wrong
//             order: the pads and SMA cables on the Spider-box faces can come out behind the box fronts (a quick look
//             at the drawing while working on it; to preview a stock change use the plain build, about a minute, as
//             the pads are the largest red group; never for the audit). The build log says so.
//   --cache f a development aid for page work: reuse the views an earlier run wrote to f when the inputs and the
//             drawing modules are unchanged (by file time), with that run's audit results; an --audit run never reads
//             the cache (it draws and audits again) but writes it
// An In-stock value the model cannot read ('TBC', '10 pcs' for a part counted in metres, '1 box' of unknown size) is
// counted 0: the build prints a warning per part (and the page tags its row 'stock not understood'); model_check.mjs
// fails on it.
// The page is checked with the skill's scripts (vendor/anatomy/scripts): lines.mjs on both theme pages, capture.mjs and
// drive.mjs; page_check.json is a drive.mjs action list that exercises selection, hash, views, zoom, a mid-list row
// click and a click on the lowest row that shows whole (neither row may move; a second click on the same spot clears
// it), a click-through pick (the readout names the picked instance), a touch tap on a part 10 px from the one tapped
// before (it must pick that part, not the next one in the first tap's stack) and a hover and a click inside the gap
// mask of the E1-E2 radio's DC lead beside its fibre (they must name the radio or the fibre drawn there, not the lead):
//   export CHROME_PATH=/opt/pw-browsers/chromium
//   node vendor/anatomy/scripts/lines.mjs out/poc1_anatomy.html            (and out/poc1_anatomy-light.html)
//   node vendor/anatomy/scripts/lines.mjs "file://$PWD/out/poc1_anatomy.html#view=rear"   (a hash needs the file:// URL:
//                                         a plain path takes '#view=rear' as part of the file name; the same for -light)
//   node vendor/anatomy/scripts/drive.mjs out/poc1_anatomy.html --actions figures/poc1_anatomy/page_check.json

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "./model.mjs";
import { buildView } from "./geometry.mjs";
import { auditView, UNIT, CROWD_DEPTH_MM } from "./audit_run.mjs";
import { pageOf } from "./page.mjs";
import { pageProbe } from "./page_probe.mjs";
import { cameraBasis } from "../../vendor/anatomy/kit/audit.mjs";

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
if (fast) console.log("fast preview: depth order not settled (pads and cables on the Spider-box faces may be drawn behind the box fronts); preview a stock change with the plain build");
const M = load(scenePath, partsPath, stockPath);
// an In-stock value that could not be read is counted 0: say so (the page tags the row too)
for (const p of M.parts.filter((q) => q.in_stock_bad)) console.warn(`warning: ${p.key}: In-stock not understood, counted 0 (${p.in_stock_how})`);
for (const r of M.sheet_only.filter((q) => q.in_stock_bad)) console.warn(`warning: sheet row ${r.row} (${r.desc}): In-stock not understood (${r.in_stock_how})`);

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
    shelf_rear_brackets: V.stats.brackets ?? [],
    wall_cut_away: V.stats.wallCut ?? [],
    settle_s: V.stats.settleSeconds,
    // the parallel-run gaps: masks on the farther cables' own chunks (cables masked, chunks masked, strokes)
    gap_masks: V.stats.gapMasks ?? null,
    audit: V.audit ?? null,
    // (the audit's wrong cable/cable samples, for the page probe; not written to the manifest)
    tubeWrong: V.tubeWrong ?? [],
  };
}
// the arc length along a cable's drawn route, within [a, b], whose screen point is nearest `at` (1 mm steps)
function arcNear(V, id, a, b, at) {
  const rc = V.routes.find((x) => x.c.id === id);
  if (!rc) return null;
  const cam = cameraBasis(V.P);
  const flat = (p) => [cam.origin[0] + (p[0] * cam.R[0] + p[1] * cam.R[1] + p[2] * cam.R[2]) * cam.k, cam.origin[1] + (p[0] * cam.D[0] + p[1] * cam.D[1] + p[2] * cam.D[2]) * cam.k];
  let s = 0, best = null, bd = Infinity;
  for (let i = 0; i + 1 < rc.route.length; i++) {
    const p = rc.route[i], q = rc.route[i + 1];
    const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const n = Math.max(1, Math.ceil(L));
    for (let j = 0; j <= n; j++) {
      const t = j / n, at3 = s + L * t;
      if (at3 < a || at3 > b) continue;
      const f = flat([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]);
      const d = Math.hypot(f[0] - at[0], f[1] - at[1]);
      if (d < bd) (bd = d), (best = at3);
    }
    s += L;
  }
  return best;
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
    res = auditView(V.R, V.P, { crowd: V.crowd, links: V.links, review, parallel: V.parallel });
    // (and a cable/cable pair drawn the wrong way round where they overlap by more than the kit's least region, which
    // the solve could not order: its chunks are broken too, so the order can flip along them)
    const tubeChunks = (res.result.tube ?? []).flatMap((d) => [d.front, d.back]).filter((n) => V.stats.chunkSpans[n]);
    // each chunk with the screen point of its problem (null: none known)
    const chunks = [...[...res.result.depth.problems, ...res.result.thin, ...(res.result.tube ?? [])].flatMap((d) => [[d.front, d.at], [d.back, d.at]]), ...res.parallel.flatMap((x) => x.wrong.flatMap((w) => w.split(" under ").map((n) => [n, null])))].filter(([n]) => V.stats.chunkSpans[n]);
    if ((!res.count && !tubeChunks.length) || !chunks.length || attempt === 2) break;
    // Where the problem's point is known, the chunk is broken 12 mm either side of it (the stretch there gets its own
    // order: a long chunk that passes behind a panel at one end and in front of another cable at the other cannot be
    // ordered whole, and a break in its middle may not fall between the two); else in the middle.
    const done = new Set();
    for (const [n, at] of chunks) {
      if (done.has(n + "|" + at)) continue;
      done.add(n + "|" + at);
      const id = n.slice(0, n.lastIndexOf(":"));
      const [a, b] = V.stats.chunkSpans[n];
      const s = at ? arcNear(V, id, a, b, at) : null;
      const cuts = s === null ? [(a + b) / 2] : [s - 12, s + 12].filter((x) => x > a + 2 && x < b - 2);
      extraBreaks.set(id, [...(extraBreaks.get(id) ?? []), ...(cuts.length ? cuts : [(a + b) / 2])]);
    }
  }
  V.stats.depthBreaks = Object.fromEntries([...extraBreaks].map(([id, list]) => [id, list.map((x) => Math.round(x * 10) / 10)]));
  console.log(`${view.key}: az ${view.azimuth} el ${view.elevation} · ${V.width} x ${V.height} · ${(V.P.scale * Math.sqrt(1.6)).toFixed(3)} px/mm · ${V.R.items.length} painter's items · ${V.R.solids.length} solids · ${V.R.tubes.length} tube runs · ${V.stats.cables} cables · ${V.stats.looms.length} looms · settle ${V.stats.settleSeconds}s · ${((Date.now() - t) / 1000).toFixed(1)} s`);
  if (auditing) {
    failed += res.count;
    V.tubeWrong = res.tubeWrong;
    V.audit = { failures: res.count, times: res.times, crowding_excused: res.excused.map((c) => ({ a: c.a, b: c.b, where: c.where, gap_px: Math.round(c.gap * 100) / 100, depth_mm: Math.round(c.depth * 10) / 10, screen: c.screen.map((v) => Math.round(v * 10) / 10), review: c.review })), crowding_not_reviewed: res.excused.filter((c) => !c.review).length + res.parallelNotReviewed, parallel_runs: res.parallel.map((x) => ({ kind: x.kind, near: x.near, far: x.far, px: Math.round(x.len * 10) / 10, at: x.at.map((v) => Math.round(v * 10) / 10), depth_mm: Math.round(x.depth), far_shown: Math.round(x.shown * 100) / 100, hidden: x.hidden || undefined, treat: x.hidden ? undefined : x.treat, gapped: x.gapped, ordered: x.ordered || undefined, review: x.review ?? undefined })), gap_probe_problems: res.result.gapProbe?.length ?? 0 };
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
// a shelf drawn as its platform at the bottom of its twin slot, a 4-post shelf's rear brackets (support hardware the
// twin does not model, outside its box, at a schematic height) and a wall riser cut away in a view where it would hide
// the rack: said in the captions
const brackets = new Set(built.flatMap((v) => (v.shelf_rear_brackets ?? []).map((b) => b.shelf)));
const platforms = new Map(built.flatMap((v) => v.device_precision_mm.filter((d) => d.platform_mm).map((d) => [d.id, d])));
const platU = [...new Set([...platforms.values()].map((d) => Math.round(d.platform_mm / 44.45)))];
const clearU = [...new Set([...platforms.values()].map((d) => Math.round(d.clear_above_mm / 44.45)))].sort();
const rearCut = built.find((v) => v.key === "rear")?.wall_cut_away ?? [];
const cutThings = [...new Set(rearCut.flatMap((w) => w.cut_away ?? []))];
const oneView = M.items.filter((it) => built.some((v) => v.drawnMap.has(it.id)) && !built.every((v) => v.drawnMap.has(it.id)));
const said = (ids) => ids.map((id) => byId.get(id)?.kind === "antenna" ? "the roof antenna" : id).join(", ");
// an earth bar on a rear rack post (inside the rack's footprint, in its rear half): from the front right it stands
// behind the rack, so Fig 1 draws it but it shows only as a dashed box when selected (Fig 2 shows it)
const rackG = byId.get("RACK")?.geom;
const rearBars = rackG ? M.items.filter((i) => i.type === "device" && i.kind === "earthbar" && i.geom.min[0] >= rackG.min[0] - 1 && i.geom.max[0] <= rackG.max[0] + 1 && i.geom.min[1] >= rackG.min[1] - 1 && i.geom.max[1] < (rackG.min[1] + rackG.max[1]) / 2) : [];
const barSide = (i) => ((i.geom.min[0] + i.geom.max[0]) / 2 < (rackG.min[0] + rackG.max[0]) / 2 ? "rear-left" : "rear-right");
// the bench table is drawn whole and to scale (every drawn item stays in frame), so in both views its far end is bare
// table and floor and the rack takes a small share of the card at 1:1: said, with how to get closer
const table = M.items.find((i) => i.kind === "table" && i.geom?.size);
const tableWords = (end) => (table ? ` The ${+(table.geom.size[0] / 1000).toFixed(1)} m bench table is drawn whole and to scale, as every item is, so its far end (${end}) is bare and the rack is small at 1:1: zoom in on the rack (wheel, + or pinch).` : "");
const CAPTION = {
  front: `The PoC 1 conducted bench (${M.meta.drawing}) from the front right: the ${units}U rack (${devicesIn("rack")} devices) and the bench table (${devicesIn("table")} devices), with every device, every pad of the ${nStacks} pad stacks (${nPads}), every part in a port (${nPortParts}) and every one of the ${nCables} cables of the digital twin drawn at its twin place. Devices sit at their twin position and size (within ${Math.max(0.5, Math.ceil(devMm * 10) / 10)} mm${platforms.size ? `; a shelf's twin slot also holds the clear space above it for what stands on it (${clearU.join(" or ")}U), so the ${platforms.size} such shelves are drawn as their ${platU.join(" or ")}U platform with ${platU.join(" or ")}U ears at the bottom of the slot` : ""}${brackets.size ? `; the ${brackets.size} four-post shelves also show their rear brackets out to the rear posts, which the twin does not model: their height is schematic, kept below the cables the twin runs across them` : ""}); each cable ends on its two twin ports with its twin diameter, its centre line within ${Math.ceil(axisMm)} mm of the twin route where short lane jogs are eased, and within ${Math.ceil(bentMm)} mm where its corners are bent to the drawing's bend radius.${tableWords("right")}${rearBars.length ? ` The vertical earth bar${rearBars.length > 1 ? "s" : ""} on the rack's ${[...new Set(rearBars.map(barSide))].join(" and ")} post (${rearBars.map((i) => i.id).join(", ")}) stand${rearBars.length > 1 ? "" : "s"} behind the rack in this view: when ${rearBars.length > 1 ? "their" : "its"} part number is selected ${rearBars.length > 1 ? "each" : "it"} shows as a dashed box; Fig 2 shows ${rearBars.length > 1 ? "them" : "it"}.` : ""}`,
  rear: `The same bench from the rear left: the rear of the rack with its power distribution and rear connectors (some sit behind the rear posts, the vertical earth bar or the shelves; when their part number is selected each shows as a dashed box), and the cabling between rack, wall and table. The lab wall is cut away: a section of it is kept behind its sockets, earth bar and arrestor, and ${rearCut.length ? `where the GNSS lead comes down inside it from the roof antenna, only its foot with the lead going up into it: the rest of that section, the lead's run inside it and ${said(cutThings)} on the ceiling (all drawn in Fig 1) are cut away here, since they would stand in front of the rack's rear-left post, its vertical earth bar and the radio bonds, and on screen on top of the rack` : "where the GNSS lead comes down inside it from the roof antenna"}; the skirting runs along the floor.${tableWords("left")}${allTwice ? " Every item is drawn in both views." : oneView.length ? ` Every item but ${said(oneView.map((i) => i.id))} is drawn in both views.` : ""}`,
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
    red_for: it.red_for?.length ? it.red_for : undefined,
    follows: it.follows ?? null,
  });
}
const drawnIds = new Set(items.map((x) => x.id));
const assemblies = M.items.filter((it) => it.role === "assembly").map((it) => ({ id: it.id, pn: it.pn, kind: it.kind, red: Boolean(it.missing), members: M.items.filter((p) => p.hints?.parent === it.id && p.type === "pad").map((p) => p.id) }));
const notDrawn = M.items.filter((it) => !drawnIds.has(it.id) && it.role !== "assembly").map((it) => ({ id: it.id, kind: it.kind, why: it.type === "cable" ? "zero-length joint drawn as its gasket" : "not drawn" }));
const manifest = {
  generated: new Date().toISOString(),
  inputs: { scene: scenePath, parts: partsPath, stock: stockPath, dates },
  // the axis note names the views as they are drawn (azimuth and elevation from VIEWS)
  axes: { ...M.axes, views: VIEWS.map((v) => `${v.fig} (${v.key}): azimuth ${v.azimuth}, elevation ${v.elevation}, sees the ${Math.sin((v.azimuth * Math.PI) / 180) > 0 ? "+y faces (the rack front)" : "-y faces (the rack rear)"} and the ${Math.cos((v.azimuth * Math.PI) / 180) > 0 ? "+x faces (the rack's right side)" : "-x faces (the rack's left side)"}`).join("; ") },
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
    shelf_rear_brackets: v.shelf_rear_brackets,
    wall_cut_away: v.wall_cut_away,
    gap_masks: v.gap_masks ?? null,
    audit: v.audit,
  })),
  items,
  assemblies,
  not_drawn: notDrawn,
  parts: M.parts.map((p) => ({ key: p.key, pn: p.pn, group: p.group, needed: p.needed, unit: p.unit, in_stock: p.in_stock, in_stock_source: p.in_stock_source, in_stock_bad: p.in_stock_bad || undefined, short: p.short, drawn: p.drawn, missing: p.missing, not_drawn: p.not_drawn, not_drawn_why: p.not_drawn_why || undefined, pack: p.expect.pack || undefined, bulk: p.expect.bulk || undefined, ceragon_pn: p.ceragon_pn || undefined })),
  sheet_only: M.sheet_only,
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
    // items another view draws that this one cuts away (the roof antenna with the wall section in Fig 2): the page says so
    gone: Object.fromEntries((v.wall_cut_away ?? []).flatMap((w) => (w.cut_away ?? []).filter((id) => !v.drawnMap.has(id)).map((id) => [id, "cut away here with the lab wall"]))),
    // a lead cut away with the wall section (the GNSS lead): drawn here only as its foot where it leaves the wall, so
    // the page says that (not 'hidden', as if the whole lead were behind something)
    cut: Object.fromEntries((v.wall_cut_away ?? []).map((w) => {
      const end = (byId.get(w.lead)?.ends ?? []).map((e) => e?.device).find((d) => d && !(w.cut_away ?? []).includes(d));
      const other = built.filter((o) => o.key !== v.key && o.drawnMap.has(w.lead)).map((o) => o.fig);
      return [w.lead, `mostly cut away here with the lab wall: only its foot, where it leaves the wall${end ? ` for ${end}` : ""}, is drawn${other.length ? ` (see ${other.join(", ")})` : ""}`];
    })),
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
// the page probe (page_probe.mjs): what the written page shows and picks, in the browser: a farther cable drawn on top
// of a nearer one where the eye sees it, and a chunk its gap mask cuts away answering the hover, a click or the hidden
// check. Each counts as a failure.
if (auditing) {
  console.log("-- page probe (light page, headless Chromium) --");
  const probe = await pageProbe(join(outDir, pageInfo.light.file), built.map((v) => ({ key: v.key, tubeWrong: v.tubeWrong })));
  failed += probe.failures;
  manifest.audit.failures = failed;
  manifest.audit.page_probe = probe;
}
manifest.page = { ...pageInfo, part_numbers: M.parts.length, part_numbers_short: nMissing, caption: CAPTION, rule: RULE, data_line: DATE_LINE };
manifest.precision = { device_mm: devMm, route_axis_mm: axisMm, route_bent_mm: bentMm, note: "device: each device's drawn body against its twin box (a shelf against the platform part of its twin slot: views[].device_precision_mm platform_mm / clear_above_mm); route_axis: the eased polyline before its bends against the twin polyline; route_bent: the drawn centre line with its bends; both against the twin's own polyline (consecutive duplicate points dropped, its back-and-forth spikes kept, though the drawing drops them: route_spikes_removed), two-sided (Hausdorff), per cable in views[].route_deviation_mm; a lead cut away with the wall in a view (views[].wall_cut_away: kept_height_mm is the height span of the wall section kept, lead_drawn_to_height_mm the height the lead is drawn up to, both heights above the floor, twin y, not lengths along the lead) against the same part of its twin polyline (its points below that height)" };
writeFileSync(join(outDir, "poc1_anatomy_manifest.json"), JSON.stringify(manifest, null, 1));
console.log(`wrote poc1_anatomy_manifest.json · ${items.length} drawn items · ${M.items.filter((i) => i.missing).length} red in the model · ${M.parts.length} part numbers, ${nMissing} short`);
console.log(`total ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (auditing) {
  console.log(failed ? `audit failed: ${failed} problem${failed === 1 ? "" : "s"}` : "audit passed");
  if (failed) process.exitCode = 1;
}

// PoC 1 conducted Terragraph bench (UNITY-6G) as an Anatomy figure: two full cards, the rack and bench from the front
// right (Fig 1) and from the rear left (Fig 2), every device, pad, port part and cable at its twin place, every
// missing part (per part number, see model.mjs MISSING RULE) in the red status tone with a hatch.
//
//   node figures/poc1_anatomy/build.mjs [--scene f] [--parts f] [--stock f] [--out dir] [--audit] [--view front|rear]
//
// Defaults read the live out/ files. Writes out/poc1_anatomy.html (dark), out/poc1_anatomy-light.html and
// out/poc1_anatomy_manifest.json. With --audit, each view is checked by the kit's audit (audit_run.mjs) and the run
// ends "audit passed" (exit 0) or "audit failed: n problems" (exit 1).

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "./model.mjs";
import { buildView } from "./geometry.mjs";
import { auditView, UNIT, CROWD_DEPTH_MM } from "./audit_run.mjs";
import { pageOf, cardOf } from "./page.mjs";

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

const built = [];
let failed = 0;
for (const view of VIEWS) {
  if (only && view.key !== only) continue;
  const t = Date.now();
  const V = buildView(M, { ...view, fast });
  console.log(`${view.key}: az ${view.azimuth} el ${view.elevation} · ${V.width} x ${V.height} · ${(V.P.scale * Math.sqrt(1.6)).toFixed(3)} px/mm · ${V.R.items.length} painter's items · ${V.R.solids.length} solids · ${V.R.tubes.length} tube runs · ${V.stats.cables} cables · ${V.stats.looms.length} looms · settle ${V.stats.settleSeconds}s · ${((Date.now() - t) / 1000).toFixed(1)} s`);
  if (auditing) {
    console.log(`-- audit ${view.key} --`);
    const res = auditView(V.R, V.P, { crowd: V.crowd, links: V.links });
    failed += res.count;
    V.audit = { failures: res.count, times: res.times, crowding_excused: res.excused.map((c) => ({ a: c.a, b: c.b, where: c.where, gap_px: Math.round(c.gap * 100) / 100, depth_mm: Math.round(c.depth * 10) / 10, screen: c.screen.map((v) => Math.round(v * 10) / 10) })) };
    console.log(`${view.key}: ${res.count ? `audit failed: ${res.count} problems` : "audit passed"}`);
  }
  built.push({ view, V });
}

/* ---- the manifest: per drawn model item its part, kind, views, world box (mm) and red flag; per view the counts ---- */
const r1 = (v) => Math.round(v * 10) / 10;
const items = [];
for (const it of M.items) {
  const per = built.map(({ view, V }) => ({ view: view.key, d: V.drawn.get(it.id) })).filter((x) => x.d);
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
const assemblies = M.items.filter((it) => it.role === "assembly").map((it) => ({ id: it.id, pn: it.pn, kind: it.kind, red: Boolean(it.missing), members: M.items.filter((p) => p.hints?.parent === it.id && p.type === "pad").map((p) => p.id) }));
const notDrawn = M.items.filter((it) => !items.find((x) => x.id === it.id) && it.role !== "assembly").map((it) => ({ id: it.id, kind: it.kind, why: it.type === "cable" ? "zero-length joint drawn as its gasket" : "not drawn" }));
const manifest = {
  generated: new Date().toISOString(),
  inputs: { scene: scenePath, parts: partsPath, stock: stockPath },
  axes: M.axes,
  views: built.map(({ view, V }) => ({
    key: view.key,
    fig: view.fig,
    azimuth: view.azimuth,
    elevation: view.elevation,
    viewbox: [V.width, V.height],
    px_per_mm: r1(V.P.scale * Math.sqrt(1.6) * 1000) / 1000,
    drawn_items: V.drawn.size,
    painter_items: V.R.items.length,
    solids: V.R.solids.length,
    tube_runs: V.R.tubes.length,
    cables: V.stats.cables,
    chunks: V.stats.chunks,
    plug_shells: V.stats.shells,
    red_items: [...V.drawn.keys()].filter((id) => M.items.find((x) => x.id === id)?.missing).length,
    looms: V.stats.looms,
    short_plugs: V.stats.shortPlugs,
    route_spikes_removed: V.stats.spikes,
    max_route_deviation_mm: r1(Math.max(...V.routes.filter((x) => !x.joint).map((x) => x.dev))),
    elbows: V.stats.elbows ?? 0,
    jogs_smoothed: V.stats.jogs,
    harnesses: V.stats.harnesses,
    device_precision_mm: V.stats.precision,
    audit: V.audit ?? null,
  })),
  items,
  assemblies,
  not_drawn: notDrawn,
  parts: M.parts.map((p) => ({ key: p.key, pn: p.pn, needed: p.needed, in_stock: p.in_stock, drawn: p.drawn, missing: p.missing, not_drawn: p.not_drawn, not_drawn_why: p.not_drawn_why || undefined })),
  audit: auditing ? { units_mm: UNIT, crowd_depth_mm: CROWD_DEPTH_MM, failures: failed } : null,
};

const missing = M.items.filter((i) => i.missing).length;
const cards = built.map(({ view, V }) =>
  cardOf({
    fig: view.fig,
    title: view.title,
    hint: "select a part number to light its parts",
    readout: `${V.drawn.size} items drawn · ${[...V.drawn.keys()].filter((id) => M.items.find((x) => x.id === id)?.missing).length} red`,
    keys: [
      { mark: "red", label: "Missing: not yet in stock (per part number, in id order), drawn red with a hatch" },
      { mark: "raised", label: "In stock or lab property: drawn normally" },
    ],
    caption:
      view.key === "front"
        ? "The PoC 1 rack from the front right with the bench table beside it: every device, pad, port part and cable of the twin at its place."
        : "The PoC 1 rack from the rear left: PDUs, rear connectors and the power, earth, data and GNSS cabling; the lab wall is cut away, its fixings kept.",
    svgBody: V.body,
    width: V.width,
    height: V.height,
    label: `${view.title}: the PoC 1 conducted bench, every device, pad, port part and cable of the twin.`,
  }),
);

mkdirSync(outDir, { recursive: true });
for (const theme of ["dark", "light"]) {
  const page = pageOf({ theme, title: "PoC 1 bench anatomy", cards });
  const name = theme === "light" ? "poc1_anatomy-light.html" : "poc1_anatomy.html";
  writeFileSync(join(outDir, name), page);
  console.log("wrote", name, `${(page.length / 1024 / 1024).toFixed(2)} MB`);
}
writeFileSync(join(outDir, "poc1_anatomy_manifest.json"), JSON.stringify(manifest, null, 1));
console.log(`wrote poc1_anatomy_manifest.json · ${items.length} drawn items · ${missing} red in the model`);
console.log(`total ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (auditing) {
  console.log(failed ? `audit failed: ${failed} problem${failed === 1 ? "" : "s"}` : "audit passed");
  if (failed) process.exitCode = 1;
}

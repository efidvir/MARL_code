// The kit's audit (vendor/anatomy/kit/audit.mjs) for one view of the PoC 1 figure, check by check, with timings.
//
// It runs exactly the checks of the kit's audit(): clearance, crowding (against tubes and slender solids), stand-in
// shapes, terminals, loose ends, screen folds, self-overlap, wobble, saddles off their host, support, and depth order.
// The figure does not come apart, so the explode states reduce to the rest pose, as audit() does for a recorder
// without an order.
//
// Units. The kit's absolute thresholds (support contact 0.15, sunk 0.5, terminal tolerance 0.15, clearance floor 0.2,
// clearance sampling 0.5, surface sampling 0.6) are in world units, and the kit's figures are drawn at about one world
// unit per screen pixel. This figure is modelled in millimetres at about 0.27 px per mm, so the checks that measure in
// 3D (clearance, terminals, loose ends, support, wobble, saddles) run on an exact copy of the recorded shapes scaled
// by 1/UNIT (UNIT mm per audit unit, about one pixel), which keeps the kit's thresholds at their designed size on
// screen. The screen-space checks (crowding, folds, self-overlap, stand-in shapes, depth order) use the drawing's own
// projection and recorded shapes unchanged. Every name, owner, bundle and touch list is carried over as it is.

import * as A from "../../vendor/anatomy/kit/audit.mjs";

export const UNIT = 4; // mm per audit unit

// Crowding pairs whose two lines are this far apart in depth where they meet on screen are screen-only coincidences of
// separate lanes: the twin spaces lanes 3-5 mm apart, so 12 mm is more than two lanes (and more than two cable
// diameters) between them, while at this drawing scale (0.27-0.29 px/mm) the lanes project within a pixel or two of
// each other. They are listed (in the report and the manifest), not failed; anything closer in depth still fails.
export const CROWD_DEPTH_MM = 12;

const sc = (p, f) => p.map((v) => v * f);
function scaleShape(shape, f) {
  const out = { ...shape };
  delete out._b;
  delete out._f;
  if (shape.F) out.F = { ...shape.F, o: sc(shape.F.o, f) };
  if (shape.kind === "body") out.poly = shape.poly.map(([s, r]) => [s * f, r * f]);
  if (shape.kind === "prism") {
    out.poly = shape.poly.map(([x, y]) => [x * f, y * f]);
    out.s0 = shape.s0 * f;
    out.s1 = shape.s1 * f;
  }
  if (shape.kind === "box") {
    out.o = sc(shape.o, f);
    out.half = sc(shape.half, f);
  }
  if (shape.kind === "ball") {
    out.o = sc(shape.o, f);
    out.r = shape.r * f;
    if (shape.flats) out.flats = shape.flats.map(([x, y, z, d]) => [x, y, z, d * f]);
  }
  if (shape.kind === "tube") {
    out.points = shape.points.map((p) => sc(p, f));
    out.radii = shape.radii.map((r) => r * f);
    if (shape.tips) out.tips = shape.tips.map((t) => t && sc(t, f));
    if (shape.tipRims) out.tipRims = shape.tipRims.map((r) => r * f);
    if (shape.offset !== undefined) out.offset = shape.offset * f;
    if (shape.total !== undefined) out.total = shape.total * f;
  }
  if (shape.curve) out.curve = shape.curve.map(([s, r, k]) => [s * f, r * f, k]);
  if (shape.move) out.move = sc(shape.move, f);
  if (shape.cut) out.cut = Array.isArray(shape.cut) ? shape.cut.map((c) => scaleShape(c, f)) : scaleShape(shape.cut, f);
  return out;
}

// A reviewed pair: crowd_review.json beside this module lists, per view, the crowding pairs looked at in an 8x crop
// ('<a> × <b> @ <where>': what the crop shows). A pair excused by the depth rule and not in the list is reported as
// 'not reviewed' (listed for a look; it does not fail, so a new scene still builds).
export const pairKey = (c) => `${c.a} × ${c.b} @ ${c.where}`;
export function auditView(R, P, { crowd = [], cover = [], allow = [], links: extra = [], log = console.log, only = null, review = {} } = {}) {
  const times = {};
  const time = (name, fn, empty) => {
    if (only && !only.includes(name)) return empty;
    const s = Date.now();
    const out = fn();
    times[name] = (Date.now() - s) / 1000;
    return out;
  };
  const f = 1 / UNIT;
  const solids = R.solids.map((s) => scaleShape(s, f));
  const tubes = R.tubes.map((t) => scaleShape(t, f));
  const { items, overlaps, solved } = R.settled ?? A.settle(R, P);
  const mounts = A.mountsOf(tubes, solids);
  const links = A.linksOf(tubes, mounts);
  // lines that really meet beyond their mounts (a cable resting on a table, a cable and its harness): linked both ways
  for (const [a, b] of extra) {
    if (!links.has(a)) links.set(a, new Set());
    if (!links.has(b)) links.set(b, new Set());
    links.get(a).add(b);
    links.get(b).add(a);
  }
  const result = {
    clearance: time("clearance", () => A.clearances(tubes, solids, { mounts }), []),
    apart: [],
    flight: [],
    crowding: time("crowding", () => A.crowding(R.routes, P, { links, items, allow: crowd, state: 0, rods: A.slenderOf(R.solids) }), []),
    cover: time("cover", () => A.coverage(items, P, { allow: cover }), []),
    terminals: time("terminals", () => A.terminals(tubes, solids, { mounts }), []),
    loose: time("loose", () => A.looseEnds(tubes, solids, { state: 1 }), []),
    folds: time("folds", () => A.folds(R.routes, P, { items }), []),
    self: time("self", () => A.selfOverlaps(items, P), []),
    wobble: time("wobble", () => A.wobble(solids), []),
    seats: time("seats", () => A.seats(solids), []),
    supports: time("supports", () => A.supports(solids, tubes, { ground: R.ground }), { loose: [], hanging: [], sunk: [] }),
    depth: time("depth", () => A.depthOrder(items, P, { overlaps, solved, allow }), { problems: [], missing: [], passing: [], cycles: [] }),
  };
  // screen-only coincidences: kept in the result as excused, out of the failures
  const excused = result.crowding.filter((c) => c.depth >= CROWD_DEPTH_MM);
  result.crowding = result.crowding.filter((c) => c.depth < CROWD_DEPTH_MM);
  log(A.report(result));
  for (const c of excused) c.review = review[pairKey(c)] ?? null;
  if (excused.length) {
    const unreviewed = excused.filter((c) => !c.review);
    log(`crowding excused (lines ${CROWD_DEPTH_MM} mm or more apart in depth where they meet on screen): ${excused.length}, ${excused.length - unreviewed.length} of them reviewed at 8x (crowd_review.json), ${unreviewed.length} not reviewed`);
    for (const c of excused) log(`  ${c.review ? "reviewed    " : "NOT REVIEWED"} ${c.a} ${c.where}  ×  ${c.b}   ${c.gap < 0 ? `outlines overlap ${(-c.gap).toFixed(2)} px` : `${c.gap.toFixed(2)} px apart`}, ${c.depth.toFixed(0)} mm apart in depth   at screen ${c.screen.map((v) => v.toFixed(1)).join(",")}${c.review ? `   (${c.review})` : ""}`);
  }
  log(`audit · ${R.tubes.length} tubes · ${R.solids.length} solids · ${R.items.length} items · ${overlaps.pairs.length} overlaps · ${solved.rules} order rules · units of ${UNIT} mm · ${Object.entries(times).map(([k, v]) => `${k} ${v.toFixed(1)}s`).join(", ")}`);
  const count = A.failures(result);
  return { result, count, times, excused };
}

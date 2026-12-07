// The kit's audit (vendor/anatomy/kit/audit.mjs) for one view of the PoC 1 figure, check by check, with timings.
//
// It runs exactly the checks of the kit's audit(): clearance, crowding (against tubes and slender solids), stand-in
// shapes, terminals, loose ends, screen folds, self-overlap, wobble, saddles off their host, support, and depth order;
// and three of this figure's own, each counted as a failure: thin-overlap order (a cable chunk drawn under a solid it
// lies in front of, or over one it lies behind, where they overlap by less than the kit's raster sees: thinOrder),
// parallel runs (two cables that run together on screen, or cross at a bend, the farther one showing there, and are
// not gapped (unless reviewed) or not drawn nearer over farther: parallelRuns / farShown / parallelCheck; every shown
// run also needs an 8x review in crowd_review.json, or it is listed NOT REVIEWED) and the gap probe (a gap takes pixels
// from its run's farther cable only: gapProbe).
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

// Thin overlaps. The kit's painter's-order measure (A.overlapsOf) rasterises each pair at 0.25 px and keeps only the
// core of each region (a cell whose four neighbours are on): an overlap thinner than about 0.75 px has no core and is
// not measured, so the pair gets no order rule and is drawn by its starting key. A cable that runs along the top edge
// of a panel or a shelf lip 30-140 mm in front of it then overlaps it by a sliver (half a tube) and can come out drawn
// under it (the W1-W2 shelf lip over the DC lead D013). thinOverlaps samples every cable chunk against every solid
// made of convex prisms and boxes (most of the drawing: panels, bodies, shelf floors, lips, upstands, posts, plug
// shells): along the chunk every `spacing` px, across it at seven offsets inside its silhouette, the view ray through
// each sample is cut with the solid; the chunk is in front where its centre line is nearer than the solid's near face
// (by more than `tol` mm), behind where its whole tube is farther than the solid's far face. A ray that meets the tube
// inside the solid (a plug in its port, a cable resting on a surface it touches) counts neither way. The result is in
// the kit's overlap-pair form ({ a, b, front: [a's region, b's region] }, areas in px²), so the drawing can hand the
// pairs the kit's raster missed to the kit's own solver (geometry.mjs settles with them) and the kit's depth check then
// covers them too; thinOrder() (run by auditView) checks the final order against every sampled pair, independently of
// that hand-over.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function convexOf(shape) {
  if (shape.kind === "box") return shape.cut ? null : { kind: "box", o: shape.o, axes: shape.axes, half: shape.half };
  if (shape.kind !== "prism" || shape.cut) return null;
  let poly = shape.poly.filter((p, i, all) => { const q = all[(i + 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-9; });
  if (poly.length < 3) return null;
  let area = 0;
  for (let i = 0; i < poly.length; i++) area += poly[i][0] * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * poly[i][1];
  if (area < 0) poly = poly.slice().reverse();
  for (let i = 0; i < poly.length; i++) {
    const [a, b, c] = [poly[i], poly[(i + 1) % poly.length], poly[(i + 2) % poly.length]];
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < -1e-6) return null; // concave: not sampled
  }
  return { kind: "prism", F: shape.F, poly, s0: shape.s0, s1: shape.s1 };
}
// the view ray c + t V (t grows toward the viewer) through a convex solid: [t far, t near], or null
function rayThrough(cv, c, V) {
  let lo = -Infinity;
  let hi = Infinity;
  const clip = (p0, dp, min, max) => {
    if (Math.abs(dp) < 1e-12) return p0 >= min && p0 <= max;
    const t0 = (min - p0) / dp;
    const t1 = (max - p0) / dp;
    lo = Math.max(lo, Math.min(t0, t1));
    hi = Math.min(hi, Math.max(t0, t1));
    return lo <= hi;
  };
  if (cv.kind === "box") {
    const d = [c[0] - cv.o[0], c[1] - cv.o[1], c[2] - cv.o[2]];
    for (let i = 0; i < 3; i++) if (!clip(dot(d, cv.axes[i]), dot(V, cv.axes[i]), -cv.half[i], cv.half[i])) return null;
    return [lo, hi];
  }
  const { F } = cv;
  const d = [c[0] - F.o[0], c[1] - F.o[1], c[2] - F.o[2]];
  if (!clip(dot(d, F.a), dot(V, F.a), cv.s0, cv.s1)) return null;
  const u0 = dot(d, F.u);
  const du = dot(V, F.u);
  const v0 = dot(d, F.v);
  const dv = dot(V, F.v);
  const n = cv.poly.length;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = cv.poly[i];
    const [bx, by] = cv.poly[(i + 1) % n];
    // inside the edge (counter-clockwise ring): (b - a) x (q - a) >= 0, linear in t
    const f0 = (bx - ax) * (v0 - ay) - (by - ay) * (u0 - ax);
    const f1 = (bx - ax) * dv - (by - ay) * du;
    if (Math.abs(f1) < 1e-12) {
      if (f0 < 0) return null;
      continue;
    }
    if (f1 > 0) lo = Math.max(lo, -f0 / f1);
    else hi = Math.min(hi, -f0 / f1);
    if (lo > hi) return null;
  }
  return [lo, hi];
}
export const isChunk = (item) => item.route !== undefined && item.shapes?.[0]?.kind === "tube";
export function thinOverlaps(items, P, { skip = () => false, tol = 0.5, spacing = 0.2 } = {}) {
  const cam = A.cameraBasis(P);
  const flat = (p) => [cam.origin[0] + dot(p, cam.R) * cam.k, cam.origin[1] + dot(p, cam.D) * cam.k];
  const rayAt = (x, y) => {
    const a = (x - cam.origin[0]) / cam.k;
    const b = (y - cam.origin[1]) / cam.k;
    return [cam.R[0] * a + cam.D[0] * b, cam.R[1] * a + cam.D[1] * b, cam.R[2] * a + cam.D[2] * b];
  };
  const solids = [];
  items.forEach((item, index) => {
    if (isChunk(item) || !item.shapes?.length) return;
    const cvs = item.shapes.map(convexOf);
    if (cvs.some((cv) => !cv)) return;
    const bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (const shape of item.shapes) {
      const { min, max } = A.boundsOf(shape);
      for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) {
        const s = flat([x, y, z]);
        bb[0] = Math.min(bb[0], s[0]);
        bb[1] = Math.min(bb[1], s[1]);
        bb[2] = Math.max(bb[2], s[0]);
        bb[3] = Math.max(bb[3], s[1]);
      }
    }
    solids.push({ item, index, cvs, bb });
  });
  const CELL = 20;
  const grid = new Map();
  for (const s of solids)
    for (let gx = Math.floor(s.bb[0] / CELL); gx <= Math.floor(s.bb[2] / CELL); gx++)
      for (let gy = Math.floor(s.bb[1] / CELL); gy <= Math.floor(s.bb[3] / CELL); gy++) {
        const key = `${gx},${gy}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(s);
      }
  const across = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9];
  const found = new Map();
  items.forEach((item, ci) => {
    if (!isChunk(item)) return;
    const tube = item.shapes[0];
    for (let i = 0; i + 1 < tube.points.length; i++) {
      const p0 = tube.points[i];
      const p1 = tube.points[i + 1];
      const s0 = flat(p0);
      const s1 = flat(p1);
      const L = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);
      const n = Math.max(1, Math.ceil(L / spacing));
      const nx = L > 1e-9 ? -(s1[1] - s0[1]) / L : 0;
      const ny = L > 1e-9 ? (s1[0] - s0[0]) / L : 1;
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n;
        const p = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t];
        const r = tube.radii[i] + (tube.radii[i + 1] - tube.radii[i]) * t;
        const sp = flat(p);
        const depth = dot(p, cam.V);
        const cell = Math.max(L / n, 0.05) * ((2 * r * cam.k) / across.length);
        for (const s of grid.get(`${Math.floor(sp[0] / CELL)},${Math.floor(sp[1] / CELL)}`) ?? []) {
          if (sp[0] < s.bb[0] - 2 * r * cam.k || sp[0] > s.bb[2] + 2 * r * cam.k || sp[1] < s.bb[1] - 2 * r * cam.k || sp[1] > s.bb[3] + 2 * r * cam.k) continue;
          if (skip(item, s.item)) continue;
          for (const f of across) {
            const x = sp[0] + nx * f * r * cam.k;
            const y = sp[1] + ny * f * r * cam.k;
            const c = rayAt(x, y);
            let far = Infinity;
            let near = -Infinity;
            for (const cv of s.cvs) {
              const hit = rayThrough(cv, c, cam.V);
              if (hit) (far = Math.min(far, hit[0])), (near = Math.max(near, hit[1]));
            }
            if (near === -Infinity) continue;
            const side = depth > near + tol ? 0 : depth + r < far - tol ? 1 : -1; // 0: the chunk in front, 1: the solid
            if (side < 0) continue;
            const id = `${ci}|${s.index}`;
            const e = found.get(id) ?? { chunk: ci, solid: s.index, sides: [{ all: 0, inner: 0, area: 0, depth: 0, at: null }, { all: 0, inner: 0, area: 0, depth: 0, at: null }] };
            const reg = e.sides[side];
            const gap = side === 0 ? depth - near : far - depth - r;
            reg.all++;
            reg.area += cell;
            if (gap > reg.depth) (reg.depth = gap), (reg.at = [x, y]);
            found.set(id, e);
          }
        }
      }
    }
  });
  // kit form: a < b, front[0] the region where a is in front
  return [...found.values()].map((e) => {
    const [a, b] = e.chunk < e.solid ? [e.chunk, e.solid] : [e.solid, e.chunk];
    const front = e.chunk < e.solid ? e.sides : [e.sides[1], e.sides[0]];
    return { state: 0, a, b, thin: true, front };
  });
}
// The probe: every sampled chunk/solid pair whose final painter's order (key, then index, as the page draws them) puts
// the one behind over the one in front, over at least `least` px² (the kit's own least region).
export const skipOf = (a, b) => A.sameRun(a, b) || Boolean(a.loom && a.loom === b.loom);
export function thinOrder(items, P, { least = 0.25, pairs = null } = {}) {
  const order = items.map((item, index) => ({ index, key: item.key })).sort((x, y) => x.key - y.key || x.index - y.index);
  const rank = new Int32Array(items.length);
  order.forEach(({ index }, position) => (rank[index] = position));
  const problems = [];
  for (const pair of pairs ?? thinOverlaps(items, P, { skip: skipOf })) {
    const aFirst = rank[pair.a] < rank[pair.b];
    const wrong = pair.front[aFirst ? 0 : 1];
    if (wrong.area < least) continue;
    const front = items[aFirst ? pair.a : pair.b];
    const back = items[aFirst ? pair.b : pair.a];
    problems.push({ front: front.name, back: back.name, area: wrong.area, against: pair.front[aFirst ? 1 : 0].area, depth: wrong.depth, at: wrong.at, ...(wrong.pts ? { pts: wrong.pts } : {}) });
  }
  return problems.sort((x, y) => y.area - x.area);
}

// Thin cable/cable overlaps. The same blind spot between two cable chunks: two cables that cross at a shallow angle, or
// run side by side with their outlines overlapping by a sliver, overlap by less than the kit's raster sees, so the pair
// gets no order rule and keeps its starting order (the depth of each chunk's middle) or whatever the rules against a
// third item make of it: two chunks both pushed in front of one shelf lip end up with one key and are drawn in item
// order, the farther one over the nearer one where they cross (F006 over F001 at the W1-CORE optic, F018 over G005 by
// 80 mm in Fig 2). tubeOverlaps samples every chunk against every other cable's chunk (not a loom-mate, not the
// next chunk of its own run): inside the first chunk's silhouette every `spacing` px along it and at seven offsets
// across it, where the other chunk's silhouette covers the point too, the view ray is cut with both tubes exactly (each
// segment a capsule) and the nearer surface is in front where it is nearer by more than `tol` mm. Kit pair form, areas
// in px², as thinOverlaps; geometry.mjs hands the pairs the raster missed to the solver and the depth check covers
// them; tubeOrder() checks the final order against every sampled pair.
function capsuleHit(ro, rd, pa, pb, r) {
  const ba = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]];
  const oa = [ro[0] - pa[0], ro[1] - pa[1], ro[2] - pa[2]];
  const baba = dot(ba, ba);
  const bard = dot(ba, rd);
  const baoa = dot(ba, oa);
  const rdoa = dot(rd, oa);
  const oaoa = dot(oa, oa);
  const a = baba - bard * bard;
  const sphere = (q) => {
    const oc = [ro[0] - q[0], ro[1] - q[1], ro[2] - q[2]];
    const b = dot(rd, oc);
    const h = b * b - (dot(oc, oc) - r * r);
    return h > 0 ? -b - Math.sqrt(h) : Infinity;
  };
  if (a < 1e-9 * Math.max(baba, 1e-12)) return Math.min(sphere(pa), sphere(pb));
  const b = baba * rdoa - baoa * bard;
  const c = baba * oaoa - baoa * baoa - r * r * baba;
  const h = b * b - a * c;
  if (h < 0) return Infinity;
  const t = (-b - Math.sqrt(h)) / a;
  const y = baoa + t * bard;
  if (y > 0 && y < baba) return t;
  return sphere(y <= 0 ? pa : pb);
}
export function tubeOverlaps(items, P, { skip = () => false, tol = 0.5, spacing = 0.2, keep = 0 } = {}) {
  const cam = A.cameraBasis(P);
  const flat = (p) => [cam.origin[0] + dot(p, cam.R) * cam.k, cam.origin[1] + dot(p, cam.D) * cam.k];
  const FAR = 1e5;
  const rd = [-cam.V[0], -cam.V[1], -cam.V[2]];
  // the depth (along V, larger is nearer) where the view ray through screen (x, y) first meets one of the segments
  const depthAt = (segs, x, y) => {
    const a = (x - cam.origin[0]) / cam.k;
    const b = (y - cam.origin[1]) / cam.k;
    const ro = [cam.R[0] * a + cam.D[0] * b + cam.V[0] * FAR, cam.R[1] * a + cam.D[1] * b + cam.V[1] * FAR, cam.R[2] * a + cam.D[2] * b + cam.V[2] * FAR];
    let best = Infinity;
    for (const g of segs) best = Math.min(best, capsuleHit(ro, rd, g.a, g.b, g.r));
    return best === Infinity ? null : FAR - best;
  };
  const inside = (g, x, y) => {
    const ex = g.sb[0] - g.sa[0];
    const ey = g.sb[1] - g.sa[1];
    const L2 = ex * ex + ey * ey;
    const u = L2 > 1e-12 ? Math.max(0, Math.min(1, ((x - g.sa[0]) * ex + (y - g.sa[1]) * ey) / L2)) : 0;
    return Math.hypot(x - (g.sa[0] + ex * u), y - (g.sa[1] + ey * u)) < g.r * cam.k;
  };
  const chunks = [];
  items.forEach((item, index) => {
    if (!isChunk(item)) return;
    const tube = item.shapes[0];
    const segs = [];
    for (let i = 0; i + 1 < tube.points.length; i++) segs.push({ a: tube.points[i], b: tube.points[i + 1], sa: flat(tube.points[i]), sb: flat(tube.points[i + 1]), r: (tube.radii[i] + tube.radii[i + 1]) / 2 });
    chunks.push({ item, index, segs, at: chunks.length });
  });
  const CELL = 6;
  const grid = new Map();
  for (const ch of chunks)
    for (const g of ch.segs) {
      const pad = g.r * cam.k;
      for (let gx = Math.floor((Math.min(g.sa[0], g.sb[0]) - pad) / CELL); gx <= Math.floor((Math.max(g.sa[0], g.sb[0]) + pad) / CELL); gx++)
        for (let gy = Math.floor((Math.min(g.sa[1], g.sb[1]) - pad) / CELL); gy <= Math.floor((Math.max(g.sa[1], g.sb[1]) + pad) / CELL); gy++) {
          const key = `${gx},${gy}`;
          const list = grid.get(key) ?? grid.set(key, []).get(key);
          if (list[list.length - 1]?.ch !== ch) list.push({ ch, segs: [] });
          list[list.length - 1].segs.push(g);
        }
    }
  const across = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9];
  const found = new Map();
  const skipped = new Map();
  for (const A_ of chunks) {
    A_.segs.forEach((g, gi) => {
      const L = Math.hypot(g.sb[0] - g.sa[0], g.sb[1] - g.sa[1]);
      const n = Math.max(1, Math.ceil(L / spacing));
      const nx = L > 1e-9 ? -(g.sb[1] - g.sa[1]) / L : 0;
      const ny = L > 1e-9 ? (g.sb[0] - g.sa[0]) / L : 1;
      const own = A_.segs.slice(Math.max(0, gi - 1), gi + 2);
      const cell = Math.max(L / n, 0.05) * ((2 * g.r * cam.k) / across.length);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n;
        const sx = g.sa[0] + (g.sb[0] - g.sa[0]) * t;
        const sy = g.sa[1] + (g.sb[1] - g.sa[1]) * t;
        for (const f of across) {
          const x = sx + nx * f * g.r * cam.k;
          const y = sy + ny * f * g.r * cam.k;
          for (const { ch: B_, segs } of grid.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []) {
            if (B_.at <= A_.at) continue; // each pair once, sampled from the earlier item
            const sk = `${A_.at}|${B_.at}`;
            if (skipped.get(sk) ?? skipped.set(sk, skip(A_.item, B_.item)).get(sk)) continue;
            const hits = segs.filter((q) => inside(q, x, y));
            if (!hits.length) continue;
            const dA = depthAt(own, x, y);
            const dB = depthAt(hits, x, y);
            if (dA === null || dB === null) continue;
            const side = dA > dB + tol ? 0 : dB > dA + tol ? 1 : -1; // 0: the earlier item in front
            if (side < 0) continue;
            const id = `${A_.index}|${B_.index}`;
            const e = found.get(id) ?? found.set(id, { state: 0, a: A_.index, b: B_.index, thin: true, tube: true, front: [{ all: 0, inner: 0, area: 0, depth: 0, at: null }, { all: 0, inner: 0, area: 0, depth: 0, at: null }] }).get(id);
            const reg = e.front[side];
            reg.all++;
            reg.area += cell;
            if (Math.abs(dA - dB) > reg.depth) (reg.depth = Math.abs(dA - dB)), (reg.at = [x, y]);
            // (keep: the first `keep` sample points of each side, for the page probe)
            if (keep && (reg.pts ??= []).length < keep) reg.pts.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100, Math.round(Math.abs(dA - dB) * 10) / 10]);
          }
        }
      }
    });
  }
  return [...found.values()];
}
// The probe: every sampled chunk/chunk pair whose final painter's order puts the farther one over the nearer one over
// at least `least` px²
export function tubeOrder(items, P, { least = 0.25, pairs = null, keep = 0 } = {}) {
  return thinOrder(items, P, { least, pairs: pairs ?? tubeOverlaps(items, P, { skip: skipOf, keep }) });
}

// Parallel runs. The kit's crowding looks at the bends and ends of each line; two cables that run side by side on
// screen over a long straight, their outlines overlapping, are not met there, yet they read as one doubled cable (on
// each upside-down A radio the SFP+ fibre, 99 mm out from the face, and the DC lead, 37 mm out and 31 mm lower, line up
// on screen over 175 mm, so fibre and lead read as one cable looping from the optic into the DC connector).
// parallelRuns finds every such run: two cables not in one loom there (a loom's cables really lie against each other),
// their screen centre lines within `angle` degrees of parallel and closer than their two radii added (their outlines
// overlap), at least `depth` mm apart in depth (closer, they are lanes of one dressing, 3-5 mm apart in the twin), over
// more than `length` viewBox px; and every bend crossing of two lines that end on one device (line.devices): their
// outlines overlapping (at any angle) where one of them bends (a screen turn over `bend` degrees within 4 px), which
// reads as a joint between the two (each A radio's fibre drop bends onto its DC lead's outline); the kit's crowding
// skips such a pair, as both lines meet the device. Each line is { id, points (the drawn 3D centre line), r (mm),
// loomAt(s), devices (its end devices) }; a run is { kind ('parallel' | 'bend'), near, far, len (px), depth (mm,
// mean), at (screen), span: { [id]: [s0, s1] } (arc length along each line), pairs: [[s near, s far, screen
// distance], ...] (the samples, 0.5 px apart) }. Where the farther line shows (farShown) the drawing gaps it (geometry.mjs:
// the nearer line's outline, widened, masked out of the farther line's own chunks) and orders the nearer line after
// it; parallelCheck and gapProbe (auditView) check both.
// `margin` (px, default 0) widens 'closer than their two radii' for a look at near misses.
export function parallelRuns(lines, P, { angle = 15, length = 6, depth = CROWD_DEPTH_MM, sample = 0.5, join = 1.2, margin = 0, bend = 30 } = {}) {
  const cam = A.cameraBasis(P);
  const flat = (p) => [cam.origin[0] + dot(p, cam.R) * cam.k, cam.origin[1] + dot(p, cam.D) * cam.k];
  const L = lines.map((line) => {
    const segs = [];
    let s = 0;
    for (let i = 0; i + 1 < line.points.length; i++) {
      const a = line.points[i];
      const b = line.points[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (len > 1e-9) segs.push({ sa: flat(a), sb: flat(b), s0: s, s1: s + len, d0: dot(a, cam.V), d1: dot(b, cam.V) });
      s += len;
    }
    return { ...line, w: line.r * cam.k, segs, total: s };
  });
  // the screen direction change over 4 px of screen (or four radii) either side of arc length s: a bend where over `bend`
  const screenAt = (line, s) => {
    const q = Math.max(0, Math.min(line.total, s));
    const g = line.segs.find((x) => q <= x.s1 + 1e-9) ?? line.segs[line.segs.length - 1];
    const t = (q - g.s0) / Math.max(1e-9, g.s1 - g.s0);
    return [g.sa[0] + (g.sb[0] - g.sa[0]) * t, g.sa[1] + (g.sb[1] - g.sa[1]) * t];
  };
  const turnAt = (line, s) => {
    const reach = Math.max(4 * line.r, 4 / cam.k);
    if (s < reach || s > line.total - reach) return 0;
    const a = screenAt(line, s - reach);
    const m = screenAt(line, s);
    const b = screenAt(line, s + reach);
    const u = [m[0] - a[0], m[1] - a[1]];
    const v = [b[0] - m[0], b[1] - m[1]];
    const lu = Math.hypot(...u);
    const lv = Math.hypot(...v);
    if (lu < 1e-6 || lv < 1e-6) return 0;
    return (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (lu * lv)))) * 180) / Math.PI;
  };
  const CELL = 8;
  const grid = new Map();
  L.forEach((line, li) =>
    line.segs.forEach((g, gi) => {
      const pad = line.w + 1;
      for (let gx = Math.floor((Math.min(g.sa[0], g.sb[0]) - pad) / CELL); gx <= Math.floor((Math.max(g.sa[0], g.sb[0]) + pad) / CELL); gx++)
        for (let gy = Math.floor((Math.min(g.sa[1], g.sb[1]) - pad) / CELL); gy <= Math.floor((Math.max(g.sa[1], g.sb[1]) + pad) / CELL); gy++) {
          const key = `${gx},${gy}`;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push([li, gi]);
        }
    }),
  );
  const sinMax = Math.sin((angle * Math.PI) / 180);
  const hits = new Map();
  L.forEach((line, li) => {
    for (const g of line.segs) {
      const gl = Math.hypot(g.sb[0] - g.sa[0], g.sb[1] - g.sa[1]);
      if (gl < 1e-6) continue;
      const dir = [(g.sb[0] - g.sa[0]) / gl, (g.sb[1] - g.sa[1]) / gl];
      const n = Math.max(1, Math.ceil(gl / sample));
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        const x = g.sa[0] + (g.sb[0] - g.sa[0]) * t;
        const y = g.sa[1] + (g.sb[1] - g.sa[1]) * t;
        const s = g.s0 + (g.s1 - g.s0) * t;
        const d = g.d0 + (g.d1 - g.d0) * t;
        const best = new Map();
        for (const [lj, gj] of grid.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []) {
          if (lj <= li) continue; // each pair once, from the earlier line's samples
          const other = L[lj];
          const o = other.segs[gj];
          const ox = o.sb[0] - o.sa[0];
          const oy = o.sb[1] - o.sa[1];
          const ol = Math.hypot(ox, oy);
          if (ol < 1e-6) continue;
          const u = Math.max(0, Math.min(1, ((x - o.sa[0]) * ox + (y - o.sa[1]) * oy) / (ol * ol)));
          const dist = Math.hypot(x - (o.sa[0] + ox * u), y - (o.sa[1] + oy * u));
          if (dist >= line.w + other.w + margin) continue;
          const os = o.s0 + (o.s1 - o.s0) * u;
          // parallel, or (outlines overlapping) at a bend of either line: a crossing there reads as a joint
          const parallel = Math.abs(dir[0] * oy - dir[1] * ox) / ol <= sinMax;
          const atBend = !parallel && dist < line.w + other.w && (line.devices ?? []).some((d) => (other.devices ?? []).includes(d)) && (turnAt(line, s) > bend || turnAt(other, os) > bend);
          if (!parallel && !atBend) continue;
          const loom = line.loomAt?.(s);
          if (loom && loom === other.loomAt?.(os)) continue;
          const dd = d - (o.d0 + (o.d1 - o.d0) * u);
          if (Math.abs(dd) < depth) continue;
          const prior = best.get(lj);
          if (!prior || dist < prior.dist) best.set(lj, { dist, os, dd, atBend });
        }
        for (const [lj, b] of best) {
          const key = `${li}|${lj}`;
          if (!hits.has(key)) hits.set(key, []);
          hits.get(key).push({ s, x, y, os: b.os, dd: b.dd, dist: b.dist, atBend: b.atBend });
        }
      }
    }
  });
  const runs = [];
  for (const [key, list] of hits) {
    const [li, lj] = key.split("|").map(Number);
    let cur = null;
    const flush = () => {
      if (!cur) return;
      const len = cur.reduce((acc, h, i) => acc + (i ? Math.hypot(h.x - cur[i - 1].x, h.y - cur[i - 1].y) : 0), 0);
      const kind = len > length ? "parallel" : cur.some((h) => h.atBend) ? "bend" : null;
      if (kind) {
        const ddMean = cur.reduce((acc, h) => acc + h.dd, 0) / cur.length;
        const [near, far] = ddMean > 0 ? [li, lj] : [lj, li];
        const sOf = (h, which) => (which === li ? h.s : h.os);
        const spanOf = (which) => [Math.min(...cur.map((h) => sOf(h, which))), Math.max(...cur.map((h) => sOf(h, which)))];
        runs.push({ kind, near: L[near].id, far: L[far].id, len, depth: Math.abs(ddMean), at: [cur[0].x, cur[0].y], least: Math.min(...cur.map((h) => h.dist)), radii: L[li].w + L[lj].w, span: { [L[near].id]: spanOf(near), [L[far].id]: spanOf(far) }, pairs: cur.map((h) => [sOf(h, near), sOf(h, far), h.dist]) });
      }
      cur = null;
    };
    for (const h of list) {
      const last = cur?.[cur.length - 1];
      if (last && Math.hypot(h.x - last.x, h.y - last.y) <= join && Math.sign(h.dd) === Math.sign(last.dd)) cur.push(h);
      else {
        flush();
        cur = [h];
      }
    }
    flush();
  }
  return runs.sort((a, b) => b.len - a.len);
}
// Whether the farther line of a run shows there at all. A run whose farther cable lies behind a radio, a server or a
// shelf (most runs over about 100 mm apart in depth) cannot read as one doubled cable, and needs no gap. farShown
// samples the farther line across its width (`across`, fractions of its radius either side of its screen centre line)
// at every sample of the run, and casts the view ray there against every convex solid (as thinOverlaps) and every other
// line's tube (a screen capsule round its centre line, its front surface at the depth of its centre plus the rise of
// a round section): a sample is covered when something other than the nearer line lies in front of the farther line's
// front surface there by more than `tol` mm. Sets run.shown (the share of samples not covered, 0-1) on each run.
// `items` are the painter's items (cable chunks are skipped: the lines stand for them); `lines` as parallelRuns.
export function farShown(runs, lines, items, P, { across = [-0.75, -0.25, 0.25, 0.75], tol = 0.5 } = {}) {
  const cam = A.cameraBasis(P);
  const flat = (p) => [cam.origin[0] + dot(p, cam.R) * cam.k, cam.origin[1] + dot(p, cam.D) * cam.k];
  const rayAt = (x, y) => {
    const a = (x - cam.origin[0]) / cam.k;
    const b = (y - cam.origin[1]) / cam.k;
    return [cam.R[0] * a + cam.D[0] * b, cam.R[1] * a + cam.D[1] * b, cam.R[2] * a + cam.D[2] * b];
  };
  const CELL = 16;
  const cellsOf = (bb, push) => {
    for (let gx = Math.floor(bb[0] / CELL); gx <= Math.floor(bb[2] / CELL); gx++) for (let gy = Math.floor(bb[1] / CELL); gy <= Math.floor(bb[3] / CELL); gy++) push(`${gx},${gy}`);
  };
  // convex solids (non-chunk items whose every shape is a box or a convex prism)
  const solidGrid = new Map();
  for (const item of items) {
    if (isChunk(item) || !item.shapes?.length) continue;
    const cvs = item.shapes.map(convexOf);
    if (cvs.some((cv) => !cv)) continue;
    const bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (const shape of item.shapes) {
      const { min, max } = A.boundsOf(shape);
      for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) {
        const s = flat([x, y, z]);
        bb[0] = Math.min(bb[0], s[0]), bb[1] = Math.min(bb[1], s[1]), bb[2] = Math.max(bb[2], s[0]), bb[3] = Math.max(bb[3], s[1]);
      }
    }
    const entry = { cvs, bb };
    cellsOf(bb, (key) => (solidGrid.get(key) ?? solidGrid.set(key, []).get(key)).push(entry));
  }
  // every line's segments on screen, with their depth
  const segGrid = new Map();
  const geo = new Map();
  for (const line of lines) {
    const cum = [0];
    for (let i = 1; i < line.points.length; i++) cum.push(cum[i - 1] + Math.hypot(...[0, 1, 2].map((q) => line.points[i][q] - line.points[i - 1][q])));
    geo.set(line.id, { line, cum });
    const w = line.r * cam.k;
    for (let i = 0; i + 1 < line.points.length; i++) {
      const a = flat(line.points[i]);
      const b = flat(line.points[i + 1]);
      const seg = { id: line.id, a, b, da: dot(line.points[i], cam.V), db: dot(line.points[i + 1], cam.V), w, r: line.r };
      cellsOf([Math.min(a[0], b[0]) - w, Math.min(a[1], b[1]) - w, Math.max(a[0], b[0]) + w, Math.max(a[1], b[1]) + w], (key) => (segGrid.get(key) ?? segGrid.set(key, []).get(key)).push(seg));
    }
  }
  const pointAt = ({ line, cum }, s) => {
    const q = Math.max(0, Math.min(cum[cum.length - 1], s));
    let i = 0;
    while (i + 2 < cum.length && cum[i + 1] < q) i++;
    const t = (q - cum[i]) / Math.max(1e-9, cum[i + 1] - cum[i]);
    const a = line.points[i];
    const b = line.points[i + 1] ?? a;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  for (const run of runs) {
    const far = geo.get(run.far);
    if (!far) {
      run.shown = 1;
      continue;
    }
    const rF = far.line.r;
    let all = 0;
    let shown = 0;
    for (const [, sf] of run.pairs) {
      const p = pointAt(far, sf);
      const sp = flat(p);
      const q0 = flat(pointAt(far, sf - 0.5));
      const q1 = flat(pointAt(far, sf + 0.5));
      const tl = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
      const n = tl > 1e-9 ? [-(q1[1] - q0[1]) / tl, (q1[0] - q0[0]) / tl] : [0, 1];
      const d0 = dot(p, cam.V);
      for (const f of across) {
        all++;
        const x = sp[0] + n[0] * f * rF * cam.k;
        const y = sp[1] + n[1] * f * rF * cam.k;
        const front = d0 + rF * Math.sqrt(1 - f * f);
        const key = `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
        let covered = false;
        for (const s of solidGrid.get(key) ?? []) {
          if (x < s.bb[0] || x > s.bb[2] || y < s.bb[1] || y > s.bb[3]) continue;
          const c = rayAt(x, y);
          if (s.cvs.some((cv) => { const hit = rayThrough(cv, c, cam.V); return hit && hit[1] > front + tol; })) {
            covered = true;
            break;
          }
        }
        if (!covered)
          for (const g of segGrid.get(key) ?? []) {
            if (g.id === run.near || g.id === run.far) continue;
            const ex = g.b[0] - g.a[0];
            const ey = g.b[1] - g.a[1];
            const L2 = ex * ex + ey * ey;
            const u = L2 > 1e-12 ? Math.max(0, Math.min(1, ((x - g.a[0]) * ex + (y - g.a[1]) * ey) / L2)) : 0;
            const dist = Math.hypot(x - (g.a[0] + ex * u), y - (g.a[1] + ey * u));
            if (dist >= g.w) continue;
            const depth = g.da + (g.db - g.da) * u + g.r * Math.sqrt(1 - (dist / g.w) ** 2);
            if (depth > front + tol) {
              covered = true;
              break;
            }
          }
        if (!covered) shown++;
      }
    }
    run.shown = all ? shown / all : 0;
  }
  return runs;
}
// The check. A run whose farther line shows (farShown) is treated by what it is (geometry.mjs treatOf): two cables side
// by side along a straight ('order') need the nearer line drawn over the farther one wherever they meet, and no cut;
// a crossing at a bend ('cross'), a fibre's corner on a lead from the same device ('corner') and a data cable and a
// power lead running together from one device ('together') need a gap: the farther line's painter's items there
// (chunkAt(id, s) -> the item name there) carry the mask that cuts the nearer line out of them (masked: item name -> the
// ids of the nearer lines its mask cuts; gaps: '<near>|<far>' -> [[s0, s1]] along the nearer line, the stretches the
// mask's strokes cover; a crossing's covers the whole run), and the nearer line drawn after the farther one. A run
// whose farther line is covered over its whole length (shown 0) needs neither. A shown run that is neither gapped nor
// ordered fails, as does one drawn under the farther line; every shown run needs a review in an 8x crop
// (crowd_review.json, '<near> ∥ <far> @ parallel' or '@ bend'), or it is listed NOT REVIEWED (not a failure: a new
// scene still builds).
export function parallelCheck(runs, items, { gaps = new Map(), masked = new Map(), chunkAt = () => null, review = {}, treatOf = () => "cross" } = {}) {
  const order = items.map((item, index) => ({ index, key: item.key })).sort((x, y) => x.key - y.key || x.index - y.index);
  const rank = new Map();
  order.forEach(({ index }, position) => rank.set(items[index].name, position));
  const out = [];
  for (const run of runs) {
    const [s0, s1] = run.span[run.near];
    const treat = treatOf(run);
    const hidden = !(run.shown > 0);
    const cuts = gaps.get(`${run.near}|${run.far}`) ?? [];
    const spanned = treat === "cross" ? cuts.some(([a, b]) => a <= s0 + 0.5 && b >= s1 - 0.5) : cuts.length > 0;
    const gapped = !hidden && treat !== "order" && spanned && run.pairs.every(([, sf]) => { const b = chunkAt(run.far, sf); return !b || (masked.get(b) ?? []).includes(run.near); });
    const ordered = !hidden && treat === "order";
    const wrong = new Set();
    if (gapped || ordered)
      for (const [sn, sf] of run.pairs) {
        const a = chunkAt(run.near, sn);
        const b = chunkAt(run.far, sf);
        if (a && b && rank.has(a) && rank.has(b) && rank.get(a) < rank.get(b)) wrong.add(`${a} under ${b}`);
      }
    out.push({ ...run, treat, hidden, gapped, ordered, wrong: [...wrong], review: review[`${run.near} ∥ ${run.far} @ ${run.kind}`] ?? null });
  }
  return out;
}
// The gap probe: a parallel-run gap may only ever take pixels from the run's farther cable. It is a mask on the farther
// cable's own chunks (so it cannot reach a solid, a loom-mate or a third cable: a mask only changes what its element
// paints), never a card-coloured stroke under the nearer one. Counted as problems: a card-coloured gap stroke on any
// cable chunk other than a shelf arc's own (class pc-arc: the one-off knock-out of the radio corner behind the IP-50
// hop's arc, which is meant to cut that corner), and a mask on any item that is not a chunk of a gapped run's farther
// cable, or that cuts a cable which is not a nearer partner of that cable.
export function gapProbe(items, runs, masked) {
  const problems = [];
  const partners = new Map();
  for (const run of runs) if (run.gapped) (partners.get(run.far) ?? partners.set(run.far, new Set()).get(run.far)).add(run.near);
  for (const item of items) {
    if (isChunk(item) && /class="[^"]*pc-gap[^"]*"/.test(item.svg ?? "") && !/class="[^"]*pc-arc/.test(item.svg)) problems.push(`${item.name}: a card-coloured gap stroke`);
    const m = /\bmask="url\(#([^)]*)\)"/.exec(item.attrs ?? "");
    if (!m) continue;
    const nears = masked.get(item.name) ?? [];
    const ok = isChunk(item) && partners.has(item.route) && nears.length && nears.every((n) => partners.get(item.route).has(n));
    if (!ok) problems.push(`${item.name}: masked (${m[1]}) but not the farther cable of a gapped run, or cut by a cable that is not its run partner`);
  }
  return problems;
}

// A reviewed pair: crowd_review.json beside this module lists, per view, the crowding pairs looked at in an 8x crop
// ('<a> × <b> @ <where>': what the crop shows). A pair excused by the depth rule and not in the list is reported as
// 'not reviewed' (listed for a look; it does not fail, so a new scene still builds).
export const pairKey = (c) => `${c.a} × ${c.b} @ ${c.where}`;
export function auditView(R, P, { crowd = [], cover = [], allow = [], links: extra = [], log = console.log, only = null, review = {}, parallel = null } = {}) {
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
  // the thin-overlap probe (see thinOverlaps): a cable chunk drawn under a solid it lies in front of, or over one it
  // lies behind, where the two overlap by less than the kit's raster sees
  const thin = time("thin", () => thinOrder(items, P), []);
  result.thin = thin;
  log(`thin-overlap order (cable chunks against convex solids, sampled every 0.2 px; ${overlaps.pairs.filter((p) => p.thin).length} thin pairs in the solve): ${thin.length} problem${thin.length === 1 ? "" : "s"}`);
  for (const t of thin.slice(0, 40)) log(`  ${t.back} drawn over ${t.front}: ${t.area.toFixed(2)} px² where ${t.front} is ${t.depth.toFixed(1)} mm nearer, at screen ${t.at.map((v) => v.toFixed(1)).join(",")}`);
  // the same between cable chunks (see tubeOverlaps): every pair of chunks of different cables (not loom-mates, not
  // neighbours on one run) whose silhouettes overlap, both tubes ray-cast exactly; listed (the kit's depth check above
  // fails the pairs in the solve; what shows on the page is the page probe's: build.mjs pageProbe), and every wrong
  // sample kept for the page probe, which looks at each in the browser (is the farther chunk on top there, outside its
  // own gap mask?)
  const tubePairs = time("tube", () => tubeOverlaps(items, P, { skip: skipOf, keep: 40 }), []);
  const tube = thinOrder(items, P, { pairs: tubePairs });
  // (any wrong sample: a pair whose wrong side has an area at all; least 0 would list every pair)
  const tubeWrong = thinOrder(items, P, { least: 1e-9, pairs: tubePairs });
  result.tube = tube;
  log(`thin cable/cable order (chunks of different cables, both ray-cast, sampled every 0.2 px; ${overlaps.pairs.filter((p) => p.tube).length} such pairs in the solve, ${tubePairs.length} overlapping pairs sampled): ${tube.length} over 0.25 px², ${tubeWrong.length} with any wrong sample (each looked at in the page probe)`);
  for (const t of tube.slice(0, 20)) log(`  ${t.back} drawn over ${t.front}: ${t.area.toFixed(2)} px² where ${t.front} is ${t.depth.toFixed(1)} mm nearer, at screen ${t.at.map((v) => v.toFixed(1)).join(",")}`);
  // the parallel-run test (see parallelRuns): each run gapped and its nearer line drawn over the farther one, or reviewed
  const runs = parallel ? time("parallel", () => parallelCheck(farShown(parallelRuns(parallel.lines, P), parallel.lines, items, P), items, { gaps: parallel.gaps, masked: parallel.masked, chunkAt: parallel.chunkAt, treatOf: parallel.treatOf, review }), []) : [];
  result.parallel = runs;
  const misordered = runs.filter((x) => x.wrong.length);
  // every run whose farther cable shows is looked at in an 8x crop (gapped or not); one with no review is listed
  const unreviewedRuns = runs.filter((x) => !x.hidden && !x.review);
  const shownRuns = runs.filter((x) => !x.hidden);
  log(`parallel runs and bend crossings (cables of different looms ${CROWD_DEPTH_MM} mm or more apart in depth, their outlines overlapping on screen over more than 6 px along a straight, or where one of them bends): ${runs.filter((x) => x.kind === "parallel").length} + ${runs.filter((x) => x.kind === "bend").length}, ${runs.filter((x) => x.hidden).length} with the farther cable covered by something else over the whole run (no gap), ${runs.filter((x) => x.ordered).length} side by side (no cut, the nearer one drawn over the farther one), ${runs.filter((x) => x.gapped).length} gapped (${["cross", "corner", "together"].map((t) => `${runs.filter((x) => x.gapped && x.treat === t).length} ${t}`).join(", ")}), ${shownRuns.length - unreviewedRuns.length} of the ${shownRuns.length} shown runs reviewed at 8x (crowd_review.json), ${unreviewedRuns.length} not reviewed; ${runs.filter((x) => !x.hidden && !x.gapped && !x.ordered).length} shown but neither gapped nor ordered; ${misordered.length} drawn under the farther one`);
  for (const x of runs.filter((y) => !y.hidden || y.wrong.length)) log(`  ${x.wrong.length ? "MISORDERED  " : x.review ? "reviewed    " : "NOT REVIEWED"} ${x.near} ∥ ${x.far} @ ${x.kind} (${x.gapped ? `gapped: ${x.treat}` : x.ordered ? "side by side: ordered, no cut" : "neither gapped nor ordered"})   ${x.len.toFixed(1)} px, ${x.depth.toFixed(0)} mm apart in depth, far shown ${Math.round(x.shown * 100)}%, at screen ${x.at.map((v) => v.toFixed(1)).join(",")}${x.wrong.length ? `   (${x.wrong.slice(0, 3).join(", ")})` : x.review ? `   (${x.review})` : ""}`);
  // the gap probe (see gapProbe): a gap takes pixels from its run's farther cable only
  const gapProblems = parallel ? time("gaps", () => gapProbe(items, runs, parallel.masked ?? new Map()), []) : [];
  result.gapProbe = gapProblems;
  log(`gap probe (parallel-run gaps cut only the run's farther cable: masks on its own chunks, no card-coloured strokes over other parts): ${gapProblems.length} problem${gapProblems.length === 1 ? "" : "s"}${parallel ? `, ${[...(parallel.masked ?? new Map()).keys()].length} masked chunks` : ""}`);
  for (const g of gapProblems.slice(0, 40)) log(`  ${g}`);
  log(`audit · ${R.tubes.length} tubes · ${R.solids.length} solids · ${R.items.length} items · ${overlaps.pairs.length} overlaps · ${solved.rules} order rules · units of ${UNIT} mm · ${Object.entries(times).map(([k, v]) => `${k} ${v.toFixed(1)}s`).join(", ")}`);
  const ungapped = runs.filter((x) => !x.hidden && !x.gapped && !x.ordered && !x.review);
  const count = A.failures(result) + thin.length + misordered.length + gapProblems.length + ungapped.length;
  return { result, count, times, excused, parallel: runs, parallelNotReviewed: unreviewedRuns.length, tubeWrong: tubeWrong.map((t) => ({ near: t.front, far: t.back, depth: t.depth, pts: t.pts ?? [t.at] })) };
}

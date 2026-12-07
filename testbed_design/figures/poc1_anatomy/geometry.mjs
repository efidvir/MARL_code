// PoC 1 bench (UNITY-6G) as an Anatomy isometric drawing: the geometry of one view.
//
//   buildView(M, view) -> { P, R, width, height, body, stats, drawn }
//
// M is the data model from model.mjs (load()); every position and size comes from it, in the kit's z-up world (mm,
// 1 kit unit = 1 mm; kit [x, y, z] = twin [x, -z, y]). Nothing here names a scene id, a position or a count: devices are
// drawn by their twin kind, at their exact twin box; ports, pads, port parts and cables at their exact twin places.
//
// What is drawn, and how it is recorded for the audit (kit/audit.mjs):
//   rack     the StarTech 4-post frame from scene.rack (posts, top and bottom frames, levelling feet) on the lab's raised
//            floor; the posts carry the square-hole columns, the front-left one the U numbers every 5 U (the
//            drawing's one engraved label).
//   devices  every scene device at its exact twin box. A 19-inch unit is its full-width front (or rear) panel with ears
//            (482.6 mm, the twin box's width and height) plus its body behind it, narrower so that it passes between
//            the posts; the twin box is the envelope of the two. Faces carry the real parts: Spider sector modules with
//            their SMA tiles, port rows, outlet rows, rectifier modules, breakers, fuse holders, drive bays, vents.
//            A shelf whose twin slot also holds the clear space above it ('1U ... shelf + 2U clear') is drawn as its
//            platform with ears of the same height (1U, a screw pair each) at the bottom of the slot, and its box check
//            is against that platform part (platformOf). A 4-post shelf (the IP-50 hop shelves) also gets its rear
//            brackets out to the rear posts, which the twin does not model: support hardware outside the twin box, left
//            out of the box check like a standoff, at a schematic height (below the cables the twin runs across them;
//            those within 1U are recorded). A radio the twin lays upside down shows its base on top and its fins
//            toward the shelf; a label plate keeps clear of the ports and LEDs on its face.
//   pads     every pad of every pad stack as a turned body (kit/lathe.mjs) from its twin 'from' to 'to'.
//   port parts  SFP modules, GMT fuses, DC plugs and connectors, the barrel adaptors and the 50-ohm load at their ports.
//   cables   every scene cable as a kit/tube.mjs tube on its twin route polyline with its twin diameter, its corners bent
//            (fillet) and ending on a connector shell (or on its port part) at each of its two ports.
//
// Cables, as modelled for the kit's audit (audit_run.mjs runs it):
//   route     the twin polyline, cleaned (duplicate and collinear points, back-and-forth spikes dropped), its jogs that
//             are shorter than a bend eased (a tiny one collapsed, a larger one a 45-degree diagonal through its middle;
//             the end legs never move; see smoothJogs), set onto a resting
//             surface it lies on or runs over (table top, cable bridge) by the least amount, and its corners bent with
//             the kit's fillet (per corner: the kit's view-dependent radius unless that arc would cut into a post, frame
//             or earth bar). stats: spikes, jogs, cornersMoved; per cable dev = the two-sided (Hausdorff) distance between
//             the drawn centreline and the twin's own polyline (spikes kept), devAxis the same before the bends. A lead
//             cut away with the wall in a view is drawn from its other end to the cut (its end there not a terminal).
//             Tube outlines are written at 0.01 viewBox px (P10, fineSvg), so straight runs stay straight at 16x.
//   ends      a connector stack runs straight out of each port: the port part (SFP, GMT fuse, DC plug, DC connector,
//             barrel adaptor) and/or the plug shell. Where the twin's first leg is too short for a straight plug and a
//             bend, the plug is a right-angle plug: its body runs to the twin corner and the turn is inside its elbow
//             (a ball), as the kit's elbow fittings do. A fitted cord (a PDU's mains cord, the keyboard's lead) leaves
//             its own device through a strain-relief gland.
//   looms     the twin lays cables in lanes 3-5 mm apart (closer than their diameters) and crosses lanes in one plane,
//             so cables share space. Wherever two cables (tube, plug or elbow) come closer than the audit's clearance,
//             that stretch of each is part of a loom (stretches that touch are one loom). A loom stretch is recorded as
//             a tube owned by the loom (its cables lie against and on each other); its chunks are not depth-ordered
//             against each other (settle skip); the pair is excused in crowding (it really meets). Everything else is
//             checked: every cable against every solid and every cable of another loom.
//   harness   cables whose parallel legs (twin polylines) run within 20 mm of each other over 20 mm are dressed as one
//             harness (a lane system: IF, rack power, data); the harness is the audit's bundle (crowding skips pairs in
//             one bundle; bundled tubes may touch). The IF harness owns its pad stacks.
//   rests     a cable resting on the table top or the bridge, or lying against an earth bar the twin runs it past, may
//             touch it (touch), and meets it (a crowding link). A cable also meets the devices it plugs into, the looms
//             it runs in and a cable manager it passes through.
//   chunks    tube chunks break at loom stretches, at every bend's start and end, where a route passes a rack post's
//             face plane or a shelf floor's edge plane, and where it gets onto or off a resting surface.
//   order     the kit's settle, with the pairs whose overlap is too thin for its raster sampled exactly and solved with
//             the rest: cable chunk / solid (audit_run.mjs thinOverlaps: a cable along a panel's top edge or a shelf
//             lip, in front of it) and cable chunk / cable chunk of different cables (tubeOverlaps: both tubes ray-cast;
//             a one-sided pair gets its rule however thin), each parallel run's nearer chunks put after the farther
//             ones, and equal keys (items pushed in front of one solid) ordered by their own depth, nearer after farther.
//             A chunk the audit still finds drawn the wrong way round is broken 12 mm either side of the spot (build.mjs)
//             and the view drawn again.
//   gaps      two cables of different looms 12 mm or more apart in depth that run together on screen, or cross where
//             one of them bends at a device both end on (audit_run.mjs parallelRuns), read as one cable: where the
//             farther one shows there (farShown), it is treated by what the run is (treatOf: side by side, no cut;
//             a crossing, cut across; an A radio's fibre corner on its DC lead, the lead cut round the corner), a cut
//             being a mask on the farther one's own chunks (an SVG mask: it takes nothing else) with its edges drawn;
//             the routes stay as they are.
// Crowding pairs whose two lines are 12 mm or more apart in depth where they meet on screen (separate lanes projected
// within a pixel or two of each other at this scale) are listed as excused, not failed (audit_run.mjs CROWD_DEPTH_MM).

import * as k from "../../vendor/anatomy/kit/iso-kit.mjs";
import * as G from "../../vendor/anatomy/kit/lathe.mjs";
import { tubePieces, tubeSvg } from "../../vendor/anatomy/kit/tube.mjs";
import * as A from "../../vendor/anatomy/kit/audit.mjs";
import { thinOverlaps, tubeOverlaps, parallelRuns, farShown } from "./audit_run.mjs";

const { add3, sub3, mul3, dot3, len3, unit3, cross3 } = G;
const f1 = (v) => Math.round(v * 10) / 10;
// A shelf whose twin slot also holds the clear space above it for what stands on it (the twin's sub: '1U ADJSHELFHDV
// 4-post vented shelf + 2U clear (3U slot)', 'mini PCs on a 1U shelf, 2U clearance'): the shelf itself is its platform,
// the bottom N U of the slot (N from the sub), the twin's N U height (n x 44.45 mm less the same allowance the twin
// takes off the slot); the rest is clearance. Any other device: its whole box.
const U_MM = 44.45;
function platformOf(d) {
  const g = d.geom;
  const n = d.hints?.u_n;
  const m = /\b(\d+)\s*U\b[^,;()]*?\bshelf\b/i.exec(d.sub ?? "");
  if (!g?.size || !m || !n || +m[1] >= n || !["shelf", "tray", "ip50shelf", "attshelf"].includes(d.kind)) return { h: g?.size?.[2] ?? 0, clear: 0 };
  const clear = (n - +m[1]) * U_MM;
  return { h: g.size[2] - clear, clear };
}
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/* ------------------------------------------------------------------ nominal sizes (catalogue or estimate) */

// Cable-end plug shells by the port type they plug into: [shape, half-width u, half-height v, length] in mm.
// box: an RJ45 / LC / IEC / USB / DP plug body; round: an SMA / N coupling nut or a crimp boot. Catalogue figures,
// shortened at an end whose twin first leg leaves less room (stats.shortPlugs lists every one).
export const PLUGS = {
  SMA: { shape: "hex", r: 4.2, len: 9, note: "SMA plug coupling nut, 8 mm hex" },
  N: { shape: "round", r: 10, len: 22, note: "N plug coupling nut, 20 mm" },
  RJ45: { shape: "box", u: 5.9, v: 7.2, len: 22, note: "RJ45 plug with boot, 11.7 x 14 mm" },
  SFP: { shape: "box", u: 6.3, v: 4.3, len: 22, note: "LC duplex (or RJ45) plug into the SFP's front" },
  C13: { shape: "box", u: 11, v: 8, len: 30, note: "C14 plug body, 22 x 16 mm (into a C13 outlet)" },
  C14: { shape: "box", u: 11, v: 8, len: 30, note: "C13 connector body, 22 x 16 mm (onto a C14 inlet)" },
  "C6?": { shape: "box", u: 9, v: 7, len: 24, note: "C5 connector body (onto the injector's C6 inlet)" },
  C5: { shape: "box", u: 9, v: 7, len: 24, note: "C5 connector body, 18 x 14 mm" },
  C20: { shape: "box", u: 14, v: 10, len: 34, note: "C19 connector body, 28 x 20 mm" },
  IEC60309: { shape: "round", r: 27, len: 70, note: "IEC 60309 16 A plug, 54 mm" },
  DC: { shape: "round", r: 4.2, len: 14, note: "insulated crimp boot on the DC lead" },
  PE: { shape: "round", r: 4.4, len: 12, note: "ring-lug barrel with its sleeve" },
  USB: { shape: "box", u: 6, v: 2.6, len: 18, note: "USB-A plug body" },
  DP: { shape: "box", u: 9.5, v: 3.4, len: 20, note: "DisplayPort plug body" },
  WG: { shape: "round", r: 4, len: 6, note: "waveguide flange joint" },
};
const PLUG_MIN = 3;
// a lead cut round a fibre's corner (the gaps' 'corner' and 'together' cuts) stands clear of the fibre's outline by the
// lead's width and this much more (viewBox px: 2.3 screen px at 8x, 4.7 at 16x)
const CORNER_CLEAR = 0.4;

// Receptacle outlines drawn on a face at a port: [w, h] of the opening (mm), by port type.
const SOCKETS = {
  SMA: { round: 3.2 }, N: { round: 8 }, RJ45: { w: 11.7, h: 11.5 }, SFP: { w: 14, h: 9 }, C13: { w: 24, h: 16 },
  C14: { w: 27, h: 19 }, "C6?": { w: 18, h: 14 }, C5: { w: 18, h: 14 }, C20: { w: 30, h: 22 }, IEC60309: { round: 15 },
  DC: { w: 12, h: 8 }, PE: { round: 4 }, USB: { w: 12, h: 4.6 }, DP: { w: 16, h: 5 }, WG: { w: 33.3, h: 33.3 },
};

/* ------------------------------------------------------------------ small geometry */

const AX = { x: 0, y: 1, z: 2 };
// A face of an axis-aligned box: its normal, the axis it sits on, the two in-plane axes (u, v) and its plane value.
function faceOf(box, normal) {
  const axis = normal.findIndex((v) => Math.abs(v) > 0.5);
  const sign = Math.sign(normal[axis]);
  const [ua, va] = axis === 2 ? [0, 1] : axis === 0 ? [1, 2] : [0, 2];
  return { axis, sign, ua, va, plane: sign > 0 ? box.max[axis] : box.min[axis], normal: [0, 1, 2].map((i) => (i === axis ? sign : 0)) };
}
// a point on a face plane at in-plane coordinates (u, v) (absolute world values), lifted `off` along the normal
function onFace(F, u, v, off = 0) {
  const p = [0, 0, 0];
  p[F.axis] = F.plane + F.sign * off;
  p[F.ua] = u;
  p[F.va] = v;
  return p;
}
// the axis-aligned box that stands on a face over [u0, u1] x [v0, v1], from off0 to off1 along the normal
function boxOnFace(F, u0, v0, u1, v1, off0, off1) {
  const a = onFace(F, Math.min(u0, u1), Math.min(v0, v1), off0);
  const b = onFace(F, Math.max(u0, u1), Math.max(v0, v1), off1);
  return { min: [0, 1, 2].map((i) => Math.min(a[i], b[i])), max: [0, 1, 2].map((i) => Math.max(a[i], b[i])) };
}
const planOf = (b, r = 0) => ({ x: b.min[0], y: b.min[1], w: b.max[0] - b.min[0], d: b.max[1] - b.min[1], r });
const sizeOf = (b) => [0, 1, 2].map((i) => b.max[i] - b.min[i]);
const centreOf = (b) => [0, 1, 2].map((i) => (b.min[i] + b.max[i]) / 2);
const cornersOf = (b) => {
  const out = [];
  for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) for (const z of [b.min[2], b.max[2]]) out.push([x, y, z]);
  return out;
};
const inset = (b, d) => ({ min: b.min.map((v, i) => v + (Array.isArray(d) ? d[i] : d)), max: b.max.map((v, i) => v - (Array.isArray(d) ? d[i] : d)) });

/* ------------------------------------------------------------------ the view */

export function buildView(M, view) {
  const { width = 1400, azimuth, elevation = 30, pad = 30 } = view;
  const items = M.items;
  const byId = new Map(items.map((i) => [i.id, i]));
  const portOwner = new Map();
  for (const it of items) for (const p of it.ports ?? []) portOwner.set(p.id, { item: it, port: p });
  const portPartAt = new Map(items.filter((i) => i.type === "portpart").map((i) => [i.hints.port, i]));
  const rack = byId.get("RACK");
  const table = items.find((i) => i.type === "structure" && i.kind === "table");

  /* ---- camera: fit every drawn extreme point (devices, cable routes, structures, the floor) ---- */
  const extremes = [];
  for (const it of items) {
    const g = it.geom;
    if (!g) continue;
    if (g.min && g.max) extremes.push(...cornersOf(g));
    if (g.route) extremes.push(...g.route);
    if (g.from) extremes.push(g.from, g.to);
  }
  const FLOOR = floorOf(items);
  extremes.push(...FLOOR.ring.flatMap(([x, y]) => [[x, y, FLOOR.min[2]], [x, y, FLOOR.max[2]]]));
  const probe = { origin: [0, 0], scale: 1, azimuth, elevation };
  const sx = extremes.map((p) => k.iso(p, probe));
  const spanX = Math.max(...sx.map((p) => p[0])) - Math.min(...sx.map((p) => p[0]));
  const spanY = Math.max(...sx.map((p) => p[1])) - Math.min(...sx.map((p) => p[1]));
  const height = Math.round(((width - 2 * pad) * spanY) / spanX + 2 * pad);
  const P = k.fitProjection(extremes, width, height, { pad, azimuth, elevation });
  // the same projection 10x larger: tube outlines are projected with it and written back at 0.01 px (fineSvg)
  const P10 = { ...P, origin: P.origin.map((v) => v * 10), scale: P.scale * 10 };
  const fineSvg = (svg) => svg.replace(/ d="([^"]*)"/g, (m, d) => ` d="${d.replace(/-?\d+(?:\.\d+)?/g, (n) => { const t = (Math.round(+n * 10) / 100).toFixed(2).replace(/\.?0+$/, ""); return t === "-0" ? "0" : t; })}"`);
  const V = G.viewOf(P);
  const KS = G.scaleOf(P);
  const at = (p) => k.iso(p, P);
  const path3 = (pts, closed = false) => k.pathOf(pts.map(at), closed);
  const S = (paths, style) => k.solidSvg(paths, style);
  const Ln = (d, style) => k.lineSvg(d, style);
  const Dots = (pts, style) => k.dotsSvg(pts, style);
  // closed slots (vents, fins) on a face: on a red (hatched) part the page fills them with the part's paper, so each
  // slot reads as a closed slot and not as a hatch stripe (page.mjs .pc-knock)
  const Knock = (d, style) => (d ? `<g class="pc-knock">${Ln(d, style)}</g>` : "");
  const seen = (n) => dot3(n, V) > 1e-6;

  const R = A.recorder(P);
  const back = [];
  const stats = { chunkSpans: {}, items: 0, solids: 0, chunks: 0, shortPlugs: [], spikes: [], jogs: [], looms: [], cables: 0, shells: 0, faces: 0 };
  const drawn = new Map(); // model id -> { kinds: Set, n }
  const onScreen = new Map(); // missing model id -> its screen box over all its painter's items [x0, y0, x1, y1]

  /* ---- put: one painter's item; every item carries its model item's id and part number ---- */
  function put(meta, name, ref, svg, shapes, extra = {}) {
    const id = meta ? meta.id : "";
    // a missing port part smaller on screen than two periods of the red hatch (8 viewBox px) also gets a dashed outline
    // (the page's CSS), so its second cue does not depend on its face area
    // (a missing pad, flange joint or other item that small as a whole gets it too: see the order step below)
    let tiny = false;
    if (meta && meta.missing && shapes.length) {
      const q = shapes.flatMap((sh) => cornersOf(A.boundsOf(sh)).map(at));
      const b = [Math.min(...q.map((v) => v[0])), Math.min(...q.map((v) => v[1])), Math.max(...q.map((v) => v[0])), Math.max(...q.map((v) => v[1]))];
      if (meta.type === "portpart") tiny = Math.max(b[2] - b[0], b[3] - b[1]) < 8;
      const u = onScreen.get(id);
      onScreen.set(id, u ? [Math.min(u[0], b[0]), Math.min(u[1], b[1]), Math.max(u[2], b[2]), Math.max(u[3], b[3])] : b);
    }
    const attrs = meta
      ? ` data-id="${esc(id)}" data-pn="${esc(meta.pn ?? "")}" data-kind="${esc(meta.kind)}"${meta.select && meta.select.length ? ` data-sel="${esc(meta.select.join("|"))}"` : ""}${meta.role ? ` data-role="${meta.role}"` : ""}${meta.missing ? " data-missing" : ""}${tiny ? " data-tiny" : ""}`
      : "";
    const item = R.put({ name: R.nameFor(name), at: ref, svg, shapes, attrs, cls: meta && meta.missing ? "it is-red" : "it", modelId: id, ...extra });
    if (meta) {
      const d = drawn.get(id) ?? { n: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      d.n++;
      for (const sh of shapes) {
        const b = A.boundsOf(sh);
        for (let i = 0; i < 3; i++) (d.min[i] = Math.min(d.min[i], b.min[i])), (d.max[i] = Math.max(d.max[i], b.max[i]));
        // the body of a device (not its standoffs, nor the jacks that stand proud of it, nor a 4-post shelf's rear
        // brackets): checked against its twin box
        if (meta.type === "device" && !/\.(standoff|nut|jack|bracket)$/.test(sh.name ?? "")) {
          d.body = d.body ?? { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
          for (let i = 0; i < 3; i++) (d.body.min[i] = Math.min(d.body.min[i], b.min[i])), (d.body.max[i] = Math.max(d.body.max[i], b.max[i]));
        }
      }
      drawn.set(id, d);
    }
    stats.items++;
    return item;
  }
  const rec = (shape) => {
    stats.solids++;
    return R.solid(shape);
  };

  /* ---- solid helpers (each records its true shape) ---- */
  // gap: a card-coloured band this wide (screen px) round the silhouette, under the solid (page.mjs .pc-gap), that
  // cuts the lines behind it so the solid reads apart from what it stands against
  function boxSolid(meta, name, b, style = {}, { inner = "", extra = "", bias = 0, r = 0, steps = 1, bevel = 0, owner, ground, seated, cut, gap = 0 } = {}) {
    const sz = sizeOf(b);
    if (sz.some((v) => v <= 1e-6)) return null;
    const plan = planOf(b, r);
    const shape = rec(A.slab(plan, b.min[2], sz[2], { name: `${name}`, owner: owner ?? (meta && meta.type === "device" ? meta.id : undefined), ground, seated, cut }, steps));
    const paths = k.slabOf(plan, b.min[2], sz[2], P, steps, bevel);
    const under = gap > 0 ? `<path class="iso-halo pc-gap" d="${paths.fill}" style="stroke-width:${(2 * gap).toFixed(2)}px"/>` : ""; // screen px: strokes do not scale
    const svg = under + S(paths, { tone: "mid", ...style, inner }) + extra;
    return { item: put(meta, name, centreOf(b), svg, [shape], { bias }), shape };
  }
  function discSolid(meta, name, F, s0, s1, r, style = {}, { extra = "", inner = "", bias = 0, steps, owner } = {}) {
    const shape = rec(A.disc(F, s0, s1, r, { name, owner: owner ?? (meta && meta.type === "device" ? meta.id : undefined) }));
    const svg = S(G.disc(s0, s1, r, F, P, steps ? { steps } : {}), { tone: "mid", ...style, inner }) + extra;
    return { item: put(meta, name, add3(F.o, mul3(F.a, (s0 + s1) / 2)), svg, [shape], { bias }), shape };
  }
  function turnedSolid(meta, name, F, profile, style = {}, { extra = "", inner = "", bias = 0, owner } = {}) {
    const shape = rec(A.solid(F, profile, { name, owner }));
    const svg = S(G.solidOf(profile, F, P), { tone: "mid", ...style, inner }) + extra;
    const mid = (profile[0][0] + profile[profile.length - 1][0]) / 2;
    return { item: put(meta, name, add3(F.o, mul3(F.a, mid)), svg, [shape], { bias }), shape };
  }
  function prismSolid(meta, name, F, poly, s0, s1, style = {}, { extra = "", inner = "", bias = 0, owner } = {}) {
    const shape = rec(A.prism(F, poly, s0, s1, { name, owner: owner ?? (meta && meta.type === "device" ? meta.id : undefined) }));
    const svg = S(G.prismOf(F, poly, s0, s1, P), { tone: "mid", ...style, inner }) + extra;
    const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
    const cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
    const centre = add3(add3(add3(F.o, mul3(F.a, (s0 + s1) / 2)), mul3(F.u, cx)), mul3(F.v, cy));
    return { item: put(meta, name, centre, svg, [shape], { bias }), shape };
  }
  // a frame on a face: a along the outward normal, u and v along the face's in-plane axes
  const faceFrame = (F, o) => {
    const u = [0, 0, 0];
    const v = [0, 0, 0];
    u[F.ua] = 1;
    v[F.va] = 1;
    return G.frameOf(o, F.normal, u, v);
  };

  // a prism of any simple polygon (concave too) in a frame's (u, v) plane, extruded along F.a from s0 to s1: the cap
  // faces and the visible sides, shaded by facing (after the arcade cabinet's board prisms)
  function prismAnyPaths(F, poly, s0, s1) {
    const signed = (pl) => pl.reduce((acc, [x, y], i) => { const [x2, y2] = pl[(i + 1) % pl.length]; return acc + x * y2 - x2 * y; }, 0);
    const screenOriented = (pts) => (signed(pts) < 0 ? [...pts].reverse() : pts);
    const runsBy = (flags, want) => {
      const count = flags.length;
      const runs = [];
      const start = flags.findIndex((flag, index) => flag !== flags[(index + count - 1) % count]);
      if (start < 0) return flags[0] === want ? [Array.from({ length: count + 1 }, (_, index) => index % count)] : [];
      let run = null;
      for (let step = 0; step < count; step++) {
        const index = (start + step) % count;
        if (flags[index] === want) {
          if (!run) run = [index];
          run.push((index + 1) % count);
        } else if (run) {
          runs.push(run);
          run = null;
        }
      }
      if (run) runs.push(run);
      return runs;
    };
    const ring = signed(poly) > 0 ? poly : [...poly].reverse();
    const n = ring.length;
    const W3 = (sv, [x, y]) => [F.o[0] + F.a[0] * sv + F.u[0] * x + F.v[0] * y, F.o[1] + F.a[1] * sv + F.u[1] * x + F.v[1] * y, F.o[2] + F.a[2] * sv + F.u[2] * x + F.v[2] * y];
    const capNear = dot3(F.a, V) > 0;
    const [nearS, farS] = capNear ? [s1, s0] : [s0, s1];
    const near = ring.map((pt) => at(W3(nearS, pt)));
    const far = ring.map((pt) => at(W3(farS, pt)));
    const normals = ring.map(([x0, y0], i) => {
      const [x1, y1] = ring[(i + 1) % n];
      return unit3(add3(mul3(F.u, y1 - y0), mul3(F.v, -(x1 - x0))));
    });
    const facing = normals.map((m) => dot3(m, V) > 1e-9);
    const outline = [];
    const crease = [];
    for (const run of runsBy(facing, false)) outline.push(k.pathOf(run.map((i) => near[i])));
    for (const run of runsBy(facing, true)) {
      crease.push(k.pathOf(run.map((i) => near[i])));
      outline.push(k.pathOf(run.map((i) => far[i])));
    }
    for (let i = 0; i < n; i++) if (facing[(i + n - 1) % n] !== facing[i]) outline.push(k.pathOf([near[i], far[i]]));
    const parts = [k.pathOf(screenOriented(near), true), k.pathOf(screenOriented(far), true)];
    const buckets = [[], [], [], [], []];
    for (let i = 0; i < n; i++) {
      if (!facing[i]) continue;
      const quad = screenOriented([near[i], near[(i + 1) % n], far[(i + 1) % n], far[i]]);
      parts.push(k.pathOf(quad, true));
      buckets[G.toneOf(normals[i], P)].push(k.pathOf(quad, true));
    }
    const capTone = G.toneOf(capNear ? F.a : mul3(F.a, -1), P);
    buckets[capTone].push(k.pathOf(screenOriented(near), true));
    return { fill: parts.join(""), outline: outline.join(""), crease: crease.join(""), top: buckets[4].join(""), shades: buckets.slice(0, 4).map((b) => b.join("")) };
  }

  /* ---- line work on faces (closed outlines and dots only, so nothing ends in the air) ---- */
  const faceRect = (F, u0, v0, u1, v1, off = 0) => path3([onFace(F, u0, v0, off), onFace(F, u1, v0, off), onFace(F, u1, v1, off), onFace(F, u0, v1, off)], true);
  const faceRound = (F, cu, cv, r, off = 0, n = 0) => {
    const steps = n || Math.max(8, Math.min(40, Math.ceil((2 * Math.PI * r * KS) / 2)));
    return path3(Array.from({ length: steps }, (_, i) => onFace(F, cu + r * Math.cos((i / steps) * 2 * Math.PI), cv + r * Math.sin((i / steps) * 2 * Math.PI), off)), true);
  };
  const faceSlot = (F, u0, v0, u1, v1, off = 0) => {
    // a closed rounded slot (vents, grilles): a rounded rectangle in the face plane
    const w = Math.abs(u1 - u0);
    const h = Math.abs(v1 - v0);
    const r = Math.min(w, h) / 2;
    const ring = k.roundedPlan({ x: Math.min(u0, u1), y: Math.min(v0, v1), w, d: h, r }, 3);
    return path3(ring.map(([u, v]) => onFace(F, u, v, off)), true);
  };
  const faceDots = (F, pts, off = 0) => pts.map(([u, v]) => at(onFace(F, u, v, off)));

  /* ================================================================== structures */

  // the lab's raised floor (the ground everything stands on): 600 mm tiles; an L under the rack (with the wall in
  // front of it) and under the table, so the floor carries what stands on it
  {
    const F = FLOOR;
    const h = F.max[2] - F.min[2];
    const shape = rec(A.extruded(F.ring, F.min[2], h, { name: "stand.floor", ground: true }));
    const tiles = [];
    const liftHoles = [];
    for (const rr of F.rects) {
      for (let x = Math.floor(rr[0] / F.tile) * F.tile; x < rr[2] - 1; x += F.tile) for (let y = Math.floor(rr[1] / F.tile) * F.tile; y < rr[3] - 1; y += F.tile) {
        const x0 = Math.max(rr[0], x) + 3;
        const y0 = Math.max(rr[1], y) + 3;
        const x1 = Math.min(rr[2], x + F.tile) - 3;
        const y1 = Math.min(rr[3], y + F.tile) - 3;
        if (x1 - x0 > 30 && y1 - y0 > 30) {
          tiles.push(k.planOutline({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r: 4 }, 0, P, 2));
          // the tile's two lift holes, at the middle of opposite edges (whole tiles only)
          if (x1 - x0 > F.tile - 20 && y1 - y0 > F.tile - 20) liftHoles.push(at([(x0 + x1) / 2, y0 + 40, 0]), at([(x0 + x1) / 2, y1 - 40, 0]));
        }
      }
    }
    const halo = F.rects.map((rr) => `<path class="iso-halo" d="${k.haloOf({ x: rr[0], y: rr[1], w: rr[2] - rr[0], d: rr[3] - rr[1], r: 0 }, F.min[2], h, P)}"/>`).join("");
    const svg = halo + S(k.extrude(F.ring, F.min[2], h, P, { convex: false }), { tone: "lo", inner: Ln(k.ringSeam(F.ring, F.min[2] + h * 0.45, P), { tone: "faint" }) }) + Ln(tiles.join(""), { tone: "faint" }) + Dots(liftHoles, { size: 0.5, tone: "lo" });
    back.push(svg); // drawn first, outside the sorted layer: everything stands on it
    void shape;
  }

  // The lab wall is cut away (it would hide the rack's rear). What hangs on it is fixed to it: a thing whose back is on
  // the wall plane is part of the building (its recorded shape is ground); a thing held off the wall on standoffs gets
  // a small wall plug at the plane under each standoff (see standoffs()).
  const WALLY = wallPlaneOf(items);
  const onWall = (it) => WALLY !== null && it.hints?.group === "room" && it.geom?.min && Math.abs(it.geom.min[1] - WALLY) < 0.5;

  // The cut wall is drawn as a section where things are fixed to it, so they read as on the wall and not in the air,
  // without hiding the rack's rear in Fig 2 (the wall stands between that camera and the rack):
  //   skirting   a low strip on the floor along the wall plane, over the floor's width there
  //   riser      for each thing behind the wall plane (the roof antenna) and its lead: a strip of wall from the floor
  //              to the ceiling cut under the thing, with a chase cut into it where the lead runs down inside the wall
  //              (its back behind the lead, cheeks either side, open at the top under the plug); the strip below the
  //              lead's exit is solid
  //   ceiling    two cut plates on the riser's cheeks under the roof thing, either side of its lead (the slot between
  //              them): the thing stands on them
  //   boards     the wall behind each group of wall-mounted things (their outline grown by 20 mm, cut round), abutting
  //              the riser where they meet it; a board on its own is part of the building
  // All of it is recorded as real shapes (stand.wall.*); only the skirting and a board on its own are ground.
  // A riser that would stand between the camera and the rack (Fig 2 looks at the rack's rear through the wall plane:
  // the roof antenna's lead runs down in line with the rack's rear-left post, its vertical earth bar and the radios'
  // bonds) is cut away with the rest of the wall in that view, and with it what is above the cut: the lead's run up
  // inside the wall, the ceiling cut and the roof thing (kept in the other view). Only the riser's foot stays: the
  // strip below the lead's exit and a stub above it, with the lead going up inside it to the cut (its cut end inside
  // the chase). A stub under the ceiling with the roof thing on it would stand on screen on the rack's top, as if
  // resting on it. stats.wallCut records it; the page says so.
  const WALL_T = 40;
  const wallBoards = [];
  const wallTouch = new Map(); // cable id -> wall pieces it lies in (its chase)
  const cutLeads = new Map(); // cable id -> { z, thing }: drawn from its other end up to height z (kit mm) in this view
  const cutThings = new Set(); // roof things cut away with the wall in this view (not drawn here)
  if (WALLY !== null) {
    const room = items.filter((i) => i.type === "device" && i.hints?.group === "room" && i.geom?.min);
    const roofs = room.filter((i) => i.geom.min[1] < WALLY - 0.5);
    const mounted = room.filter((i) => i.geom.min[1] >= WALLY - 0.5 && i.geom.min[1] - WALLY < 120);
    const wallBox = (x0, z0, x1, z1, y0 = WALLY - WALL_T, y1 = WALLY) => ({ min: [x0, y0, z0], max: [x1, y1, z1] });
    const section = (name, b, opts = {}) => boxSolid(null, name, b, { tone: "lo" }, { bevel: 0, ...opts });
    const risers = [];
    // the screen rectangle of a box, and whether a wall piece stands between the camera and the rack frame (nearer the
    // camera, overlapping it on screen)
    const screenRect = (b) => { const q = cornersOf(b).map(at); return [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))]; };
    const RB = rack?.geom?.min ? { min: rack.geom.min, max: rack.geom.max } : null;
    const hidesRack = (b) => {
      if (!RB || dot3(sub3(centreOf(b), centreOf(RB)), V) <= 0) return false;
      const [a0, a1, a2, a3] = screenRect(b);
      const [b0, b1, b2, b3] = screenRect(RB);
      return a0 < b2 && b0 < a2 && a1 < b3 && b1 < a3;
    };
    for (const it of roofs) {
      const g = it.geom;
      const leads = items.filter((c) => c.type === "cable" && c.geom?.route?.length > 1 && c.ends?.some((e) => e.device === it.id));
      for (const c of leads) {
        const inWall = c.geom.route.filter((p) => p[1] < WALLY - 0.5);
        if (inWall.length < 2) continue;
        const r = c.geom.r;
        const port = (it.ports ?? []).find((q) => c.ends.some((e) => e.port === q.id));
        const plug = port ? PLUGS[port.type] ?? PLUGS.DC : PLUGS.DC;
        const plugR = plug.shape === "box" ? Math.max(plug.u, plug.v) : plug.r;
        const W = Math.max(r, plugR) + 2;
        const xs = inWall.map((p) => p[0]);
        const cx0 = Math.min(...xs) - W;
        const cx1 = Math.max(...xs) + W;
        const X0 = cx0 - 56;
        const X1 = cx1 + 56;
        const zExit = Math.min(...inWall.map((p) => p[2]));
        const plateT = 20;
        const zTop = g.min[2] - plateT;
        const yBack = Math.max(...inWall.map((p) => p[1])) - r - 1.5;
        const names = [];
        // cut away in a view where it would hide the rack: the riser below the lead's exit and the chase with its
        // cheeks for STUB mm above the exit (where the lead turns out of the wall to the thing below) stay; the lead is
        // drawn up inside that stub to half its height (its cut end hidden in the chase), the rest above is cut away
        const cut = hidesRack(wallBox(X0, 0, X1, zTop)) && zTop - zExit > 3 * 80;
        const STUB = 80;
        const z0 = zExit - r - 2;
        const spans = cut ? [[z0, z0 + STUB]] : [[z0, zTop]];
        const put1 = (nm, b, o) => { if (section(nm, b, o)) names.push(nm); };
        if (cut) {
          cutLeads.set(c.id, { z: z0 + STUB / 2, thing: it.id });
          cutThings.add(it.id);
          // heights above the floor (kit z = twin y), not lengths along the lead
          stats.wallCut = [...(stats.wallCut ?? []), { lead: c.id, kept_height_mm: spans.map((sp) => sp.map(f1)), lead_drawn_to_height_mm: f1(z0 + STUB / 2), cut_away: [it.id] }];
        }
        put1(`stand.wall.riser.${c.id}`, wallBox(X0, 0, X1, z0));
        for (const [za, zb] of spans) {
          if (Math.min(zb, zTop - plug.len - 2) > za) put1(`stand.wall.chase.${c.id}`, wallBox(cx0, za, cx1, Math.min(zb, zTop - plug.len - 2), WALLY - WALL_T, yBack));
          put1(`stand.wall.cheek.${c.id}`, wallBox(X0, za, cx0, zb));
          put1(`stand.wall.cheek.${c.id}`, wallBox(cx1, za, X1, zb));
        }
        // the ceiling cut under the roof thing, either side of the lead's slot, from the wall's back into the room (cut
        // away with the roof thing where the riser is)
        const lx = (port ?? { at: centreOf(g) }).at[0];
        const py0 = WALLY - WALL_T;
        const py1 = Math.max(g.max[1], WALLY) + 60;
        const pd = (b) => Dots([at([b.min[0] + 8, b.min[1] + 10, b.max[2]]), at([b.min[0] + 8, b.max[1] - 10, b.max[2]])], { size: 0.5, tone: "mid" });
        const left = { min: [X0, py0, zTop], max: [Math.min(cx0, lx - plugR - 4), py1, g.min[2]] };
        const right = { min: [Math.max(lx + plugR + 4, Math.min(cx1, lx + plugR + 4)), py0, zTop], max: [X1, py1, g.min[2]] };
        if (!cut) put1(`stand.wall.ceiling.${c.id}`, left, { extra: pd(left) });
        if (!cut) put1(`stand.wall.ceiling.${c.id}`, right, { extra: pd(right) });
        wallTouch.set(c.id, [`stand.wall`]);
        risers.push({ x0: X0, x1: X1, z0: 0, z1: zTop });
      }
    }
    // the boards behind the wall-mounted things (groups merged when their boards come within 40 mm)
    let rects = mounted.map((i) => [i.geom.min[0] - 20, i.geom.min[2] - 20, i.geom.max[0] + 20, i.geom.max[2] + 20]);
    for (let merged = true; merged; ) {
      merged = false;
      outer: for (let a = 0; a < rects.length; a++) for (let b = a + 1; b < rects.length; b++) {
        const A0 = rects[a], B0 = rects[b];
        if (A0[0] - 40 < B0[2] && B0[0] - 40 < A0[2] && A0[1] - 40 < B0[3] && B0[1] - 40 < A0[3]) {
          rects[a] = [Math.min(A0[0], B0[0]), Math.min(A0[1], B0[1]), Math.max(A0[2], B0[2]), Math.max(A0[3], B0[3])];
          rects.splice(b, 1);
          merged = true;
          break outer;
        }
      }
    }
    rects.forEach((rc, n) => {
      let held = false;
      for (const q of risers) {
        if (!(rc[0] < q.x1 && q.x0 < rc[2] && rc[1] < q.z1 && q.z0 < rc[3])) continue;
        if (rc[2] - q.x1 >= q.x0 - rc[0]) rc[0] = q.x1; else rc[2] = q.x0;
        held = true;
      }
      if (rc[2] - rc[0] < 10) return;
      const b = wallBox(rc[0], rc[1], rc[2], rc[3]);
      section(`stand.wall.board.${n + 1}`, b, { ground: held ? undefined : true });
      wallBoards.push(b);
    });
    // the skirting along the wall plane, over the floor's width there
    for (const [n, rr] of FLOOR.rects.filter((q) => q[1] <= WALLY && q[3] >= WALLY + 12).entries()) section(`stand.wall.skirting.${n + 1}`, { min: [rr[0], WALLY, 0], max: [rr[2], WALLY + 12, 70] }, { ground: true });
  }
  const onBoard = (p) => wallBoards.some((b) => p[0] >= b.min[0] - 0.5 && p[0] <= b.max[0] + 0.5 && p[2] >= b.min[2] - 0.5 && p[2] <= b.max[2] + 0.5);

  /* ---- the rack: feet, bottom and top frames, four posts with square-hole columns and U numbers ---- */
  const RK = rackOf(rack);
  if (rack) {
    const meta = rack;
    for (const foot of RK.feet) {
      const Fz = G.frameOf([foot.c[0], foot.c[1], 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
      const prof = [[0, foot.rb], [6, foot.rb], [6, foot.rt * 0.72], [foot.h * 0.55, foot.rt * 0.72], [foot.h * 0.55, foot.rt * 0.3], [foot.h, foot.rt * 0.3]];
      turnedSolid(meta, "rack.foot", Fz, prof, { tone: "lo" });
    }
    for (const m of RK.frames) {
      // each frame member: its welded corner plates' bolts on the visible faces, a seam round the member
      const extra = [];
      for (const n of [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1]]) {
        if (!seen(n)) continue;
        const F = faceOf(m, n);
        const u0 = m.min[F.ua];
        const u1 = m.max[F.ua];
        const v0 = m.min[F.va];
        const v1 = m.max[F.va];
        if (u1 - u0 < 30 || v1 - v0 < 20) continue;
        const pts = [[u0 + 10, (v0 + v1) / 2], [u1 - 10, (v0 + v1) / 2]];
        extra.push(Ln(pts.map(([u, v]) => faceRound(F, u, v, 3.2, 0.05, 10)).join(""), { tone: "lo" }) + Dots(faceDots(F, pts, 0.05), { size: 0.45, tone: "mid" }));
      }
      boxSolid(meta, "rack.frame", m, { tone: "mid" }, { bevel: 0.6, extra: extra.join("") });
    }
    for (const post of RK.posts) {
      const extra = [];
      for (const n of [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0]]) {
        if (!seen(n)) continue;
        const F = faceOf(post.box, n);
        const isFlange = (n[1] > 0 && post.front) || (n[1] < 0 && !post.front);
        if (isFlange) {
          // the square-hole column (3 holes per U, 9.5 mm square) on the mounting flange, at the EIA hole line
          const holes = [];
          for (let u = 1; u <= RK.units; u++) {
            const z0 = RK.u1 + (u - 1) * RK.pitch;
            for (const dz of [6.35, 22.225, 38.1]) holes.push(faceRect(F, post.holeX - 4.75, z0 + dz - 4.75, post.holeX + 4.75, z0 + dz + 4.75, 0.05));
          }
          extra.push(Ln(holes.join(""), { tone: "lo" }));
        } else {
          // a folded post: its return flange seam runs the full height, top frame to bottom frame
          const u = F.axis === 0 ? (post.box.min[1] + post.box.max[1]) / 2 : (post.box.min[0] + post.box.max[0]) / 2;
          extra.push(Ln(path3([onFace(F, u, post.box.min[2], 0.05), onFace(F, u, post.box.max[2], 0.05)]), { tone: "faint" }));
        }
      }
      const { item } = boxSolid(meta, "rack.post", post.box, { tone: "mid" }, { extra: extra.join(""), bevel: 0.4 });
      // the U numbers, engraved on the exposed strip of the left mounting flange the viewer sees (the one label)
      if (post.numbers && seen(post.numbers.normal)) {
        const F = faceOf(post.box, post.numbers.normal);
        const txt = [];
        for (let u = 1; u <= RK.units; u++) {
          if (u % (post.numbers.every ?? 1) !== 0 && u !== 1) continue;
          const zc = RK.u1 + (u - 0.5) * RK.pitch;
          const o = onFace(F, post.numbers.u, zc, 0.1);
          const ex = [0, 0, 0];
          ex[F.ua] = post.numbers.dir;
          const p0 = at(o);
          const px = at(add3(o, ex));
          const pz = at(add3(o, [0, 0, -1]));
          const m = `matrix(${(px[0] - p0[0]).toFixed(4)} ${(px[1] - p0[1]).toFixed(4)} ${(pz[0] - p0[0]).toFixed(4)} ${(pz[1] - p0[1]).toFixed(4)} ${p0[0].toFixed(2)} ${p0[1].toFixed(2)})`;
          txt.push(`<text class="iso-face-text pc-unum" data-tone="faint" transform="${m}" font-size="9" text-anchor="middle" dominant-baseline="central">${u}</text>`);
        }
        item.svg += `<g class="pc-unums">${txt.join("")}</g>`;
      }
    }
  }

  /* ---- the bench table: top, legs on feet, stretcher ---- */
  if (table) {
    const T = table.geom.members;
    for (const leg of T.legs) {
      // each leg: the corner bracket under the top on its visible faces (a plate with two screws), a seam where the
      // leg tube is welded to it; the levelling foot with its lock nut on the thread
      const lb = { min: [leg.min[0], leg.min[1], leg.min[2] + 12], max: leg.max };
      const le = [];
      for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) {
        if (!seen(n)) continue;
        const Fl = faceOf(lb, n);
        const u0 = lb.min[Fl.ua] + 6, u1 = lb.max[Fl.ua] - 6, zt = lb.max[2];
        le.push(Ln(faceRect(Fl, u0, zt - 70, u1, zt - 4, 0.05) + path3([onFace(Fl, lb.min[Fl.ua], zt - 80, 0.05), onFace(Fl, lb.max[Fl.ua], zt - 80, 0.05)]), { tone: "faint" }) + Dots(faceDots(Fl, [[(u0 + u1) / 2, zt - 52], [(u0 + u1) / 2, zt - 22]], 0.05), { size: 0.45, tone: "mid" }));
      }
      boxSolid(table, "table.leg", lb, { tone: "mid" }, { bevel: 0.4, extra: le.join("") });
      const c = centreOf(leg);
      const Fz = G.frameOf([c[0], c[1], leg.min[2]], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
      turnedSolid(table, "table.foot", Fz, [[0, 24], [4, 24], [4, 9], [6, 9], [6, 13], [9.5, 13], [9.5, 9], [12, 9]], { tone: "lo" });
    }
    if (T.stretcher) {
      // the stretcher runs between the legs' inner faces
      const st = T.stretcher;
      const mid = (st.min[0] + st.max[0]) / 2;
      const x0 = Math.max(st.min[0], ...T.legs.filter((l) => l.max[0] < mid).map((l) => l.max[0]));
      const x1 = Math.min(st.max[0], ...T.legs.filter((l) => l.min[0] > mid).map((l) => l.min[0]));
      boxSolid(table, "table.stretcher", { min: [x0, st.min[1], st.min[2]], max: [x1, st.max[1], st.max[2]] }, { tone: "mid", bevel: 0.3 });
    }
    const top = T.top;
    const plan = planOf(top, 8);
    // the edge band: its two seams round the top's sides (the band glued over the board's edge)
    const inner = Ln(k.sideSeam(plan, top.min[2] + 6, P, 4) + k.sideSeam(plan, top.max[2] - 5, P, 4), { tone: "faint" });
    const screws = [];
    for (const leg of T.legs) {
      const c = centreOf(leg);
      screws.push(at([c[0], c[1], top.max[2]]));
    }
    const lanes = table.hints && table.hints.lanes ? Object.values(table.hints.lanes) : [];
    const laneLines = lanes.map(([a, b]) => k.planOutline({ x: top.min[0] + 10, y: -b, w: top.max[0] - top.min[0] - 20, d: b - a, r: 4 }, top.max[2], P, 2)).join("");
    boxSolid(table, "table.top", top, { tone: "mid" }, { r: 8, steps: 4, bevel: 1.2, inner, extra: Ln(laneLines, { tone: "faint" }) + Dots(screws, { size: 0.55, tone: "mid" }) });
  }

  /* ================================================================== devices */

  const devices = items.filter((i) => i.type === "device");
  /* ================================================================== device drawing */

  function drawDevice(d) {
    const g = d.geom;
    if (!g || g.shape !== "box") return;
    if (d.kind === "padstack") return; // an assembly: drawn as its pads
    if (cutThings.has(d.id)) return; // a roof thing cut away with the wall in this view
    const fn = DEVICE_DRAW[d.kind] ?? DEVICE_DRAW.generic;
    fn(d);
  }

  /* ---- face layout: what a face already carries (ports, parts), so vents and grilles go only where it is free ---- */
  function occupancy(d, F, margin = 4) {
    const rects = [];
    for (const p of d.ports ?? []) {
      if (dot3(p.normal, F.normal) < 0.5) continue;
      const s = SOCKETS[p.type] ?? { w: 10, h: 10 };
      const w = (s.round ? 2 * s.round : s.w) / 2 + margin;
      const h = (s.round ? 2 * s.round : s.h) / 2 + margin;
      rects.push([p.at[F.ua] - w, p.at[F.va] - h, p.at[F.ua] + w, p.at[F.va] + h + 4]);
    }
    return rects;
  }
  const clear = (rects, r) => !rects.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
  // a rectangle [u0, v0, u1, v1] cut back along u to clear the occupied rects (2 mm off them); null when less than
  // `least` of it is left
  function clearOf(r, rects, least) {
    const out = [...r];
    for (const q of rects) {
      if (!(out[0] < q[2] && out[2] > q[0] && out[1] < q[3] && out[3] > q[1])) continue;
      if (q[0] - 2 - out[0] >= least) out[2] = Math.min(out[2], q[0] - 2);
      else if (out[2] - q[2] - 2 >= least) out[0] = Math.max(out[0], q[2] + 2);
      else return null;
    }
    return out[2] - out[0] >= least && clear(rects, out) ? out : null;
  }

  // a field of closed vent slots over a region, skipping what is occupied
  function ventField(F, u0, v0, u1, v1, taken = [], { pitch = 9, slot = 3.2, vertical = true } = {}) {
    const out = [];
    if (vertical) {
      const n = Math.floor((u1 - u0) / pitch);
      const rows = Math.max(1, Math.floor((v1 - v0) / 40));
      const h = (v1 - v0) / rows;
      for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
        const r = [u0 + i * pitch, v0 + j * h + 2, u0 + i * pitch + slot, v0 + (j + 1) * h - 2];
        if (r[3] - r[1] > 4 && clear(taken, r)) out.push(faceSlot(F, ...r, 0.05));
      }
    } else {
      const n = Math.floor((v1 - v0) / pitch);
      for (let j = 0; j < n; j++) {
        const r = [u0, v0 + j * pitch, u1, v0 + j * pitch + slot];
        if (clear(taken, r)) out.push(faceSlot(F, ...r, 0.05));
      }
    }
    return out;
  }
  // a fan grille: rim, two rings, the hub, and its four screws
  function grille(F, cu, cv, r) {
    const out = [faceRound(F, cu, cv, r, 0.05), faceRound(F, cu, cv, r * 0.68, 0.05), faceRound(F, cu, cv, r * 0.36, 0.05), faceRound(F, cu, cv, r * 0.14, 0.05, 10)];
    const s = r * 1.06;
    return { lines: out, dots: [[cu - s, cv - s], [cu + s, cv - s], [cu - s, cv + s], [cu + s, cv + s]] };
  }
  // a label plate: its outline and three rule lines standing for the printed text
  function labelPlate(F, u0, v0, u1, v1) {
    const h = v1 - v0;
    const rules = [0.3, 0.52, 0.74].map((f, i) => path3([onFace(F, u0 + 2, v1 - h * f, 0.06), onFace(F, u0 + 2 + (u1 - u0 - 4) * [0.8, 0.55, 0.68][i], v1 - h * f, 0.06)])).join("");
    return Ln(faceRect(F, u0, v0, u1, v1, 0.05), { tone: "lo" }) + Ln(rules, { tone: "faint", free: true });
  }

  /* ---- 19-inch units: the panel (full twin width and height) on the mounting side, the body behind it ---- */
  function rackUnit(d, { panelT = 3, tone = "mid", face, back, body: bodyFn, bodyInset } = {}) {
    const g = d.geom;
    const rear = rearMounted(d);
    const pt = Math.min(panelT, g.size[1]);
    const panel = rear ? { min: [...g.min], max: [g.max[0], g.min[1] + pt, g.max[2]] } : { min: [g.min[0], g.max[1] - pt, g.min[2]], max: [...g.max] };
    const xin = bodyInset ?? RK.bodyInset;
    const body = rear
      ? { min: [g.min[0] + xin, g.min[1] + pt, g.min[2]], max: [g.max[0] - xin, g.max[1], g.max[2]] }
      : { min: [g.min[0] + xin, g.min[1], g.min[2]], max: [g.max[0] - xin, g.max[1] - pt, g.max[2]] };
    const nOut = rear ? [0, -1, 0] : [0, 1, 0];
    const outFace = faceOf(panel, nOut);
    const inFace = faceOf(body, mul3(nOut, -1));
    const U = { d, g, panel, body, rear, outFace, inFace, nOut };
    const pe = [];
    if (seen(outFace.normal)) {
      if (bodyFn) pe.push(earsOn(outFace, panel));
      pe.push(portsOnFace(d, outFace, panel));
      if (face) pe.push(face(U, outFace));
    }
    if (bodyFn) {
      bodyFn(U);
      boxSolid(d, `${d.id}.panel`, panel, { tone }, { extra: pe.join(""), bevel: 0.3 });
    } else {
      const bodyExtra = [];
      if (seen(inFace.normal)) bodyExtra.push(portsOnFace(d, inFace, body), (back ?? backPanel)(U, inFace));
      for (const n of [[1, 0, 0], [-1, 0, 0]]) if (seen(n)) bodyExtra.push(sideDetails(faceOf(body, n), body));
      if (seen([0, 0, 1])) bodyExtra.push(topDetails(faceOf(body, [0, 0, 1]), body));
      // The unit as two items, both owned by the device: the panel (full twin width, the ears in front of the posts) and
      // the body behind it between the posts.
      boxSolid(d, `${d.id}.body`, body, { tone }, { extra: bodyExtra.join("") });
      boxSolid(d, `${d.id}.panel`, panel, { tone }, { extra: (seen(outFace.normal) ? earsOn(outFace, panel) : "") + pe.join(""), bevel: 0.3 });
    }
    jacks(d, outFace);
    if (!bodyFn) jacks(d, inFace);
    return U;
  }

  // the back of a unit: its ports (drawn by portsOnFace), fan grilles and vents where the face is free, a ground stud
  function backPanel(U, F) {
    const b = U.body;
    const taken = occupancy(U.d, F, 5);
    const h = b.max[2] - b.min[2];
    const lines = [];
    const dots = [];
    const r = Math.min(h / 2 - 5, 20);
    if (r > 8) {
      for (const cu of [b.min[F.ua] + r + 10, b.max[F.ua] - r - 10]) {
        const rr = [cu - r - 2, b.min[2] + h / 2 - r - 2, cu + r + 2, b.min[2] + h / 2 + r + 2];
        if (!clear(taken, rr)) continue;
        const gr = grille(F, cu, b.min[2] + h / 2, r);
        lines.push(...gr.lines);
        dots.push(...gr.dots);
        taken.push(rr);
      }
    }
    const vents = ventField(F, b.min[F.ua] + 12, b.min[2] + 5, b.max[F.ua] - 12, b.max[2] - 5, taken, { pitch: 8, slot: 3 });
    // earth stud with its washer, bottom left
    const su = F.sign * F.normal[1] < 0 ? b.max[F.ua] - 8 : b.min[F.ua] + 8;
    lines.push(faceRound(F, su, b.min[2] + 7, 2.6, 0.05, 12));
    dots.push([su, b.min[2] + 7]);
    return Ln(lines.join(""), { tone: "faint" }) + Knock(vents.join(""), { tone: "faint" }) + Dots(faceDots(F, dots, 0.05), { size: 0.45, tone: "mid" });
  }

  function topDetails(F, b) {
    // a lid: its seam inset from the edges, the lid screws, and a vent band over the hot end
    const lines = [faceRect(F, b.min[0] + 6, b.min[1] + 6, b.max[0] - 6, b.max[1] - 6, 0.05)];
    const slots = [];
    const dots = [[b.min[0] + 12, b.min[1] + 12], [b.max[0] - 12, b.min[1] + 12], [b.min[0] + 12, b.max[1] - 12], [b.max[0] - 12, b.max[1] - 12]];
    const depth = b.max[1] - b.min[1];
    if (depth > 120) {
      const n = Math.floor((b.max[0] - b.min[0] - 80) / 12);
      for (let i = 0; i < n; i++) slots.push(faceSlot(F, b.min[0] + 40 + i * 12, b.min[1] + depth * 0.35, b.min[0] + 44 + i * 12, b.min[1] + depth * 0.6, 0.05));
    }
    return Ln(lines.join(""), { tone: "faint" }) + Knock(slots.join(""), { tone: "faint" }) + Dots(faceDots(F, dots, 0.05), { size: 0.4, tone: "lo" });
  }

  function earsOn(F, panel) {
    // the two ears: the bend line where each ear meets the face (full height), M6 screws in cage nuts at the hole line
    const z0 = panel.min[2];
    const z1 = panel.max[2];
    const out = [];
    const dots = [];
    const units = Math.max(1, Math.round((z1 - z0) / RK.pitch));
    for (const [xe, xh] of [[panel.min[0] + RK.ear, panel.min[0] + RK.holeFromEdge], [panel.max[0] - RK.ear, panel.max[0] - RK.holeFromEdge]]) {
      out.push(path3([onFace(F, xe, z0, 0.05), onFace(F, xe, z1, 0.05)]));
      for (let u = 0; u < units; u++) {
        const base = z0 + u * RK.pitch;
        for (const dz of [6.35, 38.1].filter((dz) => base + dz < z1 - 2)) {
          out.push(faceRound(F, xh, base + dz, 4.2, 0.05, 12));
          dots.push([xh, base + dz]);
        }
      }
    }
    return Ln(out.join(""), { tone: "lo" }) + Dots(faceDots(F, dots, 0.05), { size: 0.45, tone: "mid" });
  }

  function sideDetails(F, b) {
    // a side of a long body: the rail slide (a slot the length of the body) and its two fixing screws
    const u0 = b.min[F.ua];
    const u1 = b.max[F.ua];
    const vc = (b.min[F.va] + b.max[F.va]) / 2;
    const h = b.max[F.va] - b.min[F.va];
    if (u1 - u0 < 60 || h < 12) return "";
    const lines = [faceSlot(F, u0 + 10, vc - 3, u1 - 10, vc + 3, 0.05)];
    const n = Math.floor((u1 - u0 - 140) / 12);
    for (let i = 0; i < n; i++) if (h > 30) lines.push(faceSlot(F, u0 + 70 + i * 12, vc + 6, u0 + 74 + i * 12, b.max[F.va] - 4, 0.05));
    return Knock(lines.join(""), { tone: "faint" }) + Dots(faceDots(F, [[u0 + 24, vc], [u1 - 24, vc]], 0.05), { size: 0.45, tone: "mid" });
  }

  // receptacles at every port on this face: an outline sized for the port type, an LED by each network port
  function portsOnFace(d, F, b) {
    const out = [];
    const leds = [];
    for (const p of d.ports ?? []) {
      if (dot3(p.normal, F.normal) < 0.5) continue;
      const off = (p.at[F.axis] - F.plane) * F.sign;
      if (off > 0.5) continue; // a port standing proud of the face is drawn as its jack
      if (p.cable && byId.get(p.cable)?.follows === d.id) continue; // a fitted cord leaves through its gland: no receptacle
      const s = SOCKETS[p.type] ?? { w: 8, h: 8 };
      const u = p.at[F.ua];
      const v = p.at[F.va];
      if (s.round) {
        out.push(faceRound(F, u, v, s.round, 0.05));
        out.push(faceRound(F, u, v, s.round * 0.45, 0.05, 10));
      } else {
        out.push(faceRect(F, u - s.w / 2, v - s.h / 2, u + s.w / 2, v + s.h / 2, 0.05));
        if (s.w > 10 && s.h > 7) out.push(faceRect(F, u - s.w / 2 + 1.6, v - s.h / 2 + 1.6, u + s.w / 2 - 1.6, v + s.h / 2 - 1.6, 0.05));
      }
      if (p.type === "RJ45" || p.type === "SFP") leds.push([u + (s.w ?? 6) / 2 - 2, v + (s.h ?? 6) / 2 + 2.4]);
    }
    return Ln(out.join(""), { tone: "lo" }) + (leds.length ? Dots(faceDots(F, leds, 0.05), { size: 0.5, tone: "hi" }) : "");
  }

  // a jack standing proud of a face (Spider SMA tiles, fuse-panel studs): hex nut on the panel and the body to the port
  function jacks(d, F) {
    for (const p of d.ports ?? []) {
      if (dot3(p.normal, F.normal) < 0.5) continue;
      const off = (p.at[F.axis] - F.plane) * F.sign;
      if (off <= 0.5) continue;
      const base = onFace(F, p.at[F.ua], p.at[F.va], 0);
      const Fj = G.frameAlong(base, F.normal);
      const nut = Math.min(2.4, off * 0.3);
      prismSolid(d, `${p.id}.nut`, Fj, hexagon(p.type === "SMA" ? 4.6 : 4), 0, nut, { tone: "mid" });
      const plug = PLUGS[p.type];
      const r = p.type === "SMA" ? 4.4 : Math.max(3, plug ? (plug.shape === "box" ? Math.min(plug.u, plug.v) : plug.r) + 0.4 : 3);
      discSolid(d, `${p.id}.jack`, Fj, nut, off, r, { tone: "hi" }, { extra: Ln(G.circleOf(Fj, off, r * 0.42, P, 14), { tone: "lo" }) });
    }
  }

  // small boxes (PCs, adaptors, supplies, instruments): the box, a seam round its sides, ports, vents, rubber feet
  function smallBox(d, { tone = "mid", vents = true, extraFaces, plainFace } = {}) {
    const g = d.geom;
    const extra = [];
    const counts = new Map();
    for (const q of d.ports ?? []) counts.set(q.normal.join(","), (counts.get(q.normal.join(",")) ?? 0) + 1);
    const busiest = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]?.split(",").map(Number) ?? [9, 9, 9];
    const seam = k.sideSeam(planOf(g, 1.5), g.min[2] + g.size[2] * 0.62, P, 2);
    for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]]) {
      if (!seen(n)) continue;
      const F = faceOf(g, n);
      extra.push(portsOnFace(d, F, g));
      const taken = occupancy(d, F, 3);
      if (vents && !(plainFace && dot3(plainFace, n) > 0.5) && n[2] === 0 && g.size[F.ua] > 50 && g.size[2] > 18) extra.push(Knock(ventField(F, g.min[F.ua] + 8, g.min[2] + 4, g.max[F.ua] - 8, g.min[2] + g.size[2] * 0.55, taken, { pitch: 7, slot: 2.4 }).join(""), { tone: "faint" }));
      if (n[2] === 1 && g.size[0] > 60 && g.size[1] > 60) extra.push(Ln(faceRect(F, g.min[0] + 6, g.min[1] + 6, g.max[0] - 6, g.max[1] - 6, 0.05), { tone: "faint" }));
      if (extraFaces) extra.push(extraFaces(F, n) ?? "");
      // the face that carries most of the ports also carries the power LED (and a label where there is room)
      if (n[2] === 0 && F === faceOf(g, n) && (d.ports ?? []).length && n.every((v, i) => v === busiest[i])) {
        const free = [g.max[F.ua] - 6, g.max[2] - 5];
        extra.push(Dots(faceDots(F, [free], 0.05), { size: 0.55, tone: "hi" }));
      }
    }
    boxSolid(d, d.id, g, { tone }, { r: 1.5, steps: 2, bevel: 0.4, inner: Ln(seam, { tone: "faint" }), extra: extra.join(""), ground: (onWall(d) && !onBoard(centreOf(g))) || undefined });
    for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]]) jacks(d, faceOf(g, n));
  }

  // A thing that hangs off a support (an earth bar on a post, a bar or a protector on the wall, a bar under the table
  // edge) is held by two insulated standoffs across the gap the twin leaves: found by a ray from each side of the box
  // to the nearest drawn solid within 80 mm (horizontal directions and down).
  function standoffs(d) {
    const g = d.geom;
    const own = new Set();
    let best = null;
    for (const dir of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -1]]) {
      const F = faceOf(g, dir);
      const c = onFace(F, (g.min[F.ua] + g.max[F.ua]) / 2, (g.min[F.va] + g.max[F.va]) / 2, 0);
      for (let t = 0.1; t <= 80; t += 0.25) {
        const p = add3(c, mul3(dir, t));
        let hit = false;
        for (const sh of R.solids) {
          if (own.has(sh)) continue;
          const b = A.boundsOf(sh);
          if (p[0] < b.min[0] - 0.5 || p[0] > b.max[0] + 0.5 || p[1] < b.min[1] - 0.5 || p[1] > b.max[1] + 0.5 || p[2] < b.min[2] - 0.5 || p[2] > b.max[2] + 0.5) continue;
          if (A.sdf(sh, p) < 0.05) { hit = true; break; }
        }
        if (hit) {
          if (!best || t < best.t) best = { t, F, dir };
          break;
        }
      }
    }
    // a thing in the room, held off the cut-away wall: its standoffs reach the wall plane
    if (WALLY !== null && d.hints?.group === "room" && g.min[1] - WALLY > 0.3 && (!best || best.t > g.min[1] - WALLY)) best = { t: g.min[1] - WALLY, F: faceOf(g, [0, -1, 0]), dir: [0, -1, 0], wall: true };
    if (!best || best.t <= 0.3) return;
    const F = best.F;
    const long = g.size[F.ua] >= g.size[F.va] ? F.ua : F.va;
    const other = long === F.ua ? F.va : F.ua;
    const r = Math.max(2.5, Math.min(6, g.size[other] * 0.3));
    for (const f of [0.2, 0.8]) {
      const c = [0, 0, 0];
      c[F.axis] = F.plane;
      c[long] = g.min[long] + g.size[long] * f;
      c[other] = (g.min[other] + g.max[other]) / 2;
      discSolid(d, `${d.id}.standoff`, G.frameAlong(c, best.dir), 0, best.t - 0.02, r, { tone: "lo" });
      if (best.wall && !onBoard(c)) {
        // the wall plug the standoff screws into (the building)
        const Fw = G.frameAlong(add3(c, mul3(best.dir, best.t)), best.dir);
        const shape = rec(A.disc(Fw, 0, 2, r + 3, { name: `stand.wall.${d.id}`, ground: true }));
        put(null, `stand.wall.${d.id}`, Fw.o, S(G.disc(0, 2, r + 3, Fw, P), { tone: "lo" }), [shape]);
      }
    }
  }

  /* ---- per kind ---- */
  const DEVICE_DRAW = {
    generic: (d) => smallBox(d),
    spider(d) {
      rackUnit(d, {
        face(U, F) {
          // the four sector modules (plates across the front) with their SMA tiles, LEDs and the box label
          const lines = [];
          const dots = [];
          const v0 = U.panel.min[2] + 3;
          const v1 = U.panel.max[2] - 3;
          for (const m of d.extra?.modules ?? []) {
            lines.push(faceRect(F, m.x0 + 0.8, v0, m.x1 - 0.8, v1, 0.05));
            dots.push([m.x0 + 3.5, v0 + 3], [m.x1 - 3.5, v0 + 3], [m.x0 + 3.5, v1 - 3], [m.x1 - 3.5, v1 - 3]);
            dots.push([m.x1 - 7, (v0 + v1) / 2]);
          }
          for (const p of d.ports ?? []) {
            if (p.type !== "SMA" || dot3(p.normal, F.normal) < 0.5) continue;
            lines.push(faceRect(F, p.at[0] - 8, p.at[2] - 8, p.at[0] + 8, p.at[2] + 8, 0.05));
          }
          const mods = d.extra?.modules ?? [];
          const free0 = U.panel.min[0] + RK.ear + 6;
          const free1 = mods.length ? Math.min(...mods.map((m) => m.x0)) - 6 : U.panel.max[0] - 80;
          if (free1 - free0 > 50) {
            for (let i = 0; i < 4; i++) dots.push([free0 + 6 + i * 7, v1 - 6]);
            const lp = labelPlate(F, free0, v0 + 3, free0 + Math.min(70, free1 - free0), v0 + 15);
            return Ln(lines.join(""), { tone: "lo" }) + Dots(faceDots(F, dots, 0.05), { size: 0.45, tone: "mid" }) + lp;
          }
          return Ln(lines.join(""), { tone: "lo" }) + Dots(faceDots(F, dots, 0.05), { size: 0.45, tone: "mid" });
        },
      });
    },
    sw_data: (d) => rackUnit(d, { face: (U, F) => switchFace(d, U, F) }),
    sw_oob: (d) => rackUnit(d, { face: (U, F) => switchFace(d, U, F) }),
    gnss: (d) => rackUnit(d, { face: (U, F) => statusFace(U, F) }),
    rackserver(d) {
      rackUnit(d, {
        face(U, F) {
          // drive bays across the front (one row per U) with their latches, the control panel with button and LEDs
          const lines = [];
          const units = Math.max(1, Math.round(U.g.size[2] / RK.pitch));
          const bayW = 46;
          const x0 = U.panel.min[0] + RK.ear + 10;
          const n = Math.floor((U.panel.max[0] - RK.ear - 70 - x0) / bayW);
          const hu = U.g.size[2] / units;
          for (let u = 0; u < units; u++) {
            const vb = U.panel.min[2] + u * hu + 6;
            const vt = vb + hu - 12;
            for (let i = 0; i < n; i++) {
              lines.push(faceRect(F, x0 + i * bayW + 1, vb, x0 + (i + 1) * bayW - 1, vt, 0.05));
              lines.push(faceSlot(F, x0 + i * bayW + 5, vb + 3, x0 + (i + 1) * bayW - 16, vb + 6, 0.05));
            }
          }
          const xp = U.panel.max[0] - RK.ear - 30;
          const vc = U.panel.min[2] + U.g.size[2] / 2;
          lines.push(faceRound(F, xp, vc, 4, 0.05), faceRect(F, xp - 12, U.panel.min[2] + 5, xp + 14, U.panel.max[2] - 5, 0.05));
          return Ln(lines.join(""), { tone: "lo" }) + Dots(faceDots(F, [[xp + 9, vc + 6], [xp + 9, vc - 6], [xp, vc]], 0.05), { size: 0.5, tone: "hi" });
        },
      });
    },
    blank(d) {
      // a toolless blanking panel: the plate (twin width and height) and its top and bottom return flanges back to
      // the twin depth, between the posts
      const g = d.geom;
      const plate = { min: [g.min[0], Math.max(g.min[1], -3), g.min[2]], max: [...g.max] };
      const F = faceOf(plate, [0, 1, 0]);
      const ribs = [];
      for (const f of [0.28, 0.5, 0.72]) ribs.push(faceSlot(F, g.min[0] + RK.ear + 6, g.min[2] + g.size[2] * f - 1.6, g.max[0] - RK.ear - 6, g.min[2] + g.size[2] * f + 1.6, 0.05));
      boxSolid(d, `${d.id}.plate`, plate, { tone: "mid" }, { extra: seen(F.normal) ? Ln(ribs.join(""), { tone: "faint" }) + earsOn(F, plate) : "", bevel: 0.3 });
      if (plate.min[1] > g.min[1] + 0.5) {
        const x0 = g.min[0] + RK.bodyInset;
        const x1 = g.max[0] - RK.bodyInset;
        boxSolid(d, `${d.id}.return`, { min: [x0, g.min[1], g.min[2]], max: [x1, plate.min[1], g.min[2] + 1.2] }, { tone: "mid" });
        boxSolid(d, `${d.id}.return`, { min: [x0, g.min[1], g.max[2] - 1.2], max: [x1, plate.min[1], g.max[2]] }, { tone: "mid" });
      }
    },
    cm(d) {
      // horizontal cable manager: the face with its finger slots, over a trough (floor and back wall)
      rackUnit(d, {
        panelT: Math.min(d.geom.size[1], 4),
        face(U, F) {
          const out = [];
          const n = 12;
          const x0 = U.panel.min[0] + RK.ear + 8;
          const w = (U.panel.max[0] - RK.ear - 8 - x0) / n;
          for (let i = 0; i < n; i++) out.push(faceSlot(F, x0 + i * w + w * 0.32, U.panel.min[2] + 7, x0 + i * w + w * 0.68, U.panel.max[2] - 7, 0.05));
          return Ln(out.join(""), { tone: "lo" });
        },
        body: (U) => {
          const t = 2;
          const fl = { min: [U.body.min[0], U.body.min[1], U.body.min[2]], max: [U.body.max[0], U.body.max[1], U.body.min[2] + t] };
          boxSolid(d, `${d.id}.trough`, fl, { tone: "mid" });
          boxSolid(d, `${d.id}.wall`, { min: [U.body.min[0], U.body.min[1], U.body.min[2] + t], max: [U.body.max[0], U.body.min[1] + t, U.body.max[2]] }, { tone: "mid" });
        },
      });
    },
    pdu(d) {
      rackUnit(d, {
        face(U, F) {
          // the outlet row's moulding, the meter's display window and its keys, the breaker
          const lines = [];
          const xs = (d.ports ?? []).filter((p) => p.type === "C13" && dot3(p.normal, F.normal) > 0.5).map((p) => p.at[0]);
          if (xs.length) lines.push(faceRect(F, Math.min(...xs) - 15, U.panel.min[2] + 4, Math.max(...xs) + 15, U.panel.max[2] - 4, 0.05));
          const taken = occupancy(d, F, 3);
          const free = [U.panel.min[0] + RK.ear + 4, U.panel.max[0] - RK.ear - 4];
          const xd = xs.length && Math.min(...xs) - free[0] > 60 ? free[0] + 6 : Math.max(...xs, 0) + 24;
          const disp = [xd, U.panel.min[2] + 12, xd + 30, U.panel.max[2] - 12];
          if (clear(taken, disp) && disp[2] < free[1]) lines.push(faceRect(F, ...disp, 0.05), faceRect(F, disp[0] + 2, disp[1] + 2, disp[2] - 2, disp[3] - 2, 0.05));
          return Ln(lines.join(""), { tone: "lo" });
        },
      });
    },
    rect(d) {
      rackUnit(d, {
        face(U, F) {
          // the rectifier shelf: three module bays; a fitted module shows its fan grille, handle and LED
          const lines = [];
          const dots = [];
          const x0 = U.panel.min[0] + RK.ear + 6;
          const x1 = U.panel.max[0] - RK.ear - 60;
          const n = 3;
          const w = (x1 - x0) / n;
          const fitted = rectModules(d);
          const vc = (U.panel.min[2] + U.panel.max[2]) / 2;
          for (let i = 0; i < n; i++) {
            const a = x0 + i * w + 1;
            const b = a + w - 2;
            lines.push(faceRect(F, a, U.panel.min[2] + 3, b, U.panel.max[2] - 3, 0.05));
            if (i < fitted) {
              const gr = grille(F, a + 22, vc, 13);
              lines.push(...gr.lines);
              dots.push(...gr.dots, [b - 30, vc + 10]);
              lines.push(...ventField(F, a + 42, U.panel.min[2] + 8, b - 36, U.panel.max[2] - 8, [], { pitch: 6, slot: 2.2 }));
              lines.push(faceSlot(F, b - 24, U.panel.min[2] + 7, b - 8, U.panel.max[2] - 7, 0.05));
            } else lines.push(faceRect(F, a + 6, U.panel.min[2] + 7, b - 6, U.panel.max[2] - 7, 0.05));
          }
          return Ln(lines.join(""), { tone: "lo" }) + Dots(faceDots(F, dots, 0.05), { size: 0.45, tone: "hi" });
        },
      });
    },
    dcdist(d) {
      rackUnit(d, {
        face(U, F) {
          // a row of ten DIN breakers with their toggles, and the bus label
          const lines = [];
          for (let i = 0; i < 10; i++) {
            const x = U.panel.min[0] + 80 + i * 26;
            lines.push(faceRect(F, x, U.panel.min[2] + 7, x + 18, U.panel.max[2] - 7, 0.05), faceSlot(F, x + 6, U.panel.min[2] + 14, x + 12, U.panel.max[2] - 14, 0.05));
          }
          return Ln(lines.join(""), { tone: "lo" }) + labelPlate(F, U.panel.min[0] + RK.ear + 8, U.panel.min[2] + 10, U.panel.min[0] + RK.ear + 50, U.panel.max[2] - 10);
        },
      });
    },
    fuse(d) {
      rackUnit(d, {
        face(U, F) {
          // fuse holders behind each F-terminal, the alarm LED and the A/B feed label
          const lines = [];
          for (const p of d.ports ?? []) if (/^F\d+/.test(p.name)) lines.push(faceRect(F, p.at[0] - 5.5, U.panel.min[2] + 4, p.at[0] + 5.5, U.panel.max[2] - 4, 0.05));
          return Ln(lines.join(""), { tone: "lo" }) + Dots(faceDots(F, [[U.panel.max[0] - RK.ear - 20, U.panel.max[2] - 10]], 0.05), { size: 0.6, tone: "hi" });
        },
      });
    },
    shelf: (d) => shelfUnit(d),
    ip50shelf: (d) => shelfUnit(d, { vented: true }),
    tray: (d) => shelfUnit(d),
    minipc: (d) => smallBox(d, { extraFaces: (F, n) => (n[2] === 1 ? Ln(ventField(F, d.geom.min[0] + 15, d.geom.min[1] + 20, d.geom.max[0] - 15, d.geom.max[1] - 20, [], { pitch: 6, slot: 2 }).join(""), { tone: "faint" }) : "") }),
    adaptor: (d) => smallBox(d, { vents: false }),
    injector: (d) => smallBox(d),
    psu: (d) => smallBox(d),
    pc: (d) => smallBox(d),
    specan: (d) => instrument(d),
    ip50: (d) => radio(d),
    transition: (d) => transition(d),
    monitor: (d) => monitorOf(d),
    keyboard: (d) => keyboardOf(d),
    strip: (d) => smallBox(d, { vents: false }),
    splitter: (d) => smallBox(d, { vents: false }),
    earthbar: (d) => (earthBar(d), standoffs(d)),
    wall: (d) => smallBox(d, { vents: false }),
    antenna: (d) => antennaOf(d),
    arrestor: (d) => (smallBox(d, { vents: false }), standoffs(d)),
    bridge: (d) => bridgeOf(d),
  };

  function switchFace(d, U, F) {
    // the port block (a moulding round the cages), console port, status LEDs and the model label
    const lines = [];
    const ps = (d.ports ?? []).filter((p) => dot3(p.normal, F.normal) > 0.5);
    if (ps.length) {
      const us = ps.map((p) => p.at[F.ua]);
      const vs = ps.map((p) => p.at[F.va]);
      lines.push(faceRect(F, Math.min(...us) - 11, Math.min(...vs) - 8, Math.max(...us) + 11, Math.max(...vs) + 8, 0.05));
    }
    const x0 = U.rear ? U.panel.max[0] - RK.ear - 46 : U.panel.min[0] + RK.ear + 8;
    lines.push(faceRect(F, x0, U.panel.min[2] + 8, x0 + 12, U.panel.min[2] + 18, 0.05));
    const dots = [0, 1, 2].map((i) => [x0 + 3 + i * 4, U.panel.max[2] - 8]);
    return Ln(lines.join(""), { tone: "faint" }) + Dots(faceDots(F, dots, 0.05), { size: 0.5, tone: "hi" }) + labelPlate(F, x0 + 16, U.panel.min[2] + 8, x0 + 40, U.panel.max[2] - 8);
  }
  function statusFace(U, F) {
    const x0 = U.panel.min[0] + RK.ear + 10;
    return Dots(faceDots(F, [[x0, U.panel.max[2] - 10], [x0 + 6, U.panel.max[2] - 10]], 0.05), { size: 0.5, tone: "hi" }) + labelPlate(F, x0 + 14, U.panel.min[2] + 9, x0 + 80, U.panel.max[2] - 9);
  }

  function rectModules(d) {
    const m = /(\d+)\s*x\s*RCP-1000/i.exec(d.sub ?? "") ?? /RCP-1000/i.exec(d.sub ?? "");
    return m ? (m[1] ? +m[1] : 1) : 0;
  }

  function shelfUnit(d, { vented = false } = {}) {
    // A cantilever (or 4-post) shelf: two ears on the posts joined by a low front lip, the floor, and a low rear lip.
    // The lips stay below every cabled port of what sits on the shelf (the twin's cables leave over them).
    const g = d.geom;
    const kids = devices.filter((c) => c.hints?.parent === d.id && c.geom && c.geom.min);
    const floorTop = kids.length ? Math.min(...kids.map((c) => c.geom.min[2])) : g.min[2] + 3;
    const t = Math.max(1.5, Math.min(6, floorTop - g.min[2]));
    const rear = rearMounted(d);
    const pt = 3;
    const yF = rear ? g.min[1] : g.max[1] - pt; // the mounting plane's panel
    const floor = rear ? { min: [g.min[0] + RK.bodyInset, g.min[1] + pt, g.min[2]], max: [g.max[0] - RK.bodyInset, g.max[1], g.min[2] + t] } : { min: [g.min[0] + RK.bodyInset, g.min[1], g.min[2]], max: [g.max[0] - RK.bodyInset, g.max[1] - pt, g.min[2] + t] };
    // the lowest edge of any plug on a kid's cabled port, front-facing and rear-facing
    const lowAt = (sign) => {
      let low = Infinity;
      for (const c of kids) for (const p of c.ports ?? []) {
        if (!p.cable || Math.sign(p.normal[1]) !== sign) continue;
        const spec = PLUGS[p.type] ?? PLUGS.DC;
        const half = spec.shape === "box" ? spec.v : spec.r;
        low = Math.min(low, p.at[2] - half);
      }
      return low;
    };
    // and the lowest edge of any cable that crosses the shelf's front (or rear) plane over the shelf
    const crossLow = (y) => {
      let low = Infinity;
      for (const rc of routes) {
        if (rc.joint) continue;
        for (let i = 0; i + 1 < rc.route.length; i++) {
          const a = rc.route[i];
          const b = rc.route[i + 1];
          if ((a[1] - y) * (b[1] - y) > 0 || Math.abs(a[1] - b[1]) < 1e-9) continue;
          const t = (y - a[1]) / (b[1] - a[1]);
          const q = G.lerp3(a, b, t);
          if (q[0] < floor.min[0] - rc.r || q[0] > floor.max[0] + rc.r || q[2] < g.min[2] - rc.r || q[2] > g.min[2] + 40) continue;
          low = Math.min(low, q[2] - rc.r);
        }
      }
      return low;
    };
    const frontY = rear ? floor.min[1] : floor.max[1];
    const backY = rear ? floor.max[1] : floor.min[1];
    const lipFront = Math.max(0, Math.min(12, lowAt(rear ? -1 : 1) - floor.max[2] - 1.5, crossLow(frontY + (rear ? -1.5 : 1.5)) - floor.max[2] - 1.5));
    const lipRear = Math.max(0, Math.min(12, lowAt(rear ? 1 : -1) - floor.max[2] - 1.5, crossLow(backY + (rear ? 1 : -1)) - floor.max[2] - 1.5));
    const fe = [];
    if (seen([0, 0, 1])) {
      const Ft = faceOf(floor, [0, 0, 1]);
      const taken = kids.map((c) => [c.geom.min[0] - 2, c.geom.min[1] - 2, c.geom.max[0] + 2, c.geom.max[1] + 2]);
      const slots = [];
      const n = Math.floor((floor.max[0] - floor.min[0] - 40) / 16);
      for (let i = 0; i < n; i++) {
        const r = [floor.min[0] + 20 + i * 16, floor.min[1] + 24, floor.min[0] + 25 + i * 16, floor.max[1] - 24];
        if (vented || clear(taken, r)) slots.push(faceSlot(Ft, ...r, 0.05));
      }
      fe.push(Knock(slots.join(""), { tone: "faint" }));
    }
    // the floor, the front lip at the panel plane and the rear upstand: three items (the floor is under what stands on
    // the shelf, the lips in front of and behind it)
    boxSolid(d, `${d.id}.floor`, floor, { tone: "mid" }, { extra: fe.join("") });
    const z0 = g.min[2];
    const zT = floor.max[2];
    const lipBox = { min: [floor.min[0], yF, z0], max: [floor.max[0], yF + pt, zT + (lipFront >= 2 ? lipFront : 0)] };
    const lipF = faceOf(lipBox, rear ? [0, -1, 0] : [0, 1, 0]);
    const lipSlot = lipFront >= 6 && seen(lipF.normal) ? Ln(faceSlot(lipF, floor.min[0] + 20, z0 + 2, floor.max[0] - 20, lipBox.max[2] - 2, 0.05), { tone: "faint" }) : "";
    boxSolid(d, `${d.id}.lip`, lipBox, { tone: "mid" }, { extra: lipSlot });
    if (lipRear >= 2) {
      const y0 = rear ? floor.max[1] - 2 : floor.min[1];
      boxSolid(d, `${d.id}.upstand`, { min: [floor.min[0], y0, zT], max: [floor.max[0], y0 + 2, zT + lipRear] }, { tone: "mid" });
    }
    const nOut = rear ? [0, -1, 0] : [0, 1, 0];
    // the ears: one per post, as tall as the shelf itself (its platform: a 1U shelf has 1U ears with a screw pair,
    // the twin's '4 x M6 ... at the front posts'), not the whole twin slot, whose upper part is the clear space for what
    // stands on the shelf (platformOf)
    const earH = platformOf(d).h;
    const holes = [];
    for (let u = 0; u * RK.pitch < earH; u++) for (const dz of [6.35, 38.1]) if (u * RK.pitch + dz < earH - 2) holes.push(u * RK.pitch + dz);
    for (const [x0, x1] of [[g.min[0], g.min[0] + RK.bodyInset], [g.max[0] - RK.bodyInset, g.max[0]]]) {
      const ear = { min: [x0, yF, g.min[2]], max: [x1, yF + pt, g.min[2] + earH] };
      const F = faceOf(ear, nOut);
      const xh = x0 < g.min[0] + 1 ? g.min[0] + RK.holeFromEdge : g.max[0] - RK.holeFromEdge;
      const ed = seen(F.normal) ? Ln(holes.map((dz) => faceRound(F, xh, g.min[2] + dz, 4.2, 0.05, 12)).join(""), { tone: "lo" }) + Dots(faceDots(F, holes.map((dz) => [xh, g.min[2] + dz]), 0.05), { size: 0.45, tone: "mid" }) : "";
      boxSolid(d, `${d.id}.ear`, ear, { tone: "mid" }, { extra: ed, bevel: 0.3 });
    }
    // a 4-post shelf (the twin's mount: 'front and rear posts', the IP-50 hop shelves) also has its rear brackets, set
    // to the rail depth: a low side plate along each side from the platform's rear edge to the rear post, and its ear
    // on that post. The twin box stops at the platform, so the brackets lie outside it: support hardware, like a
    // standoff, left out of the box check (stats.precision). The twin does not model them, so their height is
    // schematic (said on the page): each plate stays below every cable the twin runs across its plane. The cables that
    // cross a plate's plane within 1U of the platform are recorded (stats.brackets[].cables_within_1u: the lowest
    // height of each above the platform), since a real side plate of that height would meet them.
    if (!rear && RK && /front and rear posts/i.test(d.extra?.mount ?? "")) {
      const rp = RK.posts.filter((p) => !p.front);
      const yPost = rp.length ? Math.max(...rp.map((p) => p.box.max[1])) : null;
      const yEdge = floor.min[1];
      if (yPost !== null && yEdge - yPost > 10) {
        // the lowest cable edge crossing the plane axis = v within [lo, hi] on the other floor axis, over the floor
        const crossAt = (axis, v, other, lo, hi) => {
          let low = Infinity;
          for (const rc of routes) {
            if (rc.joint) continue;
            for (let i = 0; i + 1 < rc.route.length; i++) {
              const a = rc.route[i];
              const b = rc.route[i + 1];
              const lo3 = Math.min(a[axis], b[axis]) - rc.r;
              const hi3 = Math.max(a[axis], b[axis]) + rc.r;
              if (v < lo3 || v > hi3) continue;
              const t = Math.abs(b[axis] - a[axis]) < 1e-9 ? 0.5 : Math.min(1, Math.max(0, (v - a[axis]) / (b[axis] - a[axis])));
              const q = G.lerp3(a, b, t);
              const ql = Math.min(a[other], b[other]);
              const qh = Math.max(a[other], b[other]);
              if (Math.abs(b[axis] - a[axis]) < 1e-9 ? qh < lo - rc.r || ql > hi + rc.r : q[other] < lo - rc.r || q[other] > hi + rc.r) continue;
              const along = Math.abs(b[axis] - a[axis]) < 1e-9;
              const zl = along ? Math.min(a[2], b[2]) : q[2];
              const zh = along ? Math.max(a[2], b[2]) : q[2];
              if (zl - rc.r > g.min[2] + 80 || zh + rc.r < g.min[2]) continue; // above the bracket's reach, or below the shelf
              low = Math.min(low, Math.max(zl, g.min[2] - 1) - rc.r);
            }
          }
          return low;
        };
        const pT = 2.5;
        for (const left of [true, false]) {
          const xs = left ? [g.min[0] + RK.bodyInset, g.min[0] + RK.bodyInset + pT] : [g.max[0] - RK.bodyInset - pT, g.max[0] - RK.bodyInset];
          const hS = Math.min(30, crossAt(0, (xs[0] + xs[1]) / 2, 1, yPost + pT, yEdge) - zT - 1.5);
          const xe = left ? [g.min[0], g.min[0] + RK.bodyInset] : [g.max[0] - RK.bodyInset, g.max[0]];
          const hE = Math.min(RK.pitch, crossAt(1, yPost + pT / 2, 0, xe[0], xe[1]) - g.min[2] - 1.5);
          // the cables crossing the plate's plane (x) over the bracket's run (y) within 1U above the platform
          const xm = (xs[0] + xs[1]) / 2;
          const within = new Map();
          for (const rc of routes) {
            if (rc.joint) continue;
            for (let i = 0; i + 1 < rc.route.length; i++) {
              const a = rc.route[i];
              const b = rc.route[i + 1];
              const n = Math.max(2, Math.ceil(len3(sub3(b, a)) / 4));
              for (let j = 0; j <= n; j++) {
                const q = G.lerp3(a, b, j / n);
                if (Math.abs(q[0] - xm) > rc.r + pT / 2 || q[1] < yPost + pT || q[1] > yEdge) continue;
                const h = q[2] - rc.r - zT;
                if (h > RK.pitch || q[2] + rc.r < zT) continue;
                within.set(rc.c.id, Math.min(within.get(rc.c.id) ?? Infinity, h));
              }
            }
          }
          (stats.brackets ??= []).push({ shelf: d.id, side: left ? "left" : "right", plate_mm: f1(hS), ear_mm: f1(hE), cables_within_1u: Object.fromEntries([...within].sort((p, q) => p[1] - q[1]).map(([id, h]) => [id, f1(Math.max(0, h))])) });
          if (hS >= 3) boxSolid(d, `${d.id}.bracket`, { min: [xs[0], yPost + pT, g.min[2]], max: [xs[1], yEdge, zT + hS] }, { tone: "mid" });
          if (hE >= 6) {
            const ear = { min: [xe[0], yPost, g.min[2]], max: [xe[1], yPost + pT, g.min[2] + hE] };
            const F = faceOf(ear, [0, 1, 0]);
            const xh = left ? g.min[0] + RK.holeFromEdge : g.max[0] - RK.holeFromEdge;
            const hs = [6.35, 38.1].filter((dz) => dz < hE - 2);
            const ed = seen(F.normal) ? Ln(hs.map((dz) => faceRound(F, xh, g.min[2] + dz, 4.2, 0.05, 12)).join(""), { tone: "lo" }) + Dots(faceDots(F, hs.map((dz) => [xh, g.min[2] + dz]), 0.05), { size: 0.45, tone: "mid" }) : "";
            boxSolid(d, `${d.id}.bracket`, ear, { tone: "mid" }, { extra: ed, bevel: 0.3 });
          }
        }
      }
    }
  }

  // the IP-50CX radio: its die-cast body, cooling fins over its own top, the waveguide flange boss. A radio the twin
  // lays upside down (its 'orientation': the front radio of an IP-50 hop shelf) shows its base on top (a plain cover
  // with its four screws) and its fins face the shelf; its label plate sits high on the port face, as its ground screw
  // does in the twin
  function radio(d) {
    const g = d.geom;
    const fins = [];
    const extra = [];
    const flipped = /upside down/i.test(`${d.extra?.orientation ?? ""} ${d.sub ?? ""}`);
    for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]]) {
      if (!seen(n)) continue;
      const F = faceOf(g, n);
      extra.push(portsOnFace(d, F, g));
      if (n[2] === 1 && !flipped) {
        const pitch = 9;
        const nf = Math.floor((g.size[0] - 24) / pitch);
        for (let i = 0; i < nf; i++) fins.push(faceSlot(F, g.min[0] + 12 + i * pitch, g.min[1] + 14, g.min[0] + 15 + i * pitch, g.max[1] - 14, 0.05));
        extra.push(Knock(fins.join(""), { tone: "lo" }));
      } else if (n[2] === 1) {
        // the base: a cover plate inset from the edges and its four screws
        const u0 = g.min[0] + 18, u1 = g.max[0] - 18, v0 = g.min[1] + 18, v1 = g.max[1] - 18;
        extra.push(Ln(faceRect(F, u0, v0, u1, v1, 0.05), { tone: "lo" }) + Dots(faceDots(F, [[u0 + 8, v0 + 8], [u1 - 8, v0 + 8], [u0 + 8, v1 - 8], [u1 - 8, v1 - 8]], 0.05), { size: 0.5, tone: "mid" }));
      } else if (n[1] !== 0) {
        // the label plate, clear of the ports on that face and their LEDs (occupancy): shortened, or left out when no
        // 30 mm of it is free
        if (g.size[F.ua] > 140 && g.size[2] > 50) {
          const want = flipped ? [g.min[F.ua] + 20, g.max[2] - 36, g.min[F.ua] + 90, g.max[2] - 12] : [g.min[F.ua] + 20, g.min[2] + 12, g.min[F.ua] + 90, g.min[2] + 36];
          const fit = clearOf(want, occupancy(d, F, 3), 30);
          if (fit) extra.push(labelPlate(F, ...fit));
        }
      }
      // the waveguide interface: a square flange boss with its four bolts round the WR-62 opening
      for (const wg of (d.ports ?? []).filter((q) => q.type === "WG" && dot3(q.normal, n) > 0.5)) {
        const cu = wg.at[F.ua];
        const cv = wg.at[F.va];
        const h = 16.65;
        extra.push(Ln(faceRect(F, cu - h, cv - h, cu + h, cv + h, 0.05) + faceRect(F, cu - 7.9, cv - 4, cu + 7.9, cv + 4, 0.05), { tone: "lo" }) + Dots(faceDots(F, [[cu - 11.5, cv - 11.5], [cu + 11.5, cv - 11.5], [cu - 11.5, cv + 11.5], [cu + 11.5, cv + 11.5]], 0.05), { size: 0.5, tone: "mid" }));
      }
    }
    const seam = k.sideSeam(planOf(g, 3), g.min[2] + g.size[2] * 0.5, P, 3);
    boxSolid(d, d.id, g, { tone: "mid" }, { r: 3, steps: 3, bevel: 0.6, inner: Ln(seam, { tone: "faint" }), extra: extra.join("") });
  }

  // a WR-62 to SMA transition: square flange (bolt circle), the body, and its SMA port
  function transition(d) {
    const g = d.geom;
    const extra = [];
    for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]]) {
      if (!seen(n)) continue;
      const F = faceOf(g, n);
      extra.push(portsOnFace(d, F, g));
      const wg = (d.ports ?? []).find((p) => p.type === "WG" && dot3(p.normal, n) > 0.5);
      if (wg) {
        const cu = wg.at[F.ua];
        const cv = wg.at[F.va];
        const s = 11.5;
        extra.push(Dots(faceDots(F, [[cu - s, cv - s], [cu + s, cv - s], [cu - s, cv + s], [cu + s, cv + s]], 0.05), { size: 0.55, tone: "hi" }) + Ln(faceRect(F, cu - 7.9, cv - 4, cu + 7.9, cv + 4, 0.05), { tone: "lo" }));
      }
    }
    boxSolid(d, d.id, g, { tone: "hi" }, { r: 1, steps: 2, bevel: 0.3, extra: extra.join("") });
  }

  function instrument(d) {
    // a bench instrument: its case with handles' bosses, the front with the display window, the knob and the keys
    const g = d.geom;
    const front = (d.ports ?? []).length ? mul3((d.ports ?? [])[0].normal, -1) : [0, 1, 0];
    smallBox(d, {
      plainFace: front,
      extraFaces(F, n) {
        if (dot3(n, front) < 0.5) return "";
        const u0 = g.min[F.ua];
        const u1 = g.max[F.ua];
        const w = u1 - u0;
        const v0 = g.min[2];
        const h = g.size[2];
        const lines = [faceRect(F, u0 + w * 0.06, v0 + h * 0.3, u0 + w * 0.6, v0 + h * 0.88, 0.05), faceRect(F, u0 + w * 0.08, v0 + h * 0.33, u0 + w * 0.58, v0 + h * 0.85, 0.05)];
        lines.push(faceRound(F, u0 + w * 0.8, v0 + h * 0.62, h * 0.11, 0.05), faceRound(F, u0 + w * 0.8, v0 + h * 0.62, h * 0.04, 0.05, 12));
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) lines.push(faceRect(F, u0 + w * (0.66 + i * 0.075), v0 + h * (0.1 + j * 0.06), u0 + w * (0.71 + i * 0.075), v0 + h * (0.14 + j * 0.06), 0.05));
        return Ln(lines.join(""), { tone: "lo" });
      },
    });
  }

  function monitorOf(d) {
    // a monitor: base plate on the table, neck, and the panel with its bezel and screen
    const g = d.geom;
    const cx = (g.min[0] + g.max[0]) / 2;
    const depth = g.size[1];
    const baseH = 8;
    const panelD = Math.min(24, depth * 0.45);
    const base = { min: [cx - 110, g.min[1], g.min[2]], max: [cx + 110, g.max[1], g.min[2] + baseH] };
    boxSolid(d, `${d.id}.base`, base, { tone: "mid" }, { r: 6, steps: 3, bevel: 0.5, extra: Dots([at([cx - 14, (base.min[1] + base.max[1]) / 2 - 10, base.max[2]]), at([cx + 14, (base.min[1] + base.max[1]) / 2 - 10, base.max[2]])], { size: 0.5, tone: "mid" }) });
    const panelZ0 = g.min[2] + Math.min(60, g.size[2] * 0.18);
    const neck = { min: [cx - 22, g.min[1] + 4, g.min[2] + baseH], max: [cx + 22, g.max[1] - panelD, panelZ0 + 60] };
    boxSolid(d, `${d.id}.neck`, neck, { tone: "mid" }, { r: 4, steps: 2 });
    const panel = { min: [g.min[0], g.max[1] - panelD, panelZ0], max: [g.max[0], g.max[1], g.max[2]] };
    const F = faceOf(panel, [0, 1, 0]);
    // the bezel, the screen inside it and a faint inset at the screen's edge, the power LED and the menu keys
    const extra = seen(F.normal) ? Ln(faceRect(F, panel.min[0] + 10, panel.min[2] + 16, panel.max[0] - 10, panel.max[2] - 10, 0.05) + faceRect(F, panel.min[0] + 12, panel.min[2] + 18, panel.max[0] - 12, panel.max[2] - 12, 0.05), { tone: "lo" }) + Ln(faceRect(F, panel.min[0] + 16, panel.min[2] + 22, panel.max[0] - 16, panel.max[2] - 16, 0.05), { tone: "faint" }) + Dots(faceDots(F, [[panel.max[0] - 24, panel.min[2] + 8]], 0.05), { size: 0.5, tone: "hi" }) + Dots(faceDots(F, [[panel.max[0] - 40, panel.min[2] + 8], [panel.max[0] - 50, panel.min[2] + 8], [panel.max[0] - 60, panel.min[2] + 8]], 0.05), { size: 0.45, tone: "mid" }) : "";
    boxSolid(d, `${d.id}.panel`, panel, { tone: "mid" }, { r: 4, steps: 2, bevel: 0.5, extra });
    // the electronics housing on the panel's back, out to the twin's back face, carrying the ports
    const rearPorts = (d.ports ?? []).filter((p) => p.normal[1] < -0.5);
    if (rearPorts.length) {
      const xs = rearPorts.map((p) => p.at[0]);
      const zs = rearPorts.map((p) => p.at[2]);
      const hz0 = Math.max(panel.min[2] + 10, Math.min(...zs) - 30);
      const housing = { min: [Math.max(panel.min[0] + 20, Math.min(...xs) - 50), g.min[1], hz0], max: [Math.min(panel.max[0] - 20, Math.max(...xs) + 50), panel.min[1], Math.min(panel.max[2] - 20, Math.max(...zs) + 90)] };
      const hb = faceOf(housing, [0, -1, 0]);
      const hextra = seen(hb.normal) ? portsOnFace(d, hb, housing) + Knock(ventField(hb, housing.min[0] + 8, Math.max(...zs) + 20, housing.max[0] - 8, housing.max[2] - 8, [], { pitch: 8, slot: 3 }).join(""), { tone: "faint" }) : "";
      boxSolid(d, `${d.id}.housing`, housing, { tone: "mid" }, { r: 3, steps: 2, bevel: 0.4, extra: hextra });
    }
  }

  function keyboardOf(d) {
    // the keyboard (key grid on its top) and the mouse at its right end, both on the table
    const g = d.geom;
    const kbW = g.size[0] * 0.8;
    const kb = { min: [...g.min], max: [g.min[0] + kbW, g.max[1], g.max[2]] };
    const Ft = faceOf(kb, [0, 0, 1]);
    const keys = [];
    const rows = 5;
    const cols = 16;
    const kw = (kbW - 16) / cols;
    const kd = (g.size[1] - 16) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) keys.push(faceRect(Ft, kb.min[0] + 8 + i * kw + 0.8, kb.min[1] + 8 + j * kd + 0.8, kb.min[0] + 8 + (i + 1) * kw - 0.8, kb.min[1] + 8 + (j + 1) * kd - 0.8, 0.05));
    boxSolid(d, `${d.id}.keys`, kb, { tone: "mid" }, { r: 4, steps: 2, bevel: 0.4, extra: seen([0, 0, 1]) ? Ln(keys.join(""), { tone: "lo" }) : "" });
    const mw = Math.min(64, g.size[0] - kbW - 20);
    if (mw > 20) {
      const mx = g.max[0] - mw;
      const my = (g.min[1] + g.max[1]) / 2 - 50;
      const Fm = G.frameOf([mx + mw / 2, my + 50, g.min[2]], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
      turnedSolid(d, `${d.id}.mouse`, Fm, [[0, mw / 2], [g.size[2] * 0.4, mw / 2, 1], [g.size[2] * 0.75, mw * 0.36, 1], [g.size[2], 0, 1]], { tone: "mid" });
    }
    // the keyboard's own port at its back edge
    for (const n of [[0, 1, 0], [0, -1, 0]]) jacks(d, faceOf(g, n));
  }

  function earthBar(d) {
    // a tinned copper bar on two insulators: the bar, the studs at its ports (nut and washer)
    const g = d.geom;
    const extra = [];
    for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      if (!seen(n)) continue;
      const F = faceOf(g, n);
      const studs = (d.ports ?? []).filter((p) => dot3(p.normal, n) > 0.5);
      const lines = [];
      for (const p of studs) lines.push(faceRound(F, p.at[F.ua], p.at[F.va], 3.4, 0.05, 12));
      // the studs (M6, nut and a 12 mm washer) as solid dots at the washer's size, so the stud row reads at 1:1 (on a
      // missing bar the page draws them in the card colour, page.mjs .pc-studs, as the bar's face is red)
      if (studs.length) extra.push(`<g class="pc-studs">${Dots(faceDots(F, studs.map((p) => [p.at[F.ua], p.at[F.va]]), 0.06), { size: +Math.max(1.2, 6 * KS).toFixed(2), tone: "hi" })}</g>`);
      // every stud hole along the bar (the bar has more holes than lugs on it)
      const long = g.size[F.ua] >= g.size[F.va] ? F.ua : F.va;
      const other = long === F.ua ? F.va : F.ua;
      const n0 = Math.max(2, Math.floor(g.size[long] / 25));
      for (let i = 0; i < n0; i++) {
        const c = [0, 0];
        c[long === F.ua ? 0 : 1] = g.min[long] + (i + 0.5) * (g.size[long] / n0);
        c[long === F.ua ? 1 : 0] = (g.min[other] + g.max[other]) / 2;
        lines.push(faceRound(F, c[0], c[1], 1.6, 0.05, 10));
      }
      extra.push(Ln(lines.join(""), { tone: "lo" }));
    }
    // a card-coloured gap round it: the bar stands flush on the rear post (both red when missing) and would merge with it
    boxSolid(d, d.id, g, { tone: "hi" }, { r: 1, steps: 2, bevel: 0.3, extra: extra.join(""), gap: 1.2 });
  }

  function antennaOf(d) {
    // a GNSS dome: the radome turned over its base
    const g = d.geom;
    const c = centreOf(g);
    const R0 = Math.min(g.size[0], g.size[1]) / 2;
    const F = G.frameOf([c[0], c[1], g.min[2]], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    const h = g.size[2];
    // base flange (on the roof plate), the neck, and the radome
    turnedSolid(d, d.id, F, [[0, R0], [h * 0.06, R0], [h * 0.06, R0 * 0.62], [h * 0.14, R0 * 0.62], [h * 0.14, R0 * 0.96], [h * 0.3, R0 * 0.98, 1], [h * 0.6, R0 * 0.88, 1], [h * 0.85, R0 * 0.58, 1], [h, 0, 1]], { tone: "hi" });
  }

  function bridgeOf(d) {
    // a wire-basket tray: two side wires, the floor mesh (closed cells), joined at the ends
    const g = d.geom;
    const Ft = faceOf(g, [0, 0, 1]);
    const cells = [];
    const n = Math.max(2, Math.floor(g.size[0] / 50));
    const m = Math.max(2, Math.floor(g.size[1] / 50));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const w = g.size[0] / n;
      const h = g.size[1] / m;
      cells.push(faceRect(Ft, g.min[0] + i * w + 2, g.min[1] + j * h + 2, g.min[0] + (i + 1) * w - 2, g.min[1] + (j + 1) * h - 2, 0.05));
    }
    boxSolid(d, d.id, g, { tone: "mid" }, { extra: seen([0, 0, 1]) ? Ln(cells.join(""), { tone: "lo" }) : "" });
  }


  /* ================================================================== pads, port parts */

  function drawPad(p) {
    const g = p.geom;
    const F = G.frameAlong(g.from, g.axis);
    const L = g.length;
    const r = g.r;
    // an SMA attenuator: male coupling nut (hex) at its IN end, the body with its label band, the female thread at OUT
    const nut = Math.min(7, L * 0.25);
    const thread = Math.min(5, L * 0.16);
    const outR = Math.min(r, Math.max(r * 0.66, PLUGS.SMA.r + 0.3));
    const prof = [[0, r * 0.92], [nut, r * 0.92], [nut, r * 0.86], [nut + 1, r * 0.86], [nut + 1, r], [L - thread - 1, r], [L - thread - 1, outR], [L, outR]];
    const inner = Ln(G.arcOf(F, nut + (L - thread - nut) * 0.35, r, P) + G.arcOf(F, nut + (L - thread - nut) * 0.75, r, P), { tone: "faint" });
    // a pad stack belongs to the harness of the cables it terminates (the IF lanes end on their pads)
    const stack = byId.get(p.hints?.parent);
    const owner = (stack?.ports ?? []).map((q) => q.cable && harnessOf.get(q.cable)).find(Boolean);
    turnedSolid(p, p.id, F, prof, { tone: "hi" }, { inner, owner });
  }

  function drawPortPart(pp) {
    const g = pp.geom;
    const n = g.normal;
    const out = g.nominal?.out ?? 10;
    const [a, b] = g.nominal?.size ?? [10, 10];
    const host = byId.get(pp.hints.parent);
    const F = G.frameAlong(g.at, n);
    // the in-plane axes: u along x (or y on an x-facing port), v up
    const up = Math.abs(n[2]) > 0.5 ? [0, 1, 0] : [0, 0, 1];
    const side = unit3(cross3(up, n));
    const Fp = G.frameOf(g.at, n, side, up);
    const owner = endOwner.get(pp.hints.port) ?? pp.hints.parent;
    if (pp.kind === "load") {
      prismSolid(pp, pp.id + ".nut", Fp, hexagon(a / 2), 0, out * 0.4, { tone: "mid" }, { owner });
      discSolid(pp, pp.id, F, out * 0.4, out, a * 0.42, { tone: "hi" }, { owner });
      return;
    }
    const w = Math.max(a, b) === a ? a : b;
    const h = Math.min(a, b);
    const poly = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    const extra = pp.kind === "sfp" ? Ln(G.circleOf ? "" : "", { tone: "lo" }) : "";
    prismSolid(pp, pp.id, Fp, poly, 0, out, { tone: "hi" }, { extra, owner });
    void host;
  }

  /* ================================================================== cables */

  // pass 1: every cable's drawn route and its two connector stacks.
  //   The route is the twin polyline, cleaned (duplicate points, collinear points and back-and-forth spikes dropped),
  //   lifted or set off where it lies on or runs over a resting surface (a table top, the cable bridge) by the least
  //   amount that rests it on that surface, and its corners bent (kit fillet). At each end the connector stack (the
  //   port part, if any, then the plug shell) runs straight out of the port along the first leg; where that leg is too
  //   short for a straight plug and a bend, the plug is a right-angle plug: its body runs to the twin corner and the
  //   turn happens inside its elbow (a ball), so the cable leaves the elbow along the twin's next leg.
  // a polyline with the part from its end `fromEnd` (0: the first point, 1: the last) down to height z dropped: it
  // starts (or ends) where it first comes down through z
  function clipAbove(pts, z, fromEnd) {
    const p = fromEnd === 0 ? pts : [...pts].reverse();
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i];
      const b = p[i + 1];
      if (a[2] > z && b[2] < z) {
        const q = G.lerp3(a, b, (a[2] - z) / (a[2] - b[2]));
        const out = [q, ...p.slice(i + 1).map((x) => [...x])];
        return fromEnd === 0 ? out : out.reverse();
      }
    }
    return pts;
  }
  function prepareCables(list) {
    const rests = restSurfaces();
    // the solids a bend must keep clear of: the rack's posts and frames and the earth bars (a bend cuts its corner)
    const obstacles = [...(RK ? [...RK.posts.map((pp) => pp.box), ...RK.frames] : []), ...devices.filter((d) => d.kind === "earthbar" && d.geom?.min).map((d) => d.geom)];
    const out = [];
    for (const c of list) {
      const g = c.geom;
      if (!g || !g.route) continue;
      const r = g.r;
      const ends = c.ends;
      let pts = cleanRoute(g.route, c.id);
      // the twin polyline the drawn route is measured against: the twin's own points (consecutive duplicates dropped,
      // the back-and-forth spikes kept)
      let twinLine = g.route;
      // a lead cut away with the wall in this view (cutLeads): drawn from its other end up to the cut, its end there a
      // cut end (no plug, not a terminal)
      const cl = cutLeads.get(c.id);
      const cutEnd = cl ? ends.findIndex((e) => e?.device === cl.thing) : -1;
      if (cutEnd >= 0) {
        pts = clipAbove(pts, cl.z, cutEnd);
        twinLine = clipAbove(twinLine, cl.z, cutEnd);
      }
      const twinPts = pts.map((p) => [...p]);
      if (pts.length < 2) {
        out.push({ c, pts, r, ends, joint: true });
        continue;
      }
      const restOn = new Set();
      const Rb = Math.max(2.6 * r, 6);
      // a port part longer than the twin's first leg (a barrel adaptor) reaches past the corner: the corner moves out
      // to the part's back face, so the cable leaves the part and then turns
      for (const i of [0, 1]) {
        const e = ends[i];
        const pp = e && i !== cutEnd ? portPartAt.get(e.port) : null;
        const out = pp ? pp.geom.nominal?.out ?? 0 : 0;
        if (!out || pts.length < 3) continue;
        const tip = i === 0 ? pts[0] : pts[pts.length - 1];
        const ci = i === 0 ? 1 : pts.length - 2;
        const leg = len3(sub3(pts[ci], tip));
        if (out + 1 > leg) {
          const dir = unit3(sub3(pts[ci], tip));
          pts[ci] = add3(tip, mul3(dir, out + 1));
          stats.cornersMoved = [...(stats.cornersMoved ?? []), { cable: c.id, end: e.port, mm: f1(out + 1 - leg) }];
        }
      }
      pts = smoothJogs(pts, 2.6 * Rb, c.id, r);
      pts = restRoute(pts, r, rests, restOn);

      const endInfo = [0, 1].map((i) => {
        const e = ends[i];
        const pp = e ? portPartAt.get(e.port) : null;
        const partLen = pp ? pp.geom.nominal?.out ?? 0 : 0;
        const plugless = Boolean(pp && ["dcplug", "dcconn", "dcadaptor"].includes(pp.kind));
        const fitted = c.follows && e && e.device === c.follows;
        const spec = fitted ? { shape: "round", r: Math.min(9, r * 2.6), len: 16, note: "strain-relief gland of a fitted cord" } : PLUGS[e?.type] ?? PLUGS.DC;
        const tip = i === 0 ? pts[0] : pts[pts.length - 1];
        const C = i === 0 ? pts[1] : pts[pts.length - 2];
        const leg = len3(sub3(C, tip));
        const dir = unit3(sub3(C, tip));
        if (i === cutEnd) return { e, pp: null, partLen: 0, plugless: true, plug: 0, spec: { shape: "round", r, len: 0 }, len: 0, dir, tip, C, leg, elbow: false, cut: true };
        const nominal = plugless ? 0 : spec.len;
        const straight = pts.length === 2;
        // the bend after a straight plug needs the radius this view gives it (a bend seen edge-on is larger)
        const next = i === 0 ? pts[2] : pts[pts.length - 3];
        let bendR = Rb;
        if (!straight && next) {
          const into = unit3(sub3(C, tip));
          const outOf = unit3(sub3(next, C));
          const cr = cross3(into, outOf);
          if (len3(cr) > 1e-6) bendR = Math.max(Rb, (1.3 * r) / (0.7 * Math.max(0.05, Math.abs(dot3(unit3(cr), V))) ** 2));
        }
        const room = straight ? leg / 2 - 1 : leg - partLen - 2.1 * Math.min(bendR, 3 * Rb);
        if (straight || nominal <= room) {
          const plug = plugless ? 0 : Math.max(PLUG_MIN, Math.min(nominal, straight ? leg / 2 - partLen - 1 : nominal));
          if (plug < nominal - 1e-6) stats.shortPlugs.push({ cable: c.id, end: e?.port, type: e?.type, nominal, drawn: f1(plug), leg: f1(leg) });
          return { e, pp, partLen, plugless, plug, spec, len: partLen + plug, dir, tip, C, leg, elbow: false };
        }
        // a right-angle plug: body to the corner, the turn inside its elbow ball (behind a port part that is itself the
        // cable's connector, a boot); the ball fits the leg
        const bodySpec = plugless ? { shape: "round", r: Math.max(r * 1.5, Math.min(...(pp.geom.nominal?.size ?? [8]).slice(0, 2)) * 0.4), len: 0, note: "strain-relief boot" } : spec;
        const ballR = Math.min((bodySpec.shape === "box" ? Math.max(bodySpec.u, bodySpec.v) : bodySpec.r) + 0.4, leg - partLen - 0.2 > 0 ? Math.max(leg - partLen - 0.2, r * 1.3) : r * 1.3, leg - 0.2);
        const plug = Math.max(0, leg - partLen - ballR * 0.7);
        stats.elbows = (stats.elbows ?? 0) + 1;
        return { e, pp, partLen, plugless, plug, spec: bodySpec, len: leg + ballR, dir, tip, C, leg, elbow: true, ballR };
      });
      // the route: straight stacks, bent corners, the elbow corners left sharp (they are inside their elbows)
      const inner = pts.slice(endInfo[0].elbow ? 1 : 0, endInfo[1].elbow ? pts.length - 1 : pts.length);
      const ctl = [...inner];
      if (!endInfo[0].elbow && endInfo[0].len > 0.5 && pts.length > 2 && endInfo[0].len < endInfo[0].leg - 0.5) ctl.splice(1, 0, add3(pts[0], mul3(endInfo[0].dir, endInfo[0].len)));
      if (!endInfo[1].elbow && endInfo[1].len > 0.5 && pts.length > 2 && endInfo[1].len < endInfo[1].leg - 0.5) ctl.splice(ctl.length - 1, 0, add3(pts[pts.length - 1], mul3(endInfo[1].dir, endInfo[1].len)));
      const bent = filletClear(ctl, Rb, r, obstacles);
      const route = [...(endInfo[0].elbow ? [pts[0]] : []), ...bent, ...(endInfo[1].elbow ? [pts[pts.length - 1]] : [])];
      // a bend that sags into a resting surface (the arc cuts below its corner) is lifted onto it
      for (const q of route) for (const { box } of rests) {
        const lo = box.min.map((v) => v - r);
        const hi = box.max.map((v) => v + r);
        if (![0, 1, 2].every((kk) => q[kk] > lo[kk] + 1e-6 && q[kk] < hi[kk] - 1e-6)) continue;
        let best = null;
        for (let kk = 0; kk < 3; kk++) for (const edge of [lo[kk], hi[kk]]) {
          const dd = Math.abs(edge - q[kk]);
          if (!best || dd < best.d) best = { kk, edge, d: dd };
        }
        if (best.d < 3) q[best.kk] = best.edge;
      }
      // a bar the drawn cable passes closer than the audit's clearance (the twin runs a lane past an earth bar): the
      // cable lies against it there
      for (const { name, box } of contactSurfaces()) {
        const need = r + Math.max(0.2 * UNIT_MM, 0.5 * r) + 0.5;
        const near = route.some((_, i) => {
          if (i + 1 >= route.length) return false;
          const n = Math.max(2, Math.ceil(len3(sub3(route[i + 1], route[i])) / 3));
          return Array.from({ length: n + 1 }, (_, j) => G.lerp3(route[i], route[i + 1], j / n)).some((m) => Math.hypot(...[0, 1, 2].map((kk) => Math.max(box.min[kk] - m[kk], 0, m[kk] - box.max[kk]))) < need);
        });
        if (near && !ends.some((e) => e.device === name)) restOn.add(name);
      }
      const total = G.pathLength(route);
      const gaps = [];
      if (endInfo[0].len > 0) gaps.push([0, Math.min(endInfo[0].len, total / 2)]);
      if (endInfo[1].len > 0) gaps.push([Math.max(total - endInfo[1].len, total / 2), total]);
      out.push({ c, pts, twinPts, r, ends, endInfo, route, total, gaps, restOn, cutEnd, dev: hausdorff(route, twinLine), devAxis: hausdorff(pts, twinLine) });
    }
    return out;
  }

  // The kit's fillet, corner by corner: each corner takes the kit's radius for the view (a bend seen edge-on gets a
  // larger one, so it does not pinch on screen) unless that arc would come closer than the audit's clearance to a post,
  // frame or earth bar; then the largest smaller radius that keeps clear (never under 2.6 r).
  function filletClear(points, Rb, r, boxes) {
    if (points.length < 3) return points.map((p) => [...p]);
    const out = [[...points[0]]];
    const need = r + Math.max(0.2 * UNIT_MM, 0.5 * r);
    const boxDist = (p, b) => {
      const d = [0, 1, 2].map((kk) => Math.max(b.min[kk] - p[kk], 0, p[kk] - b.max[kk]));
      return Math.hypot(...d);
    };
    for (let i = 1; i < points.length - 1; i++) {
      const prev = points[i - 1];
      const here = points[i];
      const next = points[i + 1];
      const into = unit3(sub3(here, prev));
      const outOf = unit3(sub3(next, here));
      const turn = Math.acos(Math.max(-1, Math.min(1, dot3(into, outOf))));
      if (turn < 1e-3) {
        out.push([...here]);
        continue;
      }
      const room = Math.min(len3(sub3(here, prev)), len3(sub3(next, here))) * 0.48;
      const facing = Math.abs(dot3(unit3(cross3(into, outOf)), V));
      const kitR = Math.max(Rb, (1.3 * r) / (0.7 * Math.max(0.05, facing) ** 2));
      const arcOf = (R) => {
        const cut = Math.min(R * Math.tan(turn / 2), room);
        const a = sub3(here, mul3(into, cut));
        const b = add3(here, mul3(outOf, cut));
        const count = Math.max(2, Math.ceil((8 * turn) / (Math.PI / 2)));
        const pts = [];
        for (let step = 0; step <= count; step++) {
          const t = step / count;
          pts.push(G.lerp3(G.lerp3(a, here, t), G.lerp3(here, b, t), t));
        }
        return pts;
      };
      const near = boxes.filter((b) => boxDist(here, b) < room + need + 5);
      let arc = arcOf(kitR);
      if (near.length) {
        const clearOf = (pts) => pts.every((q) => near.every((b) => boxDist(q, b) >= need));
        for (let R = kitR; R >= Rb * 0.999; R /= 1.25) {
          arc = arcOf(R);
          if (clearOf(arc)) break;
        }
      }
      out.push(...arc);
    }
    out.push([...points[points.length - 1]]);
    return out;
  }

  // A jog shorter than a bend (the twin's 1-20 mm steps between lanes, a drop onto the table top) is eased, keeping the
  // drawn line close to the twin polyline:
  //   a tiny jog (under 6 mm or 2.2 radii, less than the tube's own width) collapses: an inner one to its midpoint, one
  //   next to an end leg onto that leg's corner (the end legs never move); the line moves by less than the jog
  //   a larger jog becomes a diagonal through its middle that takes half the jog's length from each leg beside it (a
  //   45-degree slope, within a quarter of the jog of the twin's line); next to an end leg the end corner stays and the
  //   diagonal lands half the jog along the far leg (within 0.45 of the jog)
  function smoothJogs(pts, J, id, r) {
    let q = pts.map((p) => [...p]);
    const tiny = Math.max(6, 2.2 * r);
    const eased = [];
    const isEased = (a, b) => eased.some(([p, s]) => len3(sub3(p, a)) < 1e-6 && len3(sub3(s, b)) < 1e-6);
    // a jog is a short leg between two real corners (the twin's square lane jogs); a short leg between two gentle
    // turns is a piece of a curve the twin itself draws (the IP-50 hop cable's arc, sampled every 12 mm) and is kept
    const turn = (i) => { const u = unit3(sub3(q[i], q[i - 1])); const w = unit3(sub3(q[i + 1], q[i])); return Math.acos(Math.max(-1, Math.min(1, dot3(u, w)))); };
    const GENTLE = Math.PI / 6;
    for (let guard = 0; guard < 60 && q.length > 3; guard++) {
      let pick = -1;
      let best = Infinity;
      for (let i = 1; i + 2 <= q.length - 2; i++) {
        const L = len3(sub3(q[i + 1], q[i]));
        if (L < J && L < best && !(i === 1 && i + 1 === q.length - 2) && !isEased(q[i], q[i + 1]) && !(turn(i) < GENTLE && turn(i + 1) < GENTLE)) {
          best = L;
          pick = i;
        }
      }
      if (pick < 0) break;
      const a = q[pick];
      const b = q[pick + 1];
      if (best < tiny) {
        if (pick === 1) q.splice(pick + 1, 1);
        else if (pick + 1 === q.length - 2) q.splice(pick, 1);
        else q.splice(pick, 2, G.lerp3(a, b, 0.5));
        if (id) stats.jogs.push({ cable: id, mm: f1(best), how: "collapsed" });
      } else {
        const legIn = len3(sub3(a, q[pick - 1]));
        const legOut = len3(sub3(q[pick + 2], b));
        const endIn = pick === 1;
        const endOut = pick + 1 === q.length - 2;
        const p1 = endIn ? [...a] : sub3(a, mul3(unit3(sub3(a, q[pick - 1])), Math.min(best / 2, legIn * 0.45)));
        const p2 = endOut ? [...b] : add3(b, mul3(unit3(sub3(q[pick + 2], b)), Math.min(best / 2, legOut * 0.45)));
        q.splice(pick, 2, p1, p2);
        eased.push([p1, p2]);
        if (id) stats.jogs.push({ cable: id, mm: f1(best), how: "diagonal" });
      }
      q = cleanRoute(q, null);
    }
    return q;
  }

  // resting surfaces: the table top and the cable bridge; a cable that lies on or hangs over one rests on it exactly
  function restSurfaces() {
    const out = [];
    if (table) out.push({ name: "table.top", box: table.geom.members.top });
    for (const d of devices) if (d.kind === "bridge" && d.geom?.min) out.push({ name: d.id, box: d.geom });
    return out;
  }
  // bars a cable may lie against where the twin runs it past them closer than the audit's clearance (an earth bar)
  function contactSurfaces() {
    return devices.filter((d) => d.kind === "earthbar" && d.geom?.min).map((d) => ({ name: d.id, box: d.geom }));
  }
  function restRoute(pts, r, rests, restOn) {
    const q = pts.map((p) => [...p]);
    for (let pass = 0; pass < 3; pass++) {
      for (const { name, box } of rests) {
        const lo = box.min.map((v) => v - r);
        const hi = box.max.map((v) => v + r);
        // a vertex inside the box grown by the radius moves out by the least amount (never a port, never an end leg's
        // corner: the end legs leave their ports along the port normals)
        for (const p of q.slice(2, -2)) {
          if (![0, 1, 2].every((k) => p[k] > lo[k] + 1e-6 && p[k] < hi[k] - 1e-6)) continue;
          let best = null;
          for (let k = 0; k < 3; k++) for (const [edge, sgn] of [[lo[k], -1], [hi[k], 1]]) {
            const d = Math.abs(edge - p[k]);
            if (!best || d < best.d) best = { k, edge, d };
          }
          p[best.k] = best.edge;
          restOn.add(name);
        }
        // a leg that cuts the grown box (its edge or a corner): set the leg off, both ends, by what its deepest point needs
        for (let i = 0; i + 1 < q.length; i++) {
          const a = q[i];
          const b = q[i + 1];
          let deep = null;
          for (let j = 0; j <= 24; j++) {
            const m = G.lerp3(a, b, j / 24);
            if (![0, 1, 2].every((kk) => m[kk] > lo[kk] + 1e-6 && m[kk] < hi[kk] - 1e-6)) continue;
            let best = null;
            for (let kk = 0; kk < 3; kk++) for (const edge of [lo[kk], hi[kk]]) {
              const d = Math.abs(edge - m[kk]);
              if (!best || d < best.d) best = { kk, shift: edge - m[kk], d };
            }
            if (!deep || best.d > deep.d) deep = best;
          }
          if (!deep) continue;
          // the ports (the route's two ends) and the end legs' corners never move
          if (i > 1 && i < q.length - 2) a[deep.kk] += deep.shift;
          if (i + 1 > 1 && i + 1 < q.length - 2) b[deep.kk] += deep.shift;
          restOn.add(name);
        }
        // a leg lying on (or within 3.5 mm of) the surface rests on it there: it may touch it (the twin stacks the
        // table-lane cables 0-3 mm above the top: they lie on it and on each other)
        const samples = (a, b) => { const n = Math.max(2, Math.ceil(len3(sub3(b, a)) / 10)); return Array.from({ length: n + 1 }, (_, j) => G.lerp3(a, b, j / n)); };
        if (!restOn.has(name) && q.some((_, i) => i + 1 < q.length && samples(q[i], q[i + 1]).some((m) => [0, 1, 2].every((kk) => m[kk] > lo[kk] - 3.5 && m[kk] < hi[kk] + 3.5)))) restOn.add(name);
      }
    }
    return q;
  }

  // the largest distance from one polyline to the other, both ways (two-sided Hausdorff, both lines sampled every 2 mm):
  // how far the drawn centreline strays from the twin polyline and the twin polyline from the drawn line
  function deviationOf(route, pts) {
    let worst = 0;
    for (let k2 = 0; k2 < route.length; k2++) {
      const a = route[k2];
      const b = route[k2 + 1] ?? a;
      const n = Math.max(1, Math.ceil(len3(sub3(b, a)) / 2));
      for (let j = 0; j <= (k2 + 1 < route.length ? n : 0); j++) {
        const q = G.lerp3(a, b, j / n);
        let best = Infinity;
        for (let i = 0; i + 1 < pts.length; i++) best = Math.min(best, segDist(q, pts[i], pts[i + 1]));
        if (pts.length === 1) best = len3(sub3(q, pts[0]));
        worst = Math.max(worst, best);
      }
    }
    return worst;
  }
  const hausdorff = (a, b) => (a.length < 2 || b.length < 2 ? 0 : Math.max(deviationOf(a, b), deviationOf(b, a)));

  function cleanRoute(route, id) {
    let pts = route.map((p) => [...p]);
    let changed = true;
    while (changed && pts.length > 2) {
      changed = false;
      for (let i = 1; i < pts.length - 1; i++) {
        const d1 = sub3(pts[i], pts[i - 1]);
        const d2 = sub3(pts[i + 1], pts[i]);
        const l1 = len3(d1);
        const l2 = len3(d2);
        if (l1 < 1e-6 || l2 < 1e-6) { pts.splice(i, 1); changed = true; break; }
        const cr = len3(cross3(d1, d2));
        if (cr < 1e-6 * l1 * l2) {
          if (dot3(d1, d2) < 0 && id) stats.spikes.push({ cable: id, at: pts[i].map(f1), mm: f1(Math.min(l1, l2)) });
          pts.splice(i, 1);
          changed = true;
          break;
        }
      }
    }
    if (pts.length === 2 && len3(sub3(pts[1], pts[0])) < 1e-6) pts = [pts[0]];
    return pts;
  }

  // Each cable as solid pieces for the loom search: its drawn tube (radius r) and its connector stacks (port part,
  // plug shell, elbow ball), each with the arc-length span of the route it stands for.
  function piecesOf(x) {
    const out = [];
    let s = 0;
    for (let i = 0; i + 1 < x.route.length; i++) {
      const a = x.route[i];
      const b = x.route[i + 1];
      const L = len3(sub3(b, a));
      out.push({ a, b, r: x.r, s0: s, s1: s + L });
      s += L;
    }
    x.endInfo.forEach((ei, i) => {
      const at = i === 0 ? 0 : x.total;
      const span = i === 0 ? [0, ei.len] : [x.total - ei.len, x.total];
      const radius = ei.pp ? Math.max(...(ei.pp.geom.nominal?.size ?? [0, 0]).slice(0, 2)) / 2 : 0;
      if (ei.partLen > 0) out.push({ a: ei.tip, b: add3(ei.tip, mul3(ei.dir, ei.partLen)), r: radius, s0: span[0], s1: span[0], at });
      if (ei.plug > 0) out.push({ a: add3(ei.tip, mul3(ei.dir, ei.partLen)), b: add3(ei.tip, mul3(ei.dir, ei.partLen + ei.plug)), r: shellOuter(ei.spec), s0: span[0], s1: span[1], at });
      if (ei.elbow) out.push({ a: ei.C, b: ei.C, r: ei.ballR, s0: span[0], s1: span[1], at });
    });
    return out;
  }

  // Looms: wherever two cables (tube, plug or elbow) come closer than the audit's clearance, that stretch of each is
  // part of a loom; stretches that touch are one loom (union-find). A stretch is padded by a few radii so a cable
  // leaves its loom clear of it. Harnesses: cables that run side by side (parallel legs within a diameter of each
  // other) or that share a loom are one harness, the twin's lanes; a harness is the audit's bundle.
  function findLooms(list) {
    const rs = list.filter((x) => !x.joint);
    const cell = 40;
    const grid = new Map();
    const keyOf = (i, j, l) => `${i},${j},${l}`;
    const all = rs.map((x, ci) => piecesOf(x).map((pc) => ({ ...pc, ci })));
    for (const list2 of all) for (const pc of list2) {
      const pad = pc.r + 8;
      const lo = [0, 1, 2].map((k) => Math.floor((Math.min(pc.a[k], pc.b[k]) - pad) / cell));
      const hi = [0, 1, 2].map((k) => Math.floor((Math.max(pc.a[k], pc.b[k]) + pad) / cell));
      for (let p = lo[0]; p <= hi[0]; p++) for (let q = lo[1]; q <= hi[1]; q++) for (let w = lo[2]; w <= hi[2]; w++) {
        const kk = keyOf(p, q, w);
        if (!grid.has(kk)) grid.set(kk, []);
        grid.get(kk).push(pc);
      }
    }
    const hits = rs.map(() => []);
    rs.forEach((x, ci) => {
      for (const pc of all[ci]) {
        const L = len3(sub3(pc.b, pc.a));
        const n = Math.max(1, Math.ceil(L / 2));
        for (let j = 0; j <= n; j++) {
          const t = j / n;
          const p = G.lerp3(pc.a, pc.b, t);
          const s = pc.s0 + (pc.s1 - pc.s0) * t;
          const kk = keyOf(...[0, 1, 2].map((k) => Math.floor(p[k] / cell)));
          for (const o of grid.get(kk) ?? []) {
            if (o.ci === ci) continue;
            const need = pc.r + o.r + Math.max(0.2 * UNIT_MM, 0.5 * Math.min(x.r, rs[o.ci].r)) + 0.3;
            const { d, t: u } = segNear(p, o.a, o.b);
            if (d < need) hits[ci].push({ s, other: o.ci, os: o.s0 + (o.s1 - o.s0) * u });
          }
        }
      }
    });
    const nodes = [];
    const stretchesOf = rs.map(() => []);
    rs.forEach((x, ci) => {
      const pad = Math.max(4 * x.r, 8);
      const ss = [...new Set(hits[ci].map((h) => h.s))].sort((a, b) => a - b);
      let cur = null;
      const raw = [];
      for (const s of ss) {
        if (cur && s - cur[1] <= 2 * pad) cur[1] = s;
        else {
          if (cur) raw.push(cur);
          cur = [s, s];
        }
      }
      if (cur) raw.push(cur);
      const merged = [];
      for (const [a, b] of raw) {
        const n = { ci, from: Math.max(0, a - pad), to: Math.min(x.total, b + pad), id: nodes.length };
        const prev = merged[merged.length - 1];
        if (prev && n.from <= prev.to) prev.to = Math.max(prev.to, n.to);
        else {
          nodes.push(n);
          merged.push(n);
        }
      }
      // a stretch that reaches into an end's stack takes the whole stack (the plug lies in the loom)
      for (const n of merged) {
        if (n.from < x.endInfo[0].len + pad) n.from = 0;
        if (n.to > x.total - x.endInfo[1].len - pad) n.to = x.total;
      }
      stretchesOf[ci] = merged;
    });
    const parent = new Map(nodes.map((n) => [n.id, n.id]));
    const find = (i) => (parent.get(i) === i ? i : (parent.set(i, find(parent.get(i))), parent.get(i)));
    const nodeAt = (ci, s) => stretchesOf[ci].find((n) => s >= n.from - 1e-6 && s <= n.to + 1e-6) ?? stretchesOf[ci][0];
    const pairSet = new Set();
    rs.forEach((x, ci) => {
      for (const h of hits[ci]) {
        const a = nodeAt(ci, h.s);
        const b = nodeAt(h.other, h.os);
        if (!a || !b) continue;
        parent.set(find(a.id), find(b.id));
        pairSet.add([rs[ci].c.id, rs[h.other].c.id].sort().join("|"));
      }
    });
    const loomOf = new Map();
    const looms = [];
    rs.forEach((x, ci) => {
      x.spans = stretchesOf[ci].map((n) => {
        const root = find(n.id);
        if (!loomOf.has(root)) {
          const L = { id: `loom.${loomOf.size + 1}`, cables: new Set(), spans: [], length: 0 };
          loomOf.set(root, L);
          looms.push(L);
        }
        const L = loomOf.get(root);
        L.cables.add(x.c.id);
        L.spans.push([x.c.id, f1(n.from), f1(n.to)]);
        L.length += n.to - n.from;
        return [n.from, n.to, L];
      });
    });
    looms.sort((a, b) => b.cables.size - a.cables.size || (a.spans[0][0] < b.spans[0][0] ? -1 : 1));
    looms.forEach((L, i) => (L.id = `loom.${i + 1}`));
    rs.forEach((x) => (x.spans = x.spans.map(([a, b, L]) => [a, b, L.id])));

    // harnesses: cables whose parallel legs (cleaned twin polylines) run within HARNESS_MM of each other over 20 mm
    const hp = new Map(rs.map((x) => [x.c.id, x.c.id]));
    const hfind = (i) => (hp.get(i) === i ? i : (hp.set(i, hfind(hp.get(i))), hp.get(i)));
    const join = (a, b) => hp.set(hfind(a), hfind(b));
    const legs = rs.map((x) => {
      const out = [];
      for (let i = 0; i + 1 < x.twinPts.length; i++) {
        const a = x.twinPts[i];
        const b = x.twinPts[i + 1];
        const axis = [0, 1, 2].find((k) => Math.abs(a[k] - b[k]) > 1e-6 && [0, 1, 2].every((j) => j === k || Math.abs(a[j] - b[j]) < 1e-6));
        if (axis !== undefined) out.push({ a, b, axis, lo: Math.min(a[axis], b[axis]), hi: Math.max(a[axis], b[axis]) });
      }
      return out;
    });
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const near = HARNESS_MM;
      let side = false;
      for (const la of legs[i]) {
        for (const lb of legs[j]) {
          if (la.axis !== lb.axis) continue;
          const overlap = Math.min(la.hi, lb.hi) - Math.max(la.lo, lb.lo);
          if (overlap < 20) continue;
          const others = [0, 1, 2].filter((k) => k !== la.axis);
          const d = Math.hypot(...others.map((k) => la.a[k] - lb.a[k]));
          if (d <= near) { side = true; break; }
        }
        if (side) break;
      }
      if (side) join(rs[i].c.id, rs[j].c.id);
    }
    const harness = new Map();
    for (const x of rs) {
      const root = hfind(x.c.id);
      if (!harness.has(root)) harness.set(root, []);
      harness.get(root).push(x.c.id);
    }
    const hlist = [...harness.values()].filter((l) => l.length > 1).sort((a, b) => b.length - a.length);
    const hid = new Map();
    hlist.forEach((l, i) => l.forEach((id) => hid.set(id, `harness.${i + 1}`)));
    rs.forEach((x) => (x.harness = hid.get(x.c.id)));
    return { list: looms, harnesses: hlist.map((l, i) => ({ id: `harness.${i + 1}`, cables: l.sort() })), pairs: [...pairSet].map((p) => p.split("|")) };
  }

  // pass 2: record and draw one cable: its runs (split at loom stretches), chunks, plug shells and elbows
  function drawCable(rc) {
    const { c, r } = rc;
    if (rc.joint) {
      // a zero-length joint (waveguide flange to flange): a gasket between the two flanges, part of its host
      const e = rc.ends[0];
      if (!e) return;
      const Fj = G.frameAlong(rc.pts[0], e.normal);
      discSolid(c, `${c.id}.gasket`, Fj, -0.5, 0.5, 8.5, { tone: "lo" }, { owner: c.id });
      return;
    }
    stats.cables++;
    const { route, total, gaps, endInfo } = rc;
    const spans = rc.spans ?? [];
    const ownerAt = (s) => {
      const sp = spans.find(([a, b]) => s >= a - 1e-6 && s <= b + 1e-6);
      return sp ? sp[2] : c.id;
    };
    const touch = [c.id, ...rc.restOn, ...(wallTouch.get(c.id) ?? [])];
    const cuts = [...new Set(spans.flatMap(([a, b]) => [a, b]).filter((s) => s > 1e-3 && s < total - 1e-3))].sort((a, b) => a - b);
    const runs = runsBetween(total, gaps);
    const recorded = [];
    for (const [from, to] of runs) {
      const marks = [from, ...cuts.filter((s) => s > from + 1e-3 && s < to - 1e-3), to];
      for (let i = 0; i + 1 < marks.length; i++) {
        const a = marks[i];
        const b = marks[i + 1];
        const owner = ownerAt((a + b) / 2);
        const isFirst = a <= from + 1e-6 && from === runs[0][0];
        const isLast = b >= to - 1e-6 && to === runs[runs.length - 1][1];
        recorded.push({
          ...A.tube(G.cut(route, a, b), r, { name: c.id, owner, touch, bundle: rc.harness, limp: true, joined: true }),
          tips: [isFirst && rc.cutEnd !== 0 ? route[0] : null, isLast && rc.cutEnd !== 1 ? route[route.length - 1] : null],
          tipAxes: [G.tangentAlong(route, 0), G.tangentAlong(route, total)],
          tipRims: endInfo.map((ei) => rimOf(ei, r)),
          free: [false, false],
          offset: a,
          total,
          move: [0, 0, 0],
          ride: "",
          piece: "",
        });
      }
    }
    R.tubes.push(...recorded);
    // the route the screen checks see is the drawn tube, shell to shell (an elbow's corner is inside its fitting)
    const g0 = gaps.find(([a]) => a <= 1e-6)?.[1] ?? 0;
    const g1 = gaps.find(([, b]) => b >= total - 1e-6)?.[0] ?? total;
    R.routes.push({ name: c.id, points: g1 - g0 > 1 ? G.cut(route, g0, g1) : route, r, bundle: rc.harness, move: [0, 0, 0], ride: "", piece: "" });
    // chunks break where a loom stretch starts or ends and at the start and end of every bend
    const bendBreaks = [];
    {
      let s0 = 0;
      let inArc = false;
      for (let i = 1; i + 1 < route.length; i++) {
        s0 += len3(sub3(route[i], route[i - 1]));
        const d1 = unit3(sub3(route[i], route[i - 1]));
        const d2 = unit3(sub3(route[i + 1], route[i]));
        const turning = dot3(d1, d2) < Math.cos(0.01);
        if (turning !== inArc) bendBreaks.push(s0);
        inArc = turning;
      }
    }
    // and where it passes a rack post's face plane next to the post (a chunk never wraps a post)
    const postBreaks = [];
    if (RK) {
      let s0 = 0;
      for (let i = 0; i + 1 < route.length; i++) {
        const a = route[i];
        const b = route[i + 1];
        const L = len3(sub3(b, a));
        for (const post of RK.posts) {
          const bx = post.box;
          for (const k2 of [0, 1]) for (const plane of [bx.min[k2], bx.max[k2]]) {
            if ((a[k2] - plane) * (b[k2] - plane) >= 0) continue;
            const t = (plane - a[k2]) / (b[k2] - a[k2]);
            const q = G.lerp3(a, b, t);
            const o = 1 - k2;
            if (q[2] < bx.min[2] - 20 || q[2] > bx.max[2] + 20 || q[o] < bx.min[o] - 60 || q[o] > bx.max[o] + 60) continue;
            postBreaks.push(s0 + t * L);
          }
        }
        s0 += L;
      }
    }
    // and where it crosses the front or rear edge plane of a shelf or tray floor near it (a chunk lies over the floor
    // or in front of it, not both: the floor is one wide item)
    const floorBreaks = [];
    {
      let s0 = 0;
      const floors = devices.filter((d) => ["shelf", "tray", "ip50shelf", "attshelf"].includes(d.kind) && d.geom?.min).map((d) => d.geom);
      for (let i = 0; i + 1 < route.length; i++) {
        const a = route[i];
        const b = route[i + 1];
        const L = len3(sub3(b, a));
        // the edge plane that faces the camera (the one a chunk can be both over and in front of)
        for (const bx of floors) for (const plane of [V[1] > 0 ? bx.max[1] : bx.min[1]]) {
          if ((a[1] - plane) * (b[1] - plane) >= 0) continue;
          const t = (plane - a[1]) / (b[1] - a[1]);
          const q = G.lerp3(a, b, t);
          if (q[0] < bx.min[0] || q[0] > bx.max[0] || q[2] < bx.min[2] - 5 || q[2] > bx.min[2] + 40) continue;
          floorBreaks.push(s0 + t * L);
        }
        s0 += L;
      }
    }
    // and where it gets onto or off a resting surface (the bridge, the table top): a chunk lies on it or it does not
    const restBreaks = [];
    for (const { box } of restSurfaces()) {
      // at the grown box (where the cable gets near it) and at the box's own faces (where it passes over an edge)
      for (const grow of [r + 2, 0]) {
        const lo = box.min.map((v) => v - grow);
        const hi = box.max.map((v) => v + grow);
        const zLo = box.min[2] - r - 2;
        const zHi = box.max[2] + r + 6;
        let s0 = 0;
        for (let i = 0; i + 1 < route.length; i++) {
          const a = route[i];
          const b = route[i + 1];
          const L = len3(sub3(b, a));
          for (const kk of [0, 1]) for (const plane of [lo[kk], hi[kk]]) {
            if ((a[kk] - plane) * (b[kk] - plane) >= 0) continue;
            const t = (plane - a[kk]) / (b[kk] - a[kk]);
            const q = G.lerp3(a, b, t);
            const o = 1 - kk;
            if (q[o] < lo[o] - 1 || q[o] > hi[o] + 1 || q[2] < zLo || q[2] > zHi) continue;
            restBreaks.push(s0 + t * L);
          }
          s0 += L;
        }
      }
    }
    // and where the build asks for one: the middle of a chunk the audit found in a depth cycle on an earlier try
    const askBreaks = view.extraBreaks?.get(c.id) ?? [];
    const breaks = [...new Set([...cuts, ...[...bendBreaks, ...postBreaks, ...floorBreaks, ...restBreaks, ...askBreaks].filter((b) => b > 2 && b < total - 2)])].sort((a, b) => a - b);
    const tubeOpts = { maxLength: Math.max(40, 26 / KS), spacing: Math.max(r * 0.8, 1.4 / KS), gaps, breaks };
    const pieces = tubePieces(route, r, P, tubeOpts);
    // the outlines at a tenth of the kit's 0.1 viewBox px rounding (a long straight tube would show that rounding as a
    // wobble and steps at chunk joints at the page's 16x): the same pieces projected 10x larger, written back at 0.01
    const fine = tubePieces(route, r, P10, { ...tubeOpts, stripes: pieces[0]?.wide ?? false });
    const svgOf = (index) => (fine.length === pieces.length ? fineSvg(tubeSvg(fine[index], { tone: "mid" })) : tubeSvg(pieces[index], { tone: "mid" }));
    // a missing cable carries a dashed centre stripe (its colour-blind cue: the face hatch is coarser than a tube), the
    // dashes laid along the whole route (each chunk's stripe starts where the last one's dash pattern left off)
    let dashAt = 0;
    // A shelf arc (the hop's one SMA cable between the two rack pad stacks, bowed beside the radios' right faces): seen
    // from the front right, the top shelf's arc peaks on screen just where the rear radio's top front-right corner is
    // (59 mm behind the cable), so it would read as hooked over that corner. Its middle (the arc between a fifth and
    // four fifths of its length) gets a card-coloured gap 1.2 screen px wide each side, under the tube in its own
    // painter's items, which cuts the corner's lines behind it: the cable reads as passing in front. The ends keep
    // their outline meeting the pad connectors.
    const padEnds = c.hints?.pad_ends ?? [];
    const arc = padEnds.length === 2 && padEnds.every((e) => { const d = devices.find((q) => q.id === e.pad); return d?.kind === "padstack" && d.hints?.group === "rack"; }) ? [0.2 * total, 0.8 * total] : null;
    // (The gaps of parallel runs are not drawn here: they are masks on the farther cable's own chunks, after the cables.)
    const gapOf = (piece) => {
      if (!arc) return "";
      const s0 = Math.max(arc[0], piece.from), s1 = Math.min(arc[1], piece.to);
      if (s1 - s0 < 0.5) return "";
      const scr = G.cut(route, s0, s1).map(at);
      // the band is the tube's width (viewBox px, times the page's screen px per viewBox px, --pc-s) plus 1.2 screen px
      // each side: strokes do not scale with the zoom (.iso-svg path: non-scaling-stroke), the tube does. Butt ends at
      // the chunk's own ends, so a chunk painted after its neighbour does not cut a notch into the neighbour's tube
      return `<path class="iso-halo pc-gap pc-arc" d="${k.pathOf(scr)}" style="stroke-width:calc(var(--pc-s,.7) * ${(2 * r * KS).toFixed(3)}px + 2.4px);stroke-linecap:butt"/>`;
    };
    pieces.forEach((piece, index) => {
      stats.chunks++;
      const loom = ownerAt((piece.from + piece.to) / 2);
      let stripe = "";
      if (c.missing && piece.points.length > 1) {
        const all = piece.points.map(at);
        // thinned to points 2.5 px apart (and the last), off the line by less than a tenth of a pixel on a bend
        const scr = [all[0]];
        for (let q = 1; q < all.length; q++) if (q === all.length - 1 || Math.hypot(all[q][0] - scr[scr.length - 1][0], all[q][1] - scr[scr.length - 1][1]) >= 2.5) scr.push(all[q]);
        stripe = `<path class="pc-dash" d="${k.pathOf(scr)}" style="stroke-dashoffset:${(-dashAt).toFixed(1)}"/>`;
        for (let q = 1; q < scr.length; q++) dashAt += Math.hypot(scr[q][0] - scr[q - 1][0], scr[q][1] - scr[q - 1][1]);
      }
      stats.chunkSpans[`${c.id}:${index}`] = [piece.from, piece.to];
      put(c, `${c.id}:${index}`, piece.mid, gapOf(piece) + svgOf(index) + stripe, [A.tube(piece.points, piece.radii)], { route: c.id, chunk: index, loom: loom.startsWith("loom") ? loom : undefined });
    });
    // the connector stacks: plug shells and elbows, owned like the run they end (the run touches its own plug)
    endInfo.forEach((ei, i) => {
      const owner = ownerAt(i === 0 ? 0 : total);
      const loom = owner.startsWith("loom") ? owner : undefined;
      if (ei.plug > 0) {
        const F = G.frameAlong(add3(ei.tip, mul3(ei.dir, ei.partLen)), ei.dir);
        plugShell(c, `${c.id}.plug${i}`, F, ei.spec, ei.plug, owner, loom);
        stats.shells++;
      }
      if (ei.elbow) {
        const shape = rec(A.ball(ei.C, ei.ballR, { name: `${c.id}.elbow${i}`, owner }));
        put(c, `${c.id}.elbow${i}`, ei.C, S(G.sphereOf(ei.C, ei.ballR, P, { steps: 28 }), { tone: "hi" }), [shape], { loom });
      }
    });
  }

  // the rim at a route's true end: a plug's own radius, or the cross-section of the port part the cable ends in
  function rimOf(ei, r) {
    if (ei.pp) return Math.min(...(ei.pp.geom.nominal?.size ?? [2 * r, 2 * r]).slice(0, 2)) / 2;
    if (ei.plug > 0) return shellR(ei.spec);
    if (ei.elbow) return Math.min(ei.ballR, r * 2);
    return r;
  }

  function runsBetween(total, gaps) {
    const cutsAt = gaps.slice().sort((a, b) => a[0] - b[0]);
    const out = [];
    let at = 0;
    for (const [a, b] of cutsAt) {
      if (a > at + 1e-6) out.push([at, a]);
      at = Math.max(at, b);
    }
    if (total > at + 1e-6) out.push([at, total]);
    return out;
  }

  function shellR(spec) {
    return spec.shape === "box" ? Math.min(spec.u, spec.v) : spec.r;
  }
  function shellOuter(spec) {
    return spec.shape === "box" ? Math.hypot(spec.u, spec.v) : spec.r;
  }
  function plugShell(meta, name, F, spec, len, owner, loom) {
    const up = Math.abs(F.a[2]) > 0.5 ? [0, 1, 0] : [0, 0, 1];
    const side = unit3(cross3(up, F.a));
    const Fp = G.frameOf(F.o, F.a, side, up);
    let made;
    if (spec.shape === "box") {
      const poly = [[-spec.u, -spec.v], [spec.u, -spec.v], [spec.u, spec.v], [-spec.u, spec.v]];
      made = prismSolid(meta, name, Fp, poly, 0, len, { tone: "hi" }, { owner });
    } else if (spec.shape === "hex") {
      made = prismSolid(meta, name, Fp, hexagon(spec.r), 0, len, { tone: "hi" }, { owner });
    } else {
      made = discSolid(meta, name, F, 0, len, spec.r, { tone: "hi" }, { owner });
    }
    if (loom) made.item.loom = loom;
  }

  /* ================================================================== run */
  const PADS = items.filter((i) => i.type === "pad");
  const T = (label) => process.env.PC_DEBUG && console.error(label, ((Date.now() - T0) / 1000).toFixed(2), R.items.length);
  const T0 = Date.now();
  T("structures done");
  const cables = items.filter((i) => i.type === "cable");
  const routes = prepareCables(cables);
  const looms = findLooms(routes);
  T("routes and looms");
  // Parallel runs (audit_run.mjs parallelRuns): two cables of different looms whose outlines overlap on screen along a
  // straight while 12 mm or more apart in depth read as one doubled cable (the SFP+ fibre and the DC lead along each
  // upside-down A radio's face read as one cable looping from the optic into the DC connector). The routes stay on the
  // twin polylines; where the farther cable shows at the run (farShown), the nearer cable's outline, widened, is cut
  // out of the farther one (a mask on the farther cable's own chunks: gapMasks, after the cables are drawn), and the
  // nearer one is ordered after the farther one (their overlap is too thin for the kit's raster to order), so it reads
  // as passing in front and each reads as its own cable. The mask only takes pixels from the farther cable: it cannot
  // cut a solid, a loom-mate or a third cable (audit_run.mjs gapProbe checks it).
  const loomAtOf = (rc) => (s) => (rc.spans ?? []).find(([a, b]) => s >= a - 1e-6 && s <= b + 1e-6)?.[2] ?? null;
  const meetLines = routes.filter((rc) => !rc.joint).map((rc) => ({ id: rc.c.id, points: rc.route, r: rc.r, loomAt: loomAtOf(rc), devices: (rc.ends ?? []).map((e) => e?.device).filter(Boolean) }));
  const meets = parallelRuns(meetLines, P);
  stats.parallel = meets;
  const harnessOf = new Map(routes.filter((rc) => rc.harness).map((rc) => [rc.c.id, rc.harness]));
  // a port part that is the cable's own connector (DC plug, DC connector, barrel adaptor) belongs to its cable end
  for (const rc of routes) for (const [i, ei] of (rc.endInfo ?? []).entries()) {
    if (!ei.pp || !ei.plugless) continue;
    const sp = (rc.spans ?? []).find(([a, b]) => (i === 0 ? a <= 1e-6 : b >= rc.total - 1e-6));
    endOwner.set(ei.e.port, sp ? sp[2] : rc.c.id);
  }
  for (const d of devices) drawDevice(d);
  T("devices");
  for (const p of PADS) drawPad(p);
  T("pads");
  for (const pp of items.filter((i) => i.type === "portpart")) drawPortPart(pp);
  T("portparts");
  for (const c of routes) drawCable(c);
  T("cables");

  // the painter's item of a cable chunk at arc length s along its route
  const chunkSpansOf = new Map();
  for (const [name, [a, b]] of Object.entries(stats.chunkSpans)) {
    const id = name.slice(0, name.lastIndexOf(":"));
    if (!chunkSpansOf.has(id)) chunkSpansOf.set(id, []);
    chunkSpansOf.get(id).push([a, b, name]);
  }
  const chunkAt = (id, s) => (chunkSpansOf.get(id) ?? []).find(([a, b]) => s >= a - 1e-6 && s <= b + 1e-6)?.[2] ?? null;

  /* ---- the gaps of parallel runs: masks on the farther cable ---- */
  // Each run whose farther cable shows there (farShown: not covered over the whole run by a solid or another cable) is
  // treated by what it is (treatOf):
  //   order     two cables side by side along a straight (a riser's leads, 12-95 mm apart in depth, the farther one a
  //             strip beside the nearer one): no cut. The nearer one is drawn after the farther one (meetPairs, and the
  //             measured pairs where their outlines overlap), so its own outline separates the two; a cut along the
  //             run would slice the farther one lengthwise and leave a strip thinner than its outline.
  //   cross     a crossing at a bend (one line turns where it crosses the other, and both end on one device): the
  //             farther one is cut across, the nearer one's centre line over the crossing and 2 px of screen on past
  //             each end, stroked as wide as the nearer tube plus 1 mm each side plus 1.2 screen px each side.
  //   corner    a data cable's bend that lands on a power lead from the same device (each A radio's SFP+ fibre turning
  //             from its drop onto the face, right on the DC lead's line: W1-W2, CORE-E1): the lead is cut round the
  //             fibre's whole corner (its bend arc) by the lead's width plus 2 screen px past the fibre's outline, so
  //             the corner sits in an obvious break of the lead and the drop does not read as joining it.
  //   together  a data cable and a power lead that run together from two ports of one device (each A radio's fibre in
  //             front of its DC lead along the face, 75 mm apart in depth, their routes projecting within 0.65 px:
  //             W1-CORE, E1-E2): the corner cut above where the lead passes the fibre's corner, and the lead's whole
  //             strip beside the fibre taken out along the run (the world part not capped), up to the lead's leg: the
  //             strip's cut ends on the leg's inner outline, so the leg comes down to the fibre's outline and goes
  //             behind it (no cut on the shelf lip's edge line, which the strip's edge would otherwise land on).
  // A cut is a mask on the farther cable's own chunks (black strokes in a luminance mask: it only takes pixels from that
  // cable, never a solid, a loom-mate or a third cable: audit_run.mjs gapProbe), and every cut edge is stroked as an
  // edge (the kit's rule: a clip cut is an edge): the same strokes, wider by two line widths, in the tube's edge tone,
  // clipped to the tube's body, inside the masked chunk, so the mask leaves a line along each cut. One set of strokes per
  // farther cable, shared by its chunks there, so a chunk joint does not show in the cut. Widths: a part in viewBox
  // units (scales with the zoom: the tubes) and a part in screen px (--pc-s: screen px per viewBox px, set by the page).
  farShown(meets, meetLines, R.items, P);
  const gapRuns = new Map(); // '<near>|<far>' -> [[s0, s1]] along the nearer route: the stretches its strokes cover
  const strokesOf = new Map(); // far id -> [{ near, d, w, px, cap }]
  const masked = new Map(); // far chunk name -> [near ids]
  const maskId = (id) => `pcg-${view.key ?? "v"}-${id.replace(/[^A-Za-z0-9_-]/g, "_")}`;
  const f2 = (v) => (Math.round(v * 100) / 100).toString();
  const routeOf = new Map(routes.map((x) => [x.c.id, x]));
  // two cables of two kinds (a data cable and a power lead) from two ports of one device, 50-150 mm apart in depth
  const fromOneDevice = (rc, far, m) => rc.c.kind !== far.c.kind && m.depth >= 50 && m.depth < 150 && (rc.ends ?? []).some((e) => e?.device && (far.ends ?? []).some((q) => q?.device === e.device));
  const treatOf = (m) => {
    const rc = routeOf.get(m.near);
    const far = routeOf.get(m.far);
    if (!rc || !far) return "order";
    const one = fromOneDevice(rc, far, m);
    if (m.kind === "parallel") {
      // (each one's run within 150 mm, along it, of its own end on that device)
      const nearEnd = (x, i, span) => (i === 0 ? span[0] : x.total - span[1]);
      const close = (rc.ends ?? []).some((e, i) => e?.device && nearEnd(rc, i, m.span[m.near]) < 150 && (far.ends ?? []).some((q, j) => q?.device === e.device && nearEnd(far, j, m.span[m.far]) < 150));
      return one && close ? "together" : "order";
    }
    if (one) return "corner";
    // a bend the two take side by side (a riser's leads turning together at its foot): their screen directions over
    // 8 px either side of the run within 25 degrees of each other. Ordered like a parallel run, not cut: a cut along
    // the nearer one's centre line there would slice the farther one lengthwise.
    const mid = (x, id) => (m.span[id][0] + m.span[id][1]) / 2;
    const dirOn = (x, s) => {
      const r = 8 / perAt(x, s);
      const q = G.cut(x.route, Math.max(0, s - r), Math.min(x.total, s + r)).map(at);
      const d = [q[q.length - 1][0] - q[0][0], q[q.length - 1][1] - q[0][1]];
      const L = Math.hypot(d[0], d[1]) || 1;
      return [d[0] / L, d[1] / L];
    };
    const a = dirOn(rc, mid(rc, m.near));
    const b = dirOn(far, mid(far, m.far));
    return Math.abs(a[0] * b[0] + a[1] * b[1]) > Math.cos((25 * Math.PI) / 180) ? "order" : "cross";
  };
  // the bend arc of a route nearest arc length s (its fillet's vertices, within 60 mm): [a, b], or a short stretch
  const bendAround = (route, s) => {
    const cum = [0];
    for (let i = 1; i < route.length; i++) cum.push(cum[i - 1] + len3(sub3(route[i], route[i - 1])));
    const turning = (i) => (i <= 0 || i >= route.length - 1 ? 0 : Math.acos(Math.max(-1, Math.min(1, dot3(unit3(sub3(route[i], route[i - 1])), unit3(sub3(route[i + 1], route[i])))))));
    const groups = [];
    for (let i = 1; i < route.length - 1; i++) {
      if (turning(i) < 0.004 || Math.abs(cum[i] - s) > 60) continue;
      const g = groups[groups.length - 1];
      if (g && g.last === i - 1) (g.last = i), (g.b = cum[i]);
      else groups.push({ first: i, last: i, a: cum[i], b: cum[i] });
    }
    if (!groups.length) return [s - 4, s + 4];
    const g = groups.reduce((x, y) => (Math.min(Math.abs(y.a - s), Math.abs(y.b - s)) < Math.min(Math.abs(x.a - s), Math.abs(x.b - s)) ? y : x));
    return [g.a, g.b];
  };
  // the screen polyline of a route between two arc lengths, as path data
  const dOf = (route, a, b) => "M" + G.cut(route, a, b).map(at).map(([x, y]) => `${f2(x)} ${f2(y)}`).join("L");
  // viewBox px per mm along a route at arc length s
  const perAt = (x, s) => {
    const a0 = Math.max(0, s - 2);
    const a1 = Math.min(x.total, s + 2);
    const seg = G.cut(x.route, a0, a1);
    const p = at(seg[0]);
    const q = at(seg[seg.length - 1]);
    return Math.max(0.05, Math.hypot(q[0] - p[0], q[1] - p[1]) / Math.max(1e-6, a1 - a0));
  };
  const addStroke = (m, stroke, cover) => {
    const list = strokesOf.get(m.far) ?? strokesOf.set(m.far, []).get(m.far);
    if (!list.some((x) => x.d === stroke.d && x.w >= stroke.w - 1e-3 && x.px >= stroke.px - 1e-3)) list.push({ near: m.near, ...stroke });
    const key = `${m.near}|${m.far}`;
    gapRuns.set(key, [...(gapRuns.get(key) ?? []), cover]);
  };
  for (const m of meets) {
    if (!(m.shown > 0)) continue;
    const rc = routeOf.get(m.near);
    const far = routeOf.get(m.far);
    if (!rc || !far) continue;
    const treat = treatOf(m);
    const [s0, s1] = m.span[m.near];
    const wN = rc.r * KS;
    const wF = far.r * KS;
    m.gap = { treat };
    if (treat === "order") continue;
    if (treat === "cross") {
      const ext = (s) => Math.min(40, 2 / perAt(rc, s));
      const a = Math.max(0, s0 - ext(s0));
      const b = Math.min(rc.total, s1 + ext(s1));
      addStroke(m, { d: dOf(rc.route, a, b), w: 2 * (rc.r + 1) * KS, px: 2.4, cap: "butt" }, [a, b]);
      m.gap.wide = 1;
    }
    let corner = null;
    if (treat === "corner" || treat === "together") {
      // the nearer one's bend at the run's end nearer its own end on the device (the fibre's corner below the optic)
      const tip = (rc.ends ?? []).findIndex((e) => e?.device && (far.ends ?? []).some((q) => q?.device === e.device));
      const sEnd = tip === 1 ? s1 : s0;
      const [ba, bb] = bendAround(rc.route, sEnd);
      const a = Math.max(0, Math.min(ba, treat === "corner" ? s0 : sEnd) - 0.5 / perAt(rc, ba));
      const b = Math.min(rc.total, Math.max(bb, treat === "corner" ? s1 : sEnd) + 0.5 / perAt(rc, bb));
      corner = { a, b, sEnd };
      // The lead is cut across (square to itself) over the stretch where any of its cross-section comes within the
      // fibre's corner footprint grown by the lead's width and CORNER_CLEAR (wN + 2 wF + CORNER_CLEAR from the fibre's
      // centre line over the bend arc): the corner sits in the middle of an obvious break, the cut ends stand clear
      // of the fibre by more than the lead's width (2-5 screen px more at 8-16x), and each is stroked as an edge.
      const arc = G.cut(rc.route, a, b).map(at);
      const distArc = (q) => {
        let best = Infinity;
        for (let i = 0; i + 1 < arc.length; i++) {
          const ex = arc[i + 1][0] - arc[i][0], ey = arc[i + 1][1] - arc[i][1];
          const L2 = ex * ex + ey * ey;
          const u = L2 > 1e-12 ? Math.max(0, Math.min(1, ((q[0] - arc[i][0]) * ex + (q[1] - arc[i][1]) * ey) / L2)) : 0;
          best = Math.min(best, Math.hypot(q[0] - arc[i][0] - ex * u, q[1] - arc[i][1] - ey * u));
        }
        return best;
      };
      const reach = wN + 2 * wF + CORNER_CLEAR;
      const [f0, f1_] = m.span[m.far];
      const fMid = (f0 + f1_) / 2;
      const inCut = (sf) => {
        const q = G.cut(far.route, Math.max(0, sf - 0.3), Math.min(far.total, sf + 0.3)).map(at);
        const c = at(G.pointAlong(far.route, sf));
        const d = [q[q.length - 1][0] - q[0][0], q[q.length - 1][1] - q[0][1]];
        const L = Math.hypot(...d) || 1;
        const n = [-d[1] / L, d[0] / L];
        return [-1, -0.5, 0, 0.5, 1].some((f) => distArc([c[0] + n[0] * f * wF, c[1] + n[1] * f * wF]) < reach);
      };
      // the stretch around the far cable's closest approach to the corner
      let sBest = fMid, dBest = Infinity;
      for (let sf = Math.max(0, fMid - 80); sf <= Math.min(far.total, fMid + 80); sf += 0.5) {
        const dd = distArc(at(G.pointAlong(far.route, sf)));
        if (dd < dBest) (dBest = dd), (sBest = sf);
      }
      let ca = sBest, cb = sBest;
      while (ca > 0 && inCut(ca - 0.25)) ca -= 0.25;
      while (cb < far.total && inCut(cb + 0.25)) cb += 0.25;
      if (cb - ca > 0.1) {
        const list = strokesOf.get(m.far) ?? strokesOf.set(m.far, []).get(m.far);
        list.push({ near: m.near, d: dOf(far.route, ca, cb), w: 2 * wF * 1.15, px: 2.4, cap: "butt", own: true });
      }
      gapRuns.set(`${m.near}|${m.far}`, [...(gapRuns.get(`${m.near}|${m.far}`) ?? []), [a, b]]);
      m.gap.corner = [f1(a), f1(b)];
      m.gap.lead_cut_mm = [f1(ca), f1(cb)];
    }
    if (treat === "together") {
      // the lead's strip beside the fibre along the run: as wide as the farthest strip, to where the lead's leg leaves
      const strips = m.pairs.map((q) => (q[2] + wF - wN) / KS);
      const wide = Math.max(0, Math.max(...strips) + 0.3);
      // the leg: the far route's first straight beyond the run's other end, at an angle to the run (over 45 degrees)
      const legEnd = corner.sEnd === s0 ? s1 : s0;
      const [f0, f1_] = m.span[m.far];
      // the far cable's arc length at the run's leg end (the sample nearest that end), and which way its leg lies
      const fEnd = m.pairs.reduce((x, q) => (Math.abs(q[0] - legEnd) < Math.abs(x[0] - legEnd) ? q : x))[1];
      const dirAt = (x, s) => { const q = G.cut(x.route, Math.max(0, s - 1), Math.min(x.total, s + 1)).map(at); const d = [q[q.length - 1][0] - q[0][0], q[q.length - 1][1] - q[0][1]]; const L = Math.hypot(...d) || 1; return [d[0] / L, d[1] / L]; };
      const runDir = dirAt(rc, (s0 + s1) / 2);
      const step = fEnd >= (f0 + f1_) / 2 ? 1 : -1; // (away from the run)
      let legS = null;
      for (let t = 0; t < 120; t += 0.5) {
        const s = fEnd + step * t;
        if (s < 0 || s > far.total) break;
        const d = dirAt(far, s);
        if (Math.abs(d[0] * runDir[0] + d[1] * runDir[1]) < Math.cos(Math.PI / 4)) { legS = s; break; }
      }
      let sLeg = legEnd;
      if (legS !== null) {
        // where the leg's inner outline (its centre line offset toward the run by the lead's radius) meets the fibre's
        // centre line: the leg's straight extended back across the fibre
        const P0 = at(G.pointAlong(far.route, legS));
        const ld = dirAt(far, legS + step * 2);
        const sin = Math.abs(ld[0] * runDir[1] - ld[1] * runDir[0]) || 1;
        // the side of the leg the run lies on (toward the corner)
        const toward = corner.sEnd === s0 ? -1 : 1;
        let best = null;
        const pts = G.cut(rc.route, Math.min(s0, s1) - 5, Math.max(s0, s1) + 40);
        let acc = Math.max(0, Math.min(s0, s1) - 5);
        for (let i = 0; i + 1 < pts.length; i++) {
          const A_ = at(pts[i]), B_ = at(pts[i + 1]);
          const L3 = len3(sub3(pts[i + 1], pts[i]));
          // intersect segment A_B_ with the line through P0 along ld
          const ex = B_[0] - A_[0], ey = B_[1] - A_[1];
          const den = ex * ld[1] - ey * ld[0];
          if (Math.abs(den) > 1e-9) {
            const u = ((P0[0] - A_[0]) * ld[1] - (P0[1] - A_[1]) * ld[0]) / den;
            if (u >= 0 && u <= 1 && !best) best = acc + u * L3;
          }
          acc += L3;
        }
        if (best !== null) sLeg = best + (toward * wF) / sin / perAt(rc, best);
      }
      const [a, b] = corner.sEnd === s0 ? [s0, sLeg] : [sLeg, s1];
      addStroke(m, { d: dOf(rc.route, a, b), w: 2 * (rc.r + wide) * KS, px: 2.4, cap: "butt" }, [Math.min(a, b), Math.max(a, b)]);
      m.gap.wide = Math.round(wide * 100) / 100;
      m.gap.strip = [f1(Math.min(a, b)), f1(Math.max(a, b))];
    }
  }
  // the farther cable's chunks the strokes reach (their screen boxes meet a stroke's box, grown by its width)
  const boxOfD = (d, grow) => {
    const nums = d.slice(1).split("L").map((q) => q.split(" ").map(Number));
    return [Math.min(...nums.map((q) => q[0])) - grow, Math.min(...nums.map((q) => q[1])) - grow, Math.max(...nums.map((q) => q[0])) + grow, Math.max(...nums.map((q) => q[1])) + grow];
  };
  const chunkBox = (it) => {
    const tube = it.shapes?.[0];
    const q = (tube?.points ?? []).map(at);
    if (!q.length) return null;
    const rr = Math.max(...(tube.radii ?? [0])) * KS + 3;
    return [Math.min(...q.map((v) => v[0])) - rr, Math.min(...q.map((v) => v[1])) - rr, Math.max(...q.map((v) => v[0])) + rr, Math.max(...q.map((v) => v[1])) + rr].map((v) => Math.round(v * 10) / 10);
  };
  const meetBox = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
  const itemByName = new Map(R.items.map((it) => [it.name, it]));
  for (const [farId, list] of strokesOf) {
    for (const [, , name] of chunkSpansOf.get(farId) ?? []) {
      const it = itemByName.get(name);
      const cb = it && chunkBox(it);
      if (!cb) continue;
      for (const x of list) {
        if (!meetBox(cb, boxOfD(x.d, x.w / 2 + 3))) continue;
        const nears = masked.get(name) ?? masked.set(name, []).get(name);
        if (!nears.includes(x.near)) nears.push(x.near);
      }
    }
  }
  // One mask per masked chunk, its region the chunk's own screen box (padded by 3 viewBox px, more than its outline
  // stroke at 1x): a mask region as large as the view makes the browser composite a view-sized layer per masked
  // chunk (Fig 2 at 4x: 0.2-0.5 s a frame). Every chunk of one cable gets the same strokes, so a chunk joint does not
  // show in the cut. The cut edges: the same strokes in the chunk, wider by two line widths, in the tube's edge tone,
  // clipped to its body (a clip path of its own body path), so the mask leaves one line along each cut.
  const maskDefs = [];
  const maskOf = new Map(); // chunk name -> mask id
  const widthOf = (x, extra = "") => `calc(${x.w.toFixed(3)}px + (${x.px}px${extra}) / var(--pc-s,.7))`;
  for (const it of R.items) {
    if (!masked.has(it.name)) continue;
    const box = chunkBox(it);
    if (!box) continue;
    const list = (strokesOf.get(it.route) ?? []).filter((x) => masked.get(it.name).includes(x.near) && meetBox(box, boxOfD(x.d, x.w / 2 + 3)));
    if (!list.length) continue;
    // the stroke in viewBox units; vector-effect none, as a mask's content is drawn in the masked element's space
    const paths = list.map((x) => `<path d="${x.d}" style="fill:none;stroke:#000;stroke-width:${widthOf(x)};stroke-linecap:${x.cap};stroke-linejoin:round;vector-effect:none"/>`).join("");
    const id = maskId(it.name);
    const [x0, y0, x1, y1] = box;
    const wh = `x="${x0}" y="${y0}" width="${f2(x1 - x0)}" height="${f2(y1 - y0)}"`;
    maskDefs.push(`<mask id="${id}" maskUnits="userSpaceOnUse" ${wh}><rect ${wh} style="fill:#fff;stroke:none"/>${paths}</mask>`);
    maskOf.set(it.name, id);
    it.attrs += ` mask="url(#${id})"`;
    // the cut edges
    const bodyId = `${id}-b`;
    if (/<path class="tb-body"/.test(it.svg)) {
      it.svg = it.svg.replace(/<path class="tb-body"/, `<path id="${bodyId}" class="tb-body"`);
      // along a cut's sides (a stroke along the nearer cable, across the farther one): the stroke, wider by two line
      // widths; across a butt end (a cut square across the farther cable, or a stroke's end on it): a line on the end,
      // two line widths wide (the mask takes the inner one), long enough to span the tube (the clip trims it)
      const ends = (x) => {
        if (x.cap !== "butt") return "";
        const q = x.d.slice(1).split("L").map((t) => t.split(" ").map(Number));
        if (q.length < 2) return "";
        const L = x.w + 3;
        return [[q[0], q[1]], [q[q.length - 1], q[q.length - 2]]].map(([p0, p1]) => {
          const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
          const l = Math.hypot(dx, dy) || 1;
          const n = [-dy / l, dx / l];
          return `<path class="pc-cut" d="M${f2(p0[0] - (n[0] * L) / 2)} ${f2(p0[1] - (n[1] * L) / 2)}L${f2(p0[0] + (n[0] * L) / 2)} ${f2(p0[1] + (n[1] * L) / 2)}" style="stroke-width:calc(2 * var(--anatomy-weight));stroke-linecap:butt;vector-effect:non-scaling-stroke"/>`;
        }).join("");
      };
      const edges = list.map((x) => (x.own ? "" : `<path class="pc-cut" d="${x.d}" style="stroke-width:${widthOf(x, " + 2 * var(--anatomy-weight)")};stroke-linecap:${x.cap};vector-effect:none"/>`) + ends(x)).join("");
      it.svg += `<clipPath id="${id}-c"><use href="#${bodyId}"/></clipPath><g class="pc-cuts" clip-path="url(#${id}-c)">${edges}</g>`;
    }
  }
  stats.gapRuns = gapRuns;
  stats.gapMasks = { cables: strokesOf.size, chunks: masked.size, strokes: [...strokesOf.values()].reduce((acc, l) => acc + l.length, 0) };

  /* ---- the order: measured, then the page markup ---- */
  const skip = (a, b) => A.sameRun(a, b) || (a.loom && a.loom === b.loom);
  const tSettle = Date.now();
  // --fast: a coarse order (the overlaps measured on a 2 px raster instead of 0.25 px), so what stands on the table top
  // or a shelf is still drawn after it; items that only touch may come out in the wrong order
  // The kit's settle (A.settle: overlapsOf, then orderKeys), with one addition: the cable chunk / solid pairs whose
  // overlap is too thin for the kit's raster (under about 0.75 px: a cable along a panel's top edge or a shelf lip, in
  // front of it), sampled by thinOverlaps (audit_run.mjs), join the measured pairs before the solve, so they get their
  // order rule like any other pair (and the audit's depth check covers them); audit_run's thinOrder probe checks the
  // result
  const settled = (() => {
    const list = R.items.slice();
    const overlaps = A.overlapsOf(list, P, { states: [0], skip, step: view.fast ? 2 : view.step ?? 0.25 });
    const known = new Set(overlaps.pairs.map((p) => `${p.a}|${p.b}`));
    const thin = thinOverlaps(list, P, { skip }).filter((p) => !known.has(`${p.a}|${p.b}`) && Math.max(p.front[0].area, p.front[1].area) >= overlaps.least);
    overlaps.pairs.push(...thin);
    stats.thinPairs = thin.length;
    // the same for two chunks of different cables (not loom-mates, not neighbours on one run) whose outlines overlap by
    // less than the raster sees (tubeOverlaps: both tubes ray-cast exactly where both silhouettes cover a point): without
    // a rule of their own, two chunks pushed in front of one solid tie and are drawn in item order, the farther one over
    // the nearer one where they cross
    // A pair that is one-sided (one chunk in front wherever they overlap) gets its rule however thin the overlap: at
    // 16x a 0.05 px² sliver is 13 px² of one cable drawn over the other. (A pair in front on both sides by less than the
    // least region each is left to the starting keys; the page probe looks at what shows.)
    const tubes = tubeOverlaps(list, P, { skip })
      .filter((p) => !known.has(`${p.a}|${p.b}`))
      .map((p) => {
        const [f0, f1] = p.front;
        if (f0.area > 0 && !(f1.area > 0)) f0.area = Math.max(f0.area, overlaps.least);
        else if (f1.area > 0 && !(f0.area > 0)) f1.area = Math.max(f1.area, overlaps.least);
        return p;
      })
      .filter((p) => Math.max(p.front[0].area, p.front[1].area) >= overlaps.least);
    overlaps.pairs.push(...tubes);
    for (const p of tubes) known.add(`${p.a}|${p.b}`);
    stats.tubePairs = tubes.length;
    // a parallel run's nearer chunks in front of the farther ones where they meet (their outlines overlap by less than
    // the raster sees, and the nearer one must be drawn over the gap cut out of the farther one): one pair per chunk
    // pair met, its area the overlap of the two outlines plus the gap's reach (1 px), 0.5 px of run per sample
    const index = new Map(list.map((item, i) => [item.name, i]));
    const meetPairs = new Map();
    for (const m of meets) {
      const wN = (routes.find((x) => x.c.id === m.near)?.r ?? 0) * KS;
      const wF = (routes.find((x) => x.c.id === m.far)?.r ?? 0) * KS;
      for (const [sn, sf, dist] of m.pairs) {
        const a = index.get(chunkAt(m.near, sn));
        const b = index.get(chunkAt(m.far, sf));
        if (a === undefined || b === undefined || skip(list[a], list[b])) continue;
        const id = a < b ? `${a}|${b}` : `${b}|${a}`;
        if (known.has(id)) continue;
        const e = meetPairs.get(id) ?? { state: 0, a: Math.min(a, b), b: Math.max(a, b), meet: true, front: [{ all: 0, inner: 0, area: 0, depth: m.depth, at: m.at }, { all: 0, inner: 0, area: 0, depth: m.depth, at: m.at }] };
        const side = e.a === a ? 0 : 1;
        e.front[side].all++;
        e.front[side].area += 0.5 * Math.max(0, wN + wF + 1 - dist);
        meetPairs.set(id, e);
      }
    }
    const meetList = [...meetPairs.values()].filter((p) => p.front[0].area + p.front[1].area >= overlaps.least);
    overlaps.pairs.push(...meetList);
    stats.meetPairs = meetList.length;
    // Ties. The solve puts an item in front of the one it must cover by setting its key to that one's key plus a step,
    // so every item pushed in front of one solid gets one key (two cables lying in front of a server body, two DC leads
    // in front of a rack post), and the page drew equal keys in item order: where two such chunks cross with no rule of
    // their own, the one later in the list was drawn on top, nearer or not (F006 over F001 by 32 mm at the W1-CORE
    // optic; D016 over D012 at the left riser's foot). Equal keys are now ordered by the items' own depth (the solve's
    // starting key: the depth of a chunk's middle), nearer after farther: a nudge far below the solve's step (0.02), so
    // no rule's order changes.
    const start = list.map((item) => item.key);
    const solved = A.orderKeys(list, overlaps);
    const lo = Math.min(...start), span = Math.max(1e-9, Math.max(...start) - lo);
    list.forEach((item, index) => (item.key = solved.keys[index] + 1e-6 * ((start[index] - lo) / span)));
    R.settled = { items: list, overlaps, solved, states: [0], start };
    return R.settled;
  })();
  stats.settleSeconds = (Date.now() - tSettle) / 1000;
  R.items.sort((a, b) => a.key - b.key);
  // a missing item smaller on screen as a whole than two periods of the red hatch (8 viewBox px: the pads, the flange
  // joints, small port parts) gets the dashed outline on all its painter's items, so its second cue does not depend on
  // its face area
  const tinyIds = new Set([...onScreen].filter(([, b]) => Math.max(b[2] - b[0], b[3] - b[1]) < 8).map(([id]) => id));
  for (const it of R.items) if (tinyIds.has(it.modelId) && !/ data-tiny\b/.test(it.attrs)) it.attrs += " data-tiny";
  stats.tiny = tinyIds.size;
  const body = (maskDefs.length ? `<defs class="pc-gaps">${maskDefs.join("")}</defs>` : "") + `<g class="pc-back">${back.join("")}</g>` + R.items.map((it) => `<g class="${it.cls}" data-n="${esc(it.name)}"${it.attrs}>${it.svg}</g>`).join("");

  stats.cables = routes.length;
  stats.looms = looms.list.map((L) => ({ id: L.id, cables: [...L.cables].sort(), stretches: L.spans.length, metres: f1(L.length / 1000) }));
  stats.harnesses = looms.harnesses;
  stats.crowdAllow = looms.pairs;
  // precision: each device's drawn body against its twin box; a shelf against the platform part of its twin slot (the
  // rest of the slot is the clear space above it for what stands on it: platformOf)
  stats.precision = [];
  for (const d of devices) {
    const got = drawn.get(d.id)?.body;
    if (!got || !d.geom?.min) continue;
    const pf = platformOf(d);
    const box = pf.clear > 0 ? { min: d.geom.min, max: [d.geom.max[0], d.geom.max[1], d.geom.min[2] + pf.h] } : d.geom;
    const dev = Math.max(...[0, 1, 2].flatMap((i) => [Math.abs(got.min[i] - box.min[i]), Math.abs(got.max[i] - box.max[i])]));
    stats.precision.push({ id: d.id, kind: d.kind, mm: Math.round(dev * 100) / 100, ...(pf.clear > 0 ? { platform_mm: f1(pf.h), clear_above_mm: f1(pf.clear) } : {}) });
  }
  // lines that really meet, for the crowding check: a cable and the surface it rests on; a cable and its harness
  // (whose pad stacks it ends on)
  const links = [];
  for (const rc of routes) {
    if (rc.joint) continue;
    for (const name of rc.restOn) links.push([rc.c.id, name]);
    if (wallTouch.has(rc.c.id)) for (const sh of R.solids) if ((sh.name ?? "").startsWith("stand.wall.")) links.push([rc.c.id, sh.name]);
    if (rc.harness) links.push([rc.c.id, rc.harness]);
    // a cable and the looms it runs in (their plugs and elbows are owned by the loom)
    for (const sp of rc.spans ?? []) links.push([rc.c.id, sp[2]]);
    // a cable meets the devices it plugs into (also where its end stretch is owned by a loom)
    for (const e of rc.ends ?? []) if (e?.device && !cutThings.has(e.device)) links.push([rc.c.id, e.device]);
    // a cable dressed through a cable manager (it passes within its box, 40 mm out in front) meets it
    for (const cm of devices.filter((d) => d.kind === "cm" && d.geom?.min)) {
      const b = cm.geom;
      const lo = [b.min[0] - 40, b.min[1] - 10, b.min[2] - 10];
      const hi = [b.max[0] + 40, b.max[1] + 120, b.max[2] + 10];
      if (rc.route.some((q) => [0, 1, 2].every((kk) => q[kk] >= lo[kk] && q[kk] <= hi[kk]))) links.push([rc.c.id, cm.id]);
    }
  }
  return { P, R, width, height, body, stats, drawn, settled, routes, looms, links, crowd: looms.pairs.map(([a, b]) => [a, b]), parallel: { lines: meetLines, gaps: gapRuns, masked, chunkAt, treatOf } };

}

const endOwner = new Map();
const HARNESS_MM = 20; // cables whose parallel legs run within 20 mm of each other over 20 mm are dressed as one harness (a lane system)
const UNIT_MM = 4; // the audit's unit (audit_run.mjs UNIT): its clearance floor of 0.2 units is 0.8 mm

function segNear(p, a, b) {
  const ab = sub3(b, a);
  const L2 = dot3(ab, ab);
  const t = L2 > 1e-12 ? Math.max(0, Math.min(1, dot3(sub3(p, a), ab) / L2)) : 0;
  return { d: len3(sub3(p, add3(a, mul3(ab, t)))), t };
}
const segDist = (p, a, b) => segNear(p, a, b).d;

// mounted from the rear: on the rear posts only ("front and rear posts" is a 4-post shelf hung on its front ears)
function rearMounted(d) {
  const m = d.extra?.mount ?? "";
  return /rear posts/i.test(m) && !/front/i.test(m);
}

function hexagon(r) {
  return Array.from({ length: 6 }, (_, i) => [r * Math.cos((i * Math.PI) / 3 + Math.PI / 6), r * Math.sin((i * Math.PI) / 3 + Math.PI / 6)]);
}

/* ------------------------------------------------------------------ the floor and the rack frame */

// the raised floor under everything that stands on the floor: 600 mm tiles, 40 mm thick, from the twin's floor (z = 0) down
function floorOf(items) {
  // two regions: the rack with what is around it (the room's wall things), and the table; their union is an L
  const boxOf = (list) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const it of list) {
      const g = it.geom;
      if (!g) continue;
      const pts = g.min ? [g.min, g.max] : g.route ? g.route : g.from ? [g.from, g.to] : [];
      for (const p of pts) {
        x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
      }
    }
    return [x0, y0, x1, y1];
  };
  const m = 160;
  const tableItems = items.filter((i) => i.type === "structure" && i.kind === "table");
  const rest = items.filter((i) => !(i.type === "structure" && i.kind === "table") && i.hints?.group !== "table" && !(i.type === "cable"));
  const a = boxOf(rest);
  const b = tableItems.length ? boxOf(tableItems) : null;
  const front = Math.max(a[3], b ? b[3] : -Infinity) + m;
  const A0 = [a[0] - m, a[1] - m, a[2] + m, front];
  let ring;
  let rects;
  if (b) {
    const B0 = [Math.min(b[0] - m, A0[2]), b[1] - m, b[2] + m, front];
    if (B0[1] <= A0[1]) B0[1] = A0[1];
    if (B0[0] <= A0[2] && B0[2] > A0[2]) {
      ring = [[A0[0], A0[1]], [A0[2], A0[1]], [A0[2], B0[1]], [B0[2], B0[1]], [B0[2], front], [A0[0], front]];
      rects = [A0, [A0[2], B0[1], B0[2], front]];
    } else {
      const u = [Math.min(A0[0], B0[0]), Math.min(A0[1], B0[1]), Math.max(A0[2], B0[2]), front];
      ring = [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]];
      rects = [u];
    }
  } else {
    ring = [[A0[0], A0[1]], [A0[2], A0[1]], [A0[2], A0[3]], [A0[0], A0[3]]];
    rects = [A0];
  }
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  return { ring, rects, min: [Math.min(...xs), Math.min(...ys), -40], max: [Math.max(...xs), Math.max(...ys), 0], tile: 600 };
}

// the lab wall's plane: the back face of the wall socket box (the twin's room things hang on it)
function wallPlaneOf(items) {
  const w = items.filter((i) => i.type === "device" && i.kind === "wall" && i.geom?.min);
  return w.length ? Math.min(...w.map((i) => i.geom.min[1])) : null;
}

// The rack's members from scene.rack (via the model): the twin gives the rail depth, the panel width, the frame width and
// U1; the post and frame cross-sections are the twin viewer's drawing constants (model: members). The posts are drawn
// between the frames (the viewer runs them through the bottom frame), and each post's mounting flange is 3 mm behind
// its panel plane (front) or in front of it (rear), so front panels and rear-mounted panels both bear on a post.
function rackOf(rack) {
  if (!rack) return null;
  const m = rack.geom.members;
  const RKd = rack.rack;
  const pitch = RKd.u_pitch ?? 44.45;
  const bottom = Math.max(...m.frames.filter((f) => f.center[2] < 500).map((f) => f.max[2]));
  const topZ = Math.min(...m.frames.filter((f) => f.center[2] > 500).map((f) => f.min[2]));
  const railFront = 0;
  const railRear = -RKd.rail_depth;
  const posts = m.posts.map((p) => {
    const front = p.center[1] > railRear / 2;
    // 34 mm deep (the viewer draws 37): its flange 3 mm behind the front panel plane or in front of the rear one
    const depth = Math.min(p.max[1] - p.min[1], 34);
    const y0 = front ? railFront - 3 - depth : railRear + 3;
    const left = p.center[0] < RKd.panel_w / 2;
    return {
      front,
      left,
      box: { min: [p.min[0], y0, bottom], max: [p.max[0], y0 + depth, topZ] },
      // EIA-310 hole line: 465.1 mm between the hole centres of a 482.6 mm panel
      holeX: left ? (RKd.panel_w - 465.1) / 2 : RKd.panel_w - (RKd.panel_w - 465.1) / 2,
      // the U numbers: on the front-left flange only (the drawing's one engraved label), every 5 U
      numbers: left && front ? { normal: [0, 1, 0], u: (p.min[0] + 0) / 2, dir: 1, every: 5 } : null,
    };
  });
  const inner = Math.max(...posts.filter((p) => p.left).map((p) => p.box.max[0]));
  return {
    units: RKd.units,
    pitch,
    u1: RKd.u1_y,
    feet: m.feet.map((f) => ({ c: f.center, rt: f.r_top, rb: f.r_bottom, h: f.h })),
    frames: m.frames,
    posts,
    ear: 15.9,
    holeFromEdge: (RKd.panel_w - 465.1) / 2,
    bodyInset: inner + 1.5,
  };
}

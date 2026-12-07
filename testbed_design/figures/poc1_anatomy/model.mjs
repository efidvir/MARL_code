// PoC 1 bench (UNITY-6G) data model for the Anatomy figure. No drawing here.
//
//   load(scenePath, partsPath, stockPath) -> { items, parts, summary, axes, rack, table, sheet }
//
// Sources (all read, never written):
//   scene  out/twin/poc1_scene.json           the digital twin: the precision authority for every position and size
//   parts  out/poc1_parts_list.csv             line, group, team list item, item, part number, manufacturer, qty, use, status
//   stock  out/email/poc1_procurement_sheet.csv  title row, then the column names; 'In-stock' is filled in by the user
//
// Everything is derived from those files: no position, count or scene id is written in this module. The tables
// below map scene things (by kind, sub text, cable part text) to parts-list part numbers; each rule has a comment.
//
// items   one entry per drawable thing: every scene device (children too), every pad of every pad stack, every part
//         that sits in a port (SFP modules, GMT fuses, DC plugs and adaptors, the 50-ohm load), every scene cable,
//         and the rack and table structures. World geometry is in the Anatomy kit's z-up world, in mm (see AXES).
// parts   one entry per parts-list part number (lines merged by part number; compound lines split first), with what
//         is needed, what is in stock, how many are drawn and how many of those are missing (drawn red).
//
// ITEM fields
//   id        twin id (device, cable); '<stack>#<n>' for the n-th pad of a pad stack (n = 1 on the host port);
//             '<port id>:<tag>' for a part in a port (sfp, fuse, plug, conn, adaptor, load); 'RACK', 'TABLE'
//   type      device | pad | portpart | cable | structure;  kind: the twin kind / 'pad' / sfp gmt dcplug dcconn
//             dcadaptor load / the cable class (AC DC POE FIB ETH RF GNSS WG AUX PE) / rack table
//   pn        the part key it counts toward (null when it counts toward none); counts [{ pn, n, m?, rank }]: every
//             part it counts toward (SPECAN counts FPL1026 and NRP18S), m = cut metres for bulk cable, rank = its
//             place among that part's drawn instances
//   role      part (counted) | assembly (a pad stack: drawn as its members) | included (part of `follows`: PDU cords,
//             waveguide flange joints, the keyboard's cable) | lab (wall sockets, lab earth bar, table)
//   select    the part keys under which it lights up when a part number is picked
//   missing   red or not (see MISSING RULE); assemblies are red when a member is, included things with their host
//   rule, reason, fallback   which mapping rule matched / why there is no part / a fallback match to review
//   hints     group (rack/table/room, 'rack+table' for a cable), parent, u, faces (sides with outward ports, in rack
//             words: front = twin -z), views (front and/or rear: which of the two views shows it best; a hint only),
//             spare, and per type: pad host/chain/link/tile/side/index; cable bundle/lane_side/pad_ends/joint
//   geom      kit coordinates (mm): box {min,max,size,center}; pad cylinder {from,to,axis,r,length};
//             port part {at,normal,nominal}; cable tube {route (consecutive duplicate points dropped), r, dia,
//             length, route_mm}; rack frame / table with `members` (posts, frames, feet / top, legs, stretcher)
//   ports     (devices) [{id,name,at,normal,type,label,cable,mate,twin}];  ends (cables) [{end,port,device,at,...}]
//   twin      the twin's own values (pos/size, route, pad from/to) for audits
// PART fields: key, pn, item, group, maker, lines, line_items, unit (pcs | m | pair | ...), per (units per purchase
//   unit), needed, spares, needed_how, status, ceragon_pn, sheet (matched rows), in_stock, in_stock_source
//   (sheet | status 'on hand' | contained | none), in_stock_how, drawn (+ drawn_m), spares_drawn, missing (red),
//   normal, short (needed - in_stock), not_drawn, not_drawn_why, expect (what the figure should show: lines, excluded
//   lines, n, spares, pack {per, left, fitted} = the rest of a pack, bulk {bought, runs, cut, left} = metres not cut),
//   instances. ITEM red_for: the part keys under which the instance is beyond the stock.
// SHEET_ONLY (sheet_only): procurement-sheet rows that no parts-list line matches, with what the sheet says and how the
//   figure shows them (a flange gasket in the flange joints, or not drawn).
//
// MISSING RULE: in_stock = the procurement sheet's 'In-stock' value for the part when filled, otherwise needed when the
// parts-list status contains 'on hand', otherwise 0. The drawn instances of a part are ordered by item id (natural
// order); the first ones that the stock covers are normal and every later one is missing (red). Bulk parts sold by
// length (DC cable, earth cable) are covered run by run in metres: a run is normal while the cut lengths so far fit
// in the stock's metres.

import { readFileSync } from "node:fs";

/* ------------------------------------------------------------------ axes */

// The twin: x across the rack front (left to right seen from the front), y up (the floor is y = 0), z depth (z = 0 is
// the front face of the front-rail panels, +z toward the rack rear and the lab wall). Device 'pos' is the box's
// minimum corner and 'size' its extent along x, y, z. That frame is left-handed as drawn (x right, y up, z away from
// a viewer at the rack front): the twin's own three.js viewer flips z (position.set(x, y, -z)) for a right-handed scene.
// The Anatomy kit (kit/iso-kit.mjs iso()): x and y on the floor, z up; +x goes to the lower right, +y to the lower left,
// and the camera looks from +x+y; that frame is left-handed as drawn too. So a proper rotation (+90 deg about x,
// det +1) carries one onto the other with no mirror image:
//     kit [x, y, z] = twin [x, -z, y]
// The rack front (twin -z) then faces +y, which a camera at azimuth 0-90 sees (Fig 1 uses 62) and the rear -y, seen
// from azimuth 180-270 (Fig 2 uses 232); build.mjs VIEWS sets both and the manifest's axes.views says them.
// The table (twin +x) runs off to the right of the rack in both. Units stay mm (1 kit unit = 1 mm). No value is
// rounded here: the twin's own 0.1 mm values pass through exactly.
export const AXES = {
  units: "mm (1 kit world unit = 1 mm)",
  twin: "x across the rack front (left to right seen from the front), y up (floor y = 0), z depth (0 = front face of the front-rail panels, +z toward the rack rear and the wall); device pos = minimum corner, size = extent; left-handed as drawn",
  kit: "Anatomy kit world: x and y on the floor, z up (iso(): +x lower right, +y lower left, camera from +x+y); left-handed as drawn",
  map: "kit [x, y, z] = twin [x, -z, y]",
  matrix: [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
  det: 1,
  box: "twin pos [x0, y0, z0], size [w, h, d] -> kit min [x0, -(z0 + d), y0], max [x0 + w, -z0, y0 + h], size [w, d, h]",
  normal: "twin normal [nx, ny, nz] -> kit [nx, -nz, ny]",
  views: "the rack front faces +y and its rear -y; the views' azimuths and elevations are set by build.mjs (VIEWS), which writes them here in the manifest",
  rounding: "none (the twin's 0.1 mm values pass through unchanged)",
};

// derived values (sums, halves) lose float noise below 1e-6 mm; the twin's own values are unchanged by it
const z0 = (v) => { const r = Math.round(v * 1e6) / 1e6; return Object.is(r, -0) ? 0 : r; };
export const toKit = ([x, y, z]) => [z0(x), z0(-z), z0(y)];
export const dirToKit = ([x, y, z]) => [z0(x), z0(-z), z0(y)];
export function boxToKit(pos, size) {
  const [x, y, z] = pos;
  const [w, h, d] = size;
  const min = [z0(x), z0(-(z + d)), z0(y)];
  const max = [z0(x + w), z0(-z), z0(y + h)];
  return { min, max, size: [z0(w), z0(d), z0(h)], center: min.map((v, k) => z0((v + max[k]) / 2)) };
}

/* ----------------------------------------------------------- small tools */

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export const naturalCompare = (a, b) => String(a).localeCompare(String(b), "en", { numeric: true, sensitivity: "variant" });

const lc = (s) => String(s ?? "").toLowerCase();
// text for matching: lower case, punctuation that separates words (comma, semicolon) to spaces, spaces collapsed
const flat = (s) => lc(s).replace(/[,;]/g, " ").replace(/\s+/g, " ").trim();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const noParens = (s) => String(s ?? "").replace(/\([^()]*\)/g, " ").replace(/\s+/g, " ").trim();
// a whole-token occurrence of `needle` in `hay` (both flattened)
function hasToken(hay, needle) {
  if (!needle) return false;
  return new RegExp(`(?<![a-z0-9])${escapeRe(flat(needle))}(?![a-z0-9])`).test(flat(hay));
}
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm3 = (v) => { const l = Math.hypot(...v); return l > 1e-12 ? v.map((c) => c / l) : [0, 0, 0]; };
const routeLength = (pts) => pts.reduce((s, p, i) => (i ? s + dist3(p, pts[i - 1]) : 0), 0);

/* ----------------------------------------------------- quantity parsing */

// Parses one parts-list qty cell (one component of a line) into a count in the unit the figure draws:
// pieces, or metres for bulk cable. Returns { n, spares, unit, per, purchase, how } where `per` is how many of those
// units one purchase unit holds (a bag of 10 adaptors: 10; a 100 ft spool: 30.48 m), so an 'In-stock' value given in
// purchase units converts the same way.
//   '2'                         2 pieces
//   '8 + 1 spare'               9 pieces, 1 of them spare
//   '1 bag (6 wired, 4 spare unwired)'  one bag of N (N from 'bag of N' in the item) = N pieces, 4 spare
//   '2' with 'pack of 10' in the item   2 packs = 20 pieces
//   '2 packs' with 'pack of 50'         100 pieces
//   '13 m'                      13 metres
//   '2 x 100 ft spool'          2 spools = 60.96 m
//   '1 + 1 + 1'                 3 (one part number for three things, summed)
//   '368 labels / 2 cartridges' (a '/' the part number does not share) the last term, the purchase unit: 2
//   '7 pairs', '52 pieces', '1 roll'   the leading number, with its unit word
//   '?'                         0, flagged unknown
//   'replaces the set'          0, an alternative
export function parseQty(raw, item = "", status = "") {
  const t = String(raw ?? "").trim();
  const packM = String(item).match(/\b(?:pack|bag) of (\d+)\b/i);
  const pack = packM ? +packM[1] : 0;
  const out = (o) => ({ n: 0, spares: 0, unit: "pcs", per: 1, purchase: t, ...o });
  let m;
  if (!t || t === "?") return out({ unknown: true, how: `'${t || "(empty)"}': not identified, counted 0` });
  if (/replaces/i.test(t) || /\balternative\b/i.test(status)) return out({ alt: true, how: `'${t}': alternative set, counted 0` });
  if ((m = t.match(/^(\d+(?:\.\d+)?)\s*m$/i))) return out({ n: +m[1], unit: "m", how: `'${t}': ${+m[1]} m of bulk` });
  if ((m = t.match(/^(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*ft\s*spools?$/i))) {
    const per = +m[2] * 0.3048;
    return out({ n: +m[1] * per, unit: "m", per, how: `'${t}': ${m[1]} spool${+m[1] === 1 ? "" : "s"} of ${m[2]} ft (${per.toFixed(2)} m each) = ${(+m[1] * per).toFixed(2)} m` });
  }
  if ((m = t.match(/^(\d+)\s*\+\s*(\d+)\s*spares?$/i)))
    return out({ n: +m[1] + +m[2], spares: +m[2], how: `'${t}': ${m[1]} in use + ${m[2]} spare = ${+m[1] + +m[2]}` });
  if ((m = t.match(/^(\d+)\s*(bags?|packs?)\b\s*(.*)$/i))) {
    const per = pack || 1;
    const sp = (m[3].match(/(\d+)\s*spare/i) || [])[1];
    const n = +m[1] * per;
    return out({ n, spares: sp ? +sp : 0, per, how: `'${t}': ${m[1]} ${m[2].replace(/s$/, "")}${+m[1] > 1 ? "s" : ""} of ${per} = ${n}${sp ? `, ${sp} of them spare` : ""}${pack ? "" : " (pack size not given: 1 assumed)"}` });
  }
  if ((m = t.match(/^(\d+)\s*(pairs?)$/i))) return out({ n: +m[1], unit: "pair", how: `'${t}': ${m[1]} pairs` });
  if (/^\d+(?:\s*\+\s*\d+)+$/.test(t)) {
    const n = t.split("+").reduce((s, v) => s + +v, 0);
    return out({ n, how: `'${t}': summed = ${n}` });
  }
  if ((m = t.match(/^(\d+)$/))) {
    const per = pack || 1;
    return out({ n: +m[1] * per, per, how: pack ? `'${t}': ${m[1]} pack${+m[1] > 1 ? "s" : ""} of ${pack} = ${+m[1] * pack}` : `'${t}'` });
  }
  if (/\s\/\s/.test(t)) {
    const last = t.split(/\s\/\s/).pop();
    const r = parseQty(last, item, status);
    return { ...r, purchase: t, how: `'${t}': the last term, the purchase unit (${r.how})` };
  }
  if ((m = t.match(/^(\d+(?:\.\d+)?)\s+(\S.*)$/))) return out({ n: +m[1], unit: m[2].replace(/s$/, ""), how: `'${t}': ${m[1]} ${m[2]}` });
  return out({ unknown: true, how: `'${t}': not parsed, counted 0` });
}

// 'In-stock' cell (filled by the user) -> count units (the part's unit: pieces, metres, pairs).
//   yes / all / on hand        everything needed (the share of the part this sheet row covers)
//   no / none / -               0
//   'N m'                       metres (a part sold by length)
//   'N ft', 'N x M ft spool'    feet, for a part counted in metres (x 0.3048)
//   'N pieces' / 'N pcs'        pieces, as written (also for a part counted in single things: ferrules, cartridges,
//                               rolls; not in metres, pairs, packs or sets)
//   'N <the part's unit>'       as written ('7 pairs' for rails counted in pairs)
//   'N' or 'N packs / bags / spools / sets / rolls / boxes'  in the sheet row's own unit: converted by the row's
//                               'Amount for PoC 1' (the sheet counts the same need in its units: 1 set = PC + monitor
//                               + keyboard, 2 packs = 52 markers, 1 bag = 10 adaptors), else by the part's purchase
//                               unit size (`per`: a bag of 10, a 100 ft spool). A purchase-unit word counts only where
//                               the sheet row (its Amount or Description) or the part (its item or qty) names that
//                               unit, or the row's Amount is 1 (the row is one unit: '1 set'): '1 box' on a row whose
//                               Amount is a plain piece count (6) is a box of unknown size
// A bare number on a row counted in packs, bags or spools that is more of them than the row's Amount (or the need)
// is most likely pieces or metres, and is reported for its unit like anything else unclear.
// Anything else is reported (bad: model_check fails, the build warns, the page tags the row) and counted 0.
const PURCHASE = new Set(["pack", "bag", "spool", "set", "roll", "box", "kit", "lot"]);
// units that are not one thing each: 'N pieces' cannot be read in them
export const MULTI = new Set(["m", "pair", "pack", "bag", "spool", "set", "box", "kit", "lot"]);
const unitWord = (w) => {
  const t = String(w || "").toLowerCase().replace(/\.$/, "");
  if (/^(pcs?|pieces?|units?|ea)$/.test(t)) return "piece";
  if (t === "boxes") return "box";
  return t.length > 3 && t.endsWith("s") ? t.slice(0, -1) : t;
};
// a sheet row's 'Amount for PoC 1' as a number ('3' -> 3, '7 pairs' -> 7; blank or words -> 0)
export const amountOf = (r) => +((String(r?.amount ?? "").trim().match(/^\d+(?:\.\d+)?/) || [0])[0]);
export function parseStock(raw, part, row = null, share = null) {
  const t = String(raw ?? "").trim();
  if (!t) return null;
  const need = share ?? part.needed;
  let m;
  if (/^(yes|y|all|ok|in stock|on hand|x|✓)$/i.test(t)) return { n: need, how: `'${t}': all ${+(+need).toFixed(3)}` };
  if (/^(no|none|n|-|0)$/i.test(t)) return { n: 0, how: `'${t}': none` };
  // feet, for a part counted in metres whose need the parts list gives in feet ('1 x 100 ft spool'): '50 ft',
  // '100 feet', and that same 'N x M ft spool' form
  if ((m = t.match(/^(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*(?:ft|feet|foot)\.?\s*spools?$/i)) || (m = t.match(/^(\d+(?:\.\d+)?)\s*(?:ft|feet|foot)\.?$/i))) {
    if (part.unit !== "m") return { n: 0, bad: true, how: `'${t}': feet for a part counted in ${part.unit}, counted 0` };
    const ft = m[2] ? +m[1] * +m[2] : +m[1];
    const n = ft * 0.3048;
    return { n, how: `'${t}': ${m[2] ? `${m[1]} spool${+m[1] === 1 ? "" : "s"} of ${m[2]} ft = ` : ""}${+ft.toFixed(2)} ft x 0.3048 = ${+n.toFixed(2)} m` };
  }
  if (!(m = t.match(/^(\d+(?:\.\d+)?)\s*([a-z]+\.?)?$/i))) return { n: 0, bad: true, how: `'${t}': not understood, counted 0` };
  const v = +m[1];
  const w = m[2] ? unitWord(m[2]) : "";
  const unit = unitWord(part.unit || "pcs");
  if (w === "m") return part.unit === "m" ? { n: v, how: `'${t}': ${v} m` } : { n: 0, bad: true, how: `'${t}': metres for a part counted in ${part.unit}, counted 0` };
  // pieces of a part counted in single things ('80 ferrules', '2 cartridges', '1 roll' of tape): one piece is one of
  // them; not for metres, pairs or a unit that holds several things (a pack, a set)
  if (w === "piece") return unit === "piece" || !MULTI.has(unit) ? { n: v, how: unit === "piece" ? `'${t}': ${v} pieces` : `'${t}': ${v} ${part.unit}${v === 1 ? "" : "s"}` } : { n: 0, bad: true, how: `'${t}': pieces for a part counted in ${part.unit}, counted 0` };
  if (w && w === unit) return { n: v, how: `'${t}': ${v} ${part.unit}` };
  if (w && !PURCHASE.has(w)) return { n: 0, bad: true, how: `'${t}': unit '${m[2]}' not understood, counted 0` };
  if (w) {
    // named by the row or the part, or the row is one purchase unit (its Amount is 1: '1 set' on the operator
    // station's row is that row's one thing, the PC + monitor + keyboard)
    const re = new RegExp(`\\b${w}(?:e?s)?\\b`, "i");
    const named = [row?.amount, row?.desc, part.item, ...[part.qty_text ?? []].flat(), ...(part.lines ?? []).flatMap((l) => [l.item, l.qty])].some((x) => re.test(String(x ?? ""))) || /^1(?:\.0+)?$/.test(String(row?.amount ?? "").trim());
    if (!named) return { n: 0, bad: true, how: `'${t}': a ${w} of unknown size (neither the sheet row nor the parts list says how many ${part.unit === "m" ? "metres" : part.unit === "pcs" ? "pieces" : part.unit} a ${w} holds), counted 0` };
  }
  // purchase units: by the sheet row's amount, when it names a number in the same unit
  const am = row && String(row.amount || "").trim().match(/^(\d+(?:\.\d+)?)\s*([a-z]+\.?)?/i);
  const aw = am && am[2] ? unitWord(am[2]) : "";
  // a bare number on a row counted in packs, bags or spools that comes to more of them than the row's Amount (or than
  // the need): most likely pieces or metres ('20' on the 100 ft spool row would be 20 spools, 609.6 m for 29.4 m
  // needed; '6' on the bag-of-10 row 60 adaptors), so it is not read: the unit is asked for
  const packWord = (`${row?.amount ?? ""} ${row?.desc ?? ""} ${part.item ?? ""}`.match(/\b(pack|bag|spool)s?\b/i) || [])[1]?.toLowerCase() ?? ((part.per || 1) > 1 ? "purchase unit" : "");
  if (!w && packWord && v > (am && +am[1] > 0 ? +am[1] : need / (part.per || 1)) + 1e-9) {
    const each = am && +am[1] > 0 && need > 0 ? need / +am[1] : part.per || 1;
    const unitEx = part.unit === "m" ? `${v} m` : `${v} pcs`;
    // the part's unit for a count ('1352 pieces', '30.48 m')
    const unitN = (n) => (part.unit === "m" ? "m" : /^(pcs?|pieces?)$/i.test(part.unit ?? "") ? (n === 1 ? "piece" : "pieces") : `${part.unit}${n !== 1 && !/s$/.test(part.unit) ? "s" : ""}`);
    const got = +(v * each).toFixed(2), needN = +(+need).toFixed(2);
    return { n: 0, bad: true, how: `'${t}': a bare number on a row counted in ${packWord}s (${am ? `Amount ${am[0].trim()}` : `${+(need / (part.per || 1)).toFixed(3)} needed`}): ${v} ${packWord}${v === 1 ? "" : "s"} would be ${got} ${unitN(got)} for ${needN} ${unitN(needN)} needed; write its unit ('${unitEx}' or '1 ${packWord}'), counted 0` };
  }
  if (am && +am[1] > 0 && need > 0 && (!w || !aw || aw === w) && aw !== "m") {
    const n = (v * need) / +am[1];
    return { n, how: +am[1] === need ? `'${t}'` : `'${t}' of the sheet's ${am[0].trim()} (= ${+(+need).toFixed(3)} ${part.unit} needed) = ${+n.toFixed(3)}` };
  }
  const per = part.per || 1;
  return { n: v * per, how: per !== 1 ? `'${t}' x ${+per.toFixed(4)} per purchase unit = ${+(v * per).toFixed(2)}` : `'${t}'` };
}

/* ------------------------------------------------------ parts list model */

// Split a parts-list line into its components. A line names several part numbers when its part number AND its qty
// split into the same number of terms on ' / ' (e.g. 'AX-SFP+10G-MM / SFP+ SR optic compatible with the IP-50CX (TBC)
// / AXM761-10000S' with '6 / 8 / 14') or on ' + ' (e.g. 'Belden 8461 + Phoenix 3200519' with '2 x 100 ft spool + 80
// ferrules'). The item,
// manufacturer and status cells are split the same way when they have that many terms. A part number with ' + ' and a
// single qty ('RCP-1UI + 2 x RCP-1000-48', qty 1) is one assembly; a single part number with a summed qty
// ('lab PC', '1 + 1 + 1') is one part.
function splitLine(L) {
  for (const sep of [" / ", " + "]) {
    const pns = L.pn.split(sep).map((s) => s.trim());
    const qs = L.qty.split(sep).map((s) => s.trim());
    if (pns.length < 2 || pns.length !== qs.length) continue;
    if (sep === " + " && qs.some((q) => /spare/i.test(q))) continue;
    const k = pns.length;
    // a cell splits on the line's separator, or on the other one (' / ' between makers when the part numbers are
    // joined by ' + ': 'Belden / Phoenix' for 'Belden 8461 + Phoenix 3200519'); a common prefix before a colon
    // ('SFP+ SR optics: node side / IP-50CX radio side / switch side') is carried onto every term
    const cut = (text) => {
      const t = String(text);
      for (const s2 of [sep, sep === " + " ? " / " : " + "]) {
        const parts = t.split(s2).map((s) => s.trim());
        if (parts.length !== k) continue;
        const c = parts[0].indexOf(":");
        if (c > 0 && parts.slice(1).every((s) => !s.includes(":"))) {
          const prefix = parts[0].slice(0, c);
          return parts.map((s, i) => (i ? `${prefix}: ${s}` : s));
        }
        return parts;
      }
      return Array(k).fill(t);
    };
    const items = cut(L.item);
    const makers = cut(L.maker);
    const stats = cut(L.status);
    return pns.map((pn, i) => ({ ...L, pn, qty: qs[i], item: items[i], maker: makers[i], status: stats[i], split: { of: k, index: i, sep: sep.trim() } }));
  }
  return [{ ...L, split: null }];
}

// the part number's core for matching: no parentheses, no maker words in front, no 'class' / 'or equal' after
function coreOf(pn, maker) {
  let s = noParens(pn).replace(/\s+(class|or equal|or equivalent)$/i, "").trim();
  for (const w of String(maker).split(/\s*(?:\/|,|\bor\b|\(|\))\s*/)) {
    const word = w.trim();
    if (word.length > 2 && word !== "-" && lc(s).startsWith(lc(word) + " ")) s = s.slice(word.length).trim();
  }
  return s;
}

function readParts(text) {
  const rows = parseCsv(text);
  const head = rows[0].map((h) => lc(h).trim());
  const col = (name) => head.indexOf(name);
  const c = { line: col("line"), group: col("group"), team: col("team list item"), item: col("item"), pn: col("part number"), maker: col("manufacturer"), qty: col("qty"), use: col("use"), status: col("status") };
  for (const [k, v] of Object.entries(c)) if (v < 0) throw new Error(`parts list: no '${k}' column`);
  const lines = rows.slice(1).map((r) => ({
    line: +r[c.line], group: r[c.group].trim(), team: r[c.team].trim(), item: r[c.item].trim(), pn: r[c.pn].trim(),
    maker: r[c.maker].trim(), qty: r[c.qty].trim(), use: r[c.use].trim(), status: r[c.status].trim(),
  }));
  const comps = lines.flatMap(splitLine);
  // keys: a part number with a digit in it is a real part number and its lines merge; a placeholder ('lab PC',
  // 'part TBC', 'Ceragon (part TBC)') that occurs on more than one component keeps its line apart
  const count = new Map();
  for (const x of comps) count.set(x.pn, (count.get(x.pn) || 0) + 1);
  for (const x of comps) {
    const real = /\d/.test(noParens(x.pn));
    x.key = real || count.get(x.pn) === 1 ? x.pn : `${x.pn} · line ${x.line}`;
    x.core = coreOf(x.pn, x.maker);
    x.q = parseQty(x.qty, x.item, x.status);
    // spares written in the 'use' cell instead of the qty ('8' with use '6 + 2 spare'): taken when they add up
    const su = x.use.match(/^(\d+)\s*\+\s*(\d+)\s*spares?\b/i);
    if (su && !x.q.spares && +su[1] + +su[2] === x.q.n) {
      x.q = { ...x.q, spares: +su[2], how: `${x.q.how}; use '${su[0]}': ${su[2]} spare` };
    }
  }
  return { lines, comps };
}

/* -------------------------------------------------- procurement sheet */

function readSheet(text) {
  const rows = parseCsv(text);
  // a title row, then the column names: find the row that has 'Part Number' and 'In-stock'
  const hi = rows.findIndex((r) => r.some((c) => /^part number$/i.test(c.trim())) && r.some((c) => /^in-stock$/i.test(c.trim())));
  if (hi < 0) throw new Error("procurement sheet: no header row with 'Part Number' and 'In-stock'");
  const head = rows[hi].map((h) => h.trim());
  const ix = (name) => head.findIndex((h) => lc(h) === lc(name));
  const K = { cpn: ix("Part Number"), status: ix("status"), desc: ix("Description"), maker: ix("Manufacturer"), mpn: ix("Manufacturer P/N"), amount: ix("Amount for PoC 1"), comment: ix("Comment"), group: ix("Group"), stock: ix("In-stock"), length: ix("length") };
  return rows.slice(hi + 1).map((r, i) => ({
    row: hi + 2 + i, // 1-based line in the file
    cpn: (r[K.cpn] || "").trim(), status: (r[K.status] || "").trim(), desc: (r[K.desc] || "").trim(), maker: (r[K.maker] || "").trim(),
    mpn: (r[K.mpn] || "").trim(), amount: (r[K.amount] || "").trim(), comment: (r[K.comment] || "").trim(), group: (r[K.group] || "").trim(),
    length: (r[K.length] || "").trim(), stock: (r[K.stock] || "").trim(),
  }));
}

const STOP = new Set("a an the of for to with and or in on per at by from is be one each its it into as up only if this that are mm m".split(" "));
const stem = (w) => (w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w);
const words = (s) => flat(noParens(s)).replace(/[^a-z0-9.+\- ]/g, " ").split(" ").map((w) => stem(w.replace(/^[.\-]+|[.\-]+$/g, ""))).filter((w) => w && !STOP.has(w));
// quantities with a unit ('6 mm2', '2.5 m', '10 AWG', '48 V'): [value, unit] pairs
const UNITS = "mm2|mm|m|awg|v|w|a|db|ghz|ft|in";
const quantities = (s) => [...flat(s).matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${UNITS})(?![a-z0-9])`, "g"))].map((m) => [+m[1], m[2]]);
// the sheet row names a quantity whose unit the parts text also uses, but never with that value (2.5 mm2 vs 6 mm2)
const conflicts = (sheetText, partText) => {
  const mine = quantities(partText);
  return quantities(sheetText).some(([v, u]) => mine.some(([, mu]) => mu === u) && !mine.some(([mv, mu]) => mu === u && mv === v));
};

// Match each parts component to its procurement-sheet row:
//  1. by part number: the sheet's 'Manufacturer P/N' (its core) equals or is a whole-token part of the component's
//     part number core, or the other way round (longest wins); a whole-token match never takes a row whose part number
//     another component equals exactly (the radio-side optic 'SFP+ SR optic compatible with the IP-50CX' names the
//     radio's 'IP-50CX' row but is not that part);
//  2. an assembly ('RCP-1UI + 2 x RCP-1000-48') maps to each of its terms' rows with the multiplicity;
//  3. otherwise by description, among the rows no part number took: the F1 word overlap (2 x common / (a + b),
//     stop words out, plurals folded) of the component's item + part number with the sheet's Description; a row that
//     names a quantity the component contradicts (6 mm2 against 2.5 mm2, 2.5 m against 2 m) is out; best pairs are
//     taken first and a pair must reach 0.3 (today the lowest true pair scores 0.33 and the highest false one 0.27).
//     Every match is printed by model_check.mjs.
function matchSheet(comps, rows) {
  const out = new Map(); // comp -> [{ row, mult, how, score }]
  const mpnCore = (r) => coreOf(r.mpn, r.maker);
  const byPn = (core, skip = null) => {
    let best = null;
    for (const r of rows) {
      if (skip && skip.has(r)) continue;
      const rc = mpnCore(r);
      if (!rc) continue;
      if (flat(rc) === flat(core) || hasToken(core, rc) || hasToken(rc, core)) {
        const score = Math.min(rc.length, core.length);
        if (!best || score > best.score) best = { row: r, score };
      }
    }
    return best;
  };
  const taken = new Set();
  // rows whose part number some component equals exactly: a part number that only NAMES it as a token ('SFP+ SR optic
  // compatible with the IP-50CX' against the radio's 'IP-50CX' row) must not take that row (pass 1 below)
  const exact = new Set();
  for (const x of comps) for (const r of rows) if (mpnCore(r) && flat(mpnCore(r)) === flat(x.core)) exact.add(r);
  for (const x of comps) {
    const hit = byPn(x.core);
    if (hit && flat(x.core) === flat(mpnCore(hit.row))) { out.set(x, [{ row: hit.row, mult: 1, how: "part number" }]); taken.add(hit.row); continue; }
    // an assembly: every ' + ' term matches a row
    const terms = x.core.split(/\s\+\s/).map((s) => s.trim());
    if (terms.length > 1) {
      const hits = terms.map((term) => {
        const m = term.match(/^(\d+)\s*x\s+(.+)$/i);
        const mult = m ? +m[1] : 1;
        const name = (m ? m[2] : term).split(/\s+(?:wired|with)\b/i)[0];
        const h = byPn(name);
        return h && flat(mpnCore(h.row)) === flat(name) ? { row: h.row, mult, how: "assembly term" } : null;
      });
      if (hits.every(Boolean)) { out.set(x, hits); hits.forEach((h) => taken.add(h.row)); continue; }
    }
    const tok = byPn(x.core, exact);
    if (tok) { out.set(x, [{ row: tok.row, mult: 1, how: "part number (token)" }]); taken.add(tok.row); }
  }
  // description pass, best pairs first
  const pairs = [];
  for (const x of comps) {
    if (out.has(x)) continue;
    const A = new Set(words(`${x.item} ${x.pn}`));
    for (const r of rows) {
      if (taken.has(r)) continue;
      const B = new Set(words(`${r.desc} ${r.mpn}`));
      if (!B.size || !A.size) continue;
      if (conflicts(`${r.desc} ${r.length}`, `${x.item} ${x.pn} ${x.use}`)) continue;
      let common = 0;
      for (const w of B) if (A.has(w)) common++;
      const score = (2 * common) / (A.size + B.size);
      if (score >= 0.3) pairs.push({ x, r, score });
    }
  }
  pairs.sort((a, b) => b.score - a.score || a.r.row - b.r.row);
  for (const p of pairs) {
    if (out.has(p.x) || taken.has(p.r)) continue;
    out.set(p.x, [{ row: p.r, mult: 1, how: "description", score: +p.score.toFixed(2) }]);
    taken.add(p.r);
  }
  return { match: out, unmatched: rows.filter((r) => !taken.has(r)) };
}

/* ------------------------------------------------ mapping tables (rules) */

// Finders over the parts components. Each returns the component (or null).
const F = {
  // the component whose part number matches
  pn: (re) => (ctx) => ctx.comps.find((x) => re.test(x.pn)) || null,
  // the component whose item text matches
  item: (re) => (ctx) => ctx.comps.find((x) => re.test(x.item)) || null,
  // the component whose part-number core occurs as a whole token in the device's text field (longest core wins)
  text: (...fields) => (ctx, d) => {
    for (const f of fields) {
      const hay = d[f];
      if (!hay) continue;
      const hits = ctx.comps.filter((x) => x.core.length >= 4 && /\d/.test(x.core) && hasToken(hay, x.core));
      if (hits.length) return hits.sort((a, b) => b.core.length - a.core.length)[0];
    }
    return null;
  },
  // the component whose 'use' cell starts with the device id ('RACK-EARTH: ...', 'CABLE-BRIDGE between ...'): the
  // parts list's own line for that fixture (lines of cables that end on it only mention it later in the cell)
  lead: (ctx, d) => ctx.comps.find((x) => new RegExp(`^${escapeRe(flat(d.id))}(?![a-z0-9])`).test(flat(x.use))) || null,
  // the component whose 'use' or item text names the device id as a whole token (a line that leads with it first)
  names: (ctx, d) => F.lead(ctx, d) || ctx.comps.find((x) => hasToken(x.use, d.id) || hasToken(x.item, d.id)) || null,
  first: (...fs) => (ctx, d) => { for (const f of fs) { const r = f(ctx, d); if (r) return r; } return null; },
};

// DEVICE RULES, first match wins. `kinds` are the twin's device kinds; `find` gives the part; `also` gives further parts
// the same drawn thing counts toward; role 'assembly' means the device is drawn as its members (pads); role 'lab'
// means lab infrastructure that the parts list does not buy.
export const DEVICE_RULES = [
  // a pad stack is drawn as its pads; each pad is its own item with the part number the twin gives it (pads[].pn)
  { id: "padstack", kinds: ["padstack"], role: "assembly", why: "a pad stack is drawn as its pads (BW-S*W2+ / SA18S10W-30), each counted on its own" },
  // Spider boxes: the lab label leads the twin's sub ('GTS003 · serial ...'): GTS003 / GTST002B / GTST003 (lab label)
  { id: "spider", kinds: ["spider"], find: F.text("sub"), why: "lab label at the start of the sub = the parts-list '<label> (lab label)'" },
  // IP-50CX radios: the twin note names 'Ceragon IP-50CX'
  { id: "ip50", kinds: ["ip50"], find: F.first(F.text("note", "sub"), F.pn(/IP-50CX/i)), why: "note names Ceragon IP-50CX" },
  // waveguide-to-coax transitions: the sub names PEWCA1003
  { id: "transition", kinds: ["transition"], find: F.first(F.text("sub"), F.pn(/PEWCA/i)), why: "sub names the Pasternack part" },
  // splitters: the sub names ZN2PD-02183-S+
  { id: "splitter", kinds: ["splitter"], find: F.text("sub"), why: "sub names the Mini-Circuits part" },
  // rack units whose sub carries the part number: GNSS splitter, switches, DC distribution, fuse panel, rectifier
  // drawers ('RCP-1UI + 2 x RCP-1000-48' vs 'RCP-1UI + RCP-1000-48 wired -48 V': the longest part number in the sub),
  // PDUs (Raritan PX3-5260R class), blanking panels (AR8136BLK), cable manager (NCMHF1)
  { id: "sub-pn", kinds: ["gnss", "sw_data", "sw_oob", "dcdist", "fuse", "rect", "pdu", "blank", "cm"], find: F.text("sub"), why: "sub carries the part number" },
  // shelves and the splitter tray: the parts line whose 'use' lists the shelf id (CABSHELFV1U: 'AGENTS, SPL-TRAY,
  // PA-SHELF'), else the part named in the twin's note. NOT the sub: PA-SHELF's sub names the adaptors it carries and
  // SPL-TRAY's the splitters. 'ip50shelf': the four IP-50 hop shelves (ADJSHELFHDV, whose line's use lists them).
  { id: "shelf", kinds: ["shelf", "tray", "ip50shelf", "attshelf"], find: F.first(F.names, F.text("note")), why: "the line whose use lists the shelf id, else the shelf part in the note (no catch-all: an unknown shelf fails the check)" },
  // DC/PoE adaptors (the twin's sub 'Siklu EH-PoE-DC-Adaptor' is the bag's part number without '-10'); spares too
  { id: "adaptor", kinds: ["adaptor"], find: F.pn(/^EH-PoE-DC-Adaptor/i), why: "Siklu EH-PoE-DC-Adaptor-10 (bag of 10, the 4 spares are drawn too)" },
  // the hub's AC PoE injector (sub 'Siklu AX-IN-10G-60W-AC-PoE ...', part number '...-xx (plug per region)')
  { id: "injector", kinds: ["injector"], find: F.pn(/^AX-IN-10G/i), why: "Siklu AX-IN-10G-60W-AC-PoE-xx" },
  // MARL agent mini PCs (lab PCs)
  { id: "minipc", kinds: ["minipc"], find: F.item(/MARL agent PC/i), why: "parts line 'MARL agent PC' (lab PC)" },
  // rack servers: SRV-E2E and SRV-DPIR are named in their line's item; the rest are traffic hosts
  { id: "rackserver", kinds: ["rackserver"], find: F.first(F.names, F.item(/^Traffic host/i)), why: "named in the 'Rack servers' line, else 'Traffic host'" },
  // the operator station on the table: one parts line 'Bench controller PC + monitor + keyboard/mouse' qty 1 + 1 + 1
  { id: "operator", kinds: ["pc", "monitor", "keyboard"], find: F.item(/Bench controller PC/i), why: "the operator-station line (PC + monitor + keyboard/mouse)" },
  // the two isolated -48 V supplies of the radios switched off at t0
  { id: "psu", kinds: ["psu"], find: F.item(/Isolated 48 V AC\/DC supply/i), why: "isolated 48 V supply line" },
  // the bench mains strip
  { id: "strip", kinds: ["strip"], find: F.item(/mains strip/i), why: "bench-table mains strip line" },
  // the twin draws one box 'spectrum analyser / power sensor': it counts toward both test-equipment part numbers
  { id: "specan", kinds: ["specan"], find: F.first(F.text("note"), F.pn(/FPL1026/i)), also: [F.pn(/NRP18S/i)], why: "FPL1026 box; the NRP18S sensor goes with it" },
  // GNSS roof antenna (sub '101898-00 roof antenna ...')
  { id: "antenna", kinds: ["antenna"], find: F.first(F.text("sub"), F.item(/GNSS antenna/i)), why: "sub names 101898-00" },
  // GNSS surge arrestor
  { id: "arrestor", kinds: ["arrestor"], find: F.item(/surge arrestor/i), why: "GNSS surge arrestor line" },
  // rack-to-table cable bridge
  { id: "bridge", kinds: ["bridge"], find: F.first(F.lead, F.item(/cable bridge/i)), why: "cable-bridge line (its use starts with CABLE-BRIDGE)" },
  // earth bars (not the lab's own): the line whose use starts with the bar's id ('RACK-EARTH: ...', the vertical bar);
  // else a rack bar that the twin says comes in the grounding kit is that kit (no such bar in today's scene: kept so
  // a scene with the kit's own bar still maps; an unknown bar fails the check)
  { id: "earthbar", kinds: ["earthbar"], when: (d) => !/^lab\b/i.test(d.sub),
    find: F.first(F.lead, (ctx, d) => (/grounding kit/i.test(d.sub) ? F.item(/grounding kit/i)(ctx, d) : null)),
    why: "the line that leads with the bar's id, else the grounding kit (rack bar)" },
  // lab infrastructure the parts list does not buy: the wall sockets, the lab earth bar (sub starts with 'lab ')
  { id: "lab", kinds: null, when: (d) => /^lab\b/i.test(d.sub), role: "lab", why: "lab infrastructure (sub 'lab ...'), not in the parts list" },
  // FALLBACK for kinds no rule knows (reported as 'fallback' by model_check.mjs): a part number in the sub or note,
  // else the line whose use starts with the id
  { id: "fallback", kinds: null, fallback: true, find: F.first(F.text("sub"), F.text("note"), F.lead), why: "fallback: part number found in the sub/note, or a line leads with the id" },
];

// CABLE RULES, first match wins (c = the twin cable, its `pn` field is the cable's own part label).
export const CABLE_RULES = [
  // a cable whose part is the part of a device at one of its ends belongs to that device: the IP-50 waveguide flange
  // joints (pn PEWCA1003, zero length) are the transition's own flange; 'keyboard + mouse' is the keyboard's attached
  // cable (= the KBD sub). Drawn, counted with that device, red when it is.
  { id: "included-end", role: "included", why: "the cable is part of the device at one end (flange joint / attached cable)" },
  // PDU cords: fitted to the PDU (parts line: 'IEC 60309 16 A cord fitted')
  { id: "pdu-cord", when: (c) => /^PDU cord/i.test(c.pn), role: "included", endKind: "pdu", why: "the PDU's fitted IEC 60309 cord" },
  // the cable's part label is a parts-list part number (P004-010, STP6X2MBU, FZ2ERLNLNSNM005, AXC763-10000S,
  // CBL-3FT-SMSM+, CORD-60309-C19-3M, LMR-400, RG-316 SMA 2 m, Belden 8461 ...)
  { id: "pn", find: (ctx, c) => ctx.comps.find((x) => flat(noParens(x.pn)) === flat(c.pn) || flat(x.core) === flat(c.pn)) || null, why: "cable pn = parts-list part number" },
  // DC bus links (rectifier to distribution), 2 x 10 AWG cut to length
  { id: "bus-link", when: (c) => /^bus link$/i.test(c.pn), find: F.item(/DC bus link/i), why: "DC bus link line" },
  // the -48 V panel's bus A to bus B strap
  { id: "bus-strap", when: (c) => /^bus strap$/i.test(c.pn), find: F.item(/bus A to bus B strap/i), why: "bus A-B strap line" },
  // earth bonds by conductor size: 'PE 6 mm2' / 'PE 2.5 mm2' -> 'Green/yellow earth cable <size> mm2'
  { id: "earth", when: (c) => /^PE\s+[\d.]+\s*mm2$/i.test(c.pn), find: (ctx, c) => { const s = c.pn.match(/[\d.]+/)[0]; return ctx.comps.find((x) => new RegExp(`earth cable ${escapeRe(s)} mm2`, "i").test(x.item)) || null; }, why: "earth cable line of that size" },
  // the operator's video cable
  { id: "video", when: (c) => /^video cable$/i.test(c.pn), find: F.item(/^Video cable/i), why: "video cable line" },
  // FALLBACK: a parts line whose item contains the cable's part label
  { id: "fallback", fallback: true, find: (ctx, c) => ctx.comps.find((x) => lc(x.item).includes(lc(c.pn))) || null, why: "fallback: item text contains the cable pn" },
];

// SFP modules named in a cable's part text, by the name the twin uses -> the parts component.
// The parts list's radio-side optic (line 'SFP+ SR optics: node side / IP-50CX radio side / switch side', middle term,
// part number 'SFP+ SR optic compatible with the IP-50CX (TBC)', 8 of them) is the IP-50CX end of the OM4 runs: the
// twin's eight OM4 runs to the radios say 'IP-50CX SFP+ optic TBC' there (the radios' 10GbE SFP+ data port), and the
// traffic hosts use DAC cables (AXC763), so 8 = the eight radio ends.
export const OPTICS = [
  { name: /AX-SFP\+10G-MM/i, find: F.pn(/^AX-SFP\+10G-MM/i), at: "other", why: "Siklu SR optic at the node (Spider box) end" },
  { name: /AXM761/i, find: F.pn(/^AXM761/i), at: "sw_data", why: "Netgear SR optic at the SW-DATA end" },
  { name: /AGM734/i, find: F.pn(/^AGM734/i), at: "sw_data", why: "Netgear 1000BASE-T SFP at the SW-DATA end" },
  { name: /IP-50CX SFP\+ optic/i, find: F.item(/\bIP-50CX radio side\b/i), at: "other", why: "the parts list's 'IP-50CX radio side' optic, in the radio's 10GbE SFP+ data port" },
];

// PORT PARTS: parts that sit in a port of a drawn device (not cables, not devices of their own in the twin).
// `ports(ctx)` lists [port, why] pairs; each becomes one item at that port (id '<port id>:<tag>').
export const PORT_RULES = [
  // GMT fuses: one in every output position of the -48 V fuse panel that carries a cable (the 2 spares are not drawn)
  { tag: "fuse", kind: "gmt", find: F.pn(/^GMT\b/i), ports: (ctx) => ctx.cabledPorts((p, d) => d.kind === "fuse" && /^F\d+$/.test(p.name)), why: "GMT fuse in each used fuse-panel output" },
  // the 4-pole pluggable plug on each Spider box DC header that carries a run (the spare is not drawn)
  { tag: "plug", kind: "dcplug", find: F.item(/4-pole pluggable screw-terminal plug/i), ports: (ctx) => ctx.cabledPorts((p, d) => d.kind === "spider" && p.type === "DC"), why: "4-pole plug in each used Spider-box DC header" },
  // the IP-50 DC power connector at each radio's DC input that carries a run
  { tag: "conn", kind: "dcconn", find: F.item(/IP-50 DC power cable \/ connector/i), ports: (ctx) => ctx.cabledPorts((p, d) => d.kind === "ip50" && p.type === "DC"), why: "IP-50 DC connector on each radio's DC input" },
  // the barrel-to-screw-terminal adaptor on each isolated supply output that carries a run
  { tag: "adaptor", kind: "dcadaptor", find: F.item(/Barrel .*screw-terminal adaptor/i), ports: (ctx) => ctx.cabledPorts((p, d) => d.kind === "psu" && p.type === "DC"), why: "barrel adaptor on each isolated supply output" },
  // the 50-ohm load(s) on the port(s) its parts line names in 'use' (GNSS-SPL.out8); spares not drawn
  { tag: "load", kind: "load", find: F.item(/50-ohm SMA load/i), ports: (ctx, x) => (x ? ctx.portsNamedIn(x.use) : []), why: "50-ohm load on the port its line names" },
];

// Nominal bodies for parts that sit in a port (not twin data: catalogue or estimate, for the drawing only).
export const NOMINAL = {
  sfp: { size: [13.7, 8.6, 56.5], out: 14, source: "SFP MSA cage module 13.7 x 8.6 x 56.5 mm; about 14 mm (latch, bail, LC or RJ-45 face) outside the cage" },
  gmt: { size: [6.4, 10.2, 27], out: 20, source: "GMT telecom fuse with its flag, about 6.4 x 10 x 27 mm (estimate)" },
  dcplug: { size: [24.4, 12, 18], out: 18, source: "Phoenix MSTB 2.5/4-STF-5.08: 4 x 5.08 mm pitch + flanges, about 24 x 12 x 18 mm (estimate)" },
  dcconn: { size: [20, 14, 25], out: 25, source: "IP-50 DC connector (TBC), about 20 x 14 x 25 mm (estimate)" },
  dcadaptor: { size: [14, 14, 32], out: 32, source: "DC barrel to screw-terminal adaptor, about 14 x 14 x 32 mm (estimate)" },
  load: { size: [8, 8, 16], out: 16, source: "Mini-Circuits ANNE-50+ SMA-M load, about 8 mm across, 16 mm long (estimate)" },
};

// Parts that have no drawn instance: why (first match wins). `always`: never drawn by design (tools, consumables, the
// calibration kit, alternatives, terminations, parts inside other parts), so such a line is left out of what the
// figure is expected to show even when the part number also has drawn lines (the kit's BW-S1W2+ pads); the others
// are only 'not in the twin today' and say so when nothing of the part is drawn.
export const NOT_DRAWN = [
  { always: true, test: (x) => /^tools$/i.test(x.group), why: "tool (used to build the bench, not part of it)" },
  { always: true, test: (x) => /^consumables$/i.test(x.group), why: "consumable (straps, labels, markers, tape, cleaner)" },
  { always: true, test: (x) => /port-check kit/i.test(x.group), why: "port-check calibration kit pads (kept in their box, not in the pad schedule)" },
  { always: true, test: (x) => x.q.alt, why: "alternative set (only if the radios are 18-26.5 GHz)" },
  { always: true, test: (x) => x.q.unknown, why: "not identified / not used here" },
  { always: true, test: (x) => /\bN367\b/.test(x.pn), why: "inside the Spider boxes (drawn as the boxes)" },
  { always: true, test: (x) => /^ring lug/i.test(x.item), why: "ring lugs: terminations on the drawn bus-link and earth-cable ends" },
  { always: true, test: (x) => /ferrule/i.test(x.item), why: "ferrules: terminations on the drawn DC-run ends" },
  { always: true, test: (x) => /^M6 cage nut/i.test(x.item), why: "rack hardware inside the posts (cage nuts and screws)" },
  { test: (x) => /grounding kit/i.test(x.item), why: "rack grounding-kit hardware (bonding screws, star washers, lugs) not modelled in the twin" },
  { test: (x) => /\brails\b/i.test(x.item), why: "1U rails under the units (not modelled in the twin)" },
  { test: (x) => /lacing bar/i.test(x.item), why: "rear lacing bars (not modelled in the twin)" },
  { test: (x) => /cable protector/i.test(x.item), why: "floor cable protector (not modelled in the twin)" },
  { test: (x) => /power sensor/i.test(x.item) && /adapter/i.test(x.item), why: "test accessory (not modelled in the twin)" },
  { test: (x) => /strap with buckle/i.test(x.item), why: "hold-down straps for the IP-50 radios and the switched supplies on their shelves (not modelled in the twin)" },
  { test: (x) => /stabiliser|floor anchor/i.test(x.item), why: "rack stabiliser feet or floor anchors (a build step in the twin, not a modelled device)" },
  { test: () => true, why: "not in the twin" },
];

// Parts that ship inside other drawn parts: their stock follows the hosts'. The N367 nodes are inside the Spider
// boxes (lab property, on hand); the twin lists each box's nodes (device.nodes), so the nodes in stock = the nodes of
// the boxes that are not missing.
export const CONTAINED = [
  { find: F.pn(/\bN367\b/), hostKind: "spider", per: (d) => (Array.isArray(d.nodes) ? d.nodes.length : 0), why: "the nodes come inside the Spider boxes" },
];

/* ----------------------------------------------------------------- load */

export function load(scenePath, partsPath, stockPath) {
  const scene = JSON.parse(readFileSync(scenePath, "utf8"));
  const { lines, comps } = readParts(readFileSync(partsPath, "utf8"));
  const sheetRows = readSheet(readFileSync(stockPath, "utf8"));
  const sheet = matchSheet(comps, sheetRows);

  const devs = new Map(scene.devices.map((d) => [d.id, d]));
  const ports = new Map(scene.ports.map((p) => [p.id, p]));
  const cableAt = new Map();
  for (const c of scene.cables) for (const end of [c.a, c.b]) cableAt.set(end, c.id);
  const R = scene.rack;
  const mid = R.rail_depth / 2;

  const ctx = {
    comps,
    cabledPorts: (test) => scene.ports.filter((p) => cableAt.has(p.id) && test(p, devs.get(p.device))),
    portsNamedIn: (text) => scene.ports.filter((p) => hasToken(text, p.id)),
  };

  /* ---- the parts: merge components by key ---- */
  const parts = new Map();
  for (const x of comps) {
    if (!parts.has(x.key)) {
      parts.set(x.key, {
        key: x.key, pn: x.pn, core: x.core, lines: [], group: x.group, item: x.item, maker: x.maker,
        unit: x.q.unit, per: x.q.per, needed: 0, spares: 0, qty_text: [], needed_how: [], status: [], use: [],
        ceragon_pn: "", sheet: [], in_stock: 0, in_stock_source: "none", in_stock_how: "",
        drawn: 0, drawn_m: 0, missing: 0, short: 0, not_drawn: false, not_drawn_why: "", instances: [],
      });
    }
    const P = parts.get(x.key);
    P.lines.push({ line: x.line, group: x.group, item: x.item, qty: x.qty, n: x.q.n, spares: x.q.spares, how: x.q.how, status: x.status, use: x.use, split: x.split, comp: x });
    P.needed += x.q.n;
    P.spares += x.q.spares;
    P.qty_text.push(x.qty);
    P.needed_how.push(`line ${x.line}: ${x.q.how}`);
    if (x.status && !P.status.includes(x.status)) P.status.push(x.status);
    if (x.q.unit !== P.unit) P.unit_conflict = true;
    P.comps = P.comps || [];
    P.comps.push(x);
  }
  const partOf = (x) => (x ? parts.get(x.key) : null);

  /* ---- the items ---- */
  const items = [];
  const portEntry = (p) => ({
    id: p.id, name: p.name, at: toKit(p.pos), normal: dirToKit(p.normal), type: p.type, label: p.label,
    cable: cableAt.get(p.id) || null, mate: p.mate || null, twin: { pos: p.pos, normal: p.normal },
  });
  const FACE = (n) => (n[2] < -0.5 ? "front" : n[2] > 0.5 ? "rear" : n[0] < -0.5 ? "left" : n[0] > 0.5 ? "right" : n[1] > 0.5 ? "up" : n[1] < -0.5 ? "down" : "other");
  const deviceViews = (d, faces) => {
    if (d.group !== "rack") return ["front", "rear"];
    const v = [];
    if (faces.includes("front") || d.pos[2] < mid) v.push("front");
    if (faces.includes("rear") || d.pos[2] + d.size[2] > mid) v.push("rear");
    return v.length ? v : ["front", "rear"];
  };

  for (const d of scene.devices) {
    const dPorts = (d.ports || []).map((id) => ports.get(id)).filter(Boolean);
    // faces with ports that face outward: a port screwed onto another one (mate: a pad's IN on its tile) is left out
    const faces = [...new Set(dPorts.filter((p) => !p.mate).map((p) => FACE(p.normal)))];
    const it = {
      id: d.id, type: "device", kind: d.kind, label: d.label, title: d.title || "", sub: d.sub || "", note: d.note || "",
      conf: d.conf || "", twin_color: d.color || "",
      pn: null, counts: [], role: "part", rule: null, follows: null, reason: null,
      hints: { group: d.group, parent: d.parent || null, u: d.u || null, u_top: d.u_top ?? null, u_n: d.u_n ?? null, faces, views: deviceViews(d, faces), spare: d.spare === true },
      geom: { shape: "box", ...boxToKit(d.pos, d.size) },
      twin: { pos: d.pos, size: d.size },
      ports: dPorts.map(portEntry),
      extra: Object.fromEntries(Object.entries(d).filter(([k]) => !["id", "kind", "label", "sub", "pos", "size", "color", "group", "conf", "note", "parent", "ports", "u", "u_top", "u_n", "title"].includes(k))),
    };
    // device rule
    let applied = null;
    for (const r of DEVICE_RULES) {
      if (r.kinds && !r.kinds.includes(d.kind)) continue;
      if (r.when && !r.when(d)) continue;
      if (r.role === "assembly") { applied = r; it.role = "assembly"; it.reason = r.why; break; }
      if (r.role === "lab") { applied = r; it.role = "lab"; it.reason = r.why; break; }
      const x = r.find(ctx, d);
      if (x) {
        applied = r;
        it.pn = x.key;
        it.counts.push({ pn: x.key, n: 1 });
        for (const f of r.also || []) { const y = f(ctx, d); if (y && y.key !== x.key) it.counts.push({ pn: y.key, n: 1 }); }
        break;
      }
      if (r.kinds) { applied = { ...r, failed: true }; break; } // a kind rule that finds nothing: report, do not fall through
    }
    it.rule = applied ? applied.id + (applied.failed ? " (no part found)" : "") : null;
    if (applied && applied.fallback && it.pn) it.fallback = true;
    if (!it.pn && it.role === "part") it.reason = applied && applied.failed ? `rule '${applied.id}' found no parts-list line` : "no rule matched";
    items.push(it);

    // pads of a pad stack: along the stack axis from its IN port to its OUT port, in the order the twin lists them
    // (pads[0] is screwed onto the host port)
    if (d.kind === "padstack") {
      const pin = dPorts.find((p) => p.name === "in");
      const pout = dPorts.find((p) => p.name === "out");
      if (!pin || !pout) { it.role = "part"; it.reason = "pad stack without IN and OUT ports: its pads cannot be placed"; continue; }
      const pads = Array.isArray(d.pads) ? d.pads : [];
      const total = pin && pout ? dist3(pin.pos, pout.pos) : d.stack_mm;
      const axis = pin && pout ? norm3(sub3(pout.pos, pin.pos)) : [0, 0, -1];
      const sumLen = pads.reduce((s, p) => s + (p.len_mm || 0), 0);
      let s = 0;
      it.members = [];
      pads.forEach((pad, i) => {
        const len = sumLen > 0 ? pad.len_mm * (total / sumLen) : total / pads.length;
        const from = pin.pos.map((v, k) => v + axis[k] * s);
        const to = pin.pos.map((v, k) => v + axis[k] * (s + len));
        s += len;
        const x = ctx.comps.find((c) => flat(c.core) === flat(pad.pn) || flat(noParens(c.pn)) === flat(pad.pn)) || null;
        const id = `${d.id}#${i + 1}`;
        it.members.push(id);
        items.push({
          id, type: "pad", kind: "pad", label: `${pad.pn} ${pad.db} dB`, title: `${pad.db} dB pad ${i + 1} of ${pads.length} on ${d.id}`, sub: d.sub || "", note: d.note || "",
          conf: d.conf || "", twin_color: d.color || "",
          pn: x ? x.key : null, counts: x ? [{ pn: x.key, n: 1 }] : [], role: "part", rule: "pad", follows: null,
          reason: x ? null : `pad part number '${pad.pn}' is not in the parts list`,
          hints: { group: d.group, parent: d.id, host: d.host || null, chain: d.chain || null, link: d.link || null, tile: d.tile ?? null, side: d.side || null, index: i, of: pads.length, views: it.hints.views, faces: it.hints.faces, spare: false },
          geom: { shape: "cylinder", from: toKit(from), to: toKit(to), axis: dirToKit(axis), r: (pad.dia_mm || Math.min(...d.size)) / 2, length: z0(len) },
          twin: { from: from.map(z0), to: to.map(z0), dia: pad.dia_mm, len: pad.len_mm },
          db: pad.db, pad_pn: pad.pn,
        });
      });
      it.geom.axis = { from: pin ? toKit(pin.pos) : null, to: pout ? toKit(pout.pos) : null, length: total, pads_len: sumLen };
    }
  }

  // the rack frame: StarTech 4POSTRACK42 from scene.rack.part; frame members as the twin viewer draws them
  // (twin/viewer/src/viewer.js _rack: drawing constants, not twin data)
  {
    const topY = R.u1_y + R.units * 44.45;
    const fx0 = (R.panel_w - R.frame_w) / 2;
    const fx1 = fx0 + R.frame_w;
    const rd = R.rail_depth;
    const tb = (x0, y0, zz0, x1, y1, zz1) => boxToKit([x0, y0, zz0], [x1 - x0, y1 - y0, zz1 - zz0]);
    const x = ctx.comps.filter((c) => c.core.length >= 4 && hasToken(R.part, c.core)).sort((a, b) => b.core.length - a.core.length)[0] || null;
    const members = {
      posts: [tb(-28, 40, 3, 16, topY + 30, 40), tb(R.panel_w - 16, 40, 3, R.panel_w + 28, topY + 30, 40), tb(-28, 40, rd - 37, 16, topY + 30, rd), tb(R.panel_w - 16, 40, rd - 37, R.panel_w + 28, topY + 30, rd)],
      frames: [[28, 72], [topY + 30, topY + 70]].flatMap(([y0, y1]) => [tb(fx0, y0, -20, fx1, y1, 20), tb(fx0, y0, rd - 20, fx1, y1, rd + 20), tb(fx0, y0, 20, fx0 + 40, y1, rd - 20), tb(fx1 - 40, y0, 20, fx1, y1, rd - 20)]),
      feet: [fx0 + 20, fx1 - 20].flatMap((fx) => [0, rd].map((fz) => ({ center: toKit([fx, 0, fz]), r_top: 18, r_bottom: 22, h: 28 }))),
    };
    items.push({
      id: "RACK", type: "structure", kind: "rack", label: "Rack", title: R.part, sub: R.part, note: "", conf: "",
      pn: x ? x.key : null, counts: x ? [{ pn: x.key, n: 1 }] : [], role: "part", rule: "rack", follows: null, reason: x ? null : "rack part not in the parts list",
      hints: { group: "rack", parent: null, views: ["front", "rear"] },
      geom: { shape: "frame", ...tb(fx0, 0, -20, fx1, topY + 70, rd + 20), members, members_source: "twin/viewer/src/viewer.js _rack() drawing constants" },
      twin: { ...R }, rack: { units: R.units, used: R.used, u1_y: R.u1_y, u_pitch: 44.45, top_y: topY, rail_depth: rd, panel_w: R.panel_w, frame_w: R.frame_w, frame_x: [fx0, fx1] },
    });
  }
  // the bench table (lab property): top slab and legs as the twin viewer draws them (_table: 30 mm top, 50 mm legs)
  {
    const T = scene.table;
    const tb = (x0, y0, zz0, x1, y1, zz1) => boxToKit([x0, y0, zz0], [x1 - x0, y1 - y0, zz1 - zz0]);
    items.push({
      id: "TABLE", type: "structure", kind: "table", label: "Bench table", title: (T.assumed || [])[0] || "bench table", sub: "", note: "", conf: "estimate",
      pn: null, counts: [], role: "lab", rule: "table", follows: null, reason: "the lab's bench table, not in the parts list",
      hints: { group: "table", parent: null, views: ["front", "rear"], lanes: T.lanes || null },
      geom: {
        shape: "table", ...tb(T.x0, 0, T.z0, T.x1, T.top, T.z1),
        members: {
          top: tb(T.x0, T.top - 30, T.z0, T.x1, T.top, T.z1),
          legs: [T.x0 + 40, T.x1 - 90].flatMap((lx) => [T.z0 + 40, T.z1 - 90].map((lz) => tb(lx, 0, lz, lx + 50, T.top - 30, lz + 50))),
          stretcher: tb(T.x0 + 40, 120, T.z1 - 80, T.x1 - 40, 150, T.z1 - 60),
        },
        members_source: "twin/viewer/src/viewer.js _table() drawing constants",
      },
      twin: { ...T },
    });
  }

  /* ---- port parts ---- */
  const portPart = (p, x, tag, kind, why, rule) => {
    const d = devs.get(p.device);
    items.push({
      id: `${p.id}:${tag}`, type: "portpart", kind, label: x ? x.pn : tag, title: `${x ? x.item : tag} at ${p.id}`, sub: "", note: "", conf: "nominal",
      pn: x ? x.key : null, counts: x ? [{ pn: x.key, n: 1 }] : [], role: "part", rule, follows: null, reason: x ? null : `${rule}: no parts-list line`,
      hints: { group: d.group, parent: d.id, port: p.id, cable: cableAt.get(p.id) || null, faces: [FACE(p.normal)], views: deviceViews(d, [FACE(p.normal)]) },
      geom: { shape: "port", at: toKit(p.pos), normal: dirToKit(p.normal), nominal: NOMINAL[kind] || null },
      twin: { pos: p.pos, normal: p.normal },
      why,
    });
  };
  // SFP modules named in the cable part text
  for (const c of scene.cables) {
    const text = c.part || "";
    const ends = [c.a, c.b].map((id) => ({ p: ports.get(id), d: devs.get(ports.get(id)?.device) }));
    const names = [];
    const both = text.match(/SFP\+ SR at both ends \(([^)]*)\)/i);
    if (both) names.push(...both[1].split(/\s\/\s/).map((s) => s.trim()));
    const sw = text.match(/\+\s*([^+]*?\bAGM734\b[^+]*?)\s+at the switch/i);
    if (sw) names.push(sw[1]);
    for (const name of names) {
      const o = OPTICS.find((q) => q.name.test(name));
      if (!o) { items.push({ id: `${c.id}:sfp?`, type: "portpart", kind: "sfp", pn: null, counts: [], role: "part", rule: "sfp", reason: `optic '${name}' has no OPTICS rule`, hints: {}, geom: null, twin: null }); continue; }
      const swEnd = ends.find((e) => e.d && e.d.kind === "sw_data");
      const end = o.at === "sw_data" ? swEnd : ends.find((e) => e !== swEnd);
      if (!end || !end.p) continue;
      portPart(end.p, o.find(ctx), "sfp", "sfp", `${o.why} (cable ${c.id}: '${name}')`, "sfp");
    }
  }
  for (const r of PORT_RULES) {
    const x = r.find(ctx);
    for (const p of r.ports(ctx, x)) portPart(p, x, r.tag, r.kind, r.why, `port:${r.tag}`);
  }

  /* ---- cables ---- */
  const itemById = new Map(items.map((i) => [i.id, i]));
  for (const c of scene.cables) {
    const pa = ports.get(c.a);
    const pb = ports.get(c.b);
    const da = pa ? devs.get(pa.device) : null;
    const db = pb ? devs.get(pb.device) : null;
    const raw = c.route || [];
    const pts = [];
    for (const p of raw) if (!pts.length || dist3(p, pts[pts.length - 1]) > 1e-6) pts.push(p);
    const groups = [...new Set([da?.group, db?.group].filter(Boolean))];
    // views: a cable with no rack end shows in both; otherwise front when it runs in front of the rack (z < 0) or
    // lands on a front-facing port of a rack device, rear when it runs behind the rear rails or lands on a rear one
    const faces = [[pa, da], [pb, db]].filter(([p, d]) => p && d && d.group === "rack").map(([p]) => FACE(p.normal));
    const views = !groups.includes("rack") ? ["front", "rear"] : [...new Set([
      ...(faces.includes("front") || pts.some((p) => p[2] < 0) ? ["front"] : []),
      ...(faces.includes("rear") || pts.some((p) => p[2] > R.rail_depth) ? ["rear"] : []),
    ])];
    const it = {
      id: c.id, type: "cable", kind: c.cls, label: c.id, title: c.part || "", sub: c.pn || "", note: c.note || "", conf: "",
      cls: c.cls, twin_color: c.color || "",
      pn: null, counts: [], role: "part", rule: null, follows: null, reason: null,
      hints: { group: groups.join("+"), parent: null, bundle: c.bundle ?? null, lane_side: c.lane_side || null, vlan: c.vlan ?? null, pad_ends: c.pad_ends || null, views: views.length ? views : ["front", "rear"], joint: pts.length < 2 },
      geom: { shape: "tube", route: pts.map(toKit), r: c.dia / 2, dia: c.dia, length: z0(routeLength(pts)), route_mm: c.route_mm },
      ends: [pa, pb].map((p, i) => (p ? { end: i ? "b" : "a", port: p.id, device: p.device, name: p.name, type: p.type, at: toKit(p.pos), normal: dirToKit(p.normal) } : { end: i ? "b" : "a", port: i ? c.b : c.a, missing: true })),
      length_text: c.length, spec_mm: c.spec_mm ?? null,
      cut_m: (() => { const m = String(c.length || "").match(/(\d+(?:\.\d+)?)\s*m\b/); return m ? +m[1] : null; })(),
      twin: { route: raw, a: c.a, b: c.b, part: c.part, pn: c.pn },
    };
    // cable rules
    for (const r of CABLE_RULES) {
      if (r.id === "included-end") {
        const host = [da, db].find((d) => {
          if (!d) return false;
          const di = itemById.get(d.id);
          const hostPart = di && di.pn ? parts.get(di.pn) : null;
          return (hostPart && (flat(hostPart.core) === flat(c.pn) || flat(noParens(hostPart.pn)) === flat(c.pn))) || flat(d.sub) === flat(c.pn);
        });
        if (host) { it.role = "included"; it.follows = host.id; it.rule = r.id; it.reason = `${r.why}: part of ${host.id}`; break; }
        continue;
      }
      if (r.when && !r.when(c)) continue;
      if (r.role === "included") {
        const host = [da, db].find((d) => d && d.kind === r.endKind);
        if (host) { it.role = "included"; it.follows = host.id; it.rule = r.id; it.reason = `${r.why}: part of ${host.id}`; break; }
        continue;
      }
      const x = r.find(ctx, c);
      if (x) {
        it.pn = x.key;
        const P = parts.get(x.key);
        it.counts.push({ pn: x.key, n: 1, ...(P.unit === "m" ? { m: it.cut_m ?? +(c.route_mm * 1.1 / 1000).toFixed(2) } : {}) });
        it.rule = r.id;
        if (r.fallback) it.fallback = true;
        break;
      }
    }
    if (!it.pn && it.role === "part") it.reason = "no cable rule matched";
    items.push(it);
    itemById.set(it.id, it);
  }

  /* ---- stock ---- */
  // sheet rows per part (through its components); the Ceragon part number where the sheet has one
  const rowStock = new Map(); // sheet row -> remaining count (for rows shared by assemblies)
  const rowParse = new Map(); // sheet row -> its In-stock as read (parseStock), for the words and the 'bad' flag
  const rowUsers = new Map(); // sheet row -> the parts-list lines whose assemblies took some of it
  for (const P of parts.values()) {
    const seen = new Set();
    const hits = P.comps.flatMap((x) => (sheet.match.get(x) || []).map((h) => ({ ...h, comp: x }))).filter((h) => (seen.has(h.row) ? false : seen.add(h.row)));
    P.sheet = hits.map((h) => ({ row: h.row.row, desc: h.row.desc, mpn: h.row.mpn, amount: h.row.amount, in_stock: h.row.stock, cpn: h.row.cpn, mult: h.mult, how: h.how, score: h.score ?? null }));
    P.ceragon_pn = [...new Set(hits.map((h) => h.row.cpn).filter(Boolean))].join(", ");
    P._hits = hits;
  }
  for (const P of [...parts.values()].sort((a, b) => a.lines[0].line - b.lines[0].line)) {
    const hits = P._hits;
    const filled = hits.filter((h) => h.row.stock !== "");
    // an assembly is one component matched to several rows (its terms); merged lines matched to different rows add up
    const assembly = P.comps.some((x) => (sheet.match.get(x) || []).length > 1);
    if (hits.length && filled.length === hits.length) {
      if (!assembly) {
        // each row's share of the need: the components of this part that the row was matched to
        const shareOf = (row) => P.comps.filter((x) => (sheet.match.get(x) || []).some((h) => h.row === row)).reduce((s, x) => s + x.q.n, 0);
        const ss = hits.map((h) => parseStock(h.row.stock, P, h.row, hits.length > 1 ? shareOf(h.row) : P.needed));
        P.in_stock = ss.reduce((t, q) => t + q.n, 0);
        P.in_stock_source = "sheet";
        P.in_stock_how = hits.map((h, k) => `sheet row ${h.row.row} In-stock ${ss[k].how}`).join(" + ");
        if (ss.some((q) => q.bad)) P.in_stock_bad = true;
      } else {
        // an assembly: as many as every term's row still covers (rows shared between assemblies are used up in
        // parts-list line order). Each row's In-stock is read in that row's own count: its 'Amount for PoC 1' is the
        // whole need ('yes' / 'all' / 'on hand' on the shelf row = its 2 shelves, '3 pcs' on the module row = 3)
        let can = Infinity;
        const left = new Map();
        for (const h of hits) {
          if (!rowStock.has(h.row)) {
            // the row's Amount; with none, what the assemblies on this row need of it
            const need = amountOf(h.row) || [...parts.values()].reduce((t, Q) => t + (Q._hits || []).filter((g) => g.row === h.row).reduce((u, g) => u + g.mult * Q.needed, 0), 0);
            const st = parseStock(h.row.stock, { unit: "pcs", per: 1, needed: need, item: h.row.desc }, h.row);
            rowParse.set(h.row, st);
            rowStock.set(h.row, st.n);
          }
          left.set(h.row, rowStock.get(h.row));
          can = Math.min(can, Math.floor(rowStock.get(h.row) / h.mult));
        }
        can = Math.min(can, P.needed);
        for (const h of hits) rowStock.set(h.row, rowStock.get(h.row) - can * h.mult);
        P.in_stock = can;
        P.in_stock_source = "sheet";
        P.in_stock_how = `assembly from sheet rows ${hits.map((h) => {
          const st = rowParse.get(h.row);
          const used = +(st.n - left.get(h.row)).toFixed(3);
          const before = rowUsers.get(h.row) || [];
          return `${h.row.row} (${h.mult} x ${h.row.mpn || h.row.desc}; In-stock ${st.how}${used > 0 ? `, ${+left.get(h.row).toFixed(3)} left after line ${before.join(", ")}` : ""})`;
        }).join(" + ")}: ${can}`;
        for (const h of hits) if (can > 0) rowUsers.set(h.row, [...(rowUsers.get(h.row) || []), ...P.lines.map((l) => l.line)]);
        if (hits.some((h) => rowParse.get(h.row).bad)) P.in_stock_bad = true;
      }
    } else {
      const onHand = P.lines.filter((l) => /on hand/i.test(l.status));
      P.in_stock = onHand.reduce((s, l) => s + l.n, 0);
      P.in_stock_source = onHand.length ? "status 'on hand'" : "none";
      P.in_stock_how = onHand.length ? `parts-list status '${onHand.map((l) => l.status).join("' / '")}' on line ${onHand.map((l) => l.line).join(", ")}: ${P.in_stock}` : filled.length ? "sheet In-stock filled for only part of an assembly: 0" : "no sheet In-stock value, status not 'on hand': 0";
    }
  }

  /* ---- drawn instances and missing ---- */
  const counted = items.filter((i) => i.role === "part" && i.counts.length);
  for (const i of counted) i.missing = false;
  const assign = () => {
    for (const P of parts.values()) {
      const inst = counted.filter((i) => i.counts.some((c) => c.pn === P.key)).sort((a, b) => naturalCompare(a.id, b.id));
      P.instances = inst.map((i) => i.id);
      P.drawn = inst.length;
      P.drawn_m = P.unit === "m" ? +inst.reduce((s, i) => s + (i.counts.find((c) => c.pn === P.key).m || 0), 0).toFixed(3) : 0;
      let left = P.in_stock;
      let broken = false;
      P.missing = 0;
      P._red = new Set();
      for (const i of inst) {
        const c = i.counts.find((q) => q.pn === P.key);
        const need = P.unit === "m" ? c.m || 0 : c.n;
        if (!broken && left + 1e-9 >= need) left -= need;
        else { broken = true; P.missing++; P._red.add(i.id); }
      }
    }
  };
  // contained parts (N367 nodes) take their stock from their hosts, so settle the hosts first
  assign();
  for (const rule of CONTAINED) {
    const x = rule.find(ctx);
    const P = partOf(x);
    if (!P) continue;
    const hosts = items.filter((i) => i.type === "device" && i.kind === rule.hostKind);
    const ok = hosts.filter((h) => !h.counts.some((c) => parts.get(c.pn)?._red.has(h.id)));
    const n = ok.reduce((s, h) => s + rule.per(devs.get(h.id)), 0);
    if (P.in_stock_source !== "sheet") {
      P.in_stock = Math.min(n, P.needed);
      P.in_stock_source = "contained";
      P.in_stock_how = `${rule.why}: ${n} nodes in the ${ok.length} of ${hosts.length} boxes that are not missing`;
    }
    P.contained_in = rule.hostKind;
  }
  assign();
  for (const i of counted) i.missing = i.counts.some((c) => parts.get(c.pn)._red.has(i.id));
  // per part: the parts under which this instance is beyond the stock (SPECAN is red when the NRP18S sensor is short,
  // though the FPL1026 analyser is in stock: red_for ['NRP18S']); the page counts a part's red instances by this
  for (const i of counted) i.red_for = i.counts.filter((c) => parts.get(c.pn)._red.has(i.id)).map((c) => c.pn);
  for (const i of counted) for (const c of i.counts) { const P = parts.get(c.pn); c.rank = P.instances.indexOf(i.id); }
  // assemblies (pad stacks): missing when any member is; included things follow their host
  const byId = new Map(items.map((i) => [i.id, i]));
  for (const i of items) if (i.role === "assembly") i.missing = (i.members || []).some((m) => byId.get(m)?.missing);
  for (const i of items) if (i.role === "included") i.missing = !!byId.get(i.follows)?.missing;
  for (const i of items) if (i.role === "lab") i.missing = false;
  for (const i of items) if (i.missing === undefined) i.missing = false;
  // select: the part numbers under which an item lights up when a part number is picked (its own counts; a pad stack
  // its pads' part numbers; an included cable its host's)
  for (const i of items) i.select = [...new Set(i.counts.map((c) => c.pn))];
  for (const i of items) if (i.role === "assembly") i.select = [...new Set((i.members || []).flatMap((m) => byId.get(m)?.select || []))];
  for (const i of items) if (i.role === "included") i.select = [...(byId.get(i.follows)?.select || [])];

  /* ---- part summaries ---- */
  const nd = (P) => NOT_DRAWN.find((r) => P.comps.every((x) => r.test(x))) || NOT_DRAWN[NOT_DRAWN.length - 1];
  const out = [];
  for (const P of parts.values()) {
    P.short = Math.max(0, +(P.needed - P.in_stock).toFixed(3));
    P.not_drawn = P.drawn === 0;
    P.not_drawn_why = P.not_drawn ? nd(P).why : "";
    // what the figure is expected to show: per line, needed minus spares, except lines never drawn by design
    // (NOT_DRAWN rules marked `always`: kit, tools, consumables, alternatives, terminations, parts inside parts)
    const drawable = P.lines.filter((l) => !NOT_DRAWN.find((q) => q.test(l.comp)).always);
    P.expect = {
      lines: drawable.map((l) => l.line),
      excluded: P.lines.filter((l) => !drawable.includes(l)).map((l) => ({ line: l.line, n: l.n, why: NOT_DRAWN.find((q) => q.test(l.comp)).why })),
      n: drawable.reduce((s, l) => s + l.n - l.spares, 0),
      spares: drawable.reduce((s, l) => s + l.spares, 0),
    };
    const spareDrawn = P.instances.filter((id) => byId.get(id)?.hints?.spare).length;
    P.spares_drawn = spareDrawn;
    // what is bought but not drawn, said on the page: the rest of a pack (blanking panels: a pack of 10, 2 fitted), and
    // for bulk sold by length the metres left on the spool or roll after the drawn cut runs
    const expectN = P.expect.n + spareDrawn;
    if (P.unit === "pcs" && P.per > 1 && P.drawn > 0 && P.drawn < expectN && expectN - P.drawn < P.per) P.expect.pack = { per: P.per, left: expectN - P.drawn, fitted: P.drawn };
    if (P.unit === "m" && P.drawn > 0) P.expect.bulk = { bought: +P.needed.toFixed(3), runs: P.drawn, cut: P.drawn_m, left: +Math.max(0, P.needed - P.drawn_m).toFixed(3) };
    out.push({
      key: P.key, pn: P.pn, core: P.core, group: P.group, item: P.item, maker: P.maker, lines: P.lines.map((l) => l.line),
      line_items: P.lines.map((l) => ({ line: l.line, group: l.group, item: l.item, qty: l.qty, n: l.n, spares: l.spares, how: l.how, status: l.status, use: l.use, split: l.split })),
      unit: P.unit, per: P.per, needed: +P.needed.toFixed(3), spares: P.spares, needed_how: P.needed_how.join("; "), qty_text: P.qty_text.join(" + "),
      status: P.status.join(" / "), ceragon_pn: P.ceragon_pn, sheet: P.sheet,
      in_stock: +(+P.in_stock).toFixed(3), in_stock_source: P.in_stock_source, in_stock_how: P.in_stock_how, ...(P.in_stock_bad ? { in_stock_bad: true } : {}), ...(P.unit_conflict ? { unit_conflict: true } : {}),
      drawn: P.drawn, ...(P.unit === "m" ? { drawn_m: P.drawn_m } : {}), spares_drawn: spareDrawn, missing: P.missing, normal: P.drawn - P.missing, short: P.short,
      not_drawn: P.not_drawn, not_drawn_why: P.not_drawn_why, expect: P.expect, ...(P.contained_in ? { contained_in: P.contained_in } : {}),
      instances: P.instances,
    });
  }
  out.sort((a, b) => a.lines[0] - b.lines[0] || naturalCompare(a.key, b.key));
  for (const P of parts.values()) { delete P._hits; delete P._red; }

  /* ---- procurement-sheet rows with no parts-list line (the sheet orders them; the figure has no part for them) ---- */
  // Said on the page in their own group, with what the sheet says. A flange gasket or flange screws belong to the
  // waveguide flange joints (the transitions' zero-length joints, drawn as a gasket between the flanges, the bolt heads on
  // the flanges): drawn there, lit and coloured with the joints' host part, not by the row's In-stock.
  const joints = items.filter((i) => i.role === "included" && i.hints?.joint);
  const jointHost = joints.length ? byId.get(joints[0].follows)?.pn ?? null : null;
  const SHEET_ONLY = [
    { test: (r) => /flange gasket/i.test(r.desc) && jointHost, why: () => `drawn as the gasket in each of the ${joints.length} waveguide flange joints, lit and coloured with ${jointHost} (the joints' host), not by this row` },
    { test: (r) => /flange screw/i.test(r.desc) && jointHost, why: () => `the screws of the ${joints.length} waveguide flange joints (the joints are lit and coloured with ${jointHost}, their host): drawn only as the bolt heads on the transition and radio flanges, not by this row` },
    { test: () => true, why: () => "not in the parts list: not drawn" },
  ];
  const sheetOnly = sheet.unmatched.map((r) => {
    const n = amountOf(r);
    const st = r.stock ? parseStock(r.stock, { unit: "pcs", per: 1, needed: n, item: r.desc }, r) : null;
    const rule = SHEET_ONLY.find((q) => q.test(r));
    let drawn = rule.why();
    // a joint row (gaskets, flange screws) short on the sheet while the joints it is drawn in are drawn normal (they are
    // coloured by their host): said, so the drawing is not read as saying this row is in stock
    const have = st ? +st.n : 0;
    const normal = joints.filter((j) => !j.missing).length;
    if (rule !== SHEET_ONLY[SHEET_ONLY.length - 1] && n > 0 && have < n - 1e-9 && normal) drawn += `; this row is short (${+have.toFixed(3)} of ${n} in stock), yet ${normal} of the ${joints.length} joints are drawn normal, as ${jointHost} is in stock for them`;
    return { row: r.row, desc: r.desc, mpn: r.mpn, maker: r.maker, group: r.group, amount: r.amount, needed: n, in_stock_text: r.stock, in_stock: st ? +(+st.n).toFixed(3) : 0, in_stock_how: st ? `sheet row ${r.row} In-stock ${st.how}` : `sheet row ${r.row}: In-stock not filled: 0`, ...(st?.bad ? { in_stock_bad: true } : {}), drawn };
  });

  /* ---- summary ---- */
  const tally = (list, f) => list.reduce((m, i) => { const k = f(i); m[k] = (m[k] || 0) + 1; return m; }, {});
  const unmapped = items.filter((i) => !i.pn).map((i) => ({ id: i.id, type: i.type, kind: i.kind, role: i.role, follows: i.follows || null, reason: i.reason || "" }));
  const summary = {
    scene: { name: scene.meta?.name || "", devices: scene.devices.length, ports: scene.ports.length, cables: scene.cables.length },
    inputs: { scene: scenePath, parts: partsPath, stock: stockPath, parts_lines: lines.length, components: comps.length, sheet_rows: sheetRows.length },
    items: { total: items.length, by_type: tally(items, (i) => i.type), by_kind: tally(items, (i) => `${i.type}:${i.kind}`), by_role: tally(items, (i) => i.role) },
    parts: { total: out.length, drawn: out.filter((p) => !p.not_drawn).length, not_drawn: out.filter((p) => p.not_drawn).length, with_missing: out.filter((p) => p.missing > 0).length },
    red: { items: items.filter((i) => i.missing).length, counted: counted.filter((i) => i.missing).length, slots: out.reduce((s, p) => s + p.missing, 0) },
    normal: { items: items.filter((i) => !i.missing).length, counted: counted.filter((i) => !i.missing).length },
    unmapped: { total: unmapped.length, unexplained: unmapped.filter((u) => u.role === "part").length, list: unmapped },
    fallback: items.filter((i) => i.fallback).map((i) => ({ id: i.id, rule: i.rule, pn: i.pn })),
    sheet: { matched: sheetRows.length - sheet.unmatched.length, unmatched: sheet.unmatched.map((r) => ({ row: r.row, desc: r.desc, mpn: r.mpn, amount: r.amount })) },
  };

  return { items, parts: out, sheet_only: sheetOnly, summary, axes: AXES, rack: items.find((i) => i.id === "RACK").rack, table: scene.table, meta: scene.meta || {}, legend: scene.legend || [] };
}

// Maps for consumers: id -> item, key -> part, port id -> item that owns the port
export function index(model) {
  const item = new Map(model.items.map((i) => [i.id, i]));
  const part = new Map(model.parts.map((p) => [p.key, p]));
  const port = new Map();
  for (const i of model.items) for (const p of i.ports || []) port.set(p.id, i.id);
  return { item, part, port };
}

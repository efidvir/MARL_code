// The page for the PoC 1 Anatomy figure: one card with the two views (Fig 1 front right, Fig 2 rear left; buttons and
// keys F / R), zoom and pan, the part-number panel beside it, the legend and caption under it, and the live script.
//
//   pageOf({ theme, M, views, data }) -> the standalone HTML page
//
// Every drawn element sits in a painter's item <g class="it[ is-red]" data-id data-sel ...>; one model item owns many
// painter's items (a device's panel and body, a cable's chunks and plugs), all with the same data-id. The tones:
//   normal   the kit's tones
//   red      missing (per part number, model.mjs MISSING RULE): the red status tone with a second cue for colour-blind
//            readers: a 45-degree hatch on every face (vent slots knocked out of it), and on a cable (too thin for the
//            hatch) a solid red tube with a dashed centre stripe; the legend key and the readout say 'missing'
//   lit      the selected part number's instances: the kit's single lit accent (white in dark, black in light); a red
//            instance keeps its status: the brighter hatch, its stripe and a red inner line under the lit outline.
//            The items that come with a part (role 'included': fitted cords, flange joints, an attached lead) light
//            with it but are counted apart. A lit instance that other parts cover gets a dashed marker box and is
//            named 'hidden' in the readout and its chip (found by probing where it is drawn).
//   dimmed   everything else while a part number is selected: every line steps down one tone, red faces and lines fade
//            toward the card; items stay opaque, so the painter's order still holds. The step is eased: the tones are
//            registered custom properties (@property) that transition on the view's <svg> and its hatch patterns, and
//            reduced motion makes it instant. 'Missing only' in the panel lights every missing item the same way.
// The page script (SCRIPT) reads the embedded data (DATA: parts, drawn items, views), wires the panel (one Tab stop for
// the list, arrows inside it; the readout block after the list beside the drawing, above it in one column), the figure
// (hover names the instance, click / tap selects its part number), the URL hash (#view=rear&pn=..&id=..), zoom and pan
// (wheel, pinch, drag, + - 0 from anywhere outside a text field, the arrow keys in the drawing, buttons; quick presses
// add up), the stage height (the active view's, eased), and exposes window.poc1Figure for checks.

import * as k from "../../vendor/anatomy/kit/iso-kit.mjs";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* ------------------------------------------------------------------ markup size */

// The kit writes absolute M/L/Z paths at 0.1 viewBox px. minifyPaths rewrites each d as relative moves in hundredths of
// a viewBox px (exact: every point lands where it was; no drift, since the deltas are taken between rounded absolute
// points) and drops zero-length segments after a subpath's first (a lone 'M p L p', a dot, is kept). About 50% smaller.
const hund = (h) => {
  const a = Math.abs(h);
  let t = a % 100 === 0 ? String(a / 100) : (a / 100).toFixed(a % 10 === 0 ? 1 : 2);
  if (t.startsWith("0.")) t = t.slice(1);
  return (h < 0 ? "-" : "") + t;
};
export function minifyD(d) {
  if (/[^MLZ0-9.\-\s,]/.test(d)) return d; // anything but absolute M/L/Z: leave it
  const toks = d.match(/[MLZ]|-?(?:\d+\.?\d*|\.\d+)/g);
  if (!toks) return d;
  const out = [];
  let prev = null; // the last token written, when it was a number
  const cmd = (c) => {
    out.push(c);
    prev = null;
  };
  const num = (s) => {
    if (prev !== null && !s.startsWith("-") && !(s.startsWith(".") && prev.includes("."))) out.push(" ");
    out.push(s);
    prev = s;
  };
  let cx = 0, cy = 0, sx = 0, sy = 0, mode = "", segs = 0, first = true, i = 0;
  while (i < toks.length) {
    const t = toks[i++];
    if (t === "Z") {
      cmd("z");
      cx = sx;
      cy = sy;
      mode = "z";
      continue;
    }
    let firstPair = true;
    while (i + 1 < toks.length && !/[MLZ]/.test(toks[i])) {
      const x = Math.round(Number(toks[i]) * 100);
      const y = Math.round(Number(toks[i + 1]) * 100);
      i += 2;
      if (t === "M" && firstPair) {
        if (first) {
          cmd("M");
          num(hund(x));
          num(hund(y));
          first = false;
        } else {
          cmd("m");
          num(hund(x - cx));
          num(hund(y - cy));
        }
        sx = x;
        sy = y;
        mode = "m";
        segs = 0;
      } else {
        if (x === cx && y === cy && segs > 0) continue; // a zero-length segment inside a subpath draws nothing
        if (mode !== "l") cmd("l");
        num(hund(x - cx));
        num(hund(y - cy));
        mode = "l";
        segs++;
      }
      cx = x;
      cy = y;
      firstPair = false;
    }
  }
  return out.join("");
}
// minify every path, and drop the painter's-item attributes the page reads from DATA instead (pn, kind, role)
export function slimBody(body) {
  return body.replace(/ d="([^"]*)"/g, (m, d) => ` d="${minifyD(d)}"`).replace(/ data-(?:pn|kind|role)="[^"]*"/g, "");
}

/* ------------------------------------------------------------------ style */

// Registered tones: the dim step eases because these are typed colours that transition on the view's <svg> (lines and
// red faces) and on the hatch patterns' <svg> (red hatch). Their initial values are the dark theme's; the page always
// sets them from the theme.
const REGISTERED = [
  ["--anatomy-hi", "#d4d4d4"],
  ["--anatomy-mid", "#6a6a6a"],
  ["--anatomy-lo", "#3e3e3e"],
  ["--anatomy-faint", "#2a2a2a"],
  ["--anatomy-dot", "#e6e6e6"],
  ["--pcr-line", "#e0585c"],
  ["--pcr-mid", "#b0464a"],
  ["--pcr-lo", "#6e2c30"],
  ["--pcr-paper", "#3a1519"],
  ["--pcr-face", "#5a2026"],
  ["--pcr-top", "#8a343a"],
  ["--pch-0", "#4a1a1e"],
  ["--pch-1", "#5a2026"],
  ["--pch-2", "#6a262c"],
  ["--pch-3", "#7a2c33"],
  ["--pch-t", "#8a343a"],
  ["--pch-s", "#ff8a8a"],
];
const PROPS = REGISTERED.map(([name, v]) => `@property ${name}{syntax:"<color>";inherits:true;initial-value:${v}}`).join("") + `@property --pch-o{syntax:"<number>";inherits:true;initial-value:.25}`;
const EASE = ".42s var(--anatomy-ease)";
const LINE_T = ["--anatomy-hi", "--anatomy-mid", "--anatomy-lo", "--anatomy-faint", "--anatomy-dot", "--pcr-line", "--pcr-mid", "--pcr-lo", "--pcr-paper", "--pcr-face", "--pcr-top"].map((p) => `${p} ${EASE}`).join(",");
const HATCH_T = ["--pch-0", "--pch-1", "--pch-2", "--pch-3", "--pch-t", "--pch-s", "--pch-o"].map((p) => `${p} ${EASE}`).join(",");

export const PAGE_CSS = `${PROPS}
.iso{
  --pc-red-paper:#3a1519;--pc-red-face:#5a2026;--pc-red-top:#8a343a;
  --pc-red-0:#4a1a1e;--pc-red-1:#5a2026;--pc-red-2:#6a262c;--pc-red-3:#7a2c33;
  --pc-red-line:#e0585c;--pc-red-mid:#b0464a;--pc-red-lo:#6e2c30;--pc-red-hatch:#ff8a8a;--pc-red-hatch-o:.25;--pc-red-hatch-dim:.22;--pc-red-hatch-lit:.6;
  --pc-red-text:var(--anatomy-red);--pc-muted:#8a8a8a;
  --pc-ring:#ffffff14;--pc-hover:#ffffff0a;--pc-on:#ffffff12;
}
.iso[data-theme="light"]{
  --pc-red-paper:#fdecec;--pc-red-face:#fff3f3;--pc-red-top:#fff6f6;
  --pc-red-0:#f4c9ca;--pc-red-1:#f7d5d6;--pc-red-2:#f9e0e0;--pc-red-3:#fbe9e9;
  --pc-red-line:#c0282e;--pc-red-mid:#d9686c;--pc-red-lo:#eaa3a5;--pc-red-hatch:#c0282e;--pc-red-hatch-o:.55;--pc-red-hatch-dim:.22;--pc-red-hatch-lit:.7;
  --pc-red-text:#c0282e;--pc-muted:#6e6e72;
  --pc-ring:#0000001a;--pc-hover:#0000000a;--pc-on:#0000000f;
}
.pc-page{width:min(1560px,100% - 32px);margin:40px auto 72px}
.pc-layout{display:grid;grid-template-columns:minmax(0,1fr) 372px;gap:20px;align-items:stretch}
.pc-figure{margin:0;container:pcfig/inline-size}
.pc-side{position:relative;min-width:0}
/* the plate: base tones copied once, so the dim step can refer to the undimmed ones */
.pc-plate{--pc-hi:var(--anatomy-hi);--pc-mid:var(--anatomy-mid);--pc-lo:var(--anatomy-lo);--pc-faint:var(--anatomy-faint);padding:56px 24px 54px}
.pc-stage{position:relative;display:grid;align-items:center;overflow:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;outline:none;border-radius:2px;transition:height .32s var(--anatomy-ease)}
.pc-stage:focus-visible{outline:1px solid var(--anatomy-muted);outline-offset:6px}
.pc-stage.is-zoomed{touch-action:none;cursor:grab}
.pc-stage.is-panning{cursor:grabbing}
.pc-view{grid-area:1/1;min-width:0}
.pc-view[hidden]{display:none}
.pc-svg{overflow:hidden;--anatomy-weight:var(--pc-weight,.6px);--pcr-line:var(--pc-red-line);--pcr-mid:var(--pc-red-mid);--pcr-lo:var(--pc-red-lo);--pcr-paper:var(--pc-red-paper);--pcr-face:var(--pc-red-face);--pcr-top:var(--pc-red-top);transition:${LINE_T},${HATCH_T}}
.pc-svg,.pc-defs{--pch-0:var(--pc-red-0);--pch-1:var(--pc-red-1);--pch-2:var(--pc-red-2);--pch-3:var(--pc-red-3);--pch-t:var(--pc-red-top);--pch-s:var(--pc-red-hatch);--pch-o:var(--pc-red-hatch-o)}
.pc-defs{position:absolute;width:0;height:0;overflow:hidden;transition:${HATCH_T}}
/* red: missing. Faces carry the red tones with a 45-degree hatch (the second cue), cables are solid red tubes with a
   dashed centre stripe (the hatch is too coarse for a thin tube), vent slots are knocked out of the hatch */
.it.is-red{
  --anatomy-paper:var(--pcr-paper);--anatomy-face:var(--pcr-face);--anatomy-top:var(--pcr-top);
  --anatomy-shade-0:var(--pch-0);--anatomy-shade-1:var(--pch-1);--anatomy-shade-2:var(--pch-2);--anatomy-shade-3:var(--pch-3);
  --anatomy-hi:var(--pcr-line);--anatomy-mid:var(--pcr-line);--anatomy-lo:var(--pcr-mid);--anatomy-faint:var(--pcr-lo);--anatomy-dot:var(--pcr-line);
}
.it.is-red .iso-shade[data-shade="0"]{fill:url(#pc-h0)}
.it.is-red .iso-shade[data-shade="1"]{fill:url(#pc-h1)}
.it.is-red .iso-shade[data-shade="2"]{fill:url(#pc-h2)}
.it.is-red .iso-shade[data-shade="3"]{fill:url(#pc-h3)}
.it.is-red .iso-top{fill:url(#pc-ht)}
.it.is-red .pc-knock>.iso-line{fill:var(--anatomy-paper)}
.pc-dash{fill:none;stroke:var(--pcr-line);stroke-width:calc(var(--anatomy-weight) * 1.5);stroke-dasharray:2.6 3.4;stroke-linecap:butt;pointer-events:none}
/* lit: the selected part number (the single lit accent) */
.it.is-lit{--anatomy-hi:var(--anatomy-lit);--anatomy-mid:var(--pc-hi);--anatomy-lo:var(--pc-mid);--anatomy-faint:var(--pc-lo);--anatomy-dot:var(--anatomy-lit)}
.it.is-lit .iso-top,.it.is-lit .tb-shine{fill:var(--anatomy-lit-top)}
.it.is-lit .iso-shade,.it.is-lit .tb-body,.it.is-lit .tb-shade{fill:var(--anatomy-lit-shade)}
.it.is-lit [data-seamless]>.iso-shade{stroke:var(--anatomy-lit-shade)}
.it.is-lit [data-seamless]>.iso-top{stroke:var(--anatomy-lit-top)}
/* a selected red instance keeps its status: the brighter hatch, red tube tones and stripe, and a red inner line */
.it.is-red.is-lit{--anatomy-paper:var(--pc-red-paper);--anatomy-hi:var(--anatomy-lit);--anatomy-mid:var(--pc-red-line);--anatomy-lo:var(--pc-red-line);--anatomy-faint:var(--pc-red-mid);--anatomy-dot:var(--anatomy-lit)}
.it.is-red.is-lit .iso-shade[data-shade="0"]{fill:url(#pc-l0)}
.it.is-red.is-lit .iso-shade[data-shade="1"]{fill:url(#pc-l1)}
.it.is-red.is-lit .iso-shade[data-shade="2"]{fill:url(#pc-l2)}
.it.is-red.is-lit .iso-shade[data-shade="3"]{fill:url(#pc-l3)}
.it.is-red.is-lit .iso-top{fill:url(#pc-lt)}
.it.is-red.is-lit .tb-body{fill:var(--pc-red-2)}
.it.is-red.is-lit .tb-shade{fill:var(--pc-red-0)}
.it.is-red.is-lit .tb-shine{fill:var(--pc-red-top)}
.it.is-red.is-lit .pc-dash{stroke:var(--pc-red-line)}
.it.is-red.is-lit [data-seamless]>.iso-shade,.it.is-red.is-lit [data-seamless]>.iso-top{stroke:var(--pc-red-2)}
/* dimmed: everything else while a part number is selected (one tone down, eased) */
.pc-stage[data-focus] .pc-svg{--anatomy-hi:var(--pc-mid);--anatomy-mid:var(--pc-lo);--anatomy-lo:var(--pc-faint);--anatomy-dot:var(--pc-lo);
  --pcr-line:color-mix(in srgb,var(--pc-red-line) 42%,var(--anatomy-card));--pcr-mid:color-mix(in srgb,var(--pc-red-mid) 36%,var(--anatomy-card));--pcr-lo:color-mix(in srgb,var(--pc-red-lo) 40%,var(--anatomy-card));
  --pcr-paper:color-mix(in srgb,var(--pc-red-paper) 40%,var(--anatomy-card));--pcr-face:color-mix(in srgb,var(--pc-red-face) 40%,var(--anatomy-card));--pcr-top:color-mix(in srgb,var(--pc-red-top) 40%,var(--anatomy-card))}
.pc-stage[data-focus] .pc-svg,.pc-stage[data-focus] .pc-defs{--pch-0:color-mix(in srgb,var(--pc-red-0) 40%,var(--anatomy-card));--pch-1:color-mix(in srgb,var(--pc-red-1) 40%,var(--anatomy-card));--pch-2:color-mix(in srgb,var(--pc-red-2) 40%,var(--anatomy-card));--pch-3:color-mix(in srgb,var(--pc-red-3) 40%,var(--anatomy-card));--pch-t:color-mix(in srgb,var(--pc-red-top) 40%,var(--anatomy-card));--pch-o:var(--pc-red-hatch-dim)}
.pc-instant .pc-svg,.pc-instant .pc-defs,.pc-instant .pc-stage{transition:none!important}
@media (prefers-reduced-motion:reduce){.pc-svg,.pc-defs,.pc-stage{transition:none!important}}
/* a lit instance that other parts cover: a marker over where it is (the readout says 'hidden') */
.pc-marks{position:absolute;inset:0;pointer-events:none;overflow:visible}
.pc-mark{fill:none;stroke:var(--anatomy-lit);stroke-width:1.2;stroke-dasharray:3 3;vector-effect:non-scaling-stroke}
/* corners and controls. The readout never runs under the hint: its width is the plate's less the hint's (measured,
   --pc-hint-w); on a narrow plate (container pcfig) the corners stack and the bar moves under the title */
.pc-plate .iso-plate-corner[data-corner="readout"]{max-width:calc(100% - var(--pc-hint-w,360px) - 64px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pc-plate [data-hint-touch]{display:none}
@media (hover:none) and (pointer:coarse){.pc-plate [data-hint-mouse]{display:none}.pc-plate [data-hint-touch]{display:inline}}
.pc-bar{position:absolute;top:12px;left:64px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;z-index:2}
.pc-sep{width:1px;height:14px;background:var(--anatomy-faint);margin:0 4px}
.pc-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:26px;height:24px;padding:0 9px;border:0;border-radius:999px;background:transparent;color:var(--anatomy-text);font:10px/1 var(--anatomy-mono);letter-spacing:.1em;text-transform:uppercase;cursor:pointer;box-shadow:inset 0 0 0 1px var(--pc-ring);transition:color .16s var(--anatomy-ease),background .16s var(--anatomy-ease)}
.pc-btn:hover{color:var(--anatomy-strong);background:var(--pc-hover)}
.pc-btn[aria-pressed="true"]{color:var(--anatomy-strong);background:var(--pc-on);box-shadow:inset 0 0 0 1px var(--anatomy-mid)}
.pc-btn:focus-visible,.pc-row:focus-visible,.pc-chip:focus-visible,.pc-filter input:focus-visible+span,.pc-search input:focus-visible{outline:1px solid var(--anatomy-muted);outline-offset:2px}
.pc-btn[data-zoom]{padding:0;width:24px;font-size:13px;letter-spacing:0}
.pc-btn[data-zoom="reset"]{width:auto;padding:0 8px;font-size:10px}
.pc-zl{min-width:38px;color:var(--pc-muted);font:10px/1 var(--anatomy-mono);font-variant-numeric:tabular-nums;text-align:right}
.pc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@container pcfig (max-width:700px){
  .pc-plate{padding-top:84px}
  .pc-bar{top:40px;left:12px;right:12px}
  .pc-plate .iso-plate-corner[data-corner="title"]{top:0;right:0}
}
@container pcfig (max-width:1000px){
  .pc-plate{padding-bottom:78px}
  .pc-plate .iso-plate-corner[data-corner="hint"]{bottom:22px}
  .pc-plate .iso-plate-corner[data-corner="readout"]{max-width:calc(100% - 24px);bottom:0}
}
/* legend and caption (body text, not muted: they carry the key and the rule) */
.pc-legend,.pc-cap{color:var(--anatomy-text)}
.pc-legend .iso-keys{gap:6px 20px}
.pc-swatch{width:22px;height:14px;flex:none}
.pc-cap{display:grid;gap:6px}
.pc-cap p{margin:0}
.pc-cap [data-for][hidden]{display:none}
/* the panel */
.pc-panel{position:absolute;inset:0;display:flex;flex-direction:column;min-height:0;background:var(--anatomy-card);box-shadow:0 0 0 1px var(--anatomy-mid);color:var(--anatomy-text);font-size:13px;line-height:1.45}
.pc-head{padding:16px 16px 12px;border-bottom:1px solid var(--anatomy-faint)}
.pc-h{margin:0;color:var(--pc-muted);font:10.5px/1 var(--anatomy-mono);letter-spacing:.1em;text-transform:uppercase}
.pc-sum{margin:8px 0 0;color:var(--anatomy-text)}
.pc-sum b,.pc-red,.pc-d-facts dd.pc-red{color:var(--pc-red-text);font-weight:600}
.pc-tools{display:flex;align-items:center;gap:10px;margin-top:12px}
.pc-search{flex:1;min-width:0}
.pc-search input{width:100%;height:30px;padding:0 10px;border:0;border-radius:6px;background:var(--anatomy-page);color:var(--anatomy-strong);font:12.5px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:inset 0 0 0 1px var(--pc-ring);outline:none}
.pc-search input::placeholder{color:var(--pc-muted)}
.pc-filter{display:inline-flex;align-items:center;gap:7px;color:var(--anatomy-text);font-size:12px;white-space:nowrap;cursor:pointer;user-select:none}
.pc-filter input{position:absolute;opacity:0;width:1px;height:1px}
.pc-filter span{display:inline-block;width:14px;height:14px;border-radius:3px;box-shadow:inset 0 0 0 1px var(--anatomy-mid);position:relative}
.pc-filter input:checked+span{background:var(--pc-red-text);box-shadow:none}
.pc-filter input:checked+span::after{content:"";position:absolute;left:4.5px;top:1.5px;width:3.5px;height:7.5px;border:solid var(--anatomy-card);border-width:0 1.6px 1.6px 0;transform:rotate(45deg)}
.pc-count{margin:8px 0 0;color:var(--pc-muted);font:10.5px/1.2 var(--anatomy-mono)}
.pc-detail{max-height:48%;overflow:auto;overscroll-behavior:contain;padding:12px 16px 14px;border-top:1px solid var(--anatomy-mid)}
.pc-detail:empty{display:none}
.pc-d-pn{margin:0;color:var(--anatomy-strong);font:600 14px/1.3 var(--anatomy-mono);word-break:break-word}
.pc-d-item{margin:3px 0 8px;color:var(--anatomy-text)}
.pc-d-facts{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:0}
.pc-d-facts dt{color:var(--pc-muted);font:10.5px/1.6 var(--anatomy-mono);letter-spacing:.04em;text-transform:uppercase}
.pc-d-facts dd{margin:0;color:var(--anatomy-strong);font-variant-numeric:tabular-nums;min-width:0;overflow-wrap:anywhere}
.pc-d-facts small{display:block;color:var(--anatomy-text);font-size:11.5px;line-height:1.35}
.pc-d-note{margin:8px 0 0;color:var(--anatomy-text)}
.pc-d-act{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.pc-d-ids{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.pc-d-sub{margin:10px 0 0;color:var(--pc-muted);font:10.5px/1.2 var(--anatomy-mono);letter-spacing:.06em;text-transform:uppercase}
.pc-chip{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border:0;border-radius:999px;background:transparent;color:var(--anatomy-text);font:11px/1 var(--anatomy-mono);cursor:pointer;box-shadow:inset 0 0 0 1px var(--pc-ring)}
.pc-chip:hover{color:var(--anatomy-strong);background:var(--pc-hover)}
.pc-chip[aria-current="true"]{color:var(--anatomy-strong);box-shadow:inset 0 0 0 1px var(--anatomy-hi)}
.pc-chip.is-red::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--pc-red-text)}
.pc-chip .pc-hid{color:var(--pc-muted);font-size:9.5px;letter-spacing:.04em;text-transform:uppercase}
.pc-cols{display:flex;justify-content:space-between;padding:8px 16px 6px;color:var(--pc-muted);font:10px/1 var(--anatomy-mono);letter-spacing:.06em;text-transform:uppercase;border-bottom:1px solid var(--anatomy-faint)}
.pc-cols span:last-child{display:grid;grid-template-columns:repeat(3,46px);text-align:right}
.pc-list{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 0 12px}
.pc-group[hidden],.pc-row[hidden]{display:none}
.pc-gh{position:sticky;top:0;z-index:1;margin:0;padding:10px 16px 6px;background:var(--anatomy-card);color:var(--pc-muted);font:10px/1 var(--anatomy-mono);letter-spacing:.1em;text-transform:uppercase}
.pc-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 10px;width:100%;padding:7px 16px;border:0;background:transparent;color:inherit;text-align:left;font:inherit;cursor:pointer;transition:background .16s var(--anatomy-ease)}
.pc-row:hover{background:var(--pc-hover)}
.pc-row[aria-pressed="true"]{background:var(--pc-on);box-shadow:inset 2px 0 0 var(--anatomy-lit)}
.pc-pn{color:var(--anatomy-strong);font:12px/1.35 var(--anatomy-mono);overflow-wrap:anywhere}
.pc-nums{display:grid;grid-template-columns:repeat(3,46px);text-align:right;font:12px/1.35 var(--anatomy-mono);font-variant-numeric:tabular-nums;color:var(--anatomy-text)}
.pc-nums .pc-red{font-weight:600}
.pc-nums .pc-zero{color:var(--pc-muted)}
.pc-it{grid-column:1/-1;color:var(--anatomy-text);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pc-tags{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px 8px;margin-top:2px}
.pc-tags:empty{display:none}
.pc-tag{display:inline-flex;align-items:center;height:16px;padding:0 6px;border-radius:999px;color:var(--anatomy-text);font:9.5px/1 var(--anatomy-mono);letter-spacing:.06em;text-transform:uppercase;box-shadow:inset 0 0 0 1px var(--pc-ring)}
.pc-cpn{color:var(--anatomy-text);font:10.5px/16px var(--anatomy-mono)}
.pc-empty{padding:16px;color:var(--anatomy-text)}
@media (max-width:900px){
  .pc-layout{grid-template-columns:minmax(0,1fr)}
  .pc-panel{position:static}
  .pc-list{max-height:72vh}
  .pc-detail{max-height:none;border-top:0;border-bottom:1px solid var(--anatomy-faint)}
}
@media (max-width:640px){
  .pc-page{width:calc(100% - 24px);margin:12px auto 48px}
  .pc-plate{padding:84px 10px 78px}
  .pc-zl{display:none}
  .pc-plate [data-hint-mouse]{display:none}.pc-plate [data-hint-touch]{display:inline}
  .pc-sep{display:none}
}
`;

/* ------------------------------------------------------------------ hatch patterns (one set for the page) */

// pc-h*: the red hatch (eases toward the card while something else is selected); pc-l*: a selected red instance's
// brighter hatch; pc-k: the legend key's own hatch (static, coarser stripes so the key shows its cue at legend size,
// and it does not follow the dim step). Pattern tiles are 4 viewBox px; the page scales them by 1/zoom so they stay
// 4 px on screen.
const pat = (id, base, op, { size = 4, stripe = 1.1, colour = "--pch-s" } = {}) => `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${size}" height="${size}" style="fill:var(${base})"/><rect width="${stripe}" height="${size}" style="fill:var(${colour});fill-opacity:var(${op})"/></pattern>`;
const DEFS = `<svg class="pc-defs" aria-hidden="true" focusable="false"><defs>${["0", "1", "2", "3", "t"].map((s) => pat(`pc-h${s}`, `--pch-${s}`, "--pch-o")).join("")}${["0", "1", "2", "3"].map((s) => pat(`pc-l${s}`, `--pc-red-${s}`, "--pc-red-hatch-lit", { colour: "--pc-red-hatch" })).join("")}${pat("pc-lt", "--pc-red-top", "--pc-red-hatch-lit", { colour: "--pc-red-hatch" })}</defs></svg>`;
const KEYDEFS = `<svg class="pc-defs pc-keydefs" aria-hidden="true" focusable="false"><defs>${pat("pc-k", "--pc-red-2", "--pc-red-hatch-lit", { size: 4, stripe: 2, colour: "--pc-red-hatch" })}</defs></svg>`;

// legend swatches: normal (the kit's raised key), selected (lit), missing (red outline over the hatch)
const SWATCH = {
  normal: `<svg class="iso-swatch" data-mark="raised" viewBox="0 0 16 10" aria-hidden="true"><path d="M2 4.5 8 1.5 14 4.5 14 6 8 9 2 6Z"/><path class="iso-swatch-crease" d="M2 4.5 8 7.5 14 4.5"/></svg>`,
  lit: `<svg class="iso-swatch" data-mark="lit" viewBox="0 0 16 10" aria-hidden="true"><path d="M2 4.5 8 1.5 14 4.5 14 6 8 9 2 6Z"/><path class="iso-swatch-crease" d="M2 4.5 8 7.5 14 4.5"/></svg>`,
  red: `<svg class="pc-swatch" viewBox="0 0 22 14" aria-hidden="true"><path d="M2 6.2 11 1.6 20 6.2 20 8 11 12.6 2 8Z" style="fill:url(#pc-k);stroke:var(--pc-red-line);stroke-width:1.2;vector-effect:non-scaling-stroke;stroke-linejoin:round"/><path d="M2 6.2 11 10.8 20 6.2" style="fill:none;stroke:var(--pc-red-line);stroke-width:1.2;vector-effect:non-scaling-stroke"/></svg>`,
};

/* ------------------------------------------------------------------ numbers */

const trim = (v) => (v == null || Number.isNaN(v) ? "?" : String(Math.round(v * 100) / 100));
const qty = (v, unit) => (unit && unit !== "pcs" ? `${trim(v)} ${unit}` : trim(v));

/* ------------------------------------------------------------------ the page */

// views: [{ key, fig, title, caption, width, height, body, ids: [drawn model ids] }]
// data: { dates: { scene, parts, stock }, inputs }
export function pageOf({ theme, M, views, data }) {
  const drawnAny = new Set(views.flatMap((v) => v.ids));
  const byId = new Map(M.items.map((i) => [i.id, i]));
  // the page's data: parts in parts-list order, the drawn items (what selecting and naming need), the views
  const parts = M.parts.map((p) => ({
    k: p.key,
    pn: p.pn,
    g: p.group,
    it: p.item,
    mk: p.maker,
    u: p.unit,
    nd: p.needed,
    sp: p.spares,
    st: p.in_stock,
    ms: p.short,
    dr: p.drawn,
    dm: p.drawn_m ?? null,
    red: p.missing,
    nr: p.not_drawn,
    why: p.not_drawn_why || "",
    cp: p.ceragon_pn || "",
    nh: p.needed_how,
    sh: p.in_stock_how,
    ss: p.status,
    ln: p.lines,
    // what is not drawn of a part that is drawn: its spares beyond those drawn, and lines never drawn (kit pads, ...)
    xs: Math.max(0, (p.expect?.spares ?? 0) - (p.spares_drawn ?? 0)),
    xl: (p.expect?.excluded ?? []).map((x) => ({ n: x.n, why: x.why, line: x.line })),
  }));
  const items = {};
  for (const id of drawnAny) {
    const it = byId.get(id);
    if (!it) continue;
    items[id] = {
      p: it.pn ?? null,
      s: it.select ?? [],
      r: it.missing ? 1 : 0,
      t: it.type,
      o: it.role,
      f: it.follows ?? null,
      a: it.type === "pad" ? it.hints?.parent ?? null : null,
      n: it.title || it.label || "",
      why: it.reason || "",
    };
  }
  const DATA = {
    parts,
    items,
    views: views.map((v) => ({ key: v.key, fig: v.fig, title: v.title, w: v.width, h: v.height, ids: v.ids })),
    dates: data.dates,
  };

  // the panel rows, grouped by the parts list's group (in its order)
  const groups = [];
  for (const p of parts) {
    let g = groups.find((x) => x.name === p.g);
    if (!g) groups.push((g = { name: p.g, rows: [] }));
    g.rows.push(p);
  }
  const row = (p) => {
    const missing = p.ms > 1e-9;
    const searchText = [p.k, p.pn, p.it, p.cp, p.mk].join(" ").toLowerCase();
    const partly = !p.nr && p.u === "pcs" && p.dr < p.nd - 1e-9 ? p.nd - p.dr : 0;
    const partlyWhy = [p.xs ? `${trim(p.xs)} spare${p.xs > 1 ? "s" : ""}` : "", ...p.xl.map((x) => `${trim(x.n)} on line ${x.line}: ${x.why}`)].filter(Boolean).join("; ");
    const tags = `${p.nr ? `<span class="pc-tag" title="${esc(p.why)}">not drawn</span>` : ""}${partly ? `<span class="pc-tag" title="${esc(partlyWhy)}">${esc(trim(partly))} not drawn</span>` : ""}${p.cp ? `<span class="pc-cpn">Ceragon ${esc(p.cp)}</span>` : ""}`;
    const n = (v, cls = "") => `<span class="${v > 1e-9 ? cls : "pc-zero"}">${esc(trim(v))}</span>`;
    return `<button type="button" class="pc-row" tabindex="-1" data-key="${esc(p.k)}" data-s="${esc(searchText)}"${missing ? " data-short" : ""}${p.nr ? " data-nd" : ""} aria-pressed="false"><span class="pc-pn">${esc(p.pn)}${p.k !== p.pn ? ` <span class="pc-cpn">${esc(p.k.slice(p.pn.length).replace(/^\s*·\s*/, "· "))}</span>` : ""}</span><span class="pc-nums" aria-label="needed ${esc(qty(p.nd, p.u))}, in stock ${esc(qty(p.st, p.u))}, missing ${esc(qty(p.ms, p.u))}">${n(p.nd)}${n(p.st)}${n(p.ms, "pc-red")}</span><span class="pc-it" title="${esc(p.it)}">${esc(p.it)}${p.u && p.u !== "pcs" ? ` · ${esc(p.u)}` : ""}</span><span class="pc-tags">${tags}</span></button>`;
  };
  const list = groups.map((g) => `<section class="pc-group" data-group="${esc(g.name)}"><h3 class="pc-gh">${esc(g.name)} <span data-gn>${g.rows.length}</span></h3>${g.rows.map(row).join("")}</section>`).join("");

  const nMissing = parts.filter((p) => p.ms > 1e-9).length;
  const first = views[0];
  const svgOf = (v) => k.figureSvg({ width: v.width, height: v.height, label: v.label, className: "pc-svg", body: slimBody(v.body) });

  const corners = `<div class="iso-plate-corners" aria-hidden="true"><span class="iso-plate-corner" data-corner="fig" data-fig>${esc(first.fig)}</span><span class="iso-plate-corner" data-corner="title" data-title>${esc(first.title)}</span><span class="iso-plate-corner" data-corner="hint"><span data-hint-mouse>click a part · F R view · wheel zoom · drag pan</span><span data-hint-touch>tap a part · pinch zoom</span></span><span class="iso-plate-corner" data-corner="readout" data-readout></span></div>`;
  const bar = `<div class="pc-bar">${views.map((v, i) => `<button type="button" class="pc-btn" data-view-btn="${v.key}" aria-pressed="${i === 0}" aria-keyshortcuts="${v.key[0].toUpperCase()}" title="${esc(v.fig)}: ${esc(v.title)} (key ${v.key[0].toUpperCase()})">${esc(v.key)}</button>`).join("")}<span class="pc-sep" aria-hidden="true"></span><button type="button" class="pc-btn" data-zoom="out" aria-label="Zoom out" title="Zoom out (-)">&minus;</button><button type="button" class="pc-btn" data-zoom="in" aria-label="Zoom in" title="Zoom in (+)">+</button><button type="button" class="pc-btn" data-zoom="reset" aria-label="Reset zoom" title="Reset zoom (0)">1:1</button><span class="pc-zl" data-zoom-level aria-hidden="true">1.0×</span><span class="pc-sep" aria-hidden="true"></span><button type="button" class="pc-btn" data-theme-btn aria-label="Switch theme">${theme === "light" ? "dark" : "light"}</button></div>`;
  const stageLabel = "The PoC 1 bench drawing. Click or tap a part to select its part number; F and R switch between the front and rear views; plus, minus and 0 zoom; the arrow keys pan when zoomed in; Escape clears the selection.";
  // the stage takes the active view's aspect (eased when the view changes; the first view's at load)
  const stage = `<div class="iso-stage pc-stage" tabindex="0" role="group" aria-label="${esc(stageLabel)}" style="aspect-ratio:${first.width}/${first.height}">${DEFS}${views.map((v, i) => `<div class="pc-view" data-view="${v.key}"${i ? " hidden" : ""}>${svgOf(v)}</div>`).join("")}<svg class="pc-marks" aria-hidden="true" focusable="false" data-marks></svg></div><div class="pc-sr" aria-live="polite" data-live></div>`;
  const keys = `<span class="iso-keys"><span class="iso-key">${SWATCH.normal}In stock (or lab property): drawn normally</span><span class="iso-key">${SWATCH.lit}Selected part number: lit, the rest dims</span><span class="iso-key">${SWATCH.red}Missing: red with a hatch (cables: a dashed stripe)</span></span>`;
  const caps = views.map((v, i) => `<p data-for="${v.key}"${i ? " hidden" : ""}>${esc(v.caption)}</p>`).join("");
  const rule = `<p>${esc(data.rule)}</p><p>${esc(data.dateLine)}</p>`;
  const figure = `<figure class="iso-figure pc-figure"><div class="iso-plate pc-plate">${corners}${bar}${stage}</div><figcaption class="iso-legend pc-legend">${KEYDEFS}${keys}<span class="iso-caption pc-cap">${caps}${rule}</span></figcaption></figure>`;

  const panel = `<div class="pc-side"><aside class="pc-panel" aria-label="Part numbers"><div class="pc-head"><h2 class="pc-h">Part numbers</h2><p class="pc-sum" data-sum><b>${nMissing}</b> of ${parts.length} part numbers missing · <b data-sum-red></b> drawn items red</p><div class="pc-tools"><label class="pc-search"><span class="pc-sr">Search part numbers</span><input type="search" placeholder="Part number, item or Ceragon P/N" autocomplete="off" spellcheck="false" data-search aria-keyshortcuts="/"></label><label class="pc-filter"><input type="checkbox" data-missing-only><span aria-hidden="true"></span>missing only</label></div><p class="pc-count" data-count></p></div><div class="pc-cols" aria-hidden="true"><span>part number · item</span><span><span>need</span><span>stock</span><span>miss</span></span></div><div class="pc-list" data-list role="group" aria-label="Part numbers: arrow keys move, Enter selects">${list}<p class="pc-empty" data-empty hidden>No part number matches.</p></div><div class="pc-detail" data-detail aria-live="off"></div></aside></div>`;

  const body = `<div class="pc-layout">${figure}${panel}</div><script type="application/json" id="pc-data">${JSON.stringify(DATA).replace(/</g, "\\u003c")}</script>`;
  const html = k.pageHtml({ title: data.title, theme, body, script: SCRIPT, width: 1560 });
  return html.replace("</style>", `${PAGE_CSS}</style>`).replace('<main class="iso-page">', '<main class="iso-page pc-page">');
}

/* ------------------------------------------------------------------ the live script */

const SCRIPT = String.raw`
const D = JSON.parse(document.getElementById("pc-data").textContent);
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const narrowMq = matchMedia("(max-width: 900px)");
const plate = $(".pc-plate"), stage = $(".pc-stage"), readout = $("[data-readout]", plate), live = $("[data-live]"), marks = $("[data-marks]", stage);
const hint = $('[data-corner="hint"]', plate);
const figEl = $("[data-fig]", plate), titleEl = $("[data-title]", plate), zoomLevel = $("[data-zoom-level]", plate);
const panel = $(".pc-panel"), head = $(".pc-head", panel), cols = $(".pc-cols", panel), list = $("[data-list]", panel), detail = $("[data-detail]", panel);
const search = $("[data-search]", panel), missingOnly = $("[data-missing-only]", panel), countEl = $("[data-count]", panel), sumRed = $("[data-sum-red]", panel);
const rows = $$(".pc-row", list), groups = $$(".pc-group", list), emptyEl = $("[data-empty]", list);
const defs = $(".pc-defs", stage), patterns = $$("pattern", defs);

const parts = new Map(D.parts.map((p) => [p.k, p]));
const items = new Map(Object.entries(D.items));
const keyIds = new Map();
for (const [id, it] of items) for (const s of it.s) (keyIds.get(s) || keyIds.set(s, []).get(s)).push(id);
const natural = (a, b) => a.localeCompare(b, "en", { numeric: true });
for (const ids of keyIds.values()) ids.sort(natural);
const rowOf = new Map(rows.map((r) => [r.dataset.key, r]));
const V = {};
for (const v of D.views) {
  const el = $('.pc-view[data-view="' + v.key + '"]', stage);
  V[v.key] = { ...v, el, svg: $("svg", el), drawn: new Set(v.ids), index: null, vb: [0, 0, v.w, v.h], target: null, anim: 0 };
}
const viewKeys = D.views.map((v) => v.key);
const unit = (p) => (p.u && p.u !== "pcs" ? " " + p.u : "");
const num = (v) => (v == null ? "?" : String(Math.round(v * 100) / 100));
const qty = (v, p) => num(v) + unit(p);
const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");

let view = viewKeys[0], sel = null, inst = null, lit = [], hoverId = null, showMissing = false;
let hidden = new Map(); // lit instance id -> the item that covers it (or "")

/* ---- per-view index: model id -> its painter's items ---- */
function indexOf(key) {
  const v = V[key];
  if (!v.index) {
    v.index = new Map();
    for (const g of v.el.querySelectorAll(".it[data-id]")) (v.index.get(g.dataset.id) || v.index.set(g.dataset.id, []).get(g.dataset.id)).push(g);
  }
  return v.index;
}
const redIn = (key) => [...V[key].drawn].filter((id) => items.get(id)?.r).length;
// every instance a part number lights: its own (role part) and the items that come with them (role included)
const litIds = (key, k) => (k ? keyIds.get(k) || [] : []).filter((id) => V[key].drawn.has(id));
const partIds = (key, k) => litIds(key, k).filter((id) => items.get(id).o !== "included");
const inclIds = (key, k) => litIds(key, k).filter((id) => items.get(id).o === "included");

/* ---- words ---- */
function itemWords(id) {
  const it = items.get(id);
  if (!it) return id;
  const status = it.o === "lab" ? "lab property" : it.r ? "missing" : "in stock";
  const part = it.p || (it.f ? "with " + it.f : it.a ? "in " + it.a : "");
  return id + (part ? " · " + part : "") + " · " + status + (hidden.has(id) ? " · hidden" : "");
}
function countWords(key) {
  const p = parts.get(key), pi = partIds(view, key), inc = inclIds(view, key);
  if (!pi.length && !inc.length) return p.nr ? "not drawn" : "none in this view";
  const red = pi.filter((id) => items.get(id).r).length;
  const hid = litIds(view, key).filter((id) => hidden.has(id)).length;
  return pi.length + " here · " + red + " red" + (inc.length ? " · +" + inc.length + " included" : "") + (hid ? " · " + hid + " hidden" : "");
}
function resting() {
  if (inst) return itemWords(inst);
  if (sel) return parts.get(sel).k + " · " + countWords(sel);
  if (showMissing) return redIn(view) + " missing items lit in " + V[view].fig;
  return V[view].drawn.size + " items drawn · " + redIn(view) + " red";
}
const say = (text) => { if (readout.textContent !== text) readout.textContent = text; };
const announce = (text) => { live.textContent = ""; requestAnimationFrame(() => (live.textContent = text)); };

/* ---- the selection ---- */
function paint() {
  for (const g of lit) g.classList.remove("is-lit");
  lit = [];
  const idx = indexOf(view);
  const ids = sel ? litIds(view, sel) : inst ? [inst] : showMissing ? [...V[view].drawn].filter((id) => items.get(id)?.r) : [];
  for (const id of ids) for (const g of idx.get(id) || []) (g.classList.add("is-lit"), lit.push(g));
  if (sel || inst || showMissing) stage.setAttribute("data-focus", "");
  else stage.removeAttribute("data-focus");
  hidden = new Map();
  marks.innerHTML = "";
  scheduleHidden();
}
function select(key, id = null, { from = "list", quiet = false } = {}) {
  const row = key ? rowOf.get(key) : null;
  const before = narrowMq.matches && row && from === "list" ? row.getBoundingClientRect().top : null;
  sel = key && parts.has(key) ? key : null;
  inst = id && items.has(id) ? id : null;
  paint();
  for (const r of rows) r.setAttribute("aria-pressed", String(r.dataset.key === sel));
  if (sel) rove(rowOf.get(sel));
  renderDetail();
  // one column: the detail block opens above the list, so keep the tapped row where it was on screen
  if (before !== null) { const d = row.getBoundingClientRect().top - before; if (Math.abs(d) > 1) scrollBy(0, d); }
  if (sel) reveal(rowOf.get(sel));
  say(resting());
  writeHash();
  if (!quiet) {
    if (sel) {
      const p = parts.get(sel), n = partIds(view, sel).length;
      announce(p.k + " selected: " + n + " drawn in " + V[view].fig + ", " + qty(p.ms, p) + " missing" + (inst ? "; " + inst : ""));
    } else if (inst) announce(itemWords(inst));
    else announce("Selection cleared");
  }
}
function reveal(row) {
  if (!row || row.hidden) return;
  const lr = list.getBoundingClientRect(), rr = row.getBoundingClientRect();
  if (list.scrollHeight <= list.clientHeight + 1) return;
  if (rr.top < lr.top + 28 || rr.bottom > lr.bottom) list.scrollTop += rr.top - lr.top - lr.height / 3;
}

/* ---- hidden instances: a lit instance that other parts cover gets a marker, and says so ---- */
// Each lit instance is probed where it is drawn (a few points over each of its painter's items, inside the stage and
// the window): if no probe finds it on top, it is hidden at this zoom, behind the item the probes found.
let hiddenTimer = 0;
function scheduleHidden() { clearTimeout(hiddenTimer); hiddenTimer = setTimeout(checkHidden, 80); }
function checkHidden() {
  hidden = new Map();
  marks.innerHTML = "";
  const ids = sel ? litIds(view, sel) : inst ? [inst] : [];
  if (!ids.length || V[view].el.hidden) return refreshWords();
  const idx = indexOf(view), sr = stage.getBoundingClientRect();
  const boxes = [];
  for (const id of ids) {
    let seen = false, probed = false, cover = "", box = null;
    const gs = (idx.get(id) || []).map((g) => g.getBoundingClientRect()).filter((r) => r.width || r.height);
    const per = Math.max(4, Math.ceil(64 / Math.max(1, gs.length)));
    for (const r of gs) {
      box = box ? { left: Math.min(box.left, r.left), top: Math.min(box.top, r.top), right: Math.max(box.right, r.right), bottom: Math.max(box.bottom, r.bottom) } : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      if (seen) continue;
      const x0 = Math.max(r.left, sr.left, 0), x1 = Math.min(r.right, sr.right, innerWidth);
      const y0 = Math.max(r.top, sr.top, 0), y1 = Math.min(r.bottom, sr.bottom, innerHeight);
      if (x1 <= x0 || y1 <= y0) continue;
      probed = true;
      const nx = Math.max(1, Math.min(Math.ceil(Math.sqrt(per * 2)), Math.round((x1 - x0) / 1.5))), ny = Math.max(1, Math.min(Math.ceil(Math.sqrt(per * 2)), Math.round((y1 - y0) / 1.5)));
      const pts = [[(x0 + x1) / 2, (y0 + y1) / 2]];
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (pts.length < per) pts.push([x0 + ((i + 0.5) * (x1 - x0)) / nx, y0 + ((j + 0.5) * (y1 - y0)) / ny]);
      for (const [x, y] of pts) {
        const el = document.elementFromPoint(x, y);
        const g = el && el.closest ? el.closest(".it[data-id]") : null;
        if (g && g.dataset.id === id) { seen = true; break; }
        if (g && !cover) cover = g.dataset.id;
      }
    }
    if (probed && !seen) { hidden.set(id, cover); if (box) boxes.push(box); }
  }
  marks.innerHTML = boxes.map((b) => '<rect class="pc-mark" x="' + (b.left - sr.left - 4).toFixed(1) + '" y="' + (b.top - sr.top - 4).toFixed(1) + '" width="' + (b.right - b.left + 8).toFixed(1) + '" height="' + (b.bottom - b.top + 8).toFixed(1) + '" rx="3"/>').join("");
  refreshWords();
}
function refreshWords() {
  say(hoverId ? itemWords(hoverId) : resting());
  for (const c of $$(".pc-chip[data-id]", detail)) {
    const h = hidden.has(c.dataset.id);
    const tag = $(".pc-hid", c);
    if (h && !tag) c.insertAdjacentHTML("beforeend", '<span class="pc-hid">hidden</span>');
    if (!h && tag) tag.remove();
    c.title = (items.get(c.dataset.id)?.n || "") + (items.get(c.dataset.id)?.r ? " (missing)" : "") + (h ? "; hidden in " + V[view].fig + (hidden.get(c.dataset.id) ? " behind " + hidden.get(c.dataset.id) : "") + ": marked with a dashed box" : "");
  }
  const dl = $("[data-drawn]", detail);
  if (dl && sel) dl.textContent = drawnLine(parts.get(sel));
}

/* ---- the readout block in the panel ---- */
function drawnLine(p) {
  if (p.nr) return "not drawn" + (p.why ? ": " + p.why : "");
  const pi = partIds(view, p.k), red = pi.filter((id) => items.get(id).r).length;
  const hid = litIds(view, p.k).filter((id) => hidden.has(id)).length;
  return pi.length + " in " + V[view].fig + " · " + red + " red" + (p.u === "m" && p.dm != null ? " · " + num(p.dm) + " m of runs" : "") + (hid ? " · " + hid + " hidden behind other parts (dashed box)" : "");
}
function notDrawnLine(p) {
  if (p.nr || p.u !== "pcs" || p.dr >= p.nd - 1e-9) return "";
  const bits = [];
  if (p.xs) bits.push(plural(p.xs, "spare"));
  for (const x of p.xl) bits.push(num(x.n) + " on line " + x.line + ": " + x.why);
  return num(p.nd - p.dr) + " of the " + num(p.nd) + (bits.length ? ": " + bits.join("; ") : "");
}
const chip = (id) => {
  const it = items.get(id);
  return '<button type="button" role="listitem" class="pc-chip' + (it.r ? " is-red" : "") + '" data-id="' + esc(id) + '" aria-current="' + (id === inst) + '" title="' + esc(it.n) + (it.r ? " (missing)" : "") + '">' + esc(id) + (it.r ? '<span class="pc-sr"> missing</span>' : "") + "</button>";
};
function renderDetail() {
  if (!sel && !inst) { detail.innerHTML = ""; return; }
  if (!sel) {
    const it = items.get(inst);
    detail.innerHTML = '<p class="pc-d-pn">' + esc(inst) + '</p><p class="pc-d-item">' + esc(it.n) + "</p>" + '<p class="pc-d-note">' + esc(it.why || "No part number: not in the parts list.") + "</p>";
    return;
  }
  const p = parts.get(sel);
  const here = partIds(view, sel), inc = inclIds(view, sel);
  const other = viewKeys.filter((k) => k !== view).map((k) => [k, litIds(k, sel)]).filter(([, ids]) => ids.length);
  const nd = notDrawnLine(p);
  let h = '<p class="pc-d-pn">' + esc(p.k) + "</p>" + '<p class="pc-d-item">' + esc(p.it) + "</p>";
  h += '<dl class="pc-d-facts">';
  h += "<dt>Maker</dt><dd>" + esc(p.mk || "—") + "</dd>";
  h += "<dt>Ceragon P/N</dt><dd>" + esc(p.cp || "—") + "</dd>";
  h += "<dt>Needed</dt><dd>" + esc(qty(p.nd, p)) + (p.sp ? " (" + esc(num(p.sp)) + " spare)" : "") + "<small>" + esc(p.nh) + "</small></dd>";
  h += "<dt>In stock</dt><dd>" + esc(qty(p.st, p)) + "<small>" + esc(p.sh) + "</small></dd>";
  h += "<dt>Missing</dt><dd" + (p.ms > 1e-9 ? ' class="pc-red"' : "") + ">" + esc(qty(p.ms, p)) + "</dd>";
  h += "<dt>Drawn</dt><dd data-drawn>" + esc(drawnLine(p)) + "</dd>";
  if (nd) h += "<dt>Not drawn</dt><dd>" + esc(nd) + "</dd>";
  if (inc.length) h += "<dt>With them</dt><dd>" + esc(plural(inc.length, "included item") + " (cables that are part of these parts: fitted cords, flange joints, attached leads), lit with them, not counted") + "</dd>";
  h += "</dl>";
  if (!here.length && !inc.length && other.length) {
    const [k, ids] = other[0];
    h += '<p class="pc-d-note">Not in ' + esc(V[view].fig) + ": " + ids.length + " in " + esc(V[k].fig) + " (" + esc(k) + ").</p>" + '<div class="pc-d-act"><button type="button" class="pc-btn" data-go="' + esc(k) + '">show ' + esc(V[k].fig) + "</button></div>";
  }
  if (here.length || inc.length) {
    h += '<div class="pc-d-act"><button type="button" class="pc-btn" data-frame>zoom to ' + (here.length + inc.length > 1 ? "these" : "it") + "</button></div>";
    if (here.length) h += '<div class="pc-d-ids" role="list" aria-label="Instances">' + here.map(chip).join("") + "</div>";
    if (inc.length) h += '<p class="pc-d-sub">Included</p><div class="pc-d-ids" role="list" aria-label="Included items">' + inc.map(chip).join("") + "</div>";
  }
  detail.innerHTML = h;
  refreshWords();
}
// one column: bring the drawing into view when a chip or 'zoom to' acts on it
function showStage() {
  if (!narrowMq.matches) return;
  const r = stage.getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" });
}
detail.addEventListener("click", (e) => {
  const c = e.target.closest(".pc-chip");
  if (c) {
    inst = c.dataset.id;
    for (const x of $$(".pc-chip", detail)) x.setAttribute("aria-current", String(x === c));
    say(resting());
    writeHash();
    showStage();
    frame([inst]);
    return;
  }
  const go = e.target.closest("[data-go]");
  if (go) { setView(go.dataset.go); return; }
  if (e.target.closest("[data-frame]")) { showStage(); frame(litIds(view, sel)); }
});
// the detail block sits under the list beside the drawing, and above the list in one column (so Tab follows the eye)
function placeDetail() {
  if (narrowMq.matches) { if (detail.nextElementSibling !== cols) panel.insertBefore(detail, cols); }
  else if (panel.lastElementChild !== detail) panel.appendChild(detail);
}
narrowMq.addEventListener("change", placeDetail);

/* ---- views ---- */
let sized = false;
function sizeStage() {
  const v = V[view];
  const h = (stage.clientWidth * v.h) / v.w;
  if (!sized) { stage.style.transition = "none"; stage.style.aspectRatio = "auto"; }
  stage.style.height = h.toFixed(1) + "px";
  if (!sized) { sized = true; requestAnimationFrame(() => requestAnimationFrame(() => (stage.style.transition = ""))); }
}
function setView(key, { quiet = false } = {}) {
  if (!V[key]) return;
  view = key;
  for (const k of viewKeys) V[k].el.hidden = k !== key;
  for (const b of $$("[data-view-btn]", plate)) b.setAttribute("aria-pressed", String(b.dataset.viewBtn === key));
  for (const c of $$(".pc-cap [data-for]")) c.hidden = c.dataset.for !== key;
  figEl.textContent = V[key].fig;
  titleEl.textContent = V[key].title;
  sumRed.textContent = redIn(key);
  sizeStage();
  stage.classList.add("pc-instant");
  paint();
  requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove("pc-instant")));
  applyZoom(true, 0);
  renderDetail();
  say(resting());
  writeHash();
  if (!quiet) announce(V[key].fig + ", " + V[key].title);
}
new ResizeObserver(() => { sizeStage(); measureHint(); scheduleHidden(); }).observe(plate);
function measureHint() { plate.style.setProperty("--pc-hint-w", Math.ceil(hint.getBoundingClientRect().width) + "px"); }

/* ---- the URL hash: #view=rear&pn=CBL-3FT-SMSM%2B&id=W002 ---- */
let writing = false;
function writeHash() {
  const kv = [];
  if (view !== viewKeys[0]) kv.push("view=" + encodeURIComponent(view));
  if (sel) kv.push("pn=" + encodeURIComponent(sel));
  if (inst) kv.push("id=" + encodeURIComponent(inst));
  const next = kv.length ? "#" + kv.join("&") : "";
  if (next === location.hash || (!next && !location.hash)) return;
  writing = true;
  try { history.replaceState(null, "", next || location.pathname + location.search); } catch (err) { location.hash = next; }
  writing = false;
}
function readHash() {
  const out = {};
  for (const kv of location.hash.replace(/^#/, "").split("&")) {
    if (!kv) continue;
    const at = kv.indexOf("=");
    const k = at < 0 ? kv : kv.slice(0, at);
    let v = at < 0 ? "" : kv.slice(at + 1);
    try { v = decodeURIComponent(v); } catch (err) {}
    out[k] = v;
  }
  return out;
}
function applyHash() {
  const h = readHash();
  setView(V[h.view] ? h.view : viewKeys[0], { quiet: true });
  const key = h.pn && parts.has(h.pn) ? h.pn : null;
  const id = h.id && items.has(h.id) ? h.id : null;
  select(key, id, { from: "hash", quiet: true });
}
addEventListener("hashchange", () => { if (!writing) applyHash(); });

/* ---- the panel: search, filter, rows (one Tab stop: the arrow keys move inside the list) ---- */
function rove(row) {
  const shown = rows.filter((r) => !r.hidden);
  const to = row && !row.hidden ? row : shown.find((r) => r.dataset.key === sel) || shown[0];
  for (const r of rows) r.tabIndex = r === to ? 0 : -1;
  return to;
}
function filter() {
  const q = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const only = missingOnly.checked;
  let shown = 0;
  for (const r of rows) {
    const ok = (!only || r.hasAttribute("data-short")) && q.every((w) => r.dataset.s.includes(w) || (keyIds.get(r.dataset.key) || []).some((id) => id.toLowerCase().includes(w)));
    r.hidden = !ok;
    if (ok) shown++;
  }
  for (const g of groups) {
    const n = $$(".pc-row", g).filter((r) => !r.hidden).length;
    g.hidden = !n;
    $("[data-gn]", g).textContent = n;
  }
  emptyEl.hidden = shown > 0;
  countEl.textContent = shown === rows.length ? rows.length + " part numbers" : shown + " of " + rows.length + " part numbers shown";
  rove(document.activeElement && rows.includes(document.activeElement) && !document.activeElement.hidden ? document.activeElement : null);
}
search.addEventListener("input", filter);
// 'missing only' also lights every missing item in the drawing (a cue that does not rely on colour)
missingOnly.addEventListener("change", () => {
  filter();
  showMissing = missingOnly.checked;
  paint();
  say(resting());
  announce(showMissing ? redIn(view) + " missing items lit" : "Missing items no longer lit");
});
list.addEventListener("click", (e) => {
  const r = e.target.closest(".pc-row");
  if (!r) return;
  const key = r.dataset.key;
  select(sel === key ? null : key, null, { from: "list" });
});
list.addEventListener("keydown", (e) => {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
  const shown = rows.filter((r) => !r.hidden);
  const at = shown.indexOf(document.activeElement);
  const to = e.key === "Home" ? 0 : e.key === "End" ? shown.length - 1 : Math.max(0, Math.min(shown.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)));
  if (shown[to]) { e.preventDefault(); rove(shown[to]).focus(); }
});

/* ---- the figure: hover names, click selects ---- */
const itemAt = (target) => (target && target.closest ? target.closest(".it[data-id]") : null);
let hoverFrame = 0, hoverTarget = null;
stage.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || pan) return;
  hoverTarget = e.target;
  if (!hoverFrame) hoverFrame = requestAnimationFrame(() => {
    hoverFrame = 0;
    const g = itemAt(hoverTarget);
    const id = g ? g.dataset.id : null;
    if (id === hoverId) return;
    hoverId = id;
    say(id ? itemWords(id) : resting());
  });
});
stage.addEventListener("pointerleave", () => { hoverId = null; say(resting()); });
function pick(target) {
  const g = itemAt(target);
  if (!g) { if (sel || inst) select(null); return; }
  const id = g.dataset.id, it = items.get(id);
  if (!it) return;
  const key = it.s.includes(it.p) ? it.p : it.s[0] || null;
  select(key, id, { from: "figure" });
}

/* ---- zoom and pan (the view's viewBox) ---- */
const MAXZ = 16, FRAMEZ = 8; // the wheel goes to 16x; framing a part stops at 8x, so its neighbours stay in view
const cur = () => V[view];
const zoomOf = (v) => v.w / v.vb[2];
function clampVb(v, vb) {
  const w = Math.min(v.w, Math.max(v.w / MAXZ, vb[2]));
  const h = (w * v.h) / v.w;
  const x = Math.min(v.w - w, Math.max(0, vb[0]));
  const y = Math.min(v.h - h, Math.max(0, vb[1]));
  return [x, y, w, h];
}
let applyFrame = 0, idleTimer = 0;
function applyZoom(now = false, rest = 160) {
  const run = () => {
    applyFrame = 0;
    const v = cur();
    v.svg.setAttribute("viewBox", v.vb.map((n) => Math.round(n * 100) / 100).join(" "));
    const z = zoomOf(v);
    zoomLevel.textContent = z.toFixed(1) + "×";
    stage.classList.toggle("is-zoomed", z > 1.001);
    if (marks.firstChild) marks.innerHTML = "";
    clearTimeout(idleTimer);
    idleTimer = setTimeout(settleZoom, rest);
  };
  if (now) { cancelAnimationFrame(applyFrame); run(); }
  else if (!applyFrame) applyFrame = requestAnimationFrame(run);
}
// once the zoom rests: lines a little heavier, the hatch kept at 4 screen px, hidden instances found again
function settleZoom() {
  const v = cur(), z = zoomOf(v);
  v.svg.style.setProperty("--pc-weight", (0.6 * Math.min(2, Math.pow(z, 0.35))).toFixed(3) + "px");
  const t = "rotate(45) scale(" + (1 / z).toFixed(4) + ")";
  for (const p of patterns) if (p.getAttribute("patternTransform") !== t) p.setAttribute("patternTransform", t);
  scheduleHidden();
}
function toVb(v, cx, cy) {
  const r = v.svg.getBoundingClientRect();
  return [v.vb[0] + ((cx - r.left) / r.width) * v.vb[2], v.vb[1] + ((cy - r.top) / r.height) * v.vb[3], r];
}
function zoomAt(cx, cy, f) {
  const v = cur();
  cancelAnimationFrame(v.anim);
  v.anim = 0;
  v.target = null;
  const [px, py, r] = toVb(v, cx, cy);
  const w = Math.min(v.w, Math.max(v.w / MAXZ, v.vb[2] / f));
  const h = (w * v.h) / v.w;
  v.vb = clampVb(v, [px - ((cx - r.left) / r.width) * w, py - ((cy - r.top) / r.height) * h, w, h]);
  applyZoom();
}
// a zoom or pan step starts from where a running animation is going, so quick presses add up
const goal = (v) => (v.anim && v.target ? v.target : v.vb);
function zoomCentre(f) {
  const v = cur(), b = goal(v);
  const w = Math.min(v.w, Math.max(v.w / MAXZ, b[2] / f)), h = (w * v.h) / v.w;
  animateTo(clampVb(v, [b[0] + b[2] / 2 - w / 2, b[1] + b[3] / 2 - h / 2, w, h]));
}
function animateTo(target) {
  const v = cur();
  cancelAnimationFrame(v.anim);
  v.target = target;
  if (still.matches) { v.vb = target; v.anim = 0; applyZoom(true); return; }
  const from = v.vb.slice(), t0 = performance.now(), T = 380;
  const step = (now) => {
    const t = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - t, 3);
    v.vb = from.map((a, i) => a + (target[i] - a) * e);
    applyZoom(true);
    if (t < 1) v.anim = requestAnimationFrame(step);
    else { v.anim = 0; v.target = null; }
  };
  v.anim = requestAnimationFrame(step);
}
// frame a set of instances: their painter's items' union box, with room around it
function frame(ids) {
  const v = cur(), idx = indexOf(view);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const id of ids) for (const g of idx.get(id) || []) {
    const b = g.getBBox();
    if (!b.width && !b.height) continue;
    x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
  }
  if (!(x1 > x0 || y1 > y0)) return;
  const pad = 1.8, aspect = v.w / v.h;
  let w = Math.max(x1 - x0, (y1 - y0) * aspect, 24) * pad;
  w = Math.min(v.w, Math.max(v.w / FRAMEZ, w));
  const h = w / aspect;
  animateTo(clampVb(v, [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h]));
}
// The wheel zooms once the drawing is engaged (it has focus: a click or tap in it, or Tab), while it is zoomed in, or
// with Ctrl / a trackpad pinch; otherwise the page scrolls past it, and the readout says how to zoom.
let wheelTip = 0;
stage.addEventListener("wheel", (e) => {
  const v = cur();
  const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
  const f = Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0022));
  const engaged = stage.contains(document.activeElement) || e.ctrlKey || e.metaKey || zoomOf(v) > 1.0001;
  if (!engaged || (f < 1 && zoomOf(v) <= 1.0001)) {
    if (!engaged) {
      say("click the drawing, then the wheel zooms");
      clearTimeout(wheelTip);
      wheelTip = setTimeout(() => say(resting()), 1600);
    }
    return; // let the page scroll
  }
  e.preventDefault();
  zoomAt(e.clientX, e.clientY, f);
}, { passive: false });

const ptrs = new Map();
let pan = null, pinch = null, downAt = null;
stage.addEventListener("pointerdown", (e) => {
  if (e.button > 0) return;
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 1) downAt = { id: e.pointerId, x: e.clientX, y: e.clientY, target: e.target, moved: false, vb: cur().vb.slice() };
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 };
    if (downAt) downAt.moved = true;
    pan = null;
    for (const id of ptrs.keys()) try { stage.setPointerCapture(id); } catch (err) {}
  }
});
stage.addEventListener("pointermove", (e) => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  const v = cur();
  if (pinch && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    zoomAt(mx, my, d / Math.max(1, pinch.d));
    const r = v.svg.getBoundingClientRect(), s = v.vb[2] / r.width;
    v.vb = clampVb(v, [v.vb[0] - (mx - pinch.mx) * s, v.vb[1] - (my - pinch.my) * s, v.vb[2], v.vb[3]]);
    applyZoom();
    pinch = { d, mx, my };
    e.preventDefault();
    return;
  }
  if (!downAt || e.pointerId !== downAt.id) return;
  const dx = e.clientX - downAt.x, dy = e.clientY - downAt.y;
  if (!downAt.moved && Math.hypot(dx, dy) > 5) {
    downAt.moved = true;
    if (zoomOf(v) > 1.001) {
      pan = { x: e.clientX, y: e.clientY, vb: v.vb.slice() };
      stage.classList.add("is-panning");
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    }
  }
  if (pan) {
    const r = v.svg.getBoundingClientRect(), s = v.vb[2] / r.width;
    cancelAnimationFrame(v.anim);
    v.anim = 0;
    v.vb = clampVb(v, [pan.vb[0] - (e.clientX - pan.x) * s, pan.vb[1] - (e.clientY - pan.y) * s, v.vb[2], v.vb[3]]);
    applyZoom();
  }
});
function release(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (e.type === "pointerup" && downAt && e.pointerId === downAt.id && !downAt.moved && !pinch) pick(downAt.target);
  if (ptrs.size < 2) pinch = null;
  if (!ptrs.size) { pan = null; downAt = null; stage.classList.remove("is-panning"); }
}
stage.addEventListener("pointerup", release);
stage.addEventListener("pointercancel", release);

/* ---- keys: F R views, + - 0 zoom and / search from anywhere but a text field; the arrows pan in the drawing ---- */
stage.addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const v = cur(), z = zoomOf(v), b = goal(v);
  const step = (e.shiftKey ? 0.3 : 0.1) * b[2];
  const pans = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (pans[e.key] && z > 1.001) { animateTo(clampVb(v, [b[0] + pans[e.key][0], b[1] + pans[e.key][1], b[2], b[3]])); e.preventDefault(); }
});
document.addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const typing = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
  if (e.key === "Escape") {
    if (typing && search.value) return; // the search box clears itself first
    if (sel || inst) { select(null); e.preventDefault(); }
    return;
  }
  if (typing) return;
  const k = e.key.toLowerCase();
  const target = viewKeys.find((key) => key[0] === k);
  if (target && !e.shiftKey) { setView(target); e.preventDefault(); }
  else if (e.key === "/") { search.focus(); search.select(); e.preventDefault(); }
  else if (e.key === "+" || e.key === "=") { zoomCentre(1.5); e.preventDefault(); }
  else if (e.key === "-" || e.key === "_") { zoomCentre(1 / 1.5); e.preventDefault(); }
  else if (e.key === "0") { animateTo([0, 0, cur().w, cur().h]); e.preventDefault(); }
});

/* ---- buttons ---- */
plate.addEventListener("click", (e) => {
  const b = e.target.closest(".pc-btn");
  if (!b) return;
  if (b.dataset.viewBtn) setView(b.dataset.viewBtn);
  else if (b.dataset.zoom === "in") zoomCentre(1.5);
  else if (b.dataset.zoom === "out") zoomCentre(1 / 1.5);
  else if (b.dataset.zoom === "reset") animateTo([0, 0, cur().w, cur().h]);
  else if (b.hasAttribute("data-theme-btn")) {
    const next = document.body.dataset.theme === "light" ? "dark" : "light";
    document.body.classList.add("pc-instant");
    document.body.dataset.theme = next;
    b.textContent = next === "light" ? "dark" : "light";
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("pc-instant")));
  }
});
let scrollTimer = 0;
addEventListener("scroll", () => { if (sel || inst) { clearTimeout(scrollTimer); scrollTimer = setTimeout(scheduleHidden, 120); } }, { passive: true });

/* ---- start ---- */
placeDetail();
measureHint();
filter();
applyHash();
window.poc1Figure = {
  select: (key, id) => select(key, id, { from: "api" }),
  view: (key) => setView(key),
  state: () => ({ view, pn: sel, id: inst, lit: lit.length, litIds: sel ? litIds(view, sel) : inst ? [inst] : [], parts: sel ? partIds(view, sel) : [], included: sel ? inclIds(view, sel) : [], hidden: [...hidden.keys()], zoom: zoomOf(cur()), vb: cur().vb.slice(), readout: readout.textContent, missingLit: showMissing }),
  items: (id) => indexOf(view).get(id) || [],
  byPart: (key) => litIds(view, key),
  frame: (ids) => frame(ids),
  zoomTo: (vb) => { cur().vb = clampVb(cur(), vb); applyZoom(true); },
  checkHidden: () => (checkHidden(), [...hidden.entries()]),
};
performance.mark("pc-ready");
`;

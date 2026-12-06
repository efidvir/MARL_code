// Page shell for the PoC 1 Anatomy figure: two full cards (front, rear) in the kit's card frame, the status tones
// (normal / lit / red / dimmed) as CSS classes on the painter's items, and the red hatch patterns.
//
// Every drawn element sits in a <g class="it" data-id data-pn data-kind ...> painter's item. One model item may own
// many painter's items (a device's panel and body, a cable's chunks and plugs), all with the same data-id, so it is
// re-toned by toggling one class on all of them:
//     setTone(id, "lit" | "red" | "dim" | "normal")       (window.poc1Figure.setTone, in the page script)
// The build marks every missing item with "is-red" (and data-missing). Dimmed items stay opaque (their tones go to the
// paper and faint lines), so the painter's order still hides what is behind them. Red is a status tone in both themes, with a
// second cue for colour-blind readers: a diagonal hatch on every face of the item and a red outline.

import * as k from "../../vendor/anatomy/kit/iso-kit.mjs";

export const PAGE_CSS = `
.pc-page{width:min(1480px,100% - 32px)}
.iso-page:has(.pc-figs){width:min(1480px,100% - 32px)}
.pc-unum{font-size:9px}
.it{transition:opacity .25s var(--anatomy-ease)}
.iso{
  --pc-red-paper:#2a1416;--pc-red-face:#3a1a1d;--pc-red-top:#4a1f23;
  --pc-red-0:#2c1215;--pc-red-1:#34161a;--pc-red-2:#3d1a1e;--pc-red-3:#471e23;
  --pc-red-line:#ff6b6b;--pc-red-mid:#c04a4d;--pc-red-lo:#7a3033;--pc-red-faint:#552427;--pc-red-hatch:#ff6b6b;--pc-red-hatch-o:.38;
  --pc-lit-top:#3a3a3a;
}
.iso[data-theme="light"]{
  --pc-red-paper:#fdecec;--pc-red-face:#fff3f3;--pc-red-top:#fff6f6;
  --pc-red-0:#f4c9ca;--pc-red-1:#f7d5d6;--pc-red-2:#f9e0e0;--pc-red-3:#fbe9e9;
  --pc-red-line:#d1343a;--pc-red-mid:#e07a7d;--pc-red-lo:#eaa3a5;--pc-red-faint:#f3c9ca;--pc-red-hatch:#d1343a;--pc-red-hatch-o:.30;
}
.it.is-red{
  --anatomy-paper:var(--pc-red-paper);--anatomy-face:var(--pc-red-face);--anatomy-top:var(--pc-red-top);
  --anatomy-shade-0:var(--pc-red-0);--anatomy-shade-1:var(--pc-red-1);--anatomy-shade-2:var(--pc-red-2);--anatomy-shade-3:var(--pc-red-3);
  --anatomy-hi:var(--pc-red-line);--anatomy-mid:var(--pc-red-line);--anatomy-lo:var(--pc-red-mid);--anatomy-faint:var(--pc-red-lo);--anatomy-dot:var(--pc-red-line);
}
.it.is-red .iso-shade[data-shade="0"]{fill:url(#pc-h0)}
.it.is-red .iso-shade[data-shade="1"]{fill:url(#pc-h1)}
.it.is-red .iso-shade[data-shade="2"]{fill:url(#pc-h2)}
.it.is-red .iso-shade[data-shade="3"]{fill:url(#pc-h3)}
.it.is-red .iso-top{fill:url(#pc-ht)}
.it.is-red .tb-body{fill:url(#pc-h2)}
.it.is-red .tb-shine{fill:url(#pc-ht)}
.it.is-red .tb-shade{fill:url(#pc-h0)}
.it.is-lit{--anatomy-hi:var(--anatomy-lit);--anatomy-mid:var(--anatomy-lit);--anatomy-top:var(--anatomy-lit-top);--anatomy-shade-3:var(--anatomy-lit-shade)}
.it.is-dim{--anatomy-hi:var(--anatomy-faint);--anatomy-mid:var(--anatomy-faint);--anatomy-lo:var(--anatomy-faint);--anatomy-dot:var(--anatomy-faint);--anatomy-shade-0:var(--anatomy-paper);--anatomy-shade-1:var(--anatomy-paper);--anatomy-shade-2:var(--anatomy-paper);--anatomy-shade-3:var(--anatomy-paper);--anatomy-top:var(--anatomy-paper)}
.it.is-dim .iso-shade,.it.is-dim .iso-top,.it.is-dim .tb-body,.it.is-dim .tb-shine,.it.is-dim .tb-shade{fill:var(--anatomy-paper)}
.pc-figs{display:grid;gap:8px}
`;

// the hatch: a filter that overlays 45-degree stripes on the faces of a red item, so red reads without colour
const hatch = (id, token) => `<pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" style="fill:var(${token})"/><rect width="1.1" height="4" style="fill:var(--pc-red-hatch);fill-opacity:var(--pc-red-hatch-o)"/></pattern>`;
export const DEFS = `<defs>${hatch("pc-h0", "--pc-red-0")}${hatch("pc-h1", "--pc-red-1")}${hatch("pc-h2", "--pc-red-2")}${hatch("pc-h3", "--pc-red-3")}${hatch("pc-ht", "--pc-red-top")}</defs>`;

export const SCRIPT = `
const figure = {
  items: (id) => document.querySelectorAll('.it[data-id="' + CSS.escape(id) + '"]'),
  setTone(id, tone) {
    for (const el of figure.items(id)) {
      el.classList.remove("is-lit", "is-dim");
      if (tone === "red") el.classList.add("is-red");
      else if (tone === "normal") el.classList.remove("is-red");
      else if (tone === "lit" || tone === "dim") el.classList.add("is-" + tone);
    }
  },
  byPart(pn) { return [...document.querySelectorAll('.it[data-sel]')].filter((el) => el.dataset.sel.split("|").includes(pn)); },
};
window.poc1Figure = figure;
`;

export function pageOf({ theme, title, cards, script = "" }) {
  const body = `<div class="pc-figs">${cards.join("")}</div>`;
  return k.pageHtml({ title, theme, body, script: SCRIPT + script, width: 1480 }).replace("</style>", `${PAGE_CSS}</style>`);
}

export function cardOf({ fig, title, hint, readout, keys, caption, svgBody, width, height, label }) {
  const svg = k.figureSvg({ width, height, label, body: [DEFS, svgBody] });
  return k.plateHtml({ fig, title, hint, readout, keys, caption, body: `<div class="iso-stage pc-stage" tabindex="0" role="group" aria-label="${label.replace(/"/g, "&quot;")}">${svg}</div>` });
}

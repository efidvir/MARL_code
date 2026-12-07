// The page probe of the audit (build.mjs --audit runs it on the written light page, in headless Chromium through
// Playwright): what the browser actually shows and picks, which the node checks cannot see.
//
//   far over near   every sample where the final order draws a cable chunk over another cable's chunk that is nearer
//                   (audit_run.mjs tubeOverlaps, both tubes ray-cast; any wrong sample, not only those over the kit's
//                   least area) is looked at in the page at 16x: it counts when the farther chunk is what the eye sees
//                   on top there (the page's own mask-aware stackAt: a point its gap mask cuts away does not count)
//                   and the nearer one is under it. Each counted pixel fails the audit.
//   mask hits       the gap masks (geometry.mjs: a parallel run's farther cable, cut where the nearer one passes in
//                   front) hide pixels, and the browser hit-tests a masked element as if it were whole. Every pixel of
//                   a masked chunk's box where the browser's top element is that chunk and the point lies in its mask's
//                   cut is asked of the page's stackAt (what the hover readout, a click and the hidden check use): it
//                   must not answer that chunk. Scanned at 1x and framed on each masked cable (every 2 px there). A
//                   few of those points also get a real hover and click (pointer events): the readout and the pick
//                   must name what stackAt names. Each hit fails the audit.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);

export async function pageProbe(file, views, { log = console.log } = {}) {
  let chromium;
  try {
    ({ chromium } = require("playwright"));
  } catch (err) {
    log(`page probe: Playwright not found (${err.message.split("\n")[0]}): not run, counted as 1 failure`);
    return { failures: 1, views: [] };
  }
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1500, height: 1250 }, deviceScaleFactor: 1 })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  await page.waitForFunction(() => window.poc1Figure && document.querySelector("[data-readout]").textContent.length > 0);
  const out = [];
  let failures = 0;
  for (const v of views) {
    // far over near: zoom to 16x on each wrong sample (once per sample cluster) and ask the page what is on top
    const far = await page.evaluate(async ([key, pairs]) => {
      const F = window.poc1Figure;
      F.select(null);
      F.view(key);
      const svg = document.querySelector('.pc-view[data-view="' + key + '"] svg');
      const [W, H] = svg.getAttribute("viewBox").split(" ").slice(2).map(Number);
      const vw = W / 16, vh = H / 16;
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      F.zoomTo([0, 0, W, H]);
      await frame();
      const full = F.state().vb;
      const shown = [];
      let looked = 0, vb = null;
      for (const p of pairs) {
        let vis = 0, first = null;
        for (const [x, y, d] of p.pts) {
          if (!vb || x < vb[0] + vw * 0.15 || x > vb[0] + vw * 0.85 || y < vb[1] + vh * 0.15 || y > vb[1] + vh * 0.85) {
            F.zoomTo([x - vw / 2, y - vh / 2, vw, vh]);
            await frame();
            vb = F.state().vb;
          }
          looked++;
          const pt = svg.createSVGPoint();
          pt.x = x;
          pt.y = y;
          const s = pt.matrixTransform(svg.getScreenCTM());
          const top = F.stackAt(s.x, s.y)[0];
          const under = document.elementsFromPoint(s.x, s.y).map((e) => e.closest && e.closest(".it[data-n]")).filter(Boolean).map((g) => g.dataset.n);
          if (top && top.n === p.far && under.includes(p.near)) {
            vis++;
            if (!first) first = [x, y, d];
          }
        }
        if (vis) shown.push({ near: p.near, far: p.far, px: vis, of: p.pts.length, depth_mm: Math.round(p.depth * 10) / 10, at: first });
      }
      F.zoomTo(full);
      await frame();
      return { pairs: pairs.length, looked, shown };
    }, [v.key, v.tubeWrong ?? []]);
    // mask hits: at 1x, then framed on each masked cable
    const mask = await page.evaluate(async (key) => {
      const F = window.poc1Figure;
      F.select(null);
      F.view(key);
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const root = document.querySelector('.pc-view[data-view="' + key + '"]');
      const svg = root.querySelector("svg");
      const [W, H] = svg.getAttribute("viewBox").split(" ").slice(2).map(Number);
      const sr = document.querySelector(".pc-stage").getBoundingClientRect();
      const masked = [...root.querySelectorAll(".it[mask]")];
      // the probe's own test (not the page's): the point lies in one of the chunk's mask strokes, mapped into the
      // stroke's user space
      const hole = (g, x, y) => {
        const m = g && g.getAttribute("mask");
        if (!m) return false;
        const mk = document.getElementById(m.slice(m.indexOf("#") + 1, m.lastIndexOf(")")));
        const pt = svg.createSVGPoint();
        pt.x = x;
        pt.y = y;
        return [...mk.querySelectorAll("path")].some((q) => q.isPointInStroke(pt.matrixTransform(q.getScreenCTM().inverse())));
      };
      const byN = (n) => root.querySelector('.it[data-n="' + CSS.escape(n) + '"]');
      const cables = [...new Set(masked.map((g) => g.dataset.id))];
      let scanned = 0, hits = 0;
      const examples = [], samples = [];
      const scan = (step) => {
        const seen = new Set();
        for (const g of masked) {
          const r = g.getBoundingClientRect();
          for (let y = Math.floor(Math.max(r.top, sr.top, 0)); y < Math.min(r.bottom, sr.bottom, innerHeight); y += step)
            for (let x = Math.floor(Math.max(r.left, sr.left, 0)); x < Math.min(r.right, sr.right, innerWidth); x += step) {
              const k = x + "," + y;
              if (seen.has(k)) continue;
              seen.add(k);
              const el = document.elementFromPoint(x + 0.5, y + 0.5);
              const h = el && el.closest && el.closest(".it[data-n]");
              if (!h || !h.hasAttribute("mask") || !hole(h, x + 0.5, y + 0.5)) continue;
              scanned++;
              const top = F.stackAt(x + 0.5, y + 0.5)[0];
              if (top && (top.n === h.dataset.n || hole(byN(top.n), x + 0.5, y + 0.5))) {
                hits++;
                if (examples.length < 5) examples.push({ at: [x + 0.5, y + 0.5], picked: top.n });
              } else if (samples.length < 24 && (!samples.length || samples.every((q) => Math.hypot(q.x - x, q.y - y) > 25))) {
                // (what the eye sees there, by the probe's own walk down the stack)
                let see = null;
                for (const el of document.elementsFromPoint(x + 0.5, y + 0.5)) {
                  const g = el.closest && el.closest(".it[data-id]");
                  if (g && root.contains(g) && !hole(g, x + 0.5, y + 0.5)) { see = g.dataset.id; break; }
                }
                samples.push({ x: x + 0.5, y: y + 0.5, hidden: h.dataset.id, see });
              }
            }
        }
      };
      F.zoomTo([0, 0, W, H]);
      await frame();
      scan(1);
      const at1 = { scanned, hits };
      // a real hover and click at a few of the 1x points: the readout and the pick name what the eye sees
      let events = 0, wrong = 0;
      const wrongs = [];
      for (const s of samples) {
        const t = document.elementFromPoint(s.x, s.y);
        const o = { pointerId: 31, pointerType: "mouse", clientX: s.x, clientY: s.y, bubbles: true, button: 0, isPrimary: true };
        t.dispatchEvent(new PointerEvent("pointermove", { ...o, buttons: 0 }));
        await frame();
        const hover = document.querySelector("[data-readout]").textContent;
        t.dispatchEvent(new PointerEvent("pointerdown", { ...o, buttons: 1 }));
        t.dispatchEvent(new PointerEvent("pointerup", { ...o, buttons: 0 }));
        await frame();
        const picked = F.state().id;
        events++;
        const bad = (s.see !== s.hidden && (picked === s.hidden || hover.startsWith(s.hidden + " "))) || picked !== s.see;
        if (bad) (wrong++, wrongs.push({ at: [s.x, s.y], hidden: s.hidden, sees: s.see, picked, hover }));
        F.select(null);
        t.dispatchEvent(new PointerEvent("pointerleave", { ...o, buttons: 0 }));
        await frame();
      }
      for (const id of cables) {
        F.frame([id]);
        await wait(520);
        await frame();
        scan(2);
      }
      F.zoomTo([0, 0, W, H]);
      await frame();
      return { cables: cables.length, chunks: masked.length, at1, scanned, hits, examples, events, wrong, wrongs };
    }, v.key);
    const shownPx = far.shown.reduce((a, s) => a + s.px, 0);
    log(`page probe ${v.key}: far over near: ${far.pairs} chunk pairs with a wrong sample, ${far.looked} samples looked at in the page at 16x: ${shownPx} px in ${far.shown.length} pairs where the farther chunk shows on top of the nearer one`);
    for (const s of far.shown) log(`  ${s.far} shows over ${s.near} (${s.depth_mm} mm nearer): ${s.px} of ${s.of} samples, at ${s.at.slice(0, 2).join(",")}`);
    log(`page probe ${v.key}: mask hits: ${mask.chunks} masked chunks of ${mask.cables} cables; ${mask.scanned} px where the browser's top element is a chunk its gap mask cuts away (${mask.at1.scanned} at 1x, the rest framed on each masked cable, every 2 px): ${mask.hits} answered with a cut-away chunk; ${mask.events} real hover + click checks there, ${mask.wrong} wrong`);
    for (const e of mask.examples) log(`  hit at ${e.at.join(",")}: ${e.picked}`);
    for (const e of mask.wrongs) log(`  event check at ${e.at.join(",")}: hidden ${e.hidden}, the eye sees ${e.sees}, picked ${e.picked}, hover '${e.hover}'`);
    failures += shownPx + mask.hits + mask.wrong;
    out.push({ key: v.key, far_over_near: { pairs_with_wrong_samples: far.pairs, samples_looked_at: far.looked, visible_px: shownPx, shown: far.shown }, mask_hits: { masked_chunks: mask.chunks, cut_away_px: mask.scanned, answered_cut_away: mask.hits, event_checks: mask.events, event_wrong: mask.wrong } });
  }
  if (errors.length) {
    log(`page probe: ${errors.length} page errors: ${errors.slice(0, 3).join(" | ")}`);
    failures += errors.length;
  }
  await browser.close();
  log(failures ? `page probe failed: ${failures}` : "page probe passed");
  return { failures, views: out };
}

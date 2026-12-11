// Layout defects of the current page, found from the DOM: what ui-shot.mjs prints per shot.
// Ported from the HooksBy ui-detector; selectors adapted to this site (pills .guide-tag/.chips/.prompt__tool,
// segmented .seg buttons, .copy, .btn-*), plus brokenImages. Decorative background (.global-background,
// .ceiling, orbs) is aria-hidden or pointer-events:none and skipped like any decoration.
//   clipped       label/heading/badge text cut by overflow hidden or an ellipsis; a text input whose value runs past
//                 its box without an ellipsis while not focused (kind: "input")
//   wrappedLabel  single-line button/tab/badge text broken onto several lines (not one that is a heading's text)
//   wrappedGroup  a one-row control (.seg, tablist, radiogroup) whose options fell onto several rows
//   offscreen     visible element sticking out of the viewport horizontally (outermost one only), or out of its own
//                 bordered rounded card (kind: "card"); SVG shapes count through their <svg>, the driver.js overlay never;
//                 a block's own text running past its box while overflow is visible (kind: "text")
//                 a tab running past the inner padding of the box it sits in, inside its card (kind: "padding")
//   smallTarget   < 768 px only: interactive element whose hit area is under 40 px, counting an absolute ::before/::after
//                 (TOUCH_HIT_40, a stretched link over its card) and its <label>; inline links inside a sentence are exempt (WCAG 2.5.8)
//   allowed       how many clipped findings were cut only inside ALLOWED and were left out of the list

// Intentional truncation: the cut text element (or an ancestor) carries data-truncates="<reason>". Only on user data
// whose full value is reachable (title, expanded view, editor) — never on a button/tab/badge label.
export const ALLOWED = "[data-truncates]";

export function inspect(page) {
  return page.evaluate((allowed) => {
    // Not innerWidth: mobile emulation zooms out to fit wide content, so innerWidth grows with the overflow it should reveal.
    const vw = document.documentElement.clientWidth;
    const PILLS = ".guide-tag,.chips > *,.prompt__tool,.card__shot-tag,.seg > *,.copy,.btn-cta,.btn-primary,.btn-guides,.floating-cta";
    const LABELS = `button,[role=tab],[role=button],a,label,h1,h2,h3,${PILLS}`;
    const SINGLE_LINE = `button,[role=tab],${PILLS}`;
    const INTERACTIVE = "a[href],button,[role=button],[role=tab],[role=checkbox],[role=switch],[role=radio],[role=menuitem]," +
      "input:not([type=hidden]),select,textarea,summary";
    const TEXT_INPUTS = "input:not([type]),input[type=text],input[type=email],input[type=url],input[type=search]," +
      "input[type=tel],input[type=password],input[type=number]";

    const shown = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      // 1–2 px boxes are sr-only text, not something a user sees.
      return r.width > 2 && r.height > 2 && s.visibility !== "hidden" && Number(s.opacity) > 0;
    };
    const rect = (r) => ({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
    const describe = (el) => {
      let d = el.tagName.toLowerCase();
      if (el.id) d += `#${el.id}`;
      for (const a of ["data-tour", "data-testid", "role", "aria-label"]) if (el.getAttribute(a)) d += `[${a}="${el.getAttribute(a).slice(0, 40)}"]`;
      const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3) : [];
      return d + cls.map((c) => `.${c}`).join("");
    };
    const finding = (el, extra = {}) => ({
      el: describe(el), text: (el.innerText || el.value || "").trim().replace(/\s+/g, " ").slice(0, 60),
      rect: rect(el.getBoundingClientRect()), ...extra,
    });
    const all = (selector) => [...document.querySelectorAll(selector)].filter(shown);
    const innermost = (list) => list.filter((el) => !list.some((other) => other !== el && el.contains(other)));

    // Visible text of el (decoration under aria-hidden skipped) that lies outside el's box: what overflow hidden cuts.
    // Without this, a card clipping its own decorative icon would count as cut text.
    const textOutside = (el) => {
      const b = el.getBoundingClientRect();
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim() || node.parentElement.closest("[aria-hidden=true]")) continue;
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) {
          if (r.width > 0 && (r.right > b.right + 1 || r.left < b.left - 1 || r.bottom > b.bottom + 1 || r.top < b.top - 1)) return true;
        }
      }
      return false;
    };
    const cuts = (el) => {
      const s = getComputedStyle(el);
      const hides = (o) => o === "hidden" || o === "clip";
      if (!el.innerText?.trim()) return false;
      if (s.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) return true;
      return (hides(s.overflowX) || hides(s.overflowY)) &&
        (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && textOutside(el);
    };
    const cutParts = (el) => [el, ...el.querySelectorAll("*")].filter((x) => shown(x) && cuts(x));
    // A truncated title inside a clickable card would be reported for both; keep the innermost.
    const cutLabels = innermost(all(LABELS).filter((el) => cutParts(el).length > 0));
    const cutInputs = all(`${TEXT_INPUTS},textarea`).filter((el) => el !== document.activeElement &&
      getComputedStyle(el).textOverflow !== "ellipsis" && el.scrollWidth > el.clientWidth + 1);
    // A label is allowed when every part of it that cuts text is marked, so one marked name does not hide a cut button text.
    const clippedEls = [
      ...cutLabels.map((el) => [el, {}, cutParts(el).every((x) => x.closest(allowed))]),
      ...cutInputs.map((el) => [el, { kind: "input" }, !!el.closest(allowed)]),
    ];
    const clipped = clippedEls.filter(([, , ok]) => !ok).map(([el, extra]) => finding(el, extra));

    const lineCount = (el) => {
      const tops = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim()) continue;
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) if (r.width > 0) tops.push(r.top);
      }
      tops.sort((a, b) => a - b);
      const half = parseFloat(getComputedStyle(el).fontSize) * 0.6;
      return tops.filter((t, i) => i === 0 || t - tops[i - 1] > half).length;
    };
    // Built to take several lines: a card-like button with block content (innerText has a newline), a menu item,
    // a sentence-long left-aligned text button.
    const multiLineByDesign = (el) => {
      const text = el.innerText.trim();
      return text.includes("\n") || el.closest("[role=menuitem]") || inHeading(el) ||
        (text.length > 40 && ["left", "start"].includes(getComputedStyle(el).textAlign));
    };
    // A stretched-link card title (h3 > button): the control's text is the heading, which may wrap.
    const inHeading = (el) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        if (!getComputedStyle(p).display.startsWith("inline")) {
          return /^H[1-6]$/.test(p.tagName) && p.innerText.trim() === el.innerText.trim();
        }
      }
      return false;
    };
    const wrappedLabel = all(SINGLE_LINE).filter((el) => !multiLineByDesign(el) && lineCount(el) > 1)
      .map((el) => finding(el, { lines: lineCount(el) }));

    // A one-row control (segmented switch, tab strip) whose options broke onto several rows: each option is
    // single-line, so wrappedLabel misses it, but the pill falls apart (e.g. «Так / Ні, опишу словами» at 390 px).
    const wrappedGroup = all(".seg,[role=tablist],[role=radiogroup]").filter((g) => {
      const tops = [...g.children].filter(shown).map((c) => Math.round(c.getBoundingClientRect().top));
      return new Set(tops).size > 1;
    }).map((g) => finding(g, { rows: new Set([...g.children].filter(shown).map((c) => Math.round(c.getBoundingClientRect().top))).size }));

    const hides = (o) => o === "hidden" || o === "clip";
    const scrolls =(o) => o === "auto" || o === "scroll";
    // An overflow ancestor excuses the element when the element is entirely out of its box (hidden on purpose), when it
    // scrolls sideways for real (a tab strip), or when it truncates text (ellipsis or line clamp) inside `bounds`
    // (viewport or card): a chip's long text. A vertical-only scroller (dashboard <main>) or a plain overflow-hidden
    // wrapper still cuts content at the screen edge, so neither excuses.
    const truncatesText = (s) => hides(s.overflowX) && (s.textOverflow === "ellipsis" || s.webkitLineClamp !== "none");
    const excusedByAncestor = (el, r, bounds) => {
      for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.overflowX === "visible") continue;
        const b = p.getBoundingClientRect();
        if (r.right <= b.left + 1 || r.left >= b.right - 1) return true;
        if (scrolls(s.overflowX) && p.scrollWidth > p.clientWidth + 1) return true;
        if (truncatesText(s) && b.left >= bounds.left - 1 && b.right <= bounds.right + 1) return true;
      }
      return false;
    };
    // Right edge of the element's own text nodes, when they run past its padding box with overflow visible
    // (a long unbroken word in a flex item). Inline boxes, scroller content, marked truncation and SVG are skipped.
    const textOverrun = (el, r) => {
      const s = getComputedStyle(el);
      if (s.display === "inline" || s.display === "contents" || s.overflowX !== "visible" || el instanceof SVGElement) return null;
      if (el.scrollWidth <= el.clientWidth + 1 || el.closest(allowed)) return null;
      const limit = r.right - parseFloat(s.borderRightWidth) + 1;
      let right = -Infinity;
      const range = document.createRange();
      for (const node of el.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
        range.selectNodeContents(node);
        for (const t of range.getClientRects()) if (t.width > 0) right = Math.max(right, t.right);
      }
      if (right <= limit) return null;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const ps = getComputedStyle(p);
        if (scrolls(ps.overflowX) || (hides(ps.overflowX) && p.getBoundingClientRect().right < right)) return null;
      }
      return Math.round(right - limit + 1);
    };
    // Shapes inside an <svg> are judged through the svg itself; driver.js tour overlay is a full-screen svg
    // (pointer-events: none) whose cut-out path accepts clicks and sits a few px past the viewport.
    const decorative = (el) => el.closest("[aria-hidden=true], .driver-overlay") || el.ownerSVGElement ||
      getComputedStyle(el).pointerEvents === "none";
    // Nearest bordered rounded ancestor. Absolute/fixed boxes on the way (a badge dot on a corner, a popover) leave
    // their card on purpose, so they have none.
    const card = (el) => {
      if (["absolute", "fixed"].includes(getComputedStyle(el).position)) return null;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (parseFloat(s.borderLeftWidth) >= 1 && parseFloat(s.borderRightWidth) >= 1 && parseFloat(s.borderTopLeftRadius) > 0) return p;
        if (["absolute", "fixed"].includes(s.position)) return null;
      }
      return null;
    };
    // Content box of the nearest ancestor (up to the card) with side padding: a tab strip wider than its card's
    // inner padding still sits inside the border, so the card check above misses it.
    const paddedBox = (el, c) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const s = getComputedStyle(p);
        const pl = parseFloat(s.paddingLeft), pr = parseFloat(s.paddingRight);
        if (pl > 0 || pr > 0) {
          const b = p.getBoundingClientRect();
          return { left: b.left + parseFloat(s.borderLeftWidth) + pl, right: b.right - parseFloat(s.borderRightWidth) - pr };
        }
        if (p === c) return null;
      }
      return null;
    };
    const reported = new Set();
    const outermost = (el) => {
      let p = el.parentElement;
      while (p && !reported.has(p)) p = p.parentElement;
      reported.add(el);
      return !p;
    };
    const offscreen = [];
    const viewport = { left: 0, right: vw };
    for (const el of all("body *")) {
      const r = el.getBoundingClientRect();
      if (decorative(el)) continue;
      if (r.right > vw + 1 || r.left < -1) {
        if (!excusedByAncestor(el, r, viewport) && outermost(el)) offscreen.push(finding(el));
        continue;
      }
      const c = card(el);
      const b = c?.getBoundingClientRect();
      if (b && (r.right > b.right + 1 || r.left < b.left - 1)) {
        if (!excusedByAncestor(el, r, b) && outermost(el)) offscreen.push(finding(el, { kind: "card", card: describe(c) }));
        continue;
      }
      if (c && el.getAttribute("role") === "tab") {
        const box = paddedBox(el, c);
        if (box && (r.right > box.right + 1 || r.left < box.left - 1)) {
          if (!excusedByAncestor(el, r, b) && outermost(el)) offscreen.push(finding(el, { kind: "padding", card: describe(c) }));
          continue;
        }
      }
      const overrun = textOverrun(el, r);
      if (overrun && outermost(el)) offscreen.push(finding(el, { kind: "text", overrun }));
    }

    const smallTarget = [];
    if (vw < 768) {
      // What an absolute pseudo-element is placed against: the element itself when positioned, else its nearest
      // positioned ancestor — a stretched link (static button, after:inset-0) covers the whole card.
      const containingBlock = (el) => {
        for (let p = el; p && p !== document.body; p = p.parentElement) {
          const s = getComputedStyle(p);
          if (s.position !== "static" || s.transform !== "none") return p;
        }
        return document.documentElement;
      };
      const hitBox = (el) => {
        const r = el.getBoundingClientRect();
        let [left, top, right, bottom] = [r.left, r.top, r.right, r.bottom];
        const grow = (b) => {
          [left, top, right, bottom] = [Math.min(left, b.left), Math.min(top, b.top), Math.max(right, b.right), Math.max(bottom, b.bottom)];
        };
        const cb = containingBlock(el).getBoundingClientRect();
        for (const pseudo of ["::before", "::after"]) {
          const s = getComputedStyle(el, pseudo);
          if (s.content === "none" || s.display === "none" || s.position !== "absolute") continue;
          const px = (v) => (v.endsWith("px") ? parseFloat(v) : null);
          // An "auto" side stays at the element's own edge.
          grow({
            left: px(s.left) === null ? r.left : cb.left + px(s.left),
            top: px(s.top) === null ? r.top : cb.top + px(s.top),
            right: px(s.right) === null ? r.right : cb.right - px(s.right),
            bottom: px(s.bottom) === null ? r.bottom : cb.bottom - px(s.bottom),
          });
        }
        for (const label of el.labels ?? []) if (shown(label)) grow(label.getBoundingClientRect());
        return { w: Math.round(right - left), h: Math.round(bottom - top) };
      };
      const inSentence = (el) => el.tagName === "A" && getComputedStyle(el).display === "inline" &&
        [...el.parentElement.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
      const insideSrOnly = (el) => {
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const r = p.getBoundingClientRect();
          if ((r.width <= 2 || r.height <= 2) && getComputedStyle(p).overflow !== "visible") return true;
        }
        return false;
      };
      for (const el of all(INTERACTIVE)) {
        if (el.disabled || inSentence(el) || el.closest("[aria-hidden=true]") || insideSrOnly(el)) continue;
        const hit = hitBox(el);
        if (hit.w < 40 || hit.h < 40) smallTarget.push(finding(el, { hit }));
      }
    }

    return {
      path: location.pathname,
      horizontalOverflow: document.documentElement.scrollWidth > vw,
      brokenImages: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== "lazy")
        .map((i) => i.getAttribute("src")),
      clipped, wrappedLabel, wrappedGroup, offscreen, smallTarget,
      allowed: clippedEls.length - clipped.length,
    };
  }, ALLOWED);
}

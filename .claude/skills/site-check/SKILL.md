---
name: site-check
description: Verify diana-creator.site locally before a commit — static checks (links, relative paths, meta, JSON-LD, sitemap, hub wiring, inline JS syntax) plus headless screenshots at phone and desktop widths with a layout-defect detector, console errors and failed requests. Use for "перевір", "чи все ок", "глянь на телефоні", after any visible change, and before reporting UI work as done.
---

# site-check — static + visual, no visible browser needed

Tools live in `.claude/tools/` (headless Chromium via Playwright; it serves the repo itself like GitHub Pages, so no
dev server). One-time setup on a new machine: `cd .claude/tools && npm ci && npx playwright install chromium`.

## 1. Static (seconds)
```bash
node .claude/tools/check-static.mjs                 # whole site
node .claude/tools/check-static.mjs guides/<slug>   # one guide
```
`✗` errors must be 0: broken or root-absolute paths, duplicate ids, dead `#anchors`, `<img>` without alt, JSON-LD or
inline-script syntax errors, missing title/description/canonical/og:*, not exactly one h1, page missing from
sitemap/hub card/hub JSON-LD. `⚠` warnings (long titles, images without size, no JSON-LD) are fixed on pages you touch.

## 2. Screenshots + detector
```bash
MSYS_NO_PATHCONV=1 node .claude/tools/ui-shot.mjs --out <scratchpad>/shots --widths 360,390,1280 \
  "/guides/<slug>/" "/guides/<slug>/#scroll=#prompt" "/guides/<slug>/#click=Ні, опишу словами" "/guides/"
node .claude/tools/ui-shot.mjs --all --widths 390,1280 --out <scratchpad>/shots   # whole-site audit
```
- `#scroll=<css>` scrolls a section to the top; `#click=<exact text>[@N][>>next]` clicks first; `--full` = full page.
- Widths < 768 emulate a phone (touch, coarse pointer). Minimum for a visible change: 360, 390 and 1280.
- Per shot it prints ✓/✗ and JSON. **✗ (exit 1)** = horizontal scroll, console error, failed request, broken image.
  Soft findings are reasons to look at the PNG:
  - `wrappedGroup` — a `.seg` switch whose options fell onto two rows (a real bug class here).
  - `clipped` / `wrappedLabel` — a button/chip label cut or wrapped. `.btn-cta` «Підписатись @diana.tsiolkovska» wraps to
    two lines on every guide by design so far; that one is known.
  - `offscreen` — content past the screen or its card edge; `kind:"text"` = a word wider than its box.
  - `smallTarget` — tap area < 40 px on phone widths (`.backlink`, `.profile__link`, `.seg` buttons at 30 px are known
    existing debt — do not add new ones).
- **Read the PNGs** of everything you changed (Read tool). Look for: overlap with the floating «Написати» pill, text
  touching edges, prompts unreadable, images stretched, the section you changed at 360 px.
- `--base https://diana-creator.site` runs the same shots against the live site (used by `deploy-check`).

## 3. Shared CSS changed? Prove the other pages did not move
```bash
node .claude/tools/style-diff.mjs              # every guide not changed in the working tree, local vs live
node .claude/tools/style-diff.mjs / hub ceiling  # specific pages ("/" home, "hub" = /guides/)
```
Compares the computed style and size of every element against https://diana-creator.site at 390 and 1280 px. Any ✗ on
a page you did not mean to change is a side effect (typical: a new selector like `.card__top + a.copy` also matching
another guide's markup) — scope the rule with a modifier class and re-run. Needs network; run before pushing.

## 4. What the tools do not cover — say so in the report
Real Instagram in-app browser and iOS Safari (copy to clipboard, video download/share sheet, autoplay), slow mobile
network, how it looks opened from disk (`file://`: directory links show a folder listing, which is expected).
List these as manual steps for Roman when the change touches them.

## Report
Static: errors/warnings count. Visual: widths × pages shot, PNG paths you read, findings fixed/explained. Manual steps
left for a human. Never report "looks fine" for a page you did not open as a PNG.

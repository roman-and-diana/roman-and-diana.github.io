---
name: deploy-check
description: Deploy diana-creator.site (push to main → GitHub Pages) and verify it live on desktop and on a real 390 px phone viewport — build status, HTTP codes, fresh CSS/JS, screenshots of the live pages, console errors. Use for "задеплой", "закоміть і задеплой", "перевір на сайті", or right after a push.
---

# deploy-check — push, wait for Pages, verify live

## 0. Before pushing
`site-check` is green for what changed. `git status`: commit only the files of this task (Roman often has other
work-in-progress guides in the tree — never sweep them into the commit). Push only when the user asked to deploy.

## 1. Build
```bash
git push origin main
gh run list -R roman-and-diana/roman-and-diana.github.io -L 1          # "pages build and deployment", queued/in_progress
gh run watch <id> -R roman-and-diana/roman-and-diana.github.io --exit-status
```
A failed Pages build → `gh run view <id> --log-failed`; usually a Jekyll error from a stray file.

## 2. Live, without a browser
```bash
for u in "" guides/ guides/<slug>/ sitemap.xml; do curl -s -o /dev/null -w "%{http_code} $u\n" https://diana-creator.site/$u; done
curl -s https://diana-creator.site/src/css/components/guide-page.css | grep -c '<a rule you added>'   # CDN caught up
```
GitHub's CDN can serve the old file for a few minutes; re-check before calling it a bug.

## 3. Live screenshots (desktop + phone)
```bash
MSYS_NO_PATHCONV=1 node .claude/tools/ui-shot.mjs --base https://diana-creator.site --out <scratchpad>/live \
  --widths 390,1280 "/guides/<slug>/" "/guides/"
```
Same detector and ✗ rules as `site-check`; Read the PNGs of the changed pages.

## 4. Real Chrome (optional, when the change depends on the real browser: fonts, clipboard, video)
Claude in Chrome (load the `chrome-browser` skill first; new tab, close it at the end).
- `resize_window` does **not** narrow the viewport on Roman's PC (innerWidth stays 1920). For a real 390 px check open a
  popup from your tab: `javascript_tool` sets a one-time click listener that runs
  `window.__w = window.open('/guides/<slug>/','qa','popup=yes,width=390,height=844')`, then a real `left_click` on an
  empty spot (the gesture passes the popup blocker). Measure from the opener: `__w.innerWidth`,
  `__w.document.documentElement.scrollWidth > __w.innerWidth` (must be false), `getBoundingClientRect` of the part you
  changed. No screenshots of the popup — use `ui-shot --base` for pictures. Close the popup and your tab at the end.
- An iframe of the same origin at 390 px also works for measurements (the site sends no frame-blocking headers).
- `read_console_messages` with `onlyErrors`.

## Report
Commit hash pushed, build result and time, HTTP codes, live shots read (widths), findings, and what still needs a real
phone (Instagram in-app copy, video download/share). Say plainly if something could not be checked.

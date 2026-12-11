# diana-creator.site

Portfolio of Diana Tsiolkovska (UGC & AI creator) plus free AI guides that bring people to her Instagram and to paid work.
Static HTML/CSS/vanilla JS on GitHub Pages (`CNAME` → diana-creator.site). No build step, no framework, no npm deps on the site.

## Map
- `index.html` — homepage (portfolio, reviews, services, FAQ); JS modules in `src/js/`, data in `src/data/*.json`.
- `guides/index.html` — guides hub: one `.guide-card` per guide + JSON-LD `ItemList`.
- `guides/<slug>/index.html` — one guide per folder, media next to it (`images/`, `videos/`). Styles: `src/css/guide.css`
  → `components/guide-page.css` (the guide design system). Page JS is inline at the end of the page.
- `sitemap.xml`, `robots.txt`, `404.html` (root-absolute paths only here: it is served at any depth).
- `.claude/` — skills and local tools (`.claude/tools`: checks on Playwright). Not deployed: Jekyll skips dot-folders.

## Rules
- **Paths are relative** (`../../src/css/guide.css`, `../`). Roman opens pages straight from disk; a leading `/` breaks there.
- Ukrainian copy for readers; prompts inside guides stay in English. Typography: «лапки», apostrophe ’ or ʼ as on the page.
- Dark theme only. Mobile first: most visitors come from Instagram on a phone (390 px, in-app browser).
- Reuse `guide-page.css` components; a new rule must be generic and must not change existing guides.
- Deploy = push to `main` (GitHub Pages builds in ~1 min). Commit/push only when asked.

## Skills (`.claude/skills/`)
| Task | Skill |
|---|---|
| New guide or a change to one | `new-guide` (structure, hub, sitemap, meta) + `guide-ui` (look) |
| Any visual change | `guide-ui`, then `site-check` |
| "перевір", before a commit | `site-check` |
| After a push / "задеплой" | `deploy-check` |
| Headlines, descriptions, CTAs, anything that should sell | `site-copy`, then `humanizer-uk` |
| Search, sharing previews, "видимість" | `seo-visibility` |

"Not checked in a browser" is not an acceptable report for a change a visitor sees.

# diana-creator.site

Portfolio of Diana Tsiolkovska (UGC & AI creator) plus free AI guides that bring people to her Instagram and to paid work.
Static HTML/CSS/vanilla JS on GitHub Pages (`CNAME` → diana-creator.site). No build step, no framework, no npm deps on the site.

## Map
- `index.html` — homepage in design B (static HTML: 23 video cards, reviews, brands, services, FAQ); styles
  `src/css/site.css` (tokens, shared components) + `src/css/home.css`; behaviour `src/js/home.js` (classic script: video
  player, tabs). `src/data/*.json` is the source of truth for brands, videos and reviews — copy is checked against it.
- `guides/index.html` — guides hub in design B (`site.css` + `src/css/hub.css`): one `<li>` row per guide, newest first,
  `data-cat` for the filter (inline script), JSON-LD `CollectionPage` + `ItemList` + `BreadcrumbList`.
- `guides/<slug>/index.html` — one guide per folder, media next to it (`images/`, `videos/`). Page JS is inline at the end.
  Guides moved to design B (`kino-z-konem`, `avtovoronka`) load `site.css` + `src/css/guide-b.css`; the rest still load
  `src/css/guide.css` → `components/guide-page.css` (old dark design) until they are migrated.
- `sitemap.xml`, `robots.txt`, `404.html` (root-absolute paths only here: it is served at any depth).
- `.claude/` — skills, local tools (`.claude/tools`: checks on Playwright) and `.claude/notes/backlog.md` (postponed ideas, e.g. video hosting on Cloudflare R2). Not deployed: Jekyll skips dot-folders.

## Rules
- **Paths are relative** (`../../src/css/guide.css`, `../`). Roman opens pages straight from disk; a leading `/` breaks there.
- Ukrainian copy for readers; prompts inside guides stay in English. Typography: «лапки», apostrophe ’ or ʼ as on the page.
- Design «B · Глянцевий розворот» (redesign in progress on branch `redesign-b`): light — white + light lilac, accent
  «Баклажан» #45204F (links/kickers #7A3A86), Prata + Source Serif 4 + Onest. Guides not yet migrated keep the old dark
  design until they are. Approved design: https://claude.ai/artifact/6UwR8rpTfm1H1KksPG1dR1. Mobile first: most visitors come from Instagram on a phone (390 px, in-app browser).
- Reuse existing components (`site.css`/`guide-b.css` for design B, `guide-page.css` for old guides); a new rule must be
  generic and must not change other pages (`style-diff.mjs` on the old guides).
- Deploy = push to `main` (GitHub Pages builds in ~1 min). Commit/push only when asked.

## Skills (`.claude/skills/`)
| Task | Skill |
|---|---|
| New guide or a change to one | `new-guide` (structure, hub, sitemap, meta) + `guide-ui` (look) |
| Any guide that mentions HooksBy | `hooksby-guide` (links to sign-up with UTM, prices/promos, structure) |
| Any visual change | `guide-ui`, then `site-check` |
| "перевір", before a commit | `site-check` |
| After a push / "задеплой" | `deploy-check` |
| Headlines, descriptions, CTAs, anything that should sell | `site-copy`, then `humanizer-uk` |
| Search, sharing previews, "видимість" | `seo-visibility` |

"Not checked in a browser" is not an acceptable report for a change a visitor sees.

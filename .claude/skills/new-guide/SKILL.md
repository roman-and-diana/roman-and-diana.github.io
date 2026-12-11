---
name: new-guide
description: How to add or change a guide (tutorial) page on diana-creator.site — folder layout, head/meta template, sections, inline JS for copy and switches, media, and wiring it into the hub, its JSON-LD and sitemap.xml. Use when the user asks for a new guide/туторіал/гайд, a new prompt page, or edits to an existing one (frontend work on the site).
---

# New guide / guide change

Read `guide-ui` before the first visual change. Look at the closest existing guide and copy its structure; do not
start from a blank file.

| Guide type | Closest example |
|---|---|
| One long prompt, switches that rebuild it | `guides/gclass-birthday/` |
| Several prompts, scenario cards | `guides/ceiling/`, `guides/phone-screen/` |
| Video gallery with download | `guides/insert-yourself/` |
| Step-by-step app tutorial with screenshots | `guides/avtovoronka/`, `guides/instagram-telegram/` |
| Before/after, costs | `guides/mashyna-mrii/` |
| Many short commands (camera angles) | `guides/rakursy/` |

## 1. Files
- `guides/<slug>/index.html`; slug in Latin, lowercase, hyphens, readable (`kino-z-konem`).
- Media beside it: `guides/<slug>/images/*.jpg|webp`, `videos/*.mp4` + poster `.jpg`. Images ≤ ~200 KB, max 1080 px wide;
  video H.264, ≤ ~5 MB per clip (`optimize-media.sh` shows the ffmpeg settings).
- All paths relative: `../../src/css/guide.css`, `../../assets/me.png`, `../` (hub), `../../` (home).

## 2. Head (copy from the example and change every value)
`<html lang="uk">`, viewport with `viewport-fit=cover`, `<title>` (≤ 60 chars: result + model), meta description
(120–160 chars: what you get, for whom), canonical `https://diana-creator.site/guides/<slug>/`, `theme-color #03000a`,
og:* and twitter:* (title, description, url, image), favicons, Google Fonts link, `guide.css`, JSON-LD `Article`
(headline, description, url, inLanguage uk, image, author/publisher Diana, `isPartOf` the hub). See `seo-visibility`.

## 3. Body skeleton
`.global-background` → `.floating-cta` (DM) → `header.hero` → `main.wrap` with sections (how it works → what to prepare
→ prompt(s) → tips → author) → `footer`. Exactly one `h1`. Section ids for in-page links (`#photos`, `#prompt`).

## 4. Inline JS (end of body)
- Plain ES5-style IIFE like the existing guides; no modules (modules are CORS-blocked when opened from disk), no libraries.
- Copy button: text from a data attribute or built string, `navigator.clipboard.writeText` when `isSecureContext`, else
  the hidden-textarea `execCommand('copy')` fallback; label changes to «Скопійовано ✓» for ~1.5 s.
- Switches (`.seg` with `data-key`): one `state` object → one `render()` that rebuilds every dependent part (prompt,
  upload order, counters). Never keep two copies of the prompt text in sync by hand.
- The page must still show a usable prompt with JS off (render the default state in HTML).

## 5. Wire it into the site (a guide nobody can reach does not exist)
1. `guides/index.html`: a `.guide-card` (icon, `.guide-tags`, `h2.guide-title`, `.guide-desc`, `.guide-meta`) — newest
   first, unless Roman says otherwise; plus an `Article` entry in the hub's JSON-LD `ItemList`.
2. `sitemap.xml`: `<url>` with `<loc>https://diana-creator.site/guides/<slug>/</loc>`, monthly, 0.7.
3. Optional: link from a related guide's tips or ending if it is genuinely the next step.

## 6. Copy
Headline, lede, card descriptions, CTA labels → `site-copy`, then a `humanizer-uk` pass. Prompts stay English and are
not "humanized".

## 7. Done means
`site-check` passes (0 static errors; screenshots at 360/390/1280 read, findings on this page fixed or explained), the
copy button and every switch were clicked in the shot run (`#click=`), and the report lists what a human should still
try on a real phone (copy inside Instagram, video download). Then commit when asked; deploy via `deploy-check`.

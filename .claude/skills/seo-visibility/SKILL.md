---
name: seo-visibility
description: Visibility of diana-creator.site — Google search, link previews in Instagram/Telegram/Facebook, structured data, sitemap, internal links, speed, analytics. Use when adding a page (its meta), when asked about "видимість", SEO, why a link preview looks wrong, how people find the guides, or for a site-wide audit.
---

# Visibility — found in search, looks right when shared

Most traffic comes from Instagram links (bio, DMs, HooksBy funnels sending a guide link). So the **link preview** and
**speed on a phone** matter as much as Google. Second source: Google searches in Ukrainian for a prompt or an effect
("промпт стеля провалюється seedance", "як зробити автоворонку в інстаграм").

## Per page (checked by `node .claude/tools/check-static.mjs`)
- `<title>` ≤ ~60 chars: the result + the tool, brand at the end if room (`… | Diana Tsiolkovska`). Words people type.
- Meta description 120–160 chars: what the reader gets + for whom; same promise as the lede.
- `link rel=canonical` = the clean URL with trailing slash `https://diana-creator.site/guides/<slug>/`.
- One `h1`; `h2` per section with plain words (they become search snippets and sitelinks).
- Open Graph + Twitter: og:title (short, no brand), og:description, og:url = canonical, og:image (absolute URL,
  1200×630 or at least 600 px wide; a guide-specific image beats the shared `assets/me.png`), og:locale `uk_UA`.
  Telegram and Instagram cache previews — after changing og:image, test the URL in a fresh chat or with `?v=2`.
- JSON-LD `Article` on every guide (author/publisher = Diana, `isPartOf` the hub); `HowTo` only if the page really is
  numbered steps with a result. The hub keeps an `ItemList` of all guides. Never mark up content that is not on the page.
- Images: descriptive `alt`, file names in Latin words (`start-frame.jpg`), `width`/`height`, lazy below the fold.

## Site level
- `sitemap.xml` lists every public page (checked); `robots.txt` points to it. `lastmod` only if kept true.
- Internal links: every guide reachable from the hub; hub from every guide (`.backlink`, `.btn-guides`, footer);
  related guides link each other where it helps the reader (e.g. both HooksBy funnels).
- Speed: no new JS libraries; fonts only the families already loaded; video `preload` none/metadata with a poster;
  images compressed (≤ ~200 KB). Heavy pages: check Lighthouse in Chrome or PageSpeed Insights for the live URL.
- Analytics: GA (`gtag`) is on `index.html` and `guides/index.html` only — guide pages are not measured yet. Adding it
  to guides is a site-wide change: ask Roman first (and note it needs no cookie banner only if IP-anonymised GA4 is
  acceptable to them).
- Google Search Console: there is no verification meta in the repo. If Roman wants search data, he verifies the
  domain (DNS TXT at the registrar is cleanest) and submits `https://diana-creator.site/sitemap.xml`. Do not add a
  verification tag without his code.

## Audit procedure ("перевір видимість")
1. `node .claude/tools/check-static.mjs` → fix errors; warnings on titles/descriptions are a copy task (`site-copy`).
2. Live: `curl -s https://diana-creator.site/guides/<slug>/ | grep -E 'og:|canonical|<title'` after deploy.
3. Preview check: open the URL in Chrome and read the meta via `javascript_tool`, or paste into a Telegram chat (Roman).
4. Report per page: title/description lengths, missing og:image specificity, JSON-LD presence, internal links in/out,
   and the 3 changes with the most effect. Do not promise rankings.

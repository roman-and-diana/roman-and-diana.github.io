---
name: guide-ui
description: Visual and UX rules for diana-creator.site — use BEFORE building or restyling a guide, the guides hub, a homepage section, a card, a switch, a CTA or anything a visitor looks at. Keeps pages in the existing guide design system, readable on a phone from Instagram, and free of the generic AI-template look. Not needed for copy-only or meta-only changes.
---

# Guide UI — clear on a phone, in Diana's style

Priority: **the visitor gets the result → the page is fast on a phone → it looks like Diana's site.**
A guide is done when someone who came from a Reel can copy the prompt and knows what to upload within one scroll of the
section they need.

## Who looks at it
- Most traffic: Instagram in-app browser on a phone, 360–430 px, often one thumb, often with weak mobile data.
- They came for one thing (the prompt, the steps). Everything else (profile, other guides, DM) comes after they got it.

## Use what exists (never re-invent)
**Design B guides** (`kino-z-konem`, `avtovoronka`; every guide once migrated) load `src/css/site.css` + `src/css/guide-b.css`:
`.mast--guide` with `.crumbs`, `.feature` cover (`--shot` for app screenshots) with h1 + `.kick`, `.lede`, `.facts-line`,
`.hb` product box, `.def` one-line definition, `.gbody` (+ `.aside`), `.gsteps > .step` (`--shot`, `.path`, `.opt`),
`.flow`, `.jump`, `.pbox` with `.ph`, `.pact`, `pre.prompt`, `.field` + `.seg`, `.tl` timeline, `.fixes`, `details` FAQ,
`.plans`, `.after`, `.related` with `.rows > li > a.row`, `.finale`, `.authorband .sig`, `.float`. Copy the closest of
those two pages. Everything below is the old dark system, still used by the guides not migrated yet.

Guide pages load `src/css/guide.css` → `components/guide-page.css`. Its vocabulary (grep the `/* ---------- name` headers):
- Hero: `.hero` with the `.ceiling` grid signature, `.backlink` «← Всі гайди», `.eyebrow`, `h1` with one `.accent` word,
  `.lede`, `.chips` (format / model / length), `.author` pill.
- Sections: `<section>` + `.sect-head` (`.sect-num` label + `h2`). Steps: `.steps > .step` (`.step__n` 01/02/03).
- Prompts: `.cards > article.card` (`.card--feature` for the "start here" one), `.prompt` with `.prompt__label` /
  `.prompt__tool`, `.copy` (gradient pill, main action) and `.copy--ghost` (secondary), `.tok` placeholders, `.tok--ref`
  for @image refs, `.legend` explaining placeholders, `.refs` upload order (`.must` marker).
- Controls: `.seg` segmented switch inside `.field`, `.seg-row` state line. Tips: `.tips` / `.tip` / `.tip--bad`,
  `.tips--split`. Media: photo card 9:16, before/after slider, `.vcard` video gallery with download.
- Ending: `.profile` card → `.cta-stack` (`.btn-cta` subscribe, `.btn-primary` DM, `.btn-guides` hub) → `footer`.
- Tokens: `--pink`, `--lilac`, `--gold`, `--muted`, `--surface`, `--line`, `--radius-*` from `variables.css`. Fonts:
  Unbounded (headings), Manrope (body), JetBrains Mono (prompts, tokens). No raw hex in a page; a new colour is a token.
- Extend a component with a modifier (`.tips--split`) before inventing a new one. A new rule in `guide-page.css` must be
  generic and leave every existing guide pixel-identical (check with `site-check` on two other guides).

## Character (used sparingly)
- The pink→violet gradient is the brand accent: the `.copy` button of a prompt and `.btn-cta`. One gradient action per
  card; never gradient body text.
- `.accent` on one or two words of the h1, nowhere else in the hero.
- Glass cards: 1 px `--line` border on `--surface`. No card inside a card, no border + shadow + background stacked.

## Anti-template rules
1. Hierarchy through type size, weight and space, not boxes. Left-align content; centre only the hero and the ending.
2. One main action per card (copy the prompt). Download / alternative prompt is `.copy--ghost`.
3. No filler: no emoji bullets, no subtitle that restates the heading, no "У цьому гайді ти дізнаєшся".
4. Prompts are shown in full or in a scroll box, never cut without a way to see the rest; placeholders are visibly
   highlighted and explained in `.legend`.
5. Motion only to explain (hero animation, before/after). Nothing loops by default except the hero; respect
   `prefers-reduced-motion` (both CSS files already have the block — put new animations under it).

## Phone fit (measured, not eyeballed)
- Works at 360 px: no horizontal scroll; long prompts and code wrap (`overflow-wrap: anywhere`) or scroll inside their box.
- Touch targets ≥ 40 px on phones (buttons, `.seg` options, copy). `.seg` options stay on one row — if the labels do
  not fit at 360 px, shorten them or stack the switch vertically on purpose.
- Button / chip / tab labels are not clipped; a CTA may wrap only if designed as two lines.
- Text blocks ≤ ~70 characters per line; body 17 px on guides.
- Images: `width`/`height` attributes (no layout jump), `loading="lazy"` below the first screen, `alt` that says what
  the picture shows. Video: poster image, `preload="none"` or `metadata`, `playsinline muted` for autoplay.
- Copy must put plain text in the clipboard (no `<span>` markup, no non-breaking spaces inside prompts) and work in
  Instagram's in-app browser: `navigator.clipboard` with the `execCommand('copy')` fallback already used on guides.

## Before reporting
Run `site-check` (static checks + screenshots at 360, 390 and 1280 px) and Read the PNGs of what you changed. Every
`wrappedGroup` / `clipped` / `offscreen` finding on your page is fixed or explained. "Not visually verified" is not an
acceptable report.

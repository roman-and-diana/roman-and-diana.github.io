---
name: hooksby-guide
description: Rules for every HooksBy tutorial on diana-creator.site (Instagram/Telegram autofunnels, comment-to-DM, HooksBy features) — where the buttons lead (straight to sign-up with UTM), how prices and promos are shown, page structure that makes people register and build a funnel, SEO/GEO, analytics. Use whenever creating or editing a guide that mentions HooksBy, together with new-guide and guide-ui.
---

# HooksBy guides — the house rules

Goal of every HooksBy guide: the reader sees the result, believes it is easy and safe, and **registers in HooksBy and
builds the funnel**. First live example: `guides/avtovoronka/`. Use it as the reference implementation.

## Links (exact)
- Every main button → **`https://hooksby.com/register?utm_source=diana-creator&utm_medium=guide&utm_campaign=<slug>&utm_content=<placement>`**.
  Placements: `hero`, `step-1`, `price`, `final`, `floating` (add new ones only with a clear name).
  Never the landing (`hooksby.com`, `/uk`): people had to click «Почати безкоштовно» there a second time.
- Pro → `https://hooksby.com/register?next=%2Fbilling&…&utm_content=price-pro` (opens billing after sign-up).
- Existing accounts → a plain text link to `https://hooksby.com/login` («Акаунт уже є? Увійди»), never as the main CTA.
- **No trailing slash before `?`**: `hooksby.com/uk/?utm…` redirects to `/uk` and drops the UTM tags. Check every new URL
  with `curl -sI` (no redirect, query kept).
- Promo code links (e.g. DIANA1) come from the HooksBy coordinator session/Roman; add them only once they are live.
- All HooksBy links `target="_blank" rel="noopener"` (no `noreferrer`, so HooksBy sees the referrer).

## Facts and prices
- Only facts verified on **https://hooksby.com/uk/pricing** (render it, the page is JS) or in the HooksBy UI, with the
  month in the page («Ціни з hooksby.com на <місяць рік>»). As of Dec 2026: free, no card: 1 Instagram і 1 Telegram-бот,
  3 active funnels, 500 спрацювань/міс; Creator Pro $12/міс, $9/міс yearly; promo −50% → $6 for the first 3 months
  if taken by 31 Dec 2026. Re-check before each new guide.
- **Promos with an end date**: HTML (and JSON-LD) carry the regular price; a small script shows the promo
  (`data-promo` / `data-promo-off`) only until the deadline (Kyiv time). The page must stay true after the promo ends.
- Wording: HooksBy describes itself as «український сервіс для блогерів, експертів і невеликих магазинів»;
  «1 Telegram-бот» (not «1 Telegram»); official Instagram login, HooksBy never sees the Instagram password.
- Feature names, menu paths and button labels exactly as in the HooksBy UI (uk), checked on real screenshots.

## Page structure (in this order)
1. Hero: eyebrow, h1 with the search phrase as a kicker («Автоворонка в Instagram:» + the promise), 2-sentence lede,
   **main button in the first phone screen** + hint («Реєстрація в HooksBy · без картки»), chips, author + «оновлено».
2. Result first: the DM/what the follower sees (screenshot) + 3-point flow. A later step that shows the same screen
   links back to it instead of repeating the image.
3. Clickable step summary → step cards (screenshot + menu path + 1–2 short paragraphs). Step 1 is the sign-up itself
   (no «go to the landing» step). Optional/Pro steps carry a «Pro · за бажанням» badge and can be skipped.
4. «Скільки коштує» (free vs Pro) + the main button again; «Швидкі фікси» (real failure → fix); FAQ (price, safety,
   what you need, how it differs from ManyChat, the definition), collapsed `<details>`, same text as FAQPage JSON-LD.
5. Related HooksBy guides → final CTA band («Створити воронку в HooksBy») → author block → footer.

## Stable anchors
Step cards keep their `id="step-N"` forever, even if steps are removed or renumbered on screen — other guides
deep-link to them (`../avtovoronka/#step-2` = sign-up, `#step-3` = connect Instagram, `#step-4` = template). Keep an
alias (`<span id="step-1"></span>`) when a step disappears. Cross-link HooksBy guides to each other where it is the
reader's next step.

## SEO / GEO
- Title ≤ 60, description 120–160 with the phrase people type («автоворонка в інстаграм», «автовідповідь на коментарі
  в Instagram», «розсилка в директ за коментар»), one-sentence definition near the top, facts as text (not only in
  screenshots), og:image 1200×630 (render it from HTML with Playwright, see the avtovoronka og.jpg), HowTo (steps with
  text + image + url), FAQPage, BreadcrumbList, datePublished/dateModified.
- Add the guide to the hub (newest first), hub JSON-LD and sitemap.xml (`new-guide` skill).

## Analytics
GA (G-055CLTDZQ2) on the page; every HooksBy link sends `hooksby_click` with `<slug>:<utm_content>` (copy the script
from avtovoronka). One UTM placement per button, so HooksBy's sign-up data shows which button works.

## Before publishing
`site-check` (static + 360/390/1280 shots, every button label on one line, taps ≥ 44 px), `curl` every HooksBy URL
(200, no redirect), prices re-checked on hooksby.com that day, then `deploy-check`. Manual on a real phone: tap a
button inside Instagram's in-app browser and confirm the sign-up page opens.

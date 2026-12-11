---
name: site-copy
description: Copy that sells on diana-creator.site — homepage offer for brands, guide headlines and ledes, hub cards, CTA labels, meta descriptions, the path from a free guide to a follow, a DM or a paid order. Use when writing or rewriting any visitor-facing text on the site, or when asked "щоб сайт продавав", which headline/CTA to use, or to review copy. Ukrainian copy gets a humanizer-uk pass after.
---

# Site copy — clear, specific, and leading somewhere

Adapted from the HooksBy `copywriting` skill for this site. Full AI-tell blacklist: `references/ai-tells.md`.

## What the site sells (read before writing)
- **Brands** (homepage `index.html`): UGC and AI video by Diana — Reels/TikTok ads, product videos. Proof on the page:
  portfolio, brand logos, reviews, "готові відео за 48 годин". Goal: a DM / Instagram contact (`.btn-cta`,
  `.floating-cta`, service buttons). Analytics counts these clicks (`data-cta` → `contact_click`: `src/js/home.js` on home, inline script on the hub).
- **Creators and beginners** (guides): free prompts and tutorials. Goal, in order: they get the result → follow
  @diana.tsiolkovska → come back for more guides → some of them DM for collabs or recommend her to brands.
- A guide is also proof of skill for brands: "this person knows Seedance / Nano Banana / HooksBy inside out".

## Before writing — diagnose
| Situation | Job |
|---|---|
| A. Blank brief ("напиши опис гайду") | Build it from the guide's real content: what the reader gets, in which tool, how long it takes. No invented numbers. |
| B. Diana's or Roman's draft with a voice | Keep their words and angle; fix the buried lead, vague lines, AI tells. |
| C. Point edit ("заголовок коротший") | Change only that, plus the minimum around it. |
State the diagnosis in one line before the draft.

## Rules for every line
Three questions: **can the reader picture it?** (a scene, a result on screen) · **can it be checked?** (15 seconds,
Seedance 2.0, 3 photos) · **could any other prompt site write it?** If yes, rewrite with what is specific to this guide.
Two of three passes → sharpen; fewer → rewrite or flag `[NEED: …]`. Never invent stats, reviews, follower counts,
results or brand names; facts come from the page, `src/data/*.json`, or Roman.

## Where words go
- **Guide h1**: the result the reader will have, in their words ("Жінка провалюється крізь стелю"), one `.accent` word.
  Not "Гайд по…", not the model name first.
- **Lede (1–3 sentences)**: what you change vs what stays; the one bold line is the promise.
- **Chips**: format facts only (`1 промпт · EN`, `Seedance 2.0`, `9:16 · 15 с`).
- **Hub card**: title = the visual result; description = scene + what you change, ≤ 2 lines on a phone; meta row =
  count · model · one benefit.
- **Steps**: verb first, one action each («Підбери фото», «Заповни промпт», «Завантаж у Seedance 2.0»).
- **Tips**: concrete fixes for real failures ("якщо обличчя пливе — …"), not general advice.
- **CTA labels**: verbs, and they say where they lead: «Копіювати промпт», «Написати мені», «Підписатись
  @diana.tsiolkovska», «Безкоштовні гайди». One gradient CTA per block.
- **The ending of a guide** is the selling moment: the reader just got value. Profile card → follow → DM. A line that
  connects the guide to what Diana does for brands is allowed once, if true and specific.
- **Homepage**: outcome for the brand first (more sales / content that looks native in Reels), proof right after
  (logos, numbers that exist), one clear way to start (DM). Objections answered in FAQ, not in the hero.
- **Meta description / og:description**: see `seo-visibility`; same promise as the lede, 120–160 chars.

## Style
Ukrainian, «ти» to the reader, short sentences, uneven rhythm. Simple words. No exclamation marks in a row, no emoji
bullets, no "У цьому гайді ти дізнаєшся", no "не просто…, а…", no "Відкрий для себе". English model and tool names
stay as they are (Seedance 2.0, Nano Banana, Higgsfield). Prompts themselves are English and are never rewritten for style.

## Before delivering
1. Self-check from `references/ai-tells.md` (banned patterns, every sentence over 20 words, read aloud).
2. `humanizer-uk` pass on the Ukrainian text (register: landing/marketing; channel: site → non-breaking spaces where
   the page already uses them).
3. Check the length on the page: a hub card description and a CTA label at 360 px via `site-check` screenshots.
4. Give 2–3 options only for the headline or the main CTA; everything else as one finished version.

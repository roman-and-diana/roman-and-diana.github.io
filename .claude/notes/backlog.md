# Backlog — ideas to come back to

Not deployed (Jekyll skips dot-folders). Newest first. Each item: what, why, what we know, who decides.

## Video hosting: move portfolio videos to Cloudflare R2 (decided to postpone, 2026-12-11)
- **Why:** videos live in git: `assets/video` is ~421 MB, `.git` ~724 MB. Every re-encode adds new files to history forever;
  GitHub's soft repo limit is ~1 GB and GitHub Pages has a soft 100 GB/month bandwidth limit.
- **Plan:** Cloudflare R2 bucket (10 GB free, no egress fees) on a subdomain such as `media.diana-creator.site`;
  same MP4 files and the same custom player, only the `src` URLs change. Roman creates the Cloudflare account and DNS
  record; the rest is code.
- **Together with it:** two renditions per video via `<source media>` — 720p for phones, 1080p for desktop.
  Measured on `gerdan_ai_sky` (orig 9.5 MB, 1080p ~5 Mbit/s), VMAF phone model:
  - H.264 1080p CRF 24: 6.3 MB (−34%), VMAF 99.98
  - H.264 720p CRF 23: 3.4 MB (−64%), VMAF 98.9
  - AV1 720p (svt-av1 crf 34): 2.0 MB (−79%), VMAF 99.0 — needs an H.264 fallback (older iPhones lack AV1)
- **Not chosen:** Bunny Stream / Cloudflare Stream (HLS, per-minute pricing) — overkill for ~23 short clips.
- **Already done instead (redesign):** WebP posters instead of 1536×2752 PNGs (~14 MB of the 15 MB homepage load).

## SEO, later
- Google Search Console: verify the domain (DNS TXT) and submit `https://diana-creator.site/sitemap.xml` — Roman.
- GA on all guide pages (currently only home, hub, avtovoronka).

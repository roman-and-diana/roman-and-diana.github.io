#!/usr/bin/env node
// Headless screenshots of the site at given widths, plus layout defects per shot (ui-detector.mjs),
// console errors and failed same-origin requests. Serves the repo itself, so no dev server is needed.
// Runbook: .claude/skills/site-check/SKILL.md
//
//   node .claude/tools/ui-shot.mjs --out <dir> [--widths 360,390,1280] [--height 844] [--full]
//        [--all] [--base https://diana-creator.site] "/guides/ceiling/" "/guides/gclass-birthday/#click=0" ...
//
//   --all      every page: /, /guides/, each guides/<slug>/, /404.html
//   --full     full-page screenshot instead of one viewport
//   --base     check a live site instead of the local repo (e.g. right after a deploy)
//   route#click=<exact text>[@N][>>next]   clicks before the shot (N-th visible element with that text)
//   route#scroll=<css selector>            scrolls that element to the top before the shot
//   Git Bash: prefix with MSYS_NO_PATHCONV=1, or "/guides/" turns into a Windows path.
//
// Exit code 1 when a hard defect is found: horizontal scroll, console error, failed request, broken image.
// Detector findings (clipped, wrappedLabel, offscreen, smallTarget) are a reason to look at the PNG, not an automatic bug.
import { createServer } from "node:http";
import { mkdirSync, readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, extname, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { inspect } from "./ui-detector.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? (args.splice(i, 1), true) : false;
};
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args.splice(i, 2)[1] : fallback;
};
const out = opt("out", join(ROOT, ".claude", "tools", "shots"));
const widths = opt("widths", "390,1280").split(",").map(Number);
const height = Number(opt("height", "844"));
const remoteBase = opt("base", "");
const full = flag("full");
const all = flag("all");

const routes = [...args];
if (all) {
  routes.push("/", "/guides/");
  for (const d of readdirSync(join(ROOT, "guides"), { withFileTypes: true })) {
    if (d.isDirectory() && existsSync(join(ROOT, "guides", d.name, "index.html"))) routes.push(`/guides/${d.name}/`);
  }
  routes.push("/404.html");
}
if (!routes.length) throw new Error("no routes given (pass routes or --all)");

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon", ".mp4": "video/mp4", ".webm": "video/webm",
  ".xml": "application/xml", ".txt": "text/plain", ".woff2": "font/woff2",
};

// Minimal static server shaped like GitHub Pages: /dir/ → dir/index.html, unknown path → 404.html with status 404.
function serve() {
  const server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = join(ROOT, p);
    if (!file.startsWith(ROOT) || p.includes("/.")) file = "";
    if (file && existsSync(file) && statSync(file).isDirectory()) {
      if (!p.endsWith("/")) { res.writeHead(301, { Location: p + "/" }); return res.end(); }
      file = join(file, "index.html");
    }
    if (!file || !existsSync(file)) {
      res.writeHead(404, { "Content-Type": TYPES[".html"] });
      return res.end(readFileSync(join(ROOT, "404.html")));
    }
    res.writeHead(200, { "Content-Type": TYPES[extname(file).toLowerCase()] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

const server = remoteBase ? null : await serve();
const base = remoteBase || `http://127.0.0.1:${server.address().port}`;
const origin = new URL(base).origin;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let hard = 0;

try {
  for (const width of widths) {
    const mobile = width < 768;
    const context = await browser.newContext({
      viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1,
      colorScheme: "dark", locale: "uk-UA", reducedMotion: "reduce",
    });
    const page = await context.newPage();
    for (const spec of routes) {
      const [routeAndScroll, clickSpec] = spec.split("#click=");
      const [route, scrollSel] = routeAndScroll.split("#scroll=");
      const consoleErrors = [];
      const failed = [];
      const onConsole = (m) => m.type() === "error" && consoleErrors.push(m.text().slice(0, 160));
      const onError = (e) => consoleErrors.push(String(e).slice(0, 160));
      const onResponse = (r) => {
        if (r.status() >= 400 && r.url().startsWith(origin) && !(route === "/404.html" && r.url().endsWith("/404.html"))) {
          failed.push(`${r.status()} ${r.url().slice(origin.length)}`);
        }
      };
      // A lazy image the browser cancels while scrolling is not a broken file
      const onFailed = (r) => r.url().startsWith(origin) && !/ERR_ABORTED/.test(r.failure()?.errorText || "") &&
        failed.push(`ERR ${r.failure()?.errorText || ""} ${r.url().slice(origin.length)}`);
      page.on("console", onConsole); page.on("pageerror", onError);
      page.on("response", onResponse); page.on("requestfailed", onFailed);

      await page.goto(base + route, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      for (const step of clickSpec ? clickSpec.split(">>") : []) {
        const [text, nth] = step.split("@");
        const loc = page.getByText(text, { exact: true }).locator("visible=true").nth(Number(nth || 1) - 1);
        if (await loc.count()) { await loc.click(); await page.waitForLoadState("networkidle"); }
        else console.log(`  click «${step}»: not found`);
      }
      if (scrollSel) {
        const target = page.locator(scrollSel).first();
        if (await target.count()) await target.evaluate((el) => el.scrollIntoView({ block: "start" }));
        else console.log(`  scroll «${scrollSel}»: not found`);
      }
      await page.waitForTimeout(150);

      const info = await inspect(page);
      const file = join(out, `${spec.replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, "") || "home"}_${width}.png`);
      await page.screenshot({ path: file, fullPage: full });
      page.off("console", onConsole); page.off("pageerror", onError);
      page.off("response", onResponse); page.off("requestfailed", onFailed);

      const isHard = info.horizontalOverflow || consoleErrors.length || failed.length || info.brokenImages.length;
      if (isHard) hard++;
      const soft = ["clipped", "wrappedLabel", "wrappedGroup", "offscreen", "smallTarget"].map((k) => `${k}:${info[k].length}`).join(" ");
      console.log(`${isHard ? "✗" : "✓"} ${spec} @${width}  ${soft}  → ${file}`);
      const detail = { ...info, consoleErrors, failed };
      for (const k of Object.keys(detail)) if (Array.isArray(detail[k]) && !detail[k].length) delete detail[k];
      delete detail.path;
      if (!detail.allowed) delete detail.allowed;
      if (!detail.horizontalOverflow) delete detail.horizontalOverflow;
      if (Object.keys(detail).length) console.log("   ", JSON.stringify(detail));
    }
    await context.close();
  }
} finally {
  await browser.close();
  server?.close();
}
console.log(hard ? `\n${hard} shot(s) with hard defects` : "\nno hard defects");
process.exit(hard ? 1 : 0);

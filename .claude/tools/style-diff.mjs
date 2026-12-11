#!/usr/bin/env node
// CSS regression check: computed style of every element, local repo vs the live site, per page and width.
// Use after changing shared CSS (guide-page.css, base.css …) to prove pages you did not mean to touch are unchanged.
//   node .claude/tools/style-diff.mjs                        all guides except the ones changed vs HEAD
//   node .claude/tools/style-diff.mjs ceiling rakursy        only these guide slugs ("/" = home, "hub" = /guides/)
// Exit 1 when a page differs; prints the first differing elements.
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import { chromium } from "playwright";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const LIVE = "https://diana-creator.site";
const changed = execSync("git status --porcelain", { cwd: ROOT, encoding: "utf8" });
let slugs = process.argv.slice(2);
if (!slugs.length) {
  slugs = readdirSync(join(ROOT, "guides"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !changed.includes(`guides/${d.name}/`)).map((d) => d.name);
}
const pathOf = (s) => (s === "/" ? "/" : s === "hub" ? "/guides/" : `/guides/${s}/`);

const server = createServer((req, res) => {
  let f = join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html");
  if (!f.startsWith(ROOT) || !existsSync(f)) { res.writeHead(404); return res.end(); }
  res.end(readFileSync(f));
}).listen(0, "127.0.0.1");
await new Promise((r) => server.on("listening", r));
const LOCAL = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const dump = async (url, width) => {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: "reduce" });
  await page.goto(url, { waitUntil: "networkidle" });
  const rows = await page.evaluate(() => [...document.querySelectorAll("body *")].map((e) => {
    const s = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    return `${e.tagName.toLowerCase()}.${String(e.className).trim().split(/\s+/)[0] || ""} ` +
      [s.display, s.margin, s.padding, s.color, s.backgroundColor, s.fontSize, s.textDecorationLine, Math.round(r.width), Math.round(r.height)].join("|");
  }));
  await page.close();
  return rows;
};

let bad = 0;
for (const slug of slugs) {
  for (const width of [390, 1280]) {
    const [live, local] = [await dump(LIVE + pathOf(slug), width), await dump(LOCAL + pathOf(slug), width)];
    const diffs = live.map((row, i) => (row !== local[i] ? `  live:  ${row}\n  local: ${local[i]}` : null)).filter(Boolean);
    if (live.length !== local.length) diffs.unshift(`  element count ${live.length} → ${local.length}`);
    console.log(`${diffs.length ? "✗" : "✓"} ${pathOf(slug)} @${width}${diffs.length ? ` — ${diffs.length} difference(s)` : ""}`);
    if (diffs.length) { bad++; console.log(diffs.slice(0, 3).join("\n")); }
  }
}
await browser.close();
server.close();
process.exit(bad ? 1 : 0);

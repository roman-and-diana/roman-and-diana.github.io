#!/usr/bin/env node
// Static checks of the site, no browser: what breaks silently on GitHub Pages or when a page is opened from disk.
//   node .claude/tools/check-static.mjs            all pages
//   node .claude/tools/check-static.mjs guides/x    only pages under that folder (hub/sitemap checks still run for it)
// Exit 1 on any error; warnings are printed but do not fail.
import { readFileSync, readdirSync, existsSync, statSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SITE = "https://diana-creator.site";
const only = process.argv[2]?.replace(/\\/g, "/").replace(/\/$/, "");
const errors = [];
const warnings = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const warn = (file, msg) => warnings.push(`${file}: ${msg}`);

const pages = [];
const walk = (dir) => {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (d.name.startsWith(".") || d.name === "node_modules") continue;
    const p = join(dir, d.name);
    if (d.isDirectory()) walk(p);
    else if (d.name.endsWith(".html")) pages.push(relative(ROOT, p).split(sep).join("/"));
  }
};
walk(ROOT);

const hub = readFileSync(join(ROOT, "guides/index.html"), "utf8");
const sitemap = readFileSync(join(ROOT, "sitemap.xml"), "utf8");
const sitemapLocs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

// Live URL of a page file: guides/x/index.html → https://…/guides/x/
const urlOf = (file) => `${SITE}/${file.replace(/(^|\/)index\.html$/, "$1")}`;
const attr = (html, re) => html.match(re)?.[1];
// Attribute values of a tag, whatever the attribute order or line breaks: meta(html, "name", "description").content
const tag = (html, name, key, value) => {
  for (const m of html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "g"))) {
    const attrs = Object.fromEntries([...m[0].matchAll(/([\w:-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]));
    if (attrs[key] === value) return attrs;
  }
  return null;
};

for (const file of pages) {
  if (only && !file.startsWith(only)) continue;
  const html = readFileSync(join(ROOT, file), "utf8");
  const dir = dirname(join(ROOT, file));
  const isGuide = /^guides\/[^/]+\/index\.html$/.test(file);
  const isPublic = file !== "404.html";

  // 1. Every local href/src resolves on disk, relative (opened from disk: a leading "/" means C:\).
  for (const m of html.matchAll(/\s(?:href|src|poster|data-src)="([^"]+)"/g)) {
    const url = m[1];
    if (/^(https?:|mailto:|tel:|#|data:|javascript:)/.test(url) || url.startsWith("//")) continue;
    if (url.startsWith("/") && file === "404.html") continue; // served at any depth: only root-absolute works there
    if (url.startsWith("/")) { err(file, `root-absolute path "${url}" breaks when opened from disk — make it relative`); continue; }
    const target = join(dir, decodeURIComponent(url.split(/[?#]/)[0]));
    const ok = existsSync(target) && (!statSync(target).isDirectory() || existsSync(join(target, "index.html")));
    if (!ok) err(file, `broken link "${url}"`);
  }
  for (const m of html.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
    const url = m[2];
    if (/^(https?:|data:|#)/.test(url)) continue;
    if (!existsSync(join(dir, url.split(/[?#]/)[0]))) err(file, `broken inline url(${url})`);
  }

  // 2. Markup basics.
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))];
  if (dup.length) err(file, `duplicate id: ${dup.join(", ")}`);
  for (const m of html.matchAll(/href="#([^"]+)"/g)) if (!ids.includes(m[1])) err(file, `anchor #${m[1]} has no target`);
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt=/.test(m[0])) err(file, `<img> without alt: ${m[0].slice(0, 80)}`);
    if (!/\swidth=/.test(m[0]) || !/\sheight=/.test(m[0])) warn(file, `<img> without width/height (layout jumps): ${m[0].slice(0, 80)}`);
  }
  for (const m of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) {
    if (!/rel="[^"]*noopener/.test(m[0])) warn(file, `target=_blank without rel="noopener": ${m[0].slice(0, 80)}`);
  }

  // 3. JSON-LD parses; inline scripts compile (modules via node --check).
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch (e) { err(file, `JSON-LD does not parse: ${e.message}`); }
  }
  for (const m of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
    const attrs = m[1] || "";
    if (/src=|ld\+json/.test(attrs) || !m[2].trim()) continue;
    const tmp = mkdtempSync(join(tmpdir(), "site-js-"));
    const f = join(tmp, /type="module"/.test(attrs) ? "s.mjs" : "s.cjs");
    writeFileSync(f, m[2]);
    try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); }
    catch (e) { err(file, `inline script syntax error: ${String(e.stderr).split("\n").find((l) => /Error/.test(l))}`); }
    finally { rmSync(tmp, { recursive: true, force: true }); }
  }

  // 4. SEO / sharing meta on public pages.
  if (!isPublic) continue;
  const title = attr(html, /<title>([^<]*)<\/title>/);
  const desc = tag(html, "meta", "name", "description")?.content;
  const canonical = tag(html, "link", "rel", "canonical")?.href;
  if (!/<html\b[^>]*\slang="uk"/.test(html)) err(file, `<html lang="uk"> missing`);
  if (!/name="viewport"/.test(html)) err(file, "viewport meta missing");
  if (!title) err(file, "<title> missing");
  else if (title.length > 70) warn(file, `title is ${title.length} chars (Google shows ~60)`);
  if (!desc) err(file, "meta description missing");
  else if (desc.length < 70 || desc.length > 170) warn(file, `description is ${desc.length} chars (aim 120–160)`);
  if (canonical !== urlOf(file)) err(file, `canonical "${canonical}" ≠ ${urlOf(file)}`);
  for (const p of ["og:title", "og:description", "og:image", "og:url"]) {
    if (!tag(html, "meta", "property", p)) err(file, `${p} missing`);
  }
  const ogUrl = tag(html, "meta", "property", "og:url")?.content;
  if (ogUrl && ogUrl !== urlOf(file)) err(file, `og:url "${ogUrl}" ≠ ${urlOf(file)}`);
  const h1 = (html.match(/<h1\b/g) || []).length;
  if (h1 !== 1) err(file, `${h1} <h1> on the page (need exactly 1)`);
  if (!sitemapLocs.includes(urlOf(file))) err(file, `not in sitemap.xml (${urlOf(file)})`);

  // 5. A guide is reachable: card on the hub, Article in the hub JSON-LD, its own Article JSON-LD.
  if (isGuide) {
    const slug = file.split("/")[1];
    if (!hub.includes(`href="${slug}/"`)) err(file, `no card on guides/index.html (href="${slug}/")`);
    if (!hub.includes(`"url": "${SITE}/guides/${slug}/"`)) err(file, "missing from the hub JSON-LD ItemList");
    if (!/"@type":\s*"(Article|HowTo)"/.test(html)) warn(file, "no Article/HowTo JSON-LD (search engines get less context)");
    // Design B guides load site.css + guide-b.css; guides not migrated yet keep guide.css.
    if (!html.includes('href="../../src/css/guide.css"') && !html.includes('href="../../src/css/guide-b.css"'))
      warn(file, "loads neither ../../src/css/guide.css nor ../../src/css/guide-b.css");
  }
}

// 6. sitemap points only at pages that exist.
for (const loc of sitemapLocs) {
  const path = loc.replace(SITE, "").replace(/^\//, "");
  const file = path === "" || path.endsWith("/") ? `${path}index.html` : path;
  if (!existsSync(join(ROOT, file))) errors.push(`sitemap.xml: ${loc} has no file ${file}`);
}

for (const w of warnings) console.log(`⚠ ${w}`);
for (const e of errors) console.log(`✗ ${e}`);
console.log(`\n${pages.length} pages · ${errors.length} error(s) · ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);

/**
 * Static link check for the site: every local href/src, every in-page anchor,
 * and every absolute https://shengjie.github.io/… URL (mapped back onto the
 * checkout). External third-party URLs are listed but not fetched.
 *
 *   node tools/check-links.mjs
 *
 * Exit code 1 when something is broken.
 */

import { readdir, readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE_HOST = "shengjie.github.io";
const SKIP_DIRS = new Set([".git", ".preview", "node_modules"]);
// Templates contain {{TOKENS}} and are not pages; the build output is checked.
const SKIP_FILES = /\.tpl\.html$/;

const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join("/");

async function walk(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      await walk(path.join(dir, entry.name), out);
    } else if (entry.name.endsWith(".html") && !SKIP_FILES.test(entry.name)) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

const exists = async (abs) => {
  try {
    return await stat(abs);
  } catch {
    return null;
  }
};

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) if (text.charCodeAt(i) === 10) line += 1;
  return line;
}

/** Resolve a site-absolute path ("/cv/") or a page-relative path to a file. */
async function resolveFile(pageAbs, refPath) {
  const clean = decodeURIComponent(refPath.split("#")[0].split("?")[0]);
  let abs;
  if (clean.startsWith("/")) {
    abs = path.join(ROOT, clean.replace(/^\/+/, ""));
  } else {
    abs = path.resolve(path.dirname(pageAbs), clean);
  }
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) return null;

  const info = await exists(abs);
  if (!info) return null;
  if (info.isDirectory()) {
    const index = path.join(abs, "index.html");
    return (await exists(index)) ? index : null;
  }
  return abs;
}

const pages = await walk(ROOT);
const report = [];
const external = new Set();
let checked = 0;
let broken = 0;

for (const page of pages) {
  const html = await readFile(page, "utf8");
  const pageName = rel(page);
  const ids = new Set([...html.matchAll(/\bid\s*=\s*"([^"]*)"/g)].map((m) => m[1]));
  const refs = [
    ...html.matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/g),
  ];

  for (const match of refs) {
    const raw = (match[1] ?? match[2] ?? "").trim();
    if (!raw || raw === "#") continue;
    if (/^(mailto:|tel:|javascript:|data:)/i.test(raw)) continue;
    // Built at runtime by inline JS (e.g. `assets/kb.' + lang + '.js`).
    if (raw.includes("'") || raw.includes('"')) continue;

    const line = lineOf(html, match.index ?? 0);
    const hashIndex = raw.indexOf("#");
    const hash = hashIndex >= 0 ? raw.slice(hashIndex + 1) : "";
    const pathPart = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;

    if (!pathPart) {
      // Same-document anchor.
      if (hash && !ids.has(decodeURIComponent(hash))) {
        broken += 1;
        report.push(`${pageName}:${line}  #${hash}  (no such id on this page)`);
      }
      continue;
    }

    if (/^([a-z][a-z0-9+.-]*:)?\/\//i.test(raw) || /^[a-z][a-z0-9+.-]*:/i.test(raw)) {
      let url;
      try {
        url = new URL(raw, "https://shengjie.github.io/");
      } catch {
        continue;
      }
      if (url.hostname !== SITE_HOST) {
        external.add(url.origin);
        continue;
      }
      const target = await resolveFile(ROOT, url.pathname + url.search + url.hash);
      checked += 1;
      if (!target) {
        broken += 1;
        report.push(`${pageName}:${line}  ${raw}  (site URL has no local file)`);
        continue;
      }
      if (url.hash && !(await readFile(target, "utf8")).includes(`id="${decodeURIComponent(url.hash.slice(1))}"`)) {
        broken += 1;
        report.push(`${pageName}:${line}  ${raw}  (missing anchor ${url.hash})`);
      }
      continue;
    }

    const target = await resolveFile(page, raw);
    checked += 1;
    if (!target) {
      broken += 1;
      report.push(`${pageName}:${line}  ${raw}  (missing file)`);
      continue;
    }
    if (hash) {
      const body = await readFile(target, "utf8");
      if (!body.includes(`id="${decodeURIComponent(hash)}"`)) {
        broken += 1;
        report.push(`${pageName}:${line}  ${raw}  (missing anchor #${hash})`);
      }
    }
  }
}

console.log(`checked ${pages.length} HTML pages, ${checked} local links\n`);
for (const page of pages) console.log(`  ${rel(page)}`);

if (external.size) {
  console.log(`\nexternal origins not fetched: ${[...external].sort().join(", ")}`);
}

if (broken) {
  console.error(`\n${broken} broken link(s):\n`);
  for (const item of report) console.error(`  ${item}`);
  process.exit(1);
}

console.log("\nall local links and anchors resolve");

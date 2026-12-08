import fs from "node:fs";
import { canonicalFor, findAsset, htmlFiles, idsIn, loadRedirects, matchRedirect, publicPath } from "./dist.mjs";

const errors = [];
const redirects = loadRedirects();
const htmlByPath = new Map(htmlFiles().map((file) => [publicPath(file), file]));

function fail(message) {
  errors.push(message);
}

for (const [pathname, file] of htmlByPath) {
  const html = fs.readFileSync(file, "utf8");
  const h1s = html.match(/<h1[\s>]/g) ?? [];
  if (h1s.length !== 1) fail(`${pathname} has ${h1s.length} h1 tags`);

  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((match) => match[1]);
  const robots = html.match(/<meta name="robots" content="([^"]+)"/)?.[1] ?? "";
  if (pathname === "/404") {
    if (!robots.includes("noindex")) fail("/404 is missing noindex");
    if (canonical.length) fail("/404 should not declare a canonical");
  } else if (canonical.length !== 1) {
    fail(`${pathname} has ${canonical.length} canonicals`);
  } else if (canonical[0] !== canonicalFor(pathname)) {
    fail(`${pathname} canonical is ${canonical[0]}, expected ${canonicalFor(pathname)}`);
  } else if (canonical[0].includes("www.")) {
    fail(`${pathname} canonical uses www`);
  }

  const og = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  if (!og) fail(`${pathname} is missing og:image`);
  else {
    let ogPath;
    try {
      ogPath = new URL(og).pathname;
    } catch {
      ogPath = "";
    }
    if (!og.startsWith("https://taxpeel.co/")) fail(`${pathname} og:image is not on the apex: ${og}`);
    if (!findAsset(ogPath)) fail(`${pathname} og:image file is missing: ${ogPath}`);
  }

  const attrs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
  for (const raw of attrs) {
    if (!raw || raw.startsWith("mailto:") || raw.startsWith("tel:") || raw.startsWith("data:")) continue;
    const base = new URL(canonicalFor(pathname));
    let url;
    try {
      url = new URL(raw, base);
    } catch {
      fail(`${pathname} has an unreadable link ${raw}`);
      continue;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") continue;
    if (url.hostname !== "taxpeel.co" && url.hostname !== "www.taxpeel.co") continue;
    if (url.hostname === "www.taxpeel.co") {
      fail(`${pathname} links to www: ${raw}`);
      continue;
    }
    const targetPath = url.pathname.replace(/\/+$/, "") || "/";
    if (matchRedirect(targetPath, redirects)) continue;
    const asset = findAsset(targetPath);
    if (!asset) {
      fail(`${pathname} links to missing ${targetPath}`);
      continue;
    }
    if (url.hash && asset.endsWith(".html")) {
      const ids = idsIn(fs.readFileSync(asset, "utf8"));
      const id = decodeURIComponent(url.hash.slice(1));
      if (id && !ids.has(id)) fail(`${pathname} links to missing #${id} on ${targetPath}`);
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`link check ok (${htmlByPath.size} pages)`);

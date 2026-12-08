import fs from "node:fs";
import path from "node:path";

export const DIST = path.resolve("dist");
export const ORIGIN = "https://taxpeel.co";

export function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

export function htmlFiles() {
  return walk(DIST).filter((file) => file.endsWith(".html"));
}

export function publicPath(file) {
  let rel = path.relative(DIST, file).split(path.sep).join("/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) rel = rel.slice(0, -"/index.html".length);
  else if (rel.endsWith(".html")) rel = rel.slice(0, -".html".length);
  return `/${rel}`;
}

export function canonicalFor(pathname) {
  if (pathname === "/") return `${ORIGIN}/`;
  return `${ORIGIN}${pathname}`;
}

export function loadRedirects() {
  const file = path.join(DIST, "_redirects");
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const [from, to, code = "301"] = line.split(/\s+/);
      return { from, to, code: Number(code) };
    });
}

export function matchRedirect(pathname, redirects = loadRedirects()) {
  for (const rule of redirects) {
    const star = rule.from.indexOf("*");
    if (star === -1) {
      if (rule.from === pathname) return { status: rule.code, location: rule.to };
      continue;
    }
    const prefix = rule.from.slice(0, star);
    if (pathname.startsWith(prefix)) {
      const splat = pathname.slice(prefix.length);
      return { status: rule.code, location: rule.to.replaceAll(":splat", splat) };
    }
  }
  return null;
}

export function findAsset(pathname) {
  const clean = decodeURIComponent(pathname.split("?")[0]);
  if (clean.includes("..")) return null;
  const rel = clean.replace(/^\/+/, "");
  const candidates =
    clean === "/"
      ? [path.join(DIST, "index.html")]
      : [path.join(DIST, rel), path.join(DIST, `${rel}.html`), path.join(DIST, rel, "index.html")];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

export function idsIn(html) {
  const ids = new Set();
  for (const match of html.matchAll(/\sid=["']([^"']+)["']/g)) ids.add(match[1]);
  return ids;
}

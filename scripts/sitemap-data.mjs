import fs from "node:fs";
import path from "node:path";

const ORIGIN = "https://taxpeel.co";

export function readFrontmatter(file) {
  const text = fs.readFileSync(file, "utf8");
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const data = {};
  if (!match) return data;
  for (const line of match[1].split("\n")) {
    const found = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!found) continue;
    let value = found[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[found[1]] = value;
  }
  return data;
}

function files(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(ext))
    .map((name) => path.join(dir, name));
}

export function draftPaths() {
  return files("src/content/legal", ".md")
    .filter((file) => readFrontmatter(file).draft === "true")
    .map((file) => "/" + path.basename(file, ".md"));
}

export function lastmodByUrl() {
  const map = new Map([
    [`${ORIGIN}/`, "2026-11-19"],
    [`${ORIGIN}/refer`, "2026-11-19"],
    [`${ORIGIN}/for-agents`, "2026-12-08"],
  ]);
  let blog = "2026-11-19";
  for (const file of files("src/content/posts", ".mdx")) {
    const data = readFrontmatter(file);
    const slug = path.basename(file, ".mdx");
    const date = data.modified || data.published;
    if (date) {
      map.set(`${ORIGIN}/blog/${slug}`, date);
      if (date > blog) blog = date;
    }
  }
  map.set(`${ORIGIN}/blog`, blog);
  for (const file of files("src/content/states", ".mdx")) {
    const data = readFrontmatter(file);
    if (data.slug && data.lastChecked) map.set(`${ORIGIN}/appeal/${data.slug}`, data.lastChecked);
  }
  for (const file of files("src/content/counties", ".mdx")) {
    const data = readFrontmatter(file);
    if (data.state && data.county && data.lastChecked) {
      map.set(`${ORIGIN}/appeal/${data.state}/${data.county}`, data.lastChecked);
    }
  }
  return map;
}

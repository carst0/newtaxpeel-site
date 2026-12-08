import fs from "node:fs";
import path from "node:path";
import { DIST } from "./dist.mjs";
import { startStaticServer } from "./static-server.mjs";

const sitemapPath = path.join(DIST, "sitemap.xml");
if (!fs.existsSync(sitemapPath)) {
  console.error("dist/sitemap.xml is missing. Run npm run build first.");
  process.exit(1);
}
const locs = [...fs.readFileSync(sitemapPath, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (!locs.length) {
  console.error("sitemap has no URLs");
  process.exit(1);
}

const { server, port } = await startStaticServer();
const errors = [];

async function get(pathname) {
  const response = await fetch(`http://127.0.0.1:${port}${pathname}`, { redirect: "manual" });
  const body = await response.text();
  return { status: response.status, body, location: response.headers.get("location") };
}

try {
  for (const loc of locs) {
    const pathname = new URL(loc).pathname;
    const result = await get(pathname);
    if (result.status !== 200) errors.push(`${loc} returned ${result.status}`);
    else if (!/<h1[\s>]/i.test(result.body)) errors.push(`${loc} returned 200 without an h1`);
  }
  const missing = await get("/this-page-does-not-exist");
  if (missing.status !== 404) errors.push(`unknown URL returned ${missing.status}, expected 404`);
  else if (!/<h1[\s>]/i.test(missing.body)) errors.push("404 response has no h1");

  const portal = await get("/portal");
  if (portal.status !== 301 || portal.location !== "https://app.taxpeel.co/portal") {
    errors.push(`/portal redirect was ${portal.status} ${portal.location}`);
  }
  const nested = await get("/portal/new");
  if (nested.status !== 301 || nested.location !== "https://app.taxpeel.co/portal/new") {
    errors.push(`/portal/new redirect was ${nested.status} ${nested.location}`);
  }
} finally {
  server.close();
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`crawl check ok (${locs.length} sitemap URLs, real 404, app redirects)`);

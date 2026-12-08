import fs from "node:fs";

const source = "dist/sitemap-0.xml";
if (!fs.existsSync(source)) {
  console.error("dist/sitemap-0.xml is missing");
  process.exit(1);
}
fs.copyFileSync(source, "dist/sitemap.xml");
console.log("wrote dist/sitemap.xml");

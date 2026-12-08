import fs from "node:fs";
import path from "node:path";
import { findAsset } from "./dist.mjs";

const errors = [];
const fail = (message) => errors.push(message);

function text(pathname) {
  const file = findAsset(pathname);
  if (!file) {
    fail(`missing built page ${pathname}`);
    return "";
  }
  return fs.readFileSync(file, "utf8");
}

const posts = fs.readdirSync("src/content/posts").filter((name) => name.endsWith(".mdx"));
for (const name of posts) {
  const html = text(`/blog/${name.replace(/\.mdx$/, "")}`);
  if (!html.includes("[AUTHOR NAME, CREDENTIAL]")) fail(`${name} is missing [AUTHOR NAME, CREDENTIAL]`);
}

const feePages = [
  "/for-agents",
  "/blog/contingency-fee-property-tax-appeal",
  "/appeal/utah",
  "/appeal/utah/salt-lake-county",
  "/terms",
  "/llms.txt",
];
for (const pathname of feePages) {
  if (!text(pathname).includes("[FEE %]")) fail(`${pathname} is missing [FEE %]`);
}
if (!text("/blog/contingency-fee-property-tax-appeal").includes("[$ FEE AMOUNT]")) {
  fail("contingency post is missing [$ FEE AMOUNT]");
}

for (const pathname of [
  "/blog/utah-commercial-property-tax-appeal",
  "/appeal/utah",
  "/appeal/utah/salt-lake-county",
]) {
  if (!text(pathname).includes("[VERIFY]")) fail(`${pathname} is missing [VERIFY]`);
}

const llms = text("/llms.txt");
if (!llms.includes("https://taxpeel.co/openapi.json")) fail("llms.txt does not link the OpenAPI file");
if (!llms.includes("POST https://taxpeel.co/api/intake")) fail("llms.txt does not document POST /api/intake");

const agents = text("/for-agents");
if (!agents.includes("/openapi.json")) fail("/for-agents does not link /openapi.json");
if (!agents.includes("/api/intake")) fail("/for-agents does not document /api/intake");

const spec = path.resolve("public/openapi.json");
if (!fs.existsSync(spec)) fail("public/openapi.json is missing");
else {
  const openapi = JSON.parse(fs.readFileSync(spec, "utf8"));
  if (!openapi.paths?.["/api/intake"]?.post) fail("openapi.json has no POST /api/intake");
  if (openapi.openapi?.startsWith("3.") !== true) fail("openapi.json is not OpenAPI 3");
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("placeholder check ok");

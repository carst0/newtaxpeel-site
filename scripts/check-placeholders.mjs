import fs from "node:fs";
import path from "node:path";
import { htmlFiles } from "./dist.mjs";

const errors = [];
const fail = (message) => errors.push(message);
const placeholder = /\[[A-Z][A-Z0-9 %,_-]{0,60}\]/;

function scanText(label, text) {
  if (placeholder.test(text)) fail(`${label} still has a bracket placeholder`);
  if (text.includes("app.taxpeel.co")) fail(`${label} still links the old app host`);
  if (text.includes("/api/intake")) fail(`${label} still documents /api/intake`);
}

for (const file of htmlFiles()) {
  scanText(path.relative("dist", file), fs.readFileSync(file, "utf8"));
}

for (const rel of ["dist/llms.txt", "dist/openapi.json", "dist/robots.txt"]) {
  if (!fs.existsSync(rel)) fail(`missing ${rel}`);
  else scanText(rel, fs.readFileSync(rel, "utf8"));
}

const roots = ["src", "README.md", "CUTOVER.md", "CONTRIBUTING.md", "public"];
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  const stat = fs.statSync(dir);
  if (stat.isFile()) {
    if (/\.(png|svg|woff2?)$/.test(dir)) return;
    scanText(dir, fs.readFileSync(dir, "utf8"));
    return;
  }
  for (const name of fs.readdirSync(dir)) walk(path.join(dir, name));
}
for (const root of roots) walk(root);

const llms = fs.readFileSync("dist/llms.txt", "utf8");
if (!llms.includes("https://taxpeel.co/openapi.json")) fail("llms.txt does not link the OpenAPI file");
if (!llms.includes("PUBLIC_INTAKE_ENDPOINT")) fail("llms.txt does not describe PUBLIC_INTAKE_ENDPOINT");
if (!llms.includes("hello@taxpeel.co")) fail("llms.txt does not give the public email");
if (llms.includes("Salt Lake")) fail("llms.txt still names Salt Lake");

const agentsFile = htmlFiles().find((file) => file.endsWith("for-agents.html"));
const agents = fs.readFileSync(agentsFile, "utf8");
if (!agents.includes("/openapi.json")) fail("/for-agents does not link /openapi.json");
if (!agents.includes("Google Sheet")) fail("/for-agents does not describe the Google Sheet intake");

const openapi = JSON.parse(fs.readFileSync("public/openapi.json", "utf8"));
if (openapi.openapi?.startsWith("3.") !== true) fail("openapi.json is not OpenAPI 3");
if (openapi.paths?.["/api/intake"]) fail("openapi.json still publishes POST /api/intake");
const described = JSON.stringify(openapi);
if (!described.includes("text/plain")) fail("openapi.json does not describe the text/plain body");
if (!described.includes("PUBLIC_INTAKE_ENDPOINT")) fail("openapi.json does not name PUBLIC_INTAKE_ENDPOINT");

if (errors.length) {
  console.error([...new Set(errors)].join("\n"));
  process.exit(1);
}
console.log("placeholder check ok");

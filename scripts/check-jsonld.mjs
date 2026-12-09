import fs from "node:fs";
import { htmlFiles, publicPath } from "./dist.mjs";

const errors = [];
const fail = (message) => errors.push(message);

function nodesOf(value) {
  if (!value || typeof value !== "object") return [];
  if (Array.isArray(value)) return value.flatMap(nodesOf);
  if (Array.isArray(value["@graph"])) {
    return value["@graph"].map((node) => ({ ...node, "@context": node["@context"] ?? value["@context"] }));
  }
  return [value];
}

function typesOf(node) {
  const value = node["@type"];
  return Array.isArray(value) ? value : value ? [value] : [];
}

const requirements = {
  Organization: ["name", "url"],
  ProfessionalService: ["name"],
  Service: ["name"],
  FAQPage: ["mainEntity"],
  BlogPosting: ["headline", "datePublished", "author"],
  BreadcrumbList: ["itemListElement"],
  WebPage: ["name", "url"],
};

for (const file of htmlFiles()) {
  const pathname = publicPath(file);
  const html = fs.readFileSync(file, "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    (match) => match[1],
  );
  if (pathname === "/404") {
    if (blocks.length) fail("/404 should not include JSON-LD");
    continue;
  }
  if (!blocks.length) fail(`${pathname} has no JSON-LD`);
  const nodes = [];
  for (const block of blocks) {
    let parsed;
    try {
      parsed = JSON.parse(block);
    } catch (err) {
      fail(`${pathname} has invalid JSON-LD: ${err.message}`);
      continue;
    }
    nodes.push(...nodesOf(parsed));
  }
  const types = new Set(nodes.flatMap(typesOf));
  for (const node of nodes) {
    const context = node["@context"];
    if (context !== "https://schema.org") fail(`${pathname} JSON-LD @context is ${context}`);
    for (const type of typesOf(node)) {
      for (const key of requirements[type] ?? []) {
        if (node[key] == null || node[key] === "") fail(`${pathname} ${type} is missing ${key}`);
      }
    }
    if (typesOf(node).includes("FAQPage")) {
      if (!Array.isArray(node.mainEntity) || node.mainEntity.length === 0) fail(`${pathname} FAQPage is empty`);
      for (const question of node.mainEntity ?? []) {
        const answer = question.acceptedAnswer?.text;
        if (!question.name || !answer) fail(`${pathname} has an empty FAQ entry`);
      }
    }
    if (typesOf(node).includes("BlogPosting")) {
      const name = node.author?.name;
      if (name !== "Carston Bethers, TaxPeel co-founder") {
        fail(`${pathname} BlogPosting author is ${JSON.stringify(name)}`);
      }
      if (JSON.stringify(node).includes("[")) fail(`${pathname} JSON-LD still has a bracket placeholder`);
    }
    if (typesOf(node).includes("BreadcrumbList")) {
      const items = node.itemListElement ?? [];
      items.forEach((item, index) => {
        if (item.position !== index + 1) fail(`${pathname} breadcrumb position ${item.position} is out of order`);
        if (!item.name || !item.item) fail(`${pathname} breadcrumb item is incomplete`);
      });
    }
  }
  if (html.includes('data-faq="true"') && !types.has("FAQPage")) fail(`${pathname} shows FAQs without FAQPage`);
  if (pathname === "/") {
    for (const type of ["Organization", "ProfessionalService", "Service", "FAQPage"]) {
      if (!types.has(type)) fail(`home is missing ${type}`);
    }
  }
  if (pathname.startsWith("/blog/") && !types.has("BlogPosting")) fail(`${pathname} is missing BlogPosting`);
  if ((pathname.startsWith("/appeal/") || pathname.startsWith("/blog/")) && !types.has("BreadcrumbList")) {
    fail(`${pathname} is missing BreadcrumbList`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`json-ld check ok (${htmlFiles().length} pages)`);

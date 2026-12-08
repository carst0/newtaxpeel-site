import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { draftPaths, lastmodByUrl } from "./scripts/sitemap-data.mjs";

const drafts = new Set(draftPaths());
const lastmod = lastmodByUrl();

function externalLinks() {
  return (tree) => {
    walk(tree, (node) => {
      if (node.type !== "element" || node.tagName !== "a") return;
      const href = String(node.properties?.href ?? "");
      if (!href.startsWith("http://") && !href.startsWith("https://")) return;
      if (href.startsWith("https://taxpeel.co") || href.startsWith("https://www.taxpeel.co")) return;
      const rel = new Set(String(node.properties.rel ?? "").split(/\s+/).filter(Boolean));
      rel.add("noopener");
      rel.add("noreferrer");
      node.properties.rel = [...rel].join(" ");
    });
  };
}

function walk(node, visit) {
  visit(node);
  for (const child of node.children ?? []) walk(child, visit);
}

function pathnameOf(pageUrl) {
  const path = new URL(pageUrl).pathname;
  if (path !== "/" && path.endsWith("/")) return path.slice(0, -1);
  return path;
}

export default defineConfig({
  site: "https://taxpeel.co",
  trailingSlash: "never",
  build: { format: "file" },
  integrations: [
    mdx(),
    sitemap({
      filter(page) {
        const pathname = pathnameOf(page);
        if (pathname === "/404" || pathname.endsWith("/llms.txt")) return false;
        if (drafts.has(pathname)) return false;
        return true;
      },
      serialize(item) {
        const pathname = pathnameOf(item.url);
        item.url = pathname === "/" ? "https://taxpeel.co/" : `https://taxpeel.co${pathname}`;
        const dated = lastmod.get(item.url);
        if (dated) item.lastmod = dated;
        return item;
      },
    }),
  ],
  markdown: { rehypePlugins: [externalLinks] },
  vite: {
    plugins: [tailwindcss()],
  },
});

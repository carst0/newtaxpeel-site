import fs from "node:fs";
import path from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { readFrontmatter } from "./sitemap-data.mjs";

const root = process.cwd();
const fraunces = fs.readFileSync(
  path.join(root, "node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff"),
);
const sans = fs.readFileSync(
  path.join(root, "node_modules/@fontsource/public-sans/files/public-sans-latin-400-normal.woff"),
);
const mono = fs.readFileSync(
  path.join(root, "node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff"),
);

const fonts = [
  { name: "Fraunces", data: fraunces, weight: 600, style: "normal" },
  { name: "Public Sans", data: sans, weight: 400, style: "normal" },
  { name: "IBM Plex Mono", data: mono, weight: 500, style: "normal" },
];

function card(title, kicker = "TaxPeel") {
  const size = title.length > 90 ? 40 : title.length > 64 ? 48 : 58;
  return {
    type: "div",
    props: {
      style: {
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#0F241B",
        color: "#F4F3ED",
        padding: "72px",
      },
      children: [
        {
          type: "div",
          props: {
            style: { display: "flex", flexDirection: "column" },
            children: [
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    fontFamily: "IBM Plex Mono",
                    fontSize: 22,
                    letterSpacing: 4,
                    color: "#A9853C",
                    textTransform: "uppercase",
                  },
                  children: kicker,
                },
              },
              {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    marginTop: 28,
                    fontFamily: "Fraunces",
                    fontSize: size,
                    fontWeight: 600,
                    lineHeight: 1.08,
                    letterSpacing: -0.5,
                  },
                  children: title,
                },
              },
            ],
          },
        },
        {
          type: "div",
          props: {
            style: { display: "flex", alignItems: "center", justifyContent: "space-between" },
            children: [
              {
                type: "div",
                props: {
                  style: { display: "flex", fontFamily: "Public Sans", fontSize: 28, color: "#F4F3ED" },
                  children: "No reduction, no fee.",
                },
              },
              {
                type: "div",
                props: {
                  style: { width: "220px", height: "10px", backgroundColor: "#C93B26", display: "flex" },
                },
              },
            ],
          },
        },
      ],
    },
  };
}

function mark() {
  return {
    type: "div",
    props: {
      style: {
        width: "180px",
        height: "180px",
        backgroundColor: "#0F241B",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      },
      children: {
        type: "div",
        props: {
          style: {
            width: "120px",
            height: "120px",
            border: "10px solid #F4F3ED",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            paddingBottom: "28px",
          },
          children: {
            type: "div",
            props: {
              style: { width: "72px", height: "8px", backgroundColor: "#C93B26", display: "flex" },
            },
          },
        },
      },
    },
  };
}

async function png(node, width, height, file) {
  const svg = await satori(node, { width, height, fonts });
  const rendered = new Resvg(svg, { fitTo: { mode: "width", value: width } }).render();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, rendered.asPng());
}

const pages = [
  ["public/og-image.png", "Commercial property tax appeals on contingency.", "TaxPeel"],
  ["public/og/home.png", "Your property taxes are an opinion. We appeal it.", "TaxPeel"],
  ["public/og/refer.png", "You make the introduction. We take it from there.", "Referrals"],
  ["public/og/for-agents.png", "For AI agents and tools", "TaxPeel"],
  ["public/og/blog.png", "Commercial property tax appeal guides", "Guides"],
  ["public/og/privacy.png", "Privacy draft", "Draft for counsel"],
  ["public/og/terms.png", "Terms draft", "Draft for counsel"],
  ["public/og/404.png", "Page not found", "TaxPeel"],
];

const posts = fs.readdirSync("src/content/posts").filter((name) => name.endsWith(".mdx"));
for (const name of posts) {
  const data = readFrontmatter(path.join("src/content/posts", name));
  pages.push([`public/og/${name.replace(/\.mdx$/, "")}.png`, data.h1 || name, "Guide"]);
}
for (const name of fs.readdirSync("src/content/states").filter((file) => file.endsWith(".mdx"))) {
  const data = readFrontmatter(path.join("src/content/states", name));
  pages.push([`public/og/state-${data.slug}.png`, data.h1 || data.name, data.name || "State"]);
}
for (const name of fs.readdirSync("src/content/counties").filter((file) => file.endsWith(".mdx"))) {
  const data = readFrontmatter(path.join("src/content/counties", name));
  pages.push([`public/og/county-${data.county}.png`, data.h1 || data.countyName, data.countyName || "County"]);
}

for (const [file, title, kicker] of pages) {
  await png(card(title, kicker), 1200, 630, path.join(root, file));
}
await png(mark(), 180, 180, path.join(root, "public/apple-touch-icon.png"));
console.log(`wrote ${pages.length} share images and the apple touch icon`);

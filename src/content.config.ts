import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const posts = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    h1: z.string(),
    published: date,
    modified: date,
    author: z.string().default("[AUTHOR NAME, CREDENTIAL]"),
  }),
});

const faqs = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/faqs" }),
  schema: z.object({
    question: z.string(),
    groups: z.array(z.string()).min(1),
    order: z.number().default(0),
  }),
});

const states = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/states" }),
  schema: z.object({
    name: z.string(),
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    h1: z.string(),
    lastChecked: date,
  }),
});

const counties = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/counties" }),
  schema: z.object({
    state: z.string(),
    stateName: z.string(),
    county: z.string(),
    countyName: z.string(),
    title: z.string(),
    description: z.string(),
    h1: z.string(),
    lastChecked: date,
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/pages" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    h1: z.string(),
    ogTitle: z.string().optional(),
    ogDescription: z.string().optional(),
  }),
});

const legal = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/legal" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    h1: z.string(),
    draft: z.boolean().default(true),
    updated: date,
  }),
});

export const collections = { posts, faqs, states, counties, pages, legal };

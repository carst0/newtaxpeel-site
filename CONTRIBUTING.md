# Contributing

This site is a static Astro project. Copy lives in Markdown and MDX. A pull request that adds a page should leave the checks in this file green.

Run everything locally:

```bash
npm ci
npm run check
```

`npm run check` builds the site, then runs the link check, JSON-LD check, placeholder check, crawl check, and intake tests. The same steps are in `.github/workflows/ci.yml`.

Do not invent fees, legal conclusions, deadlines, hearing rules, or case results. Do not publish a fee percentage. Do not add a client portal, a login link, or a county guide. Do not put bracket placeholders back into the copy. Blog posts are bylined Carston Bethers, TaxPeel co-founder.

## Add a blog post

1. Create `src/content/posts/<slug>.mdx`. The filename is the URL: `/blog/<slug>`.

```md
---
title: "Post title | TaxPeel"
description: "One or two sentences for the meta description."
h1: "Post title"
published: "2026-12-09"
modified: "2026-12-09"
author: "Carston Bethers, TaxPeel co-founder"
---

First paragraph.

## A section
```

2. Add FAQs as separate files (next section) with group `post:<slug>`. The post page renders them and emits FAQPage JSON-LD. Skip the files only if the post has no FAQ.
3. `modified` is the sitemap lastmod. Bump it when the copy changes.
4. `npm run build` writes a share image at `public/og/<slug>.png` from the h1. You do not draw one by hand.
5. `/llms.txt` lists posts from this folder. You do not edit a hand-maintained list.

## Add a state

1. Create `src/content/states/<slug>.mdx`. URL: `/appeal/<slug>`.

```md
---
name: "Utah"
slug: "utah"
title: "Utah Commercial Property Tax Appeal | TaxPeel"
description: "Meta description."
h1: "Commercial property tax appeals in Utah"
lastChecked: "2026-12-09"
---
```

2. Keep the page generic. Do not state a deadline, a form number, a statute, or a county procedure unless that fact is already confirmed and you are willing to maintain it. `lastChecked` is the sitemap lastmod.
3. Optional FAQs: `src/content/faqs/<name>.md` with group `state:<slug>`.

There is no county collection. Do not add `/appeal/<state>/<county>` pages.

## Add an FAQ

Create `src/content/faqs/<id>.md`:

```md
---
question: "What does it cost?"
groups:
  - "home"
order: 1
---

The answer, as plain text. This text is both the visible answer and the FAQPage JSON-LD.
```

`groups` decides where it appears:

| Group | Page |
|---|---|
| `home` | Homepage |
| `post:<slug>` | That blog post |
| `state:<slug>` | `/appeal/<slug>` |

A file can list more than one group. `order` sorts them.

## Checks that must pass

- `npm run build` — static HTML, sitemap, share images, `/llms.txt`.
- `npm run check:links` — every same-site link resolves, each page has one h1, one apex canonical, and an og:image file.
- `npm run check:jsonld` — JSON-LD parses and the expected types are present. BlogPosting author is Carston Bethers, TaxPeel co-founder.
- `npm run check:placeholders` — built pages and source copy have no bracket placeholders, and they do not mention the removed intake API or the old app host.
- `npm run check:crawl` — every sitemap URL returns 200 with an h1, an unknown URL returns 404, and `/portal` is not a redirect.
- `npm run check:intake` — the form field rules, honeypot, and client throttle.

## Legal pages

`src/content/legal/privacy.md` and `terms.md` are the published policy and terms (`draft: false`). They are in the sitemap. Keep them generic. Do not cite a specific statute.

## What not to edit for a content PR

Leave `lib/intake-form.mjs`, `apps-script/intake.gs`, and the brand CSS alone unless the change is about the form. Do not point DNS.

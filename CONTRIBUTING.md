# Contributing

This site is a static Astro project. Copy lives in Markdown and MDX. A pull request that adds a page should leave the checks in this file green.

Run everything locally:

```bash
npm ci
npm run check
```

`npm run check` builds the site, then runs the link check, JSON-LD check, placeholder check, crawl check, and intake tests. The same steps are in `.github/workflows/ci.yml`.

Do not invent fees, legal conclusions, deadlines, hearing rules, or case results. If a fact is not on an official page you opened, or it is already marked in the source, keep `[VERIFY]` in the visible copy. Leave `[FEE %]` and `[AUTHOR NAME, CREDENTIAL]` in place until Carston supplies the real values. The placeholder check fails if those markers disappear from the pages that carry them.

## Add a blog post

1. Create `src/content/posts/<slug>.mdx`. The filename is the URL: `/blog/<slug>`.

```md
---
title: "Post title | TaxPeel"
description: "One or two sentences for the meta description."
h1: "Post title"
published: "2026-12-08"
modified: "2026-12-08"
author: "[AUTHOR NAME, CREDENTIAL]"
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
h1: "Utah commercial property tax appeal"
lastChecked: "2026-11-19"
---
```

2. Put only facts you can point at. Put `[VERIFY]` on anything time-sensitive that still needs a statute or county page check. `lastChecked` is the date you compared the page to those sources, and it is the sitemap lastmod.
3. Optional FAQs: `src/content/faqs/<name>.md` with group `state:<slug>`.
4. The page lists every county file whose `state` matches this slug.

## Add a county

1. Create `src/content/counties/<county-slug>.mdx`. URL: `/appeal/<state>/<county>`.

```md
---
state: "utah"
stateName: "Utah"
county: "salt-lake-county"
countyName: "Salt Lake County"
title: "Salt Lake County Commercial Property Tax Appeal | TaxPeel"
description: "Meta description."
h1: "Salt Lake County commercial property tax appeal"
lastChecked: "2026-11-19"
---
```

2. Link the county's own appeal page and form. Record the date you opened them. Mark deadlines, form codes, mailing addresses, and further-appeal windows with `[VERIFY]` until that check is in the paragraph.
3. FAQs go in `src/content/faqs/` with group `county:<state>/<county>`, for example `county:utah/salt-lake-county`.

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
| `county:<state>/<county>` | That county page |

A file can list more than one group. The Utah guide and the Utah state page share FAQs that way. `order` sorts them.

## Checks that must pass

- `npm run build` — static HTML, sitemap, share images, `/llms.txt`.
- `npm run check:links` — every same-site link resolves, each page has one h1, one apex canonical, and an og:image file.
- `npm run check:jsonld` — JSON-LD parses and the expected types are present (Organization, ProfessionalService, Service, FAQPage, BlogPosting, BreadcrumbList).
- `npm run check:placeholders` — `[FEE %]`, `[AUTHOR NAME, CREDENTIAL]`, `[VERIFY]`, and `[$ FEE AMOUNT]` are still visible where they belong, and `/for-agents` plus `/llms.txt` point at `/openapi.json` and `POST /api/intake`.
- `npm run check:crawl` — every sitemap URL returns 200 with an h1, an unknown URL returns 404, `/portal` redirects to the app.
- `npm run check:intake` — the intake handler accepts a valid parcel without credentials and returns `"email": "not configured"`.

## After Carston replaces a placeholder

When a real author byline replaces `[AUTHOR NAME, CREDENTIAL]`, update `scripts/check-jsonld.mjs` and `scripts/check-placeholders.mjs` in the same PR. When a real fee replaces `[FEE %]`, update the placeholder check the same way. Do not delete `[VERIFY]` from a page until the sentence it marks has been checked against the current official source.

## Legal pages

`src/content/legal/privacy.md` and `terms.md` are drafts (`draft: true`). They stay out of the sitemap and are `noindex`. Removing `draft: true` publishes them. Do that only after counsel has signed off.

## What not to edit for a content PR

Leave `lib/intake.mjs`, `functions/`, and the brand CSS alone unless the change is about the form or the visual system. Do not point DNS, and do not edit the production app.

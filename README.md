# TaxPeel marketing site

Static marketing site for [taxpeel.co](https://taxpeel.co). Content lives in Markdown and MDX.

TaxPeel appeals commercial property tax assessments on contingency: you pay only if we win a reduction. This site does not publish a fee percentage. Blog posts are by Carston Bethers, TaxPeel co-founder. There is no client portal.

## Pages

| URL | Source |
|---|---|
| `/` | `src/pages/index.astro` and `src/content/faqs/home-*.md` |
| `/refer` | `src/pages/refer.astro` |
| `/for-agents` | `src/content/pages/for-agents.mdx` |
| `/blog` and `/blog/<slug>` | `src/content/posts/` |
| `/appeal/<state>` | `src/content/states/` |
| `/privacy`, `/terms` | `src/content/legal/` |
| `/llms.txt` | generated from the collections |
| `/openapi.json` | `public/openapi.json` (describes the form body; not a hosted API) |

How to add a post, a state, or an FAQ: [CONTRIBUTING.md](CONTRIBUTING.md). Publishing notes that do not change DNS: [CUTOVER.md](CUTOVER.md). The form's Apps Script: [apps-script/README.md](apps-script/README.md).

## Local development

Node 22 or newer.

```bash
npm ci
npm run dev
```

`npm run build` writes `dist/`. Share images are generated first from the page titles (Fraunces, self-hosted). Fonts are the latin files from `@fontsource/fraunces`, `@fontsource/public-sans`, and `@fontsource/ibm-plex-mono`. Nothing is loaded from Google Fonts.

Leave `PUBLIC_INTAKE_ENDPOINT` unset and the contact area shows an email address instead of the form. Set it to the Apps Script web app URL to build the form. See `apps-script/README.md`.

## Checks

```bash
npm run check
```

That builds, then:

| Script | What it checks |
|---|---|
| `check:links` | Internal links, one h1, apex canonical, og:image file |
| `check:jsonld` | Organization, ProfessionalService, Service, FAQPage, BlogPosting, BreadcrumbList |
| `check:placeholders` | No bracket placeholders, no old intake API, no old app host |
| `check:crawl` | Every sitemap URL is HTTP 200 with an h1; unknown URLs, `/portal`, and the removed county URL are HTTP 404 |
| `check:intake` | Form validation, honeypot, browser throttle, and the Apps Script source |

The same steps run in `.github/workflows/ci.yml`.

## Hosting

This is a static site. Cloudflare Pages is a fine host. The build does not use Workers KV, R2, or Resend. There is no `functions/` directory.

- Build command: `npm run build`
- Build output directory: `dist`
- Node.js: 22
- Environment variable: `PUBLIC_INTAKE_ENDPOINT` (optional; build time)

Do not change DNS for taxpeel.co as part of deploying a preview. Use the host's preview hostname until you decide otherwise. [CUTOVER.md](CUTOVER.md) does not move another service onto a new hostname.

`public/_headers` sets a baseline security header policy. There is no `_redirects` file.

## Brand

Ledger Deep `#0F241B`, Ledger Green `#1C3A2E`, Redline `#C93B26`, Document `#F4F3ED`, Stamp Brass `#A9853C`, Ink `#161F1A`. Fraunces for display type, Public Sans for text, IBM Plex Mono for figures. Small brass labels on the cream background use a darker brass (`#6E5424`) so the text meets contrast. The stamp color on the dark green is still `#A9853C`.

# TaxPeel marketing site

Static marketing site for [taxpeel.co](https://taxpeel.co). It is separate from the TaxPeel app. Content lives in Markdown and MDX so later pull requests can change copy without touching the app.

TaxPeel appeals commercial property tax assessments on contingency. The fee percentage is still the visible placeholder `[FEE %]`. Author bylines are still `[AUTHOR NAME, CREDENTIAL]`. Deadline and form lines that are not settled carry `[VERIFY]`.

## Pages

| URL | Source |
|---|---|
| `/` | `src/pages/index.astro` and `src/content/faqs/home-*.md` |
| `/refer` | `src/pages/refer.astro` |
| `/for-agents` | `src/content/pages/for-agents.mdx` |
| `/blog` and `/blog/<slug>` | `src/content/posts/` |
| `/appeal/<state>` | `src/content/states/` |
| `/appeal/<state>/<county>` | `src/content/counties/` |
| `/privacy`, `/terms` | `src/content/legal/` (drafts, noindex) |
| `/llms.txt` | generated from the collections |
| `/openapi.json` | `public/openapi.json` |
| `/api/intake` | `functions/api/intake.js` (also `/api/public/intake`) |

How to add a post, a state, a county, or an FAQ: [CONTRIBUTING.md](CONTRIBUTING.md). Moving taxpeel.co onto this site: [CUTOVER.md](CUTOVER.md).

## Local development

Node 22 or newer.

```bash
npm ci
npm run dev
```

`npm run build` writes `dist/`. Share images are generated first from the page titles (Fraunces, self-hosted). Fonts are the latin files from `@fontsource/fraunces`, `@fontsource/public-sans`, and `@fontsource/ibm-plex-mono`. Nothing is loaded from Google Fonts.

## Checks

```bash
npm run check
```

That builds, then:

| Script | What it checks |
|---|---|
| `check:links` | Internal links, one h1, apex canonical, og:image file |
| `check:jsonld` | Organization, ProfessionalService, Service, FAQPage, BlogPosting, BreadcrumbList |
| `check:placeholders` | `[FEE %]`, `[AUTHOR NAME, CREDENTIAL]`, `[VERIFY]`, OpenAPI link |
| `check:crawl` | Every sitemap URL is HTTP 200 with an h1; unknown URLs are HTTP 404 |
| `check:intake` | Intake validation, honeypot, rate limit, preview flag |

The same steps run in `.github/workflows/ci.yml` when the repo is on GitHub.

## Hosting

**Use Cloudflare Pages.** One Cloudflare account hosts the static files, the intake function, and the durable lead log (Workers KV). Vercel would need a second store for the log. Netlify Blobs would also work, but KV is already part of the Cloudflare account that serves the site, and Pages returns `404.html` with a real 404.

No hosting credentials were available while this repo was built, so there is no live preview URL. The site is ready to deploy. Do not change DNS for taxpeel.co as part of the first deploy. Use the `pages.dev` hostname until [CUTOVER.md](CUTOVER.md).

### Accounts Carston needs

1. **Cloudflare** — Pages project, a Workers KV namespace, and (optional) an R2 bucket for uploaded files.
2. **Resend** — sends the intake email to hello@taxpeel.co. Verifying the sending domain adds DNS records. That is a deliberate DNS change and is not required for the site to build or for the preview to accept a submission.
3. **Google Search Console and Bing Webmaster Tools** — after the apex cutover, not before. Steps are in CUTOVER.md.

### Cloudflare Pages settings

- Production branch: the branch you intend to publish
- Build command: `npm run build`
- Build output directory: `dist`
- Node.js: 22
- Root directory: the repository root (so `functions/` is beside `dist/`)

From a logged-in machine, without connecting Git:

```bash
npm ci
npm run build
npx wrangler pages project create taxpeel-marketing
npx wrangler pages deploy dist --project-name taxpeel-marketing
```

Run the deploy from the repository root. Wrangler uploads `functions/` from the working directory. `POST /api/intake` is a Pages Function, not a file in `dist/`. If that path returns the HTML 404, the function was not uploaded.

### Bindings (Pages → Settings → Functions)

| Binding name | Type | Required |
|---|---|---|
| `INTAKE_LOG` | Workers KV namespace | Yes, for a durable lead log |
| `INTAKE_FILES` | R2 bucket | No. Without it, a file is attached to the Resend email when email is configured, and `fileStored` is false when it is not |

Create the KV namespace first (Workers & Pages → KV → Create). Bind that namespace as `INTAKE_LOG`. Keys look like `intake:TP-2026-A1B2C3D4`. Rate-limit keys use the prefix `rl:`.

### Environment variables

Copy `.env.example`. Set these on the Pages project for Production. Leave them unset on a preview if you want to see the unconfigured response.

| Variable | Purpose |
|---|---|
| `RESEND_API_KEY` | Resend API key. If it is missing, intake still returns HTTP 200 and `"email": "not configured"`. |
| `RESEND_FROM` | Verified sender, for example `TaxPeel <hello@taxpeel.co>`. Required together with the API key. |
| `INTAKE_TO` | Inbox. Defaults to `hello@taxpeel.co`. |
| `INTAKE_RATE_LIMIT` | Optional. Default 8 requests per IP per window. |
| `INTAKE_RATE_WINDOW_MS` | Optional. Default 3600000 (one hour). |

There is no captcha. A honeypot field named `website` must be left empty. A filled honeypot gets a success-shaped response and is not stored.

Preview behavior, with no Resend key and no KV binding: the function logs the JSON payload to the worker console and returns:

```json
{ "ok": true, "email": "not configured", "log": "not configured" }
```

With KV only, `log` is `"stored"` and `email` stays `"not configured"`. With both, `email` is `"sent"` and `log` is `"stored"`. If Resend is configured and both the email and the KV write fail, the response is HTTP 502 so the caller can retry.

The contract is `POST /api/intake`, documented in `public/openapi.json` and linked from `/for-agents` and `/llms.txt`. `POST /api/public/intake` is the same function.

### Redirects the host applies

`public/_redirects` sends `/portal`, `/login`, and `/signup` to `app.taxpeel.co`. `public/_headers` sets a baseline HSTS policy without `includeSubDomains`. www-to-apex is a Cloudflare redirect rule, because Pages path redirects cannot switch hostnames. Both are described in CUTOVER.md.

## Brand

Ledger Deep `#0F241B`, Ledger Green `#1C3A2E`, Redline `#C93B26`, Document `#F4F3ED`, Stamp Brass `#A9853C`, Ink `#161F1A`. Fraunces for display type, Public Sans for text, IBM Plex Mono for figures. Small brass labels on the cream background use a darker brass (`#6E5424`) so the text meets contrast. The stamp color on the dark green is still `#A9853C`.

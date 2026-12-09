# Publishing this marketing site

This repository is a static marketing site. It does not include a client portal, and it does not link or redirect to another TaxPeel hostname. Nothing in this repo changes DNS.

Do not point taxpeel.co at this site until you have decided to do that yourself, in the DNS host, outside this repository.

## 1. Preview on a hostname that is not taxpeel.co

Build `dist/` and deploy that folder. Cloudflare Pages works: build command `npm run build`, output directory `dist`, Node 22. Any other static host is fine. There is no Workers KV binding and no Resend key.

The contact form needs a Google Apps Script web app first. The steps are in [apps-script/README.md](apps-script/README.md). After you deploy the script, set `PUBLIC_INTAKE_ENDPOINT` to the web app URL and rebuild. Until that variable is set, the page shows hello@taxpeel.co instead of the form.

Check the preview:

- The homepage returns 200 and shows one h1.
- An unknown path returns 404.
- `/portal`, `/login`, and `/signup` return 404. They must not redirect anywhere.
- `/appeal/utah/salt-lake-county` returns 404.
- `/llms.txt` and `/openapi.json` load.
- Submit one test row only after the Apps Script is deployed, and confirm it lands on the Submissions tab with Status `New`.

## 2. A custom domain is a separate decision

Attaching taxpeel.co, or any other domain, is done in the host's dashboard. This file does not list DNS records and does not move any other property. `public/_headers` sends a basic `Strict-Transport-Security` policy without `includeSubDomains` and without `preload`.

## 3. Search engines, after a domain is attached

Submit `https://taxpeel.co/sitemap.xml` in Google Search Console and Bing Webmaster Tools. The sitemap includes the homepage, guides, state pages, `/for-agents`, `/refer`, `/privacy`, and `/terms`. It does not include a county URL.

## 4. Rollback

Point the host back at the previous deployment. Form submissions live in the Google Sheet, not in this repository, so a rollback does not delete them.

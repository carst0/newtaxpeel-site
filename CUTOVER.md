# Cutover: taxpeel.co to this marketing site

Do this only when Carston is ready to move the public site. Nothing in this repo changes DNS, and nothing here should be deployed on top of the existing app until the app has another hostname.

Today, taxpeel.co serves both the marketing pages and the client app (`/portal`, `/login`, `/signup`). This repository is only the marketing site. The app has to move first.

## 1. Give the app a hostname

Put the existing TaxPeel app at **https://app.taxpeel.co**.

- `/` on that host can be the signed-in home or a short sign-in page.
- `/login`, `/signup`, and `/portal` (including `/portal/new` and the rest of the portal) must keep working there.
- Use the app's existing TLS certificate setup, or issue a certificate that covers `app.taxpeel.co`.
- Confirm a real login against `https://app.taxpeel.co` before any apex change.
- `admin.taxpeel.co`, if it is still in use, stays where it is. This site does not serve it.

DNS for `app.taxpeel.co` can be added while `taxpeel.co` still points at the old server. That does not move the public site.

This marketing site already links "My Portal", "Sign up", and "Sign in" to `https://app.taxpeel.co`, and `public/_redirects` sends:

| From this site | To |
|---|---|
| `/portal` | `https://app.taxpeel.co/portal` |
| `/portal/*` | `https://app.taxpeel.co/portal/:splat` |
| `/login` | `https://app.taxpeel.co/login` |
| `/signup` | `https://app.taxpeel.co/signup` |

Those redirects only matter once this site is what answers for taxpeel.co.

## 2. Preview this site on a hostname that is not taxpeel.co

Deploy to Cloudflare Pages (see README). Use the `*.pages.dev` URL. Check:

```bash
curl -sI https://<project>.pages.dev/ | head -1          # 200
curl -s https://<project>.pages.dev/ | grep -o '<h1[^>]*>[^<]*'
curl -sI https://<project>.pages.dev/this-does-not-exist | head -1   # 404
curl -s https://<project>.pages.dev/robots.txt | head -5
curl -s https://<project>.pages.dev/llms.txt | head -5
curl -s https://<project>.pages.dev/openapi.json | head -5
```

Submit one test parcel on the preview. The JSON response should include `"email": "not configured"` until Resend is set, and `"log": "stored"` once the KV binding is set.

## 3. Point the apex at this site

When `app.taxpeel.co` is already serving the app:

1. In Cloudflare DNS for taxpeel.co, point the apex at the Pages project. Cloudflare's usual record is a proxied CNAME (or the Pages custom-domain flow, which writes it).
2. Attach `taxpeel.co` as a custom domain on the Pages project.
3. Attach `www.taxpeel.co` only so it can redirect. Do not serve the site on both hosts.

### www to apex

Add a Cloudflare Bulk Redirect (or a Redirect Rule), not an application route:

- `http://taxpeel.co/*` → `https://taxpeel.co/${1}` 301
- `http://www.taxpeel.co/*` → `https://taxpeel.co/${1}` 301
- `https://www.taxpeel.co/*` → `https://taxpeel.co/${1}` 301

Pages will often force HTTPS on its own. The rule still needs to collapse www onto the apex, because a second host is a duplicate site.

Confirm:

```bash
curl -sI https://www.taxpeel.co/ | grep -i -E '^(HTTP|location)'
# 301 to https://taxpeel.co/
curl -sI http://taxpeel.co/ | grep -i -E '^(HTTP|location)'
# 301 to https://taxpeel.co/
curl -sI https://taxpeel.co/this-does-not-exist | head -1
# 404
curl -sI https://taxpeel.co/login | grep -i -E '^(HTTP|location)'
# 301 to https://app.taxpeel.co/login
```

### HSTS

`public/_headers` sends `Strict-Transport-Security: max-age=31536000` on the apex, without `includeSubDomains` and without `preload`. Add `includeSubDomains` only after `app.taxpeel.co` and `admin.taxpeel.co` are HTTPS-only. Do not submit the domain to the preload list until that is true.

## 4. Search Console and Bing

1. In Google Search Console, add a **domain** property for `taxpeel.co` (DNS verification), or keep the existing URL-prefix property for `https://taxpeel.co/` if it already verifies.
2. Submit `https://taxpeel.co/sitemap.xml`.
3. Use URL Inspection on `/`, the three blog posts, `/appeal/utah`, `/appeal/utah/salt-lake-county`, and `/for-agents`. Request indexing after the HTML you inspect contains the h1 and the JSON-LD.
4. In Bing Webmaster Tools, import the site from Search Console or add it and submit the same sitemap.
5. Privacy and terms are `noindex` and are not in the sitemap while `draft: true`. Do not ask Google to index them.

The old app URLs `/login`, `/signup`, and `/portal` should drop out of the index because they 301 to another host and `robots.txt` also disallows them on this host. Do not list them in the sitemap.

## 5. Email for intake

Resend domain verification adds DNS records (SPF, DKIM). That is separate from moving the website, but it is still a DNS change, so do it deliberately. Until `RESEND_API_KEY` and `RESEND_FROM` are set on the Pages project, intake returns HTTP 200 with `"email": "not configured"`. Do not turn the apex on and then discover leads are only in the console. Set Resend, send a real test to hello@taxpeel.co, and confirm the KV key `intake:TP-...` exists before announcing the form.

## 6. Rollback

Point the apex DNS record back at the previous server. The app on `app.taxpeel.co` can stay. This repo does not store production leads anywhere except the Cloudflare KV namespace and the Resend emails, so a rollback does not delete those.

# Assessment review form → Google Sheet

The marketing site does not store submissions. The contact form sends them to a Google Apps Script web app, which appends a row on the **Submissions** tab.

Spreadsheet: `1NErdz7NTQClqfN1vhu-pPHe8OxeXCWPCw-b4coDR53Q`

The header row is already there and must stay in this order:

`Submitted At | Name | Email | Phone | Company | Property Address | State | Property Type | Message | Source Page | Status`

`apps-script/intake.gs` checks those headers before it appends. It does not rewrite row 1.

Keep the spreadsheet shared only with the people who review requests. The web app can be executed by anyone without making the sheet public.

## Deploy the script

1. Open the spreadsheet.
2. Choose **Extensions > Apps Script**.
3. Replace the default `Code.gs` contents with the full text of `apps-script/intake.gs` from this repository. Save.
4. Choose **Deploy > New deployment**.
5. Click the gear next to "Select type" and choose **Web app**.
6. Set **Execute as** to **Me**.
7. Set **Who has access** to **Anyone**.
8. Click **Deploy**, authorize the requested spreadsheet access, and copy the **Web app URL**. It looks like `https://script.google.com/macros/s/.../exec`.

That URL is the intake endpoint. It is not a page on taxpeel.co, and it is not committed in this repo except as the empty variable below.

To change the script later, deploy a **new** deployment (or manage the existing one and create a new version). An old `/exec` URL keeps serving the version it was created with.

## Set the URL on the site

The site reads the URL at **build time** from `PUBLIC_INTAKE_ENDPOINT`.

Local build:

```bash
PUBLIC_INTAKE_ENDPOINT="https://script.google.com/macros/s/DEPLOYMENT_ID/exec" npm run build
```

Cloudflare Pages (or any other static host): add `PUBLIC_INTAKE_ENDPOINT` in the project's environment variables, then rebuild. The value is baked into the HTML. Changing it requires a new build.

Leave the variable unset to ship the email fallback. The form is not rendered, and the page tells people to email hello@taxpeel.co.

## What the browser sends

The page `POST`s a `text/plain` JSON body with `mode: "no-cors"`, so the browser does not send a CORS preflight and cannot read the JSON response. A completed request is shown as received. A network failure asks the visitor to email hello@taxpeel.co.

The script still returns JSON for a direct call (for example `curl`):

- `{ "ok": true }` after a row is appended. `Submitted At` is an ISO timestamp. `Status` is `New`.
- `{ "ok": true, "ignored": true }` when the honeypot field `website` is filled. Nothing is appended.
- `{ "ok": false, "error": "..." }` when a required field is missing or the header row does not match.

There is no file upload. The browser also keeps a local throttle (at least 30 seconds between sends, and at most 5 sends per hour in that browser). That throttle is not a server control.

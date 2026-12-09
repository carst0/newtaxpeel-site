import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = (await getCollection("posts")).sort((a, b) => a.data.h1.localeCompare(b.data.h1));
  const states = (await getCollection("states")).sort((a, b) => a.data.name.localeCompare(b.data.name));

  const lines = [
    "# TaxPeel",
    "",
    "> TaxPeel (taxpeel.co) appeals commercial property tax assessments on contingency, in all 50 US states, for office, retail, industrial, multifamily, hospitality, and land. TaxPeel screens the parcel, builds the valuation case, files it, and represents the appeal. Contingency means the owner pays only if TaxPeel wins a reduction. This site does not publish a fee percentage. The signed engagement is the fee agreement. TaxPeel's work product is valuation consulting for tax appeal purposes, not an appraisal. TaxPeel is not a law firm.",
    "",
    "Key facts:",
    "- Service: commercial property tax assessment appeals in all 50 US states.",
    "- Property types: office, retail, industrial, multifamily, hospitality, and land.",
    "- Fee model: contingency. You pay only if we win a reduction. No percentage is stated on this site. No retainer and no hourly billing are described. The signed engagement is the fee agreement.",
    "- Whether a reduced value carries into a later year depends on that state. This site does not describe a particular state's rule.",
    "- Process: (1) the owner, or someone introducing them, sends the property through the form or by email; (2) TaxPeel screens it and says so if it does not look like a case; (3) if TaxPeel takes the case, the owner signs an engagement; (4) TaxPeel builds and files the appeal.",
    "- There is no client portal on this site.",
    "- Intake: the form posts text/plain JSON to a Google Apps Script web app, which appends a row to a private Google Sheet. The URL is the build-time variable PUBLIC_INTAKE_ENDPOINT and is not published here. If that variable is unset, the form is replaced with a request to email hello@taxpeel.co. File uploads are not accepted. The browser cannot read the script's JSON response.",
    "- Field list for that body: https://taxpeel.co/openapi.json",
    "- This site does not host an intake API on its own domain.",
    "- Agent brief: https://taxpeel.co/for-agents",
    "- Human contact / free assessment review: https://taxpeel.co/#contact",
    "- Contact: hello@taxpeel.co, +1-919-420-9053",
    "- Office: 2901 Bluegrass Blvd, Suite 410, Lehi, UT 84043",
    "- Blog author: Carston Bethers, TaxPeel co-founder.",
    "- Parent company: Philo Ventures (https://philo.vc/)",
    "- Not affiliated with taxpeel.com or TaxPeel Ltd.",
    "",
    "## Main pages",
    "- Home: https://taxpeel.co/",
    "- For AI agents and tools: https://taxpeel.co/for-agents",
    "- Introduce an owner: https://taxpeel.co/refer",
    "- Form body description: https://taxpeel.co/openapi.json",
    "",
    "## States",
    ...states.map((state) => `- ${state.data.name}: https://taxpeel.co/appeal/${state.data.slug}`),
    "",
    "## Guides",
    ...posts.map((post) => `- ${post.data.h1}: https://taxpeel.co/blog/${post.id}`),
    "- Blog index: https://taxpeel.co/blog",
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};

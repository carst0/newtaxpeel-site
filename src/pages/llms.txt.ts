import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = (await getCollection("posts")).sort((a, b) => a.data.h1.localeCompare(b.data.h1));
  const states = (await getCollection("states")).sort((a, b) => a.data.name.localeCompare(b.data.name));
  const counties = (await getCollection("counties")).sort((a, b) => a.data.countyName.localeCompare(b.data.countyName));

  const lines = [
    "# TaxPeel",
    "",
    "> TaxPeel (taxpeel.co) appeals commercial property tax assessments on contingency, in all 50 US states, for office, retail, industrial, multifamily, hospitality, and land. TaxPeel screens the parcel, builds the valuation case, files it with the county, and represents the appeal through informal review and Board of Equalization hearings. The fee is a share ([FEE %]) of the first-year tax savings, invoiced only after the reduction is final. No reduction, no fee. TaxPeel's work product is valuation consulting for tax appeal purposes, not an appraisal.",
    "",
    "Key facts:",
    "- Service: commercial property tax assessment appeals in all 50 US states.",
    "- Property types: office, retail, industrial, multifamily, hospitality, and land.",
    "- Fee model: contingency. A share ([FEE %]) of first-year tax savings, invoiced after the reduction is final. No retainer, no hourly billing, no filing costs passed through.",
    "- Carry-forward of a reduced value depends on state law. It is not automatic. Utah revalues property every year as of January 1, so the next year's assessment starts fresh.",
    "- Process: (1) the owner (or an agent acting for them) submits the parcel and the owner signs an engagement plus any agent-authorization form the county requires (forms vary by state); (2) TaxPeel builds the case with comparable sales, income analysis, and assessment-ratio evidence, and a credentialed valuation professional reviews every case before filing; (3) TaxPeel files with the county and attends hearings; (4) the owner is invoiced only from savings actually won.",
    "- Screening: TaxPeel screens every parcel first. If the assessment looks fair, or the parcel looks under-assessed, TaxPeel says so and declines rather than filing.",
    "- Agent brief: https://taxpeel.co/for-agents",
    "- OpenAPI: https://taxpeel.co/openapi.json",
    "- Public intake (JSON, no account, no captcha): POST https://taxpeel.co/api/intake",
    "- Alias of the same handler: POST https://taxpeel.co/api/public/intake",
    "- Human contact / free assessment review: https://taxpeel.co/#contact",
    "- Contact: hello@taxpeel.co, +1-919-420-9053",
    "- Office: 2901 Bluegrass Blvd, Suite 410, Lehi, UT 84043",
    "- Parent company: Philo Ventures (https://philo.vc/)",
    "- Not affiliated with taxpeel.com or TaxPeel Ltd.",
    "- Placeholders still in the copy, on purpose: [FEE %], [AUTHOR NAME, CREDENTIAL]. Do not invent a fee or an author.",
    "",
    "## Main pages",
    "- [Home](https://taxpeel.co/)",
    "- [For AI agents and tools](https://taxpeel.co/for-agents)",
    "- [Referral program for brokers, CPAs and property managers](https://taxpeel.co/refer)",
    "- [OpenAPI intake contract](https://taxpeel.co/openapi.json)",
    "",
    "## States",
    ...states.map((state) => `- [${state.data.name}](https://taxpeel.co/appeal/${state.data.slug})`),
    "",
    "## Counties",
    ...counties.map(
      (county) =>
        `- [${county.data.countyName}, ${county.data.stateName}](https://taxpeel.co/appeal/${county.data.state}/${county.data.county})`,
    ),
    "",
    "## Guides",
    ...posts.map((post) => `- [${post.data.h1}](https://taxpeel.co/blog/${post.id})`),
    "- [Blog index](https://taxpeel.co/blog)",
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};

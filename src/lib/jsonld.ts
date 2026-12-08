import { ORIGIN } from "./site";

export const ORG_ID = `${ORIGIN}/#organization`;

export type FaqItem = { question: string; answer: string };

export function organizationLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: "TaxPeel",
    url: `${ORIGIN}/`,
    logo: `${ORIGIN}/favicon.svg`,
    description:
      "TaxPeel appeals commercial property tax assessments on contingency in all 50 states. Expert-reviewed valuation cases, filed with the county. No reduction, no fee.",
    email: "hello@taxpeel.co",
    telephone: "+1-919-420-9053",
    parentOrganization: {
      "@type": "Organization",
      name: "Philo Ventures",
      url: "https://philo.vc/",
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: "2901 Bluegrass Blvd, Suite 410",
      addressLocality: "Lehi",
      addressRegion: "UT",
      postalCode: "84043",
      addressCountry: "US",
    },
    sameAs: ["https://www.linkedin.com/company/taxpeel"],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      telephone: "+1-919-420-9053",
      email: "hello@taxpeel.co",
      areaServed: "US",
      availableLanguage: "en",
    },
  };
}

export function professionalServiceLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        "@id": `${ORIGIN}/#service-business`,
        name: "TaxPeel",
        url: `${ORIGIN}/`,
        image: `${ORIGIN}/og-image.png`,
        description:
          "Commercial property tax assessment appeals on contingency. Every case is reviewed by a credentialed valuation professional before it is filed.",
        telephone: "+1-919-420-9053",
        email: "hello@taxpeel.co",
        priceRange: "Contingency: share of first-year tax savings. No reduction, no fee.",
        areaServed: { "@type": "Country", name: "United States" },
        parentOrganization: { "@id": ORG_ID },
      },
      {
        "@type": "Service",
        "@id": `${ORIGIN}/#commercial-property-tax-appeal`,
        name: "Commercial property tax appeal",
        serviceType: "Property tax assessment appeal",
        provider: { "@id": ORG_ID },
        areaServed: { "@type": "Country", name: "United States" },
        audience: { "@type": "BusinessAudience", audienceType: "Commercial property owners" },
        description:
          "TaxPeel screens the parcel, builds the case with comparable sales, income analysis and assessment-ratio evidence, files with the county, and represents the appeal through the Board of Equalization.",
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Property types",
          itemListElement: [
            "Office",
            "Retail",
            "Industrial",
            "Multifamily",
            "Hospitality",
            "Land",
          ].map((name) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: `${name} property tax appeal` },
          })),
        },
        offers: {
          "@type": "Offer",
          description:
            "Contingency fee: [FEE %] of first-year tax savings, invoiced only after the reduction is final. No retainer, no hourly billing, no filing costs passed through. Free assessment review.",
          url: `${ORIGIN}/#contact`,
        },
      },
    ],
  };
}

export function faqPageLd(faqs: FaqItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export function blogPostingLd(post: {
  slug: string;
  h1: string;
  description: string;
  published: string;
  modified: string;
  author: string;
}): Record<string, unknown> {
  const url = `${ORIGIN}/blog/${post.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: post.h1,
    description: post.description,
    datePublished: post.published,
    dateModified: post.modified,
    image: `${ORIGIN}/og/${post.slug}.png`,
    author: { "@type": "Person", name: post.author },
    publisher: { "@id": ORG_ID },
    about: "Commercial property tax appeals",
    inLanguage: "en-US",
  };
}

export function breadcrumbLd(items: Array<{ name: string; item: string }>): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      item: entry.item,
    })),
  };
}

export function webPageLd(input: {
  url: string;
  name: string;
  description: string;
  about: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": input.url,
    url: input.url,
    name: input.name,
    description: input.description,
    publisher: { "@id": ORG_ID },
    about: input.about,
  };
}

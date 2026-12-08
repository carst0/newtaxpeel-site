export const ORIGIN = "https://taxpeel.co";

export const CONTACT = {
  email: "hello@taxpeel.co",
  phoneDisplay: "919.420.9053",
  phoneTel: "+19194209053",
  phoneSchema: "+1-919-420-9053",
  office: "2901 Bluegrass Blvd, Suite 410, Lehi, UT 84043",
};

export function canonicalUrl(path: string): string {
  if (path === "/" || path === "") return `${ORIGIN}/`;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${ORIGIN}${normalized.replace(/\/+$/, "")}`;
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

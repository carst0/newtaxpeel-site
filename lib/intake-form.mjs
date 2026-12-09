export const PROPERTY_TYPES = [
  "Office",
  "Retail",
  "Industrial",
  "Multifamily",
  "Hospitality",
  "Land",
  "Other",
];

export const THROTTLE_MIN_GAP_MS = 30_000;
export const THROTTLE_WINDOW_MS = 60 * 60 * 1000;
export const THROTTLE_MAX_PER_WINDOW = 5;

const LIMITS = {
  name: 120,
  email: 200,
  phone: 80,
  company: 160,
  propertyAddress: 500,
  state: 40,
  propertyType: 40,
  message: 4000,
  sourcePage: 200,
  website: 200,
};

function clip(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

export function normalizeEndpoint(value) {
  const endpoint = String(value ?? "").trim();
  if (!endpoint) return "";
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    return "";
  }
  if (url.protocol !== "https:") return "";
  return url.toString();
}

export function validateIntake(input) {
  const website = clip(input?.website, LIMITS.website);
  if (website) return { ok: false, honeypot: true, errors: {} };

  const name = clip(input?.name, LIMITS.name);
  const email = clip(input?.email, LIMITS.email);
  const phone = clip(input?.phone, LIMITS.phone);
  const company = clip(input?.company, LIMITS.company);
  const propertyAddress = clip(input?.propertyAddress, LIMITS.propertyAddress);
  const state = clip(input?.state, LIMITS.state);
  const propertyType = clip(input?.propertyType, LIMITS.propertyType);
  const message = clip(input?.message, LIMITS.message);
  const sourcePage = clip(input?.sourcePage, LIMITS.sourcePage);
  const errors = {};

  if (!name) errors.name = "Name is required.";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "A valid email is required.";
  if (!phone) errors.phone = "Phone is required.";
  if (!propertyAddress) errors.propertyAddress = "Property address is required.";
  if (!state) errors.state = "State is required.";
  if (!PROPERTY_TYPES.includes(propertyType)) errors.propertyType = "Choose a property type.";

  if (Object.keys(errors).length) return { ok: false, honeypot: false, errors };

  return {
    ok: true,
    honeypot: false,
    errors: {},
    payload: {
      name,
      email,
      phone,
      company,
      propertyAddress,
      state,
      propertyType,
      message,
      sourcePage,
      website: "",
    },
  };
}

export function throttleDecision(timestamps, now) {
  const recent = (Array.isArray(timestamps) ? timestamps : []).filter(
    (stamp) => Number.isFinite(stamp) && now - stamp < THROTTLE_WINDOW_MS && now - stamp >= 0,
  );
  const last = recent.length ? Math.max(...recent) : 0;
  if (last && now - last < THROTTLE_MIN_GAP_MS) {
    return {
      allowed: false,
      reason: "Please wait a moment before sending another request.",
      timestamps: recent,
    };
  }
  if (recent.length >= THROTTLE_MAX_PER_WINDOW) {
    return {
      allowed: false,
      reason: "Too many requests from this browser. Email us instead.",
      timestamps: recent,
    };
  }
  return { allowed: true, reason: "", timestamps: recent };
}

export function rememberSubmission(timestamps, now) {
  const decision = throttleDecision(timestamps, now);
  return [...decision.timestamps, now];
}

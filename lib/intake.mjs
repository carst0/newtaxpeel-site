/**
 * Public intake for POST /api/intake.
 * Web-standard only (Request, FormData, fetch, crypto) so the same module
 * runs in Node tests and a Cloudflare Pages Function.
 */

export const PROPERTY_TYPES = [
  "Office",
  "Retail",
  "Industrial",
  "Multifamily",
  "Hospitality",
  "Land",
  "Other",
];

const PROPERTY_ALIASES = {
  office: "Office",
  retail: "Retail",
  industrial: "Industrial",
  multifamily: "Multifamily",
  multifamily_5plus: "Multifamily",
  hospitality: "Hospitality",
  hotel: "Hospitality",
  land: "Land",
  other: "Other",
};

const US_STATES = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  DC: "District of Columbia",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
};

const STATE_NAMES = Object.fromEntries(
  Object.entries(US_STATES).map(([code, name]) => [name.toLowerCase(), code]),
);
STATE_NAMES["washington dc"] = "DC";
STATE_NAMES["district of columbia"] = "DC";

const FILE_EXT = new Set([".pdf", ".csv", ".xls", ".xlsx"]);
const FILE_MAX = 25 * 1024 * 1024;

export const NEXT_STEPS = [
  "A TaxPeel analyst will review the parcel and email the owner (and the submitting address, if different) with a go / no-go.",
  "If we take the case, the owner signs an engagement and the agent-authorization form the county requires. That form varies by state.",
  "If the assessment looks fair, or the parcel looks under-assessed, we will say so and close the file at no charge.",
];

export const CONTACT = {
  email: "hello@taxpeel.co",
  phone: "+1-919-420-9053",
};

export const INTAKE_MESSAGE = "We have the parcel and will review it.";

const memoryBuckets = new Map();

export function resetRateLimits() {
  memoryBuckets.clear();
}

export class IntakeError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

function text(value, max) {
  if (value == null) return "";
  if (typeof value === "number" && Number.isFinite(value)) return String(value).slice(0, max);
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function first(raw, keys) {
  for (const key of keys) {
    if (raw[key] != null && String(raw[key]).trim() !== "") return raw[key];
  }
  const contact = raw.contact;
  if (contact && typeof contact === "object") {
    for (const key of keys) {
      if (contact[key] != null && String(contact[key]).trim() !== "") return contact[key];
    }
  }
  return "";
}

function normalizeState(value) {
  const raw = text(value, 40);
  if (!raw) return "";
  const upper = raw.toUpperCase();
  if (US_STATES[upper]) return upper;
  return STATE_NAMES[raw.toLowerCase()] ?? "";
}

function normalizePropertyType(value) {
  const raw = text(value, 40);
  if (PROPERTY_TYPES.includes(raw)) return raw;
  return PROPERTY_ALIASES[raw.toLowerCase().replace(/[\s-]+/g, "_")] ?? PROPERTY_ALIASES[raw.toLowerCase()] ?? "";
}

function normalizeEmail(value) {
  const email = text(value, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "";
  return email;
}

export function normalizeFields(raw) {
  const website = text(first(raw, ["website"]), 200);
  const notes = [text(first(raw, ["notes"]), 4000), text(first(raw, ["message"]), 4000)]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 4000);
  return {
    website,
    ownerName: text(first(raw, ["ownerName", "owner_name", "name"]), 120),
    email: normalizeEmail(first(raw, ["email"])),
    phone: text(first(raw, ["phone"]), 80),
    propertyAddress: text(first(raw, ["propertyAddress", "property_address", "address"]), 500),
    county: text(first(raw, ["county"]), 80),
    state: normalizeState(first(raw, ["state"])),
    propertyType: normalizePropertyType(first(raw, ["propertyType", "property_type"])),
    assessedValue: first(raw, ["assessedValue", "assessed_value"]),
    noticeDate: text(first(raw, ["noticeDate", "notice_date"]), 40),
    notes,
    company: text(first(raw, ["company"]), 160),
    annualTaxBill: text(first(raw, ["annualTaxBill", "annual_tax_bill"]), 40),
    submittedBy: text(first(raw, ["submittedBy", "submitted_by"]), 80),
    source: text(first(raw, ["source"]), 80),
  };
}

function parseAssessed(value, fields) {
  if (value == null || String(value).trim() === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).replace(/[$,\s]/g, ""));
  if (!Number.isFinite(n) || n < 0 || n > 1e15) {
    fields.assessedValue = "Assessed value must be a number.";
    return null;
  }
  return n;
}

function parseNoticeDate(value, fields) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    fields.noticeDate = "Notice date must be YYYY-MM-DD.";
    return null;
  }
  const [year, month, day] = value.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) {
    fields.noticeDate = "Notice date must be YYYY-MM-DD.";
    return null;
  }
  return value;
}

export function validateFields(input) {
  if (input.website) return { honeypot: true };
  const fields = {};
  if (!input.ownerName) fields.ownerName = "Owner name is required.";
  if (!input.email) fields.email = "A valid email is required.";
  if (!input.phone) fields.phone = "Phone is required.";
  if (!input.propertyAddress) fields.propertyAddress = "Property address is required.";
  if (!input.county) fields.county = "County is required.";
  if (!input.state) fields.state = "State must be a 2-letter US code.";
  if (!input.propertyType) {
    fields.propertyType = "Property type must be Office, Retail, Industrial, Multifamily, Hospitality, Land, or Other.";
  }
  const assessedValue = parseAssessed(input.assessedValue, fields);
  const noticeDate = parseNoticeDate(input.noticeDate, fields);
  if (Object.keys(fields).length > 0) {
    const messages = Object.values(fields);
    return {
      ok: false,
      error: messages.length === 1 ? messages[0] : "Required fields are missing.",
      fields,
    };
  }
  return {
    ok: true,
    value: {
      ...input,
      assessedValue,
      noticeDate,
      website: "",
    },
  };
}

function extname(name) {
  const base = name.split(/[/\\]/).pop() ?? "";
  const i = base.lastIndexOf(".");
  return i >= 0 ? base.slice(i).toLowerCase() : "";
}

function sanitizeFilename(name) {
  const base = (name.split(/[/\\]/).pop() ?? "").replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^\.+/, "");
  return base.slice(0, 120);
}

function mimeAllowed(ext, mime) {
  if (!mime || mime === "application/octet-stream") return true;
  if (ext === ".pdf") return mime === "application/pdf";
  if (ext === ".csv") return mime === "text/csv" || mime === "application/csv" || mime === "text/plain" || mime === "application/vnd.ms-excel";
  if (ext === ".xls") return mime === "application/vnd.ms-excel";
  if (ext === ".xlsx") {
    return mime === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" || mime === "application/zip";
  }
  return false;
}

async function readFile(file) {
  const originalName = sanitizeFilename(file.name || "");
  if (!originalName) throw new IntakeError(400, "The file name is not usable.", { file: "The file name is not usable." });
  const ext = extname(originalName);
  if (!FILE_EXT.has(ext)) {
    throw new IntakeError(400, "Upload a PDF or spreadsheet (.pdf, .csv, .xls, .xlsx).", {
      file: "Upload a PDF or spreadsheet (.pdf, .csv, .xls, .xlsx).",
    });
  }
  if (file.size === 0) throw new IntakeError(400, "The file is empty.", { file: "The file is empty." });
  if (file.size > FILE_MAX) throw new IntakeError(413, "File exceeds the 25 MB limit.", { file: "File exceeds the 25 MB limit." });
  const mime = String(file.type || "").toLowerCase().split(";")[0].trim();
  if (!mimeAllowed(ext, mime)) {
    throw new IntakeError(400, "Upload a PDF or spreadsheet (.pdf, .csv, .xls, .xlsx).", {
      file: "That file type is not a PDF or spreadsheet.",
    });
  }
  return {
    name: originalName,
    type: mime || "application/octet-stream",
    bytes: new Uint8Array(await file.arrayBuffer()),
  };
}

async function readBody(request) {
  const type = (request.headers.get("content-type") || "").toLowerCase();
  if (type.includes("application/json")) {
    let raw;
    try {
      raw = await request.json();
    } catch {
      throw new IntakeError(400, "JSON body is not valid.");
    }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new IntakeError(400, "JSON body must be an object.");
    return { fields: raw, file: null };
  }
  if (type.includes("multipart/form-data")) {
    let form;
    try {
      form = await request.formData();
    } catch {
      throw new IntakeError(400, "Could not read the form.");
    }
    const fields = {};
    const files = [];
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") fields[key] = value;
      else if (value && typeof value.size === "number" && value.size > 0) files.push(value);
    }
    if (files.length > 1) throw new IntakeError(400, "Send one file.", { file: "Send one file." });
    return { fields, file: files[0] ?? null };
  }
  if (type.includes("application/x-www-form-urlencoded")) {
    const params = new URLSearchParams(await request.text());
    const fields = {};
    for (const [key, value] of params.entries()) fields[key] = value;
    return { fields, file: null };
  }
  throw new IntakeError(415, "Send JSON or multipart form data.");
}

function clientIp(request, explicit) {
  if (explicit) return explicit;
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

function memoryAllow(ip, limit, windowMs, now) {
  const recent = (memoryBuckets.get(ip) ?? []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    memoryBuckets.set(ip, recent);
    return false;
  }
  recent.push(now);
  memoryBuckets.set(ip, recent);
  return true;
}

async function kvAllow(kv, ip, limit, windowSec) {
  const key = `rl:${ip}`;
  const current = Number((await kv.get(key)) || "0");
  if (Number.isFinite(current) && current >= limit) return false;
  await kv.put(key, String((Number.isFinite(current) ? current : 0) + 1), { expirationTtl: Math.max(60, windowSec) });
  return true;
}

function reference(now = new Date()) {
  const token = crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
  return `TP-${now.getUTCFullYear()}-${token}`;
}

function successBody(ref, extra = {}) {
  return {
    ok: true,
    reference: ref,
    message: INTAKE_MESSAGE,
    nextSteps: NEXT_STEPS,
    contact: CONTACT,
    ...extra,
  };
}

function prefersHtml(request) {
  const type = request.headers.get("content-type") || "";
  if (type.includes("application/json")) return false;
  const accept = request.headers.get("accept") || "";
  return accept.includes("text/html");
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

function htmlPage(status, body) {
  const title = body.ok ? "Parcel received" : "Intake";
  const steps = Array.isArray(body.nextSteps)
    ? `<ol>${body.nextSteps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>`
    : "";
  const detail = body.ok
    ? `<p>${esc(body.message)}</p><p>Reference <strong>${esc(body.reference)}</strong></p>${steps}<p>Email <a href="mailto:hello@taxpeel.co">hello@taxpeel.co</a></p>`
    : `<p>${esc(body.error || "Something went wrong.")}</p>`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${title} | TaxPeel</title>
</head>
<body style="margin:0;background:#f4f3ed;color:#161f1a;font-family:Georgia,serif">
  <main style="max-width:40rem;margin:0 auto;padding:3rem 1.5rem">
    <p style="font-family:ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:#a9853c;font-size:12px">TaxPeel</p>
    <h1 style="font-size:2rem;line-height:1.1">${title}</h1>
    ${detail}
    <p><a href="/">Back to taxpeel.co</a></p>
  </main>
</body>
</html>`;
}

function respond(request, status, body) {
  const headers = {
    "cache-control": "no-store",
    "x-robots-tag": "noindex",
  };
  if (prefersHtml(request)) {
    headers["content-type"] = "text/html; charset=utf-8";
    return new Response(htmlPage(status, body), { status, headers });
  }
  headers["content-type"] = "application/json; charset=utf-8";
  return new Response(JSON.stringify(body), { status, headers });
}

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function emailText(record) {
  const f = record.fields;
  return [
    `TaxPeel intake ${record.reference}`,
    "",
    `Owner: ${f.ownerName}`,
    `Email: ${f.email}`,
    `Phone: ${f.phone}`,
    f.company ? `Company: ${f.company}` : null,
    `Property: ${f.propertyAddress}`,
    `County: ${f.county}`,
    `State: ${f.state}`,
    `Type: ${f.propertyType}`,
    f.assessedValue != null ? `Assessed value: ${f.assessedValue}` : null,
    f.noticeDate ? `Notice date: ${f.noticeDate}` : null,
    f.annualTaxBill ? `Annual tax bill (submitter's figure): ${f.annualTaxBill}` : null,
    f.submittedBy ? `Submitted by: ${f.submittedBy}` : null,
    f.source ? `Source: ${f.source}` : null,
    record.file ? `File: ${record.file.name} (${record.file.bytes} bytes, stored: ${record.file.stored})` : null,
    "",
    f.notes || null,
    "",
    `Received: ${record.receivedAt}`,
  ]
    .filter((line) => line != null)
    .join("\n");
}

async function sendEmail(env, record, file, fetchImpl) {
  const payload = {
    from: env.RESEND_FROM,
    to: [env.INTAKE_TO || CONTACT.email],
    reply_to: record.fields.email,
    subject: `TaxPeel intake ${record.reference} — ${record.fields.county}, ${record.fields.state}`,
    text: emailText(record),
  };
  if (file) {
    payload.attachments = [
      {
        filename: file.name,
        content: bytesToBase64(file.bytes),
      },
    ];
  }
  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Resend ${res.status}: ${detail.slice(0, 300)}`);
  }
}

export async function handleIntakeRequest(request, options = {}) {
  const env = options.env ?? globalThis.process?.env ?? {};
  if (request.method === "GET") {
    return respond(request, 405, {
      ok: false,
      error: "Use POST. The contract is https://taxpeel.co/openapi.json.",
    });
  }
  if (request.method !== "POST") {
    return respond(request, 405, { ok: false, error: "Use POST." });
  }

  const limit = Number(env.INTAKE_RATE_LIMIT || 8);
  const windowMs = Number(env.INTAKE_RATE_WINDOW_MS || 60 * 60 * 1000);
  const ip = clientIp(request, options.ip);
  const allowed = options.kv
    ? await kvAllow(options.kv, ip, limit, Math.ceil(windowMs / 1000))
    : memoryAllow(ip, limit, windowMs, options.now ?? Date.now());
  if (!allowed) {
    return respond(request, 429, { ok: false, error: "Too many attempts. Try again in a few minutes." });
  }

  let parsed;
  try {
    parsed = await readBody(request);
  } catch (err) {
    if (err instanceof IntakeError) return respond(request, err.status, { ok: false, error: err.message, fields: err.fields });
    return respond(request, 400, { ok: false, error: "Could not read the request." });
  }

  const normalized = normalizeFields(parsed.fields);
  const validated = validateFields(normalized);
  if (validated.honeypot) return respond(request, 200, successBody(reference()));
  if (!validated.ok) return respond(request, 400, { ok: false, error: validated.error, fields: validated.fields });

  let file = null;
  if (parsed.file) {
    try {
      file = await readFile(parsed.file);
    } catch (err) {
      if (err instanceof IntakeError) return respond(request, err.status, { ok: false, error: err.message, fields: err.fields });
      return respond(request, 400, { ok: false, error: "Could not read the file." });
    }
  }

  const ref = reference();
  const record = {
    reference: ref,
    receivedAt: new Date(options.now ?? Date.now()).toISOString(),
    ip,
    fields: validated.value,
    file: file ? { name: file.name, bytes: file.bytes.length, type: file.type, stored: false } : null,
  };

  let log = "not configured";
  if (options.kv) {
    try {
      await options.kv.put(`intake:${ref}`, JSON.stringify(record));
      log = "stored";
    } catch (err) {
      console.error("intake log failed", err);
    }
  } else {
    console.log(JSON.stringify({ intake: record }));
  }

  let fileStored = false;
  if (file && options.r2) {
    try {
      await options.r2.put(`intake/${ref}/${file.name}`, file.bytes, {
        httpMetadata: { contentType: file.type },
      });
      fileStored = true;
      record.file.stored = true;
      if (options.kv && log === "stored") {
        await options.kv.put(`intake:${ref}`, JSON.stringify(record));
      }
    } catch (err) {
      console.error("intake file store failed", err);
    }
  }

  let email = "not configured";
  if (env.RESEND_API_KEY && env.RESEND_FROM) {
    try {
      await sendEmail(env, record, file, options.fetch ?? fetch);
      email = "sent";
      if (file) fileStored = true;
    } catch (err) {
      console.error("intake email failed", err);
      email = "failed";
    }
  }

  const body = successBody(ref, {
    email,
    log,
    ...(file ? { fileStored } : {}),
  });

  const preview = !env.RESEND_API_KEY && !options.kv;
  if (!preview && email === "failed" && log !== "stored") {
    return respond(request, 502, {
      ok: false,
      error: "Intake could not be delivered. Email hello@taxpeel.co.",
      email,
      log,
    });
  }
  return respond(request, 200, body);
}

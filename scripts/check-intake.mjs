import assert from "node:assert/strict";
import test from "node:test";
import { handleIntakeRequest, resetRateLimits } from "../lib/intake.mjs";

const valid = {
  ownerName: "Jane Owner",
  email: "jane@example.com",
  phone: "555-0100",
  propertyAddress: "123 S Main St, Salt Lake City, UT",
  county: "Salt Lake",
  state: "UT",
  propertyType: "Office",
};

function jsonRequest(body, headers = {}) {
  return new Request("https://taxpeel.co/api/intake", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

test("preview accepts a parcel and flags email as not configured", async () => {
  resetRateLimits();
  const response = await handleIntakeRequest(jsonRequest(valid), { ip: "203.0.113.10", env: {} });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.email, "not configured");
  assert.equal(body.log, "not configured");
  assert.equal(body.message, "We have the parcel and will review it.");
  assert.match(body.reference, /^TP-\d{4}-[0-9A-F]{8}$/);
  assert.equal(body.contact.email, "hello@taxpeel.co");
  assert.ok(body.nextSteps.length >= 3);
});

test("accepts the research-plan field aliases", async () => {
  resetRateLimits();
  const response = await handleIntakeRequest(
    jsonRequest({
      state: "Utah",
      county: "Salt Lake",
      property_type: "multifamily_5plus",
      address: "1 State St",
      assessed_value: "$4,200,000",
      notice_date: "2026-11-20",
      contact: { name: "Ada Owner", email: "ada@example.com", phone: "555-0199" },
      submitted_by: "agent_on_behalf",
      source: "web",
    }),
    { ip: "203.0.113.11", env: {} },
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
});

test("rejects a missing email and a bad state", async () => {
  resetRateLimits();
  const missing = await handleIntakeRequest(jsonRequest({ ...valid, email: "not-an-email" }), {
    ip: "203.0.113.12",
    env: {},
  });
  assert.equal(missing.status, 400);
  const missingBody = await missing.json();
  assert.equal(missingBody.ok, false);
  assert.equal(missingBody.fields.email, "A valid email is required.");

  const state = await handleIntakeRequest(jsonRequest({ ...valid, state: "ZZ" }), {
    ip: "203.0.113.13",
    env: {},
  });
  assert.equal(state.status, 400);
  const stateBody = await state.json();
  assert.match(stateBody.fields.state, /2-letter/);
});

test("honeypot returns success and does not log the submission", async () => {
  resetRateLimits();
  const lines = [];
  const original = console.log;
  console.log = (line) => lines.push(String(line));
  try {
    const response = await handleIntakeRequest(jsonRequest({ ...valid, website: "https://spam.example" }), {
      ip: "203.0.113.14",
      env: {},
    });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.ok, true);
    assert.equal(body.email, undefined);
  } finally {
    console.log = original;
  }
  assert.equal(lines.some((line) => line.includes("jane@example.com")), false);
});

test("rate limit returns 429", async () => {
  resetRateLimits();
  const env = { INTAKE_RATE_LIMIT: "2" };
  const first = await handleIntakeRequest(jsonRequest(valid), { ip: "203.0.113.15", env });
  const second = await handleIntakeRequest(jsonRequest(valid), { ip: "203.0.113.15", env });
  const third = await handleIntakeRequest(jsonRequest(valid), { ip: "203.0.113.15", env });
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(third.status, 429);
});

test("rejects a disallowed upload and accepts a pdf when email is not configured", async () => {
  resetRateLimits();
  const bad = new FormData();
  for (const [key, value] of Object.entries(valid)) bad.set(key, value);
  bad.set("file", new File(["hello"], "notes.txt", { type: "text/plain" }));
  const badResponse = await handleIntakeRequest(
    new Request("https://taxpeel.co/api/intake", { method: "POST", body: bad, headers: { accept: "application/json" } }),
    { ip: "203.0.113.16", env: {} },
  );
  assert.equal(badResponse.status, 400);

  const good = new FormData();
  for (const [key, value] of Object.entries(valid)) good.set(key, value);
  good.set("file", new File(["%PDF-1.4"], "rent.pdf", { type: "application/pdf" }));
  const goodResponse = await handleIntakeRequest(
    new Request("https://taxpeel.co/api/intake", { method: "POST", body: good, headers: { accept: "application/json" } }),
    { ip: "203.0.113.17", env: {} },
  );
  assert.equal(goodResponse.status, 200);
  const body = await goodResponse.json();
  assert.equal(body.fileStored, false);
  assert.equal(body.email, "not configured");
});

test("html form posts receive an html page", async () => {
  resetRateLimits();
  const response = await handleIntakeRequest(
    new Request("https://taxpeel.co/api/intake", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "text/html" },
      body: new URLSearchParams(valid),
    }),
    { ip: "203.0.113.18", env: {} },
  );
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /text\/html/);
  const html = await response.text();
  assert.match(html, /<h1[^>]*>Parcel received<\/h1>/);
  assert.match(html, /TP-\d{4}-/);
});

test("stores in KV and sends through Resend when both are configured", async () => {
  resetRateLimits();
  const saved = new Map();
  const kv = {
    async get(key) {
      return saved.has(key) ? saved.get(key) : null;
    },
    async put(key, value) {
      saved.set(key, value);
    },
  };
  const calls = [];
  const response = await handleIntakeRequest(jsonRequest({ ...valid, notes: "Vacant second floor" }), {
    ip: "203.0.113.19",
    env: { RESEND_API_KEY: "re_test", RESEND_FROM: "TaxPeel <hello@taxpeel.co>", INTAKE_TO: "hello@taxpeel.co" },
    kv,
    fetch: async (url, init) => {
      calls.push({ url, init });
      return new Response("{}", { status: 200 });
    },
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.email, "sent");
  assert.equal(body.log, "stored");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  const payload = JSON.parse(calls[0].init.body);
  assert.equal(payload.to[0], "hello@taxpeel.co");
  assert.match(payload.text, /Vacant second floor/);
  assert.equal([...saved.keys()].some((key) => key.startsWith("intake:TP-")), true);
});

test("returns 502 when delivery was configured and both email and the log fail", async () => {
  resetRateLimits();
  const response = await handleIntakeRequest(jsonRequest(valid), {
    ip: "203.0.113.20",
    env: { RESEND_API_KEY: "re_test", RESEND_FROM: "TaxPeel <hello@taxpeel.co>" },
    fetch: async () => new Response("nope", { status: 500 }),
  });
  assert.equal(response.status, 502);
  const body = await response.json();
  assert.equal(body.email, "failed");
  assert.equal(body.log, "not configured");
});

import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeEndpoint,
  rememberSubmission,
  throttleDecision,
  THROTTLE_MAX_PER_WINDOW,
  THROTTLE_MIN_GAP_MS,
  validateIntake,
} from "../lib/intake-form.mjs";

const valid = {
  name: "Jane Owner",
  email: "jane@example.com",
  phone: "555-0100",
  company: "Owner LLC",
  propertyAddress: "123 Main St",
  state: "UT",
  propertyType: "Office",
  message: "Please take a look.",
  sourcePage: "/",
  website: "",
};

test("accepts a complete submission and keeps the sheet fields", () => {
  const result = validateIntake(valid);
  assert.equal(result.ok, true);
  assert.deepEqual(Object.keys(result.payload), [
    "name",
    "email",
    "phone",
    "company",
    "propertyAddress",
    "state",
    "propertyType",
    "message",
    "sourcePage",
    "website",
  ]);
  assert.equal(result.payload.website, "");
  assert.equal(result.payload.state, "UT");
});

test("rejects a missing email and an unknown property type", () => {
  const result = validateIntake({ ...valid, email: "not-an-email", propertyType: "Warehouse" });
  assert.equal(result.ok, false);
  assert.equal(result.honeypot, false);
  assert.ok(result.errors.email);
  assert.ok(result.errors.propertyType);
});

test("a filled honeypot is rejected and not turned into a payload", () => {
  const result = validateIntake({ ...valid, website: "https://spam.example" });
  assert.equal(result.ok, false);
  assert.equal(result.honeypot, true);
  assert.equal(result.payload, undefined);
});

test("https endpoints are kept and anything else is treated as unset", () => {
  assert.equal(normalizeEndpoint(""), "");
  assert.equal(normalizeEndpoint("http://script.google.com/macros/s/abc/exec"), "");
  assert.equal(
    normalizeEndpoint("https://script.google.com/macros/s/abc/exec"),
    "https://script.google.com/macros/s/abc/exec",
  );
});

test("client throttle blocks a burst and then allows a later send", () => {
  const start = 1_700_000_000_000;
  let stamps = [];
  for (let i = 0; i < THROTTLE_MAX_PER_WINDOW; i++) {
    const now = start + i * THROTTLE_MIN_GAP_MS;
    const decision = throttleDecision(stamps, now);
    assert.equal(decision.allowed, true);
    stamps = rememberSubmission(stamps, now);
  }
  const blocked = throttleDecision(stamps, start + THROTTLE_MAX_PER_WINDOW * THROTTLE_MIN_GAP_MS);
  assert.equal(blocked.allowed, false);
  const later = throttleDecision(stamps, start + 2 * 60 * 60 * 1000);
  assert.equal(later.allowed, true);
});

test("Apps Script appends the header order, rejects the honeypot, and sets Status New", () => {
  const source = fs.readFileSync("apps-script/intake.gs", "utf8");
  assert.match(source, /function doPost/);
  assert.match(source, /1NErdz7NTQClqfN1vhu-pPHe8OxeXCWPCw-b4coDR53Q/);
  assert.match(source, /Submissions/);
  assert.match(source, /"Submitted At"/);
  assert.match(source, /"Source Page"/);
  assert.match(source, /"New"/);
  assert.match(source, /data\.website/);
  assert.match(source, /ignored: true/);
  assert.match(source, /toISOString/);
  assert.doesNotMatch(source, /RESEND|INTAKE_LOG|INTAKE_FILES/);
});

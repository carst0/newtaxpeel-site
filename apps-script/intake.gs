/**
 * TaxPeel assessment-review intake.
 * Appends one row to the "Submissions" tab. Deploy as a web app (see README.md).
 * The spreadsheet sharing stays private. "Anyone" on the deployment only allows POST.
 */
var SPREADSHEET_ID = "1NErdz7NTQClqfN1vhu-pPHe8OxeXCWPCw-b4coDR53Q";
var SHEET_NAME = "Submissions";
var HEADERS = [
  "Submitted At",
  "Name",
  "Email",
  "Phone",
  "Company",
  "Property Address",
  "State",
  "Property Type",
  "Message",
  "Source Page",
  "Status",
];
var PROPERTY_TYPES = ["Office", "Retail", "Industrial", "Multifamily", "Hospitality", "Land", "Other"];

function doGet() {
  return json_({ ok: true, service: "taxpeel-intake" });
}

function doPost(e) {
  try {
    var data = readBody_(e);
    if (text_(data.website)) {
      return json_({ ok: true, ignored: true });
    }
    var checked = validate_(data);
    if (!checked.ok) return json_({ ok: false, error: checked.error });
    appendRow_(checked.values);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: "Could not save the submission." });
  }
}

function readBody_(e) {
  var contents = e && e.postData && e.postData.contents ? String(e.postData.contents) : "";
  if (contents && contents.trim().charAt(0) === "{") {
    return JSON.parse(contents);
  }
  return (e && e.parameter) || {};
}

function validate_(data) {
  var name = text_(data.name).slice(0, 120);
  var email = text_(data.email).slice(0, 200);
  var phone = text_(data.phone).slice(0, 80);
  var company = text_(data.company).slice(0, 160);
  var propertyAddress = text_(data.propertyAddress).slice(0, 500);
  var state = text_(data.state).slice(0, 40);
  var propertyType = canonicalType_(data.propertyType);
  var message = text_(data.message).slice(0, 4000);
  var sourcePage = text_(data.sourcePage).slice(0, 200);

  if (!name) return { ok: false, error: "Name is required." };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "A valid email is required." };
  if (!phone) return { ok: false, error: "Phone is required." };
  if (!propertyAddress) return { ok: false, error: "Property address is required." };
  if (!state) return { ok: false, error: "State is required." };
  if (!propertyType) return { ok: false, error: "Choose a property type." };

  return {
    ok: true,
    values: [
      new Date().toISOString(),
      name,
      email,
      phone,
      company,
      propertyAddress,
      state,
      propertyType,
      message,
      sourcePage,
      "New",
    ],
  };
}

function canonicalType_(value) {
  var raw = text_(value).toLowerCase();
  for (var i = 0; i < PROPERTY_TYPES.length; i++) {
    if (PROPERTY_TYPES[i].toLowerCase() === raw) return PROPERTY_TYPES[i];
  }
  return "";
}

function appendRow_(values) {
  var sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error("missing sheet");
  var header = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  for (var i = 0; i < HEADERS.length; i++) {
    if (String(header[i]) !== HEADERS[i]) throw new Error("header mismatch");
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet.appendRow(values);
  } finally {
    lock.releaseLock();
  }
}

function text_(value) {
  return String(value == null ? "" : value).trim();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

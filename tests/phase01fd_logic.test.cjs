const assert = require("node:assert/strict"),
  D = require("../prototype/assets/documents.js"),
  F = require("../prototype/assets/finance.js");
let n = 0;
function t(name, fn) {
  fn();
  n++;
  console.log("PASS", name);
}
const r = {
  id: "internal-uuid",
  reference: "DEMO-005",
  name: "<img src=x onerror=alert(1)>",
  type: "Tour Package",
  status: "Confirmed",
  adults: 2,
  kids: 1,
  total: 15000.01,
  paid: 1000.02,
  services: ["travel", "cab", "hotel", "activity", "itinerary"],
  start: "2026-12-01",
  end: "2026-12-03",
  pickup: "Airport",
  drop: "Station",
  internal: "PRIVATE-INTERNAL",
  paymentDue: "2026-12-01",
  advanced: {
    version: 2,
    cab: [
      {
        id: "c",
        status: "confirmed",
        vehicle: "Demo Sedan",
        driver: "Demo Driver",
        registration: "DEMO-VEH",
        driverMobile: "PRIVATE-MOBILE",
        start: "2026-12-01T10:00",
        end: "2026-12-03T11:00",
        pickup: "Airport",
        drop: "Station",
        transportCost: "5000",
        transportCostReason: "PRIVATE-COST",
        inclusions: "Transfer",
      },
      { id: "cancel", status: "cancelled", vehicle: "CANCELLED-LEG" },
    ],
    hotel: [
      { property: "Demo hotel", supplierCost: "PRIVATE-HOTEL" },
      { property: "CANCELLED-HOTEL", status: "cancelled" },
    ],
    activity: [{ name: "Demo activity", notes: "PRIVATE-ACTIVITY" }],
    itinerary: [
      {
        title: "Day one",
        stops: [{ name: "Tea garden", description: "PRIVATE-UNREVIEWED" }],
      },
    ],
    packageSnapshot: {
      inclusions: "Breakfast\nTransfer",
      exclusions: "Entry fees",
    },
  },
};
const d = { start: r.start, end: r.end };
const p = D.project(r, d);
let rr = F.append(
  r,
  "receipt",
  {
    amount: "500.03",
    date: "2026-11-26",
    method: "UPI",
    reference: "PRIVATE-REF",
    notes: "PRIVATE-PAYMENT",
  },
  "receipt-uuid",
  "2026-11-26T12:00:00Z",
);
if (rr.record) rr = rr.record;
const pr = D.project(rr, d, "receipt-uuid");
t("exact legacy opening projection", () => assert.equal(p.paid, 100002));
t("exact booking total", () => assert.equal(p.total, 1500001));
t("exact remaining due", () => assert.equal(p.due, 1399999));
t("receipt uses selected transaction only", () =>
  assert.deepEqual(pr.receipt, {
    date: "2026-11-26",
    paise: 50003,
    method: "UPI",
  }),
);
t("paid includes receipt once", () => assert.equal(pr.paid, 150005));
t("opening is not a receipt", () => assert.equal(p.receipt, null));
t("no unknown receipt", () =>
  assert.equal(D.project(rr, d, "unknown").receipt, null),
);
t("receipt missing blocked", () =>
  assert.throws(() => D.markup("receipt", r, d), /dated receipt/),
);
t("receipt contains amount and not private reference", () => {
  const m = D.markup("receipt", rr, d, "receipt-uuid");
  assert.match(m, /500\.03/);
  assert.doesNotMatch(m, /PRIVATE|receipt-uuid|internal-uuid|15,000/);
});
t("quotation escapes name", () => {
  const m = D.markup("quotation", r, d);
  assert.match(m, /&lt;img/);
  assert.doesNotMatch(m, /<img src=x/);
});
t("quotation redacts private values and cancelled services", () =>
  assert.doesNotMatch(
    D.markup("quotation", r, d),
    /PRIVATE|CANCELLED-|internal-uuid/,
  ),
);
t("quotation includes terms from historical snapshot", () => {
  const m = D.markup("quotation", r, d);
  assert.match(m, /Breakfast/);
  assert.match(m, /Entry fees/);
});
t("confirmation requires confirmed status", () =>
  assert.throws(
    () => D.markup("confirmation", { ...r, status: "Inquiry" }, d),
    /confirmed/,
  ),
);
t("cancelled confirmation blocked", () =>
  assert.throws(
    () => D.markup("confirmation", { ...r, status: "Cancelled" }, d),
    /cancelled/,
  ),
);
t("draft quotation blocked", () =>
  assert.throws(
    () => D.markup("quotation", { ...r, status: "Draft" }, d),
    /Draft/,
  ),
);
t("historical dated receipt still available", () =>
  assert.match(
    D.markup("receipt", { ...rr, status: "Cancelled" }, d, "receipt-uuid"),
    /500\.03/,
  ),
);
t("driver sheet explicit confirmed leg only", () => {
  assert.equal(p.transport.length, 1);
  const m = D.markup("driver", r, d);
  assert.match(m, /Demo Driver/);
  assert.doesNotMatch(m, /PRIVATE|CANCELLED-|15,000/);
});
t("tentative leg cannot produce driver sheet", () =>
  assert.throws(
    () =>
      D.markup(
        "driver",
        { ...r, advanced: { ...r.advanced, cab: [{ status: "tentative" }] } },
        d,
      ),
    /confirmed transport/,
  ),
);
t("inactive cab hidden in driver projection", () =>
  assert.equal(D.transport({ ...r, services: ["hotel"] }).length, 0),
);
t("unknown document blocked", () =>
  assert.throws(() => D.markup("tax-invoice", r, d), /Unknown/),
);
t("draft mark present", () =>
  assert.match(D.markup("confirmation", r, d), /NOT ISSUED/),
);
t("unknown tokens clearly flagged", () =>
  assert.deepEqual(D.merge("{{x}}", {}).unknown, ["x"]),
);
t("missing values flagged", () =>
  assert.deepEqual(D.merge("{{company_phone}}", {}).missing, ["company_phone"]),
);
t("zero value not missing", () =>
  assert.equal(D.merge("{{children}}", { children: 0 }).output, "0"),
);
t("malformed token flagged", () =>
  assert.ok(D.merge("{{customer_name", {}).unknown.length),
);
t("unknown variable cannot access prototype", () =>
  assert.equal(D.merge("{{constructor}}", {}).output, "[Unknown: constructor]"),
);
t("known token resolved verbatim", () =>
  assert.equal(
    D.merge("{{customer_name}}", { customer_name: r.name }).output,
    r.name,
  ),
);
t("unconfigured contacts missing", () =>
  assert.equal(D.values(r, p).company_phone, undefined),
);
t("receipt template uses individual receipt", () =>
  assert.equal(D.values(rr, pr).payment_amount, "500.03"),
);
t("no private fields in message variables", () =>
  assert.doesNotMatch(JSON.stringify(D.values(r, p)), /PRIVATE/),
);
t("hidden travel fields not projected", () =>
  assert.equal(
    D.values(
      { ...r, services: ["hotel"] },
      D.project({ ...r, services: ["hotel"] }, d),
    ).pickup_location,
    "",
  ),
);
t("no guessed country code", () =>
  assert.equal(D.recipient("whatsapp", "9000000000"), false),
);
t("explicit international phone format", () =>
  assert.equal(D.recipient("whatsapp", "+91 9000000000"), true),
);
t("invalid email flagged", () =>
  assert.equal(D.recipient("email", "no-address"), false),
);
t("valid email format", () =>
  assert.equal(D.recipient("email", "demo@example.invalid"), true),
);
const template = (k) => ({
  ...D.reference.templates.find((x) => x.key === k),
  enabled: true,
});
t("inquiry confirmation message blocked", () =>
  assert.match(
    D.messageEligibility(
      template("booking_confirmation_whatsapp"),
      { ...r, status: "Inquiry" },
      p,
    ),
    /confirmed/,
  ),
);
t("receipt message requires individual receipt", () =>
  assert.match(
    D.messageEligibility(template("payment_received_whatsapp"), r, p),
    /dated receipt/,
  ),
);
t("undated reminder blocked", () =>
  assert.match(
    D.messageEligibility(
      template("balance_reminder_whatsapp"),
      { ...r, paymentDue: "" },
      p,
    ),
    /due date/,
  ),
);
t("positive balance and due date allowed", () =>
  assert.equal(
    D.messageEligibility(template("balance_reminder_whatsapp"), r, p),
    "",
  ),
);
t("settled reminder blocked", () =>
  assert.match(
    D.messageEligibility(template("balance_reminder_whatsapp"), r, {
      ...p,
      due: 0,
    }),
    /positive balance/,
  ),
);
t("driver details sharing deferred", () =>
  assert.match(
    D.messageEligibility(template("driver_details_whatsapp"), r, p),
    /deferred/,
  ),
);
t("review message gated by completion", () =>
  assert.match(
    D.messageEligibility(template("thank_you_review_whatsapp"), r, p),
    /completed/,
  ),
);
t("inactive template blocked", () =>
  assert.match(
    D.messageEligibility(
      { ...template("quotation_email"), enabled: false },
      r,
      p,
    ),
    /inactive/,
  ),
);
t("source reference counts", () => {
  assert.equal(D.reference.templates.length, 8);
  assert.equal(D.reference.roles.length, 6);
  assert.equal(D.reference.permissions.length, 33);
});
t("administrator reference grants all", () =>
  assert.equal(D.reference.grants.administrator.length, 33),
);
t("read-only reference excludes send", () =>
  assert.ok(!D.reference.grants.read_only.includes("communications.send")),
);
t("projection is read-only", () => {
  const before = JSON.stringify(rr);
  D.markup("receipt", rr, d, "receipt-uuid");
  D.project(rr, d);
  assert.equal(JSON.stringify(rr), before);
});
console.log(`${n}/${n} document logic checks passed`);

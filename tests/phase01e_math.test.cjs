// Pure-function verification. Browser integration still required.
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");
const root = path.join(__dirname, "../prototype/assets");
const raw = fs.readFileSync(path.join(root, "advanced-editor.js"), "utf8");
const publicReturn = raw.lastIndexOf("\n  return {");
assert(publicReturn >= 0, "module return found");
const source =
  raw.slice(0, publicReturn) +
  "\nreturn {cents,lineTotal,chargeService};\n})();";
const ctx = vm.createContext({});
vm.runInContext(source + "\nthis.math=MDHAdvanced;", ctx);
const { cents, lineTotal, chargeService } = ctx.math;
assert.equal(cents("1000.01"), 100001);
assert.equal(cents("0.13"), 13);
assert.equal(cents("0.001"), null);
assert.equal(cents("-1"), null);
assert.equal(cents("1e3"), null);
assert.equal(lineTotal({ quantity: "2", unitPrice: "0.13" }), 26);
assert.equal(lineTotal({ quantity: "0.5", unitPrice: "0.01" }), 1);
assert.equal(lineTotal({ quantity: "0", unitPrice: "12" }), null);
assert.equal(
  lineTotal({ quantity: "99999.99", unitPrice: "9999999999.99" }),
  null,
);
assert.equal(chargeService({ type: "Hotel", service: "Shared" }), "hotel");
assert.equal(chargeService({ type: "Cab", service: "activity" }), "cab");
assert.equal(chargeService({ type: "Package", service: "hotel" }), "Shared");
assert.equal(
  chargeService({ type: "Package Add-on", service: "activity" }),
  "activity",
);
const js = fs.readFileSync(path.join(root, "prototype.js"), "utf8");
const head = js.slice(0, js.indexOf("const seed ="));
vm.runInContext(head + "\nthis.tripDates=tripDates;", ctx);
let r = ctx.tripDates({
  type: "Hotel Only",
  services: ["hotel"],
  checkin: "2026-12-06",
  checkout: "2026-12-08",
  advanced: { hotel: [{ checkin: "2026-12-04", checkout: "2026-12-10" }] },
});
assert.equal(r.start, "2026-12-04");
assert.equal(r.end, "2026-12-10");
r = ctx.tripDates({
  type: "Hotel Only",
  services: [],
  advanced: { hotel: [{ checkin: "2026-12-04", checkout: "2026-12-10" }] },
});
assert.equal(r.start, "");
assert.equal(r.end, "");
r = ctx.tripDates({
  type: "Activity / Experience",
  services: ["activity"],
  activitydate: "2026-12-07T10:00",
  advanced: { activity: [{ date: "2026-12-06T12:00" }] },
});
assert.equal(r.start, "2026-12-06");
assert.equal(r.end, "2026-12-07");
console.log(
  "PASS: 19 pure-function assertions (money parsing, rounding, charge service mapping, date projections)",
);

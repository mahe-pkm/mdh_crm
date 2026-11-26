const assert = require("node:assert/strict");
const P = require("../prototype/assets/package-catalog.js");
const places = require("../prototype/assets/itinerary-places.js");
let n = 0;
function check(label, fn) {
  fn();
  console.log("PASS", label);
  n++;
}
const db = P.fixture(),
  base = db.packages[0];
let seq = 0;
const apply = (p = base, start = "2026-12-01", end = "2026-12-03", data = db) =>
  P.materialize(p, start, end, () => `id-${++seq}`, data);
check("71 source records", () => assert.equal(places.length, 71));
check("71 stable unique IDs", () =>
  assert.equal(new Set(places.map((x) => x.id)).size, 71),
);
check("destination counts", () =>
  assert.deepEqual(
    ["Munnar", "Thekkady", "Cochin"].map(
      (d) => P.filterPlaces(places, d).length,
    ),
    [55, 10, 6],
  ),
);
check("seven directions", () =>
  assert.equal(new Set(places.map((x) => x.direction)).size, 7),
);
check("provenance and review status", () =>
  assert(
    places.every(
      (x) =>
        x.sourceCommit === "d0b5aa02bab8cb724009b66a48ee5e1fe81976e6" &&
        x.reviewStatus === "unreviewed",
    ),
  ),
);
check("duplicate labels preserved by id", () => {
  const a = places.filter((x) => x.name === "Jeep Safari");
  assert(a.length > 1);
  assert.notEqual(a[0].id, a[1].id);
});
check("filter combined", () =>
  assert.equal(
    P.filterPlaces(places, "Munnar", "MATTUPETTY DIRECTION", "Rose Garden")[0]
      .id,
    "mun-mat-1",
  ),
);
check("empty filter", () =>
  assert.equal(
    P.filterPlaces(places, "Thekkady", "MATTUPETTY DIRECTION").length,
    0,
  ),
);
check("archive excludes source", () =>
  assert(
    !P.activePlaces({ ...db, archivedPlaces: ["mun-mat-1"] }).some(
      (x) => x.id === "mun-mat-1",
    ),
  ),
);
check("storage unavailable excludes source", () =>
  assert.equal(P.activePlaces({ ...db, unavailable: true }).length, 0),
);
check("valid fixture", () => assert(P.validDb(db)));
check("invalid storage", () => assert(!P.validDb({ version: 1 })));
check("duplicate catalogue IDs invalid", () =>
  assert(!P.validDb({ ...db, packages: [base, base] })),
);
check("three dated days", () =>
  assert.deepEqual(
    apply().days.map((d) => d.date),
    ["2026-12-01", "2026-12-02", "2026-12-03"],
  ),
);
check("year boundary", () =>
  assert.equal(
    apply(base, "2026-12-31", "2027-01-02").days[2].date,
    "2027-01-02",
  ),
);
check("leap day", () =>
  assert.equal(
    apply(base, "2028-02-28", "2028-03-01").days[1].date,
    "2028-02-29",
  ),
);
check("invalid date", () =>
  assert(!apply(base, "2026-02-30", "2026-03-04").ok),
);
check("short travel window", () =>
  assert(!apply(base, "2026-12-01", "2026-12-02").ok),
);
check("reversed date", () =>
  assert(!apply(base, "2026-12-04", "2026-12-01").ok),
);
check("archived package", () => assert(!apply({ ...base, archived: true }).ok));
check("missing place", () =>
  assert(
    !apply({ ...base, days: [{ title: "Day", placeIds: ["invalid"] }] }).ok,
  ),
);
check("duplicate place on same day", () =>
  assert(
    !apply({
      ...base,
      days: [{ title: "Day", placeIds: ["mun-mat-1", "mun-mat-1"] }],
    }).ok,
  ),
);
check("archived place blocks apply", () =>
  assert(
    !apply(base, "2026-12-01", "2026-12-03", {
      ...db,
      archivedPlaces: ["mun-mat-1"],
    }).ok,
  ),
);
check("fresh day and stop IDs", () => {
  const a = apply(),
    b = apply();
  assert.notEqual(a.days[0].id, b.days[0].id);
  assert.notEqual(a.days[1].stops[0].id, b.days[1].stops[0].id);
});
check("source name snapshot only", () => {
  const s = apply().days[1].stops[0];
  assert.equal(s.placeSnapshot.id, "mun-mat-1");
  assert(!("description" in s.placeSnapshot));
});
check("no automatic charges or allocations", () => {
  const a = apply();
  assert.deepEqual(Object.keys(a).sort(), ["days", "ok", "snapshot"]);
  assert(a.days.every((x) => !x.hotel && !x.vehicle && !x.driver));
});
check("package version preserves prior content", () => {
  const next = P.nextVersion(base, { ...base, name: "Changed" });
  assert.equal(next.id, base.id);
  assert.equal(next.version, 2);
  assert.equal(next.history[0].name, base.name);
});
check("materialized snapshot independent", () => {
  const a = apply();
  const newTemplate = P.nextVersion(base, { ...base, name: "Revision" });
  assert.notEqual(newTemplate.name, a.snapshot.name);
  assert.equal(a.snapshot.version, 1);
});
const r = {
  name: "Guest <tag>",
  type: "Tour Package",
  services: ["hotel", "cab", "activity", "itinerary"],
  total: 15000.01,
  paid: 1000.02,
  internal: "SECRET",
  advanced: {
    version: 2,
    hotel: [
      { property: "Demo hotel", supplierCost: "SECRET" },
      { property: "Cancelled hotel", status: "cancelled" },
    ],
    cab: [
      { category: "Sedan", driverMobile: "SECRET", transportCost: "SECRET" },
    ],
    activity: [{ name: "Demo activity", notes: "SECRET" }],
    itinerary: [
      {
        title: "Day",
        description: "Public description",
        internal: "SECRET",
        stops: [
          {
            name: "Rose Garden",
            time: "10:00",
            placeSnapshot: { description: "SECRET" },
          },
        ],
      },
    ],
    packageSnapshot: { inclusions: "Public package scope" },
  },
};
check("private fields excluded", () =>
  assert(!JSON.stringify(P.safeProjection(r)).includes("SECRET")),
);
check("cancelled excluded", () =>
  assert(!JSON.stringify(P.safeProjection(r)).includes("Cancelled hotel")),
);
check("hidden services excluded", () =>
  assert.equal(P.safeProjection({ ...r, services: [] }).hotel.length, 0),
);
check("public money preserved", () => {
  const x = P.safeProjection(r);
  assert.equal(x.total, r.total);
  assert.equal(x.paid, r.paid);
});
check("legacy hotel", () =>
  assert.equal(
    P.safeProjection({ type: "Hotel Only", hotel: "Legacy property" }).hotel[0]
      .property,
    "Legacy property",
  ),
);
check("ordered stops", () =>
  assert.equal(P.safeProjection(r).days[0].stops[0].name, "Rose Garden"),
);
check("activity snapshot excludes reference price", () =>
  assert(
    !(
      "referencePrice" in
      P.activitySnapshot({ id: "a", name: "Demo", referencePrice: "123" })
    ),
  ),
);
global.paise = (v) => Math.round(Number(v || 0) * 100);
global.money = (v) => "₹" + (v / 100).toFixed(2);
global.balanceText = (v) => "Due " + global.money(v);
check("branded output escapes customer data", () => {
  const m = P.documentMarkup(r);
  assert(m.includes("Guest &lt;tag&gt;"));
  assert(!m.includes("Guest <tag>"));
});
check("branded output excludes private policy and source claims", () => {
  const m = P.documentMarkup({
    ...r,
    bankDetails: "SECRET",
    taxPolicy: "SECRET",
    cancellationPolicy: "SECRET",
  });
  assert(!m.includes("SECRET"));
  assert(!m.includes("Kundala Lake"));
  assert(m.includes("₹15000.01"));
  assert(m.includes("₹1000.02"));
});
check("saved public terms only, empty and hidden services", () => {
  assert.deepEqual(P.safeProjection(r).inclusions, ["Public package scope"]);
  assert.deepEqual(P.safeProjection({ ...r, services: [] }).inclusions, []);
  assert.deepEqual(
    P.safeProjection({ ...r, status: "Cancelled" }).inclusions,
    [],
  );
  assert.deepEqual(
    P.safeProjection({
      type: "Cab Only",
      advanced: { scalars: { cabInclusions: "Legacy pickup" } },
    }).inclusions,
    ["Legacy pickup"],
  );
});
console.log(`${n}/${n} migration logic checks passed`);

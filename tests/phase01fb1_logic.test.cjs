const assert = require("node:assert/strict");
const H = require("../prototype/assets/hotel-catalog.js");
let n = 0;
function check(label, fn) {
  fn();
  n++;
  console.log("PASS | " + label);
}
const seed = H.fixture(),
  clone = (x) => JSON.parse(JSON.stringify(x));
const q = {
  hotelId: "demo-hotel-1",
  roomId: "demo-room-1",
  checkin: "2026-12-18",
  checkout: "2026-12-22",
  rooms: "1",
  occupancy: "2",
  meal: "CP",
  extraAdults: "0",
  childWithBed: "0",
  childWithoutBed: "0",
};
const calc = (p = {}, c = seed, asOf = "2026-11-26") =>
  H.calculate(c, { ...q, ...p }, asOf);
check("synthetic fixture", () =>
  assert(seed.synthetic && seed.rates.every((r) => r.synthetic)),
);
check("same season exact paise", () =>
  assert.equal(calc({ checkout: "2026-12-20" }).totalPaise, 434600),
);
check("checkout exclusive and cross season", () => {
  const v = calc();
  assert(v.ok);
  assert.equal(v.nights.length, 4);
  assert.equal(v.totalPaise, 1090400);
  assert.deepEqual(
    v.nights.map((n) => n.date),
    ["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"],
  );
});
check("two rooms", () =>
  assert.equal(calc({ rooms: "2" }).totalPaise, 2180800),
);
check("extra adult and child", () =>
  assert.equal(
    calc({ extraAdults: "1", childWithBed: "1" }).totalPaise,
    1498400,
  ),
);
check("room supplement", () =>
  assert.equal(
    calc({ checkin: "2026-12-24", checkout: "2026-12-26" }).totalPaise,
    739800,
  ),
);
check("person supplement explicit", () => {
  const c = clone(seed);
  c.rates[1].supplementBasis = "person";
  assert.equal(
    calc({ checkin: "2026-12-24", checkout: "2026-12-25", extraAdults: "1" }, c)
      .totalPaise,
    516900,
  );
});
check("reversed stay", () => assert(!calc({ checkout: "2026-12-17" }).ok));
check("invalid leap date", () => assert(!calc({ checkin: "2026-02-29" }).ok));
check("gap before season", () => assert(!calc({ checkin: "2026-11-30" }).ok));
check("gap inside interval", () => {
  const c = clone(seed);
  c.rates[0].to = "2026-12-18";
  assert(!calc({}, c).ok);
});
check("overlap unresolved", () => {
  const c = clone(seed);
  c.rates.push({ ...c.rates[0], id: "other" });
  assert(!calc({}, c).ok);
  assert(H.overlaps(c.rates[0], c));
});
check("staged not active", () => {
  const c = clone(seed);
  c.rates[1].status = "staged";
  assert(!calc({}, c).ok);
});
check("archived rate unavailable", () => {
  const c = clone(seed);
  c.rates[0].status = "archived";
  assert(!calc({}, c).ok);
});
check("expired rate unavailable for new estimate", () =>
  assert(!calc({}, seed, "2027-02-01").ok),
);
check("meal mismatch", () => assert(!calc({ meal: "MAP" }).ok));
check("occupancy mismatch", () => assert(!calc({ occupancy: "1" }).ok));
check("capacity overflow", () => assert(!calc({ extraAdults: "3" }).ok));
check("missing guest price", () => {
  const c = clone(seed);
  c.rates[0].adultPaise = null;
  assert(!calc({ extraAdults: "1" }, c).ok);
});
check("tax unknown", () => {
  const c = clone(seed);
  c.rates[0].tax = "unknown";
  assert(!calc({}, c).ok);
});
check("tax exclusive not calculated", () => {
  const c = clone(seed);
  c.rates[0].tax = "excluded";
  assert(!calc({}, c).ok);
});
check("archived property", () => {
  const c = clone(seed);
  c.hotels[0].active = false;
  assert(!calc({}, c).ok);
});
check("archived room", () => {
  const c = clone(seed);
  c.rooms[0].active = false;
  assert(!calc({}, c).ok);
});
check("wrong hotel room association", () =>
  assert(!calc({ roomId: "demo-room-2" }).ok),
);
check("noninteger counts rejected", () => assert(!calc({ rooms: "1.5" }).ok));
check("negative extras rejected", () =>
  assert(!calc({ extraAdults: "-1" }).ok),
);
check("invalid rate dates rejected", () =>
  assert(H.validateRate({ ...seed.rates[0], from: "2026-09-31" }, seed).length),
);
check("invalid supplement interval rejected", () =>
  assert(
    H.validateRate({ ...seed.rates[1], supplementTo: "2027-02-01" }, seed)
      .length,
  ),
);
check("exact decimal parsing", () => {
  assert.equal(H.moneyValue("123.45"), 12345);
  assert.equal(H.moneyValue("0.01"), 1);
  assert.equal(H.moneyValue("1.001"), null);
  assert.equal(H.moneyValue("1e2"), null);
});
check("historical snapshot independent of catalogue", () => {
  const c = clone(seed),
    v = calc({}, c);
  c.rates[0].basePaise = 99999;
  assert.equal(v.nights[0].rateVersion.basePaise, 217300);
  assert.equal(v.totalPaise, 1090400);
});
check("snapshot stale detection", () => {
  const row = {
    property: "Demo",
    checkin: q.checkin,
    checkout: q.checkout,
    rooms: "1",
    supplierCost: "10904.00",
  };
  row.hotelRateSnapshot = {
    projection: H.projection(row),
    effectivePaise: 1090400,
  };
  assert.equal(H.snapshotState(row), "current");
  row.rooms = "2";
  assert.equal(H.snapshotState(row), "changed");
  row.rooms = "1";
  row.supplierCost = "0";
  assert.equal(H.snapshotState(row), "changed");
});
check("manual legacy remains manual", () =>
  assert.equal(H.snapshotState({ supplierCost: "100.50" }), "manual"),
);
console.log(`${n} logic scenarios passed`);

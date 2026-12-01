const assert = require("node:assert/strict");
const T = require("../prototype/assets/transport-catalog.js");
const db = T.fixture();
let n = 0;
const check = (name, fn) => {
  fn();
  n++;
  console.log("PASS", name);
};
const leg = (extra = {}) => ({
  id: "l1",
  fleet: "Trial Sedan",
  driverChoice: "Demo Driver A",
  category: "Sedan",
  start: "2026-12-10T10:00",
  end: "2026-12-10T12:00",
  ...extra,
});
const other = (r) => [{ row: r, ref: "DEMO-001" }];
check("legacy identity", () =>
  assert.equal(T.identity(leg(), "vehicles"), "demo-vehicle-1"),
);
check("stable identity", () =>
  assert.equal(T.identity(leg({ vehicleId: "v99" }), "vehicles"), "v99"),
);
check("driver identity", () =>
  assert.equal(T.identity(leg(), "drivers"), "demo-driver-1"),
);
check("exact money", () => assert.equal(T.cents("15000.01"), 1500001));
check("zero money", () => assert.equal(T.cents("0"), 0));
check("reject negative and fractional paise", () => {
  assert.equal(T.cents("-1"), null);
  assert.equal(T.cents("1.001"), null);
});
check("overlap", () =>
  assert(
    T.overlaps(
      leg(),
      leg({ start: "2026-12-10T11:00", end: "2026-12-10T13:00" }),
    ),
  ),
);
check("adjacent", () =>
  assert(
    !T.overlaps(
      leg(),
      leg({ start: "2026-12-10T12:00", end: "2026-12-10T13:00" }),
    ),
  ),
);
check("nested overlap", () =>
  assert(
    T.overlaps(
      leg(),
      leg({ start: "2026-12-10T10:30", end: "2026-12-10T11:00" }),
    ),
  ),
);
check("invalid day", () =>
  assert.equal(T.windowOf(leg({ start: "2026-02-30T10:00" })), null),
);
check("equal times unknown", () =>
  assert.equal(T.windowOf(leg({ end: "2026-12-10T10:00" })), null),
);
check("reversed", () =>
  assert.equal(T.windowOf(leg({ end: "2026-12-10T09:00" })), null),
);
check("self excluded", () => {
  const r = leg();
  assert.deepEqual(T.issues(r, db, other(r)), []);
});
check("vehicle and driver conflict", () =>
  assert.match(
    T.issues(leg(), db, other(leg()))[0],
    /Vehicle and Driver conflict/,
  ),
);
check("vehicle-only conflict", () =>
  assert.match(
    T.issues(leg(), db, other(leg({ driverChoice: "Demo Driver B" })))[0],
    /^Vehicle conflict/,
  ),
);
check("driver-only conflict", () =>
  assert.match(
    T.issues(leg(), db, other(leg({ fleet: "Trial Innova" })))[0],
    /^Driver conflict/,
  ),
);
check("cancelled other ignored", () =>
  assert.deepEqual(
    T.issues(leg(), db, other(leg({ status: "cancelled" }))),
    [],
  ),
);
check("cancelled current ignored", () =>
  assert.deepEqual(
    T.issues(leg({ status: "cancelled" }), db, other(leg())),
    [],
  ),
);
check("capacity", () =>
  assert.match(T.issues(leg({ passengerCount: "5" }), db, [])[0], /capacity/),
);
check("maintenance", () => {
  const d = T.fixture();
  d.vehicles[0].status = "maintenance";
  assert.match(T.issues(leg(), d, [])[0], /not active/);
});
check("archived driver", () => {
  const d = T.fixture();
  d.drivers[0].status = "archived";
  assert.match(T.issues(leg(), d, [])[0], /not active/);
});
check("unchecked other window", () =>
  assert.match(T.issues(leg(), db, other(leg({ end: "" })))[0], /Incomplete assignment window/),
);
check("current booking rows", () =>
  assert.equal(T.candidates([], undefined, [leg(), leg()]).length, 2),
);
check("exclude own saved and cancelled/draft/hidden services", () => {
  const b = {
    id: "b",
    status: "Confirmed",
    type: "Cab Only",
    advanced: { cab: [leg()] },
  };
  assert.equal(
    T.candidates(
      [
        b,
        { ...b, id: "c", status: "Cancelled" },
        { ...b, id: "d", status: "Draft" },
        { ...b, id: "e", services: [] },
      ],
      "b",
      [],
    ).length,
    0,
  );
});
check("duplicate registration including archived", () =>
  assert.match(
    T.validateMaster(
      "vehicles",
      { ...db.vehicles[0], id: "new", registration: "demo veh 01" },
      db,
    ),
    /already exists/,
  ),
);
check("bad capacity", () =>
  assert.match(
    T.validateMaster("vehicles", { ...db.vehicles[0], capacity: "0" }, db),
    /whole number/,
  ),
);
check("valid master", () =>
  assert.equal(T.validateMaster("vehicles", db.vehicles[0], db), ""),
);
check("private cost decision requires reason", () =>
  assert(!T.recordCost(leg({ transportCost: "500" }))),
);
check("record zero estimate", () => {
  const r = leg({ transportCost: "0", transportCostReason: "demo" });
  assert(T.recordCost(r));
  assert.equal(T.costState(r), "saved");
});
check("cost changes stale and history retained", () => {
  const r = leg({ transportCost: "123.45", transportCostReason: "demo" });
  T.recordCost(r);
  r.end = "2026-12-10T13:00";
  assert.equal(T.costState(r), "changed");
  r.transportCost = "250";
  T.recordCost(r);
  assert.equal(r.transportCostHistory[0].paise, 12345);
  assert.equal(r.transportCostDecision.paise, 25000);
});
check("cost decision no customer changes", () => {
  const r = leg({
    transportCost: "123.45",
    transportCostReason: "demo",
    total: 500,
    paid: 100,
  });
  T.recordCost(r);
  assert.equal(r.total, 500);
  assert.equal(r.paid, 100);
});
check("conflict acceptance bound to warning and inputs", () => {
  const r = leg({ conflictReason: "demo only" });
  const w = ["Conflict"];
  assert(T.recordWarning(r, w));
  assert(T.warningAccepted(r, w));
  assert(!T.warningAccepted(r, ["different"]));
  r.end = "2026-12-10T13:00";
  assert(!T.warningAccepted(r, w));
});
console.log(`${n}/${n} transport logic scenarios passed`);

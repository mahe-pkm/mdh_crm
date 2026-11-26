const assert = require("node:assert/strict");
const O = require("../prototype/assets/operations-calendar.js");
const T = require("../prototype/assets/transport-catalog.js");
let n = 0;
const test = (label, fn) => {
  fn();
  console.log("PASS", label);
  n++;
};
const now = { date: "2026-12-03", time: "10:00" };
const r = {
  id: "B1",
  reference: "DEMO-001",
  name: "Demo",
  type: "Tour Package",
  status: "Confirmed",
  total: 15000.01,
  paid: 1000.02,
  consultant: "Demo consultant",
  start: "2026-12-01",
  end: "2026-12-04",
  pickup: "Airport",
  drop: "Station",
  follow: "2026-12-02",
  reminder: "2026-12-03",
  paymentDue: "2026-12-05",
  advanced: {
    version: 2,
    scalars: {
      pickupTime: "08:00",
      followStaff: "Staff A",
      reminderTime: "09:00",
      followNote: "PRIVATE",
      reminderStaff: "Staff B",
    },
    hotel: [
      {
        id: "h1",
        property: "Demo lodge",
        checkin: "2026-12-01",
        checkout: "2026-12-03",
        status: "confirmed",
        supplierCost: "PRIVATE COST",
      },
      {
        id: "h2",
        property: "Cancelled",
        status: "cancelled",
        checkin: "2026-12-01",
        checkout: "2026-12-03",
      },
    ],
    cab: [
      {
        id: "c1",
        vehicle: "Demo car",
        driver: "Demo driver",
        driverMobile: "PRIVATE PHONE",
        start: "2026-12-01T21:00",
        end: "2026-12-02T00:00",
        status: "confirmed",
        transportCost: "PRIVATE TRANSPORT",
      },
    ],
    activity: [
      {
        id: "a1",
        name: "Demo walk",
        date: "2026-12-02T10:30",
        notes: "PRIVATE NOTE",
      },
    ],
    itinerary: [
      {
        id: "d1",
        date: "2026-12-02",
        title: "Demo day",
        internal: "PRIVATE INTERNAL",
        stops: [{ id: "s1", name: "Demo place", time: "11:00" }],
      },
    ],
  },
};
const project = (patch = {}) => O.project([{ ...r, ...patch }], now),
  k = (list, kind) => list.filter((e) => e.kind === kind),
  active = (list) => O.filterEvents(list),
  copy = () => structuredClone(r);
test("leap date validation", () => {
  assert.equal(O.date("2028-02-29"), "2028-02-29");
  assert.equal(O.date("2026-02-29"), "");
});
test("invalid timestamp not coerced", () =>
  assert.equal(O.local("2026-12-01T24:00").date, ""));
test("IST midnight", () =>
  assert.deepEqual(O.clock(new Date("2026-12-02T18:30:00Z")), {
    date: "2026-12-03",
    time: "00:00",
  }));
test("IST before midnight", () =>
  assert.deepEqual(O.clock(new Date("2026-12-02T18:29:00Z")), {
    date: "2026-12-02",
    time: "23:59",
  }));
test("week Monday crossing month", () =>
  assert.deepEqual(O.range("2026-12-01", "Week"), {
    from: "2026-11-30",
    to: "2026-12-06",
  }));
test("February month", () =>
  assert.deepEqual(O.range("2028-02-29", "Month"), {
    from: "2028-02-01",
    to: "2028-02-29",
  }));
test("agenda month range", () =>
  assert.deepEqual(O.range("2026-12-31", "Agenda"), {
    from: "2026-12-01",
    to: "2026-12-31",
  }));
test("day range", () =>
  assert.deepEqual(O.range("2026-12-03", "Day"), {
    from: "2026-12-03",
    to: "2026-12-03",
  }));
test("travel period and pickup/drop distinct", () => {
  const e = project();
  assert.equal(k(e, "trip").length, 1);
  assert.equal(k(e, "pickup")[0].startTime, "08:00");
  assert.equal(k(e, "drop")[0].startTime, "");
});
test("hotel in/out and cancellation", () => {
  const e = active(project());
  assert.equal(k(e, "hotel-in").length, 1);
  assert.equal(k(e, "hotel-out")[0].start, "2026-12-03");
});
test("cancelled hotel history retained", () =>
  assert.equal(
    k(project(), "hotel-in").find((e) => e.allocationId === "h2").history,
    true,
  ));
test("stable ids on date edit", () =>
  assert.equal(
    k(project(), "trip")[0].id,
    k(project({ start: "2026-12-02" }), "trip")[0].id,
  ));
test("no source mutation", () => {
  const x = copy(),
    before = JSON.stringify(x);
  O.project([x], now);
  assert.equal(JSON.stringify(x), before);
});
test("overnight midnight end exclusive", () => {
  const e = k(project(), "transport")[0];
  assert(O.overlapsDay(e, "2026-12-01", "2026-12-01"));
  assert(!O.overlapsDay(e, "2026-12-02", "2026-12-02"));
});
test("cross-day duration retained", () => {
  const x = copy();
  x.advanced.cab[0].end = "2026-12-02T02:30";
  assert(
    O.overlapsDay(
      k(O.project([x], now), "transport")[0],
      "2026-12-02",
      "2026-12-02",
    ),
  );
});
test("incomplete transport dates flagged", () => {
  const x = copy();
  x.advanced.cab[0].end = "";
  assert(k(O.project([x], now), "transport")[0].partial);
});
test("reversed range does not expand", () => {
  const e = k(project({ end: "2026-11-30" }), "trip")[0];
  assert(e.partial);
  assert.equal(e.start, e.end);
});
test("missing start not invented", () => {
  const e = k(project({ start: "" }), "trip")[0];
  assert(e.partial);
  assert.equal(e.start, "2026-12-04");
});
test("activity date and time preserved", () =>
  assert.equal(k(project(), "activity")[0].startTime, "10:30"));
test("planned itinerary separate from activity", () => {
  assert.equal(k(project(), "itinerary")[0].state, "Planned only");
  assert.equal(k(project(), "stop")[0].state, "Planned only");
});
test("hidden service excluded", () =>
  assert.equal(k(project({ services: ["travel"] }), "hotel-in").length, 0));
test("hotel-only legacy no travel projection", () => {
  const e = project({
    type: "Hotel Only",
    advanced: undefined,
    hotel: "Legacy",
    checkin: "2026-12-01",
    checkout: "2026-12-02",
  });
  assert.equal(k(e, "trip").length, 0);
  assert.equal(k(e, "hotel-in").length, 1);
});
test("cab-only no hotel", () =>
  assert.equal(k(project({ type: "Cab Only" }), "hotel-in").length, 0));
test("activity-only no transport", () =>
  assert.equal(
    k(project({ type: "Activity / Experience" }), "transport").length,
    0,
  ));
test("full Kerala defaults", () =>
  assert.equal(
    k(project({ type: "Full Kerala Package" }), "activity").length,
    1,
  ));
test("custom explicit services", () =>
  assert.equal(
    k(project({ type: "Custom Package", services: ["hotel"] }), "hotel-in")
      .length,
    2,
  ));
test("no duplicate legacy primary in version 2", () =>
  assert.equal(
    k(project({ hotel: "Legacy duplicate", checkin: "2026-12-01" }), "hotel-in")
      .length,
    2,
  ));
test("draft and lost hidden by default", () => {
  assert.equal(active(project({ status: "Draft" })).length, 0);
  assert.equal(active(project({ status: "Lost" })).length, 0);
});
test("provisional labels", () =>
  assert.equal(
    k(project({ status: "Inquiry" }), "trip")[0].state,
    "Provisional",
  ));
test("follow-up overdue with staff", () => {
  const e = k(project(), "follow")[0];
  assert(e.overdue);
  assert.equal(e.staff, "Staff A");
});
test("same-day explicit time overdue", () =>
  assert(k(project(), "reminder")[0].overdue));
test("date-only current day not overdue", () =>
  assert(!k(project({ follow: "2026-12-03" }), "follow")[0].overdue));
test("completed and cancelled tasks history", () => {
  assert.equal(
    k(active(project({ followState: "Completed" })), "follow").length,
    0,
  );
  assert.equal(
    k(active(project({ followState: "Cancelled" })), "follow").length,
    0,
  );
});
test("snooze explicit date", () => {
  const e = k(
    project({ followState: "Snoozed", followSnooze: "2026-12-06" }),
    "follow",
  )[0];
  assert.equal(e.start, "2026-12-06");
  assert(!e.overdue);
});
test("missing snooze date not inferred", () =>
  assert.equal(k(project({ followState: "Snoozed" }), "follow")[0].start, ""));
test("payment exact integer paise", () =>
  assert.equal(k(project(), "payment")[0].amount, 1399999));
test("no inferred due date", () => {
  const e = k(project({ paymentDue: "" }), "payment")[0];
  assert.equal(e.start, "");
  assert(!e.overdue);
});
test("settled date remains in history", () =>
  assert.equal(k(project({ paid: 15000.01 }), "payment")[0].history, true));
test("credit never active payment reminder", () =>
  assert.equal(k(active(project({ paid: 16000 })), "payment").length, 0));
test("no phantom default pending follow-up", () => {
  const x = copy();
  x.follow = "";
  x.followState = "Pending";
  x.advanced.scalars = {};
  assert.equal(k(O.project([x], now), "follow").length, 0);
});
test("combined filters", () =>
  assert.equal(
    O.filterEvents(project(), {
      kind: "follow",
      staff: "Staff A",
      type: "Tour Package",
      status: "Confirmed",
      query: "Demo",
    }).length,
    1,
  ));
test("no private data in projection", () =>
  assert(!JSON.stringify(project()).includes("PRIVATE")));
test("cross-booking resource conflicts", () => {
  const a = copy(),
    b = copy();
  a.advanced.cab[0].vehicleId = "demo-v-1";
  b.id = "B2";
  b.advanced.cab[0].vehicleId = "demo-v-1";
  const all = [a, b];
  const es = O.annotateConflicts(O.project(all, now), all, T, T.fixture());
  assert(k(es, "transport").every((e) => e.conflict));
});
test("seconds after midnight appear on the next date", () => {
  const record = copy();
  record.advanced.cab[0].end = "2026-12-02T00:00:30";
  const [event] = k(O.project([record], now), "transport");
  assert.equal(event.endTime, "00:00:30");
  assert(O.overlapsDay(event, "2026-12-02", "2026-12-02"));
});
test("legacy duplicate allocation IDs resolve without losing either record", () => {
  const record = copy();
  record.advanced.hotel[1].id = record.advanced.hotel[0].id;
  const events = k(O.project([record], now), "hotel-in");
  assert.equal(events.length, 2);
  assert.equal(new Set(events.map((event) => event.id)).size, 2);
});
console.log(`${n}/${n} operations logic checks passed`);

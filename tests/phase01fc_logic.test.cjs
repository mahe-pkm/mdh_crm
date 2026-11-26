const assert = require("node:assert/strict");
const F = require("../prototype/assets/finance.js");
let n = 0;
const t = (label, fn) => {
  fn();
  console.log("PASS", label);
  n++;
};
const r = {
  id: "b",
  reference: "DEMO-001",
  total: 15000.01,
  paid: 1000.02,
  bookingDate: "2026-11-01",
  paymentDue: "2026-11-20",
  consultant: "A",
  status: "Confirmed",
  type: "Tour Package",
  services: ["hotel", "cab"],
  advanced: {
    hotel: [
      { id: "h", supplierCost: "4500.01" },
      { id: "h2", status: "cancelled", supplierCost: "99999" },
    ],
    cab: [
      {
        id: "c",
        transportCost: "1234.56",
        transportCostHistory: [{ paise: 500000 }],
      },
    ],
  },
};
const receipt = {
  amount: "500.03",
  date: "2026-11-25",
  method: "UPI",
  reference: "R1",
  notes: "PRIVATE",
};
const expense = {
  amount: "2000.04",
  date: "2026-11-25",
  category: "Hotel",
  supplier: "Demo",
  payable: true,
  estimateKey: "hotel:h",
  reference: "E1",
};
const settlement = {
  amount: "1000.02",
  date: "2026-11-26",
  method: "Cash",
  expenseId: "e1",
  reference: "S1",
};
const add = (r, k, x, id) => F.append(r, k, x, id, "2026-11-26T00:00:00Z");
const a = add(r, "receipt", receipt, "p1"),
  b = add(a, "expense", expense, "e1"),
  c = add(b, "settlement", settlement, "s1");
t("exact paise", () => assert.equal(F.amount("1234.56"), 123456));
t("zero allowed only explicitly", () => {
  assert.equal(F.amount("0", true), 0);
  assert.throws(() => F.amount("0"));
});
t("reject overprecision", () => assert.throws(() => F.amount("1.001")));
t("reject exponent", () => assert.throws(() => F.amount("1e2")));
t("reject negative", () => assert.throws(() => F.amount("-1")));
t("reject above supported", () => assert.throws(() => F.amount("10000000000")));
t("valid leap date", () => assert(F.date("2028-02-29")));
t("invalid date", () => assert(!F.date("2026-02-29")));
t("legacy opening preserved", () =>
  assert.equal(F.ledger(a).openingPaise, 100002),
);
t("legacy record unmodified", () => assert.equal(r.paid, 1000.02));
t("receipt paid projection", () => assert.equal(a.paid, 1500.05));
t("read normalizes stale paid scalar", () =>
  assert.equal(F.normalize({ ...a, paid: 0 }).paid, 1500.05),
);
t("receipt idempotency", () =>
  assert.equal(add(a, "receipt", receipt, "p1"), a),
);
t("same token different amount blocked", () =>
  assert.throws(() => add(a, "receipt", { ...receipt, amount: "1" }, "p1")),
);
t("same reference blocked", () =>
  assert.throws(() => add(a, "receipt", receipt, "p2")),
);
t("partial receipt", () =>
  assert.equal(
    add(a, "receipt", { ...receipt, reference: "R2" }, "p2").paid,
    2000.08,
  ),
);
t("invalid method", () =>
  assert.throws(() => add(r, "receipt", { ...receipt, method: "?" }, "p")),
);
t("refund not enabled", () =>
  assert.throws(() => add(a, "refund", receipt, "p2")),
);
t("expense does not alter paid", () => assert.equal(b.paid, a.paid));
t("expense does not alter selling", () => assert.equal(b.total, r.total));
t("supplier obligation recorded", () =>
  assert.equal(F.facts(b, "2026-11-26").payable, 200004),
);
t("settlement reduces payable", () =>
  assert.equal(F.facts(c, "2026-11-26").payable, 100002),
);
t("settlement not duplicate expense", () =>
  assert.equal(F.facts(c, "2026-11-26").expense, 200004),
);
t("settlement idempotency", () =>
  assert.equal(add(c, "settlement", settlement, "s1"), c),
);
t("overpayment supplier blocked", () =>
  assert.throws(() =>
    add(
      c,
      "settlement",
      { ...settlement, amount: "1000.03", reference: "S2" },
      "s2",
    ),
  ),
);
t("unlinked settlement blocked", () =>
  assert.throws(() => add(a, "settlement", settlement, "s1")),
);
t("explicit obligation needs supplier", () =>
  assert.throws(() => add(a, "expense", { ...expense, supplier: "" }, "e")),
);
t("invalid estimate link blocked", () =>
  assert.throws(() =>
    add(a, "expense", { ...expense, estimateKey: "hotel:h2" }, "e"),
  ),
);
t("snapshot value saved", () =>
  assert.equal(b.finance.expenses[0].estimateAtEntryPaise, 450001),
);
t("estimate excludes history and cancellation", () =>
  assert.equal(F.facts(c, "2026-11-26").estimate, 573457),
);
t("hidden estimates excluded", () =>
  assert.equal(F.facts({ ...r, services: [] }, "2026-11-26").estimate, 0),
);
t("unknown estimate not zero observation", () =>
  assert.equal(
    F.estimates({ ...r, advanced: { hotel: [{ id: "h" }] } })[0].paise,
    null,
  ),
);
t("due exact", () => assert.equal(F.facts(c, "2026-11-26").due, 1349996));
t("overdue exact", () =>
  assert.equal(F.facts(c, "2026-11-26").overdue, 1349996),
);
t("undated not overdue", () =>
  assert.equal(F.facts({ ...c, paymentDue: "" }, "2026-11-26").overdue, 0),
);
t("credit isolated", () =>
  assert.equal(F.facts({ ...c, total: 1 }, "2026-11-26").credit, 149905),
);
t("recorded contribution separate", () =>
  assert.equal(F.facts(c, "2026-11-26").recordedContribution, 1299997),
);
t("estimated contribution separate", () =>
  assert.equal(F.facts(c, "2026-11-26").estimatedContribution, 926544),
);
t("transaction date report excludes opening", () =>
  assert.equal(
    F.report(
      [c],
      { basis: "transaction", from: "2026-11-25", to: "2026-11-25" },
      "2026-11-26",
    ).length,
    2,
  ),
);
t("transaction report no private notes", () =>
  assert(
    !JSON.stringify(
      F.report([c], { basis: "transaction" }, "2026-11-26"),
    ).includes("PRIVATE"),
  ),
);
t("booking date filter", () =>
  assert.equal(
    F.report([c], { basis: "booking", from: "2026-11-25" }, "2026-11-26")
      .length,
    0,
  ),
);
t("unknown booking date included unbounded", () =>
  assert.equal(
    F.report([{ ...c, bookingDate: "" }], {}, "2026-11-26").length,
    1,
  ),
);
t("consultant filter", () =>
  assert.equal(F.report([c], { consultant: "B" }, "2026-11-26").length, 0),
);
t("invalid range blocked", () =>
  assert.throws(() =>
    F.report([c], { from: "2026-11-26", to: "2026-11-25" }, "2026-11-26"),
  ),
);
t("formula protection", () =>
  assert(
    F.csv([{ a: "=SUM(1,1)" }], [{ key: "a", label: "A" }]).includes("'=SUM"),
  ),
);
t("signed numeric CSV", () =>
  assert(
    F.csv([{ a: -123 }], [{ key: "a", label: "A", money: 1 }]).includes(
      '"-1.23"',
    ),
  ),
);
t("malformed duplicate IDs rejected", () =>
  assert.throws(() =>
    F.ledger({
      ...a,
      finance: {
        ...a.finance,
        receipts: [a.finance.receipts[0], a.finance.receipts[0]],
      },
    }),
  ),
);
t("settlement link validation on reload", () =>
  assert.throws(() =>
    F.ledger({ ...c, finance: { ...c.finance, expenses: [] } }),
  ),
);
t("cancellation never posts refund", () =>
  assert.equal(F.project({ ...c, status: "Cancelled" }), F.project(c)),
);
t("replay preserves captured estimate after estimate is removed", () => {
  const updated = { ...b, advanced: { version: 2, hotel: [], cab: [] } };
  assert.equal(add(updated, "expense", expense, "e1"), updated);
  assert.equal(updated.finance.expenses[0].estimateAtEntryPaise, 450001);
});
t("replay rejects another estimate key on the same token", () =>
  assert.throws(
    () => add(b, "expense", { ...expense, estimateKey: "" }, "e1"),
    /already used/,
  ),
);
t("legacy estimate uses stable editor allocation ID", () => {
  const legacy = {
    type: "Hotel Only",
    hotel: "Demo lodge",
    advanced: {
      scalars: { supplierCost: "201.34" },
      cab: [{ transportCost: "99.99" }],
    },
  };
  assert.deepEqual(F.estimates(legacy), [
    {
      key: "hotel:legacy-hotel-primary",
      label: "Hotel · Demo lodge",
      paise: 20134,
    },
  ]);
});
t("missing and repeated allocation IDs remain distinct", () => {
  const draft = {
    ...r,
    advanced: {
      version: 2,
      hotel: [
        { id: "h", supplierCost: "1" },
        { id: "h", supplierCost: "2" },
        { supplierCost: "3" },
      ],
    },
  };
  assert.deepEqual(
    F.estimates(draft).map((x) => x.key),
    ["hotel:h", "hotel:h-copy", "hotel:legacy-hotel-2"],
  );
});
t("settlement reference cannot be repeated on another obligation", () => {
  const more = add(c, "expense", { ...expense, reference: "E2" }, "e2");
  assert.throws(
    () => add(more, "settlement", { ...settlement, expenseId: "e2" }, "s2"),
    /reference already recorded/,
  );
});
t("legacy stored arithmetic artifacts preserve existing rounded paise", () => {
  const legacy = { total: 3 * 0.1, paid: 0.1 + 0.2 };
  assert.equal(F.facts(legacy, "2026-11-26").due, 0);
  assert.equal(F.ledger(legacy).openingPaise, 30);
});
t("invalid legacy booking date remains unknown", () =>
  assert.equal(
    F.report([{ ...r, bookingDate: "2026-02-30" }], {}, "2026-11-26")[0]
      .bookingDate,
    "",
  ),
);
console.log(`${n}/${n} finance assertions passed`);

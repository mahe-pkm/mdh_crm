/* Local synthetic finance only. Booking storage is the single atomic write boundary. */
const MDHFinance = (() => {
  const { service: hasService } =
    typeof module !== "undefined" && module.exports
      ? require("./operations-calendar.js")
      : MDHOps;
  const { serviceCollections } =
    typeof module !== "undefined" && module.exports
      ? require("./advanced-editor.js")
      : MDHAdvanced;
  const methods = ["Cash", "UPI", "Bank transfer", "Card", "Other"];
  const categories = [
    "Hotel",
    "Cab / driver",
    "Fuel",
    "Toll",
    "Parking",
    "Activity",
    "Houseboat",
    "Guide",
    "Other",
  ];
  const max = 999999999999;
  const fail = (msg) => {
    throw new Error(msg);
  };
  function amount(v, zero = false) {
    const s = String(v ?? "").trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(s))
      fail("Enter a valid INR amount with up to two decimal places.");
    const [a, b = ""] = s.split("."),
      n = Number(a) * 100 + Number(b.padEnd(2, "0"));
    if (!Number.isSafeInteger(n) || n > max || n < (zero ? 0 : 1))
      fail("Amount is outside the supported range.");
    return n;
  }
  function date(v) {
    return (
      /^\d{4}-\d{2}-\d{2}$/.test(v || "") &&
      Number.isFinite(Date.parse(v + "T00:00:00Z")) &&
      new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v
    );
  }
  const safeSum = (xs) => {
    const n = xs.reduce((a, b) => a + b, 0);
    if (!Number.isSafeInteger(n)) fail("Amount total exceeds safe precision.");
    return n;
  };
  const validPaise = (n, min = 0) =>
    Number.isSafeInteger(n) && n >= min && n <= max;
  function savedAmount(value) {
    const raw = Number(value ?? 0);
    const rounded = Math.round(raw * 100);
    if (raw < 0 || !validPaise(rounded))
      fail("Saved amount is outside the supported range.");
    return rounded;
  }
  function ledger(r) {
    if (r.finance == null)
      return {
        version: 1,
        openingPaise: savedAmount(r.paid),
        receipts: [],
        expenses: [],
        settlements: [],
      };
    const f = r.finance;
    if (
      f.version !== 1 ||
      !validPaise(f.openingPaise) ||
      !["receipts", "expenses", "settlements"].every((k) => Array.isArray(f[k]))
    )
      fail("Invalid finance record; reconciliation required.");
    const all = [...f.receipts, ...f.expenses, ...f.settlements];
    if (
      all.some(
        (x) =>
          !x ||
          typeof x.id !== "string" ||
          !x.id ||
          !validPaise(x.paise, 1) ||
          !date(x.date),
      ) ||
      new Set(all.map((x) => x.id)).size !== all.length
    )
      fail("Invalid or duplicate financial entry.");
    if (
      f.receipts.some(
        (x) => x.kind !== "receipt" || !methods.includes(x.method),
      ) ||
      f.expenses.some(
        (x) =>
          x.kind !== "expense" ||
          !categories.includes(x.category) ||
          typeof x.payable !== "boolean",
      ) ||
      f.settlements.some(
        (x) =>
          x.kind !== "settlement" ||
          !methods.includes(x.method) ||
          !f.expenses.some((e) => e.id === x.expenseId && e.payable),
      )
    )
      fail("Unsupported financial entry.");
    for (const e of f.expenses)
      if (
        safeSum(
          f.settlements.filter((x) => x.expenseId === e.id).map((x) => x.paise),
        ) > e.paise
      )
        fail("Settlement exceeds obligation.");
    if (
      !validPaise(safeSum([f.openingPaise, ...f.receipts.map((x) => x.paise)]))
    )
      fail("The amount paid exceeds the supported range.");
    return f;
  }
  function project(r) {
    const f = ledger(r);
    return safeSum([f.openingPaise, ...f.receipts.map((x) => x.paise)]);
  }
  function normalize(r) {
    return r.finance == null ? r : { ...r, paid: project(r) / 100 };
  }
  function estimates(r) {
    const rows = [];
    const allocations = serviceCollections(r);
    for (const [service, key] of [
      ["hotel", "supplierCost"],
      ["cab", "transportCost"],
    ]) {
      if (!hasService(r, service)) continue;
      for (const a of allocations[service]) {
        if (
          !a ||
          String(a.status || "")
            .trim()
            .toLowerCase() === "cancelled"
        )
          continue;
        let paise = null;
        try {
          if (String(a[key] ?? "").trim() !== "") paise = amount(a[key], true);
        } catch {}
        rows.push({
          key: service + ":" + a.id,
          label:
            service === "hotel"
              ? "Hotel · " + (a.property || "Allocation")
              : "Transport · " + (a.vehicle || a.category || "Allocation"),
          paise,
        });
      }
    }
    return rows;
  }
  function append(r, kind, input, id, stamp) {
    const f = ledger(r),
      all = [...f.receipts, ...f.expenses, ...f.settlements];
    if (!id || typeof id !== "string") fail("Missing entry ID.");
    const p = amount(input.amount);
    if (!date(input.date)) fail("Enter a valid transaction date.");
    const base = {
      id,
      kind,
      paise: p,
      date: input.date,
      reference: String(input.reference || "").trim(),
      notes: String(input.notes || "").trim(),
    };
    let entry, key;
    if (kind === "receipt" || kind === "settlement") {
      if (!methods.includes(input.method)) fail("Choose a payment method.");
      entry = { ...base, method: input.method };
      key = kind === "receipt" ? "receipts" : "settlements";
      if (kind === "settlement")
        entry.expenseId = String(input.expenseId || "");
    } else if (kind === "expense") {
      if (!categories.includes(input.category))
        fail("Choose an expense category.");
      const supplier = String(input.supplier || "").trim(),
        link = String(input.estimateKey || "");
      if (input.payable === true && !supplier)
        fail("Enter the supplier for this amount due.");
      entry = {
        ...base,
        category: input.category,
        supplier,
        payable: input.payable === true,
        estimateKey: link,
      };
      key = "expenses";
    } else fail("Posting this entry type is not enabled.");
    const existing = all.find((x) => x.id === id);
    if (existing) {
      if (
        Object.entries(entry).every(
          ([field, value]) => existing[field] === value,
        )
      )
        return r;
      fail("Entry ID already used with different values.");
    }
    if (kind === "expense") {
      const estimate = entry.estimateKey
        ? estimates(r).find((item) => item.key === entry.estimateKey)
        : null;
      if (entry.estimateKey && !estimate)
        fail("Select an available estimate reference.");
      entry.estimateAtEntryPaise = estimate?.paise ?? null;
    }
    if (
      kind === "receipt" &&
      entry.reference &&
      f.receipts.some(
        (x) => x.method === entry.method && x.reference === entry.reference,
      )
    )
      fail(
        "This payment reference already exists on this booking. Review before recording.",
      );
    if (kind === "settlement") {
      const e = f.expenses.find((x) => x.id === entry.expenseId && x.payable);
      if (!e) fail("Choose an explicit supplier obligation.");
      if (
        p >
        e.paise -
          safeSum(
            f.settlements
              .filter((x) => x.expenseId === e.id)
              .map((x) => x.paise),
          )
      )
        fail("Settlement exceeds remaining payable.");
      if (
        entry.reference &&
        f.settlements.some(
          (x) => x.method === entry.method && x.reference === entry.reference,
        )
      )
        fail("Settlement reference already recorded.");
    }
    return normalize({
      ...r,
      finance: {
        ...f,
        openingBasis: f.openingBasis || "legacy-undated-unreconciled",
        openingRecordedAt: f.openingRecordedAt || stamp,
        [key]: [...f[key], { ...entry, recordedAt: stamp }],
      },
    });
  }
  function facts(r, asOf) {
    const f = ledger(r),
      selling = savedAmount(r.total),
      paid = project(r),
      signed = selling - paid;
    const expense = safeSum(f.expenses.map((x) => x.paise)),
      settled = safeSum(f.settlements.map((x) => x.paise)),
      obligation = safeSum(
        f.expenses.filter((x) => x.payable).map((x) => x.paise),
      );
    const es = estimates(r),
      estimate = safeSum(es.map((x) => x.paise ?? 0));
    return {
      selling,
      paid,
      opening: f.openingPaise,
      receipts: safeSum(f.receipts.map((x) => x.paise)),
      due: Math.max(0, signed),
      credit: Math.max(0, -signed),
      overdue:
        date(r.paymentDue) && r.paymentDue < asOf ? Math.max(0, signed) : 0,
      expense,
      settled,
      obligation,
      payable: obligation - settled,
      estimate,
      estimatedContribution: selling - estimate,
      recordedContribution: selling - expense,
      missing: es.filter((x) => x.paise === null).length,
    };
  }
  const within = (d, a, b) => date(d) && (!a || d >= a) && (!b || d <= b);
  function report(rows, filters, asOf) {
    const {
      consultant = "",
      status = "",
      type = "",
      from = "",
      to = "",
      basis = "booking",
    } = filters;
    if ((from && !date(from)) || (to && !date(to)) || (from && to && from > to))
      fail("Enter a valid chronological date range.");
    const selected = rows.filter(
      (r) =>
        (!consultant || (r.consultant || "") === consultant) &&
        (!status || r.status === status) &&
        (!type || r.type === type),
    );
    if (basis === "booking")
      return selected
        .filter((r) => (!from && !to) || within(r.bookingDate, from, to))
        .map((r) => ({
          reference: r.reference || r.id,
          bookingDate: date(r.bookingDate) ? r.bookingDate : "",
          consultant: r.consultant || "",
          status: r.status,
          type: r.type,
          ...facts(r, asOf),
        }));
    if (basis !== "transaction") fail("Unsupported report basis.");
    return selected.flatMap((r) => {
      const f = ledger(r);
      return [...f.receipts, ...f.expenses, ...f.settlements]
        .filter((x) => within(x.date, from, to))
        .map((x) => ({
          reference: r.reference || r.id,
          entryId: x.id,
          date: x.date,
          kind: x.kind,
          consultant: r.consultant || "",
          paise: x.paise,
        }));
    });
  }
  const csvCell = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^(?:[\t\r\n]|\s*[=+@-])/, "'$&")
      .replace(/"/g, '""') +
    '"';
  const decimal = (n) => (n / 100).toFixed(2);
  function csv(rows, cols) {
    return [
      cols.map((c) => csvCell(c.label)).join(","),
      ...rows.map((r) =>
        cols
          .map((c) =>
            c.money ? '"' + decimal(r[c.key]) + '"' : csvCell(r[c.key]),
          )
          .join(","),
      ),
    ].join("\r\n");
  }
  // UI uses shared booking persistence; all edits stay within this synthetic workspace.
  let selected = "",
    kind = "receipt",
    token = "",
    snapshot = null,
    busy = false,
    reportFilters = {
      basis: "booking",
      from: "",
      to: "",
      consultant: "",
      status: "",
      type: "",
    };
  const h = (v) => esc(v),
    m = (v) => money(v),
    opt = (v, label, s) =>
      `<option value="${h(v)}" ${v === s ? "selected" : ""}>${h(label)}</option>`;
  const selectField = (name, label, opts, value = "") =>
    `<label><span id="fin-label-${name}">${h(label)}</span><span class="select-control"><select name="${name}" aria-labelledby="fin-label-${name}">${opts.map((x) => opt(x[0], x[1], value)).join("")}</select></span></label>`;
  const input = (name, label, type = "text", value = "", extra = "") =>
    `<label>${h(label)}<input name="${name}" type="${type}" value="${h(value)}" ${extra}></label>`;
  const grid = (items) =>
    `<dl class="fin-kpis">${items.map(([label, value]) => `<div><dt>${h(label)}</dt><dd>${m(value)}</dd></div>`).join("")}</dl>`;
  function account(rows) {
    const r = rows.find((x) => x.id === selected);
    return `<section class="panel fin" id="fin-account"><h2>Booking finance workspace</h2><p class="muted">Synthetic entries only. Undated legacy paid amounts are not period receipts. Refunds, reversals and approvals are not enabled.</p>${selectField("fin-booking", "Select booking", [["", "Choose a booking"], ...rows.map((x) => [x.id, `${x.reference} · ${x.name}`])], selected)}<div id="fin-workspace">${r ? workspace(r) : "<p>Choose a booking, including settled bookings, to view or record entries.</p>"}</div></section>`;
  }
  function workspace(r) {
    const f = ledger(r),
      a = facts(r, today()),
      es = estimates(r);
    return `${grid([
      ["Booking value", a.selling],
      [
        r.finance
          ? "Undated opening (unreconciled)"
          : "Legacy recorded paid (undated)",
        a.opening,
      ],
      ["New recorded receipts", a.receipts],
      ["Net recorded paid", a.paid],
      ["Outstanding", a.due],
      ["Overdue", a.overdue],
      ["Credit", a.credit],
      ["Known supplier estimates", a.estimate],
      ["Recorded expenses", a.expense],
      ["Explicit obligations", a.obligation],
      ["Supplier settlements", a.settled],
      ["Remaining payable", a.payable],
    ])}<p class="muted">Estimates and expenses are separate, not additive. Known estimate coverage only; missing hotel/transport estimates: ${a.missing}. Activity and other costs may be unrecorded. No recognised profit is calculated.</p>${es.length ? `<h3 id="fin-estimate-title">Estimate reconciliation references</h3><div class="fin-scroll" role="region" tabindex="0" aria-labelledby="fin-estimate-title"><table class="fin-table"><thead><tr><th>Allocation</th><th>Current estimate</th><th>Linked recorded expenses</th></tr></thead><tbody>${es.map((x) => `<tr><td>${h(x.label)}</td><td>${x.paise === null ? "Not recorded" : m(x.paise)}</td><td>${m(safeSum(f.expenses.filter((e) => e.estimateKey === x.key).map((e) => e.paise)))}</td></tr>`).join("")}</tbody></table></div><p class="muted">Linked amounts show evidence for reconciliation, not automatic replacement or approval of an estimate.</p>` : ""}<div class="toolbar">${[
      ["receipt", "Record receipt"],
      ["expense", "Record expense"],
      ["settlement", "Record supplier settlement"],
    ]
      .map(
        ([v, l]) =>
          `<button type="button" class="btnx secondary" data-fin-kind="${v}" aria-pressed="${kind === v}">${l}</button>`,
      )
      .join(
        "",
      )}</div><form id="fin-form" class="fin-form"><p class="muted">${kind === "receipt" ? "Record a new receipt not already included in the opening balance." : kind === "expense" ? "Record an internal cost. Select the supplier amount due only if you are recording an amount owed." : "Record a payment against an existing supplier amount due."}</p>${!r.finance ? '<p class="muted">The first saved entry preserves the existing paid figure as an undated, unreconciled opening amount and locks manual editing of that figure in the booking editor.</p>' : ""}<div class="fields">${input("amount", "Amount (₹)", "number", "", 'min="0.01" max="9999999999.99" step="0.01" required')}${input("date", "Transaction date", "date", "", "required")}${
      kind === "expense"
        ? selectField(
            "category",
            "Expense category",
            categories.map((x) => [x, x]),
          ) +
          input("supplier", "Supplier reference") +
          selectField("estimateKey", "Related estimate (optional)", [
            ["", "Unlinked"],
            ...es.map((x) => [x.key, x.label]),
          ]) +
          `<label class="check-option"><input name="payable" type="checkbox"> Record explicit supplier obligation</label>`
        : selectField(
            "method",
            "Method",
            methods.map((x) => [x, x]),
          ) +
          (kind === "settlement"
            ? selectField("expenseId", "Obligation", [
                ["", "Choose obligation"],
                ...f.expenses
                  .filter(
                    (x) =>
                      x.payable &&
                      x.paise >
                        f.settlements
                          .filter((s) => s.expenseId === x.id)
                          .reduce((n, s) => n + s.paise, 0),
                  )
                  .map((x) => [
                    x.id,
                    `${x.supplier} · ${x.category} · ${m(x.paise - f.settlements.filter((s) => s.expenseId === x.id).reduce((n, s) => n + s.paise, 0))} due`,
                  ]),
              ])
            : "")
    }${input("reference", "Reference")}${input("notes", "Private notes")}</div>${kind === "receipt" ? '<label class="check-option"><input name="confirmed" type="checkbox" required> This is a new synthetic receipt, not included in legacy paid.</label>' : ""}${!r.finance ? '<label class="check-option"><input name="openingAck" type="checkbox" required> Preserve the legacy paid figure as an undated opening amount for this demo.</label>' : ""}<p role="alert" id="fin-error" tabindex="-1" hidden></p><button class="btnx" type="submit">Save entry</button> <button class="btnx secondary" type="button" data-fin-cancel>Clear entry</button></form><h3 id="fin-history-title">Recorded entry history</h3><div class="fin-scroll" role="region" tabindex="0" aria-labelledby="fin-history-title"><table class="fin-table"><thead><tr><th>Date</th><th>Kind</th><th>Amount</th><th>Method</th><th>Reference / supplier</th><th>Private notes</th></tr></thead><tbody>${[...f.receipts, ...f.expenses, ...f.settlements].map((x) => `<tr><td>${h(x.date)}</td><td>${h(MDHPresentation.label(x.kind))}${x.category ? " · " + h(x.category) : ""}${x.payable ? " · obligation" : ""}${x.expenseId ? " · " + h(x.expenseId) : ""}</td><td class="fin-money">${m(x.paise)}</td><td>${h(x.method || "—")}</td><td>${h(x.reference)} ${h(x.supplier || "")}${x.estimateKey ? `<br>Estimate: ${h(x.estimateKey)} · ${x.estimateAtEntryPaise === null ? "unknown" : m(x.estimateAtEntryPaise)}` : ""}</td><td>${h(x.notes)}</td></tr>`).join("") || '<tr><td colspan="6">No dated entries.</td></tr>'}</tbody></table></div>`;
  }
  const bookingCols = [
    ["reference", "Booking"],
    ["bookingDate", "Booking date"],
    ["consultant", "Consultant"],
    ["status", "Status"],
    ["type", "Type"],
    ["selling", "Booking value", 1],
    ["opening", "Undated opening", 1],
    ["receipts", "New receipts (all dates)", 1],
    ["paid", "Net paid", 1],
    ["due", "Due", 1],
    ["overdue", "Overdue", 1],
    ["credit", "Credit", 1],
    ["estimate", "Known estimates", 1],
    ["expense", "Recorded expenses", 1],
    ["settled", "Settlements", 1],
    ["payable", "Payable", 1],
    ["estimatedContribution", "Value less known estimates", 1],
    ["recordedContribution", "Value less recorded expenses", 1],
    ["missing", "Missing hotel/cab estimates"],
  ].map(([key, label, money]) => ({ key, label, money }));
  const txnCols = [
    ["reference", "Booking"],
    ["entryId", "Entry ID"],
    ["date", "Transaction date"],
    ["kind", "Kind"],
    ["consultant", "Consultant"],
    ["paise", "Amount", 1],
  ].map(([key, label, money]) => ({ key, label, money }));
  function reportPanel(rows) {
    const f = reportFilters;
    return `<section class="panel fin" id="fin-report"><h2>Finance reports — internal demo</h2><form id="fin-filters" class="fields">${selectField(
      "basis",
      "Date basis",
      [
        ["booking", "Booking date"],
        ["transaction", "Transaction date"],
      ],
      f.basis,
    )}${input("from", "From", "date", f.from)}${input("to", "To", "date", f.to)}${selectField("consultant", "Consultant", [["", "All"], ...[...new Set(rows.map((r) => r.consultant).filter(Boolean))].sort().map((x) => [x, x])], f.consultant)}${selectField("status", "Booking status", [["", "All"], ...[...new Set(rows.map((r) => r.status).filter(Boolean))].map((x) => [x, x])], f.status)}${selectField("type", "Booking type", [["", "All"], ...types.map((x) => [x, x])], f.type)}<button class="btnx" type="submit">Apply report filters</button></form><div id="fin-report-results">${reportResults(rows)}</div></section>`;
  }
  function reportResults(rows) {
    try {
      const f = reportFilters,
        rr = report(rows, f, today()),
        txn = f.basis === "transaction",
        cols = txn ? txnCols : bookingCols;
      const sum = (k) => safeSum(rr.map((r) => r[k] || 0)),
        by = (k) => safeSum(rr.filter((r) => r.kind === k).map((r) => r.paise));
      return `<p class="muted">${txn ? "Transaction date filter. Undated opening balances excluded. Expenses are not cash movements." : "Booking date filter; current balances across all dates, not an as-of ledger. Unknown booking dates excluded only when date bounds are entered."} All statuses included unless filtered. Cost coverage incomplete; not accounting profit.</p>${
        txn
          ? grid([
              ["Recorded receipts", by("receipt")],
              ["Recorded expenses", by("expense")],
              ["Supplier settlements", by("settlement")],
              [
                "Receipts less settlements (partial cash movement)",
                by("receipt") - by("settlement"),
              ],
            ])
          : grid([
              ["Booking value", sum("selling")],
              ["Undated opening", sum("opening")],
              ["Net recorded paid", sum("paid")],
              ["Outstanding", sum("due")],
              ["Overdue", sum("overdue")],
              ["Credit", sum("credit")],
              ["Known estimates", sum("estimate")],
              ["Recorded expenses", sum("expense")],
              ["Payable", sum("payable")],
            ])
      }<div class="toolbar"><strong role="status">${MDHPresentation.count(rr.length, "matching record")}</strong><button type="button" class="btnx secondary" data-fin-export>Export filtered finance CSV</button></div><div class="fin-scroll" role="region" tabindex="0" aria-label="Filtered finance results"><table class="fin-table"><thead><tr>${cols.map((c) => `<th scope="col"${c.money ? ' class="fin-money"' : ""}>${h(c.label)}</th>`).join("")}</tr></thead><tbody>${rr.map((r) => `<tr>${cols.map((c) => `<td${c.money ? ' class="fin-money"' : ""}>${c.money ? m(r[c.key]) : h(c.key === "kind" ? MDHPresentation.label(r[c.key]) : r[c.key])}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${cols.length}">No matching records.</td></tr>`}</tbody></table></div>`;
    } catch (e) {
      return `<p role="alert">${h(e.message)}</p>`;
    }
  }
  function refresh() {
    const r = records.find((x) => x.id === selected);
    snapshot = r ? JSON.stringify(r) : null;
    token = newDemoId();
    $("fin-workspace").innerHTML = r
      ? workspace(r)
      : "<p>Choose a booking.</p>";
    dirty = false;
  }
  function bind() {
    const view = $("view");
    window.addEventListener("storage", (e) => {
      if (
        e.key === storageKey &&
        !dirty &&
        !busy &&
        ["Payments & Accounts", "Reports"].includes(current)
      ) {
        records = loadRecords();
        render();
      }
    });
    view.addEventListener("change", (e) => {
      if (e.target.name === "fin-booking") {
        if (!canLeave()) {
          e.target.value = selected;
          return;
        }
        selected = e.target.value;
        kind = "receipt";
        refresh();
      }
    });
    view.addEventListener("input", (e) => {
      if (e.target.closest("#fin-form")) dirty = true;
    });
    view.addEventListener("click", (e) => {
      const k = e.target.closest("[data-fin-kind]");
      if (k || e.target.closest("[data-fin-cancel]")) {
        if (!canLeave()) return;
        if (k) kind = k.dataset.finKind;
        refresh();
        view
          .querySelector(k ? `[data-fin-kind="${kind}"]` : "[data-fin-cancel]")
          ?.focus();
      }
      if (e.target.closest("[data-fin-export]")) {
        try {
          const rr = report(records, reportFilters, today()),
            url = URL.createObjectURL(
              new Blob(
                [
                  csv(
                    rr,
                    reportFilters.basis === "transaction"
                      ? txnCols
                      : bookingCols,
                  ),
                ],
                { type: "text/csv;charset=utf-8" },
              ),
            );
          const a = document.createElement("a");
          a.href = url;
          a.download = "mdh-demo-finance.csv";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
          toast(err.message);
        }
      }
    });
    view.addEventListener("submit", async (e) => {
      if (e.target.id === "fin-filters") {
        e.preventDefault();
        reportFilters = Object.fromEntries(new FormData(e.target));
        $("fin-report-results").innerHTML = reportResults(records);
        return;
      }
      if (e.target.id !== "fin-form") return;
      e.preventDefault();
      if (busy) return;
      const form = e.target,
        err = $("fin-error"),
        r = records.find((x) => x.id === selected);
      if (!r) return;
      const data = Object.fromEntries(new FormData(form));
      data.payable = form.elements.payable?.checked === true;
      try {
        if (kind === "receipt" && !form.elements.confirmed.checked)
          fail("Confirm this is not included in legacy paid.");
        if (!r.finance && !form.elements.openingAck?.checked)
          fail("Confirm the undated opening balance.");
        append(r, kind, data, token, new Date().toISOString());
      } catch (x) {
        err.textContent = x.message;
        err.hidden = false;
        err.focus();
        return;
      }
      busy = true;
      form.querySelector("[type=submit]").disabled = true;
      const stamp = new Date().toISOString(),
        id = selected,
        t = token,
        k = kind,
        original = snapshot ?? JSON.stringify(r);
      const ok = await persist((latest) => {
        if (!latest.some((x) => x.id === id)) fail("Booking no longer exists.");
        return latest.map((row) => {
          if (row.id !== id) return row;
          const existing = ledger(row);
          if (
            [
              ...existing.receipts,
              ...existing.expenses,
              ...existing.settlements,
            ].some((x) => x.id === t)
          )
            return append(row, k, data, t, stamp);
          if (JSON.stringify(row) !== original) {
            const x = new Error(
              "Booking changed in another tab. Review latest data before recording.",
            );
            x.name = "RecordConflict";
            throw x;
          }
          return append(row, k, data, t, stamp);
        });
      });
      busy = false;
      form.querySelector("[type=submit]").disabled = false;
      if (!ok) {
        err.textContent =
          "Entry not saved. Your inputs remain open; review storage warning and retry.";
        err.hidden = false;
        err.focus();
        return;
      }
      dirty = false;
      render();
      toast("Synthetic entry recorded");
      $("fin-workspace")?.querySelector("button")?.focus();
    });
  }
  function onRender() {
    if (current === "Payments & Accounts" && $("fin-workspace")) {
      const r = records.find((x) => x.id === selected);
      snapshot = r ? JSON.stringify(r) : null;
      token = newDemoId();
    }
  }
  return {
    amount,
    date,
    ledger,
    project,
    normalize,
    append,
    estimates,
    facts,
    report,
    csv,
    account,
    reportPanel,
    bind,
    onRender,
    isBusy: () => busy,
  };
})();
if (typeof module !== "undefined" && module.exports)
  module.exports = MDHFinance;

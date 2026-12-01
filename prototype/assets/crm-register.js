/* Phase 01F-A: synthetic booking register and read-only customer projections. */
const MDHCRM = (() => {
  const text = (value) => String(value ?? "").trim();
  const lower = (value) => text(value).toLowerCase();
  const phone = (value) => text(value).replace(/\D/g, "");
  const date = (value) =>
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
      ? value
      : "";
  const bookingDate = (r) => date(r.bookingDate);
  const contains = (values, query) =>
    values.some((value) => lower(value).includes(lower(query)));
  function matches(r, f, dates, due) {
    const q = lower(f.query),
      d = dates(r),
      booked = bookingDate(r);
    const numeric = /^[+\d\s()-]+$/.test(q) && phone(q).length >= 3;
    if (
      q &&
      !contains(
        [
          r.id,
          r.reference,
          r.name,
          r.phone,
          r.whatsapp,
          r.email,
          r.status,
          r.type,
          r.consultant,
          r.source,
          d.start,
          d.end,
          booked,
        ],
        q,
      ) &&
      !(
        numeric &&
        [r.phone, r.whatsapp].some((p) => phone(p).includes(phone(q)))
      )
    )
      return false;
    if ((f.status && r.status !== f.status) || (f.type && r.type !== f.type))
      return false;
    if (
      f.source &&
      (f.source === "__missing__"
        ? text(r.source)
        : text(r.source) !== f.source)
    )
      return false;
    if (
      f.consultant &&
      (f.consultant === "__missing__"
        ? text(r.consultant)
        : text(r.consultant) !== f.consultant)
    )
      return false;
    if (
      (f.travelFrom && f.travelTo && f.travelFrom > f.travelTo) ||
      (f.bookedFrom && f.bookedTo && f.bookedFrom > f.bookedTo)
    )
      return false;
    // Inclusive overlap, using a single known endpoint when the other is unknown.
    const start = d.start || d.end,
      end = d.end || d.start;
    if (
      (f.travelFrom || f.travelTo) &&
      (!start ||
        !end ||
        end < start ||
        (f.travelFrom && end < f.travelFrom) ||
        (f.travelTo && start > f.travelTo))
    )
      return false;
    if (
      (f.bookedFrom || f.bookedTo) &&
      (!booked ||
        (f.bookedFrom && booked < f.bookedFrom) ||
        (f.bookedTo && booked > f.bookedTo))
    )
      return false;
    if (
      (f.payment === "due" && due(r) <= 0) ||
      (f.payment === "settled" && due(r) !== 0) ||
      (f.payment === "credit" && due(r) >= 0)
    )
      return false;
    return true;
  }
  function pageRows(rows, page, size) {
    size = [10, 25, 50].includes(Number(size)) ? Number(size) : 10;
    const pages = Math.max(1, Math.ceil(rows.length / size));
    const index = Math.min(pages, Math.max(1, Math.floor(Number(page) || 1)));
    const start = (index - 1) * size;
    return {
      rows: rows.slice(start, start + size),
      index,
      pages,
      size,
      first: rows.length ? start + 1 : 0,
      last: Math.min(rows.length, start + size),
      total: rows.length,
    };
  }
  function grouped(rows, keys) {
    const groups = new Map();
    for (const r of rows) {
      const key = keys.get(r.id);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }
    return groups;
  }

  function profileKeys(rows) {
    const anchors = new Set(
      rows
        .filter(
          (row) => row.customerChoice === "existing" && text(row.customerId),
        )
        .map((row) => row.customerId),
    );
    return new Map(
      rows.map((row) => {
        const reference = "customer:" + row.id;
        const explicit = text(row.customerId)
          ? row.customerId
          : anchors.has(reference)
            ? reference
            : "";
        return [
          row.id,
          explicit ? "explicit:" + explicit : "booking:" + row.id,
        ];
      }),
    );
  }
  let page = 1,
    pageSize = 25,
    customerPage = 1;
  let projection = null,
    editReturn = null;
  const returnStack = [];

  const ids = {
    query: "search",
    status: "status",
    type: "type",
    source: "reg-source",
    consultant: "reg-consultant",
    payment: "reg-payment",
    travelFrom: "reg-travel-from",
    travelTo: "reg-travel-to",
    bookedFrom: "reg-booked-from",
    bookedTo: "reg-booked-to",
  };
  function filters() {
    return Object.fromEntries(
      Object.entries(ids).map(([key, id]) => [key, $(id)?.value.trim() || ""]),
    );
  }
  function filterRows(rows) {
    const f = filters();
    return rows.filter((r) => matches(r, f, tripDates, balance));
  }
  const option = (value, label = value) =>
    `<option value="${esc(value)}">${esc(label)}</option>`;
  const selectControl = (id, label, options) =>
    `<label>${label}<span class="select-control"><select id="${id}" onchange="filter()">${options}</select></span></label>`;
  const dateControl = (id, label) =>
    `<label>${label}<input type="date" id="${id}" onchange="filter()"></label>`;
  const lookupOptions = (key) =>
    option("", "All") +
    option("__missing__", "Not recorded") +
    [
      ...new Set(
        records
          .map((r) => text(r[key]))
          .filter((v) => v && v !== "__missing__"),
      ),
    ]
      .sort((a, b) => a.localeCompare(b))
      .map((v) => option(v))
      .join("");
  function extraFilters() {
    return `<details class="panel crm-filters" id="reg-advanced"><summary>More filters</summary><div class="crm-grid crm-filter-grid">${selectControl("reg-source", "Booking source", lookupOptions("source"))}${selectControl("reg-consultant", "Consultant", lookupOptions("consultant"))}${selectControl("reg-payment", "Payment balance", option("", "All balances") + option("due", "Amount due") + option("settled", "Settled") + option("credit", "Credit"))}${dateControl("reg-travel-from", "Travel from")}${dateControl("reg-travel-to", "Travel to")}${dateControl("reg-booked-from", "Booking date from")}${dateControl("reg-booked-to", "Booking date to")}</div><p class="muted">Travel filters include overlapping trips. Undated legacy bookings are excluded when a booking-date filter is active.</p></details><p id="reg-filter-error" class="form-feedback" role="status" hidden></p>`;
  }
  function clearButton(label = "Clear all filters") {
    return actionButton("clear", "", label);
  }
  function startRegister() {
    page = 1;
    pageSize = 25;
  }
  function pagination(p, scope) {
    return `<div class="crm-pagination" aria-label="${scope === "register" ? "Booking" : "Customer"} pagination"><span role="status">${p.first}–${p.last} of ${p.total} ${scope === "register" ? "bookings" : "customers"}</span><div><button type="button" class="btnx secondary" data-crm-action="${scope}-prev" ${p.index === 1 ? "disabled" : ""}>Previous</button><span>Page ${p.index} of ${p.pages}</span><button type="button" class="btnx secondary" data-crm-action="${scope}-next" ${p.index === p.pages ? "disabled" : ""}>Next</button>${scope === "register" ? `<label>Rows per page <span class="select-control"><select id="reg-page-size">${[10, 25, 50].map((n) => `<option ${n === p.size ? "selected" : ""}>${n}</option>`).join("")}</select></span></label>` : ""}</div></div>`;
  }
  function registerResults(rows, reset = false) {
    if (reset) page = 1;
    const p = pageRows(rows, page, pageSize);
    page = p.index;
    return (
      `<p class="muted">${MDHPresentation.count(p.total, "matching booking")}. CSV exports all matching records across pages.</p>` +
      table(p.rows) +
      pagination(p, "register")
    );
  }
  function refreshRegister(reset = true) {
    const f = filters(),
      error = $("reg-filter-error");
    const badTravel = !!(
      f.travelFrom &&
      f.travelTo &&
      f.travelFrom > f.travelTo
    );
    const badBooked = !!(
      f.bookedFrom &&
      f.bookedTo &&
      f.bookedFrom > f.bookedTo
    );
    if (error) {
      error.textContent =
        badTravel || badBooked ? "From date must be on or before To date." : "";
      error.hidden = !error.textContent;
    }
    for (const [id, invalid] of [
      ["reg-travel-to", badTravel],
      ["reg-booked-to", badBooked],
    ]) {
      const control = $(id);
      if (invalid) {
        control.setAttribute("aria-invalid", "true");
        control.setAttribute("aria-describedby", "reg-filter-error");
      } else {
        control.removeAttribute("aria-invalid");
        control.removeAttribute("aria-describedby");
      }
    }
    $("results").innerHTML = registerResults(filterRows(subset()), reset);
  }
  function actionButton(action, value, label, cls = "secondary") {
    return `<button type="button" class="btnx ${cls}" data-crm-action="${action}" data-crm-value="${esc(value)}">${esc(label)}</button>`;
  }
  function detailButton(r) {
    return actionButton("detail", r.id, "Details");
  }
  function profiles() {
    return grouped(records, profileKeys(records));
  }
  function suggestions() {
    return grouped(records, localCustomerKeys(records));
  }
  function customerSearch(bookings, q) {
    const digits = phone(q),
      isPhone = /^[+\d\s()-]+$/.test(q) && digits.length >= 3;
    return bookings.some(
      (r) =>
        contains(
          [r.name, r.phone, r.whatsapp, r.email, r.reference, r.id],
          q,
        ) ||
        (isPhone &&
          [r.phone, r.whatsapp].some((v) => phone(v).includes(digits))),
    );
  }
  function customerCards(query = "") {
    const found = [...suggestions()].filter(([, bookings]) =>
      customerSearch(bookings, query),
    );
    const p = pageRows(found, customerPage, 10);
    customerPage = p.index;
    const keys = profileKeys(records);
    const cards = p.rows
      .map(([, bookings]) => {
        const members = grouped(bookings, keys);
        const suggested = members.size > 1;
        const summaries = [...members]
          .map(([key, items]) =>
            actionButton(
              "customer",
              key,
              suggested
                ? "Customer profile · " + items[0].reference
                : "Customer profile",
            ),
          )
          .join(" ");
        return (
          '<article class="panel customer-card"><h2>' +
          esc(bookings[0].name || "Unnamed customer") +
          "</h2><p>" +
          esc(bookings[0].phone) +
          " · " +
          MDHPresentation.count(bookings.length, "booking") +
          "</p>" +
          (suggested
            ? '<p class="muted">Possible legacy phone matches. Profiles and totals stay separate.</p>'
            : "") +
          '<div class="crm-profile-links">' +
          summaries +
          '</div><ul class="customer-bookings">' +
          bookings
            .map(
              (record) =>
                "<li><div><strong>" +
                esc(record.reference) +
                "</strong> · " +
                esc(record.type) +
                '<div class="muted">' +
                tripDateMarkup(record) +
                "</div></div>" +
                bookingButton(record, "View booking") +
                "</li>",
            )
            .join("") +
          "</ul></article>"
        );
      })
      .join("");
    return (
      '<div class="customer-grid">' +
      cards +
      "</div>" +
      (!p.total ? "<p>No matching customers.</p>" : "") +
      pagination(p, "customer")
    );
  }
  function customers() {
    customerPage = 1;
    return (
      title("Customers", "Search contact snapshots and booking history.") +
      '<div class="toolbar"><input id="crm-customer-search" aria-label="Search customers" placeholder="Name, phone, email or reference"></div>' +
      '<section id="crm-customers">' +
      customerCards() +
      "</section>"
    );
  }
  const fact = (label, value) =>
    `<div><dt>${esc(label)}</dt><dd>${esc(text(value) || "Not recorded")}</dd></div>`;
  const facts = (items) =>
    `<dl class="crm-grid crm-facts">${items.map(([l, v]) => fact(l, v)).join("")}</dl>`;
  const panel = (heading, body) =>
    `<section class="panel crm-detail-panel"><h2>${esc(heading)}</h2>${body}</section>`;
  const moneyFacts = (rows) => {
    let t = 0,
      p = 0,
      d = 0,
      c = 0;
    for (const r of rows) {
      t += paise(r.total);
      p += paise(r.paid);
      d += Math.max(balance(r), 0);
      c += Math.max(-balance(r), 0);
    }
    return facts([
      ["Booking value", money(t)],
      ["Recorded net paid (demo)", money(p)],
      ["Amount due", money(d)],
      ["Customer credit", money(c)],
    ]);
  };
  function active(r, k) {
    if (Array.isArray(r.services)) return r.services.includes(k);
    return (
      {
        "Cab Only": ["travel", "cab"],
        "Hotel Only": ["hotel"],
        "Activity / Experience": ["activity"],
        "Tour Package": ["travel", "cab", "hotel", "activity", "itinerary"],
        "Full Kerala Package": [
          "travel",
          "cab",
          "hotel",
          "activity",
          "itinerary",
        ],
        "Custom Package": ["travel"],
      }[r.type] || []
    ).includes(k);
  }
  function services(r) {
    const a = r.advanced || {},
      out = [];
    const rows = (key, legacy) => {
      const saved = Array.isArray(a[key]) ? a[key] : [];
      return (a.version === 2 ? saved : [legacy, ...saved]).filter(
        isActiveAllocation,
      );
    };
    const line = (items) => items.map(text).filter(Boolean).join(" · ");
    const list = (name, entries) => {
      const values = entries.filter(Boolean);
      if (values.length)
        out.push(
          `<h3>${name}</h3><ul>${values.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>`,
        );
    };
    const details = a.scalars ?? {};
    if (active(r, "travel"))
      list("Travel", [
        line([
          r.start,
          details.pickupTime,
          r.pickup,
          r.end,
          details.dropTime,
          r.drop,
          r.route,
        ]),
      ]);
    if (active(r, "hotel"))
      list(
        "Accommodation",
        rows("hotel", {
          property: r.hotel,
          checkin: r.checkin,
          checkout: r.checkout,
          rooms: r.rooms,
          meal: r.meal,
          status: details.hotelStatus,
        })
          .filter((x) => x?.property || x?.checkin || x?.checkout)
          .map((x) =>
            line([
              x.property,
              x.destination,
              x.category,
              x.checkin,
              x.checkout,
              x.roomType,
              x.rooms && x.rooms + " room(s)",
              x.meal,
              x.status,
            ]),
          ),
      );
    if (active(r, "cab"))
      list(
        "Transport",
        rows("cab", {
          category: r.vehicle,
          pickup: r.pickup,
          drop: r.drop,
          start: r.start,
          end: r.end,
        })
          .filter((x) => x?.category || x?.pickup || x?.drop || x?.start)
          .map((x) => line([x.category, x.pickup, x.drop, x.start, x.end])),
      );
    if (active(r, "activity"))
      list(
        "Activities",
        rows("activity", { name: r.activity, date: r.activitydate })
          .filter((x) => x?.name || x?.date)
          .map((x) =>
            line([
              x.name,
              x.date,
              x.location,
              x.participants && x.participants + " participant(s)",
            ]),
          ),
      );
    if (active(r, "itinerary")) {
      const days = (Array.isArray(a.itinerary) ? a.itinerary : []).filter(
        (day) => day?.title || day?.date,
      );
      if (days.length || r.itinerary || r.itineraryPending) {
        const ordered = days.map((day) => {
          const stops = (Array.isArray(day.stops) ? day.stops : [])
            .filter((stop) => stop?.name)
            .map(
              (stop) => "<li>" + esc(line([stop.time, stop.name])) + "</li>",
            );
          return (
            "<li><strong>" +
            esc(line([day.date, day.title])) +
            "</strong><p>" +
            esc(line([day.origin, day.destination, day.description])) +
            "</p>" +
            (stops.length ? "<ol>" + stops.join("") + "</ol>" : "") +
            "</li>"
          );
        });
        out.push(
          "<h3>Itinerary</h3>" +
            (r.itineraryPending ? "<p>Itinerary pending</p>" : "") +
            (r.itinerary ? "<p>" + esc(r.itinerary) + "</p>" : "") +
            (ordered.length
              ? '<ol class="crm-itinerary">' + ordered.join("") + "</ol>"
              : ""),
        );
      }
    }
    return out.join("") || "<p>No active service details recorded.</p>";
  }
  function preferences(record) {
    const scalars = record.advanced?.scalars ?? {};
    return [
      ["Customer requests", record.notes],
      ["Room preferences", scalars.roomPreferences],
      ["Meal requests", scalars.mealRequests],
      ["Child requirements", scalars.childRequirements],
      ["Accessibility / mobility requests", scalars.accessibilityNotes],
    ].filter(([, value]) => text(value));
  }
  function passengerFacts(record) {
    const adults = Number(record.adults || 0),
      kids = Number(record.kids || 0);
    const stored = record.advanced?.childAges;
    const ages = (Array.isArray(stored) ? stored : text(record.ages).split(","))
      .slice(0, Math.max(0, kids))
      .map((age) => text(age) || "Unknown");
    return [
      ["Adults", adults],
      ["Children", kids],
      ["Passengers", adults + kids],
      ...(ages.some((age) => age !== "Unknown")
        ? [["Recorded child ages", ages.join(", ")]]
        : []),
    ];
  }
  function captureReturn() {
    if (projection) return projection;
    if (["Calendar", "Follow-ups"].includes(current) && !$("booking"))
      return { kind: "list", page: current };
    if ($("reg-advanced"))
      return {
        kind: "list",
        page: "Bookings",
        filters: filters(),
        index: page,
        size: pageSize,
        advanced: $("reg-advanced").open,
      };
    if ($("crm-customer-search"))
      return {
        kind: "list",
        page: "Customers",
        query: $("crm-customer-search").value,
        index: customerPage,
      };
    return null;
  }
  function remember() {
    const state = captureReturn();
    if (state) returnStack.push(state);
  }
  function resetNavigation() {
    projection = null;
    editReturn = null;
    returnStack.length = 0;
  }
  function beginEdit(id) {
    if ($("booking")) return;
    const origin = captureReturn();
    editReturn =
      origin?.page === "Bookings" ||
      (id && ["Calendar", "Follow-ups"].includes(origin?.page))
        ? origin
        : (returnStack.find((state) =>
            ["Bookings", "Calendar", "Follow-ups"].includes(state.page),
          ) ?? null);
    projection = null;
  }
  function finishEdit(savedId) {
    if (!canLeave()) return;
    dirty = false;
    const saved = savedId && records.find((record) => record.id === savedId);
    const leavesFilter =
      saved &&
      editReturn?.filters &&
      !matches(saved, editReturn.filters, tripDates, balance);
    // Keep the return state when the edited booking still belongs in that result.
    restoreList(
      !leavesFilter && editReturn ? editReturn : { page: "Bookings" },
    );
  }
  function backButton() {
    const last = returnStack.at(-1);
    const label =
      last?.kind === "detail"
        ? "Back to booking details"
        : last?.kind === "profile"
          ? "Back to customer profile"
          : "Back to list";
    return actionButton("back", "", label);
  }
  function showDetail(id, rememberOrigin = true) {
    if (!canLeave()) return;
    const r = records.find((x) => x.id === id);
    if (!r) {
      toast("Booking not found.");
      return;
    }
    if (rememberOrigin) remember();
    projection = { kind: "detail", id };
    dirty = false;
    current = "Bookings";
    nav();
    setNavigation(false);
    $("crumb").textContent = "Booking details";
    const key = profileKeys(records).get(r.id),
      dates = tripDates(r),
      details = r.advanced?.scalars ?? {};
    $("view").innerHTML =
      title(
        "Booking " + r.reference,
        "Saved local booking · Synthetic data only",
      ) +
      '<div class="toolbar">' +
      backButton() +
      bookingButton(r, "Edit booking", true) +
      MDHPackages.previewButton(r) +
      actionButton("customer", key, "Customer profile") +
      statusBadge(r.status) +
      "</div>" +
      panel(
        "Booking overview",
        facts([
          ["Customer", r.name],
          ["Mobile", r.phone],
          ["Booking type", r.type],
          ["Booking date", bookingDate(r)],
          ["Travel start", dates.start],
          ["Travel end", dates.end],
          ...passengerFacts(r),
          ["Consultant", r.consultant],
          ["Source", r.source],
          ["Follow-up date", dateOnly(r.follow)],
          ["Follow-up time", details.followTime],
          ["Follow-up staff", details.followStaff],
          ...(r.status === "Cancelled"
            ? [["Cancellation date", r.cancellationDate]]
            : []),
        ]),
      ) +
      panel(
        "Recorded financial summary",
        moneyFacts([r]) +
          '<p class="muted">Recorded demo amounts. No receipt or refund ledger is connected.</p>',
      ) +
      panel("Active travel services", services(r)) +
      panel(
        "Contact & customer requests",
        facts([
          ["WhatsApp", r.whatsapp],
          ["Email", r.email],
          ["Country", r.country],
          ...preferences(r),
        ]),
      );
    focusHeading();
  }
  function showCustomer(key, rememberOrigin = true) {
    if (!canLeave()) return;
    const group = profiles().get(key);
    if (!group?.length) {
      toast("Customer not found.");
      return;
    }
    if (rememberOrigin) remember();
    projection = { kind: "profile", id: key };
    dirty = false;
    current = "Customers";
    nav();
    setNavigation(false);
    $("crumb").textContent = "Customer profile";
    const distinct = (field) =>
      [...new Set(group.map((r) => text(r[field])).filter(Boolean))].join(
        " · ",
      );
    const confirmed = key.startsWith("explicit:");
    const keys = profileKeys(records);
    const knownPhones = new Set(
      group.map((r) => phone(r.phone)).filter(Boolean),
    );
    const matches = records.filter(
      (r) =>
        keys.get(r.id) !== key &&
        !r.customerId &&
        keys.get(r.id).startsWith("booking:") &&
        knownPhones.has(phone(r.phone)),
    );
    const matchPanel = matches.length
      ? panel(
          "Possible legacy phone matches",
          '<p class="muted">These bookings have no confirmed link to this profile and are excluded from its history and totals.</p><ul class="customer-bookings">' +
            matches
              .map(
                (r) =>
                  "<li><span>" +
                  esc(r.reference) +
                  " · " +
                  esc(r.type) +
                  "</span>" +
                  actionButton(
                    "customer",
                    keys.get(r.id),
                    "View separate profile",
                  ) +
                  "</li>",
              )
              .join("") +
            "</ul>",
        )
      : "";
    $("view").innerHTML =
      title(
        group[0].name || "Unnamed customer",
        "Local customer profile · Booking contact snapshots",
      ) +
      '<div class="toolbar">' +
      backButton() +
      "</div>" +
      panel(
        "Overview & contact",
        facts([
          ["Recorded names", distinct("name")],
          ["Mobile", distinct("phone")],
          ["WhatsApp", distinct("whatsapp")],
          ["Email", distinct("email")],
          ["Country", distinct("country")],
          ["Linked bookings", group.length],
        ]) +
          '<p class="muted">' +
          (confirmed
            ? "Explicit local customer link."
            : "Booking-specific profile. No customer link has been confirmed.") +
          " Contacts are saved booking snapshots.</p>",
      ) +
      panel(
        "Bookings and trip history",
        '<ul class="customer-bookings crm-history">' +
          group
            .map(
              (r) =>
                "<li><div><strong>" +
                esc(r.reference) +
                "</strong> · " +
                esc(r.type) +
                "<div>" +
                tripDateMarkup(r) +
                " · " +
                statusBadge(r.status) +
                "</div></div><div>" +
                detailButton(r) +
                " " +
                bookingButton(r, "Edit booking", true) +
                "</div></li>",
            )
            .join("") +
          "</ul>",
      ) +
      panel(
        "Recorded financial summary",
        moneyFacts(group) +
          '<p class="muted">Demo totals from this profile’s bookings. Receipts and refunds are not available.</p>',
      ) +
      panel(
        "Follow-ups & preferences",
        group
          .map(
            (r) =>
              "<h3>" +
              esc(r.reference) +
              "</h3>" +
              facts([
                ["Follow-up date", dateOnly(r.follow)],
                ["Follow-up time", r.advanced?.scalars?.followTime],
                ...preferences(r),
              ]),
          )
          .join(""),
      ) +
      matchPanel +
      panel(
        "Communications",
        "<p>No communication history is connected in this prototype.</p>",
      );
    focusHeading();
  }
  function restoreList(state) {
    go(state.page);
    if (state.filters && $("reg-advanced")) {
      for (const [key, value] of Object.entries(state.filters))
        if ($(ids[key])) $(ids[key]).value = value;
      $("reg-advanced").open = state.advanced;
      page = state.index;
      pageSize = state.size;
      refreshRegister(false);
    }
    if (state.query !== undefined && $("crm-customer-search")) {
      $("crm-customer-search").value = state.query;
      customerPage = state.index;
      $("crm-customers").innerHTML = customerCards(state.query);
    }
  }
  function back() {
    const state = returnStack.pop() ?? {
      kind: "list",
      page: current === "Customers" ? "Customers" : "Bookings",
    };
    if (state.kind === "detail") showDetail(state.id, false);
    else if (state.kind === "profile") showCustomer(state.id, false);
    else restoreList(state);
  }
  function bind() {
    const view = $("view");
    view.addEventListener("input", (e) => {
      if (e.target.id === "crm-customer-search") {
        customerPage = 1;
        $("crm-customers").innerHTML = customerCards(e.target.value);
      }
    });
    view.addEventListener("change", (e) => {
      if (e.target.id === "reg-page-size") {
        pageSize = Number(e.target.value);
        refreshRegister();
        $("reg-page-size").focus();
      }
    });
    view.addEventListener("click", (e) => {
      const b = e.target.closest("[data-crm-action]");
      if (!b) return;
      const a = b.dataset.crmAction,
        v = b.dataset.crmValue;
      if (a === "detail") showDetail(v);
      else if (a === "customer") showCustomer(v);
      else if (a === "back") back();
      else if (a === "clear") {
        for (const id of Object.values(ids)) if ($(id)) $(id).value = "";
        refreshRegister();
        $("search").focus();
      } else if (a.startsWith("register-")) {
        page += a.endsWith("next") ? 1 : -1;
        refreshRegister(false);
        focusPagination(a);
      } else if (a.startsWith("customer-")) {
        customerPage += a.endsWith("next") ? 1 : -1;
        $("crm-customers").innerHTML = customerCards(
          $("crm-customer-search").value,
        );
        focusPagination(a);
      }
    });
  }
  function focusPagination(a) {
    const target = $("view").querySelector(
      `[data-crm-action="${a}"]:not(:disabled)`,
    );
    if (target) target.focus();
    else
      $("view").querySelector(".crm-pagination button:not(:disabled)")?.focus();
  }
  return {
    matches,
    pageRows,
    grouped,
    profileKeys,
    bookingDate,
    active,
    services,
    extraFilters,
    filterRows,
    registerResults,
    refreshRegister,
    startRegister,
    clearButton,
    detailButton,
    customers,
    resetNavigation,
    beginEdit,
    finishEdit,
    bind,
  };
})();
if (typeof module !== "undefined" && module.exports) module.exports = MDHCRM;

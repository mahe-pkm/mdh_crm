const $ = (id) => document.getElementById(id),
  esc = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  types = [
    "Cab Only",
    "Hotel Only",
    "Tour Package",
    "Full Kerala Package",
    "Activity / Experience",
    "Custom Package",
  ],
  statuses = [
    "Inquiry",
    "Quotation sent",
    "Follow up required",
    "Negotiation",
    "Confirmed",
    "Advance paid",
    "On trip",
    "Completed",
    "Cancelled",
    "Lost",
  ],
  pages = [
    "Dashboard",
    "Bookings",
    "Customers",
    "Calendar",
    "Follow-ups",
    "Payments & Accounts",
    "Vehicles",
    "Drivers",
    "Hotels",
    "Packages",
    "Activities / Experiences",
    "Itineraries",
    "Reports",
    "Message Templates",
    "Staff & Permissions",
    "Settings",
    "Document Centre",
  ];
const timezone = "Asia/Kolkata";
const storageKey = "mdh-demo-v1";
const dateParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: timezone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
function today() {
  const parts = Object.fromEntries(
    dateParts.formatToParts(new Date()).map((part) => [part.type, part.value]),
  );
  return parts.year + "-" + parts.month + "-" + parts.day;
}
function dayOffset(offset) {
  const date = new Date(today() + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
function paise(amount) {
  return Math.round(Number(amount || 0) * 100);
}
function money(amountInPaise) {
  return inr.format(amountInPaise / 100);
}
function balance(record) {
  return paise(record.total) - paise(record.paid);
}
function balanceText(amount) {
  if (amount < 0) return "Credit " + money(-amount);
  if (amount > 0) return "Due " + money(amount);
  return money(0);
}
const referencePattern = /^DEMO-([0-9]{3,12})$/;

function withReferences(rows) {
  const occupied = new Set();
  const preferred = rows.map((record) => {
    for (const value of [record.reference, record.id]) {
      if (
        referencePattern.test(value) &&
        !occupied.has(Number(value.slice(5)))
      ) {
        occupied.add(Number(value.slice(5)));
        return value;
      }
    }
    return null;
  });
  let next = 1;
  return rows.map((record, index) => {
    let reference = preferred[index];
    if (!reference) {
      while (occupied.has(next)) next++;
      reference = "DEMO-" + String(next).padStart(3, "0");
      occupied.add(next++);
    }
    return { ...record, reference };
  });
}
function dateOnly(value) {
  const iso =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
  if (!iso) return "";
  const parsed = new Date(iso + "T00:00:00Z");
  return Number.isFinite(parsed.valueOf()) &&
    parsed.toISOString().slice(0, 10) === iso
    ? iso
    : "";
}
function isActiveAllocation(row) {
  return (
    row != null &&
    typeof row === "object" &&
    String(row.status ?? "")
      .trim()
      .toLowerCase() !== "cancelled"
  );
}
function tripDates(record) {
  const travel = { start: dateOnly(record.start), end: dateOnly(record.end) };
  const advanced = record.advanced;
  const rows = (key) =>
    Array.isArray(advanced?.[key])
      ? advanced[key].filter(isActiveAllocation)
      : [];
  const hotelRows = rows("hotel");
  const legacyHotel = {
    checkin: record.checkin,
    checkout: record.checkout,
    status: advanced?.scalars?.hotelStatus,
  };
  if (advanced?.version !== 2 && isActiveAllocation(legacyHotel))
    hotelRows.unshift(legacyHotel);
  const hotel = {
    start:
      hotelRows
        .map((row) => dateOnly(row.checkin))
        .filter(Boolean)
        .sort()[0] || "",
    end:
      hotelRows
        .map((row) => dateOnly(row.checkout))
        .filter(Boolean)
        .sort()
        .at(-1) || "",
  };
  const datePart = (value) =>
    dateOnly(typeof value === "string" ? value.split("T")[0] : "");
  const activities = [
    ...(advanced?.version === 2 ? [] : [record.activitydate]),
    ...rows("activity").map((row) => row.date),
  ]
    .map(datePart)
    .filter(Boolean)
    .sort();
  const activity = {
    start: activities[0] || "",
    end: activities.length > 1 ? activities.at(-1) : "",
  };
  const cab = {
    start:
      rows("cab")
        .map((row) => datePart(row.start))
        .filter(Boolean)
        .sort()[0] || "",
    end:
      rows("cab")
        .map((row) => datePart(row.end))
        .filter(Boolean)
        .sort()
        .at(-1) || "",
  };
  const empty = { start: "", end: "" };
  const selected = record.services;
  const active = (service) =>
    !Array.isArray(selected) || selected.includes(service);
  if (record.type === "Hotel Only") return active("hotel") ? hotel : empty;
  if (record.type === "Activity / Experience")
    return active("activity") ? activity : empty;
  if (
    record.type === "Cab Only" &&
    (!active("travel") || !travel.start) &&
    active("cab") &&
    cab.start
  )
    return cab;
  if (record.type !== "Custom Package")
    return active("travel") ? travel : empty;
  if (active("travel") && travel.start) return travel;
  return (
    [
      ["hotel", hotel],
      ["activity", activity],
      ["cab", cab],
    ]
      .filter(([service, dates]) => active(service) && dates.start)
      .map(([, dates]) => dates)
      .sort((left, right) => left.start.localeCompare(right.start))[0] ||
    (active("travel") ? travel : empty)
  );
}
function scheduledTrips() {
  return records
    .filter((record) => !["Cancelled", "Lost", "Draft"].includes(record.status))
    .map((record) => ({ record, start: tripDates(record).start }))
    .filter((trip) => trip.start)
    .sort((left, right) => left.start.localeCompare(right.start));
}
const seed = [
  {
    id: "DEMO-001",
    name: "Sample Guest",
    phone: "9000000000",
    type: types[3],
    start: dayOffset(2),
    end: dayOffset(8),
    adults: 2,
    kids: 1,
    total: 45000,
    paid: 15000,
    status: "Advance paid",
    consultant: "Demo consultant",
    pickup: "Cochin Airport",
    drop: "Cochin Railway Station",
    follow: dayOffset(1),
  },
  {
    id: "DEMO-002",
    name: "Demo Traveller B",
    phone: "9000000001",
    type: types[0],
    start: dayOffset(4),
    end: dayOffset(5),
    adults: 2,
    kids: 0,
    total: 8500,
    paid: 0,
    status: "Inquiry",
    follow: dayOffset(2),
  },
  {
    id: "DEMO-003",
    name: "Demo Traveller C",
    phone: "9000000002",
    type: types[1],
    hotel: "Sample Hotel",
    checkin: dayOffset(6),
    checkout: dayOffset(8),
    adults: 3,
    kids: 0,
    total: 18000,
    paid: 18000,
    status: "Confirmed",
  },
];
let records,
  current = "Dashboard",
  dirty = false,
  storageProblem = "";
let month = new Date(today().slice(0, 7) + "-01T00:00:00Z");
let toastTimer;
const mobile = matchMedia("(max-width: 800px)");
const toggle = $("nav-toggle");

function showStorageWarning(message) {
  $("storage-warning").textContent = message;
  $("storage-warning").hidden = !message;
}
function readRecords() {
  const raw = localStorage.getItem(storageKey);
  if (raw === null) return withReferences(seed);
  const saved = JSON.parse(raw);
  if (
    !Array.isArray(saved) ||
    !saved.every(
      (record) =>
        record &&
        typeof record.id === "string" &&
        types.includes(record.type) &&
        ["total", "paid", "adults", "kids"].every((key) =>
          (key === "paid" && record.finance != null) || Number.isFinite(Number(record[key] ?? 0)),
        ),
    ) ||
    new Set(saved.map((record) => record.id)).size !== saved.length
  )
    throw new Error("Invalid saved records");
  return withReferences(
    saved.map((record) => {
      // The original sample used travel inputs for its hotel dates.
      if (
        record.id === "DEMO-003" &&
        record.type === "Hotel Only" &&
        !record.reference &&
        !record.checkin &&
        !record.checkout
      ) {
        return {
          ...record,
          checkin: dateOnly(record.start),
          checkout: dateOnly(record.end),
        };
      }
      return record;
    }).map(MDHFinance.normalize),
  );
}
function loadRecords() {
  try {
    const saved = readRecords();
    storageProblem = "";
    showStorageWarning("");
    return saved;
  } catch {
    storageProblem =
      "Saved demo data could not be read. Sample records are shown. To replace unreadable data, use Reset sample data in Settings.";
    showStorageWarning(storageProblem);
    return withReferences(seed);
  }
}
async function persist(update, reset = false) {
  if (storageProblem && !reset) return false;
  const write = () => {
    const next = withReferences(
      update(reset ? [] : readRecords()).map(MDHFinance.normalize),
    );
    localStorage.setItem(storageKey, JSON.stringify(next));
    records = next;
  };
  try {
    if (navigator.locks) await navigator.locks.request(storageKey, write);
    else write();
  } catch (error) {
    showStorageWarning(
      error.name === "RecordConflict"
        ? error.message
        : "The browser could not save demo data. Check storage permissions or available space and try again.",
    );
    return false;
  }
  storageProblem = "";
  showStorageWarning("");
  return true;
}
function toast(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  $("toast").style.display = "block";
  toastTimer = setTimeout(() => ($("toast").style.display = "none"), 2600);
}
function setNavigation(open, restoreFocus = false) {
  open = open && mobile.matches;
  document.documentElement.style.setProperty(
    "--mobile-header-height",
    document.querySelector("header").offsetHeight + "px",
  );
  $("side").classList.toggle("open", open);
  $("nav-backdrop").hidden = !open;
  $("view").inert = open;
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute(
    "aria-label",
    open ? "Close navigation" : "Open navigation",
  );
  if (open) $("nav").querySelector(".active")?.focus();
  if (restoreFocus && mobile.matches) toggle.focus();
}
function focusHeading() {
  $("view").querySelector("h1")?.focus();
}
function canLeave() {
  return (
    !$("booking")?.dataset.saving && !MDHFinance.isBusy() &&
    (!dirty || confirm("Discard unsaved changes?"))
  );
}
function go(page) {
  if (!canLeave()) return;
  MDHCRM.resetNavigation();
  dirty = false;
  current = page;
  if (["Calendar", "Follow-ups", "Dashboard", "Payments & Accounts", "Reports", "Document Centre", "Message Templates", "Staff & Permissions"].includes(page))
    records = loadRecords();
  MDHTransport.resetView();
  $("crumb").textContent = page;
  setNavigation(false);
  render();
  focusHeading();
}
toggle.addEventListener("click", () => {
  const open = toggle.getAttribute("aria-expanded") !== "true";
  setNavigation(open, !open);
});
$("nav-backdrop").addEventListener("click", () => setNavigation(false, true));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && $("side").classList.contains("open"))
    setNavigation(false, true);
});
mobile.addEventListener("change", () => setNavigation(false));
$("view").addEventListener("click", (event) => {
  const button = event.target.closest("[data-booking-id]");
  if (button) edit(button.dataset.bookingId);
});
function bookingButton(record, label, primary = false) {
  return (
    '<button type="button" class="btnx' + (primary ? '' : ' secondary') + '" data-booking-id="' +
    esc(record.id) +
    '">' +
    esc(label) +
    "</button>"
  );
}
records = loadRecords();
const navIconPaths = [
  "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  "M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h6",
  "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M17 4a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-4 M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z",
  "M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M8 15h.01 M12 15h.01 M16 15h.01",
  "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 7v5l3 2",
  "M3 7h17v13H3z M3 7l14-3v3 M20 11h-6v5h6",
  "M5 16h14 M5 16v3 M19 16v3 M3 16v-4l3-6h12l3 6v4z M3 12h18 M7 14h.01 M17 14h.01",
  "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M3.5 10h17 M8 10l4 5 4-5 M12 15v6",
  "M3 20V5h18v15 M3 16h18 M7 9h2v3H7z M15 9h2v3h-2z M10 20v-4h4v4",
  "M3 8h18v13H3z M3 8l3-5h12l3 5 M12 3v18 M3 12h18",
  "M12 22l7-7a8 8 0 1 0-14 0z M14 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  "M4 6h10a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h10 M16 14l4 4-4 4",
  "M3 3v18h18 M8 16v-4 M13 16V8 M18 16V5",
  "M3 5h18v14H3z M3 6l9 7 9-7",
  "M12 22c4-2 7-5 7-10V5l-7-3-7 3v7c0 5 3 8 7 10z M9 12l2 2 4-4",
  "M3 6h18 M3 12h18 M3 18h18 M8 4v4 M16 10v4 M10 16v4",
  "M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h6",
];
function nav() {
  $("nav").innerHTML = pages
    .map((page, index) => {
      const active = page === current;
      const divider = ["Customers", "Vehicles", "Reports", "Staff & Permissions"].includes(page) ? " nav-divider" : "";
      return `<button class="${active ? "active" : ""}${divider}" ${active ? 'aria-current="page"' : ""} onclick="go(pages[${index}])"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${navIconPaths[index]}"/></svg><span>${page}</span></button>`;
    })
    .join("");
}
function title(t, s) {
  return `<h1 tabindex="-1">${esc(t)}</h1><div class="muted">${s}</div>`;
}
const statusTone = {
  Inquiry: "info",
  "Quotation sent": "info",
  "Follow up required": "warning",
  Negotiation: "warning",
  Confirmed: "success",
  "Advance paid": "success",
  "On trip": "travel",
  Completed: "success",
  Cancelled: "danger",
  Lost: "danger",
  Draft: "neutral",
};
function statusBadge(status) {
  const tone = Object.hasOwn(statusTone, status)
    ? statusTone[status]
    : "neutral";
  return `<span class="pill pill--${tone}">${esc(status)}</span>`;
}
function dateMarkup(value) {
  return value
    ? `<time datetime="${esc(value)}">${esc(value)}</time>`
    : '<span aria-label="No date">—</span>';
}
function tripDateMarkup(record) {
  const dates = tripDates(record);
  return (
    dateMarkup(dates.start) +
    (dates.end && dates.end !== dates.start
      ? ` <small>to ${dateMarkup(dates.end)}</small>`
      : "")
  );
}
function table(rows = records) {
  const followups = current === "Follow-ups";
  const accounts = current === "Payments & Accounts";
  const headings = [
    "Reference",
    "Customer",
    "Type",
    "Travel start",
    "Pax",
    "Total",
    "Net paid",
    "Balance",
    ...(followups ? ["Next follow-up"] : []),
    "Status",
    "Action",
  ];
  const content =
    rows
      .map(
        (record) => `<tr>
    <td class="table-reference">${esc(record.reference)}</td>
    <td class="table-customer"><strong>${esc(record.name)}</strong><small>${esc(record.phone)}</small></td>
    <td class="table-type">${esc(record.type)}${current === "Bookings" && record.consultant ? `<small class="crm-consultant">${esc(record.consultant)}</small>` : ""}</td>
    <td class="table-dates">${tripDateMarkup(record)}</td>
    <td>${Number(record.adults || 0) + Number(record.kids || 0)}</td>
    <td class="table-money">${money(paise(record.total))}</td>
    <td class="table-money">${money(paise(record.paid))}</td>
    <td class="table-money${accounts ? " table-balance" : ""}">${balanceText(balance(record))}</td>
    ${followups ? `<td>${dateMarkup(MDHOps.taskState(record, "follow", MDHOps.clock()).effective)} <small>${esc(MDHOps.taskState(record, "follow", MDHOps.clock()).state)}</small></td>` : ""}
    <td>${statusBadge(record.status)}</td><td>${current === "Bookings" ? `<div class="crm-row-actions">${bookingButton(record, "Open")}${MDHCRM.detailButton(record)}</div>` : bookingButton(record, "Open")}</td>
  </tr>`,
      )
      .join("") ||
    `<tr><td colspan="${headings.length}">No matching bookings. ${current === "Bookings" ? MDHCRM.clearButton("Reset booking filters") : ""}</td></tr>`;
  return `<div class="scroll" tabindex="0" role="region" aria-label="Booking table"><table class="booking-table"><thead><tr>${headings.map((label) => `<th scope="col" class="${["Total", "Net paid", "Balance"].includes(label) ? "table-money" : ""}">${label}</th>`).join("")}</tr></thead><tbody>${content}</tbody></table></div>`;
}
function accountSummary(rows) {
  if (current !== "Payments & Accounts") return "";
  const totals = rows.reduce(
    (acc, record) => {
      const due = balance(record);
      acc.paid += paise(record.paid);
      acc.due += Math.max(due, 0);
      acc.credit += Math.max(-due, 0);
      return acc;
    },
    { paid: 0, due: 0, credit: 0 },
  );
  return `<dl class="account-summary">${[
    ["Net paid on listed bookings", totals.paid],
    ["Amount due", totals.due],
    ["Customer credit", totals.credit],
  ]
    .map(
      ([label, value]) =>
        `<div><dt>${label}</dt><dd>${money(value)}</dd></div>`,
    )
    .join("")}</dl>`;
}
function normalizedPhone(value) {
  return String(value ?? "").replace(/\D/g, "");
}
function localCustomerKeys(allRecords) {
  const anchors = new Set(
    allRecords
      .filter((entry) => entry.customerChoice === "existing")
      .map((entry) => entry.customerId),
  );
  const byPhone = new Map();
  for (const entry of allRecords) {
    const phone = normalizedPhone(entry.phone);
    if (phone && anchors.has("customer:" + entry.id) && !byPhone.has(phone))
      byPhone.set(phone, "customer:" + entry.id);
  }
  return new Map(
    allRecords.map((entry) => {
      const phone = normalizedPhone(entry.phone),
        anchor = "customer:" + entry.id;
      const key =
        entry.customerId ||
        (anchors.has(anchor)
          ? anchor
          : phone
            ? byPhone.get(phone) || "phone:" + phone
            : "booking:" + entry.id);
      return [entry.id, key];
    }),
  );
}
function renderCustomers() {
  return MDHCRM.customers();
}
function totals() {
  return [
    records.reduce((sum, record) => sum + paise(record.total), 0),
    records.reduce((sum, record) => sum + paise(record.paid), 0),
    records.reduce((sum, record) => sum + Math.max(0, balance(record)), 0),
  ];
}
function upcomingDepartures() {
  const date = today();
  return scheduledTrips().filter((trip) => trip.start >= date);
}
function renderCalendar() {
  return MDHOps.renderCalendar(records);
}

function bookingValueChart() {
  const totalsByType = new Map(types.map((type) => [type, 0]));
  for (const record of records)
    totalsByType.set(
      record.type,
      totalsByType.get(record.type) + paise(record.total),
    );
  const max = Math.max(1, ...totalsByType.values());
  return `<section class="panel"><h2>Booking value by type</h2><ul class="value-chart">
  ${[...totalsByType]
    .map(
      ([
        type,
        value,
      ]) => `<li><span>${esc(type)}</span><span class="value-track" aria-hidden="true">
  <span class="value-bar" style="width:${Math.max(0, value / max) * 100}%"></span></span>
  <strong class="chart-value">${money(value)}</strong></li>`,
    )
    .join("")}</ul></section>`;
}
function render() {
  nav();
  let [total, paid, outstanding] = totals(),
    h = "";
  if (current === "Dashboard") {
    h =
      title(
        "Operations overview",
        "Manage bookings, collections and upcoming travel.",
      ) +
      `<div class="tiles kpi-grid">${[
        ["Total bookings", records.length],
        ["New inquiries", records.filter((r) => r.status === "Inquiry").length],
        [
          "Confirmed",
          records.filter((r) =>
            ["Confirmed", "Advance paid"].includes(r.status),
          ).length,
        ],
        ["Upcoming departures", upcomingDepartures().length],
        ["Booking value", money(total)],
        ["Recorded net paid", money(paid)],
        ["Outstanding", money(outstanding)],
      ]
        .map(
          ([label, value]) =>
            `<div class="tile${typeof value === "string" ? " kpi-money" : ""}">${label}<strong>${value}</strong></div>`,
        )
        .join(
          "",
        )}</div><div class="split">${bookingValueChart()}<section class="panel"><h2>Upcoming travel</h2>${
        upcomingDepartures()
          .map(
            ({ record, start }) =>
              `<p><strong>${esc(start)}</strong> · ${esc(record.name)}<br><span class="muted">${esc(record.type)}</span></p>`,
          )
          .join("") || '<p class="muted">No upcoming travel.</p>'
      }</section></div><section class="panel"><h2>Recent bookings</h2>${table()}</section>` +
      MDHOps.dashboard(records);
  } else if (
    current === "Bookings" ||
    current === "Follow-ups" ||
    current === "Payments & Accounts"
  ) {
    if (current === "Bookings") MDHCRM.startRegister();
    const followups = current === "Follow-ups";
    const selected = followups ? followupFilters : {};
    const initialRows = followups ? visibleBookings() : subset();
    h =
      title(current, {"Bookings":"Find and manage bookings.", "Follow-ups":"Review due tasks and pending confirmations.", "Payments & Accounts":"Review balances and record receipts, expenses and supplier payments."}[current]) +
      `<div class="toolbar ${followups ? "ops-followup-filters" : ""}"><input id="search" aria-label="Search bookings" placeholder="Name, reference, phone or date" value="${esc(selected.query || "")}" oninput="filter()"><span class="select-control"><select id="status" aria-label="Status filter" onchange="filter()"><option value="">All statuses</option>${[...statuses, "Draft"].map((s) => `<option ${s === selected.status ? "selected" : ""}>${s}</option>`).join("")}</select></span><span class="select-control"><select id="type" aria-label="Type filter" onchange="filter()"><option value="">All types</option>${types.map((s) => `<option ${s === selected.type ? "selected" : ""}>${s}</option>`).join("")}</select></span>${followups ? MDHOps.staffControl(records, selected.staff) : ""}<button class="btnx secondary" onclick="exportCSV()">Export CSV</button>${current === "Bookings" ? MDHCRM.clearButton() : ""}</div>` +
      (followups
        ? `<div id="ops-followup-results">${MDHOps.queue(
            records.filter((record) => matchesBookingFilters(record, selected)),
            selected.staff,
          )}</div><h2>Booking follow-up register</h2>`
        : "") +
      `${current === "Bookings" ? MDHCRM.extraFilters() : ""}<section class="panel" id="results">${accountSummary(initialRows)}${current === "Bookings" ? MDHCRM.registerResults(initialRows) : table(initialRows)}</section>` + (current === "Payments & Accounts" ? MDHFinance.account(records) : "");
  } else if (current === "Customers") {
    h = renderCustomers();
  } else if (current === "Calendar") {
    h = renderCalendar();
  } else if (["Vehicles", "Drivers"].includes(current)) {
    h =
      title(current, "Transport master — demo") +
      MDHTransport.render(current, records);
  } else if (
    ["Packages", "Activities / Experiences", "Itineraries"].includes(current)
  ) {
    h =
      title(
        current,
        "Reusable catalogue and saved itinerary previews — local demo",
      ) + MDHPackages.render(current, records);
  } else if (current === "Hotels") {
    h =
      title("Hotels", "Hotel master and B2B rate management — demo") +
      MDHHotels.render();
  } else if (current === "Reports") {
    h =
      title("Reports", "All-booking overview (unfiltered) and separate filtered finance reports") +
      `<div class="tiles"><div class="tile">Booking value<strong>${money(total)}</strong></div><div class="tile">Recorded net paid<strong>${money(paid)}</strong></div><div class="tile">Outstanding<strong>${money(outstanding)}</strong></div></div><button class="btnx" onclick="exportCSV()">Export booking report</button>` + MDHFinance.reportPanel(records);
  } else if (["Document Centre", "Message Templates", "Staff & Permissions"].includes(current)) {
    h = title(current, "Local preview only") + MDHDocuments.render(current, records);
  } else if (current === "Settings") {
    h =
      title("Settings", "Prototype configuration") +
      `<div class="panel"><p>Currency: INR · Timezone: Asia/Kolkata</p><p id="booking-reset-help">Reset restores the sample bookings and removes changes to those bookings, including synthetic financial entries. The hotel catalogue and rates are kept. The transport, package, activity and sightseeing catalogues are also kept.</p><button class="btnx secondary" aria-describedby="booking-reset-help" onclick="openResetDialog()">Reset sample data</button><dialog id="booking-reset-dialog" aria-labelledby="reset-title" aria-describedby="booking-reset-help" onclose="if(this.returnValue === 'reset') resetDemo()"><form method="dialog"><h2 id="reset-title">Reset sample bookings?</h2><p>Edits and recorded finance entries will be removed. Catalogue data is kept.</p><div class="toolbar"><button class="btnx secondary" value="cancel" autofocus>Keep changes</button><button class="btnx" value="reset">Reset bookings</button></div></form></dialog></div>` + MDHDocuments.render(current, records);
  } else {
    h =
      title(current, "Module layout preview") +
      `<div class="panel"><h2>${current} workspace</h2><p class="muted">This module is reserved for the next implementation increment. No operational records or permissions are connected.</p></div>`;
  }
  $("view").innerHTML =
    '<div class="notice">Prototype · Synthetic data only · No live messages, payments or server connection</div>' +
    h;
  MDHFinance.onRender();
  MDHDocuments.onRender();
}
function subset() {
  return records.filter((record) =>
    current === "Follow-ups"
      ? !!record.follow
      : current === "Payments & Accounts"
        ? balance(record) !== 0
        : true,
  );
}
let followupFilters = { query: "", status: "", type: "", staff: "" };
function matchesBookingFilters(record, { query, status, type }) {
  const dates = tripDates(record);
  return [record.name, record.id, record.reference, record.phone, dates.start, dates.end]
    .join(" ")
    .toLowerCase()
    .includes(query.trim().toLowerCase()) &&
    (!status || record.status === status) &&
    (!type || record.type === type);
}
function visibleBookings() {
  if (current === "Bookings" && $("reg-advanced"))
    return MDHCRM.filterRows(subset());
  if (current === "Follow-ups")
    return MDHOps.followupBookings(subset(), followupFilters.staff)
      .filter((record) => matchesBookingFilters(record, followupFilters));
  const filters = {
    query: $("search")?.value.trim().toLowerCase() || "",
    status: $("status")?.value || "",
    type: $("type")?.value || "",
  };
  return subset().filter((record) => matchesBookingFilters(record, filters));
}
function filter() {
  if (current === "Bookings" && $("reg-advanced")) {
    MDHCRM.refreshRegister();
    return;
  }
  if (current === "Follow-ups") {
    followupFilters = {
      query: $("search").value,
      status: $("status").value,
      type: $("type").value,
      staff: $("ops-queue-staff").value,
    };
    $("ops-followup-results").innerHTML = MDHOps.queue(
      records.filter((record) => matchesBookingFilters(record, followupFilters)),
      followupFilters.staff,
    );
  }
  const rows = visibleBookings();
  $("results").innerHTML = accountSummary(rows) + table(rows);
}
function shift(amount) {
  month.setUTCMonth(month.getUTCMonth() + amount);
  render();
  $("view")
    .querySelector(
      amount < 0
        ? '[aria-label="Previous month"]'
        : '[aria-label="Next month"]',
    )
    .focus();
}
function exportCSV() {
  const keys = [
    "id",
    "reference",
    "name",
    "type",
    "start",
    "end",
    "total",
    "paid",
    "status",
  ];
  if (current === "Follow-ups") keys.push("follow");
  if (current === "Bookings")
    keys.push("source", "consultant", "bookingDate", "pax", "balance");
  const rows = current === "Reports" ? records : visibleBookings();
  const cell = (value) => {
    const text = String(value ?? "").replace(/^(?:[\t\r\n]|\s*[=+@-])/, "'$&");
    return '"' + text.replace(/"/g, '""') + '"';
  };
  const csv = [
    keys.join(","),
    ...rows.map((record) => {
      const exportRow = {
        ...record,
        ...tripDates(record),
        bookingDate: MDHCRM.bookingDate(record),
        pax: Number(record.adults || 0) + Number(record.kids || 0),
        balance: (balance(record) / 100).toFixed(2),
      };
      return keys
        .map((key) =>
          key === "balance" ? '"' + exportRow[key] + '"' : cell(exportRow[key]),
        )
        .join(",");
    }),
  ].join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "mdh-demo.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function openResetDialog() {
  const dialog = $("booking-reset-dialog");
  dialog.returnValue = "";
  dialog.showModal();
}
async function resetDemo() {
  if (await persist(() => seed, true)) {
    render();
    focusHeading();
    toast("Sample data restored");
  }
}
function field(k, label, type = "text", value = "", extra = "") {
  return `<label>${label}<input name="${k}" type="${type}" value="${esc(value)}" ${extra}></label>`;
}
function select(k, label, opts, v) {
  return `<label>${label}<span class="select-control"><select name="${k}">${opts.map((o) => `<option value="${esc(o)}" ${o === v ? "selected" : ""}>${o ? esc(o) : "Select source"}</option>`).join("")}</select></span></label>`;
}
function section(t, body, id = "") {
  const sectionId = id || "booking-section-" + t.slice(0, 2);
  return `<details open id="${sectionId}"><summary>${t.slice(5)}</summary><div class="fields">${body}</div></details>`;
}
function edit(id) {
  if (!canLeave()) return;
  MDHCRM.beginEdit(id);
  dirty = false;
  current = "Bookings";
  setNavigation(false);
  nav();
  $("crumb").textContent = "Booking editor";
  let r = records.find((x) => x.id === id) || {
    type: types[0],
    adults: 2,
    kids: 0,
    status: "Inquiry",
    total: 0,
    paid: 0,
  };
  let f = (k, l, t = "text", e = "") => field(k, l, t, r[k], e);
  $("view").innerHTML =
    title(
      id ? "Edit " + r.reference : "New booking",
      r.status === "Draft" ? "Draft booking" : "Local demo booking",
    ) +
    `<form id="booking" class="panel" novalidate><nav class="booking-section-nav" aria-label="Booking sections"></nav><p id="form-feedback" class="form-feedback" role="alert" tabindex="-1" hidden></p>${section("01 · Customer information", f("name", "Customer name", "text", "required") + f("phone", "Mobile", "tel", "required") + f("whatsapp", "WhatsApp", "tel") + f("email", "Email", "email") + f("country", "Country") + select("source", "Booking source", ["", "WhatsApp", "Website", "Phone", "Instagram", "TripAdvisor", "Walk-in", "Referral", "Other"], r.source) + f("consultant", "Consultant"))}${section("02 · Booking type and passengers", select("type", "Booking type", types, r.type) + f("adults", "Adults", "number", 'min="1" required') + f("kids", "Children", "number", 'min="0" required') + f("ages", "Child ages (comma separated)"))}${serviceOptions()}${section("03 · Travel details", f("start", "Pickup / travel date", "date") + f("end", "Drop / end date", "date") + f("pickup", "Pickup location") + f("drop", "Drop location") + f("route", "Route notes"), "travel")}${section("04 · Cab and transport", select("vehicle", "Vehicle category", ["Unallocated", "Sedan", "Ertiga", "Innova", "Innova Crysta", "Tempo Traveller"], r.vehicle) + f("driver", "Driver") + f("km", "Allowed km", "number", 'min="0"') + f("cabCharge", "Cab charge (₹)", "number", 'min="0" max="9999999999.99" step="0.01"'), "cab")}${section("05 · Hotel and accommodation", f("hotel", "Hotel / property") + f("checkin", "Check-in", "date") + f("checkout", "Check-out", "date") + f("rooms", "Rooms", "number", 'min="1"') + f("meal", "Meal plan"), "hotel")}${section("06 · Activities", f("activity", "Activity / experience") + f("activitydate", "Event date and time", "datetime-local"), "activity")}${section("07 · Itinerary", `<label>Day-wise plan<textarea name="itinerary" rows="4">${esc(r.itinerary)}</textarea></label><label class="check-option"><input type="checkbox" name="itineraryPending" ${r.itineraryPending ? "checked" : ""}> Itinerary pending</label>`, "itinerary")}${section("08 · Pricing and payments", select("mode", "Pricing mode", ["Package", "Itemized"], r.mode) + f("total", "Customer booking amount (₹)", "number", 'min="0" max="9999999999.99" step="0.01" required') + f("paid", "Net paid (₹)", "number", 'min="0" max="9999999999.99" step="0.01" required') + '<div>Balance / credit<h2 id="balance"></h2></div>')}${section("09 · Status and follow-up", select("status", "Status", r.status === "Draft" ? ["Draft", ...statuses] : statuses, r.status) + f("follow", "Next follow-up", "date") + select("followState", "Follow-up state", ["Pending", "Completed", "Snoozed", "Cancelled"], r.followState || "Pending") + f("followSnooze", "Follow-up snooze until", "date") + f("paymentDue", "Explicit payment due date", "date") + f("reason", "Cancellation / lost reason") + f("cancellationDate", "Cancellation date", "date"))}${section("10 · Reminders and communication", f("reminder", "Reminder date", "date") + select("reminderState", "Reminder state", ["Pending", "Completed", "Snoozed", "Cancelled"], r.reminderState || "Pending") + f("reminderSnooze", "Reminder snooze until", "date") + "<p>Live WhatsApp and email are disabled in this prototype.</p>")}${section("11 · Notes", `<label>Customer requests<textarea name="notes">${esc(r.notes)}</textarea></label><label>Internal notes<textarea name="internal">${esc(r.internal)}</textarea></label>`)}<div class="toolbar booking-actions"><span class="booking-change-state" role="status" hidden>Unsaved changes</span><button class="btnx" type="submit">Save booking</button><button class="btnx secondary" type="button" id="save-draft">Save draft</button><button class="btnx secondary" type="button" onclick="MDHCRM.finishEdit()">Cancel</button></div></form>`;
  if (r.finance) {
    const paidInput = $("booking").elements.paid;
    paidInput.readOnly = true;
    paidInput.closest("label").append(" · Ledger-managed; use Payments & Accounts.");
  }
  MDHAdvanced.mount($("booking"), r);
  bindEditor(r, id);
  MDHAdvanced.refresh();
  focusHeading();
}
const serviceSections = {
  travel: "Travel details",
  cab: "Cab and transport",
  hotel: "Hotel and accommodation",
  activity: "Activities",
  itinerary: "Itinerary",
};
const serviceDefaults = {
  "Cab Only": ["travel", "cab"],
  "Hotel Only": ["hotel"],
  "Tour Package": ["travel", "cab", "hotel", "activity", "itinerary"],
  "Full Kerala Package": ["travel", "cab", "hotel", "activity", "itinerary"],
  "Activity / Experience": ["activity"],
  "Custom Package": ["travel"],
};
const confirmationStatuses = [
  "Confirmed",
  "Advance paid",
  "On trip",
  "Completed",
];
const confirmationServices = {
  "Cab Only": ["travel", "cab"],
  "Hotel Only": ["hotel"],
  "Activity / Experience": ["activity"],
  "Tour Package": ["travel", "itinerary"],
  "Full Kerala Package": ["travel", "itinerary"],
};
function requiredFields(form) {
  const { type, status, itineraryPending } = form.elements;
  const required = {
    name: "Enter the customer name.",
    phone: "Enter the customer mobile number.",
    type: "Choose a booking type.",
    adults: "Enter the adult count.",
    kids: "Enter the child count (0 if none).",
    total: "Enter the customer booking amount.",
    paid: "Enter the demo amount paid (0 if none).",
  };
  if (confirmationStatuses.includes(status.value)) {
    if (type.value === "Cab Only")
      Object.assign(required, {
        ...(MDHAdvanced.hasCabStart()
          ? {}
          : { start: "Enter the pickup or service date." }),
        ...(MDHAdvanced.usesChargeLines()
          ? {}
          : { cabCharge: "Enter the cab charge." }),
      });
    if (type.value === "Hotel Only" && MDHAdvanced.needsLegacyFields("hotel"))
      Object.assign(required, {
        hotel: "Enter the hotel or property.",
        checkin: "Enter the check-in date.",
        checkout: "Enter the check-out date.",
      });
    if (
      type.value === "Activity / Experience" &&
      MDHAdvanced.needsLegacyFields("activity")
    )
      Object.assign(required, {
        activity: "Enter the activity.",
        activitydate: "Enter the event date and time.",
      });
    if (["Tour Package", "Full Kerala Package"].includes(type.value)) {
      Object.assign(required, {
        start: "Enter the travel start date.",
        end: "Enter the travel end date.",
      });
      if (!itineraryPending.checked && !MDHAdvanced.hasItinerary())
        required.itinerary = "Enter the itinerary or mark it pending.";
    }
  }
  if (["Cancelled", "Lost"].includes(status.value))
    required.reason = "Enter the cancellation or lost booking reason.";
  if (status.value === "Cancelled")
    required.cancellationDate = "Enter the cancellation date.";
  return required;
}
function updateRequirements(form) {
  const { type, status, cancellationDate } = form.elements;
  const neededServices = confirmationStatuses.includes(status.value)
    ? confirmationServices[type.value] || []
    : [];
  const selected = selectedServices(form);
  if (neededServices.some((key) => !selected.includes(key)))
    showServices(form, [...selected, ...neededServices]);
  for (const control of form.querySelectorAll("[data-service]")) {
    control.disabled = neededServices.includes(control.dataset.service);
  }
  cancellationDate.closest("label").hidden = status.value !== "Cancelled";
  const required = requiredFields(form);
  for (const control of form.querySelectorAll("[name]")) {
    const label = control.closest("label");
    let marker = label.querySelector(".required-mark");
    if (!marker) {
      marker = document.createElement("span");
      marker.className = "required-mark";
      marker.setAttribute("aria-hidden", "true");
      marker.textContent = " *";
      const group = control.closest(".select-control") || control;
      group.before(marker);
    }
    control.required = Object.hasOwn(required, control.name);
    marker.hidden = !control.required;
  }
}
function serviceOptions() {
  const options = Object.entries(serviceSections).map(
    ([key, label]) =>
      '<label><input type="checkbox" data-service="' +
      key +
      '"> ' +
      esc(label) +
      "</label>",
  );
  return (
    '<fieldset class="service-options"><legend>Service sections</legend>' +
    options.join("") +
    '</fieldset><p id="booking-type-note" class="form-feedback" role="status" hidden></p>'
  );
}
function selectedServices(form) {
  return [...form.querySelectorAll("[data-service]:checked")].map(
    (input) => input.dataset.service,
  );
}
function showServices(form, selected) {
  for (const input of form.querySelectorAll("[data-service]")) {
    const section = $(input.dataset.service);
    const visible = selected.includes(input.dataset.service);
    input.checked = visible;
    if (visible && section.hidden) section.open = true;
    section.hidden = !visible;
  }
}
function containsData(section) {
  if (MDHAdvanced.hasData(section.id)) return true;
  return [...section.querySelectorAll("[name]")].some((input) =>
    input.type === "checkbox"
      ? input.checked
      : input.value.trim() && input.value !== "Unallocated",
  );
}
function serviceNotice(message) {
  $("booking-type-note").textContent = message;
  $("booking-type-note").hidden = !message;
}
function markBookingDirty() {
  dirty = true;
  const indicator = $("booking")?.querySelector(".booking-change-state");
  if (indicator) indicator.hidden = false;
}
function focusBookingField(control) {
  if (!control) return;
  for (let node = control.parentElement; node; node = node.parentElement) {
    if (node.matches("details")) node.open = true;
  }
  control.focus({ preventScroll: true });
  control.scrollIntoView({ block: "center", behavior: "instant" });
}
function setupBookingNavigation(form) {
  const nav = form.querySelector(".booking-section-nav");
  const actions = form.querySelector(".booking-actions");
  const sections = [...form.querySelectorAll(":scope > details")];
  const jump = (id) => {
    const section = $(id);
    if (!section || section.hidden) return;
    section.open = true;
    focusBookingField(section.querySelector("summary"));
  };
  form.addEventListener("focusin", (event) => {
    const target = event.target;
    if (nav.contains(target) || actions.contains(target)) return;
    const field = target.getBoundingClientRect();
    const upper = Math.max(nav.getBoundingClientRect().bottom, document.querySelector("header").getBoundingClientRect().bottom);
    const lower = actions.getBoundingClientRect().top;
    if (field.top < upper || field.bottom > lower)
      target.scrollIntoView({ block: "center", behavior: "instant" });
  });
  const refresh = () => {
    const visible = sections.filter((section) => !section.hidden);
    const entries = visible.map((section) => [section.id, section.firstElementChild.textContent]);
    nav.innerHTML =
      '<div class="booking-section-links">' +
      entries.map(([id, label]) => `<button type="button" data-booking-jump="${id}">${esc(label)}</button>`).join("") +
      '</div><label class="booking-section-picker">Jump to section <span class="select-control"><select><option value="">Choose a section</option>' +
      entries.map(([id, label]) => `<option value="${id}">${esc(label)}</option>`).join("") +
      '</select></span></label>';
  };
  refresh();
  form.addEventListener("change", (event) => {
    if (event.target === form.elements.type || event.target.dataset.service) refresh();
  });
  nav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-booking-jump]");
    if (button) jump(button.dataset.bookingJump);
  });
  nav.addEventListener("change", (event) => {
    const id = event.target.value;
    event.target.value = "";
    jump(id);
  });
  // Disconnect when the editor is replaced so later pages retain no listener.
  const sizes = new ResizeObserver(() => {
    form.style.setProperty("--booking-nav-height", nav.offsetHeight + "px");
    form.style.setProperty("--booking-actions-height", actions.offsetHeight + "px");
  });
  [nav, actions].forEach((element) => sizes.observe(element));
  const view = new MutationObserver(() => {
    if (form.isConnected) return;
    sizes.disconnect();
    view.disconnect();
  });
  view.observe($("view"), { childList: true });
}
function bindEditor(record, id) {
  const form = $("booking");
  const type = form.elements.type;
  showServices(
    form,
    Array.isArray(record.services)
      ? record.services
      : serviceDefaults[type.value],
  );
  updateRequirements(form);
  type.addEventListener("change", () => {
    const next = serviceDefaults[type.value];
    const retained = selectedServices(form).some(
      (key) => !next.includes(key) && containsData($(key)),
    );
    showServices(form, next);
    updateRequirements(form);
    clearValidation(form);
    serviceNotice(
      retained
        ? "Some sections are hidden for this booking type. Their entries are kept and available under Service sections."
        : "",
    );
  });
  form.addEventListener("change", (event) => {
    const { name } = event.target;
    if (["status", "itineraryPending"].includes(name)) {
      updateRequirements(form);
      clearValidation(form);
    }
    const key = event.target.dataset.service;
    if (key) {
      showServices(form, selectedServices(form));
      updateRequirements(form);
      clearValidation(form);
      serviceNotice(
        !event.target.checked && containsData($(key))
          ? "Entries in the hidden section are kept."
          : "",
      );
    }
  });
  form.addEventListener("input", (event) => {
    markBookingDirty();
    clearFieldError(event.target);
    if (["total", "paid"].includes(event.target.name)) calc(form);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    save(form, id, false);
  });
  $("save-draft").addEventListener("click", () => save(form, id, true));
  setupBookingNavigation(form);
  calc(form);
}
function calc(form) {
  $("balance").textContent = balanceText(
    paise(form.elements.total.value) - paise(form.elements.paid.value),
  );
}
function feedback(message) {
  const element = $("form-feedback");
  element.textContent = message;
  element.hidden = !message;
}
function clearFieldError(control) {
  if (control.getAttribute("aria-invalid") !== "true") return;
  $(control.getAttribute("aria-describedby"))?.remove();
  control.removeAttribute("aria-invalid");
  control.removeAttribute("aria-describedby");
  if (!$("booking").querySelector('[aria-invalid="true"]')) feedback("");
}
function clearValidation(form) {
  for (const control of form.querySelectorAll('[aria-invalid="true"]'))
    clearFieldError(control);
  feedback("");
}
function validation(form, record) {
  const errors = new Map();
  const flag = (key, message) => {
    if (!errors.has(key)) errors.set(key, message);
  };
  const required = requiredFields(form);
  for (const field of form.querySelectorAll("[name]")) {
    if (field.closest("[hidden]")) continue;
    if (
      Object.hasOwn(required, field.name) &&
      !record[field.name] &&
      !field.validity.badInput
    ) {
      flag(field.name, required[field.name]);
    } else if (!field.validity.valid) {
      flag(field.name, field.validationMessage);
    }
  }
  if (record.status === "Draft")
    flag("status", "Choose a booking status to finish this draft.");
  if (
    record.start &&
    record.end &&
    record.end < record.start &&
    !record.dateOverrideReason?.trim() &&
    record.services.includes("travel")
  ) {
    flag("end", "The end date cannot precede the start date.");
  }
  if (
    record.checkin &&
    record.checkout &&
    record.checkout <= record.checkin &&
    record.services.includes("hotel")
  ) {
    flag("checkout", "Check-out must be after check-in.");
  }
  if (!errors.size) return true;
  feedback("Review the highlighted fields.");
  for (const [key, message] of errors) {
    const field = form.elements.namedItem(key);
    const error = document.createElement("span");
    error.className = "field-error";
    error.id = "error-" + key;
    error.textContent = message;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", error.id);
    (field.closest(".select-control") || field).after(error);
    const section = field.closest("details");
    if (section) section.open = true;
  }
  focusBookingField(form.querySelector('[aria-invalid="true"]'));
  return false;
}
function newDemoId() {
  if (crypto.randomUUID) return "DEMO-" + crypto.randomUUID();
  // The LAN HTTP origin can use getRandomValues but cannot use randomUUID.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return (
    "DEMO-" +
    [
      hex.slice(0, 8),
      hex.slice(8, 12),
      hex.slice(12, 16),
      hex.slice(16, 20),
      hex.slice(20),
    ].join("-")
  );
}
async function save(form, id, draft) {
  if (form.dataset.saving) return;
  updateRequirements(form);
  clearValidation(form);
  const record = Object.fromEntries(
    [...new FormData(form)].map(([key, value]) => [key, value.trim()]),
  );
  if (!draft) {
    for (const [key, label] of [
      ["follow", "follow-up"],
      ["reminder", "reminder"],
    ]) {
      if (record[key + "State"] !== "Snoozed") continue;
      const missing = [key, key + "Snooze"].find(
        (name) => !MDHOps.date(record[name]),
      );
      if (missing) {
        feedback(
          "Enter the original and snooze dates for the " + label + " task.",
        );
        const control = form.elements[missing];
        control.closest("details").open = true;
        focusBookingField(control);
        return;
      }
    }
    if (record.paymentDue && !MDHOps.date(record.paymentDue)) {
      feedback("Enter a valid explicit payment due date.");
      const control = form.elements.paymentDue;
      control.closest("details").open = true;
      focusBookingField(control);
      return;
    }
  }
  record.services = selectedServices(form);
  record.itineraryPending = form.elements.itineraryPending.checked;
  if (!draft && !validation(form, record)) return;
  MDHAdvanced.collect(record);
  if (!MDHAdvanced.validate(record, draft)) {
    MDHAdvanced.refresh();
    return;
  }
  const invalidNumber = [
    ...form.querySelectorAll('input[type="number"][name]'),
  ].find((field) => !field.closest("[hidden]") && field.validity.badInput);
  if (invalidNumber) {
    const section = invalidNumber.closest("details");
    if (section && !section.hidden) section.open = true;
    feedback("Correct the invalid number before saving.");
    focusBookingField(section?.hidden ? $("form-feedback") : invalidNumber);
    return;
  }
  record.id = id || newDemoId();
  if (!id) record.bookingDate = today();
  record.total = paise(record.total) / 100;
  record.paid = paise(record.paid) / 100;
  record.adults = Number(record.adults || 0);
  record.kids = Number(record.kids || 0);
  if (draft) record.status = "Draft";
  const original = id && records.find((saved) => saved.id === id);
  form.dataset.saving = "true";
  let assignmentConflict = false;
  const saved = await persist((latest) => {
    if (
      !draft &&
      record.services.includes("cab") &&
      !MDHAdvanced.validate(record, false, latest)
    ) {
      assignmentConflict = true;
      MDHAdvanced.refresh();
      const error = new Error(
        "Review the current booking warnings before saving again.",
      );
      error.name = "RecordConflict";
      throw error;
    }
    if (!id) return [...latest, record];
    const current = latest.find((row) => row.id === id);
    if (!current || JSON.stringify(current) !== JSON.stringify(original)) {
      const error = new Error(
        "This booking changed in another tab. Your edits are still open. Review the latest booking before saving again.",
      );
      error.name = "RecordConflict";
      throw error;
    }
    if (current.finance && record.paid !== MDHFinance.project(current) / 100) {
      const error = new Error("The amount paid is managed by the ledger. Use Payments & Accounts.");
      error.name = "RecordConflict";
      throw error;
    }
    return latest.map((row) =>
      row.id === id ? { ...row, ...record, reference: row.reference } : row,
    );
  });
  delete form.dataset.saving;
  if (!saved) {
    if (assignmentConflict) return;
    feedback("Changes are still open. Demo data was not saved.");
    $("form-feedback").focus();
    return;
  }
  dirty = false;
  MDHCRM.finishEdit(record.id);
  toast(draft ? "Demo draft saved" : "Demo booking saved");
}
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
MDHCRM.bind();
MDHHotels.bind();
MDHTransport.bind();
MDHPackages.bind();
MDHOps.bind();
MDHFinance.bind();
MDHDocuments.bind();
render();

/* MDH Phase 01E candidate. Local synthetic editor only; no API calls. */
const MDHAdvanced = (() => {
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const id = () => newDemoId().slice(5);
  const schemas = {
    hotel: [
      ["property", "Property"],
      ["destination", "Destination"],
      ["category", "Hotel category"],
      ["checkin", "Check-in", "date"],
      ["checkout", "Check-out", "date"],
      ["roomType", "Room type"],
      ["rooms", "Room count", "number", "1"],
      ["extraBeds", "Extra beds", "number", "0"],
      ["meal", "Meal plan"],
      ["includedInPackage", "Included in package", ["No", "Yes"]],
      ["supplierCost", "Private supplier cost (₹)", "money"],
      ["notes", "Allocation notes"],
      [
        "status",
        "Allocation status",
        ["requested", "tentative", "confirmed", "cancelled"],
      ],
    ],
    cab: [
      [
        "category",
        "Vehicle category",
        [
          "",
          "Unallocated",
          "Sedan",
          "Ertiga",
          "Innova",
          "Innova Crysta",
          "Tempo Traveller",
        ],
      ],
      ["vehicle", "Vehicle (manual reference)"],
      ["driver", "Driver (manual reference)"],
      ["start", "Leg start", "datetime-local"],
      ["end", "Leg end", "datetime-local"],
      ["pickup", "Pickup"],
      ["drop", "Drop"],
      ["km", "Allowed km", "number", "0"],
      ["extraKmRate", "Extra km rate (₹)", "money"],
      ["inclusions", "Inclusions"],
      ["exclusions", "Exclusions"],
      ["notes", "Operating notes"],
      ["includedInPackage", "Included in package", ["No", "Yes"]],
      ["fleet", "Demo fleet vehicle", ["", "Trial Sedan", "Trial Innova"]],
      ["registration", "Vehicle registration", "readonly"],
      [
        "driverChoice",
        "Demo fleet driver",
        ["", "Demo Driver A", "Demo Driver B"],
      ],
      ["driverMobile", "Driver mobile", "readonly"],
      [
        "status",
        "Assignment status",
        ["", "requested", "tentative", "confirmed", "cancelled"],
      ],
      ["passengerCount", "Passengers on this leg (optional)", "number", "1"],
      ["driverAllowance", "Private driver allowance reference (₹)", "money"],
      ["permitCost", "Private permit reference (₹)", "money"],
      ["tollParking", "Private toll / parking reference (₹)", "money"],
      ["transportCost", "Private total supplier estimate (₹)", "money"],
      ["transportCostReason", "Private estimate reason"],
      ["conflictReason", "Conflict decision reason (demo)"],
    ],
    activity: [
      ["name", "Activity / experience"],
      ["date", "Event date and time", "datetime-local"],
      ["location", "Location"],
      ["participants", "Participants", "number", "1"],
      ["includedInPackage", "Included in package", ["No", "Yes"]],
      ["notes", "Notes"],
    ],
    itinerary: [
      ["date", "Day date", "date"],
      ["title", "Day title"],
      ["origin", "Start destination"],
      ["destination", "End destination"],
      ["vehicle", "Vehicle reference"],
      ["driver", "Driver reference"],
      ["hotel", "Overnight hotel reference"],
      ["description", "Customer description", "textarea"],
      ["internal", "Private operations note", "textarea"],
      ["overrideReason", "Outside travel dates reason"],
    ],
    stop: [
      ["name", "Stop / activity"],
      ["time", "Suggested time", "time"],
    ],
    charges: [
      [
        "type",
        "Charge type",
        [
          "Package",
          "Cab",
          "Hotel",
          "Activity",
          "Transfer",
          "Package Add-on",
          "Other",
        ],
      ],
      ["description", "Description"],
      ["quantity", "Quantity", "quantity"],
      ["unitPrice", "Unit price (₹)", "money"],
      [
        "service",
        "Applicable service",
        ["Shared", "cab", "hotel", "activity", "travel", "itinerary"],
      ],
      ["allocationId", "Linked allocation", "allocation"],
    ],
  };
  const labels = {
    hotel: "hotel allocation",
    cab: "vehicle leg",
    activity: "activity",
    itinerary: "itinerary day",
    charges: "charge line",
    stop: "stop",
  };
  let form, state;
  const make = (key) => ({
    id: id(),
    ...Object.fromEntries(
      schemas[key].map(([k, , t]) => [k, Array.isArray(t) ? t[0] : ""]),
    ),
    ...(key === "itinerary" ? { stops: [] } : {}),
  });
  const list = (key) => state[key];
  const serviceKeys = ["hotel", "cab", "activity"];
  const legacyFields = {
    hotel: {
      property: "hotel",
      checkin: "checkin",
      checkout: "checkout",
      rooms: "rooms",
      meal: "meal",
    },
    cab: { category: "vehicle", driver: "driver", km: "km" },
    activity: { name: "activity", date: "activitydate" },
  };
  const legacyExtras = {
    hotel: {
      destination: "hotelDestination",
      category: "hotelCategory",
      roomType: "roomType",
      extraBeds: "extraBeds",
      supplierCost: "supplierCost",
      notes: "hotelNotes",
      status: "hotelStatus",
    },
    cab: {
      vehicle: "vehicleReference",
      extraKmRate: "extraKmRate",
      inclusions: "cabInclusions",
      exclusions: "cabExclusions",
      notes: "cabNotes",
    },
    activity: {
      location: "activityLocation",
      participants: "activityParticipants",
    },
  };
  function normalizeRows(key, rows) {
    const seen = new Set();
    return (Array.isArray(rows) ? rows : [])
      .filter((row) => row && typeof row === "object" && !Array.isArray(row))
      .map((row, index) => {
        let keyId =
          typeof row.id === "string" && row.id
            ? row.id
            : "legacy-" + key + "-" + index;
        while (seen.has(keyId)) keyId += "-copy";
        seen.add(keyId);
        const normalized = { ...row, id: keyId };
        for (const [name, , type] of schemas[key]) {
          normalized[name] =
            typeof row[name] === "number" || typeof row[name] === "string"
              ? String(row[name])
              : Array.isArray(type)
                ? type[0]
                : "";
        }
        if (key === "itinerary")
          normalized.stops = normalizeRows("stop", row.stops);
        return normalized;
      });
  }
  function serviceCollections(record) {
    const a = record.advanced ?? {};
    return Object.fromEntries(
      serviceKeys.map((key) => {
        const existing = Array.isArray(a[key]) ? a[key] : [];
        if (a.version === 2) return [key, normalizeRows(key, existing)];
        const primary = { id: "legacy-" + key + "-primary" };
        for (const [target, source] of Object.entries(legacyFields[key]))
          primary[target] = record[source];
        for (const [target, source] of Object.entries(legacyExtras[key]))
          primary[target] = a.scalars?.[source];
        if (key === "cab" && primary.category === "Unallocated")
          primary.category = "";
        if (
          key === "activity" &&
          primary.name &&
          !primary.participants &&
          Number(record.adults) > 0
        ) {
          primary.participants = String(
            Number(record.adults) + Number(record.kids || 0),
          );
        }
        const hasLegacy = Object.entries(primary).some(
          ([field, value]) =>
            !["id", "status"].includes(field) && String(value ?? "").trim(),
        );
        return [
          key,
          normalizeRows(key, hasLegacy ? [primary, ...existing] : existing),
        ];
      }),
    );
  }
  function rowPopulated(key, row) {
    return schemas[key].some(
      ([field, , type]) =>
        !["status", "registration", "driverMobile"].includes(field) &&
        String(row[field] ?? "").trim() &&
        !(
          Array.isArray(type) &&
          row[field] === type[0] &&
          field !== "category"
        ),
    );
  }

  function fieldMarkup(key, label, type, min, value, alias) {
    const attr = `data-advanced-field="${key}"`;
    const named = alias ? ' name="' + alias + '"' : "";
    const bind = attr + named;
    if (type === "readonly")
      return (
        "<label>" +
        label +
        "<input " +
        bind +
        ' value="' +
        esc(value) +
        '" readonly></label>'
      );
    if (type === "allocation")
      return (
        "<label>" +
        label +
        '<span class="select-control"><select ' +
        bind +
        "></select></span></label>"
      );
    if (Array.isArray(type))
      return `<label>${label}<span class="select-control"><select ${bind}>${type.map((v) => `<option value="${esc(v)}" ${v === value ? "selected" : ""}>${esc(v || "Select")}</option>`).join("")}</select></span></label>`;
    if (type === "textarea")
      return `<label>${label}<textarea ${bind} rows="2">${esc(value)}</textarea></label>`;
    const numeric = ["money", "quantity", "number"].includes(type);
    return `<label>${label}<input ${bind} type="${numeric ? "number" : type || "text"}" value="${esc(value)}" ${numeric ? `min="${min || 0}" step="${type === "number" ? "1" : "0.01"}" max="${type === "quantity" ? "99999.99" : type === "number" ? "999999" : "9999999999.99"}"` : ""}></label>`;
  }
  function rowMarkup(key, row, index, parent = "") {
    const buttons = (action, text, disabled = false) =>
      `<button type="button" class="btnx secondary" data-advanced-action="${action}" ${disabled ? "disabled" : ""}>${text}</button>`;
    return `<article class="advanced-row" data-advanced-kind="${key}" data-row-id="${esc(row.id)}" ${parent ? `data-parent-id="${esc(parent)}"` : ""}><div class="advanced-row-heading"><strong>${MDHPresentation.label(labels[key])} ${index + 1}</strong><div class="advanced-actions">${buttons("up", "Move up", index === 0)}${buttons("down", "Move down")}${buttons("remove", "Remove")}</div></div><div class="fields">${schemas[
      key
    ]
      .map(([k, l, t, m]) => {
        if (key === "cab" && ["fleet", "driverChoice"].includes(k))
          return `<label>${l}<span class="select-control"><select data-advanced-field="${k}">${MDHTransport.options(
            k,
            row,
          )
            .map(
              ([v, label]) =>
                `<option value="${esc(v)}" ${v === row[k] ? "selected" : ""}>${esc(label)}</option>`,
            )
            .join("")}</select></span></label>`;
        return fieldMarkup(
          k,
          l,
          key === "cab" && k === "category" ? MDHTransport.categories(row) : t,
          m,
          row[k],
          index === 0 ? legacyFields[key]?.[k] : null,
        );
      })
      .join(
        "",
      )}</div>${key === "activity" ? MDHPackages.activityPicker(row) : ""}${key === "itinerary" ? MDHPackages.placePicker(row) : ""}${key === "hotel" ? '<p class="muted advanced-computed" data-nights></p><p data-hotel-snapshot role="status" hidden></p>' + MDHHotels.allocationMarkup(row) : ""}${key === "cab" ? MDHTransport.allocationMarkup() : ""}${key === "charges" ? '<p class="muted advanced-computed" data-line-total></p>' : ""}${key === "itinerary" ? `<div class="advanced-stops">${row.stops.map((s, i) => rowMarkup("stop", s, i, row.id)).join("")}</div>${buttons("add-stop", "+ Add stop")}` : ""}</article>`;
  }
  function renderList(key) {
    const target = form.querySelector(`[data-advanced-list="${key}"]`);
    target.innerHTML = list(key)
      .map((r, i) => rowMarkup(key, r, i))
      .join("");
    for (const row of target.querySelectorAll(".advanced-row")) {
      const siblings = [...row.parentElement.children].filter((x) =>
        x.classList.contains("advanced-row"),
      );
      row.querySelector('[data-advanced-action="down"]').disabled =
        siblings.indexOf(row) === siblings.length - 1;
      if (row.dataset.advancedKind === "charges") {
        const r = getRow(row).row;
        const control = row.querySelector("[data-advanced-field=service]");
        control.value = chargeService(r);
        control.disabled = ["Package", "Cab", "Hotel", "Activity"].includes(
          r.type,
        );
      }
    }
    refresh();
  }
  function getRow(el) {
    const container = el.closest("[data-row-id]");
    if (!container) return null;
    const key = container.dataset.advancedKind;
    const rows =
      key === "stop"
        ? state.itinerary.find((x) => x.id === container.dataset.parentId).stops
        : list(key);
    return {
      container,
      key,
      rows,
      row: rows.find((x) => x.id === container.dataset.rowId),
    };
  }
  function createBlock(key, subtitle) {
    const box = document.createElement("div");
    box.className = "advanced-block";
    box.innerHTML = `<div class="advanced-row-heading"><div><strong>${key === "charges" ? "Customer charge lines" : key === "itinerary" ? "Structured itinerary days" : key === "activity" ? "Activities" : MDHPresentation.label(labels[key]) + "s"}</strong><p class="muted">${subtitle}</p></div><button type="button" class="btnx secondary" data-add-advanced="${key}">+ Add ${labels[key]}</button></div><div data-advanced-list="${key}"></div>`;
    return box;
  }
  const cents = (v) => {
    const m = String(v ?? "")
      .trim()
      .match(/^(\d{1,10})(?:\.(\d{1,2}))?$/);
    if (!m) return null;
    return Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0"));
  };
  function lineTotal(row) {
    const q = cents(row.quantity),
      p = cents(row.unitPrice);
    if (q === null || p === null || q <= 0) return null;
    const value = (BigInt(q) * BigInt(p) + 50n) / 100n;
    return value > 999999999999n ? null : Number(value);
  }
  function chargeService(row) {
    return (
      { Package: "Shared", Cab: "cab", Hotel: "hotel", Activity: "activity" }[
        row.type
      ] || row.service
    );
  }
  function chargeAllocation(row) {
    return state[chargeService(row)]?.find?.(
      (item) => item.id === row.allocationId,
    );
  }
  function syncChargeLinks() {
    for (const control of form.querySelectorAll(
      '[data-advanced-field="allocationId"]',
    )) {
      const { row } = getRow(control);
      const service = chargeService(row);
      const options = [["", "No allocation link"]];
      if (serviceKeys.includes(service)) {
        for (const [index, item] of state[service].entries()) {
          if (rowPopulated(service, item))
            options.push([
              item.id,
              (item.property || item.category || item.name || labels[service]) +
                " " +
                (index + 1),
            ]);
        }
      }
      if (
        row.allocationId &&
        !options.some(([key]) => key === row.allocationId)
      )
        options.push([row.allocationId, "Unavailable allocation"]);
      const html = options
        .map(
          ([key, label]) =>
            '<option value="' + esc(key) + '">' + esc(label) + "</option>",
        )
        .join("");
      if (control.dataset.options !== html) {
        control.innerHTML = html;
        control.dataset.options = html;
      }
      control.value = row.allocationId;
      control.disabled = !serviceKeys.includes(service) && !row.allocationId;
    }
  }
  function price() {
    const active = selectedServices(form);
    const packageMode = form.elements.mode.value === "Package";
    const included = [],
      errors = [];
    const linked = new Set();
    let gross = 0,
      packageUsed = false;
    for (const row of state.charges) {
      const service = chargeService(row);
      if (service !== "Shared" && !active.includes(service)) continue;
      const amount = lineTotal(row);
      const error = (field, message) => errors.push({ row, field, message });
      if (amount === null || !row.description.trim()) {
        error(
          !row.description.trim()
            ? "description"
            : cents(row.quantity) > 0
              ? "unitPrice"
              : "quantity",
          "Complete each active charge description, quantity and unit price.",
        );
        continue;
      }
      if (row.type === "Package" && (!packageMode || packageUsed)) {
        error(
          "type",
          packageMode
            ? "Only one primary Package line is allowed."
            : "Remove the Package line in itemized mode.",
        );
        continue;
      }
      if (
        packageMode &&
        !["Package", "Package Add-on", "Other"].includes(row.type)
      ) {
        error(
          "type",
          "Use Package Add-on for separately billed services in package mode.",
        );
        continue;
      }
      if (row.linkRequired && !row.allocationId) {
        error("allocationId", "Select an allocation for the changed service.");
        continue;
      }
      if (row.allocationId) {
        const allocation = chargeAllocation(row);
        const key = service + ":" + row.allocationId;
        if (!allocation || !rowPopulated(service, allocation)) {
          error(
            "allocationId",
            "Choose a current allocation or clear the link.",
          );
          continue;
        }
        if (linked.has(key)) {
          error(
            "allocationId",
            "An allocation can be billed only once in this preview.",
          );
          continue;
        }
        if (packageMode && allocation.includedInPackage === "Yes") {
          error(
            "allocationId",
            "This allocation is already included in the package.",
          );
          continue;
        }
        linked.add(key);
      }
      gross += amount;
      if (row.type === "Package") packageUsed = true;
      included.push(row);
    }
    const discount = cents(state.discount || "0");
    if (discount === null || discount > gross)
      errors.push({
        control: "#advanced-discount",
        message: "Discount must not exceed the gross charge.",
      });
    if (packageMode && !packageUsed)
      errors.push({
        control: '[data-add-advanced="charges"]',
        message: "Add one primary Package line.",
      });
    if (!included.length)
      errors.push({
        control: '[data-add-advanced="charges"]',
        message: "Add at least one active customer charge.",
      });
    if (gross > 999999999999)
      errors.push({
        control: '[data-add-advanced="charges"]',
        message: "Gross exceeds the supported demo amount.",
      });
    return {
      gross,
      total: Math.max(0, gross - (discount ?? 0)),
      errors,
      included,
    };
  }
  function transportCandidates() {
    let latest = records;
    try {
      latest = readRecords();
    } catch {
      // The booking persistence layer protects unreadable records from writes.
    }
    return MDHTransport.candidates(latest, editingId, state.cab);
  }

  function refresh() {
    if (!form) return;
    syncChargeLinks();
    for (const el of form.querySelectorAll("[data-nights]")) {
      const r = getRow(el).row;
      const days =
        dateOnly(r.checkin) && dateOnly(r.checkout)
          ? (Date.parse(r.checkout) - Date.parse(r.checkin)) / 86400000
          : 0;
      el.textContent =
        days > 0
          ? `${days} night${days === 1 ? "" : "s"}`
          : "Enter a check-out date after check-in.";
    }
    for (const row of form.querySelectorAll('[data-advanced-kind="hotel"]'))
      MDHHotels.updateAllocation(getRow(row).row, row);
    if (state.cab && selectedServices(form).includes("cab")) {
      const others = transportCandidates();
      for (const row of form.querySelectorAll('[data-advanced-kind="cab"]'))
        MDHTransport.updateAllocation(getRow(row).row, row, others);
    }
    for (const el of form.querySelectorAll("[data-line-total]")) {
      const r = getRow(el).row;
      const p = lineTotal(r);
      el.textContent =
        (chargeService(r) !== "Shared" &&
        !selectedServices(form).includes(chargeService(r))
          ? "Inactive · excluded · "
          : r.linkRequired && !r.allocationId
            ? "Select allocation · excluded · "
            : "") + (p === null ? "Incomplete line" : money(p));
    }
    const pricing = form.querySelector("#advanced-pricing");
    if (pricing) {
      pricing.hidden = !state.useCharges;
      form.elements.total.readOnly = state.useCharges;
      const p = price();
      if (state.useCharges)
        form.elements.total.value = (p.total / 100).toFixed(2);
      form.querySelector("#advanced-gross").textContent =
        `Gross ${money(p.gross)} · ${p.errors.length ? "Check charge lines" : "Tax not configured"}`;
    }
    const passengers = form.querySelector("#advanced-passengers");
    if (passengers)
      passengers.textContent = `Total passengers: ${Number(form.elements.adults.value || 0) + Number(form.elements.kids.value || 0)}`;
    if ($("travel-days")) refreshTravelDays();
    calc(form);
  }
  function extraField(sectionEl, k, label, type = "text", extra = "") {
    sectionEl
      .querySelector(".fields")
      .insertAdjacentHTML(
        "beforeend",
        field(k, label, type, state.scalars[k] ?? "", extra),
      );
  }
  let editingId;
  function contactMatches() {
    const phone = normalizedPhone(form.elements.phone.value);
    const email = form.elements.email.value.trim().toLowerCase();
    const unique = new Map();
    const groups = localCustomerKeys(records);
    for (const entry of records) {
      if (
        entry.id === editingId ||
        !(
          (phone && normalizedPhone(entry.phone) === phone) ||
          (email &&
            String(entry.email ?? "")
              .trim()
              .toLowerCase() === email)
        )
      )
        continue;
      const key = groups.get(entry.id);
      if (!unique.has(key)) unique.set(key, entry);
    }
    return [...unique.values()];
  }
  function customerPicker() {
    const box = $("customer-match");
    if (!box) return;
    const chosen = state.customerId;
    const match = contactMatches();
    if (chosen) {
      box.innerHTML =
        '<p role="status">' +
        (state.separateCustomer
          ? "Keeping a separate customer record."
          : "Existing customer selected.") +
        '</p><button type="button" class="btnx secondary" data-customer-reset>Change customer selection</button>';
      return;
    }
    box.innerHTML = match.length
      ? '<p role="status">Possible existing customers</p><ul>' +
        match
          .map(
            (entry) =>
              '<li><button type="button" class="btnx secondary" data-select-customer="' +
              esc(entry.id) +
              '">' +
              esc(entry.name || "Unnamed customer") +
              " · " +
              esc(entry.phone || entry.email || "") +
              " · " +
              esc(entry.reference) +
              "</button></li>",
          )
          .join("") +
        '</ul><button type="button" class="btnx secondary" data-customer-new>Keep as separate customer</button>'
      : "";
  }
  function syncChildAges() {
    const count = Number(form.elements.kids.value);
    const box = $("child-age-list");
    if (!box) return;
    const size =
      Number.isSafeInteger(count) && count >= 0 ? Math.min(count, 1000) : 0;
    if (Number(box.dataset.count) === size) return;
    box.dataset.count = String(size);
    box.hidden = !size;
    box.innerHTML = Array.from(
      { length: size },
      (_, i) =>
        "<label>Child " +
        (i + 1) +
        ' age <input type="text" inputmode="numeric" data-child-age="' +
        i +
        '" value="' +
        esc(state.childAges[i] ?? "") +
        '" placeholder="Unknown"></label>',
    ).join("");
  }
  function refreshTravelDays() {
    const start = dateOnly(form.elements.start.value),
      end = dateOnly(form.elements.end.value);
    const days =
      start && end && end >= start
        ? (Date.parse(end) - Date.parse(start)) / 86400000 + 1
        : 0;
    $("travel-days").textContent = days
      ? "Calculated travel days: " + days + " (inclusive)"
      : "Enter travel dates to calculate days.";
    return days;
  }
  function mount(f, record) {
    form = f;
    editingId = record.id;
    const old =
      record.advanced && typeof record.advanced === "object"
        ? clone(record.advanced)
        : {};
    state = {
      ...old,
      version: 2,
      scalars: { ...old.scalars },
      useCharges: old.useCharges === true,
      discount: old.discount ?? "0",
      discountReason: old.discountReason ?? "",
      ...serviceCollections(record),
      itinerary: normalizeRows("itinerary", old.itinerary),
      charges: normalizeRows("charges", old.charges),
    };
    state.customerId = record.customerId || "";
    state.separateCustomer = record.customerChoice === "separate";
    state.childAges = Array.isArray(old.childAges)
      ? old.childAges.map((value) => String(value ?? ""))
      : record.ages
        ? String(record.ages)
            .split(",")
            .map((age) => age.trim())
        : [];
    form.elements.name
      .closest("details")
      .insertAdjacentHTML("beforeend", '<div id="customer-match"></div>');
    customerPicker();
    for (const key of serviceKeys) {
      const sectionEl = $(key);
      for (const control of sectionEl.querySelectorAll("input,select")) {
        if (control.name !== "cabCharge") control.closest("label").remove();
      }
      if (!state[key].length && !Array.isArray(old[key]))
        state[key].push(make(key));
    }
    for (const key of ["hotel", "cab", "activity", "itinerary"]) {
      const sectionEl = document.getElementById(key);
      const block = createBlock(
        key,
        key === "itinerary"
          ? "Add days and ordered stops, or retain the existing text itinerary."
          : "Add, reorder or remove entries. Availability is not verified.",
      );
      if (key === "itinerary")
        sectionEl.insertAdjacentHTML(
          "beforeend",
          MDHPackages.packagePicker(state.packageSnapshot),
        );
      sectionEl.append(block);
      renderList(key);
    }
    const travel = document.getElementById("travel");
    extraField(travel, "pickupTime", "Pickup time", "time");
    extraField(travel, "dropTime", "Drop time", "time");
    extraField(travel, "travelInstructions", "Special travel instructions");
    extraField(
      travel,
      "travelDaysOverride",
      "Travel days override",
      "number",
      'min="1"',
    );
    extraField(
      travel,
      "dateOverrideReason",
      "Reason for reversed travel dates or times",
    );
    travel.insertAdjacentHTML(
      "beforeend",
      '<p id="travel-days" class="muted" aria-live="polite"></p>',
    );
    const passenger = form.querySelector('[name="adults"]').closest("details");
    extraField(passenger, "passengerRequirements", "Passenger requirements");
    form.elements.ages.closest("label").hidden = true;
    passenger.insertAdjacentHTML(
      "beforeend",
      '<p id="advanced-passengers" class="muted"></p><div id="child-age-list" class="fields" hidden></div>',
    );
    syncChildAges();
    const priceSection = form.elements.total.closest("details");
    const box = document.createElement("div");
    box.className = "advanced-block";
    box.innerHTML = `<label class="check-option"><input type="checkbox" id="use-charge-lines" ${state.useCharges ? "checked" : ""}> Calculate total from charge lines</label><p class="muted">Legacy manual totals remain available. Charge lines are the only billed amounts when enabled. Included services and private costs are not billed. Tax remains unconfigured. Use Payments & Accounts for dated synthetic receipts.</p><div id="advanced-pricing" ${state.useCharges ? "" : "hidden"}><div id="advanced-charge-container"></div><div class="fields"><label>Discount (₹)<input id="advanced-discount" type="number" min="0" step="0.01" value="${esc(state.discount)}"></label><label>Discount reason<input id="advanced-discount-reason" value="${esc(state.discountReason)}"></label></div><p id="advanced-gross" role="status"></p></div>`;
    priceSection.append(box);
    box
      .querySelector("#advanced-charge-container")
      .append(
        createBlock(
          "charges",
          "Use one package charge plus explicit add-ons, or itemized charges. Cab, Hotel and Activity charges follow their service automatically; assign other charge lines to the relevant service or Shared.",
        ),
      );
    renderList("charges");
    const follow = form.elements.follow.closest("details");
    extraField(follow, "followTime", "Follow-up time", "time");
    extraField(follow, "followStaff", "Assigned follow-up staff");
    extraField(follow, "followNote", "Follow-up notes");
    const reminder = form.elements.reminder.closest("details");
    extraField(reminder, "reminderTime", "Reminder time", "time");
    extraField(reminder, "reminderStaff", "Reminder target staff / role");
    reminder
      .querySelector(".fields")
      .insertAdjacentHTML(
        "beforeend",
        select(
          "reminderOffset",
          "Reminder offset",
          [
            "None",
            "At event time",
            "15 minutes before",
            "1 hour before",
            "3 hours before",
            "1 day before",
            "3 days before",
            "Custom date/time",
          ],
          state.scalars.reminderOffset,
        ),
      );
    reminder.insertAdjacentHTML(
      "beforeend",
      '<p class="muted">Reminder details are stored with the local booking. Delivery is not scheduled.</p>',
    );

    const notes = form.elements.notes.closest("details");
    for (const [k, l] of [
      ["roomPreferences", "Room preferences"],
      ["mealRequests", "Meal requests"],
      ["childRequirements", "Child requirements"],
      ["accessibilityNotes", "Accessibility / mobility notes"],
      ["driverInstructions", "Driver instructions"],
    ])
      extraField(notes, k, l);
    const review = document.createElement("section");
    review.className = "advanced-block";
    review.innerHTML =
      '<div id="advanced-review" hidden aria-live="polite"></div>';
    const actions = form.querySelector(".booking-actions");
    actions.before(review);
    actions.querySelector("#save-draft").insertAdjacentHTML("afterend", '<button type="button" class="btnx secondary" id="advanced-review-button">Review booking (local preview)</button>');
    form.addEventListener("input", onInput);
    form.addEventListener("change", onInput);
    form.addEventListener("click", onClick);
    // Existing handlers update service visibility and dirty state. Run our refresh afterwards.
    form.addEventListener("change", () =>
      queueMicrotask(() => {
        if (form.isConnected) refresh();
      }),
    );
    refresh();
  }
  function onInput(event) {
    const el = event.target;
    clearErrors();
    if (el.dataset.placeFilter) {
      MDHPackages.filterPicker(el.closest("[data-place-picker]"));
      return;
    }
    if (el.dataset.hotelSelect) {
      if (el.tagName === "SELECT" && event.type !== "change") return;
      const { row, container } = getRow(el);
      MDHHotels.changeSelection(row, el);
      markBookingDirty();
      if (["destination", "hotelId"].includes(el.dataset.hotelSelect)) {
        const picker = container.querySelector(".hotel-picker");
        picker.outerHTML = MDHHotels.allocationMarkup(row);
        container.querySelector(".hotel-picker").open = true;
        container
          .querySelector(`[data-hotel-select="${el.dataset.hotelSelect}"]`)
          ?.focus();
      }
      if (el.dataset.hotelSelect !== "reason")
        MDHHotels.clearEstimate(container);
      refresh();
      return;
    }
    if (el.dataset.advancedField) {
      const { row, key, container } = getRow(el);
      const previousService = key === "charges" ? chargeService(row) : "";
      row[el.dataset.advancedField] = el.value;
      if (
        key === "stop" &&
        el.dataset.advancedField === "name" &&
        row.placeSnapshot &&
        row.name !== row.placeSnapshot.name
      )
        row.placeId = "";
      if (
        key === "activity" &&
        ["name", "location"].includes(el.dataset.advancedField) &&
        row.activitySnapshot &&
        (row.name !== row.activitySnapshot.name ||
          row.location !== row.activitySnapshot.location)
      )
        row.activityId = "";
      if (key === "hotel") {
        MDHHotels.syncCatalogueLink(row);
        if (
          [
            "checkin",
            "checkout",
            "rooms",
            "extraBeds",
            "supplierCost",
          ].includes(el.dataset.advancedField)
        )
          MDHHotels.clearEstimate(container);
      }
      if (
        key === "cab" &&
        ["fleet", "driverChoice"].includes(el.dataset.advancedField)
      ) {
        MDHTransport.selectIdentity(row, el.dataset.advancedField);
        for (const k of [
          "registration",
          "driverMobile",
          "vehicle",
          "driver",
          "category",
        ]) {
          const control = container.querySelector(
            `[data-advanced-field="${k}"]`,
          );
          if (control) control.value = row[k] ?? "";
        }
      }
      if (
        key === "charges" &&
        ["type", "service"].includes(el.dataset.advancedField)
      ) {
        const service = container.querySelector(
          "[data-advanced-field=service]",
        );
        const actual = chargeService(row);
        row.service = actual;
        if (row.allocationId) {
          const allocation = chargeAllocation(row);
          if (
            previousService !== actual ||
            !allocation ||
            !rowPopulated(actual, allocation)
          ) {
            row.allocationId = "";
            row.linkRequired = serviceKeys.includes(actual);
          }
        } else if (row.linkRequired && !serviceKeys.includes(actual)) {
          row.linkRequired = false;
        }
        service.value = actual;
        service.disabled = ["Package", "Cab", "Hotel", "Activity"].includes(
          row.type,
        );
      }
      if (
        key === "charges" &&
        el.dataset.advancedField === "allocationId" &&
        row.allocationId
      ) {
        const allocation = chargeAllocation(row);
        if (allocation && rowPopulated(chargeService(row), allocation))
          row.linkRequired = false;
      }
      markBookingDirty();
    }
    if (el.id === "use-charge-lines") {
      if (
        el.checked &&
        state.charges.length === 0 &&
        Number(form.elements.total.value) > 0
      ) {
        // Explicit user opt-in: preserve the existing total as a single legacy line; no ledger is fabricated.
        const row = make("charges");
        row.type = form.elements.mode.value === "Package" ? "Package" : "Other";
        row.description = "Existing agreed amount (demo)";
        row.quantity = "1";
        row.unitPrice = form.elements.total.value;
        state.charges.push(row);
        renderList("charges");
      }
      state.useCharges = el.checked;
      markBookingDirty();
    }
    if (el.id === "advanced-discount") {
      state.discount = el.value;
      markBookingDirty();
    }
    if (event.type === "input" && ["phone", "email"].includes(el.name))
      customerPicker();
    if (el.name === "kids") syncChildAges();
    if (el.dataset.childAge !== undefined) {
      state.childAges[Number(el.dataset.childAge)] = el.value;
      form.elements.ages.value = state.childAges
        .map((age) => age ?? "")
        .join(", ");
    }
    if (el.id === "advanced-discount-reason") {
      state.discountReason = el.value;
      markBookingDirty();
    }
    refresh();
    if (
      (el.dataset.advancedField && el.closest("#itinerary")) ||
      el.id === "use-charge-lines" ||
      el.name === "mode"
    )
      updateRequirements(form);
  }
  function onClick(event) {
    const btn = event.target.closest("button");
    if (!btn) return;
    if (btn.dataset.packageBook) {
      const action = btn.dataset.packageBook;
      const panel = btn.closest(
        "[data-package-controls], [data-place-picker], [data-activity-picker]",
      );
      const message = panel.querySelector("[data-package-message]");
      const db = MDHPackages.read();
      if (action === "apply") {
        if (!selectedServices(form).includes("itinerary")) {
          message.textContent = "Enable itinerary service first.";
          return;
        }
        const choice = db.packages.find(
          (x) => x.id === panel.querySelector("select").value && !x.archived,
        );
        if (!choice) {
          message.textContent = "Select an active package.";
          return;
        }
        if (state.itinerary.length || form.elements.itinerary.value.trim()) {
          message.textContent =
            "Existing itinerary preserved. Clear it explicitly before applying a template.";
          return;
        }
        const start = form.elements.start.value,
          end = form.elements.end.value;
        const result = MDHPackages.materialize(
          choice,
          start,
          end,
          () => id(),
          db,
        );
        if (!result.ok) {
          message.textContent = result.error;
          return;
        }
        state.itinerary = result.days;
        if (state.packageSnapshot)
          state.packageSnapshotHistory = [
            ...(Array.isArray(state.packageSnapshotHistory)
              ? state.packageSnapshotHistory
              : []),
            clone(state.packageSnapshot),
          ];
        state.packageSnapshot = result.snapshot;
        markBookingDirty();
        renderList("itinerary");
        updateRequirements(form);
        message.textContent =
          "Template copied. No allocations or charges were created. Save booking to keep it.";
        panel.querySelector("[data-package-current]").textContent =
          choice.name + " · version " + choice.version;
      } else if (action === "place") {
        const { row } = getRow(btn);
        const choice = MDHPackages.activePlaces(db).find(
          (x) => x.id === panel.querySelector("[data-place-choice]").value,
        );
        if (!choice) {
          message.textContent = "Select an active sightseeing place.";
          return;
        }
        if (row.stops.some((s) => s.placeId === choice.id)) {
          message.textContent =
            "This place is already on this day. Add a manual stop for an intentional repeat.";
          return;
        }
        const stop = {
          ...make("stop"),
          name: choice.name,
          placeId: choice.id,
          placeSnapshot: MDHPackages.placeSnapshot(choice),
        };
        row.stops.push(stop);
        markBookingDirty();
        renderList("itinerary");
        updateRequirements(form);
        nestedControl(stop, "name")?.focus();
      } else if (action === "activity") {
        const { row, container } = getRow(btn);
        const choice = db.activities.find(
          (x) => x.id === panel.querySelector("select").value && !x.archived,
        );
        if (!choice) {
          message.textContent = "Select an active activity.";
          return;
        }
        if (
          (row.name || row.location) &&
          !confirm(
            "Replace only the activity name and location? Other fields and charges remain unchanged.",
          )
        )
          return;
        if (
          state.charges.some(
            (c) => chargeService(c) === "activity" && c.allocationId === row.id,
          )
        ) {
          message.textContent =
            "This allocation has a linked charge. Add a new activity or unlink the charge explicitly first.";
          return;
        }
        row.name = choice.name;
        row.location = choice.location;
        row.activityId = choice.id;
        row.activitySnapshot = MDHPackages.activitySnapshot(choice);
        for (const k of ["name", "location"])
          container.querySelector(`[data-advanced-field="${k}"]`).value =
            row[k];
        markBookingDirty();
        refresh();
        updateRequirements(form);
        message.textContent = "Activity copied. No customer charge created.";
      }
      return;
    }
    if (btn.dataset.transportBook) {
      const { row, container } = getRow(btn);
      const warnings = MDHTransport.issues(
        row,
        MDHTransport.read(),
        transportCandidates(),
      );
      const ok =
        btn.dataset.transportBook === "cost"
          ? MDHTransport.recordCost(row)
          : MDHTransport.recordWarning(row, warnings);
      container.querySelector("[data-transport-result]").textContent = ok
        ? "Decision recorded locally; save the booking. No approval is enforced."
        : "Enter a valid amount and reason, or review the warning and provide a reason.";
      if (ok) markBookingDirty();
      refresh();
      return;
    }
    if (btn.dataset.hotelBook) {
      const { row, container } = getRow(btn);
      if (MDHHotels.bookAction(row, btn.dataset.hotelBook, container)) {
        markBookingDirty();
        // Update only existing field controls; preserve all other allocation inputs and focus.
        for (const control of container.querySelectorAll(
          "[data-advanced-field]",
        ))
          control.value = row[control.dataset.advancedField] ?? "";
        if (["override", "unlink", "manual"].includes(btn.dataset.hotelBook))
          container.querySelector('[data-hotel-select="reason"]').value = "";
        container.querySelector("[data-hotel-result]").textContent =
          btn.dataset.hotelBook === "select"
            ? "Demo property and room selected. Supplier cost unchanged."
            : "Save the booking to keep this cost decision.";
        updateRequirements(form);
        refresh();
        if (btn.disabled || btn.hidden)
          container.querySelector("[data-hotel-result]").focus();
      }
      return;
    }
    if (btn.dataset.selectCustomer) {
      const entry = records.find(
        (record) => record.id === btn.dataset.selectCustomer,
      );
      if (!entry) return;
      const group = localCustomerKeys(records).get(entry.id);
      state.customerId = group.startsWith("customer:")
        ? group
        : "customer:" + entry.id;
      state.separateCustomer = false;
      for (const field of ["name", "phone", "email", "whatsapp", "country"])
        if (entry[field]) form.elements[field].value = entry[field];
      markBookingDirty();
      customerPicker();
      form.elements.name.focus();
      return;
    }
    if (btn.hasAttribute("data-customer-new")) {
      state.customerId = "customer:" + id();
      state.separateCustomer = true;
      markBookingDirty();
      customerPicker();
      form.elements.name.focus();
      return;
    }
    if (btn.hasAttribute("data-customer-reset")) {
      state.customerId = "";
      state.separateCustomer = false;
      markBookingDirty();
      customerPicker();
      form.elements.phone.focus();
      return;
    }
    if (btn.dataset.addAdvanced) {
      const key = btn.dataset.addAdvanced,
        entry = make(key);
      list(key).push(entry);
      markBookingDirty();
      renderList(key);
      updateRequirements(form);
      nestedControl(entry, schemas[key][0][0])?.focus();
      return;
    }
    const action = btn.dataset.advancedAction;
    if (action) {
      const { row, rows, key } = getRow(btn);
      const group = key === "stop" ? "itinerary" : key;
      const index = rows.indexOf(row);
      let focusRow = row;
      if (action === "remove") {
        if (!confirm("Remove this entry from the booking?")) return;
        rows.splice(index, 1);
        focusRow = rows[Math.min(index, rows.length - 1)];
      } else if (action === "add-stop") {
        focusRow = make("stop");
        row.stops.push(focusRow);
      } else {
        const target = index + (action === "up" ? -1 : 1);
        if (target < 0 || target >= rows.length) return;
        [rows[index], rows[target]] = [rows[target], rows[index]];
      }
      markBookingDirty();
      renderList(group);
      updateRequirements(form);
      const field = action === "add-stop" ? "name" : schemas[key][0][0];
      (
        (focusRow && nestedControl(focusRow, field)) ||
        form.querySelector('[data-add-advanced="' + group + '"]')
      )?.focus();
      return;
    }
    if (btn.id === "advanced-review-button") review();
  }
  function hasItinerary() {
    return !!state?.itinerary.some((r) => r.date && r.title.trim());
  }
  function hasData(key) {
    return (
      !!schemas[key] &&
      !!state?.[key]?.some((row) => rowPopulated(key, row) || row.stops?.length)
    );
  }
  function collect(record) {
    for (const key of serviceKeys) {
      const first = state[key][0] || {};
      for (const [field, legacy] of Object.entries(legacyFields[key]))
        record[legacy] = first[field] ?? "";
      for (const [field, legacy] of Object.entries(legacyExtras[key]))
        state.scalars[legacy] = first[field] ?? "";
    }
    record.customerId = state.customerId;
    record.customerChoice = state.separateCustomer
      ? "separate"
      : state.customerId
        ? "existing"
        : "";
    for (const k of [
      "pickupTime",
      "dropTime",
      "travelInstructions",
      "dateOverrideReason",
      "travelDaysOverride",
      "passengerRequirements",
      "hotelDestination",
      "hotelCategory",
      "roomType",
      "extraBeds",
      "supplierCost",
      "hotelNotes",
      "hotelStatus",
      "vehicleReference",
      "extraKmRate",
      "cabInclusions",
      "cabExclusions",
      "cabNotes",
      "activityLocation",
      "activityParticipants",
      "followTime",
      "followStaff",
      "followNote",
      "reminderTime",
      "reminderStaff",
      "reminderOffset",
      "roomPreferences",
      "mealRequests",
      "childRequirements",
      "accessibilityNotes",
      "driverInstructions",
    ]) {
      if (Object.hasOwn(record, k)) {
        state.scalars[k] = record[k];
        delete record[k];
      }
    }
    record.advanced = clone(state);
    delete record.advanced.customerId;
    delete record.advanced.separateCustomer;
  }
  function isLocalDateTime(value) {
    const match =
      /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?$/.exec(
        value,
      );
    return !!match && !!dateOnly(match[1]);
  }
  function nestedControl(row, field) {
    return [
      ...form.querySelectorAll(
        '[data-row-id="' +
          CSS.escape(row.id) +
          '"] [data-advanced-field="' +
          field +
          '"]',
      ),
    ].find((control) => getRow(control)?.row === row);
  }
  function clearErrors() {
    const errors = form.querySelectorAll(".advanced-error");
    for (const error of errors) {
      const control = error.previousElementSibling?.matches(".select-control")
        ? error.previousElementSibling.querySelector("select")
        : error.previousElementSibling;
      control?.removeAttribute("aria-invalid");
      control?.removeAttribute("aria-describedby");
      error.remove();
    }
    if (errors.length && !form.querySelector('[aria-invalid="true"]'))
      feedback("");
  }
  function validate(record, draft, latestBookings) {
    clearErrors();
    const active = record.services;
    const confirmation = confirmationStatuses.includes(record.status) && !draft;
    const errors = new Map();
    const flag = (control, message) => {
      if (control && !errors.has(control)) errors.set(control, message);
    };
    const add = (key) =>
      form.querySelector('[data-add-advanced="' + key + '"]');
    if (!draft)
      for (const age of form.querySelectorAll("[data-child-age]")) {
        if (
          age.value.trim() &&
          (!/^\d+$/.test(age.value.trim()) ||
            !Number.isSafeInteger(Number(age.value)))
        )
          flag(age, "Enter a whole-number age or leave it unknown.");
      }
    for (const key of [...serviceKeys, "itinerary"]) {
      if (!active.includes(key)) continue;
      const rows = state[key].filter(
        (row) =>
          rowPopulated(key, row) || (key === "itinerary" && row.stops.length),
      );
      const mandatory =
        confirmation &&
        { "Hotel Only": "hotel", "Activity / Experience": "activity" }[
          record.type
        ] === key;
      if (mandatory && !rows.length)
        flag(add(key), "Add at least one " + labels[key] + ".");
      for (const row of rows) {
        if (draft) continue;
        const check = (field, passes, message) => {
          if (!passes) flag(nestedControl(row, field), message);
        };
        if (key === "hotel") {
          if (
            confirmation &&
            isActiveAllocation(row) &&
            MDHHotels.snapshotState(row) === "changed"
          )
            flag(
              nestedControl(row, "supplierCost"),
              "Hotel estimate changed. Apply a new rate or record a manual decision before confirmation.",
            );
          if (confirmation)
            check(
              "property",
              row.property.trim(),
              "Enter the hotel or property.",
            );
          if (confirmation || row.checkin)
            check("checkin", dateOnly(row.checkin), "Enter the check-in date.");
          if (confirmation || row.checkout)
            check(
              "checkout",
              dateOnly(row.checkout) &&
                (!row.checkin || row.checkout > row.checkin),
              "Enter ordered dates. Check-out must be after check-in.",
            );
          // Old single-row records did not require a room count. Validate it when entered, and on confirmation.
          if (row.rooms || confirmation)
            check(
              "rooms",
              Number.isInteger(Number(row.rooms)) && Number(row.rooms) >= 1,
              "Enter at least one room.",
            );
        }
        if (key === "cab" && isActiveAllocation(row)) {
          const warnings = MDHTransport.issues(
            row,
            MDHTransport.read(),
            latestBookings
              ? MDHTransport.candidates(latestBookings, editingId, state.cab)
              : transportCandidates(),
          );
          if (
            (confirmation ||
              row.status === "confirmed" ||
              warnings.some((w) => / conflict · |not active/.test(w))) &&
            warnings.length &&
            !MDHTransport.warningAccepted(row, warnings)
          )
            flag(
              nestedControl(row, "conflictReason"),
              "Review the transport warning and record a reasoned demo decision before confirmation. Manager authorisation is not implemented.",
            );
          if (
            (confirmation || row.status === "confirmed") &&
            ["changed", "unrecorded"].includes(MDHTransport.costState(row))
          )
            flag(
              nestedControl(row, "transportCost"),
              "Record the current private transport estimate before confirmation.",
            );
        }
        if (
          key === "cab" &&
          isActiveAllocation(row) &&
          (row.start || row.end)
        ) {
          if (confirmation || row.start)
            check(
              "start",
              isLocalDateTime(row.start),
              "Enter the leg start date and time.",
            );
          if (confirmation || row.end)
            check(
              "end",
              isLocalDateTime(row.end) && (!row.start || row.end >= row.start),
              "Enter an end time at or after the leg start.",
            );
        }
        if (key === "activity") {
          if (confirmation)
            check("name", row.name.trim(), "Enter the activity name.");
          if (confirmation || row.date)
            check(
              "date",
              isLocalDateTime(row.date),
              "Enter the event date and time.",
            );
          if (row.participants || confirmation)
            check(
              "participants",
              Number.isInteger(Number(row.participants)) &&
                Number(row.participants) >= 1,
              "Enter at least one participant.",
            );
        }
        if (key === "itinerary") {
          if (confirmation || row.date)
            check("date", dateOnly(row.date), "Enter the itinerary date.");
          if (confirmation)
            check("title", row.title.trim(), "Enter the itinerary title.");
          if (
            dateOnly(row.date) &&
            active.includes("travel") &&
            ((record.start && row.date < record.start) ||
              (record.end && row.date > record.end))
          )
            check(
              "overrideReason",
              row.overrideReason.trim(),
              "Explain why this itinerary day is outside the travel dates.",
            );
          for (const stop of row.stops)
            if (confirmation && !stop.name.trim())
              flag(nestedControl(stop, "name"), "Enter the stop name.");
        }
      }
    }
    for (const el of form.querySelectorAll("[data-advanced-field]")) {
      if (el.closest("[hidden]") || el.disabled) continue;
      const info = getRow(el);
      if (
        info?.key === "charges" &&
        chargeService(info.row) !== "Shared" &&
        !active.includes(chargeService(info.row))
      )
        continue;
      if (el.validity.badInput || (!draft && !el.validity.valid))
        flag(el, el.validationMessage || "Correct this value.");
    }
    if (
      active.includes("travel") &&
      record.start &&
      record.start === record.end &&
      state.scalars.pickupTime &&
      state.scalars.dropTime &&
      state.scalars.dropTime < state.scalars.pickupTime &&
      !draft &&
      !state.scalars.dateOverrideReason?.trim()
    ) {
      flag(
        form.elements.dateOverrideReason,
        "Enter a reason for a drop time before the pickup.",
      );
    }
    if (state.useCharges && !draft) {
      const priced = price();
      for (const error of priced.errors)
        flag(
          error.row
            ? nestedControl(error.row, error.field)
            : form.querySelector(error.control),
          error.message,
        );
      if (
        confirmation &&
        record.type === "Cab Only" &&
        record.mode === "Itemized" &&
        !priced.included.some((r) => r.type === "Cab")
      )
        flag(
          add("charges"),
          "Cab Only itemized pricing needs a Cab charge line.",
        );
    }
    if (!errors.size) return true;
    feedback([...new Set(errors.values())].join(" "));
    for (const [control, message] of errors) {
      const error = document.createElement("span");
      error.id = "advanced-error-" + id();
      error.className = "field-error advanced-error";
      error.textContent = message;
      control.setAttribute("aria-invalid", "true");
      control.setAttribute("aria-describedby", error.id);
      (control.closest(".select-control") || control).after(error);
      const section = control.closest("details");
      if (section) section.open = true;
    }
    focusBookingField(form.querySelector('[aria-invalid="true"]'));
    return false;
  }
  function review() {
    const data = Object.fromEntries(new FormData(form));
    const active = selectedServices(form),
      priced = price();
    const section = (heading, items) =>
      items.length
        ? "<h4>" +
          heading +
          "</h4><ul>" +
          items.map((item) => "<li>" + item + "</li>").join("") +
          "</ul>"
        : "";
    const join = (...values) =>
      values
        .filter((value) => String(value ?? "").trim())
        .map(esc)
        .join(" · ");
    const parts = [
      "<h3>Local booking review</h3><p>" +
        join(data.name || "Unnamed customer", data.type, data.status) +
        "</p>",
      "<p>" + join(data.phone, data.email, data.country) + "</p>",
      "<p>Passengers: " +
        (Number(data.adults || 0) + Number(data.kids || 0)) +
        " (" +
        esc(MDHPresentation.count(data.adults || 0, "adult")) +
        ", " +
        esc(MDHPresentation.count(data.kids || 0, "child", "children")) +
        ")</p>",
    ];
    if (active.includes("travel"))
      parts.push(
        section("Travel", [
          join(data.start, data.pickupTime, data.pickup) +
            " → " +
            join(data.end, data.dropTime, data.drop),
          "Travel days: " +
            esc(data.travelDaysOverride || refreshTravelDays() || "Pending"),
        ]),
      );
    if (active.includes("hotel"))
      parts.push(
        section(
          "Accommodation",
          state.hotel
            .filter((r) => isActiveAllocation(r) && rowPopulated("hotel", r))
            .map((r) =>
              join(
                r.property,
                r.destination,
                r.category,
                r.checkin,
                r.checkout,
                r.roomType,
                r.rooms && MDHPresentation.count(r.rooms, "room"),
                r.meal,
              ),
            ),
        ),
      );
    if (active.includes("cab"))
      parts.push(
        section(
          "Transport",
          state.cab
            .filter((r) => isActiveAllocation(r) && rowPopulated("cab", r))
            .map((r) =>
              join(
                r.category,
                r.pickup,
                r.drop,
                r.start,
                r.end,
                r.km && r.km + " km",
              ),
            ),
        ),
      );
    if (active.includes("activity"))
      parts.push(
        section(
          "Activities",
          state.activity
            .filter((r) => isActiveAllocation(r) && rowPopulated("activity", r))
            .map((r) =>
              join(
                r.name,
                r.date,
                r.location,
                r.participants && MDHPresentation.count(r.participants, "participant"),
              ),
            ),
        ),
      );
    if (active.includes("itinerary")) {
      const items = state.itinerary
        .filter((r) => rowPopulated("itinerary", r))
        .map(
          (r) =>
            join(r.date, r.title, r.origin, r.destination, r.description) +
            (r.stops.length
              ? " — " +
                r.stops.map((stop) => join(stop.time, stop.name)).join(" → ")
              : ""),
        );
      if (data.itinerary) items.unshift(esc(data.itinerary));
      if (form.elements.itineraryPending.checked)
        items.unshift("Itinerary pending");
      parts.push(section("Itinerary", items));
    }
    if (state.useCharges)
      parts.push(
        section(
          data.mode + " charges",
          priced.included.map((r) =>
            join(
              r.description,
              r.quantity + " × " + money(cents(r.unitPrice)),
              money(lineTotal(r)),
            ),
          ),
        ),
        "<p>Gross " +
          money(priced.gross) +
          " · Discount " +
          money(cents(state.discount) || 0) +
          "</p>",
        priced.errors.length
          ? "<p>Charge information is incomplete. Totals are provisional.</p>"
          : "",
      );
    parts.push(
      "<p><strong>Total: " +
        money(paise(data.total)) +
        " · Paid: " +
        money(paise(data.paid)) +
        " · " +
        esc(balanceText(paise(data.total) - paise(data.paid))) +
        "</strong></p>",
      data.notes ? "<p>Customer requests: " + esc(data.notes) + "</p>" : "",
      '<p class="muted">Preview only. No message or payment is sent.</p>',
    );
    const target = $("advanced-review");
    target.innerHTML = parts.join("");
    target.hidden = false;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }
  function needsLegacyFields(key) {
    return !state?.[key]?.slice(1).some((row) => rowPopulated(key, row));
  }
  return {
    mount,
    hasItinerary,
    hasData,
    collect,
    validate,
    refresh,
    serviceCollections,
    needsLegacyFields,
    hasCabStart: () => state?.cab.some((row) => isLocalDateTime(row.start)),
    usesChargeLines: () => !!state?.useCharges,
  };
})();
if (typeof module !== "undefined" && module.exports) module.exports = MDHAdvanced;

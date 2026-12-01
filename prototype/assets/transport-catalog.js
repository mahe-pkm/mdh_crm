/* Phase 01F-B2 synthetic local transport catalogue. No live availability or authorization. */
const MDHTransport = (() => {
  const KEY = "mdh-demo-transport-v1";
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const text = (x) => String(x ?? "").trim();
  const html = (x) =>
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
    );
  const uid = () =>
    "demo-transport-" +
    (globalThis.crypto?.randomUUID?.() ||
      Date.now() + "-" + Math.random().toString(36).slice(2));
  const fixture = () => ({
    version: 1,
    synthetic: true,
    vehicles: [
      {
        id: "demo-vehicle-1",
        legacy: "Trial Sedan",
        name: "Trial Sedan",
        registration: "DEMO-VEH-01",
        category: "Sedan",
        capacity: "4",
        ac: "Yes",
        ownership: "Demo owned",
        supplier: "",
        status: "active",
      },
      {
        id: "demo-vehicle-2",
        legacy: "Trial Innova",
        name: "Trial Innova",
        registration: "DEMO-VEH-02",
        category: "Innova",
        capacity: "6",
        ac: "Yes",
        ownership: "Demo contracted",
        supplier: "Demo supplier",
        status: "active",
      },
    ],
    drivers: [
      {
        id: "demo-driver-1",
        legacy: "Demo Driver A",
        name: "Demo Driver A",
        mobile: "9000000101",
        licence: "DEMO-LIC-01",
        expiry: "",
        vehicleId: "",
        status: "active",
      },
      {
        id: "demo-driver-2",
        legacy: "Demo Driver B",
        name: "Demo Driver B",
        mobile: "9000000102",
        licence: "DEMO-LIC-02",
        expiry: "",
        vehicleId: "",
        status: "active",
      },
    ],
  });
  const vehicleStatuses = ["active", "inactive", "maintenance"];
  const driverStatuses = ["active", "inactive"];
  const directoryStatuses = {
    vehicles: [...vehicleStatuses, "archived"],
    drivers: [...driverStatuses, "archived"],
  };
  const kindFields = {
    vehicles: [
      ["name", "Vehicle name"],
      ["registration", "Registration"],
      ["category", "Category"],
      ["capacity", "Passenger seats", "number"],
      ["ac", "AC", ["Yes", "No", "Unknown"]],
      ["ownership", "Ownership", ["Demo owned", "Demo contracted", "Unknown"]],
      ["supplier", "Private supplier reference"],
      ["status", "Operational status", vehicleStatuses],
    ],
    drivers: [
      ["name", "Driver name"],
      ["mobile", "Private demo mobile"],
      ["licence", "Private demo licence"],
      ["expiry", "Licence expiry", "date"],
      ["vehicleId", "Preferred vehicle", "vehicle"],
      ["status", "Operational status", driverStatuses],
    ],
  };
  const date = (x) =>
    /^\d{4}-\d{2}-\d{2}$/.test(x) &&
    Number.isFinite(Date.parse(x)) &&
    new Date(x).toISOString().slice(0, 10) === x;
  const cents = (x) => {
    const m = text(x).match(/^(\d{1,10})(?:\.(\d{1,2}))?$/);
    return m ? Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0")) : null;
  };
  const valueOf = (x) => x.legacy || x.id;
  function validateMaster(kind, row, db) {
    if (!text(row.name)) return "Enter a name.";
    if (!directoryStatuses[kind].includes(row.status))
      return "Invalid operational status.";
    if (kind === "vehicles") {
      if (!text(row.registration) || !text(row.category))
        return "Enter registration and category.";
      const normalized = (x) => text(x).toUpperCase().replace(/[\s-]/g, "");
      if (
        db.vehicles.some(
          (x) =>
            x.id !== row.id &&
            normalized(x.registration) === normalized(row.registration),
        )
      )
        return "Registration already exists, including archived records.";
      if (
        !/^\d+$/.test(text(row.capacity)) ||
        Number(row.capacity) < 1 ||
        Number(row.capacity) > 100
      )
        return "Passenger seats must be a whole number from 1 to 100.";
      if (
        !["Yes", "No", "Unknown"].includes(row.ac) ||
        !["Demo owned", "Demo contracted", "Unknown"].includes(row.ownership)
      )
        return "Choose valid AC and ownership options.";
    } else {
      if (row.mobile && !/^\d{10}$/.test(row.mobile))
        return "Use a fictional 10-digit mobile or leave blank.";
      if (row.expiry && !date(row.expiry)) return "Invalid expiry date.";
      if (row.vehicleId && !db.vehicles.some((x) => x.id === row.vehicleId))
        return "Preferred vehicle not found.";
    }
    return "";
  }
  let problem = "";
  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw === null) {
        problem = "";
        return fixture();
      }
      const db = JSON.parse(raw);
      if (
        db.version !== 1 ||
        db.synthetic !== true ||
        !["vehicles", "drivers"].every(
          (k) =>
            Array.isArray(db[k]) &&
            db[k].every(
              (x) =>
                x &&
                typeof x.id === "string" &&
                x.id &&
                typeof x.name === "string" &&
                directoryStatuses.vehicles.includes(x.status),
            ) &&
            new Set(db[k].map((x) => x.id)).size === db[k].length,
        )
      )
        throw Error("invalid catalogue");
      problem = "";
      return db;
    } catch (e) {
      problem =
        "Transport storage unavailable or invalid. Existing data was not replaced. Master changes disabled until recovered.";
      return { version: 1, synthetic: true, vehicles: [], drivers: [] };
    }
  }
  function write(db) {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
      problem = "";
      return true;
    } catch (e) {
      problem = "Transport changes not saved. Storage write failed.";
      return false;
    }
  }
  function lookup(db, kind, value) {
    return db[kind].find((x) => x.id === value || x.legacy === value);
  }
  function options(field, row) {
    const db = read(),
      kind = field === "fleet" ? "vehicles" : "drivers",
      val = row[field] || "";
    const opts = db[kind]
      .filter((x) => x.status !== "archived")
      .map((x) => [
        valueOf(x),
        x.name + (x.status !== "active" ? " · " + x.status : ""),
      ]);
    if (val && !opts.some((x) => x[0] === val))
      opts.push([
        val,
        (row[field === "fleet" ? "vehicle" : "driver"] || val) +
          " · historical/unavailable",
      ]);
    return [["", "Select"], ...opts];
  }
  function categories(row) {
    return [
      ...new Set([
        "",
        "Unallocated",
        "Sedan",
        "Ertiga",
        "Innova",
        "Innova Crysta",
        "Tempo Traveller",
        ...read()
          .vehicles.filter((v) => v.status !== "archived")
          .map((v) => v.category),
        row.category || "",
      ]),
    ];
  }
  function identity(row, kind) {
    const isV = kind === "vehicles";
    return (
      row[isV ? "vehicleId" : "driverId"] ||
      lookup(fixture(), kind, row[isV ? "fleet" : "driverChoice"])?.id ||
      row[isV ? "fleet" : "driverChoice"] ||
      ""
    );
  }
  function selectIdentity(row, field) {
    const vehicle = field === "fleet",
      db = read(),
      item = lookup(db, vehicle ? "vehicles" : "drivers", row[field]);
    const nameField = vehicle ? "vehicle" : "driver";
    const previous = vehicle ? row.vehicleSnapshot : row.driverSnapshot;
    if (previous?.id && previous.id === item?.id) return;
    if (previous)
      row.transportAssignmentHistory = [
        ...(Array.isArray(row.transportAssignmentHistory)
          ? row.transportAssignmentHistory
          : []),
        {
          kind: vehicle ? "vehicle" : "driver",
          snapshot: copy(previous),
          at: new Date().toISOString(),
        },
      ];
    if (!item && previous && row[nameField] === previous.name)
      row[nameField] = "";
    if (vehicle) {
      row.vehicleId = item?.id || "";
      row.registration = item?.registration || "";
      if (item) {
        row.vehicle = item.name;
        row.category = item.category;
        row.vehicleSnapshot = copy(item);
      } else delete row.vehicleSnapshot;
    } else {
      row.driverId = item?.id || "";
      row.driverMobile = item?.mobile || "";
      if (item) {
        row.driver = item.name;
        row.driverSnapshot = copy(item);
      } else delete row.driverSnapshot;
    }
  }
  function stamp(x) {
    const m =
      /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.(\d{1,3}))?)?$/.exec(
        text(x),
      );
    return m && date(m[1])
      ? Date.parse(
          m[1] +
            "T" +
            m[2] +
            ":" +
            m[3] +
            ":" +
            (m[4] || "00") +
            "." +
            (m[5] || "0").padEnd(3, "0") +
            "Z",
        )
      : null;
  }
  function windowOf(row) {
    const a = stamp(row.start),
      b = stamp(row.end);
    return a !== null && b !== null && b > a ? [a, b] : null;
  }
  function overlaps(a, b) {
    const x = windowOf(a),
      y = windowOf(b);
    return !!(x && y && x[0] < y[1] && y[0] < x[1]);
  }
  const active = (row) => row && text(row.status).toLowerCase() !== "cancelled";
  function hasCab(r) {
    return Array.isArray(r.services)
      ? r.services.includes("cab")
      : ["Cab Only", "Tour Package", "Full Kerala Package"].includes(r.type);
  }
  function candidates(bookings, editingId, rows) {
    return [
      ...bookings
        .filter(
          (r) =>
            r.id !== editingId &&
            hasCab(r) &&
            !["Cancelled", "Lost", "Draft"].includes(r.status),
        )
        .flatMap((r) =>
          (Array.isArray(r.advanced?.cab) ? r.advanced.cab : [])
            .filter(active)
            .map((row) => ({
              row,
              ref: r.reference || "Saved booking",
              bookingId: r.id,
            })),
        ),
      ...rows
        .filter(active)
        .map((row) => ({ row, ref: "Current booking", bookingId: editingId })),
    ];
  }
  function issues(row, db, others) {
    if (!active(row)) return [];
    const out = [];
    const v = identity(row, "vehicles"),
      d = identity(row, "drivers");
    if (!v && !d) return out;
    const veh = v && lookup(db, "vehicles", v),
      driver = d && lookup(db, "drivers", d);
    if (v && (!veh || veh.status !== "active"))
      out.push("Vehicle is unavailable or not active.");
    if (d && (!driver || driver.status !== "active"))
      out.push("Driver is unavailable or not active.");
    if (!windowOf(row))
      out.push(
        "Assignment time window is incomplete or has no duration; conflicts cannot be checked.",
      );
    if (
      veh &&
      row.passengerCount &&
      Number(row.passengerCount) > Number(veh.capacity)
    )
      out.push("Passenger count exceeds reference capacity.");
    if (veh && row.category && row.category !== veh.category)
      out.push("Vehicle category differs from the catalogue.");
    if (
      driver?.expiry &&
      date(driver.expiry) &&
      row.start &&
      driver.expiry < row.start.slice(0, 10)
    )
      out.push("Driver licence reference expires before this leg.");
    for (const o of others) {
      if (o.row === row || !active(o.row)) continue;
      const sameV = v && v === identity(o.row, "vehicles"),
        sameD = d && d === identity(o.row, "drivers");
      if (!sameV && !sameD) continue;
      const resource = [sameV ? "Vehicle" : "", sameD ? "Driver" : ""]
        .filter(Boolean)
        .join(" and ");
      if (overlaps(row, o.row))
        out.push(
          resource +
            " conflict · " +
            o.ref +
            " · " +
            o.row.start +
            " to " +
            o.row.end,
        );
      else if (!windowOf(o.row))
        out.push("Incomplete assignment window for " + resource + " · " + o.ref);
    }
    return [...new Set(out)].sort();
  }
  function projection(r) {
    return Object.fromEntries(
      [
        "vehicleId",
        "driverId",
        "fleet",
        "driverChoice",
        "vehicle",
        "driver",
        "category",
        "start",
        "end",
        "pickup",
        "drop",
        "km",
        "extraKmRate",
        "passengerCount",
        "driverAllowance",
        "permitCost",
        "tollParking",
      ].map((k) => [k, text(r[k])]),
    );
  }
  function costState(r) {
    if (!r.transportCostDecision)
      return text(r.transportCost) ? "unrecorded" : "none";
    return JSON.stringify(r.transportCostDecision.projection) ===
      JSON.stringify(projection(r)) &&
      r.transportCostDecision.paise === cents(r.transportCost) &&
      r.transportCostDecision.reason === text(r.transportCostReason)
      ? "saved"
      : "changed";
  }
  function recordCost(r) {
    const p = cents(r.transportCost);
    if (p === null || !text(r.transportCostReason)) return false;
    const next = {
      projection: projection(r),
      paise: p,
      reason: text(r.transportCostReason),
      at: new Date().toISOString(),
      actor: null,
      approval: "not implemented in demo",
    };
    r.transportCostHistory = [
      ...(Array.isArray(r.transportCostHistory) ? r.transportCostHistory : []),
      ...(r.transportCostDecision ? [copy(r.transportCostDecision)] : []),
    ];
    r.transportCostDecision = next;
    return true;
  }
  function warningKey(row, warnings) {
    return JSON.stringify([projection(row), warnings]);
  }
  function warningAccepted(row, warnings) {
    return (
      !!text(row.conflictReason) &&
      row.transportConflictDecision?.key === warningKey(row, warnings) &&
      row.transportConflictDecision?.reason === text(row.conflictReason)
    );
  }
  function recordWarning(row, warnings) {
    if (!warnings.length || !text(row.conflictReason)) return false;
    row.transportConflictHistory = [
      ...(Array.isArray(row.transportConflictHistory)
        ? row.transportConflictHistory
        : []),
      ...(row.transportConflictDecision
        ? [copy(row.transportConflictDecision)]
        : []),
    ];
    row.transportConflictDecision = {
      key: warningKey(row, warnings),
      reason: text(row.conflictReason),
      at: new Date().toISOString(),
      approval: "not implemented in demo",
    };
    return true;
  }
  function allocationMarkup() {
    return '<div class="transport-assignment"><p class="muted">Local assignment checks only · no live availability or manager authorisation. Adjacent windows do not overlap; no turnaround buffer is configured.</p><p data-transport-warning role="status"></p><button type="button" class="btnx secondary" data-transport-book="warning">Record conflict decision (demo)</button><p data-transport-cost role="status"></p><button type="button" class="btnx secondary" data-transport-book="cost">Record private estimate</button><p data-transport-result role="status"></p><details class="transport-estimate-history" hidden><summary>Private estimate history</summary><ol data-transport-history></ol></details></div>';
  }
  const rupees = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  });
  const historyTime = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  function updateCostHistory(row, container) {
    const list = container.querySelector("[data-transport-history]");
    const entries = row.transportCostHistory;
    if (list.renderedEntries === entries) return;
    list.renderedEntries = entries;
    const history = Array.isArray(entries)
      ? entries.filter(
          (entry) => Number.isSafeInteger(entry?.paise) && entry.paise >= 0,
        )
      : [];
    list.closest("details").hidden = history.length === 0;
    list.innerHTML = history
      .reverse()
      .map(({ paise, reason, at }) => {
        const timestamp =
          typeof at === "string" && Number.isFinite(Date.parse(at))
            ? `<time datetime="${html(at)}">${historyTime.format(new Date(at))} IST</time>`
            : "Time unknown";
        return `<li><strong>${rupees.format(paise / 100)}</strong> · ${timestamp}<p>${html(text(reason) || "Reason unavailable")}</p></li>`;
      })
      .join("");
  }

  function updateAllocation(row, container, other) {
    const warnings = issues(row, read(), other);
    const w = container.querySelector("[data-transport-warning]");
    const msg = !active(row)
      ? "Cancelled leg · kept in history; excluded from conflict checks."
      : warnings.length
        ? warnings.join(" · ") +
          (warningAccepted(row, warnings)
            ? " · Reason recorded (not authorized)"
            : " · Review required")
        : identity(row, "vehicles") || identity(row, "drivers")
          ? "No local conflict found (not live availability)."
          : "Select a vehicle or driver to check local assignments.";
    if (w.textContent !== msg) w.textContent = msg;
    container.querySelector("[data-transport-book=warning]").disabled =
      !warnings.length;
    const c = container.querySelector("[data-transport-cost]");
    const msg2 =
      "Private estimate: " +
      {
        none: "not entered",
        unrecorded: "record reason and estimate",
        changed: "changed; record a new estimate",
        saved: "recorded",
      }[costState(row)];
    if (c.textContent !== msg2) c.textContent = msg2;
    updateCostHistory(row, container);
  }
  let editId = "",
    query = "",
    filter = "";
  function licenceMarkup(expiry, asOf) {
    if (!date(expiry)) return "<p>Licence expiry unknown</p>";
    const status = expiry < asOf ? "expired" : "valid through";
    return `<p>Licence ${status} <time datetime="${html(expiry)}">${html(expiry)}</time></p>`;
  }

  function render(page, bookings = []) {
    const kind = page === "Vehicles" ? "vehicles" : "drivers",
      db = read(),
      list = db[kind],
      item = list.find((x) => x.id === editId);
    const fields = kindFields[kind];
    const businessDate = kind === "drivers" ? today() : "";
    const opt = (a, v) =>
      a
        .map(
          ([k, l]) =>
            `<option value="${html(k)}" ${k === v ? "selected" : ""}>${html(l)}</option>`,
        )
        .join("");
    const field = ([k, l, t]) => {
      const v = item?.[k] ?? (Array.isArray(t) ? t[0] : "");
      const choices =
        t === "vehicle"
          ? [
              ["", "None"],
              ...db.vehicles.map((x) => [
                x.id,
                x.name + (x.status === "archived" ? " · archived" : ""),
              ]),
            ]
          : Array.isArray(t)
            ? t.map((x) => [x, x])
            : null;
      return `<label>${l}${choices ? `<span class="select-control"><select name="${k}">${opt(choices, v)}</select></span>` : `<input name="${k}" type="${t || "text"}" value="${html(v)}" ${t === "number" ? 'min="1" max="100" step="1"' : ""}>`}</label>`;
    };
    const results = list.filter(
      (x) =>
        (!filter || x.status === filter) &&
        Object.values(x).join(" ").toLowerCase().includes(query.toLowerCase()),
    );
    const assignments = candidates(bookings, undefined, []).filter((o) =>
      identity(o.row, kind),
    );
    const cards = results
      .map(
        (x) =>
          `<article class="advanced-row"><h3>${html(x.name)}</h3><p>${MDHPresentation.badge(x.status, html)} · ${html(kind === "vehicles" ? x.registration + " · " + x.category + " · " + x.capacity + " passenger seats" : x.mobile || "No demo mobile")}</p>${kind === "drivers" ? licenceMarkup(x.expiry, businessDate) : ""}<p class="muted">${assignments.filter((o) => identity(o.row, kind) === x.id).length} saved non-cancelled assignment record(s) · not live availability</p><div class="toolbar"><button type="button" class="btnx secondary" data-transport-edit="${html(x.id)}" ${x.status === "archived" || problem || editId ? "disabled" : ""}>Edit</button><button type="button" class="btnx secondary" data-transport-toggle="${html(x.id)}" ${problem || editId ? "disabled" : ""}>${x.status === "archived" ? "Restore as inactive" : "Archive"}</button></div>${assignments
            .filter((o) => identity(o.row, kind) === x.id)
            .map(
              (o) =>
                `<p class="muted">${html(o.ref)} · ${html(o.row.start || "Unknown start")} to ${html(o.row.end || "Unknown end")}</p>`,
            )
            .join("")}</article>`,
      )
      .join("");
    return `<section class="panel transport-module"><div class="catalogue-heading"><h2>${kind === "vehicles" ? "Vehicle catalogue" : "Driver directory"}</h2><button class="btnx" type="button" data-transport-add ${problem || editId ? "disabled" : ""}>+ Add ${kind === "vehicles" ? "vehicle" : "driver"}</button></div><p class="muted">Fictional staff-only demonstration; no live availability, tariffs or access control.</p><p role="alert" data-transport-error>${html(problem)}</p><div class="fields"><label>Search ${kind}<input data-transport-search ${editId ? "disabled" : ""} value="${html(query)}"></label><label>Status<span class="select-control"><select data-transport-filter ${editId ? "disabled" : ""}>${opt([["", "All"], ...directoryStatuses[kind].map((x) => [x, x[0].toUpperCase() + x.slice(1)])], filter)}</select></span></label></div><p>${results.length} of ${list.length} records</p><div class="transport-cards">${cards || "<p>No matching records.</p>"}</div><div data-transport-editor ${editId ? "" : "hidden"}><h2>${item ? "Edit" : "New"} ${kind === "vehicles" ? "vehicle" : "driver"}</h2><form id="transport-master-form"><div class="fields">${fields.map(field).join("")}</div><label class="check-option"><input type="checkbox" name="synthetic" required> I confirm all entered values are fictional.</label><div class="toolbar"><button type="submit" class="btnx">Save demo record</button><button type="button" class="btnx secondary" data-transport-cancel>Cancel</button></div></form></div></section>`;
  }
  function bind() {
    const view = document.getElementById("view");
    const isPage = () =>
      ["Vehicles", "Drivers"].includes(current) &&
      !!view.querySelector(".transport-module");
    const rerender = (focus) => {
      renderPage();
      if (focus) view.querySelector(focus)?.focus();
    };
    const renderPage = () => {
      const old = view.querySelector(".transport-module");
      if (old) old.outerHTML = render(current, records);
    };
    view.addEventListener("input", (e) => {
      if (!isPage()) return;
      if (e.target.closest("#transport-master-form")) dirty = true;
      if (e.target.matches("[data-transport-search]")) {
        const pos = e.target.selectionStart;
        query = e.target.value;
        rerender("[data-transport-search]");
        view
          .querySelector("[data-transport-search]")
          .setSelectionRange(pos, pos);
      }
    });
    view.addEventListener("change", (e) => {
      if (isPage() && e.target.closest("#transport-master-form")) dirty = true;
      if (isPage() && e.target.matches("[data-transport-filter]")) {
        filter = e.target.value;
        rerender("[data-transport-filter]");
      }
    });
    view.addEventListener("click", (e) => {
      if (!isPage()) return;
      const b = e.target.closest("button");
      if (!b) return;
      const kind = current === "Vehicles" ? "vehicles" : "drivers";
      if (b.hasAttribute("data-transport-add")) {
        editId = "new";
        rerender("#transport-master-form [name=name]");
      } else if (b.dataset.transportEdit) {
        editId = b.dataset.transportEdit;
        rerender("#transport-master-form [name=name]");
      } else if (b.hasAttribute("data-transport-cancel")) {
        if (dirty && !confirm("Discard unsaved transport master changes?"))
          return;
        dirty = false;
        editId = "";
        rerender("[data-transport-add]");
      } else if (b.dataset.transportToggle) {
        const db = read(),
          x = db[kind].find((x) => x.id === b.dataset.transportToggle);
        if (!x || problem) return;
        if (
          !confirm(
            x.status === "archived"
              ? "Restore record as inactive?"
              : "Archive this record? Historical booking references remain.",
          )
        )
          return;
        x.status = x.status === "archived" ? "inactive" : "archived";
        if (write(db)) {
          editId = "";
          rerender("[data-transport-add]");
        } else
          view.querySelector("[data-transport-error]").textContent = problem;
      }
    });
    view.addEventListener("submit", (e) => {
      if (!isPage() || e.target.id !== "transport-master-form") return;
      e.preventDefault();
      const kind = current === "Vehicles" ? "vehicles" : "drivers",
        db = read(),
        error = view.querySelector("[data-transport-error]");
      if (problem) {
        error.textContent = problem;
        return;
      }
      const old = db[kind].find((x) => x.id === editId);
      const fields = Object.fromEntries(new FormData(e.target));
      if (fields.synthetic !== "on") {
        error.textContent = "Confirm fictional data.";
        return;
      }
      delete fields.synthetic;
      const row = {
        ...old,
        ...Object.fromEntries(
          Object.entries(fields).map(([k, v]) => [k, text(v)]),
        ),
        id: old?.id || uid(),
      };
      const invalid = validateMaster(kind, row, db);
      if (invalid) {
        error.textContent = invalid;
        return;
      }
      if (old) db[kind] = db[kind].map((x) => (x.id === old.id ? row : x));
      else db[kind].push(row);
      if (!write(db)) {
        error.textContent = problem;
        return;
      }
      dirty = false;
      editId = "";
      query = "";
      filter = "";
      rerender("[data-transport-add]");
    });
  }
  function resetView() {
    editId = "";
    query = "";
    filter = "";
  }
  return {
    fixture,
    validateMaster,
    cents,
    windowOf,
    overlaps,
    identity,
    candidates,
    issues,
    projection,
    costState,
    recordCost,
    warningAccepted,
    recordWarning,
    read,
    options,
    categories,
    selectIdentity,
    allocationMarkup,
    updateAllocation,
    render,
    bind,
    resetView,
  };
})();
if (typeof module !== "undefined" && module.exports)
  module.exports = MDHTransport;

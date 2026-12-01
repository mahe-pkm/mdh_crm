/* Phase 01F-B3 candidate: reusable demo catalogues; no external services. */
const MDHPackages = (() => {
  const display = typeof module !== 'undefined' && module.exports ? require('./presentation.js') : MDHPresentation;
  const source =
    typeof module !== "undefined"
      ? require("./itinerary-places.js")
      : MDHPlaces;
  const KEY = "mdh-demo-packages-v1",
    copy = (x) => JSON.parse(JSON.stringify(x)),
    text = (x) => String(x ?? "").trim();
  const h = (x) =>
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
    "demo-pkg-" +
    (globalThis.crypto?.randomUUID?.() ||
      Date.now() + "-" + Math.random().toString(36).slice(2));
  const fixture = () => ({
    version: 1,
    archivedPlaces: [],
    activities: [
      {
        id: "demo-activity-1",
        name: "Demo nature walk",
        location: "Munnar",
        unit: "per person",
        referencePrice: "",
        archived: false,
      },
    ],
    packages: [
      {
        id: "demo-package-1",
        name: "Demo Munnar itinerary",
        version: 1,
        archived: false,
        destination: "Munnar",
        description: "Illustrative template only",
        inclusions: "",
        exclusions: "",
        hotelPreference: "",
        transportPreference: "",
        days: [
          { title: "Arrival", placeIds: [], description: "" },
          {
            title: "Sightseeing",
            placeIds: ["mun-mat-1", "mun-mat-2"],
            description: "",
          },
          { title: "Departure", placeIds: [], description: "" },
        ],
        history: [],
      },
    ],
  });
  function validDb(db) {
    const validMaster = (row) =>
      typeof row?.id === "string" &&
      row.id.length > 0 &&
      typeof row.name === "string" &&
      typeof row.archived === "boolean";
    const unique = (rows) =>
      new Set(rows.map((row) => row.id)).size === rows.length;
    const validDays = (days) =>
      Array.isArray(days) &&
      days.every(
        (day) =>
          typeof day?.title === "string" &&
          Array.isArray(day.placeIds) &&
          day.placeIds.every((id) => typeof id === "string"),
      );
    const validVersion = (entry) =>
      Number.isInteger(entry?.version) &&
      entry.version > 0 &&
      validDays(entry.days);
    return (
      db?.version === 1 &&
      Array.isArray(db.archivedPlaces) &&
      db.archivedPlaces.every((id) => typeof id === "string") &&
      Array.isArray(db.activities) &&
      db.activities.every(validMaster) &&
      unique(db.activities) &&
      Array.isArray(db.packages) &&
      db.packages.every(
        (row) =>
          validMaster(row) &&
          validVersion(row) &&
          Array.isArray(row.history) &&
          row.history.every(validVersion),
      ) &&
      unique(db.packages)
    );
  }
  let storageError = "";
  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw === null) {
        storageError = "";
        return fixture();
      }
      const d = JSON.parse(raw);
      if (!validDb(d)) throw Error("Invalid catalogue");
      storageError = "";
      return d;
    } catch (e) {
      storageError =
        "Catalogue storage unavailable or invalid. Existing data has not been overwritten.";
      return {
        version: 1,
        archivedPlaces: [],
        activities: [],
        packages: [],
        unavailable: true,
      };
    }
  }
  function save(next) {
    try {
      if (storageError || !validDb(next)) throw Error("Invalid catalogue");
      localStorage.setItem(KEY, JSON.stringify(next));
      return true;
    } catch (e) {
      storageError =
        "Catalogue could not be saved. Existing data has not been reset.";
      return false;
    }
  }
  const activePlaces = (db) =>
    db.unavailable
      ? []
      : source.filter((x) => !db.archivedPlaces.includes(x.id));
  const filterPlaces = (rows, dest = "", dir = "", q = "") =>
    rows.filter(
      (x) =>
        (!dest || x.destination === dest) &&
        (!dir || x.direction === dir) &&
        (!q ||
          [x.name, x.id, x.destination, x.direction].some((v) =>
            v.toLowerCase().includes(q.toLowerCase()),
          )),
    );
  const placeSnapshot = (x) => ({
    id: x.id,
    name: x.name,
    destination: x.destination,
    direction: x.direction,
    sourceCommit: x.sourceCommit,
  });
  const activitySnapshot = (x) => ({
    id: x.id,
    name: x.name,
    location: x.location,
    unit: x.unit,
  });
  const date = (x) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(x || "")) return "";
    const d = new Date(x + "T00:00:00Z");
    return Number.isFinite(+d) && d.toISOString().slice(0, 10) === x ? x : "";
  };
  function plus(d, n) {
    const x = new Date(d + "T00:00:00Z");
    x.setUTCDate(x.getUTCDate() + n);
    return x.toISOString().slice(0, 10);
  }
  function validatePackage(p, db) {
    if (
      !text(p.name) ||
      !Array.isArray(p.days) ||
      p.days.length < 1 ||
      p.days.length > 60
    )
      return "Enter a name and 1–60 days.";
    const ids = new Set(activePlaces(db).map((x) => x.id));
    for (const d of p.days) {
      if (!text(d.title) || !Array.isArray(d.placeIds))
        return "Each day needs a title.";
      if (new Set(d.placeIds).size !== d.placeIds.length)
        return "Duplicate sightseeing place on a day.";
      if (d.placeIds.some((x) => !ids.has(x)))
        return "A place is missing or archived; review template.";
    }
    return "";
  }
  function materialize(p, start, end, makeId, db) {
    if (!p || p.archived) return { ok: false, error: "Package unavailable." };
    const error = validatePackage(p, db);
    if (error) return { ok: false, error };
    if (
      !date(start) ||
      !date(end) ||
      end < start ||
      !date(plus(start, p.days.length - 1)) ||
      plus(start, p.days.length - 1) > end
    )
      return {
        ok: false,
        error: "Enter a valid travel window covering every package day.",
      };
    const days = p.days.map((d, i) => ({
      id: makeId(),
      date: plus(start, i),
      title: text(d.title),
      origin: "",
      destination: text(p.destination),
      vehicle: "",
      driver: "",
      hotel: "",
      description: text(d.description),
      internal: "",
      overrideReason: "",
      stops: d.placeIds.map((k) => {
        const x = source.find((y) => y.id === k);
        return {
          id: makeId(),
          name: x.name,
          time: "",
          placeId: x.id,
          placeSnapshot: placeSnapshot(x),
        };
      }),
    }));
    const snapshot = {
      id: p.id,
      version: p.version,
      name: p.name,
      destination: p.destination,
      days: copy(p.days),
      description: p.description || "",
      inclusions: p.inclusions || "",
      exclusions: p.exclusions || "",
      hotelPreference: p.hotelPreference || "",
      transportPreference: p.transportPreference || "",
    };
    return { ok: true, days, snapshot };
  }
  function nextVersion(old, entry) {
    return {
      ...copy(entry),
      id: old?.id || entry.id || uid(),
      version: old ? old.version + 1 : 1,
      archived: old?.archived || false,
      history: old
        ? [
            ...copy(old.history),
            Object.fromEntries(
              Object.entries(copy(old)).filter(([k]) => k !== "history"),
            ),
          ]
        : [],
    };
  }
  const opt = (v, l = v, sel = "") =>
    `<option value="${h(v)}" ${v === sel ? "selected" : ""}>${h(l)}</option>`;
  const select = (attrs, options) =>
    `<span class="select-control"><select ${attrs}>${options}</select></span>`;
  function filters(rows, attrs = "data-place-filter") {
    const dest = [...new Set(rows.map((x) => x.destination))];
    return `<div class="pkg-grid"><label>Destination${select(`${attrs}="dest"`, opt("", "All destinations") + dest.map((x) => opt(x)).join(""))}</label><label>Direction${select(`${attrs}="dir"`, opt("", "All directions") + [...new Set(rows.map((x) => x.direction))].map((x) => opt(x)).join(""))}</label><label>Search places<input ${attrs}="search" type="search" placeholder="Name or place ID"></label></div>`;
  }
  function placePicker(row) {
    const db = read();
    return `<details class="pkg-picker" data-place-picker><summary>Add a sightseeing place</summary><p class="muted">Source catalogue · verify attraction details before travel. Does not add a paid activity.</p>${filters(activePlaces(db))}<label>Place${select(
      "data-place-choice",
      opt("", "Select place") +
        activePlaces(db)
          .map((x) =>
            opt(x.id, `${x.name} — ${x.destination} / ${x.directionLabel}`),
          )
          .join(""),
    )}</label><button type="button" class="btnx secondary" data-package-book="place">Add selected place</button><p role="status" data-package-message></p></details>`;
  }
  function filterPicker(panel) {
    if (!panel) return;
    const all = activePlaces(read()),
      dest = panel.querySelector("[data-place-filter=dest]").value,
      dir = panel.querySelector("[data-place-filter=dir]"),
      old = dir.value,
      q = panel.querySelector("[data-place-filter=search]").value;
    const dirs = [...new Set(filterPlaces(all, dest).map((x) => x.direction))];
    dir.innerHTML =
      opt("", "All directions") + dirs.map((x) => opt(x, x, old)).join("");
    if (dirs.includes(old)) dir.value = old;
    const choices = filterPlaces(all, dest, dir.value, q);
    const el = panel.querySelector("[data-place-choice]"),
      prev = el.value;
    el.innerHTML =
      opt("", choices.length ? "Select place" : "No matching places") +
      choices
        .map((x) =>
          opt(x.id, `${x.name} — ${x.destination} / ${x.directionLabel}`),
        )
        .join("");
    if (choices.some((x) => x.id === prev)) el.value = prev;
  }
  function activityPicker(row) {
    return `<details class="pkg-picker" data-activity-picker><summary>Select catalogue activity</summary>${row.activitySnapshot ? `<p>Copied: ${h(row.activitySnapshot.name)}</p>` : ""}<label>Activity${select(
      'aria-label="Catalogue activity"',
      opt("", "Select activity") +
        read()
          .activities.filter((x) => !x.archived)
          .map((x) => opt(x.id, x.name + " — " + x.location))
          .join(""),
    )}</label><button type="button" class="btnx secondary" data-package-book="activity">Copy activity details</button><p role="status" data-package-message></p></details>`;
  }
  function packagePicker(snapshot) {
    return `<details class="pkg-picker" data-package-controls><summary>Apply reusable package itinerary</summary><p class="muted">Only itinerary days and stops are copied. Preferences are reference information; no service or charge is added.</p><p data-package-current>${snapshot ? h("Template source: " + snapshot.name + " · version " + snapshot.version + " (booking may be customised)") : "No template applied"}</p><label>Package${select(
      'aria-label="Package template"',
      opt("", "Select package") +
        read()
          .packages.filter((x) => !x.archived)
          .map((x) =>
            opt(x.id, `${x.name} · ${display.count(x.days.length, "day")} · v${x.version}`),
          )
          .join(""),
    )}</label><button type="button" class="btnx secondary" data-package-book="apply">Copy package itinerary</button><p role="status" data-package-message></p></details>`;
  }
  const btn = (action, id, label) =>
    `<button type="button" class="btnx${action === "new" ? "" : " secondary"}" data-pkg-action="${h(action)}" data-pkg-id="${h(id)}">${h(label)}</button>`;
  let query = "",
    dest = "",
    direction = "",
    archived = "all";
  function catalogueCards(page, db) {
    const q = query.toLowerCase();
    const group = page === "Packages" ? "packages" : "activities";
    return (
      db[group]
        .filter(
          (x) =>
            (!q || x.name.toLowerCase().includes(q)) &&
            (archived === "all" || (archived === "archived") === !!x.archived),
        )
        .map(
          (x) =>
            `<article class="panel pkg-card"><div><strong>${h(x.name)}</strong> ${display.badge(x.archived ? "Archived" : "Active", h)}<p>${h(group === "packages" ? `${x.destination || "Custom"} · ${display.count(x.days.length, "day")} · version ${x.version}` : `${x.location || "Location not recorded"} · ${x.unit || "Unit not recorded"}`)}</p>${group === "packages" ? `<p>${h(x.description)}</p><ol>${x.days.map((d) => `<li>${h(d.title)} · ${display.count(d.placeIds.length, "stop")}</li>`).join("")}</ol><details><summary>Package content &amp; version history (${x.history.length})</summary><p>Inclusions (draft): ${h(x.inclusions || "Not recorded")}</p><p>Exclusions (draft): ${h(x.exclusions || "Not recorded")}</p><p>Hotel preference: ${h(x.hotelPreference || "Not recorded")}</p><p>Transport preference: ${h(x.transportPreference || "Not recorded")}</p>${x.history.map((v) => `<div class="pkg-version"><strong>v${h(v.version)} · ${h(v.name)}</strong><p>${h(v.description)}</p><ol>${(v.days || []).map((d) => `<li>${h(d.title)} · ${h((d.placeIds || []).join(", "))}</li>`).join("")}</ol></div>`).join("")}</details>` : `<p class="muted">Reference price: ${x.referencePrice ? h("₹" + x.referencePrice) : "Not recorded"}</p>`}</div><div class="toolbar">${!x.archived ? btn("edit", x.id, group === "packages" ? "Create revised version" : "Edit") : ""}${btn("toggle", x.id, x.archived ? "Restore" : "Archive")}</div></article>`,
        )
        .join("") || "<p>No matching catalogue records.</p>"
    );
  }
  function placeCards(db) {
    return (
      filterPlaces(source, dest, direction, query)
        .filter(
          (x) =>
            archived === "all" ||
            (archived === "archived") === db.archivedPlaces.includes(x.id),
        )
        .map(
          (x) =>
            `<article class="panel pkg-card"><div><strong>${h(x.name)}</strong><p>${h(x.destination + " · " + x.directionLabel + " · " + x.id)}</p><details><summary>Unreviewed source description</summary>${x.id === "mun-mat-5" ? "<p>Editorial review required. The original description matches the Kundala Lake record and is withheld here.</p>" : `<p>${h(x.shortDesc)}</p><p>${h(x.description)}</p>`}<p>${h(x.distance)}</p><p class="muted">Historical catalogue text; verify accuracy and access.</p></details></div>${btn("place-toggle", x.id, db.archivedPlaces.includes(x.id) ? "Restore" : "Archive")}</article>`,
        )
        .join("") || "<p>No matching sightseeing places.</p>"
    );
  }
  function previewButton(r) {
    return btn("preview", r.id, "Branded itinerary preview");
  }
  function render(page, records) {
    query = "";
    dest = "";
    direction = "";
    archived = "all";
    const db = read();
    const warning = storageError
      ? `<p role="alert">${h(storageError)}</p>`
      : "";
    if (page === "Itineraries")
      return (
        warning +
        `<section class="panel" id="saved-itineraries"><h2>Saved booking itineraries</h2><p class="muted">Customer-safe local previews. No PDF or message is sent.</p><div class="pkg-grid">${records.map((r) => `<article class="pkg-card"><strong>${h(r.reference + " · " + r.name)}</strong>${previewButton(r)}</article>`).join("")}</div></section><section class="panel"><h2>Sightseeing catalogue · ${source.length} source records</h2><p>Imported names and source descriptions are not a confirmation of current access, accuracy or availability.</p><div class="pkg-master-filters">${filters(source, "data-master-filter")}<label>Status${select("data-pkg-status", opt("all", "All") + opt("active", "Active") + opt("archived", "Archived"))}</label></div></section><div id="pkg-results" class="pkg-cards">${placeCards(db)}</div>`
      );
    return (
      warning +
      `<div class="panel"><div class="catalogue-heading"><h2>${page === "Packages" ? "Package catalogue" : "Activity catalogue"}</h2>${btn("new", "", "+ Add " + (page === "Packages" ? "package" : "activity"))}</div><div class="pkg-grid"><label>Search catalogue<input data-pkg-search type="search"></label><label>Status${select("data-pkg-status", opt("all", "All") + opt("active", "Active") + opt("archived", "Archived"))}</label></div><p class="muted">Demo data only. Package templates do not allocate resources or create charges.</p></div><div id="pkg-form-slot"></div><div id="pkg-results" class="pkg-cards">${catalogueCards(page, db)}</div>`
    );
  }
  function field(name, label, value = "", tag = "input") {
    return `<label>${label}${tag === "textarea" ? `<textarea name="${name}" rows="3">${h(value)}</textarea>` : `<input name="${name}" value="${h(value)}">`}</label>`;
  }
  function dayForm(
    d = { title: "", description: "", placeIds: [] },
    db = read(),
  ) {
    const options = source.filter(
      (x) => !db.archivedPlaces.includes(x.id) || d.placeIds.includes(x.id),
    );
    return `<fieldset class="pkg-day"><legend>Template day</legend>${field("dayTitle", "Day title", d.title)}${field("dayDescription", "Customer description", d.description, "textarea")}<label>Ordered stops (one place ID per line)<textarea name="placeIds" rows="3">${h(d.placeIds.join("\n"))}</textarea></label><label>Find place ID${select("data-pkg-day-place", opt("", "Select place") + options.map((x) => opt(x.id, `${x.name} · ${x.destination} · ${x.id}`)).join(""))}</label><div class="toolbar">${btn("day-add-place", "", "Add selected place")}${btn("day-up", "", "Move day up")}${btn("day-down", "", "Move day down")}${btn("day-remove", "", "Remove day")}</div></fieldset>`;
  }
  function showForm(page, item) {
    const pkg = page === "Packages",
      x = item || {};
    const form = `<form id="pkg-master-form" class="panel"><h2>${item ? (pkg ? "New package version" : "Edit activity") : pkg ? "New package" : "New activity"}</h2>${field("name", "Name", x.name)}${pkg ? field("destination", "Destination", x.destination) + field("description", "Description", x.description, "textarea") + field("inclusions", "Inclusions (draft reference)", x.inclusions, "textarea") + field("exclusions", "Exclusions (draft reference)", x.exclusions, "textarea") + field("hotelPreference", "Hotel preference (reference only)", x.hotelPreference) + field("transportPreference", "Transport preference (reference only)", x.transportPreference) + `<div id="pkg-days">${(x.days || [{ title: "", description: "", placeIds: [] }]).map((d) => dayForm(d)).join("")}</div>${btn("add-day", "", "Add day")}` : field("location", "Location", x.location) + field("unit", "Pricing unit (reference)", x.unit) + field("referencePrice", "Synthetic reference price (₹, optional)", x.referencePrice)}<label class="check-option"><input type="checkbox" name="synthetic" required> Synthetic commercial data only</label><p role="alert" id="pkg-form-error"></p><div class="toolbar"><button type="submit" class="btnx">Save ${pkg ? "version" : "activity"}</button>${btn("close-form", "", "Cancel")}</div></form>`;
    const slot = document.getElementById("pkg-form-slot");
    slot.innerHTML = form;
    slot.querySelector("form").dataset.editId = item?.id || "";
    slot.querySelector("form").dataset.editVersion = item?.version || "";
    slot.querySelector("form").dataset.original = item
      ? JSON.stringify(item)
      : "";
    slot.querySelector("[name=name]").focus();
    dirty = true;
  }
  function draftFrom(form) {
    const data = Object.fromEntries(new FormData(form));
    const clean = {};
    for (const k of [
      "name",
      "destination",
      "description",
      "inclusions",
      "exclusions",
      "hotelPreference",
      "transportPreference",
      "location",
      "unit",
      "referencePrice",
    ])
      if (k in data) clean[k] = text(data[k]);
    if (form.querySelector("#pkg-days"))
      clean.days = [...form.querySelectorAll(".pkg-day")].map((d) => ({
        title: text(d.querySelector("[name=dayTitle]").value),
        description: text(d.querySelector("[name=dayDescription]").value),
        placeIds: d
          .querySelector("[name=placeIds]")
          .value.split(/\s+/)
          .filter(Boolean),
      }));
    return clean;
  }
  function uniqueTerms(values) {
    const seen = new Set();
    return values
      .flatMap((value) =>
        typeof value === "string" ? value.split(/\r?\n/) : [],
      )
      .map((line) => line.trim().replace(/^[-*•]\s+/, ""))
      .filter((line) => {
        const key = line.replace(/\s+/g, " ").toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  function safeProjection(r) {
    const defaults = {
      "Cab Only": ["travel", "cab"],
      "Hotel Only": ["hotel"],
      "Tour Package": ["travel", "cab", "hotel", "activity", "itinerary"],
      "Full Kerala Package": [
        "travel",
        "cab",
        "hotel",
        "activity",
        "itinerary",
      ],
      "Activity / Experience": ["activity"],
      "Custom Package": ["travel"],
    };
    const active = Array.isArray(r.services)
      ? r.services
      : defaults[r.type] || [];
    const a = r.advanced || {};
    const pick = (o, keys) =>
      Object.fromEntries(keys.map((k) => [k, o?.[k] ?? ""]));
    const activeRows = (key, legacy) => {
      if (!active.includes(key)) return [];
      const saved = Array.isArray(a[key]) ? a[key] : [];
      return (a.version === 2 ? saved : [legacy, ...saved]).filter(
        (row) => row && text(row.status).toLowerCase() !== "cancelled",
      );
    };
    const projectRows = (rows, keys) =>
      rows
        .map((row) => pick(row, keys))
        .filter((row) => Object.values(row).some(text));
    const cab = activeRows("cab", {
      category: r.vehicle,
      pickup: r.pickup,
      drop: r.drop,
      start: r.start,
      end: r.end,
      inclusions: a.scalars?.cabInclusions,
      exclusions: a.scalars?.cabExclusions,
    });
    const days =
      active.includes("itinerary") && Array.isArray(a.itinerary)
        ? a.itinerary
            .filter(
              (day) =>
                day &&
                ([
                  day.title,
                  day.date,
                  day.origin,
                  day.destination,
                  day.description,
                ].some(text) ||
                  (Array.isArray(day.stops) &&
                    day.stops.some((stop) => text(stop?.name)))),
            )
            .map((day) => ({
              ...pick(day, [
                "date",
                "title",
                "origin",
                "destination",
                "description",
              ]),
              stops: (Array.isArray(day.stops) ? day.stops : [])
                .filter((stop) => text(stop?.name))
                .map((stop) => pick(stop, ["name", "time"])),
            }))
        : [];
    const snapshot = days.length ? a.packageSnapshot : null;
    const terms = (key) =>
      ["cancelled", "lost"].includes(text(r.status).toLowerCase())
        ? []
        : uniqueTerms([...cab.map((leg) => leg[key]), snapshot?.[key]]);
    return {
      name: r.name,
      reference: r.reference,
      type: r.type,
      status: r.status,
      adults: r.adults,
      kids: r.kids,
      start: active.includes("travel") ? r.start : "",
      end: active.includes("travel") ? r.end : "",
      hotel: projectRows(
        activeRows("hotel", {
          property: r.hotel,
          checkin: r.checkin,
          checkout: r.checkout,
          rooms: r.rooms,
          meal: r.meal,
          status: a.scalars?.hotelStatus,
        }),
        [
          "property",
          "destination",
          "roomType",
          "checkin",
          "checkout",
          "rooms",
          "meal",
        ],
      ),
      cab: projectRows(cab, ["category", "pickup", "drop", "start", "end"]),
      activity: projectRows(
        activeRows("activity", { name: r.activity, date: r.activitydate }),
        ["name", "date", "location", "participants"],
      ),
      days,
      inclusions: terms("inclusions"),
      exclusions: terms("exclusions"),
      legacyItinerary: active.includes("itinerary") ? r.itinerary : "",
      pending: active.includes("itinerary") && r.itineraryPending,
      total: r.total,
      paid: r.paid,
    };
  }
  function documentMarkup(r, dates) {
    const x = safeProjection(r);
    const join = (values) =>
      values
        .filter((v) => text(v))
        .map(h)
        .join(" · ");
    const list = (name, items) =>
      items.length
        ? `<section><h3>${name}</h3><ul>${items.map((v) => `<li>${v}</li>`).join("")}</ul></section>`
        : "";
    return `<article class="pkg-document"><div class="pkg-doc-hero"><img src="assets/itinerary-brand/logo.webp" alt="Munnar Dreams Holidays"><div><p>Your travel plan</p><h2>Hello, ${h(x.name || "Guest")}</h2><p>${h(x.reference)} · ${h(x.type)}</p></div></div><div class="pkg-doc-content"><p class="pkg-doc-notice">Demo preview · Not issued · Check arrangements before travel.</p><section><h3>Trip summary</h3><p>${join([dates?.start ?? x.start, dates?.end ?? x.end].map(display.date)) || "Travel dates not recorded in this service"}</p><p>${h(display.count(x.adults ?? 0, "adult"))} · ${h(display.count(x.kids ?? 0, "child", "children"))}</p></section><div class="pkg-doc-separator pkg-doc-sep1" aria-hidden="true"></div>${list(
      "Accommodation",
      x.hotel.map((o) => join(Object.entries(o).map(([key, value]) => key === "meal" ? display.meal(value) : display.date(value)))),
    )}${list(
      "Transport",
      x.cab.map((o) => join(Object.values(o).map(display.date))),
    )}${list(
      "Activities",
      x.activity.map((o) => join(Object.values(o).map(display.date))),
    )}<div class="pkg-doc-separator pkg-doc-sep2" aria-hidden="true"></div><section><h3>Your itinerary</h3>${x.pending ? "<p>Itinerary pending</p>" : ""}${x.legacyItinerary ? `<p>${h(x.legacyItinerary)}</p>` : ""}${x.days.map((d, i) => `<div class="pkg-doc-day"><h4>${join(["Day " + (i + 1), display.date(d.date), d.title])}</h4><p>${join([d.origin, d.destination, d.description])}</p><ol>${d.stops.map((s) => `<li>${join([s.time, s.name])}</li>`).join("")}</ol></div>`).join("") || "<p>No structured days recorded.</p>"}</section>${list("Inclusions", x.inclusions.map(h))}${list("Exclusions", x.exclusions.map(h))}<section class="pkg-doc-total"><h3>Recorded booking amounts</h3><p>Total ${money(paise(x.total))} · Paid ${money(paise(x.paid))} · ${h(balanceText(paise(x.total) - paise(x.paid)))}</p></section></div></article>`;
  }
  let previewTrigger;
  function openPreview(trigger) {
    const r = records.find((row) => row.id === trigger.dataset.pkgId);
    if (!r) return;
    previewTrigger = trigger;
    let slot = document.getElementById("pkg-preview-slot");
    if (!slot) {
      slot = document.createElement("section");
      slot.id = "pkg-preview-slot";
      slot.setAttribute("aria-label", "Branded itinerary preview");
      const anchor =
        document.getElementById("saved-itineraries") ||
        trigger.closest(".toolbar");
      anchor.after(slot);
      slot.addEventListener("keydown", (event) => {
        if (
          event.key !== "Escape" ||
          event.defaultPrevented ||
          event.isComposing
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        closePreview();
      });
    }
    slot.innerHTML = `<div class="toolbar">${btn("close-preview", "", "Close preview")}</div>${documentMarkup(r, tripDates(r))}`;
    slot.tabIndex = -1;
    slot.focus({ preventScroll: true });
    slot.scrollIntoView({ block: "start", behavior: "instant" });
  }
  function closePreview() {
    document.getElementById("pkg-preview-slot")?.remove();
    if (previewTrigger?.isConnected) previewTrigger.focus();
    previewTrigger = null;
  }
  function repaint() {
    const target = document.getElementById("pkg-results");
    if (target)
      target.innerHTML =
        current === "Itineraries"
          ? placeCards(read())
          : catalogueCards(current, read());
  }
  function bind() {
    const view = document.getElementById("view");
    view.addEventListener("input", (e) => {
      const t = e.target;
      if (t.matches("[data-pkg-search]")) {
        query = t.value;
        repaint();
      }
      if (t.matches("[data-master-filter=search]")) {
        query = t.value;
        repaint();
      }
    });
    view.addEventListener("change", (e) => {
      const t = e.target;
      if (t.matches("[data-pkg-status]")) {
        archived = t.value;
        repaint();
      }
      if (t.matches("[data-master-filter=dest]")) {
        dest = t.value;
        direction = "";
        const el = view.querySelector("[data-master-filter=dir]");
        el.innerHTML =
          opt("", "All directions") +
          [...new Set(filterPlaces(source, dest).map((x) => x.direction))]
            .map((x) => opt(x))
            .join("");
        repaint();
      }
      if (t.matches("[data-master-filter=dir]")) {
        direction = t.value;
        repaint();
      }
    });
    view.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pkg-action]");
      if (!b) return;
      const a = b.dataset.pkgAction,
        id = b.dataset.pkgId;
      if (a === "preview") {
        openPreview(b);
        return;
      }
      if (a === "close-preview") {
        closePreview();
        return;
      }
      if (a === "close-form") {
        if (!confirm("Discard unsaved catalogue changes?")) return;
        dirty = false;
        document.getElementById("pkg-form-slot").innerHTML = "";
        return;
      }
      if (a === "add-day") {
        document
          .getElementById("pkg-days")
          .insertAdjacentHTML("beforeend", dayForm());
        return;
      }
      if (a.startsWith("day-")) {
        const d = b.closest(".pkg-day");
        if (a === "day-remove") {
          if (confirm("Remove this template day?")) d.remove();
        } else if (a === "day-up" && d.previousElementSibling)
          d.parentElement.insertBefore(d, d.previousElementSibling);
        else if (a === "day-down" && d.nextElementSibling)
          d.parentElement.insertBefore(d.nextElementSibling, d);
        else if (a === "day-add-place") {
          const id = d.querySelector("[data-pkg-day-place]").value,
            t = d.querySelector("[name=placeIds]");
          if (id && !t.value.split(/\s+/).includes(id))
            t.value = (t.value.trim() + "\n" + id).trim();
        }
        return;
      }
      const db = read();
      if (storageError) {
        toast(storageError);
        return;
      }
      const group = current === "Packages" ? "packages" : "activities";
      if (a === "new" || a === "edit") {
        if (dirty && !confirm("Discard unsaved catalogue changes?")) return;
        const item = db[group].find((x) => x.id === id);
        if (a === "edit" && (!item || item.archived)) {
          toast("Catalogue record is no longer editable.");
          repaint();
          return;
        }
        showForm(current, item);
        return;
      }
      if (dirty) {
        toast("Save or cancel the open form first.");
        return;
      }
      if (a === "toggle" || a === "place-toggle") {
        if (
          !confirm(
            "Change archive status? Existing booking snapshots remain unchanged.",
          )
        )
          return;
        if (a === "place-toggle")
          db.archivedPlaces = db.archivedPlaces.includes(id)
            ? db.archivedPlaces.filter((x) => x !== id)
            : [...db.archivedPlaces, id];
        else {
          const x = db[group].find((x) => x.id === id);
          if (!x) return;
          x.archived = !x.archived;
        }
        if (save(db)) repaint();
        else toast(storageError);
      }
    });
    view.addEventListener("submit", (e) => {
      const form = e.target;
      if (form.id !== "pkg-master-form") return;
      e.preventDefault();
      const db = read(),
        error = document.getElementById("pkg-form-error"),
        group = current === "Packages" ? "packages" : "activities",
        entry = draftFrom(form),
        old = db[group].find((x) => x.id === form.dataset.editId);
      if (storageError) {
        error.textContent = storageError;
        return;
      }
      if (!form.elements.synthetic.checked) {
        error.textContent = "Use synthetic data only.";
        return;
      }
      if (
        form.dataset.editId &&
        (!old || old.archived || JSON.stringify(old) !== form.dataset.original)
      ) {
        error.textContent = "Catalogue record changed; reopen it.";
        return;
      }
      const validation =
        group === "packages"
          ? validatePackage(entry, db)
          : !entry.name
            ? "Enter an activity name."
            : entry.referencePrice &&
                !/^\d{1,10}(\.\d{1,2})?$/.test(entry.referencePrice)
              ? "Enter a valid reference amount."
              : "";
      if (validation) {
        error.textContent = validation;
        return;
      }
      const updated =
        group === "packages"
          ? nextVersion(old, entry)
          : { ...entry, id: old?.id || uid(), archived: false };
      db[group] = old
        ? db[group].map((x) => (x.id === old.id ? updated : x))
        : [...db[group], updated];
      if (!save(db)) {
        error.textContent = storageError;
        return;
      }
      dirty = false;
      document.getElementById("pkg-form-slot").innerHTML = "";
      repaint();
      toast("Demo catalogue saved.");
    });
  }
  return {
    KEY,
    fixture,
    validDb,
    read,
    activePlaces,
    filterPlaces,
    placeSnapshot,
    activitySnapshot,
    validatePackage,
    materialize,
    nextVersion,
    safeProjection,
    render,
    bind,
    placePicker,
    filterPicker,
    activityPicker,
    packagePicker,
    previewButton,
    documentMarkup,
  };
})();
if (typeof module !== "undefined") module.exports = MDHPackages;

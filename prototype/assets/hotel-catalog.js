/* MDH Phase 01F-B1. Fictional demo data only; not an authenticated supplier system. */
const MDHHotels = (() => {
  const KEY = "mdh-demo-hotels-v1",
    MAX = 999999999999;
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const str = (x) => String(x ?? "").trim();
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
  const date = (x) =>
    typeof x === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(x) &&
    Number.isFinite(Date.parse(x)) &&
    new Date(x).toISOString().slice(0, 10) === x;
  const integer = (x, min = 0, max = 999999) =>
    /^\d+$/.test(str(x)) &&
    Number.isSafeInteger(Number(x)) &&
    Number(x) >= min &&
    Number(x) <= max;
  const moneyValue = (x) => {
    const m = str(x).match(/^(\d{1,10})(?:\.(\d{1,2}))?$/);
    return m ? Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0")) : null;
  };
  const rupees = (p) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(p / 100);
  const uid = () =>
    globalThis.crypto?.randomUUID?.() ||
    "demo-" + Date.now() + "-" + Math.random().toString(36).slice(2);
  const day = (d, n) =>
    new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
  const meals = ["CP", "MAP", "AP", "EP"];
  const countKeys = ["extraAdults", "childWithBed", "childWithoutBed"];
  const extraKeys = ["adultPaise", "childBedPaise", "childNoBedPaise"];
  const fixture = () => ({
    version: 1,
    synthetic: true,
    hotels: [
      {
        id: "demo-hotel-1",
        name: "Demo Fern Lodge",
        destination: "Munnar",
        category: "Deluxe",
        address: "Fictional property",
        contact: "",
        notes: "Demo only",
        active: true,
      },
      {
        id: "demo-hotel-2",
        name: "Demo Hill Retreat",
        destination: "Marayoor",
        category: "Premium",
        address: "Fictional property",
        contact: "",
        notes: "Demo only",
        active: true,
      },
    ],
    rooms: [
      {
        id: "demo-room-1",
        hotelId: "demo-hotel-1",
        name: "Demo Garden Room",
        maxGuests: 4,
        inventory: 6,
        active: true,
      },
      {
        id: "demo-room-2",
        hotelId: "demo-hotel-2",
        name: "Demo Suite",
        maxGuests: 4,
        inventory: 3,
        active: true,
      },
    ],
    rates: [
      {
        id: "demo-rate-1",
        hotelId: "demo-hotel-1",
        roomId: "demo-room-1",
        label: "Demo regular",
        from: "2026-12-01",
        to: "2026-12-19",
        meal: "CP",
        occupancy: 2,
        basePaise: 217300,
        rackPaise: 300000,
        adultPaise: 53000,
        childBedPaise: 39000,
        childNoBedPaise: 21000,
        tax: "included",
        supplementPaise: 0,
        supplementBasis: "room",
        supplementFrom: "",
        supplementTo: "",
        status: "active",
        synthetic: true,
      },
      {
        id: "demo-rate-2",
        hotelId: "demo-hotel-1",
        roomId: "demo-room-1",
        label: "Demo festive",
        from: "2026-12-20",
        to: "2027-01-10",
        meal: "CP",
        occupancy: 2,
        basePaise: 327900,
        rackPaise: 400000,
        adultPaise: 63000,
        childBedPaise: 49000,
        childNoBedPaise: 31000,
        tax: "included",
        supplementPaise: 42000,
        supplementBasis: "room",
        supplementFrom: "2026-12-24",
        supplementTo: "2026-12-25",
        status: "active",
        synthetic: true,
      },
      {
        id: "demo-rate-3",
        hotelId: "demo-hotel-2",
        roomId: "demo-room-2",
        label: "Demo MAP",
        from: "2026-12-01",
        to: "2027-01-31",
        meal: "MAP",
        occupancy: 2,
        basePaise: 441100,
        rackPaise: null,
        adultPaise: null,
        childBedPaise: null,
        childNoBedPaise: null,
        tax: "included",
        supplementPaise: 0,
        supplementBasis: "room",
        supplementFrom: "",
        supplementTo: "",
        status: "active",
        synthetic: true,
      },
    ],
  });
  function validateRate(r, c) {
    const room = c.rooms.find(
        (x) => x.id === r.roomId && x.hotelId === r.hotelId,
      ),
      errs = [];
    if (
      !room ||
      !room.active ||
      !c.hotels.some((h) => h.id === r.hotelId && h.active)
    )
      errs.push("Select an active property and room.");
    if (!str(r.label) || !date(r.from) || !date(r.to) || r.from > r.to)
      errs.push("Enter a label and valid inclusive rate dates.");
    if (
      !meals.includes(r.meal) ||
      !room ||
      !integer(r.occupancy, 1, room.maxGuests)
    )
      errs.push("Check meal plan and occupancy.");
    if (!integer(r.basePaise, 0, MAX) || r.synthetic !== true)
      errs.push("A valid synthetic base rate is required.");
    for (const k of ["rackPaise", ...extraKeys])
      if (r[k] != null && !integer(r[k], 0, MAX))
        errs.push("Invalid optional price.");
    if (!["included", "excluded", "unknown"].includes(r.tax))
      errs.push("Select tax basis.");
    if (
      !integer(r.supplementPaise, 0, MAX) ||
      !["room", "person"].includes(r.supplementBasis)
    )
      errs.push("Invalid supplement.");
    if (
      r.supplementPaise > 0 &&
      (!date(r.supplementFrom) ||
        !date(r.supplementTo) ||
        r.supplementFrom > r.supplementTo ||
        r.supplementFrom < r.from ||
        r.supplementTo > r.to)
    )
      errs.push("Supplement dates must be inside the rate period.");
    return [...new Set(errs)];
  }
  function overlaps(r, c, predecessorId = null) {
    return c.rates.some(
      (x) =>
        x.id !== r.id &&
        x.id !== predecessorId &&
        x.status === "active" &&
        x.hotelId === r.hotelId &&
        x.roomId === r.roomId &&
        x.meal === r.meal &&
        Number(x.occupancy) === Number(r.occupancy) &&
        x.from <= r.to &&
        r.from <= x.to,
    );
  }
  function calculate(c, q, asOf = "") {
    const fail = (message) => ({ ok: false, message });
    const h = c.hotels.find((x) => x.id === q.hotelId && x.active),
      r = c.rooms.find(
        (x) => x.id === q.roomId && x.hotelId === q.hotelId && x.active,
      );
    if (!h || !r) return fail("Select an active demo hotel and room.");
    if (!date(q.checkin) || !date(q.checkout) || q.checkout <= q.checkin)
      return fail("Enter ordered stay dates.");
    const n = (Date.parse(q.checkout) - Date.parse(q.checkin)) / 86400000;
    if (n > 366) return fail("Demo calculator supports up to 366 nights.");
    if (
      !integer(q.rooms, 1, 999) ||
      !integer(q.occupancy, 1, r.maxGuests) ||
      !meals.includes(q.meal) ||
      countKeys.some((k) => !integer(q[k] ?? 0, 0, 9999))
    )
      return fail("Check room count, meal, occupancy and extra guest counts.");
    const rooms = Number(q.rooms),
      occupancy = Number(q.occupancy),
      counts = countKeys.map((k) => Number(q[k] ?? 0));
    const guests = rooms * occupancy + counts.reduce((a, b) => a + b, 0);
    if (guests > rooms * r.maxGuests)
      return fail("Guest count exceeds configured demo room capacity.");
    const nights = [];
    let total = 0;
    for (let i = 0; i < n; i++) {
      const d = day(q.checkin, i),
        matches = c.rates.filter(
          (x) =>
            x.status === "active" &&
            x.synthetic === true &&
            (!asOf || x.to >= asOf) &&
            x.hotelId === h.id &&
            x.roomId === r.id &&
            x.meal === q.meal &&
            Number(x.occupancy) === occupancy &&
            x.from <= d &&
            d <= x.to,
        );
      if (matches.length !== 1)
        return fail(
          `${d}: ${matches.length ? "overlapping rates; review required" : "no approved matching rate"}.`,
        );
      const rate = matches[0];
      if (validateRate(rate, c).length)
        return fail(`${d}: invalid rate configuration.`);
      if (rate.tax !== "included")
        return fail(
          `${d}: tax basis is not resolved. Use a documented manual estimate, not an automatic total.`,
        );
      if (extraKeys.some((k, i) => counts[i] > 0 && rate[k] == null))
        return fail(`${d}: an extra-guest rate is missing.`);
      const base = rate.basePaise * rooms,
        extras = extraKeys.reduce(
          (s, k, i) => s + (rate[k] || 0) * counts[i],
          0,
        ),
        supplement =
          rate.supplementPaise > 0 &&
          rate.supplementFrom <= d &&
          d <= rate.supplementTo
            ? rate.supplementPaise *
              (rate.supplementBasis === "person" ? guests : rooms)
            : 0;
      const amount = base + extras + supplement;
      total += amount;
      if (!Number.isSafeInteger(total) || total > MAX)
        return fail("Estimate exceeds supported monetary range.");
      nights.push({
        date: d,
        rateId: rate.id,
        rateVersion: copy(rate),
        basePaise: base,
        extrasPaise: extras,
        supplementPaise: supplement,
        totalPaise: amount,
      });
    }
    return {
      ok: true,
      hotel: copy(h),
      room: copy(r),
      query: copy(q),
      currency: "INR",
      totalPaise: total,
      nights,
      synthetic: true,
    };
  }
  let storageError = "";
  function uniqueIds(rows) {
    return new Set(rows.map((row) => row.id)).size === rows.length;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        storageError = "";
        return fixture();
      }
      const c = JSON.parse(raw);
      if (
        c.version !== 1 ||
        c.synthetic !== true ||
        !["hotels", "rooms", "rates"].every(
          (k) =>
            Array.isArray(c[k]) &&
            c[k].every((row) => row && typeof row.id === "string" && row.id) &&
            uniqueIds(c[k]),
        ) ||
        !c.hotels.every(
          (h) =>
            typeof h.name === "string" &&
            typeof h.destination === "string" &&
            typeof h.active === "boolean",
        ) ||
        !c.rooms.every(
          (r) =>
            typeof r.name === "string" &&
            typeof r.active === "boolean" &&
            integer(r.maxGuests, 1, 30) &&
            c.hotels.some((hotel) => hotel.id === r.hotelId),
        ) ||
        !c.rates.every(
          (r) =>
            r.synthetic === true &&
            date(r.from) &&
            date(r.to) &&
            r.from <= r.to &&
            integer(r.occupancy, 1, 30) &&
            integer(r.basePaise, 0, MAX) &&
            ["staged", "active", "archived"].includes(r.status) &&
            c.rooms.some(
              (room) => room.id === r.roomId && room.hotelId === r.hotelId,
            ),
        )
      )
        throw Error("Invalid catalogue");
      storageError = "";
      return c;
    } catch (e) {
      storageError =
        "Demo catalogue storage unavailable or invalid. Existing data was not overwritten.";
      return fixture();
    }
  }
  function save(mutator) {
    const c = load();
    if (storageError) throw Error(storageError);
    mutator(c);
    try {
      localStorage.setItem(KEY, JSON.stringify(c));
    } catch {
      throw Error(
        "Demo catalogue could not be saved. Existing data was not overwritten. Retry after restoring browser storage.",
      );
    }
    return c;
  }
  const options = (items, value, label = (x) => x.name) =>
    '<option value="">Select</option>' +
    items
      .map(
        (x) =>
          `<option value="${html(x.id)}" ${x.id === value ? "selected" : ""}>${html(label(x))}</option>`,
      )
      .join("");
  const opts = (items, value) =>
    items
      .map(
        (x) =>
          `<option ${x === value ? "selected" : ""} value="${html(x)}">${html(x)}</option>`,
      )
      .join("");
  const input = (name, label, value = "", type = "text", attrs = "") =>
    `<label>${html(label)}<input name="${name}" type="${type}" value="${html(value)}" ${attrs}></label>`;
  const select = (name, label, content) =>
    `<label>${html(label)}<span class="select-control"><select name="${name}">${content}</select></span></label>`;
  const btn = (action, label, value = "") =>
    `<button type="button" class="btnx${action === "add-hotel" ? "" : " secondary"}" data-hotel-action="${action}" data-hotel-id="${html(value)}">${label}</button>`;
  let selected = "",
    query = "",
    dest = "",
    editing = null;
  function propertyCards(c) {
    const matches = c.hotels.filter(
      (hotel) =>
        (!dest || hotel.destination === dest) &&
        [hotel.name, hotel.destination, hotel.category]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
    return (
      matches
        .map(
          (hotel) => `
      <article class="advanced-row">
        <h3>${html(hotel.name)}</h3>
        <p>${html(hotel.destination)} · ${html(hotel.category)} · ${MDHPresentation.badge(hotel.active ? "active" : "archived", html)}</p>
        <p class="muted">Room categories: ${c.rooms.filter((room) => room.hotelId === hotel.id).length}</p>
        ${btn("open", "Manage", hotel.id)}
      </article>`,
        )
        .join("") || "<p>No matching demo hotels.</p>"
    );
  }

  function roomCard(room) {
    return `
      <article class="advanced-row">
        <strong>${html(room.name)}</strong>
        <p>Max ${html(room.maxGuests)} guests · Reference inventory ${html(room.inventory ?? "unknown")} · ${MDHPresentation.badge(room.active ? "active" : "archived", html)}</p>
        ${btn("edit-room", "Edit room", room.id)}
        ${btn("toggle-room", room.active ? "Archive room" : "Restore room", room.id)}
      </article>`;
  }

  function rateCard(rate, c, asOf) {
    const room = c.rooms.find((entry) => entry.id === rate.roomId);
    const predecessor = c.rates.find(
      (entry) => entry.id === rate.replacesRateId,
    );
    const optionalMoney = (value) =>
      value == null ? "Not provided" : rupees(value);
    const actions = [btn("clone-rate", "Stage new version", rate.id)];
    if (rate.status === "staged") {
      actions.push(btn("activate-rate", "Activate demo rate", rate.id));
      if (predecessor?.status === "active")
        actions.push(
          btn("replace-rate", "Activate and archive previous version", rate.id),
        );
    }
    if (rate.status !== "archived")
      actions.push(
        btn(
          "archive-rate",
          rate.status === "staged" ? "Archive staged rate" : "Archive rate",
          rate.id,
        ),
      );
    return `
      <article class="advanced-row">
        <strong>${html(rate.label)}</strong>
        <p>${html(room?.name || "Unknown room")} · ${html(rate.meal)} · ${html(rate.occupancy)} base guests/room</p>
        <p>${html(rate.from)} to ${html(rate.to)}</p>
        <p>B2B ${rupees(rate.basePaise)} / room / night · Tax ${html(rate.tax)}<br>Rack ${optionalMoney(rate.rackPaise)}</p>
        <p>Extra adult ${optionalMoney(rate.adultPaise)} · Child with bed ${optionalMoney(rate.childBedPaise)} · Child without bed ${optionalMoney(rate.childNoBedPaise)}</p>
        ${rate.supplementPaise > 0 ? `<p>Supplement ${rupees(rate.supplementPaise)} per ${html(rate.supplementBasis)} per night, ${html(rate.supplementFrom)} to ${html(rate.supplementTo)}</p>` : ""}
        <p>${MDHPresentation.badge(rate.status, html)}${rate.to < asOf ? " · Historical" : ""}${predecessor ? ` · Based on ${html(predecessor.label)}` : ""}</p>
        ${actions.join(" ")}
      </article>`;
  }

  function render() {
    const c = load();
    const hotel = c.hotels.find((entry) => entry.id === selected);
    const rooms = c.rooms.filter((room) => room.hotelId === selected);
    const rates = c.rates.filter((rate) => rate.hotelId === selected);
    const destinations = [
      ...new Set(c.hotels.map((entry) => entry.destination)),
    ].sort();
    const asOf = today();
    return `
      <section class="panel hotel-module">
        <div class="hotel-heading">
          <div><h2>Hotel catalogue</h2><p class="muted">Fictional properties and supplier rates. No live availability.</p></div>
          ${btn("add-hotel", "+ Add demo hotel")}
        </div>
        <p class="hotel-alert" role="status" id="hotel-message">${html(storageError)}</p>
        <div class="fields hotel-filters">
          ${input("hotel-search", "Search properties", query)}
          ${select("hotel-destination", "Destination", '<option value="">All destinations</option>' + opts(destinations, dest))}
        </div>
        <div id="hotel-list" class="hotel-cards">${propertyCards(c)}</div>
      </section>
      ${
        hotel
          ? `<section class="panel hotel-module" id="hotel-property">
        <div class="hotel-heading">
          <h2 tabindex="-1">${html(hotel.name)}</h2>
          <div>${btn("edit-hotel", "Edit property", hotel.id)} ${btn("toggle-hotel", hotel.active ? "Archive property" : "Restore property", hotel.id)}</div>
        </div>
        ${[hotel.address, hotel.contact, hotel.notes].filter(Boolean).length ? `<p>${[hotel.address, hotel.contact, hotel.notes].filter(Boolean).map(html).join(" · ")}</p>` : ""}
        <div class="hotel-heading"><h3>Room categories</h3>${btn("add-room", "+ Add room", hotel.id)}</div>
        <div class="hotel-cards">${rooms.map(roomCard).join("") || "<p>No room categories.</p>"}</div>
        <div class="hotel-heading"><h3>Versioned supplier rates</h3>${btn("add-rate", "+ Stage demo rate", hotel.id)}</div>
        <p class="muted">Rate periods include both dates. Stay estimates exclude checkout. Stage a new version to change an active rate.</p>
        <div class="hotel-cards">${rates.map((rate) => rateCard(rate, c, asOf)).join("") || "<p>No rate versions.</p>"}</div>
      </section>`
          : ""
      }
      <section class="panel hotel-module">
        <h2>Supplier import staging</h2>
        <p>Use fictional manual rate rows here. Real workbooks require a separate, authenticated import workflow.</p>
      </section>
      <section id="hotel-edit" class="panel hotel-module" hidden></section>`;
  }
  function showEditor(kind, id) {
    if (dirty && !confirm("Discard unsaved demo catalogue changes?")) return;
    dirty = false;
    const c = load();
    let data =
      kind === "hotel"
        ? c.hotels.find((x) => x.id === id)
        : kind === "room"
          ? c.rooms.find((x) => x.id === id)
          : c.rates.find((x) => x.id === id);
    data = data || {};
    editing = {
      kind,
      id: kind === "rate" ? null : id,
      sourceRateId: kind === "rate" ? id : null,
    };
    const target = document.getElementById("hotel-edit");
    let fields = "";
    if (kind === "hotel")
      fields =
        input(
          "name",
          "Property name",
          data.name,
          "text",
          'required maxlength="120"',
        ) +
        input(
          "destination",
          "Destination",
          data.destination,
          "text",
          'required maxlength="100"',
        ) +
        input("category", "Category", data.category) +
        input("address", "Demo address", data.address) +
        input("contact", "Demo contact", data.contact) +
        input("notes", "Demo notes", data.notes);
    else if (kind === "room")
      fields =
        input(
          "name",
          "Room category",
          data.name,
          "text",
          'required maxlength="120"',
        ) +
        input(
          "maxGuests",
          "Maximum guests per room",
          data.maxGuests ?? 2,
          "number",
          'required min="1" max="30" step="1"',
        ) +
        input(
          "inventory",
          "Reference room inventory (optional)",
          data.inventory ?? "",
          "number",
          'min="0" max="9999" step="1"',
        );
    else
      fields =
        select(
          "roomId",
          "Room",
          options(
            c.rooms.filter((r) => r.hotelId === selected && r.active),
            data.roomId,
          ),
        ) +
        input(
          "label",
          "Rate version label",
          data.label || "",
          "text",
          "required",
        ) +
        input("from", "Valid from", data.from, "date", "required") +
        input("to", "Valid through (inclusive)", data.to, "date", "required") +
        select("meal", "Meal plan", opts(meals, data.meal || "CP")) +
        input(
          "occupancy",
          "Base guests per room",
          data.occupancy ?? 2,
          "number",
          'min="1" max="30" required',
        ) +
        [
          ["basePaise", "B2B room price (₹)"],
          ["rackPaise", "Rack price (optional ₹)"],
          ["adultPaise", "Extra adult per night (₹)"],
          ["childBedPaise", "Child with bed per night (₹)"],
          ["childNoBedPaise", "Child without bed per night (₹)"],
          ["supplementPaise", "Supplement per night (₹)"],
        ]
          .map(([k, l]) =>
            input(
              k,
              l,
              data[k] == null ? "" : (data[k] / 100).toFixed(2),
              "number",
              `min="0" step="0.01" max="9999999999.99" ${k === "basePaise" ? "required" : ""}`,
            ),
          )
          .join("") +
        select(
          "tax",
          "Tax basis",
          opts(["included", "excluded", "unknown"], data.tax || "unknown"),
        ) +
        select(
          "supplementBasis",
          "Supplement basis",
          opts(["room", "person"], data.supplementBasis || "room"),
        ) +
        input(
          "supplementFrom",
          "Supplement from",
          data.supplementFrom,
          "date",
        ) +
        input("supplementTo", "Supplement through", data.supplementTo, "date");
    target.hidden = false;
    target.innerHTML = `<h2 tabindex="-1">${kind === "rate" ? "Stage synthetic rate" : id ? "Edit demo " + kind : "Add demo " + kind}</h2><p class="muted">Fictional data only. Do not enter actual supplier information.</p><form id="hotel-form"><div class="fields">${fields}</div><label class="check-option"><input type="checkbox" name="synthetic" required> I confirm these are fictional demo records.</label><p role="alert" id="hotel-form-error"></p><div class="toolbar"><button type="submit" class="btnx">Save ${kind === "rate" ? "staged version" : "demo record"}</button>${btn("cancel-edit", "Cancel")}</div></form>`;
    target.querySelector("h2").focus();
    target.scrollIntoView({ block: "nearest" });
  }
  function refreshPage() {
    document.getElementById("view").innerHTML =
      '<div class="notice">Prototype · Synthetic data only · No live supplier data</div>' +
      title("Hotels", "Hotel master and B2B rate management — demo") +
      render();
  }
  function action(e) {
    const b = e.target.closest("[data-hotel-action]");
    if (!b) return;
    const a = b.dataset.hotelAction,
      id = b.dataset.hotelId;
    try {
      if (a === "open") {
        if (dirty && !confirm("Discard unsaved demo catalogue changes?"))
          return;
        dirty = false;
        editing = null;
        selected = id;
        refreshPage();
        document.querySelector("#hotel-property h2").focus();
        return;
      }
      if (a === "cancel-edit") {
        if (dirty && !confirm("Discard unsaved demo catalogue changes?"))
          return;
        dirty = false;
        editing = null;
        document.getElementById("hotel-edit").hidden = true;
        return;
      }
      if (a === "add-hotel" || a === "edit-hotel")
        return showEditor("hotel", a === "edit-hotel" ? id : null);
      if (a === "add-room" || a === "edit-room")
        return showEditor("room", a === "edit-room" ? id : null);
      if (a === "add-rate" || a === "clone-rate")
        return showEditor("rate", a === "clone-rate" ? id : null);
      if (dirty && !confirm("Discard unsaved demo catalogue changes?")) return;
      if (
        !confirm(
          a === "replace-rate"
            ? "Activate this version and archive the previous version together?"
            : "Apply this change to fictional catalogue records? Existing booking snapshots remain unchanged.",
        )
      )
        return;
      save((c) => {
        if (a === "toggle-hotel" || a === "toggle-room") {
          const x = c[a === "toggle-hotel" ? "hotels" : "rooms"].find(
            (x) => x.id === id,
          );
          if (!x) throw Error("Record not found.");
          x.active = !x.active;
          return;
        }
        const r = c.rates.find((x) => x.id === id);
        if (!r) throw Error("Rate not found.");
        if (a === "archive-rate" && ["active", "staged"].includes(r.status)) {
          r.status = "archived";
          r.archivedAt = new Date().toISOString();
          return;
        }
        if (
          !["activate-rate", "replace-rate"].includes(a) ||
          r.status !== "staged"
        )
          throw Error(
            "This staged version is no longer available for activation.",
          );
        const predecessor =
          a === "replace-rate"
            ? c.rates.find((entry) => entry.id === r.replacesRateId)
            : null;
        if (
          a === "replace-rate" &&
          (predecessor?.status !== "active" ||
            ["hotelId", "roomId", "meal", "occupancy"].some(
              (key) => String(r[key]) !== String(predecessor[key]),
            ))
        )
          throw Error(
            "Replacement requires an active previous version for the same property, room, meal and occupancy.",
          );
        const errors = validateRate(r, c);
        if (r.to < today())
          errors.push("Historical rates cannot be activated.");
        if (r.tax !== "included")
          errors.push(
            "Only explicit tax-inclusive synthetic rates can be activated in this demo.",
          );
        if (overlaps(r, c, predecessor?.id))
          errors.push(
            "Overlapping active rate. Resolve the conflict before activation.",
          );
        if (errors.length) throw Error(errors.join(" "));
        const timestamp = new Date().toISOString();
        if (predecessor) {
          predecessor.status = "archived";
          predecessor.archivedAt = timestamp;
          predecessor.replacedByRateId = r.id;
        }
        r.status = "active";
        r.activatedAt = timestamp;
      });
      dirty = false;
      editing = null;
      refreshPage();
      document.querySelector("#hotel-property h2")?.focus();
      toast("Demo catalogue updated");
    } catch (err) {
      document.getElementById("hotel-message").textContent = err.message;
    }
  }
  function submit(e) {
    if (e.target.id !== "hotel-form") return;
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    try {
      if (!editing || !d.synthetic) throw Error("Confirm fictional demo data.");
      save((c) => {
        const { kind, id, sourceRateId } = editing;
        if (kind === "hotel") {
          if (!str(d.name) || !str(d.destination))
            throw Error("Property and destination are required.");
          const old = c.hotels.find((x) => x.id === id);
          if (id && !old) throw Error("Property no longer exists.");
          const h = {
            ...old,
            id: id || uid(),
            name: str(d.name),
            destination: str(d.destination),
            category: str(d.category),
            address: str(d.address),
            contact: str(d.contact),
            notes: str(d.notes),
            active: old?.active ?? true,
          };
          if (
            c.hotels.some(
              (x) =>
                x.id !== h.id &&
                x.name.toLowerCase() === h.name.toLowerCase() &&
                x.destination.toLowerCase() === h.destination.toLowerCase(),
            )
          )
            throw Error("Duplicate property in destination.");
          if (old) Object.assign(old, h);
          else c.hotels.push(h);
          selected = h.id;
        } else if (kind === "room") {
          if (
            !str(d.name) ||
            !integer(d.maxGuests, 1, 30) ||
            (d.inventory !== "" && !integer(d.inventory, 0, 9999))
          )
            throw Error("Check room details.");
          const old = c.rooms.find(
            (x) => x.id === id && x.hotelId === selected,
          );
          if (id && !old) throw Error("Room no longer exists.");
          const r = {
            ...old,
            id: id || uid(),
            hotelId: selected,
            name: str(d.name),
            maxGuests: Number(d.maxGuests),
            inventory: d.inventory === "" ? null : Number(d.inventory),
            active: old?.active ?? true,
          };
          if (
            c.rooms.some(
              (x) =>
                x.id !== r.id &&
                x.hotelId === selected &&
                x.name.toLowerCase() === r.name.toLowerCase(),
            )
          )
            throw Error("Duplicate room category.");
          if (
            old &&
            c.rates.some(
              (rate) =>
                rate.roomId === r.id &&
                rate.status === "active" &&
                rate.to >= today() &&
                Number(rate.occupancy) > r.maxGuests,
            )
          )
            throw Error(
              "Archive active rate versions above the new room capacity first.",
            );
          if (old) Object.assign(old, r);
          else c.rooms.push(r);
        } else {
          const r = {
            id: uid(),
            hotelId: selected,
            roomId: d.roomId,
            label: str(d.label),
            from: d.from,
            to: d.to,
            meal: d.meal,
            occupancy: Number(d.occupancy),
            tax: d.tax,
            supplementBasis: d.supplementBasis,
            supplementFrom: d.supplementFrom,
            supplementTo: d.supplementTo,
            synthetic: true,
            status: "staged",
            createdAt: new Date().toISOString(),
            ...(sourceRateId ? { replacesRateId: sourceRateId } : {}),
          };
          for (const k of [
            "basePaise",
            "rackPaise",
            ...extraKeys,
            "supplementPaise",
          ]) {
            r[k] =
              d[k] === ""
                ? k === "supplementPaise"
                  ? 0
                  : null
                : moneyValue(d[k]);
            if (d[k] !== "" && r[k] === null)
              throw Error("Invalid monetary amount.");
          }
          const errors = validateRate(r, c);
          if (errors.length) throw Error(errors.join(" "));
          c.rates.push(r);
        }
      });
      dirty = false;
      editing = null;
      refreshPage();
      document.querySelector("#hotel-property h2")?.focus();
      toast("Demo catalogue saved");
    } catch (err) {
      document.getElementById("hotel-form-error").textContent = err.message;
    }
  }
  function bind() {
    const view = document.getElementById("view");
    view.addEventListener("click", action);
    view.addEventListener("submit", submit);
    const updateFilters = (event) => {
      const control = event.target;
      if (control.closest("#hotel-form")) dirty = true;
      if (control.name === "hotel-search" && event.type === "input")
        query = control.value;
      else if (control.name === "hotel-destination" && event.type === "change")
        dest = control.value;
      else return;
      document.getElementById("hotel-list").innerHTML = propertyCards(load());
    };
    view.addEventListener("input", updateFilters);
    view.addEventListener("change", updateFilters);
  }

  const estimates = new WeakMap();
  function clearEstimate(container) {
    estimates.delete(container);
    const apply = container.querySelector('[data-hotel-book="apply"]');
    if (apply) apply.disabled = true;
    const result = container.querySelector("[data-hotel-result]");
    if (result) result.textContent = "";
  }

  const selection = (r) => ({
    hotelId: "",
    roomId: "",
    destination: "",
    meal: "CP",
    occupancy: "2",
    extraAdults: "0",
    childWithBed: "0",
    childWithoutBed: "0",
    reason: "",
    ...r.hotelRateSelection,
  });
  const projection = (r) =>
    Object.fromEntries(
      [
        "property",
        "destination",
        "category",
        "roomType",
        "meal",
        "checkin",
        "checkout",
        "rooms",
        "extraBeds",
      ].map((k) => [k, str(r[k])]),
    );
  function matchesStay(row, decision) {
    return (
      JSON.stringify(projection(row)) === JSON.stringify(decision.projection)
    );
  }

  function snapshotState(row) {
    const decision = row.hotelRateSnapshot ?? row.hotelManualDecision;
    if (!decision) return "manual";
    if (
      !matchesStay(row, decision) ||
      moneyValue(row.supplierCost) !== decision.effectivePaise
    )
      return "changed";
    return row.hotelRateSnapshot ? "current" : "manual-recorded";
  }
  function allocationMarkup(r) {
    const c = load(),
      s = selection(r),
      hotels = c.hotels.filter(
        (h) => h.active && (!s.destination || h.destination === s.destination),
      ),
      rooms = c.rooms.filter((x) => x.active && x.hotelId === s.hotelId);
    const sel = (k, l, o) =>
      `<label>${l}<span class="select-control"><select data-hotel-select="${k}">${o}</select></span></label>`;
    const inp = (k, l) =>
      `<label>${l}<input data-hotel-select="${k}" type="number" min="0" max="9999" step="1" value="${html(s[k])}"></label>`;
    const destinations = [
      ...new Set(c.hotels.filter((h) => h.active).map((h) => h.destination)),
    ].sort();
    const destinationOptions =
      '<option value="">All destinations</option>' +
      opts(destinations, s.destination);
    return `
      <details class="hotel-picker">
        <summary>Demo catalogue &amp; rate estimate</summary>
        <p class="muted">Fictional prices and reference inventory. Manual properties are also supported.</p>
        <div class="fields">
          ${sel("destination", "Catalogue destination", destinationOptions)}
          ${sel("hotelId", "Catalogue property", options(hotels, s.hotelId))}
          ${sel("roomId", "Catalogue room", options(rooms, s.roomId))}
          ${sel("meal", "Rate meal plan", opts(meals, s.meal))}
          ${inp("occupancy", "Base guests per room")}
          ${inp("extraAdults", "Extra adults (total)")}
          ${inp("childWithBed", "Children with bed (total)")}
          ${inp("childWithoutBed", "Children without bed (total)")}
        </div>
        <p class="muted">The estimate uses the stay dates and room count above. Enter extra guests explicitly. Use a manual estimate for separate extra-bed charges.</p>
        <div class="toolbar">
          <button type="button" class="btnx secondary" data-hotel-book="select">Use property &amp; room</button>
          <button type="button" class="btnx secondary" data-hotel-book="estimate">Calculate demo cost</button>
          <button type="button" class="btnx secondary" data-hotel-book="apply" disabled>Apply demo cost</button>
        </div>
        <div data-hotel-result role="status" tabindex="-1"></div>
        <div data-hotel-history></div>
        <label>Reason for manual estimate<input data-hotel-select="reason" value="${html(s.reason)}"></label>
        <div class="toolbar">
          <button type="button" class="btnx secondary" data-hotel-book="override">Record manual cost override</button>
          <button type="button" class="btnx secondary" data-hotel-book="unlink">Switch to manual estimate</button>
          <button type="button" class="btnx secondary" data-hotel-book="manual">Record manual estimate</button>
        </div>
      </details>`;
  }
  function changeSelection(r, el) {
    const s = selection(r);
    s[el.dataset.hotelSelect] = el.value;
    if (el.dataset.hotelSelect === "destination") {
      s.hotelId = "";
      s.roomId = "";
    }
    if (el.dataset.hotelSelect === "hotelId") s.roomId = "";
    r.hotelRateSelection = s;
  }
  function updateAllocation(r, container) {
    const node = container.querySelector("[data-hotel-snapshot]");
    if (!node) return;
    const status = snapshotState(r);
    const snapshot = r.hotelRateSnapshot;
    for (const action of ["override", "unlink", "manual"])
      container.querySelector(`[data-hotel-book="${action}"]`).hidden =
        action === "manual" ? Boolean(snapshot) : !snapshot;
    const nights = Array.isArray(snapshot?.nights) ? snapshot.nights : [];
    const history = container.querySelector("[data-hotel-history]");
    if (history && history.snapshot !== snapshot) {
      history.snapshot = snapshot;
      history.innerHTML = nights.length
        ? `<details class="hotel-breakdown"><summary>Saved nightly rate breakdown</summary>${nightlyBreakdown({ nights })}</details>`
        : "";
    }
    node.hidden = status === "manual";
    node.classList.toggle("hotel-alert", status === "changed");
    const message =
      status === "manual"
        ? ""
        : status === "changed"
          ? "Allocation or cost changed. Apply a new rate or record a manual decision before confirmation."
          : status === "manual-recorded"
            ? `Manual demo estimate ${rupees(r.hotelManualDecision.effectivePaise)} · reason recorded.`
            : `Saved demo estimate ${rupees(r.hotelRateSnapshot.effectivePaise)} · ${MDHPresentation.count(nights.length, "night")} · historical rate versions preserved.`;
    if (node.textContent !== message) node.textContent = message;
  }
  function setIdentity(r, h, room, meal) {
    Object.assign(r, {
      property: h.name,
      destination: h.destination,
      category: h.category,
      roomType: room.name,
      meal,
      catalogHotelId: h.id,
      catalogRoomId: room.id,
      catalogIdentity: {
        property: h.name,
        destination: h.destination,
        category: h.category,
        roomType: room.name,
      },
    });
  }
  function syncCatalogueLink(r) {
    if (
      r.catalogIdentity &&
      Object.entries(r.catalogIdentity).some(([k, v]) => str(r[k]) !== str(v))
    ) {
      delete r.catalogHotelId;
      delete r.catalogRoomId;
      delete r.catalogIdentity;
    }
  }
  function nightlyBreakdown(estimate) {
    return `<ul class="hotel-nightly">${estimate.nights
      .filter((night) => night && typeof night === "object")
      .map(
        (night) => `
      <li>${html(night.date)} · ${html(night.rateVersion?.label || night.rateId || "")} ·
        ${rupees(night.totalPaise)}
        <small>Base ${rupees(night.basePaise)} · Extras ${rupees(night.extrasPaise)} · Supplement ${rupees(night.supplementPaise)}</small>
      </li>`,
      )
      .join("")}</ul>`;
  }

  function bookAction(r, a, container) {
    const s = selection(r),
      node = container.querySelector("[data-hotel-result]");
    const show = (m) => {
      node.textContent = m;
    };
    if (a === "select") {
      const c = load();
      if (storageError) {
        show(storageError);
        return false;
      }
      const h = c.hotels.find((x) => x.id === s.hotelId && x.active),
        room = c.rooms.find(
          (x) => x.id === s.roomId && x.hotelId === s.hotelId && x.active,
        );
      if (!h || !room || !meals.includes(s.meal)) {
        show("Select an active demo hotel and room.");
        return false;
      }
      clearEstimate(container);
      setIdentity(r, h, room, s.meal);
      return true;
    }
    if (a === "estimate" || a === "apply") {
      const reviewed = estimates.get(container);
      clearEstimate(container);
      const c = load();
      if (storageError) {
        show(storageError);
        return false;
      }
      const q = {
        hotelId: s.hotelId,
        roomId: s.roomId,
        meal: s.meal,
        occupancy: s.occupancy,
        extraAdults: s.extraAdults,
        childWithBed: s.childWithBed,
        childWithoutBed: s.childWithoutBed,
        checkin: r.checkin,
        checkout: r.checkout,
        rooms: r.rooms,
      };
      if (
        str(r.extraBeds) &&
        (!integer(r.extraBeds, 0, 9999) || Number(r.extraBeds) > 0)
      ) {
        show(
          "Separate extra-bed pricing is not configured in the demo. Use a documented manual cost or remove the separate bed count only if appropriate.",
        );
        return false;
      }
      const v = calculate(c, q, today());
      if (!v.ok) {
        show(v.message);
        return false;
      }
      const presentEstimate = () => {
        estimates.set(container, v);
        container.querySelector('[data-hotel-book="apply"]').disabled = false;
        node.innerHTML = `<strong>${rupees(v.totalPaise)} · ${MDHPresentation.count(v.nights.length, "night")}</strong>${nightlyBreakdown(v)}`;
      };
      if (a === "estimate") {
        presentEstimate();
        return false;
      }
      if (!reviewed || JSON.stringify(reviewed) !== JSON.stringify(v)) {
        show(
          "Rates or stay details changed. Calculate a new estimate before applying.",
        );
        return false;
      }
      if (
        r.hotelRateSnapshot &&
        !confirm(
          "Replace saved demo rate snapshot? Previous version will remain in history.",
        )
      ) {
        presentEstimate();
        return false;
      }
      if (r.hotelRateSnapshot)
        r.hotelRateHistory = [
          ...(Array.isArray(r.hotelRateHistory) ? r.hotelRateHistory : []),
          {
            snapshot: copy(r.hotelRateSnapshot),
            reason: "Recalculated demo estimate",
            previousPaise: r.hotelRateSnapshot.effectivePaise,
            newPaise: v.totalPaise,
            at: new Date().toISOString(),
          },
        ];
      delete r.hotelManualDecision;
      setIdentity(r, v.hotel, v.room, q.meal);
      r.supplierCost = (v.totalPaise / 100).toFixed(2);
      r.hotelRateSnapshot = {
        ...v,
        projection: projection(r),
        effectivePaise: v.totalPaise,
        appliedAt: new Date().toISOString(),
      };
      return true;
    }
    if (!["override", "unlink", "manual"].includes(a)) return false;
    const snapshot = r.hotelRateSnapshot;
    if (Boolean(snapshot) === (a === "manual")) {
      show("Choose a cost decision for the current estimate.");
      return false;
    }
    if (!str(s.reason)) {
      show("Enter a reason.");
      return false;
    }
    const p = moneyValue(r.supplierCost);
    if (p === null) {
      show("Enter a valid manual supplier cost.");
      return false;
    }
    if (a === "override" && !matchesStay(r, snapshot)) {
      show(
        "Stay details changed. Apply a new rate or switch to a manual estimate.",
      );
      return false;
    }
    const history = {
      snapshot: snapshot ? copy(snapshot) : null,
      reason: str(s.reason),
      previousPaise:
        snapshot?.effectivePaise ??
        r.hotelManualDecision?.effectivePaise ??
        null,
      newPaise: p,
      projection: projection(r),
      at: new Date().toISOString(),
      actor: null,
      approval: "not implemented in demo",
    };
    r.hotelRateHistory = [
      ...(Array.isArray(r.hotelRateHistory) ? r.hotelRateHistory : []),
      history,
    ];
    if (a === "override") {
      r.hotelRateSnapshot = {
        ...snapshot,
        effectivePaise: p,
        manualOverride: history.reason,
        overriddenAt: history.at,
      };
    } else {
      delete r.hotelRateSnapshot;
      r.hotelManualDecision = {
        projection: history.projection,
        effectivePaise: p,
      };
    }
    r.hotelRateSelection = { ...s, reason: "" };
    clearEstimate(container);
    return true;
  }
  return {
    fixture,
    validateRate,
    overlaps,
    calculate,
    moneyValue,
    snapshotState,
    projection,
    render,
    bind,
    allocationMarkup,
    changeSelection,
    clearEstimate,
    updateAllocation,
    bookAction,
    syncCatalogueLink,
  };
})();
if (typeof module !== "undefined" && module.exports) module.exports = MDHHotels;

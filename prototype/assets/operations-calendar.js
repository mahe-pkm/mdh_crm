/* MDH 01F-B4: read-only projections of saved synthetic bookings. No scheduling worker. */
const MDHOps = (() => {
  const display = typeof module !== "undefined" && module.exports ? require("./presentation.js") : MDHPresentation;
  const text = (x) =>
    typeof x === "string" || typeof x === "number" ? String(x).trim() : "";
  const date = (x) =>
    typeof x === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(x) &&
    Number.isFinite(Date.parse(x)) &&
    new Date(x).toISOString().slice(0, 10) === x
      ? x
      : "";
  const time = (x) =>
    /^([01]\d|2[0-3]):[0-5]\d$/.test(text(x)) ? text(x) : "";
  const local = (x) => {
    const m =
      /^(\d{4}-\d{2}-\d{2})(?:T([0-2]\d:[0-5]\d)(?::([0-5]\d)(?:\.(\d{1,3}))?)?)?$/.exec(
        text(x),
      );
    return m && date(m[1]) && (!m[2] || time(m[2]))
      ? {
          date: m[1],
          time: m[2]
            ? m[2] +
              (Number(m[3]) || Number(m[4])
                ? ":" + m[3] + (m[4] ? "." + m[4].padEnd(3, "0") : "")
                : "")
            : "",
        }
      : { date: "", time: "" };
  };
  const addDays = (d, n) => {
    if (!date(d)) return "";
    const v = new Date(d + "T00:00:00Z");
    v.setUTCDate(v.getUTCDate() + n);
    return v.toISOString().slice(0, 10);
  };
  const clock = (now = new Date()) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      })
        .formatToParts(now)
        .map((x) => [x.type, x.value]),
    );
    return {
      date: `${p.year}-${p.month}-${p.day}`,
      time: `${p.hour}:${p.minute}`,
    };
  };
  const defaults = {
    "Cab Only": ["travel", "cab"],
    "Hotel Only": ["hotel"],
    "Tour Package": ["travel", "cab", "hotel", "activity", "itinerary"],
    "Full Kerala Package": ["travel", "cab", "hotel", "activity", "itinerary"],
    "Activity / Experience": ["activity"],
    "Custom Package": ["travel"],
  };
  const service = (r, k) =>
    (Array.isArray(r.services) ? r.services : defaults[r.type] || []).includes(
      k,
    );
  const closed = (r) => ["Cancelled", "Lost"].includes(r.status);
  const confirmed = (r) =>
    ["Confirmed", "Advance paid", "On trip", "Completed"].includes(r.status);
  const pending = (r) =>
    ["Inquiry", "Quotation sent", "Follow up required", "Negotiation"].includes(
      r.status,
    );
  const cancelled = (row) => text(row.status).toLowerCase() === "cancelled";
  const cents = (x) => Math.round(Number(x || 0) * 100);
  const due = (r) => cents(r.total) - cents(r.paid);
  const kinds = {
    trip: "Travel period",
    pickup: "Customer pickup",
    drop: "Customer drop",
    "hotel-in": "Hotel check-in",
    "hotel-out": "Hotel check-out",
    transport: "Vehicle / driver assignment",
    activity: "Activity",
    itinerary: "Planned itinerary day",
    stop: "Planned sightseeing stop",
    follow: "Customer follow-up",
    reminder: "Internal reminder",
    payment: "Payment due",
  };
  const taskKinds = ["follow", "reminder", "payment"];
  const states = ["Pending", "Completed", "Snoozed", "Cancelled"];
  function range(anchor, view) {
    const d = date(anchor);
    if (!d) return null;
    if (view === "Day") return { from: d, to: d };
    if (view === "Week") {
      const wd = new Date(d + "T00:00:00Z").getUTCDay();
      const from = addDays(d, -((wd + 6) % 7));
      return { from, to: addDays(from, 6) };
    }
    const from = d.slice(0, 7) + "-01";
    const next = new Date(from + "T00:00:00Z");
    next.setUTCMonth(next.getUTCMonth() + 1);
    return { from, to: addDays(next.toISOString().slice(0, 10), -1) };
  }
  function rows(r, k, legacy) {
    const saved = Array.isArray(r.advanced?.[k]) ? r.advanced[k] : [];
    const seen = new Set();
    return [
      ...(r.advanced?.version === 2 || !legacy
        ? []
        : [{ id: "legacy-" + k + "-primary", ...legacy }]),
      ...saved,
    ]
      .filter((x) => x && typeof x === "object" && !Array.isArray(x))
      .map((row, i) => {
        let id = text(row.id) || "legacy-" + k + "-" + i;
        while (seen.has(id)) id += "-copy";
        seen.add(id);
        return { ...row, id };
      });
  }
  function taskState(r, k, now) {
    const base = date(r[k === "payment" ? "paymentDue" : k]);
    const tm = k === "payment" ? "" : time(r.advanced?.scalars?.[k + "Time"]);
    const stored =
      k === "payment"
        ? "Pending"
        : states.includes(r[k + "State"])
          ? r[k + "State"]
          : "Pending";
    const snooze = date(r[k + "Snooze"]);
    let effective = stored === "Snoozed" ? snooze : base;
    const effectiveTime = stored === "Snoozed" ? "" : tm;
    const terminal =
      closed(r) ||
      stored === "Completed" ||
      stored === "Cancelled" ||
      (k === "payment" && due(r) <= 0);
    const overdue = !!(
      !terminal &&
      effective &&
      (effective < now.date ||
        (effective === now.date && effectiveTime && effectiveTime < now.time))
    );
    return {
      base,
      effective,
      time: effectiveTime,
      state: closed(r)
        ? "Cancelled"
        : k === "payment" && due(r) <= 0
          ? "No balance due"
          : stored,
      terminal,
      overdue,
    };
  }
  function project(records, now = clock()) {
    const out = [];
    const ids = new Set();
    for (const r of records) {
      if (!r || !text(r.id)) continue;
      const s = r.advanced?.scalars || {};
      const emit = (kind, key, label, start = "", end = "", opts = {}) => {
        const id = JSON.stringify([r.id, kind, key]);
        if (ids.has(id)) return;
        ids.add(id);
        const a = local(start),
          b = local(end);
        const invalid = !!(
          opts.range &&
          (!a.date ||
            !b.date ||
            b.date < a.date ||
            (opts.timed &&
              (!a.time ||
                !b.time ||
                `${b.date}T${b.time}` <= `${a.date}T${a.time}`)))
        );
        const last = invalid ? a.date || b.date : b.date || a.date;
        out.push({
          id,
          bookingId: r.id,
          ref: text(r.reference) || r.id,
          customer: text(r.name),
          type: text(r.type),
          bookingStatus: text(r.status),
          kind,
          label: text(label) || kinds[kind],
          start: a.date || b.date,
          end: last,
          startTime: a.time,
          endTime: b.time,
          partial: invalid || !a.date,
          history: closed(r) || r.status === "Draft" || !!opts.history,
          staff: text(opts.staff) || text(r.consultant),
          consultant: text(r.consultant),
          staffRole: text(opts.staff) ? "Assigned staff" : "Consultant",
          resource: text(opts.resource),
          allocationId: opts.allocationId || "",
          state:
            opts.state ||
            (closed(r) || opts.history
              ? "Cancelled / historical"
              : r.status === "Draft"
                ? "Draft"
                : !confirmed(r)
                  ? "Provisional"
                  : r.status === "Completed"
                    ? "Completed"
                    : opts.status || "Booking-linked"),
          overdue: !!opts.overdue,
          amount: opts.amount,
          conflict: !!opts.conflict,
          task: taskKinds.includes(kind),
        });
      };
      if (service(r, "travel")) {
        if (r.start || r.end || r.pickup || r.drop) {
          emit("trip", "travel", "Travel period", date(r.start), date(r.end), {
            range: true,
          });
          if (r.pickup)
            emit(
              "pickup",
              "travel",
              r.pickup,
              date(r.start) +
                (date(r.start) && time(s.pickupTime)
                  ? "T" + time(s.pickupTime)
                  : ""),
            );
          if (r.drop)
            emit(
              "drop",
              "travel",
              r.drop,
              date(r.end) +
                (date(r.end) && time(s.dropTime) ? "T" + time(s.dropTime) : ""),
            );
        }
      }
      if (service(r, "hotel"))
        for (const h of rows(
          r,
          "hotel",
          r.hotel || r.checkin || r.checkout
            ? {
                property: r.hotel,
                checkin: r.checkin,
                checkout: r.checkout,
                status: s.hotelStatus,
              }
            : null,
        )) {
          if (!(h.property || h.checkin || h.checkout)) continue;
          const opts = {
            history: cancelled(h),
            status: text(h.status) || "Status not recorded",
            allocationId: h.id,
          };
          emit("hotel-in", h.id, h.property, date(h.checkin), "", opts);
          emit("hotel-out", h.id, h.property, date(h.checkout), "", opts);
        }
      if (service(r, "cab"))
        for (const c of rows(
          r,
          "cab",
          (r.vehicle && r.vehicle !== "Unallocated") || r.driver
            ? { category: r.vehicle, driver: r.driver }
            : null,
        )) {
          if (!(
            c.start ||
            c.end ||
            c.vehicle ||
            c.fleet ||
            c.vehicleId ||
            c.driver ||
            c.driverChoice ||
            c.driverId ||
            (c.category && c.category !== "Unallocated")
          ))
            continue;
          const resource = [
            c.vehicle || c.fleet || c.category,
            c.driver || c.driverChoice,
          ]
            .map(text)
            .filter(Boolean)
            .join(" · ");
          emit(
            "transport",
            c.id,
            [c.pickup, c.drop].map(text).filter(Boolean).join(" → ") ||
              resource,
            c.start,
            c.end,
            {
              range: true,
              timed: true,
              history: cancelled(c),
              status: text(c.status) || "Status not recorded",
              resource,
              allocationId: c.id,
            },
          );
        }
      if (service(r, "activity"))
        for (const a of rows(
          r,
          "activity",
          r.activity || r.activitydate
            ? { name: r.activity, date: r.activitydate }
            : null,
        )) {
          if (a.name || a.date)
            emit("activity", a.id, a.name, a.date, "", {
              history: cancelled(a),
              status: "Scheduled reference",
              allocationId: a.id,
            });
        }
      if (service(r, "itinerary"))
        for (const d of rows(r, "itinerary", null)) {
          if (!(d.title || d.date || d.stops?.length)) continue;
          emit("itinerary", d.id, d.title, date(d.date), "", {
            history: cancelled(d),
            state: "Planned only",
            allocationId: d.id,
          });
          for (const p of rows({ advanced: { stop: d.stops } }, "stop", null))
            if (p.name)
              emit(
                "stop",
                JSON.stringify([d.id, p.id]),
                p.name,
                date(d.date) +
                  (date(d.date) && time(p.time) ? "T" + time(p.time) : ""),
                "",
                {
                  history: cancelled(d) || cancelled(p),
                  state: "Planned only",
                  allocationId: p.id,
                },
              );
        }
      for (const k of taskKinds) {
        const t = taskState(r, k, now);
        if (!(
          t.base ||
          (r[k + "State"] && r[k + "State"] !== "Pending") ||
          (k === "payment" && due(r) > 0) ||
          (k !== "payment" &&
            (s[k + "Staff"] || s[k + "Note"] || time(s[k + "Time"])))
        ))
          continue;
        emit(
          k,
          k,
          k === "payment" && !t.effective
            ? "Balance without a due date"
            : kinds[k],
          t.effective + (t.effective && t.time ? "T" + t.time : ""),
          "",
          {
            staff: s[k + "Staff"],
            state: t.state,
            history: t.terminal,
            overdue: t.overdue,
            amount: k === "payment" ? due(r) : undefined,
          },
        );
      }
    }
    return out.sort(
      (a, b) =>
        (a.start || "9999-99-99").localeCompare(b.start || "9999-99-99") ||
        a.startTime.localeCompare(b.startTime) ||
        a.id.localeCompare(b.id),
    );
  }
  function overlapsDay(e, from, to) {
    const last =
      e.kind === "transport" &&
      !e.partial &&
      e.endTime === "00:00" &&
      e.end > e.start
        ? addDays(e.end, -1)
        : e.end;
    return !!(e.start && last && e.start <= to && last >= from);
  }
  function filterEvents(events, f = {}) {
    return events.filter(
      (e) =>
        (f.history || !e.history) &&
        (!f.kind || e.kind === f.kind) &&
        (!f.staff || e.staff === f.staff) &&
        (!f.type || e.type === f.type) &&
        (!f.status || e.bookingStatus === f.status) &&
        (!f.query ||
          [e.ref, e.customer, e.label, e.resource]
            .join(" ")
            .toLowerCase()
            .includes(f.query.toLowerCase())),
    );
  }
  function annotateConflicts(events, records, transport, db) {
    const others = transport.candidates(records, undefined, []);
    return events.map((e) => {
      if (e.kind !== "transport" || e.history) return e;
      const row = others.find(
        (o) => o.bookingId === e.bookingId && o.row.id === e.allocationId,
      )?.row;
      if (!row) return e;
      const warnings = transport.issues(row, db, others);
      return {
        ...e,
        conflict: warnings.some((w) => / conflict · /.test(w)),
        assignmentWarning: warnings.length > 0,
      };
    });
  }
  let view = "Month",
    anchor = "",
    filters = {},
    queueFilter = "Open",
    agendaRange = null,
    agendaError = "";
  function all(records) {
    return annotateConflicts(
      project(records),
      records,
      MDHTransport,
      MDHTransport.read(),
    );
  }
  const empty = '<p class="muted">No matching events.</p>';
  const eventHtml = (e) =>
    `<article class="ops-event ${e.overdue ? "ops-overdue" : ""}" data-ops-kind="${esc(e.kind)}"><div><span class="ops-kind">${esc(kinds[e.kind])}</span> <span class="pill pill--${e.overdue || e.conflict ? "warning" : "neutral"}">${esc(e.overdue ? "Overdue" : e.state)}</span>${e.history ? ' <span class="pill pill--neutral">Historical</span>' : ""}${e.conflict ? ' <strong class="ops-alert">Assignment conflict</strong>' : e.assignmentWarning ? ' <span class="ops-alert">Review assignment</span>' : ""}</div><strong>${esc(e.label)}</strong><span>${esc(e.ref)} · ${esc(e.customer)}</span><span class="muted">${esc(e.start ? e.start + (e.startTime ? " " + e.startTime : " · Time not set") : "Unscheduled")}${e.end && e.end !== e.start ? " to " + esc(e.end + (e.endTime ? " " + e.endTime : "")) : e.endTime ? " to " + esc(e.endTime) : ""}${e.partial ? " · Incomplete schedule" : ""}</span>${e.resource ? `<span>${esc(e.resource)}</span>` : ""}${e.staff ? `<span class="muted">${esc(e.staffRole)}: ${esc(e.staff)}</span>` : ""}${e.amount !== undefined ? `<span>${esc(balanceText(e.amount))}</span>` : ""}<button class="btnx secondary" data-booking-id="${esc(e.bookingId)}" type="button">Open source booking <span class="visually-hidden">${esc(e.ref + " " + kinds[e.kind])}</span></button></article>`;
  const options = (values, value) =>
    '<option value="">All</option>' +
    values
      .map(
        ([v, l]) =>
          `<option value="${esc(v)}" ${v === value ? "selected" : ""}>${esc(l)}</option>`,
      )
      .join("");
  function renderCalendar(records) {
    anchor = anchor || today();
    if (
      view === "Month" &&
      month.toISOString().slice(0, 7) !== anchor.slice(0, 7)
    )
      anchor = month.toISOString().slice(0, 10);
    const events = all(records),
      selected = filterEvents(events, filters),
      r = view === "Agenda" && agendaRange ? agendaRange : range(anchor, view),
      within = selected.filter((e) => overlapsDay(e, r.from, r.to));
    const dayCount =
      Math.round((Date.parse(r.to) - Date.parse(r.from)) / 86400000) + 1;
    const dateLabel =
      view === "Month"
        ? new Date(r.from + "T00:00:00Z").toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })
        : `${r.from}${r.from === r.to ? "" : " to " + r.to}`;
    const staff = [
      ...new Set(events.map((e) => e.staff).filter(Boolean)),
    ].sort();
    const filter = (key, label, values) =>
      `<label><span id="ops-filter-${key}-label">${label}</span><span class="select-control"><select aria-labelledby="ops-filter-${key}-label" data-ops-filter="${key}">${options(values, filters[key])}</select></span></label>`;
    const grid = ["Month", "Week"].includes(view)
      ? `<button type="button" class="btnx secondary ops-grid-agenda" data-ops-grid-agenda>Show this period in agenda</button><p class="ops-grid-hint muted" id="ops-grid-hint">Scroll sideways to see all seven days.</p><div class="ops-grid-scroll" aria-describedby="ops-grid-hint" role="region" aria-label="Scrollable calendar days" tabindex="0"><div class="calendar ops-grid" aria-label="${view} calendar">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<strong>${d}</strong>`).join("")}${view === "Month" ? "<div></div>".repeat((new Date(r.from + "T00:00:00Z").getUTCDay() + 6) % 7) : ""}${Array.from(
          { length: dayCount },
          (_, i) => {
            const d = addDays(r.from, i),
              dayEvents = within.filter((e) => overlapsDay(e, d, d));
            return `<button type="button" class="ops-day ${d === today() ? "ops-today" : ""}" data-ops-day="${d}" aria-label="${d}, ${display.count(dayEvents.length, "event")}"><strong>${Number(d.slice(-2))}</strong>${dayEvents.length ? `<span class="ops-day-count" aria-hidden="true">${dayEvents.length}<span class="ops-day-count-label"> ${dayEvents.length === 1 ? "event" : "events"}</span></span>` : ""}<span class="ops-day-kinds">${[...new Set(dayEvents.map((e) => kinds[e.kind]))].slice(0, 2).map(esc).join(" · ")}</span></button>`;
          },
        ).join("")}</div></div>`
      : "";
    // Preserve the original departure shortcut and accessibility contract. It is a source shortcut, not a second event store.
    const departure = selected.filter(
      (e) =>
        e.kind === "trip" && !e.history && e.start >= r.from && e.start <= r.to,
    );
    const fallback =
      view === "Month" && !Object.values(filters).some(Boolean)
        ? scheduledTrips().filter(
            (x) =>
              x.start >= r.from &&
              x.start <= r.to &&
              !departure.some((e) => e.bookingId === x.record.id) &&
              selected.some(
                (e) =>
                  e.bookingId === x.record.id && e.start === x.start && !e.task,
              ),
          )
        : [];
    const departures = [
      ...departure.map((e) => ({
        record: records.find((x) => x.id === e.bookingId),
        start: e.start,
      })),
      ...fallback,
    ].sort((a, b) => a.start.localeCompare(b.start));
    return (
      title(
        "Travel calendar",
        "Unified operations · Asia/Kolkata · Local synthetic schedules only",
      ) +
      `<section class="panel ops-calendar"><div class="toolbar ops-tabs" aria-label="Calendar view">${["Month", "Week", "Day", "Agenda"].map((v) => `<button type="button" class="btnx ${view === v ? "" : "secondary"}" aria-pressed="${view === v}" data-ops-view="${v}">${v}</button>`).join("")}</div><div class="toolbar ops-date-nav"><button class="btnx secondary" data-ops-shift="-1" aria-label="Previous ${view === "Agenda" ? "month" : view.toLowerCase()}">‹</button><h2>${esc(dateLabel)}</h2><button class="btnx secondary" data-ops-shift="1" aria-label="Next ${view === "Agenda" ? "month" : view.toLowerCase()}">›</button><button class="btnx secondary" data-ops-today>Today</button><label>Jump to date <input type="date" data-ops-anchor value="${esc(anchor)}"></label></div>${view === "Agenda" ? `<div class="toolbar"><label>Agenda from <input type="date" data-ops-from value="${esc(r.from)}"></label><label>Agenda to <input type="date" data-ops-to value="${esc(r.to)}"></label><button class="btnx secondary" data-ops-range>Apply range</button>${agendaError ? `<span role="alert">${esc(agendaError)}</span>` : ""}</div>` : ""}<div class="ops-filters">${filter("kind", "Event type", Object.entries(kinds))}${filter(
        "staff",
        "Staff / consultant",
        staff.map((v) => [v, v]),
      )}${filter(
        "type",
        "Booking type",
        types.map((v) => [v, v]),
      )}${filter(
        "status",
        "Booking status",
        [...statuses, "Draft"].map((v) => [v, v]),
      )}<label>Resource / booking search<input data-ops-filter="query" value="${esc(filters.query)}" placeholder="Vehicle, driver, reference"></label><label class="check-option"><input type="checkbox" data-ops-filter="history" ${filters.history ? "checked" : ""}> Include draft / cancelled / resolved history</label><button class="btnx secondary" data-ops-clear>Clear filters</button></div><p class="muted">Bookings and allocations are projected from saved records. Provisional or planned entries do not confirm availability. Assignment checks remain in the booking editor.</p>${grid}<h3>Events in selected period (${within.length})</h3><div class="ops-events">${within.map(eventHtml).join("") || empty}</div><h3>Unscheduled / incomplete dates</h3><div class="ops-events">${
        selected
          .filter((e) => !e.start || (e.partial && !within.includes(e)))
          .map(eventHtml)
          .join("") || empty
      }</div><div class="calendar-list ops-departures"><h3>Travel start shortcuts</h3>${departures.length ? "<ul>" + departures.map(({ record, start }) => `<li><time datetime="${esc(start)}">${esc(start)}</time>${bookingButton(record, record.name)}</li>`).join("") + "</ul>" : empty}</div></section>`
    );
  }
  const unassigned = "unassigned";
  const staffKey = (name) => name ? "person:" + name : unassigned;
  const matchesStaff = (staff, consultant, selected) =>
    !selected || selected === staffKey(staff) ||
    (!!consultant && selected === staffKey(consultant));
  function staffControl(records, selected) {
    const names = new Set(records.map((r) => text(r.consultant)).filter(Boolean));
    for (const event of project(records)) {
      if (event.task && event.staff) names.add(event.staff);
    }
    if (selected?.startsWith("person:")) names.add(selected.slice("person:".length));
    const values = [[unassigned, "Unassigned"], ...Array.from(names).sort((a, b) =>
      a.localeCompare(b)
    ).map((name) => [staffKey(name), name])];
    return `<label><span id="ops-queue-staff-label">Staff / consultant</span><span class="select-control"><select id="ops-queue-staff" aria-labelledby="ops-queue-staff-label" onchange="filter()">${options(values, selected)}</select></span></label>`;
  }
  function followupBookings(records, selected) {
    if (!selected) return records;
    const ids = new Set(project(records).filter((e) =>
      e.kind === "follow" && matchesStaff(e.staff, e.consultant, selected)
    ).map((e) => e.bookingId));
    return records.filter((r) => ids.has(r.id));
  }
  function queue(records, staff = "") {
    const events = project(records).filter((e) =>
      e.task && matchesStaff(e.staff, e.consultant, staff)
    );
    const open = events.filter((e) => !e.history);
    const list =
      queueFilter === "All"
        ? events
        : queueFilter === "Overdue"
          ? open.filter((e) => e.overdue)
          : queueFilter === "Unscheduled"
            ? open.filter((e) => !e.start)
            : queueFilter === "History"
              ? events.filter((e) => e.history)
              : open;
    return `<section class="panel ops-queue"><h2>Operational follow-up queue</h2><p class="muted">Explicit dates only. Edit the source booking to complete, cancel or snooze a task. No reminder delivery is scheduled.</p><div class="toolbar">${["Open", "Overdue", "Unscheduled", "History", "All"].map((v) => `<button type="button" class="btnx ${queueFilter === v ? "" : "secondary"}" aria-pressed="${queueFilter === v}" data-ops-queue="${v}">${v}</button>`).join("")}</div><p class="ops-queue-count" role="status">${display.count(list.length, "matching task")} · ${open.filter((e) => e.overdue).length} overdue</p><div class="ops-events">${list.map(eventHtml).join("") || empty}</div><h3>Pending confirmations</h3><p class="muted">Status-based only; no inferred deadline.</p><div class="ops-events">${
      records
        .filter((r) => pending(r) && matchesStaff(text(r.consultant), "", staff))
        .map(
          (r) =>
            `<article class="ops-event"><strong>${esc(r.reference)} · ${esc(r.name)}</strong><span>${esc(r.status)}</span>${bookingButton(r, "Review booking")}</article>`,
        )
        .join("") || empty
    }</div></section>`;
  }
  function dashboard(records) {
    const now = clock(),
      events = all(records).filter((e) => !e.history),
      todayEvents = events.filter(
        (e) => !e.task && overlapsDay(e, now.date, now.date),
      ),
      overdue = events.filter((e) => e.overdue);
    return `<section class="panel ops-dashboard"><h2>Today's operations</h2><div class="tiles"><div class="tile">Scheduled today<strong>${todayEvents.length}</strong></div><div class="tile">Overdue follow-ups / reminders<strong>${overdue.length}</strong></div><div class="tile">Pending confirmations<strong>${records.filter(pending).length}</strong></div><div class="tile">Assignment conflicts<strong>${events.filter((e) => e.conflict).length}</strong></div></div><div class="toolbar"><button class="btnx secondary" data-ops-open-today>Open today's calendar</button><button class="btnx secondary" onclick="go('Follow-ups')">Open follow-up queue</button></div><div class="ops-events">${todayEvents.slice(0, 6).map(eventHtml).join("") || empty}</div></section>`;
  }
  function bind() {
    const root = $("view");
    const syncMonth = () => {
      month = new Date(anchor.slice(0, 7) + "-01T00:00:00Z");
    };
    const refresh = (selector) => {
      render();
      root.querySelector(selector)?.focus();
    };
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const d = b.dataset;
      if (d.opsView) {
        view = d.opsView;
        agendaError = "";
        if (view === "Month") syncMonth();
        refresh(`[data-ops-view="${view}"]`);
      } else if (Object.hasOwn(d, "opsGridAgenda")) {
        agendaRange = range(anchor, view);
        agendaError = "";
        view = "Agenda";
        refresh('[data-ops-view="Agenda"]');
      } else if (d.opsDay) {
        anchor = d.opsDay;
        view = "Day";
        refresh('[data-ops-view="Day"]');
      } else if (d.opsShift) {
        agendaRange = null;
        agendaError = "";
        const n = Number(d.opsShift);
        if (view === "Day" || view === "Week")
          anchor = addDays(anchor, n * (view === "Week" ? 7 : 1));
        else {
          const m =
            view === "Month"
              ? new Date(month)
              : new Date(anchor.slice(0, 7) + "-01T00:00:00Z");
          m.setUTCMonth(m.getUTCMonth() + n);
          anchor = m.toISOString().slice(0, 10);
          syncMonth();
        }
        refresh(`[data-ops-shift="${n}"]`);
      } else if (Object.hasOwn(d, "opsToday")) {
        anchor = today();
        syncMonth();
        agendaRange = null;
        agendaError = "";
        refresh("[data-ops-today]");
      } else if (Object.hasOwn(d, "opsRange")) {
        const from = date(root.querySelector("[data-ops-from]")?.value),
          to = date(root.querySelector("[data-ops-to]")?.value);
        if (!from || !to || from > to) {
          agendaError = "Enter a valid date range in chronological order.";
        } else {
          agendaRange = { from, to };
          agendaError = "";
        }
        refresh("[data-ops-range]");
      } else if (Object.hasOwn(d, "opsClear")) {
        filters = {};
        refresh("[data-ops-clear]");
      } else if (d.opsQueue) {
        queueFilter = d.opsQueue;
        refresh(`[data-ops-queue="${queueFilter}"]`);
      } else if (Object.hasOwn(d, "opsOpenToday")) {
        view = "Day";
        anchor = today();
        filters = {};
        go("Calendar");
      }
    });
    root.addEventListener("input", (e) => {
      if (e.target.dataset.opsFilter !== "query") return;
      const pos = e.target.selectionStart;
      filters.query = e.target.value;
      render();
      const input = root.querySelector('[data-ops-filter="query"]');
      input?.focus();
      input?.setSelectionRange(pos, pos);
    });
    window.addEventListener("storage", (e) => {
      if (
        e.key === storageKey &&
        !dirty &&
        ["Calendar", "Follow-ups", "Dashboard"].includes(current) &&
        !$("booking")
      ) {
        records = loadRecords();
        render();
      }
    });
    root.addEventListener("change", (e) => {
      const d = e.target.dataset;
      if (Object.hasOwn(d, "opsAnchor") && date(e.target.value)) {
        anchor = e.target.value;
        syncMonth();
        agendaRange = null;
        agendaError = "";
        refresh("[data-ops-anchor]");
      } else if (d.opsFilter && d.opsFilter !== "query") {
        filters[d.opsFilter] =
          e.target.type === "checkbox" ? e.target.checked : e.target.value;
        refresh(`[data-ops-filter="${d.opsFilter}"]`);
      }
    });
  }
  return {
    date,
    time,
    local,
    addDays,
    clock,
    range,
    taskState,
    service,
    project,
    overlapsDay,
    filterEvents,
    annotateConflicts,
    renderCalendar,
    queue,
    staffControl,
    followupBookings,
    dashboard,
    bind,
    states,
  };
})();
if (typeof module !== "undefined" && module.exports) module.exports = MDHOps;

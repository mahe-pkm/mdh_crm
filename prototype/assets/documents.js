/* Synthetic preview only: never issue, send, authenticate or mutate bookings. */
const MDHDocuments = (() => {
  const ref =
    typeof module !== "undefined" && module.exports
      ? require("./document-reference.js")
      : MDHDocumentReference;
  const finance =
    typeof module !== "undefined" && module.exports
      ? require("./finance.js")
      : MDHFinance;
  const packages =
    typeof module !== "undefined" && module.exports
      ? require("./package-catalog.js")
      : MDHPackages;
  const ops =
    typeof module !== "undefined" && module.exports
      ? require("./operations-calendar.js")
      : MDHOps;
  const display = typeof module !== 'undefined' && module.exports ? require('./presentation.js') : MDHPresentation;
  const text = (v) => String(v ?? "").trim();
  const h = (v) =>
    String(v ?? "").replace(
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
  const currency = (n) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(n / 100);
  const decimal = (n) => (n / 100).toFixed(2);
  const confirmed = (r) =>
    ["Confirmed", "Advance paid", "On trip", "Completed"].includes(r.status);
  const active = (r) => !["Cancelled", "Lost", "Draft"].includes(r.status);
  const dates = (d) => [d?.start, d?.end].filter(Boolean).map(display.date).join(" to ");
  const kinds = {
    itinerary: "Travel itinerary",
    quotation: "Quotation",
    confirmation: "Booking confirmation",
    receipt: "Payment receipt",
    driver: "Internal driver trip sheet",
  };
  function transport(r) {
    if (!active(r) || !confirmed(r)) return [];
    if (!ops.service(r, "cab")) return [];
    return (Array.isArray(r.advanced?.cab) ? r.advanced.cab : [])
      .filter((x) => x?.status === "confirmed")
      .map((x) => ({
        vehicle: text(x.vehicle || x.category),
        driver: text(x.driver),
        registration: text(x.registration),
        start: text(x.start),
        end: text(x.end),
        pickup: text(x.pickup),
        drop: text(x.drop),
        passengers: text(x.passengerCount),
      }));
  }
  function project(r, d, receiptId = "") {
    if (!r) throw Error("Select a saved booking.");
    const x = packages.safeProjection(r),
      f = finance.ledger(r),
      paid = finance.project(r),
      total = finance.amount(String(r.total ?? 0), true);
    const receipt = f.receipts.find((v) => v.id === receiptId);
    return {
      name: text(x.name),
      reference: text(x.reference),
      type: text(x.type),
      status: text(x.status),
      adults: x.adults ?? 0,
      kids: x.kids ?? 0,
      travel: dates(d),
      total,
      paid,
      due: Math.max(0, total - paid),
      credit: Math.max(0, paid - total),
      hotel: x.hotel,
      cab: x.cab,
      activity: x.activity,
      days: x.days,
      inclusions: x.inclusions,
      exclusions: x.exclusions,
      receipt: receipt
        ? { date: receipt.date, paise: receipt.paise, method: receipt.method }
        : null,
      transport: transport(r),
    };
  }
  function eligibility(kind, r, p) {
    if (!Object.hasOwn(kinds, kind)) return "Unknown document.";
    if (!r) return "Select a saved booking.";
    if (kind === "receipt")
      return p.receipt
        ? ""
        : "Select an individual dated receipt. Undated opening balances are not receipts.";
    if (!active(r))
      return "Draft, cancelled or lost bookings cannot produce this preview.";
    if (kind === "confirmation" && !confirmed(r))
      return "Booking must be in a confirmed travel status.";
    if (kind === "driver" && !p.transport.length)
      return "A saved confirmed transport leg is required.";
    return "";
  }
  const fields = (pairs) =>
    `<dl class="doc-fields">${pairs
      .filter(([, v]) => text(v))
      .map(([k, v]) => `<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`)
      .join("")}</dl>`;
  const rows = (name, values, keys) =>
    values.length
      ? `<section><h3>${h(name)}</h3>${values.map((v) => fields(keys.map(([key, label]) => [label, key === 'meal' ? display.meal(v[key]) : display.date(v[key])]))).join("")}</section>`
      : "";
  const terms = (name, items) =>
    items.length
      ? `<section><h3>${h(name)}</h3><ul>${items.map((v) => `<li>${h(v)}</li>`).join("")}</ul></section>`
      : "";
  function markup(kind, r, d, receiptId = "") {
    const p = project(r, d, receiptId),
      error = eligibility(kind, r, p);
    if (error) throw Error(error);
    const notice =
      '<p class="doc-stamp">DEMO PREVIEW · NOT ISSUED · No official document number</p>';
    if (kind === "itinerary")
      return notice + packages.documentMarkup({ ...r, paid: p.paid / 100 }, d);
    const shared = fields([
      ["Booking reference", p.reference],
      ["Customer", p.name],
      ["Booking category", p.type],
      ...(kind === "driver" ? [["Recorded status", p.status]] : []),
      ["Travel dates", p.travel],
      [
        "Guests",
        `${p.adults} ${Number(p.adults) === 1 ? "adult" : "adults"} · ${p.kids} ${Number(p.kids) === 1 ? "child" : "children"}`,
      ],
    ]);
    let body = "";
    if (kind === "receipt")
      body =
        fields([
          ["Booking reference", p.reference],
          ["Customer", p.name],
          ["Receipt date", display.date(p.receipt.date)],
          ["Payment method", p.receipt.method],
          ["Recorded receipt", currency(p.receipt.paise)],
        ]) +
        "<p>Preview of a single dated receipt. Opening amounts and other payments are excluded.</p>";
    else if (kind === "driver")
      body =
        shared +
        "<p>Internal operations preview · not a customer document. Saved confirmed legs only; verify assignments before travel.</p>" +
        rows("Assigned transport", p.transport, [
          ["vehicle", "Vehicle"],
          ["driver", "Driver"],
          ["registration", "Registration"],
          ["start", "Start"],
          ["end", "End"],
          ["pickup", "Pickup"],
          ["drop", "Drop"],
          ["passengers", "Passengers"],
        ]);
    else
      body =
        shared +
        `<p>${kind === "quotation" ? "Proposed travel arrangements; no validity period or availability guarantee has been approved." : "Recorded booking status only. Individual service availability is not guaranteed by this preview."}</p>` +
        rows("Accommodation (saved plan)", p.hotel, [
          ["property", "Property"],
          ["roomType", "Room"],
          ["checkin", "Check-in"],
          ["checkout", "Check-out"],
          ["rooms", "Rooms"],
          ["meal", "Meal"],
        ]) +
        rows("Transport (saved plan)", p.cab, [
          ["category", "Category"],
          ["pickup", "Pickup"],
          ["drop", "Drop"],
          ["start", "Start"],
          ["end", "End"],
        ]) +
        rows("Activities (saved plan)", p.activity, [
          ["name", "Activity"],
          ["date", "Date"],
          ["location", "Location"],
        ]) +
        terms("Inclusions", p.inclusions) +
        terms("Exclusions", p.exclusions) +
        `<section><h3>Recorded booking amounts</h3>${fields([
          ["Booking amount", currency(p.total)],
          ["Amount paid", currency(p.paid)],
          ["Outstanding", currency(p.due)],
          ["Customer credit", currency(p.credit)],
        ])}</section>`;
    return `<article class="doc-paper">${notice}<div class="doc-brand"><img src="assets/itinerary-brand/logo.webp" alt="Munnar Dreams Holidays"><div><strong>Munnar Dreams Holidays</strong><h2>${h(kinds[kind])}</h2></div></div>${body}</article>`;
  }
  const allowed = new Set(ref.templates.flatMap((x) => x.variables));
  const restricted = new Set(["driver_name", "driver_phone"]);
  function merge(input, values) {
    const missing = new Set(),
      unknown = new Set();
    const source = String(input ?? "");
    const tokens = /\{\{([^{}]*)\}\}/g;
    const output = source.replace(tokens, (_, raw) => {
      const k = raw.trim();
      if (restricted.has(k)) return "[Unavailable: driver sharing requires approval]";
      if (!allowed.has(k)) {
        unknown.add(k);
        return `[Unknown: ${k}]`;
      }
      if (!Object.hasOwn(values, k) || !text(values[k])) {
        missing.add(k);
        return `[Not configured: ${k}]`;
      }
      return String(values[k]);
    });
    if (/\{\{|\}\}/.test(source.replace(tokens, "")))
      unknown.add("malformed placeholder");
    return { output, missing: [...missing], unknown: [...unknown] };
  }
  function messageEligibility(t, r, p) {
    if (!active(r))
      return "Draft, cancelled or lost booking: message preparation disabled.";
    if (!t.enabled) return "Template is inactive in this session.";
    if (t.category === "booking" && !confirmed(r))
      return "Confirmation draft requires a confirmed booking status.";
    if (t.key === "payment_received_whatsapp" && !p.receipt)
      return "Select a dated receipt.";
    if (
      t.key === "balance_reminder_whatsapp" &&
      (!p.due || !r.paymentDue || !finance.date(r.paymentDue))
    )
      return "A positive balance and explicit valid due date are required.";
    if (t.key === "driver_details_whatsapp")
      return "Driver details draft unavailable. Sharing the driver name or phone is deferred until recipient authority is approved.";
    if (t.category === "post_trip" && r.status !== "Completed")
      return "Post-trip draft requires a completed booking.";
    return "";
  }
  function values(r, p, settings = {}) {
    const leg = p.transport.length === 1 ? p.transport[0] : {},
      start = leg.start || "",
      travelEnabled = ops.service(r, "travel");
    return {
      customer_name: p.name,
      booking_code: p.reference,
      pickup_date:
        text(start).slice(0, 10) || (travelEnabled ? text(r.start) : ""),
      pickup_time: start.includes("T") ? start.split("T")[1] : "",
      pickup_location: leg.pickup || (travelEnabled ? text(r.pickup) : ""),
      drop_location: leg.drop || (travelEnabled ? text(r.drop) : ""),
      adults: String(p.adults),
      children: String(p.kids),
      passenger_count: String(Number(p.adults) + Number(p.kids)),
      total_amount: decimal(p.total),
      net_paid: decimal(p.paid),
      balance_amount: decimal(p.due),
      payment_amount: p.receipt ? decimal(p.receipt.paise) : "",
      payment_date: p.receipt?.date,
      payment_method: p.receipt?.method,
      travel_date_range: p.travel,
      vehicle_name: leg.vehicle,
      vehicle_number: leg.registration,
      pickup_datetime: start,
      company_phone: settings.phone,
      company_email: settings.email,
      review_url: settings.review,
    };
  }
  function recipient(channel, raw) {
    const v = text(raw);
    return channel === "email"
      ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
      : /^\+[1-9]\d{6,14}$/.test(v.replace(/[\s()-]/g, ""));
  }
  // Session-only working configuration: no durable user records, credentials or permissions.
  const staleMessage =
    "Saved bookings changed in another tab. Reopen this module to refresh before preparing another draft.";
  let stale = false;
  let settings = { phone: "", email: "", review: "" },
    templates = ref.templates.map((t) => ({
      ...t,
      enabled: true,
      body: t.body
        .replace("The quotation is subject to the stated validity and availability.", "Please confirm the arrangements and availability with us.")
        .replace("Total Package:", "Total amount:")
        .replace("Advance Paid:", "Amount paid:")
        .replace("Destination: {{drop_location}}", "Drop-off: {{drop_location}}"),
    }));
  const opt = (v, l, sel = false) =>
    `<option value="${h(v)}"${sel ? " selected" : ""}>${h(l)}</option>`;
  const selector = (name, label, opts) =>
    `<label><span id="doc-label-${name}">${h(label)}</span><span class="select-control"><select name="${name}" aria-labelledby="doc-label-${name}">${opts}</select></span></label>`;
  const input = (name, label, v = "", type = "text") =>
    `<label>${h(label)}<input name="${name}" type="${type}" value="${h(v)}" maxlength="300"></label>`;
  const area = (name, label, v) =>
    `<label>${h(label)}<textarea name="${name}" rows="7" maxlength="6000">${h(v)}</textarea></label>`;
  const button = (label, extra = "") =>
    `<button type="button" class="btnx${extra.includes('="preview"') || extra.includes('="message"') ? "" : " secondary"}" ${extra}>${h(label)}</button>`;
  const picker = (rows) =>
    selector(
      "doc-booking",
      "Saved booking",
      opt("", "Select booking") +
        rows.map((r) => opt(r.id, `${r.reference} · ${r.name}`)).join(""),
    );
  function receiptPicker(r) {
    return selector(
      "doc-receipt",
      "Individual dated receipt",
      opt("", "Select receipt") +
        (r
          ? finance
              .ledger(r)
              .receipts.map((x, i) =>
                opt(x.id, `${i + 1} · ${x.date} · ${currency(x.paise)}`),
              )
              .join("")
          : ""),
    );
  }
  function roleMatrix() {
    return `<section class="panel"><h2>Role-permission reference</h2><p>Starting grants from the original SQL seed, not enforced permissions. No sign-in, password, role assignment or audit controls are active.</p><div class="doc-matrix" tabindex="0" role="region" aria-label="Scrollable role permission matrix"><table><thead><tr><th scope="col">Permission</th>${ref.roles.map((r) => `<th scope="col">${h(r[0])}</th>`).join("")}</tr></thead><tbody>${ref.permissions.map(([k, l]) => `<tr><th scope="row">${h(l)}<br><small>${h(k)}</small></th>${ref.roles.map((r) => `<td>${ref.grants[r[1]].includes(k) ? "Granted" : "—"}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
  }
  function render(page, rows) {
    if (page === "Document Centre")
      return `<section class="panel doc-controls"><h2>Prepare a local document</h2><p>Saved records only. All previews are synthetic and unissued. No official PDF, document number or version history.</p><form id="doc-form"><div class="doc-grid">${picker(rows)}${selector(
        "doc-kind",
        "Document type",
        Object.entries(kinds)
          .map(([k, v]) => opt(k, v))
          .join(""),
      )}<div id="doc-receipt-slot" hidden>${receiptPicker(null)}</div></div><div class="toolbar">${button("Generate preview", 'data-doc-action="preview"')}${button("Print demo preview", 'data-doc-action="print" disabled')}${button("Close preview", 'data-doc-action="close" disabled')}</div></form><p id="doc-feedback" role="status" aria-live="polite"></p></section><div id="doc-output" tabindex="-1"></div>`;
    if (page === "Message Templates")
      return `<section class="panel"><h2>Prepare a message draft</h2><p>Original starter templates, not approved for sending. Session-only edits. No links open and no message is sent.</p><form id="msg-form"><div class="doc-grid">${picker(rows)}${selector("msg-template", "Starter template", templates.map((t) => opt(t.key, t.name + " · " + t.channel + (t.enabled ? "" : " · inactive"))).join(""))}<div id="doc-receipt-slot" hidden>${receiptPicker(null)}</div></div><div id="msg-editor"></div><p id="doc-feedback" role="status"></p></form><div id="msg-output"></div></section>`;
    if (page === "Staff & Permissions")
      return `<section class="panel"><h2>Existing staff references</h2><p>Names are synthetic booking references, not authenticated users. Staff CRUD and role assignments require the backend.</p>${
        terms("Consultants / staff", [
          ...new Set(
            rows
              .flatMap((r) => [
                r.consultant,
                r.advanced?.scalars?.followStaff,
                r.advanced?.scalars?.reminderStaff,
                r.advanced?.scalars?.paymentStaff,
              ])
              .map(text)
              .filter(Boolean),
          ),
        ]) || "<p>No staff references recorded.</p>"
      }</section>${roleMatrix()}`;
    return `<section class="panel"><h2>Organisation draft settings</h2><p>Munnar Dreams Holidays · Existing source logo for local preview; owner asset approval pending. Only fictional contact values. Settings remain in this browser session until reload; no live recipients or issued documents.</p><form id="doc-settings">${input("phone", "Company phone", settings.phone)}${input("email", "Company email", settings.email, "email")}${input("review", "Review URL (text only)", settings.review)}<button class="btnx" type="submit">Apply session settings</button><p id="doc-feedback" role="status"></p></form><p>INR · Asia/Kolkata · Tax, bank information, terms, numbering, retention and official contact approval are pending.</p></section>`;
  }
  function feedback(s) {
    const e = document.getElementById("doc-feedback");
    if (e) e.textContent = s;
  }
  function selected(form) {
    return records.find((r) => r.id === form.elements["doc-booking"].value);
  }
  function invalidate() {
    const out = $("doc-output");
    if (out) out.innerHTML = "";
    const m = $("msg-output");
    if (m) m.innerHTML = "";
    document
      .querySelectorAll('[data-doc-action="print"],[data-doc-action="close"]')
      .forEach((b) => (b.disabled = true));
  }
  function templateEditor() {
    const f = $("msg-form");
    if (!f) return;
    const t = templates.find((v) => v.key === f.elements["msg-template"].value);
    $("msg-editor").innerHTML =
      `<p>${h(display.label(t.category))} · ${h(t.channel === "email" ? "Email" : "WhatsApp")} · English</p>${input("msg-name", "Display name", t.name)}${t.channel === "email" ? input("msg-subject", "Template subject", t.subject) : ""}${area("msg-body", "Template body", t.body)}<label class="check-option"><input type="checkbox" name="msg-enabled" ${t.enabled ? "checked" : ""}> Active for session drafts</label><details><summary>Supported variables</summary><p>Driver name and phone are unavailable until sharing is approved.</p><p>${[...allowed].map((k) => h("{{" + k + "}}")).join(" · ")}</p></details><div class="toolbar">${button("Apply session template", 'data-doc-action="save-template"')}${button("Prepare editable draft", 'data-doc-action="message"' + (stale ? " disabled" : ""))}</div>`;
  }
  function refreshReceipt() {
    const f = $("doc-form") || $("msg-form");
    if (!f) return;
    const slot = $("doc-receipt-slot"),
      r = selected(f);
    slot.hidden =
      f.id === "doc-form"
        ? f.elements["doc-kind"].value !== "receipt"
        : f.elements["msg-template"].value !== "payment_received_whatsapp";
    slot.innerHTML = receiptPicker(r);
  }
  function onRender() {
    stale = false;
    if ($("msg-form")) templateEditor();
  }
  function bind() {
    const root = $("view");
    root.addEventListener("change", (e) => {
      const f = e.target.form;
      if (!f || !["doc-form", "msg-form"].includes(f.id) || !["doc-booking","doc-kind","doc-receipt","msg-template"].includes(e.target.name)) return;
      invalidate();
      if (["doc-booking", "doc-kind", "msg-template"].includes(e.target.name)) {
        refreshReceipt();
        if (e.target.name === "msg-template") templateEditor();
      }
      feedback(stale ? staleMessage : "");
    });
    root.addEventListener("input", (e) => {
      if (e.target.closest("#msg-editor")) invalidate();
    });
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-doc-action]");
      if (!b) return;
      const a = b.dataset.docAction;
      try {
        if (a === "close") {
          invalidate();
          root.querySelector('[data-doc-action="preview"]')?.focus();
          return;
        }
        if (a === "print") {
          if ($("doc-output")?.innerHTML) window.print();
          return;
        }
        if (stale && ["preview", "message"].includes(a))
          throw Error(staleMessage);
        const f = $("doc-form") || $("msg-form");
        if (!f) return;
        invalidate();
        if (a === "preview") {
          const r = selected(f);
          $("doc-output").innerHTML = markup(
            f.elements["doc-kind"].value,
            r,
            r ? tripDates(r) : null,
            f.elements["doc-receipt"].value,
          );
          root
            .querySelectorAll(
              '[data-doc-action="print"],[data-doc-action="close"]',
            )
            .forEach((x) => (x.disabled = false));
          $("doc-output").focus();
          feedback("Local preview prepared; not issued.");
          return;
        }
        const t = templates.find(
          (x) => x.key === f.elements["msg-template"].value,
        );
        const next = {
          ...t,
          name: text(f.elements["msg-name"].value),
          subject: f.elements["msg-subject"]?.value || "",
          body: f.elements["msg-body"].value,
          enabled: f.elements["msg-enabled"].checked,
        };
        if (
          !next.name ||
          !text(next.body) ||
          (next.channel === "email" && !text(next.subject))
        )
          throw Error(
            "Enter a display name, body and email subject where applicable.",
          );
        if (a === "save-template") {
          const problems = [
            ...merge(next.body, {}).unknown,
            ...merge(next.subject, {}).unknown,
          ];
          if (problems.length)
            throw Error("Unknown variables: " + problems.join(", "));
          templates = templates.map((x) => (x.key === t.key ? next : x));
          f.elements["msg-template"].options[
            f.elements["msg-template"].selectedIndex
          ].textContent =
            next.name +
            " · " +
            next.channel +
            (next.enabled ? "" : " · inactive");
          feedback("Session template updated. No server record created.");
          return;
        }
        if (a === "message") {
          const r = selected(f);
          const p = project(
              r,
              r ? tripDates(r) : null,
              f.elements["doc-receipt"].value,
            ),
            error = messageEligibility(t, r, p);
          if (error) throw Error(error);
          const v = values(r, p, settings),
            body = merge(t.body, v),
            subject = merge(t.subject, v),
            issues = [
              ...new Set([
                ...body.missing,
                ...subject.missing,
                ...body.unknown,
                ...subject.unknown,
              ]),
            ];
          const raw =
            next.channel === "email" ? r.email : r.whatsapp || r.phone;
          const note = recipient(next.channel, raw)
            ? "Recipient format plausible; not verified or authorized."
            : "Recipient missing or ambiguous. No country code is inferred.";
          $("msg-output").innerHTML =
            `<section class="doc-draft"><h3>Editable local draft — not sent</h3><p>${h(note)}</p>${issues.length ? `<p role="alert">Review unresolved variables: ${h(issues.join(", "))}</p>` : ""}${input("draft-recipient", "Review recipient (synthetic)", raw || "")}${next.channel === "email" ? input("draft-subject", "Draft subject", subject.output) : ""}${area("draft-body", "Draft message", body.output)}<p>No send, WhatsApp opening, delivery history or provider connection. Editing this draft does not change the booking.</p></section>`;
          feedback("Draft prepared locally.");
        }
      } catch (err) {
        feedback(err.message || "Unable to prepare preview.");
      }
    });
    root.addEventListener("submit", (e) => {
      if (!["doc-settings", "doc-form", "msg-form"].includes(e.target.id))
        return;
      e.preventDefault();
      if (e.target.id === "doc-settings") {
        const f = e.target;
        settings = {
          phone: text(f.elements.phone.value),
          email: text(f.elements.email.value),
          review: text(f.elements.review.value),
        };
        feedback(
          "Session settings applied. No approved business record created.",
        );
      }
    });
    window.addEventListener("storage", (e) => {
      if (
        (e.key === storageKey || e.key === null) &&
        [
          "Document Centre",
          "Message Templates",
          "Staff & Permissions",
        ].includes(current)
      ) {
        stale = true;
        invalidate();
        feedback(staleMessage);
        root
          .querySelectorAll(
            '[data-doc-action="preview"],[data-doc-action="message"]',
          )
          .forEach((b) => (b.disabled = true));
      }
    });
    root.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && $("doc-output")?.innerHTML) {
        invalidate();
        root.querySelector('[data-doc-action="preview"]')?.focus();
        e.preventDefault();
      }
    });
  }
  return {
    project,
    eligibility,
    markup,
    merge,
    recipient,
    messageEligibility,
    values,
    transport,
    reference: ref,
    render,
    onRender,
    bind,
  };
})();
if (typeof module !== "undefined") module.exports = MDHDocuments;

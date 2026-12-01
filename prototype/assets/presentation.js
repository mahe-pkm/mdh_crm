/* Shared display helpers. Keep stored values and export formats unchanged. */
const MDHPresentation = (() => {
  const count = (value, singular, plural = singular + "s") =>
    `${value} ${Number(value) === 1 ? singular : plural}`;
  const label = (value) => {
    const text = String(value ?? "").replaceAll("_", " ");
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
  };
  const dateFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC", day: "numeric", month: "short", year: "numeric",
  });
  function date(value) {
    const raw = String(value ?? "");
    const match = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?)?$/.exec(raw);
    if (!match) return raw;
    const day = new Date(match[1] + "T00:00:00Z");
    if (!Number.isFinite(day.valueOf()) || day.toISOString().slice(0, 10) !== match[1]) return raw;
    return dateFormatter.format(day) + (match[2] ? ", " + match[2] : "");
  }
  const mealNames = {CP:"Breakfast included", MAP:"Breakfast and one main meal included",
    AP:"Breakfast, lunch and dinner included", EP:"Room only"};
  const meal = (value) => Object.hasOwn(mealNames, value) ? mealNames[value] : value;
  function badge(value, escape) {
    const text = String(value ?? "");
    const tone = {
      active:"success", confirmed:"success", completed:"success", cancelled:"danger",
      requested:"info", pending:"warning", tentative:"warning", maintenance:"warning",
      snoozed:"warning", inactive:"neutral", archived:"neutral", draft:"neutral",
    }[text.toLowerCase()] || "neutral";
    return `<span class="pill pill--${tone}">${escape(label(text))}</span>`;
  }
  return {count, label, date, meal, badge};
})();
if (typeof module !== "undefined" && module.exports) module.exports = MDHPresentation;

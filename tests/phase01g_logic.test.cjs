const assert = require("node:assert/strict");
const view = require("../prototype/assets/presentation.js");
const documents = require("../prototype/assets/documents.js");

assert.equal(view.count(1, "child", "children"), "1 child");
assert.equal(view.count(2, "child", "children"), "2 children");
assert.equal(view.count(0, "event"), "0 events");
assert.equal(view.date("2026-11-29T09:00:00"), "29 Nov 2026, 09:00");
assert.equal(view.date("2026-02-29"), "2026-02-29");
assert.equal(view.label("post_trip"), "Post trip");
assert.equal(view.meal("CP"), "Breakfast included");
assert.equal(documents.merge("{{driver_phone}}", { driver_phone: "PRIVATE" }).output,
             "[Unavailable: driver sharing requires approval]");
console.log("8 Phase 01G display and privacy assertions passed");

"""Isolated browser acceptance for the fictional hotel catalogue and booking integration."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

import browser_qa as qa
from phase01e_qa import add, fill, input_field, review, rows, saved

OUT = Path(os.getenv("MDH_QA_EVIDENCE", "reports/evidence/phase-01fb1"))
OUT.mkdir(parents=True, exist_ok=True)
qa.EVIDENCE = OUT
KEY = "mdh-demo-hotels-v1"
PRIVATE_REASON = "TEST ONLY PRIVATE COST DECISION"


def setup(page):
    page.set_default_timeout(7000)
    page.clock.set_fixed_time(datetime(2026, 11, 26, 9, tzinfo=timezone.utc))
    page.reload()


def catalogue_data(page):
    return page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", KEY)


def manage(page, name="Demo Fern Lodge"):
    qa.nav(page, "Hotels")
    card = page.locator("#hotel-list article").filter(has_text=name)
    card.get_by_role("button", name="Manage").click()
    expect(page.locator("#hotel-property").get_by_role("heading", name=name, exact=True)).to_be_focused()


def hotel_action(scope, action):
    return scope.locator(f'[data-hotel-action="{action}"]')


def accept_action(page, scope, action):
    page.once("dialog", lambda dialog: dialog.accept())
    hotel_action(scope, action).click()


def save_form(page, **values):
    form = page.locator("#hotel-form")
    for name, value in values.items():
        field = form.locator(f'[name="{name}"]')
        if field.evaluate("(element) => element.tagName") == "SELECT":
            field.select_option(value)
        else:
            field.fill(value)
    form.locator('[name="synthetic"]').check()
    form.locator('[type="submit"]').click()


def catalogue(page):
    setup(page)
    qa.nav(page, "Hotels")
    search = page.get_by_role("textbox", name="Search properties")
    search.fill("Retreat")
    expect(page.locator("#hotel-list")).to_contain_text("Demo Hill Retreat")
    expect(page.locator("#hotel-list")).not_to_contain_text("Demo Fern Lodge")
    search.fill("")
    page.locator('[name="hotel-destination"]').select_option("Munnar")
    expect(page.locator("#hotel-list")).not_to_contain_text("Demo Hill Retreat")
    page.locator('[name="hotel-destination"]').select_option("")
    hotel_action(page, "add-hotel").click()
    save_form(page, name="Demo New Property", destination="Demo destination", category="Standard")
    hotel = next(h for h in catalogue_data(page)["hotels"] if h["name"] == "Demo New Property")
    hotel_action(page, "edit-hotel").click()
    save_form(page, name="Demo Renamed Property")
    assert next(h for h in catalogue_data(page)["hotels"] if h["id"] == hotel["id"])["name"] == "Demo Renamed Property"
    hotel_action(page, "add-room").click()
    save_form(page, name="Demo room", maxGuests="4", inventory="7")
    room = next(r for r in catalogue_data(page)["rooms"] if r["hotelId"] == hotel["id"])
    hotel_action(page, "edit-room").click()
    save_form(page, name="Demo edited room", maxGuests="3", inventory="2")
    assert any(r["id"] == room["id"] and r["inventory"] == 2 and r["maxGuests"] == 3
               for r in catalogue_data(page)["rooms"])
    for action, collection, key in (("toggle-room", "rooms", room["id"]),
                                    ("toggle-hotel", "hotels", hotel["id"])):
        for state in (False, True):
            accept_action(page, page, action)
            assert next(row for row in catalogue_data(page)[collection] if row["id"] == key)["active"] == state
    page.reload()
    manage(page, "Demo Renamed Property")
    expect(page.locator("#hotel-property")).to_contain_text("Demo edited room")
    expect(page.locator("#hotel-property")).to_contain_text("Reference inventory 2")


def rate_card(page, label):
    return page.locator("#hotel-property article").filter(
        has=page.locator("strong", has_text=label),
    )


def stage(page, label, **overrides):
    hotel_action(page, "add-rate").click()
    values = {"roomId": "demo-room-1", "label": label, "from": "2026-12-05",
              "to": "2026-12-08", "basePaise": "333.33", "tax": "included"}
    save_form(page, **(values | overrides))


def rate_versions(page):
    setup(page)
    manage(page)
    stage(page, "Invalid supplement", supplementPaise="1.01",
          supplementFrom="2026-12-03", supplementTo="2026-12-06")
    expect(page.locator("#hotel-form-error")).to_contain_text("Supplement dates must be inside the rate period")
    page.once("dialog", lambda dialog: dialog.accept())
    hotel_action(page, "cancel-edit").click()
    stage(page, "Expired synthetic", **{"from": "2026-10-01", "to": "2026-10-02"})
    accept_action(page, rate_card(page, "Expired synthetic"), "activate-rate")
    expect(page.locator("#hotel-message")).to_contain_text("Historical rates cannot be activated")
    stage(page, "Tax excluded metadata", tax="excluded")
    accept_action(page, rate_card(page, "Tax excluded metadata"), "activate-rate")
    expect(page.locator("#hotel-message")).to_contain_text("Only explicit tax-inclusive")
    stage(page, "Overlap synthetic")
    accept_action(page, rate_card(page, "Overlap synthetic"), "activate-rate")
    expect(page.locator("#hotel-message")).to_contain_text("Overlapping active rate")
    assert all(r["status"] == "staged" for r in catalogue_data(page)["rates"] if r["label"] in {
        "Expired synthetic", "Tax excluded metadata", "Overlap synthetic"})
    accept_action(page, rate_card(page, "Overlap synthetic"), "archive-rate")
    expect(rate_card(page, "Overlap synthetic")).to_contain_text("archived")
    stage(page, "Independent synthetic version", meal="EP", rackPaise="420.00")
    accept_action(page, rate_card(page, "Independent synthetic version"), "activate-rate")
    expect(rate_card(page, "Independent synthetic version")).to_contain_text("active")
    hotel_action(rate_card(page, "Demo regular"), "clone-rate").click()
    save_form(page, label="Demo replacement", basePaise="2234.56")
    accept_action(page, rate_card(page, "Demo replacement"), "replace-rate")
    data = catalogue_data(page)["rates"]
    old = next(r for r in data if r["id"] == "demo-rate-1")
    replacement = next(r for r in data if r["label"] == "Demo replacement")
    assert (old["status"], old["basePaise"], old["replacedByRateId"]) == (
        "archived", 217300, replacement["id"])
    assert replacement["status"] == "active" and replacement["basePaise"] == 223456
    assert replacement["replacesRateId"] == old["id"]
    page.reload()
    manage(page)
    expect(rate_card(page, "Demo replacement")).to_contain_text("Based on Demo regular")


def open_hotel_booking(page, name):
    qa.new(page)
    qa.identity(page, name)
    qa.field(page, "type").select_option("Hotel Only")
    qa.field(page, "total").fill("15000.01")
    qa.field(page, "paid").fill("1000.02")
    return rows(page, "hotel").first


def controls(row, what):
    return row.locator(f'[data-hotel-select="{what}"]')


def book_action(row, what):
    return row.locator(f'[data-hotel-book="{what}"]')


def choose(row, destination="Munnar", hotel="demo-hotel-1", room="demo-room-1", meal="CP"):
    row.locator(".hotel-picker > summary").click()
    controls(row, "destination").select_option(destination)
    controls(row, "hotelId").select_option(hotel)
    controls(row, "roomId").select_option(room)
    controls(row, "meal").select_option(meal)


def saved_record(page, name):
    return next(record for record in saved(page) if record["name"] == name)


def editor(page):
    setup(page)
    name = "Synthetic Hotel Snapshot"
    row = open_hotel_booking(page, name)
    fill(row, checkin="2026-12-18", checkout="2026-12-22", rooms="1", notes="PRIVATE ALLOCATION NOTE")
    choose(row)
    expect(book_action(row, "apply")).to_be_disabled()
    book_action(row, "estimate").click()
    result = row.locator("[data-hotel-result]")
    expect(result).to_contain_text("₹10,904.00")
    expect(result.locator("li")).to_have_count(4)
    expect(result).to_contain_text("2026-12-20 · Demo festive")
    row.locator(".hotel-picker").scroll_into_view_if_needed()
    page.screenshot(path=OUT / "booking-estimate-desktop.png", animations="disabled")
    page.evaluate("(key)=>{const c=MDHHotels.fixture();c.rates[0].basePaise+=1;localStorage.setItem(key,JSON.stringify(c))}", KEY)
    book_action(row, "apply").click()
    expect(result).to_contain_text("Calculate a new estimate")
    expect(input_field(row, "supplierCost")).to_have_value("")
    page.evaluate("(key)=>localStorage.setItem(key,JSON.stringify(MDHHotels.fixture()))", KEY)
    book_action(row, "estimate").click()
    book_action(row, "apply").click()
    expect(input_field(row, "supplierCost")).to_have_value("10904.00")
    expect(qa.field(page, "total")).to_have_value("15000.01")
    expect(page.locator("#balance")).to_have_text("Due ₹13,999.99")
    second = add(page, "hotel")
    fill(second, property="Manual Synthetic Guesthouse", checkin="2026-12-22", checkout="2026-12-24",
         rooms="1", supplierCost="321.09")
    second.locator(".hotel-picker > summary").click()
    controls(second, "reason").fill("Synthetic one-off property estimate")
    book_action(second, "manual").click()
    expect(second.locator("[data-hotel-snapshot]")).to_contain_text("reason recorded")
    summary = review(page)
    expect(summary).to_contain_text("Demo Fern Lodge")
    expect(summary).to_contain_text("Manual Synthetic Guesthouse")
    for private in ("10,904", "321.09", "demo-rate-1", "PRIVATE ALLOCATION NOTE",
                    "Synthetic one-off property estimate"):
        expect(summary).not_to_contain_text(private)
    qa.button(page, "Save draft").click()
    expect(page.get_by_role("heading", name="Bookings", exact=True)).to_be_visible()
    first_save = saved_record(page, name)
    hotel, manual = first_save["advanced"]["hotel"]
    snapshot = hotel["hotelRateSnapshot"]
    assert snapshot["effectivePaise"] == 1090400 and len(snapshot["nights"]) == 4
    assert hotel["catalogHotelId"] == "demo-hotel-1" and hotel["catalogRoomId"] == "demo-room-1"
    assert manual["hotelRateHistory"][0]["newPaise"] == 32109

    # Catalogue writes change only future estimates. Archived records remain findable here and in saved bookings.
    manage(page)
    accept_action(page, rate_card(page, "Demo regular"), "archive-rate")
    accept_action(page, page, "toggle-room")
    accept_action(page, page, "toggle-hotel")
    page.reload()
    manage(page)
    expect(rate_card(page, "Demo regular")).to_contain_text("archived")
    qa.nav(page, "Bookings")
    qa.open_booking(page, name)
    row = rows(page, "hotel").first
    expect(input_field(row, "supplierCost")).to_have_value("10904.00")
    row.locator(".hotel-picker > summary").click()
    row.get_by_text("Saved nightly rate breakdown").click()
    expect(row.locator("[data-hotel-history]")).to_contain_text("Demo regular")
    expect(controls(row, "hotelId").get_by_role("option", name="Demo Fern Lodge")).to_have_count(0)
    fill(row, supplierCost="12000.00")
    qa.field(page, "status").select_option("Confirmed")
    qa.button(page, "Save booking").click()
    expect(page.locator("#form-feedback")).to_contain_text("Hotel estimate changed")
    fill(row, checkout="2026-12-21")
    controls(row, "reason").fill(PRIVATE_REASON)
    book_action(row, "override").click()
    expect(row.locator("[data-hotel-result]")).to_contain_text("Stay details changed")
    fill(row, checkout="2026-12-22")
    book_action(row, "override").click()
    expect(row.locator("[data-hotel-snapshot]")).to_contain_text("₹12,000.00")
    summary = review(page)
    expect(summary).not_to_contain_text(PRIVATE_REASON)
    expect(summary).not_to_contain_text("12,000")
    qa.save(page)
    page.reload()
    latest = saved_record(page, name)
    new_hotel = latest["advanced"]["hotel"][0]
    assert (latest["id"], latest["reference"], latest["total"], latest["paid"]) == (
        first_save["id"], first_save["reference"], 15000.01, 1000.02)
    assert [r["id"] for r in latest["advanced"]["hotel"]] == [hotel["id"], manual["id"]]
    assert new_hotel["hotelRateHistory"][0]["snapshot"] == snapshot
    assert new_hotel["hotelRateHistory"][0]["previousPaise"] == 1090400
    assert new_hotel["hotelRateHistory"][0]["reason"] == PRIVATE_REASON
    qa.nav(page, "Bookings")
    qa.rows(page).filter(has_text=name).get_by_role("button", name="Details", exact=True).click()
    detail = page.locator("#view")
    expect(detail).to_contain_text("Demo Fern Lodge")
    for value in (PRIVATE_REASON, "12,000", "PRIVATE ALLOCATION NOTE", "Demo regular"):
        expect(detail).not_to_contain_text(value)
    qa.button(page, "Back to list").click()
    exports = qa.csv_rows(page, "Export CSV")
    record = next(item for item in exports if item["reference"] == latest["reference"])
    assert record["total"] == "15000.01" and record["paid"] == "1000.02"
    assert not ({"supplierCost", "hotelRateHistory", "hotelRateSnapshot", "internal"} & record.keys())
    assert all(value not in repr(exports) for value in (PRIVATE_REASON, "demo-rate-1", "PRIVATE ALLOCATION NOTE"))

    qa.open_booking(page, name)
    row = rows(page, "hotel").first
    fill(row, checkout="2026-12-23", supplierCost="12500.00")
    notice = row.locator("[data-hotel-snapshot]")
    expect(notice).to_be_visible()
    expect(notice).to_contain_text("Allocation or cost changed")
    row.locator(".hotel-picker > summary").click()
    controls(row, "reason").fill("Synthetic date extension")
    book_action(row, "unlink").click()
    expect(notice).to_contain_text("Manual demo estimate ₹12,500.00")
    qa.save(page)
    switched = saved_record(page, name)["advanced"]["hotel"][0]
    assert switched["id"] == hotel["id"]
    assert "hotelRateSnapshot" not in switched
    assert switched["hotelManualDecision"]["effectivePaise"] == 1250000
    assert switched["hotelRateHistory"][-1]["snapshot"]["effectivePaise"] == 1200000



def rate_failures(page):
    setup(page)
    row = open_hotel_booking(page, "Synthetic Rate Boundaries")
    fill(row, checkin="2026-12-24", checkout="2026-12-26", rooms="2")
    choose(row)
    controls(row, "extraAdults").fill("1")
    book_action(row, "estimate").click()
    result = row.locator("[data-hotel-result]")
    expect(result).to_contain_text("₹16,056.00")
    expect(result).to_contain_text("Supplement ₹840.00")
    fill(row, checkout="2026-12-23")
    expect(book_action(row, "apply")).to_be_disabled()
    book_action(row, "estimate").click()
    expect(result).to_contain_text("ordered stay dates")
    fill(row, checkout="2026-12-26")
    controls(row, "extraAdults").fill("5")
    book_action(row, "estimate").click()
    expect(result).to_contain_text("capacity")
    row.locator(".hotel-picker > summary").click()
    choose(row, "Marayoor", "demo-hotel-2", "demo-room-2", "MAP")
    controls(row, "extraAdults").fill("1")
    book_action(row, "estimate").click()
    expect(result).to_contain_text("extra-guest rate is missing")
    controls(row, "extraAdults").fill("0")
    page.clock.set_fixed_time(datetime(2027, 2, 1, 9, tzinfo=timezone.utc))
    book_action(row, "estimate").click()
    expect(result).to_contain_text("no approved matching rate")
    expect(book_action(row, "apply")).to_be_disabled()


def malformed(page):
    setup(page)
    page.evaluate("(key)=>localStorage.setItem(key,'{bad json')", KEY)
    qa.nav(page, "Hotels")
    expect(page.locator("#hotel-message")).to_contain_text("storage unavailable or invalid")
    hotel_action(page, "add-hotel").click()
    save_form(page, name="Synthetic Reject", destination="Synthetic Reject")
    expect(page.locator("#hotel-form-error")).to_contain_text("storage unavailable or invalid")
    assert page.evaluate("(key)=>localStorage.getItem(key)", KEY) == "{bad json"


def failed_write(page):
    setup(page)
    qa.nav(page, "Hotels")
    page.evaluate("""(key)=>{
      const set = Storage.prototype.setItem;
      window.restoreHotelWrites = () => { Storage.prototype.setItem = set; };
      Storage.prototype.setItem = function(name, data) {
        if (name === key) throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
        return set.call(this,name,data);
      };
    }""", KEY)
    hotel_action(page, "add-hotel").click()
    save_form(page, name="Synthetic Retry Property", destination="Synthetic retry")
    expect(page.locator("#hotel-form-error")).to_contain_text("could not be saved")
    expect(page.locator("#hotel-form [name=name]")).to_have_value("Synthetic Retry Property")
    assert catalogue_data(page) is None
    page.evaluate("restoreHotelWrites()")
    save_form(page)
    assert any(h["name"] == "Synthetic Retry Property" for h in catalogue_data(page)["hotels"])


def responsive(page, width):
    setup(page)
    manage(page)
    prop = page.locator("#hotel-property")
    expect(prop).to_be_visible()
    assert qa.scroll_width(page) <= 1
    page.screenshot(path=OUT / f"hotels-{width}.png", animations="disabled")
    row = open_hotel_booking(page, f"Synthetic Responsive {width}")
    summary = row.locator(".hotel-picker > summary")
    summary.focus()
    expect(summary).to_be_focused()
    summary.press("Space")
    selector = controls(row, "destination")
    expect(selector).to_be_visible()
    assert qa.scroll_width(page) <= 1
    summary.focus()
    assert summary.evaluate("(e)=>getComputedStyle(e).outlineStyle") == "solid"
    assert selector.evaluate("(e)=>getComputedStyle(e).appearance") == "none"
    assert selector.evaluate("(e)=>getComputedStyle(e.parentElement,'::after').content") != "none"
    if width <= 768:
        for control in (summary, selector, book_action(row, "estimate")):
            assert control.bounding_box()["height"] >= 44
    summary.scroll_into_view_if_needed()
    page.screenshot(path=OUT / f"picker-{width}.png", animations="disabled")


if __name__ == "__main__":
    with sync_playwright() as pw:
        edge = pw.chromium.launch(channel=os.getenv("MDH_BROWSER_CHANNEL", "msedge"))
        print(f"Edge Chromium {edge.version}", flush=True)
        for name, scenario in (
            ("Property, search, room editing and stable archive/restore", catalogue),
            ("Rate staging, historical and overlap rejection, replacement", rate_versions),
            ("Estimate, stale quote/snapshot, archived history and customer privacy", editor),
            ("Supplement, invalid stay, extra price, capacity and expiry", rate_failures),
            ("Malformed catalogue does not reset or write", malformed),
            ("Failed catalogue write preserves form and retries", failed_write),
        ):
            qa.case(edge, name, scenario, 1440)
        for width in (360, 390, 768, 1024, 1366, 1440):
            qa.case(edge, f"Hotel layout and keyboard at {width}px",
                    lambda p, w=width: responsive(p, w), width)
        edge.close()
        chrome = pw.chromium.launch(channel="chrome")
        print(f"Chrome Chromium {chrome.version}", flush=True)
        qa.case(chrome, "Chrome hotel layout and keyboard at 390px", lambda p: responsive(p, 390), 390)
        chrome.close()
    (OUT / "phase01fb1-results.json").write_text(
        json.dumps(qa.RESULTS, indent=2, ensure_ascii=False), encoding="utf-8",
    )
    raise SystemExit(any(result["status"] != "PASS" for result in qa.RESULTS))

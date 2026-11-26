"""Regression checks for the two independently reported Phase 01F-A defects."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

import browser_qa as qa
from phase01e_qa import fill, input_field, review, rows, saved
from phase01fa_qa import fixture, load

OUT = Path(os.getenv("MDH_QA_EVIDENCE", "reports/evidence/phase-01fa-closure"))
OUT.mkdir(parents=True, exist_ok=True)
qa.EVIDENCE = OUT


def hotel(row_id, name, start, end, status="confirmed"):
    return dict(id=row_id, property=name, checkin=start, checkout=end,
                rooms="1", status=status)


def active_projections(page):
    active = hotel("hotel-kept", "Synthetic Active Hotel", "2026-11-28", "2026-12-04")
    cancelled = hotel("hotel-history", "Synthetic Cancelled Hotel", "2026-11-01",
                      "2026-12-24", "cancelled")
    cancelled.update(supplierCost="9900.31", notes="PRIVATE ALLOCATION HISTORY")
    cab = dict(id="cab-active", category="Sedan", pickup="Synthetic Active Pickup")
    old_cab = dict(id="cab-history", category="Sedan",
                   pickup="Synthetic Inactive Pickup", status="cancelled")
    activity = dict(id="activity-active", name="Synthetic Active Visit",
                    date="2026-11-29T10:00", participants="2")
    old_activity = dict(id="activity-history", name="Synthetic Inactive Visit",
                        date="2026-11-30T10:00", participants="2", status="cancelled")
    itinerary = dict(id="day-1", date="2026-11-29", title="Synthetic itinerary day",
                     hotel=cancelled["property"], internalNotes="PRIVATE DAY NOTE", stops=[])
    record = fixture(1, type="Custom Package", services=["hotel", "cab", "activity", "itinerary"],
                     start="", end="", total=100.01, paid=110.25,
                     advanced=dict(version=2, hotel=[cancelled, active], cab=[old_cab, cab],
                                   activity=[old_activity, activity], itinerary=[itinerary]))
    load(page, [record])
    qa.nav(page, "Bookings")
    qa.button(page, "Details").click()
    detail = page.locator("#view")
    for content in ("Synthetic Cancelled Hotel", "Synthetic Inactive Pickup",
                    "Synthetic Inactive Visit", "PRIVATE ALLOCATION HISTORY",
                    "PRIVATE DAY NOTE", "9900.31", "9,900.31"):
        expect(detail).not_to_contain_text(content, timeout=1000)
    for content in ("Synthetic Active Hotel", "Synthetic Active Pickup", "Synthetic Active Visit",
                    "Synthetic itinerary day", "₹10.24"):
        expect(detail).to_contain_text(content)
    assert qa.scroll_width(page) <= 1
    page.screenshot(path=OUT / f"closure-detail-{page.viewport_size['width']}.png")
    qa.button(page, "Edit booking").click()
    expect(input_field(rows(page, "hotel").first, "status")).to_have_value("cancelled")
    expect(input_field(rows(page, "hotel").first, "supplierCost")).to_have_value("9900.31")
    summary = review(page)
    for content in ("Synthetic Cancelled Hotel", "Synthetic Inactive Pickup",
                    "Synthetic Inactive Visit", "PRIVATE ALLOCATION HISTORY", "9900.31", "9,900.31"):
        expect(summary).not_to_contain_text(content, timeout=1000)
    for content in ("Synthetic Active Hotel", "Synthetic Active Pickup", "Synthetic Active Visit",
                    "Synthetic itinerary day"):
        expect(summary).to_contain_text(content)
    expect(page.locator("#balance")).to_have_text("Credit ₹10.24")
    assert qa.scroll_width(page) <= 1
    page.screenshot(path=OUT / f"closure-review-{page.viewport_size['width']}.png")
    qa.save(page)
    page.reload()
    latest = saved(page)[0]
    assert (latest["id"], latest["reference"], latest["total"], latest["paid"]) == (
        record["id"], record["reference"], 100.01, 110.25)
    for service, histories in (("hotel", [cancelled, active]), ("cab", [old_cab, cab]),
                               ("activity", [old_activity, activity])):
        assert [row["id"] for row in latest["advanced"][service]] == [row["id"] for row in histories]
        assert latest["advanced"][service][0]["status"] == "cancelled"
    assert latest["advanced"]["hotel"][0]["supplierCost"] == "9900.31"
    assert latest["advanced"]["hotel"][0]["notes"] == "PRIVATE ALLOCATION HISTORY"

    qa.nav(page, "Bookings")
    qa.open_booking(page, record["name"])
    qa.field(page, "mode").select_option("Itemized")
    page.locator("#use-charge-lines").check()
    fill(rows(page, "charges").first, type="Hotel", description="Recorded historic fee",
         quantity="1", unitPrice="100.01", allocationId=cancelled["id"])
    expect(qa.field(page, "total")).to_have_value("100.01")
    expect(page.locator("#balance")).to_have_text("Credit ₹10.24")
    expect(review(page)).to_contain_text("Recorded historic fee")
    qa.save(page)
    page.reload()
    latest = saved(page)[0]
    assert (latest["total"], latest["paid"]) == (100.01, 110.25)
    assert latest["advanced"]["charges"][0]["allocationId"] == cancelled["id"]



def history_and_schedule(page):
    active = hotel("current", "Synthetic Active Stay", "2026-11-28", "2026-12-04")
    cancelled = hotel("old", "Synthetic Old Stay", "2026-11-01", "2026-12-31", "cancelled")
    mixed = fixture(1, type="Hotel Only", services=["hotel"],
                    advanced=dict(version=2, hotel=[cancelled, active]))
    legacy = fixture(2, type="Hotel Only", hotel="Synthetic Legacy Stay",
                     checkin="2026-11-28", checkout="2026-12-04")
    cancelled_legacy = fixture(3, type="Hotel Only", hotel="Synthetic Cancelled Legacy",
                               checkin="2026-11-03", checkout="2026-12-20",
                               advanced=dict(version=1, scalars=dict(hotelStatus="cancelled")))
    load(page, [legacy, mixed, cancelled_legacy])
    qa.nav(page, "Bookings")
    for record in (legacy, mixed, cancelled_legacy):
        qa.rows(page).filter(has_text=record["reference"]).get_by_role("button", name="Details").click()
        if record is cancelled_legacy:
            expect(page.locator("#view")).not_to_contain_text(record["hotel"])
            expect(page.locator("#view time[datetime='2026-11-03']")).to_have_count(0)
        else:
            qa.button(page, "Customer profile").click()
            history = page.locator(".crm-history li")
            expect(history).to_contain_text("2026-11-28 to 2026-12-04", timeout=1000)
            assert qa.scroll_width(page) <= 1
            page.screenshot(path=OUT / f"closure-history-{page.viewport_size['width']}.png")
            qa.button(page, "Back to booking details").click()
        qa.button(page, "Back to list").click()
    assert page.evaluate("scheduledTrips().map(trip => [trip.record.id, trip.start])") == [
        [legacy["id"], "2026-11-28"], [mixed["id"], "2026-11-28"]]
    qa.nav(page, "Calendar")
    page.evaluate("month = new Date(Date.UTC(2026, 9, 1))")
    qa.button(page, "Next month").click()
    expect(page.locator(".calendar-list time[datetime='2026-11-28']")).to_have_count(2)
    expect(page.locator(".calendar-list")).not_to_contain_text(cancelled_legacy["name"])
    expect(page.locator(".calendar-list time[datetime='2026-11-01']")).to_have_count(0)



if __name__ == "__main__":
    with sync_playwright() as pw:
        for channel, width in (("msedge", 1440), ("chrome", 360)):
            browser = pw.chromium.launch(channel=channel)
            print(f"{channel} Chromium {browser.version}", flush=True)
            qa.case(browser, f"{channel} {width}px | Active services, finance and history persistence",
                    active_projections, width)
            qa.case(browser, f"{channel} {width}px | Spaced dates, legacy and calendar",
                    history_and_schedule, width)
            browser.close()
    (OUT / "phase01fa-closure-focused.json").write_text(
        json.dumps(qa.RESULTS, ensure_ascii=False, indent=2), encoding="utf-8")
    raise SystemExit(any(result["status"] != "PASS" for result in qa.RESULTS))

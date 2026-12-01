"""Focused Phase 01E closure checks using synthetic browser-local records."""
import json
from pathlib import Path

import browser_qa as qa
from phase01e_qa import input_field, rows, review
from phase01d_qa import fixture, load, saved
from playwright.sync_api import expect, sync_playwright

OUT = Path("reports/evidence/phase-01e-closure")
qa.EVIDENCE = OUT


def activity_labels(page):
    qa.new(page)
    qa.field(page, "type").select_option("Activity / Experience")
    section = page.locator("#activity")
    expect(section.locator(".advanced-block > .advanced-row-heading strong")).to_have_text("Activities")
    expect(section.get_by_role("button", name="+ Add activity", exact=True)).to_be_visible()
    expect(rows(page, "activity").first.locator("strong")).to_have_text("Activity 1")
    assert "activitys" not in section.inner_text()


def charge_switch(page):
    record = fixture(
        "DEMO-closure", "Synthetic charge switch", "Full Kerala Package",
        reference="DEMO-042", mode="Itemized", start="2026-12-10", end="2026-12-12",
        total=29.75, paid=4.05, services=["travel", "hotel", "activity", "itinerary"],
        advanced={
            "version": 2, "useCharges": True,
            "hotel": [{"id": "same-id", "property": "Synthetic lodge", "checkin": "2026-12-10", "checkout": "2026-12-11", "rooms": "1"}],
            "activity": [
                {"id": "same-id", "name": "First synthetic walk", "date": "2026-12-10T10:00", "participants": "2"},
                {"id": "other-activity", "name": "Second synthetic walk", "date": "2026-12-11T10:00", "participants": "2"},
            ],
            "charges": [
                {"id": "charge-one", "type": "Hotel", "service": "hotel", "allocationId": "same-id", "description": "Booking extra", "quantity": "2", "unitPrice": "12.35"},
                {"id": "charge-two", "type": "Activity", "service": "activity", "allocationId": "same-id", "description": "Existing walk", "quantity": "1", "unitPrice": "5.05"},
            ],
        },
    )
    load(page, [record])
    qa.nav(page, "Bookings")
    qa.open_booking(page, record["name"])

    first = rows(page, "charges").first
    type_field = input_field(first, "type")
    service = input_field(first, "service")
    allocation = input_field(first, "allocationId")
    type_field.select_option("Other")
    expect(allocation).to_have_value("same-id")
    expect(qa.field(page, "total")).to_have_value("29.75")
    type_field.select_option("Activity")
    # The exact same ID in a different service must not be silently re-associated.
    expect(allocation).to_have_value("")
    expect(allocation.get_by_role("option", name="First synthetic walk 1")).to_have_count(1)
    expect(qa.field(page, "total")).to_have_value("5.05")
    for field, value in (("description", "Booking extra"), ("quantity", "2"), ("unitPrice", "12.35")):
        expect(input_field(first, field)).to_have_value(value)
    assert first.get_attribute("data-row-id") == "charge-one"
    qa.button(page, "Save booking").click()
    expect(allocation).to_be_focused()
    expect(page.locator("#form-feedback")).to_contain_text("Select an allocation for the changed service.")

    qa.button(page, "Save draft").click()
    expect(page.get_by_role("heading", name="Bookings", exact=True)).to_be_visible()
    current = saved(page)[0]
    assert (current["id"], current["reference"], current["paid"]) == (record["id"], "DEMO-042", 4.05)
    assert current["advanced"]["charges"][0]["allocationId"] == ""
    page.reload()
    qa.nav(page, "Bookings")
    qa.open_booking(page, record["name"])
    expect(allocation).to_have_value("")
    expect(qa.field(page, "total")).to_have_value("5.05")
    qa.field(page, "status").select_option("Inquiry")
    qa.button(page, "Save booking").click()
    expect(allocation).to_be_focused()
    allocation.select_option("same-id")
    qa.button(page, "Save booking").click()
    expect(page.locator("#form-feedback")).to_contain_text("only once")
    allocation.select_option("other-activity")
    expect(qa.field(page, "total")).to_have_value("29.75")
    expect(review(page)).to_contain_text("Due ₹25.70")
    qa.save(page)

    qa.open_booking(page, record["name"])
    expect(allocation).to_have_value("other-activity")
    type_field.select_option("Other")
    expect(allocation).to_have_value("other-activity")
    service.select_option("hotel")
    expect(allocation).to_have_value("")
    expect(allocation.get_by_role("option", name="Synthetic lodge 1")).to_have_count(1)
    expect(qa.field(page, "total")).to_have_value("5.05")
    allocation.select_option("same-id")
    expect(qa.field(page, "total")).to_have_value("29.75")
    qa.field(page, "mode").select_option("Package")
    type_field.select_option("Package")
    expect(allocation).to_have_value("")
    expect(allocation).to_be_disabled()
    expect(qa.field(page, "total")).to_have_value("24.70")
    expect(review(page)).to_contain_text("Due ₹20.65")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge")
        print("Edge Chromium " + browser.version, flush=True)
        qa.case(browser, "MDH-QA-01E-01 activity singular and plural", activity_labels, 1440)
        qa.case(browser, "MDH-QA-01E-02 charge changes, pending link, draft, totals and duplicate guard", charge_switch, 1440)
        browser.close()
    (OUT / "closure-browser.json").write_text(json.dumps(qa.RESULTS, indent=2), encoding="utf-8")
    raise SystemExit(any(row["status"] != "PASS" for row in qa.RESULTS))

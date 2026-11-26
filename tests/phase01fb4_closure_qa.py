"""Served-site verification of the two Phase 01F-B4 closure corrections."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

import browser_qa as qa
from phase01fb4_qa import fixtures, jump

OUT = Path(os.getenv("MDH_QA_EVIDENCE", "reports/evidence/phase-01fb4-closure"))
WIDTHS = (360, 390, 768, 1440)


def no_overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth - innerWidth") <= 1


def followup_filter(page, width):
    page.clock.set_fixed_time(datetime(2026, 11, 26, 12, tzinfo=timezone.utc))
    fixtures(page)
    page.evaluate("""() => {
      const key = 'mdh-demo-v1';
      const rows = JSON.parse(localStorage.getItem(key));
      rows[0].follow = '2020-12-02';
      rows[1].follow = '2020-12-02';
      rows[1].followState = 'Completed';
      localStorage.setItem(key, JSON.stringify(rows));
    }""")
    page.reload()
    qa.nav(page, "Follow-ups")
    staff = page.get_by_role("combobox", name="Staff / consultant", exact=True)
    search = page.get_by_role("textbox", name="Search bookings")
    status = page.get_by_role("combobox", name="Status filter")
    booking_type = page.get_by_role("combobox", name="Type filter")
    queue = page.locator(".ops-queue")
    count = queue.locator(".ops-queue-count")
    expect(staff.locator("option")).to_have_text(["All", "Unassigned", "Demo consultant", "Demo staff"])
    expect(count).to_have_text("4 matching tasks · 1 overdue")
    staff.select_option(label="Demo staff")
    expect(count).to_have_text("1 matching tasks · 1 overdue")
    expect(queue.locator("[data-ops-kind=reminder]")).to_have_count(0)
    expect(qa.rows(page).filter(has_text="DEMO-101")).to_have_count(1)
    status.select_option("Inquiry")
    expect(count).to_have_text("0 matching tasks · 0 overdue")
    status.select_option("Confirmed")
    booking_type.select_option("Tour Package")
    search.fill("No matching booking")
    expect(count).to_have_text("0 matching tasks · 0 overdue")
    search.fill("DEMO-101")
    queue.locator("[data-ops-queue=Overdue]").click()
    expect(count).to_have_text("1 matching tasks · 1 overdue")
    queue.locator("[data-ops-kind=follow] button").click()
    qa.button(page, "Cancel").click()
    expect(staff).to_have_value("person:Demo staff")
    expect(search).to_have_value("DEMO-101")
    expect(status).to_have_value("Confirmed")
    expect(booking_type).to_have_value("Tour Package")
    expect(queue.locator("[data-ops-queue=Overdue]")).to_have_attribute("aria-pressed", "true")
    staff.select_option(label="Demo consultant")
    queue.locator("[data-ops-queue=Open]").click()
    expect(count).to_have_text("3 matching tasks · 1 overdue")
    expect(queue.locator("[data-ops-kind=payment]")).to_contain_text("₹13,999.99")
    expect(queue).not_to_contain_text("99999")
    expect(queue).not_to_contain_text("PRIVATE")
    search.clear()
    status.select_option("")
    booking_type.select_option("")
    staff.focus()
    page.keyboard.press("ArrowUp")
    expect(staff).to_have_value("unassigned")
    expect(count).to_have_text("1 matching tasks · 0 overdue")
    expect(queue.locator("[data-ops-kind=payment]")).to_contain_text("Balance without a due date")
    expect(queue.get_by_text("Inquiry")).to_be_visible()
    queue.locator("[data-ops-queue=History]").click()
    expect(count).to_have_text("1 matching tasks · 0 overdue")
    expect(queue.locator("[data-ops-kind=follow]")).to_contain_text("Completed")
    no_overflow(page)
    page.screenshot(path=OUT/f"followups-{width}.png", animations="disabled")


def calendar_touch(page, width):
    fixtures(page)
    qa.nav(page, "Calendar")
    jump(page, "2026-12-02")
    cal = page.locator(".ops-calendar")
    expect(cal.get_by_role("heading", name="December 2026")).to_be_visible()
    page.locator("[data-ops-shift='1']").click()
    expect(cal.get_by_role("heading", name="January 2027")).to_be_visible()
    page.locator("[data-ops-shift='-1']").click()
    jump(page, "2026-12-02")
    for view in ("Month", "Week"):
        page.locator(f"[data-ops-view={view}]").click()
        day = page.locator("[data-ops-day='2026-12-02']")
        expect(day).to_be_visible()
        dimensions = day.evaluate("""e => {
          const r=e.getBoundingClientRect();
          const next=e.nextElementSibling?.getBoundingClientRect();
          return {width:r.width,height:r.height,gap:next ? next.left-r.right : 0};
        }""")
        assert dimensions["width"] >= 44 and dimensions["height"] >= 44, dimensions
        assert dimensions["gap"] >= 0, dimensions
        no_overflow(page)
        if width<=390 and view=="Month":
            cal.locator(".ops-grid").screenshot(
                path=OUT/f"calendar-grid-{width}.png", animations="disabled"
            )
        if width <= 390:
            day.tap()
        else:
            previous = page.locator("[data-ops-day='2026-12-01']")
            previous.focus()
            page.keyboard.press("Tab")
            expect(day).to_be_focused()
            assert day.evaluate("(e)=>getComputedStyle(e).outlineStyle") == "solid"
            page.keyboard.press("Enter")
        expect(cal.get_by_role("heading", name="2026-12-02", exact=True)).to_be_visible()
    page.locator("[data-ops-view=Week]").click()
    alternative = page.get_by_role("button", name="Show this period in agenda")
    if width <= 390:
        expect(alternative).to_be_visible()
        box = alternative.bounding_box()
        assert box["height"] >= 44 and box["width"] >= 44
        alternative.tap()
        expect(cal.get_by_role("heading", name="2026-11-30 to 2026-12-06")).to_be_visible()
    else:
        expect(alternative).to_be_hidden()
        page.locator("[data-ops-view=Agenda]").click()
    expect(page.locator("[data-ops-view=Agenda]")).to_be_focused()
    expect(page.locator("[data-ops-anchor]")).to_have_value("2026-12-02")
    no_overflow(page)
    page.screenshot(path=OUT/f"calendar-agenda-{width}.png", animations="disabled")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    qa.EVIDENCE = OUT
    with sync_playwright() as p:
        browser = p.chromium.launch(channel=os.getenv("MDH_BROWSER_CHANNEL", "msedge"))
        for width in WIDTHS:
            qa.case(browser, f"Combined follow-up filters at {width}px",
                    lambda page, w=width: followup_filter(page, w), width)
            qa.case(browser, f"Calendar controls at {width}px",
                    lambda page, w=width: calendar_touch(page, w), width, touch=width<=390)
        browser.close()
    (OUT/"closure-results.json").write_text(json.dumps(qa.RESULTS, indent=2), encoding="utf-8")
    raise SystemExit(any(case["status"]!="PASS" for case in qa.RESULTS))

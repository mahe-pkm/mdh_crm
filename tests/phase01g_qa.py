"""Phase 01G targeted served-site tests. Synthetic browser storage only."""
import json
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import browser_qa as qa
from phase01fd_qa import fixture

OUT=Path(os.getenv("MDH_QA_EVIDENCE","reports/evidence/codex/phase01g/after"))
WIDTHS=(320,360,390,768,1024,1366,1440)


def inspect_editor(page,width):
    qa.new(page)
    form=page.locator("#booking")
    controls=form.locator(".booking-actions")
    menu=form.get_by_role("navigation",name="Booking sections")
    expect(menu).to_be_visible()
    expect(controls).to_be_in_viewport()
    if width<=800:
        jump=menu.get_by_role("combobox")
        assert "Hotel and accommodation" not in jump.locator("option").all_text_contents()
        jump.select_option(label="Pricing and payments")
    else:
        expect(menu.get_by_role("button",name="Hotel and accommodation")).to_have_count(0)
        menu.get_by_role("button",name="Pricing and payments").click()
    expect(form.get_by_text("Pricing and payments",exact=True).locator("xpath=self::summary")).to_be_focused()
    assert controls.evaluate("(e)=>getComputedStyle(e).position")=="sticky"
    for button in controls.get_by_role("button").all():
        expect(button).to_be_in_viewport()
    qa.button(page,"Save booking").click()
    name=qa.field(page,"name")
    expect(name).to_be_focused()
    expect(name).to_have_attribute("aria-invalid","true")
    box,navbox,actionbox=form.evaluate("""e=>[e.elements.name,e.querySelector('.booking-section-nav'),
      e.querySelector('.booking-actions')].map(el=>el.getBoundingClientRect().toJSON())""")
    assert box["top"]>=navbox["bottom"]-1 and box["bottom"]<=actionbox["top"]+1,(box,navbox,actionbox)
    qa.field(page,"type").select_option("Hotel Only")
    if width<=800:
        expect(menu.get_by_role("combobox").locator("option").filter(has_text="Hotel and accommodation")).to_have_count(1)
    else:
        expect(menu.get_by_role("button",name="Hotel and accommodation")).to_be_visible()
    expect(controls.get_by_role("status")).to_have_text("Unsaved changes")
    page.once("dialog",lambda d:d.dismiss())
    qa.button(page,"Cancel").click()
    expect(form).to_be_visible()
    page.screenshot(path=OUT/f"booking-editor-{width}.png",animations="disabled")
    page.once("dialog",lambda d:d.accept())
    qa.button(page,"Cancel").click()
    expect(form).to_have_count(0)


def calendar(page):
    qa.nav(page,"Calendar")
    grid=page.get_by_role("region",name="Scrollable calendar days")
    anchor=page.locator("[data-ops-anchor]")
    anchor.fill("2026-12-09")
    anchor.dispatch_event("change")
    for view in ("Month","Week"):
        page.locator(f"[data-ops-view={view}]").click()
        assert grid.locator(".ops-day").evaluate_all("cells=>cells.every(e=>e.offsetWidth>=44&&e.offsetHeight>=44)")
        link=qa.button(page,"Show this period in agenda")
        assert link.bounding_box()["height"]>=44
        link.tap()
        expect(anchor).to_have_value("2026-12-09")
        expect(page.locator(".ops-calendar h2")).to_have_text(
            "2026-12-01 to 2026-12-31" if view=="Month" else "2026-12-07 to 2026-12-13")
    page.locator("[data-ops-view=Month]").click()
    assert page.evaluate("document.documentElement.scrollWidth-innerWidth")<=1
    assert grid.locator(".ops-day-count").count()<grid.locator(".ops-day").count()
    link=qa.button(page,"Show this period in agenda")
    link.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
    page.screenshot(path=OUT/f"calendar-{page.viewport_size['width']}.png",animations="disabled")


def view_inventory(page,width):
    routes=page.locator("#nav button").all_text_contents()
    assert len(routes)==17
    for name in routes:
        qa.nav(page,name)
        expect(page.locator("#crumb")).to_have_text(name)
        expect(page.locator("#view h1")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth-innerWidth")<=1,(width,name)
        if width in (320,1440) and name in ("Dashboard","Bookings","Reports","Staff & Permissions","Itineraries"):
            page.screenshot(path=OUT/(name.lower().split()[0]+f"-{width}.png"),animations="disabled")


def content_and_visual(page):
    synthetic={**fixture,"adults":1,"kids":1}
    page.evaluate("r=>localStorage.setItem('mdh-demo-v1',JSON.stringify([r]))",synthetic)
    page.reload()
    qa.nav(page,"Message Templates")
    f=page.locator("#msg-form")
    f.locator("[name=doc-booking]").select_option("fd-demo")
    for key in ("quotation_email","booking_confirmation_whatsapp","driver_details_whatsapp"):
        f.locator("[name=msg-template]").select_option(key)
        qa.button(page,"Prepare editable draft").click()
        if key=="driver_details_whatsapp":
            expect(page.locator("#doc-feedback")).to_contain_text("draft unavailable")
            expect(page.locator("#msg-output")).to_be_empty()
        else:
            message=page.locator("[name=draft-body]").input_value()
            assert "stated validity" not in message and "Advance Paid" not in message and "Total Package" not in message
            if key=="booking_confirmation_whatsapp":
                assert "Total amount:" in message and "Amount paid:" in message
    qa.nav(page,"Document Centre")
    f=page.locator("#doc-form")
    f.locator("[name=doc-booking]").select_option("fd-demo")
    f.locator("[name=doc-kind]").select_option("itinerary")
    qa.button(page,"Generate preview").click()
    doc=page.locator("#doc-output")
    for expected in ("Hello, Demo <Guest>","1 adult · 1 child","1 Dec 2026, 09:00"):
        expect(doc).to_contain_text(expected)
    assert "Confirmed" not in doc.inner_text() and "PRIVATE_" not in doc.inner_text()
    page.screenshot(path=OUT/"branded-itinerary-1440.png",animations="disabled")
    qa.button(page,"Close preview").click()
    expect(qa.button(page,"Generate preview")).to_be_focused()
    qa.nav(page,"Itineraries")
    page.locator('[data-master-filter=search]').fill("mun-mat-5")
    card=page.locator("#pkg-results article").first
    card.locator("summary").click()
    expect(card).to_contain_text("Editorial review required")
    qa.nav(page,"Reports")
    table=page.locator("#fin-report .fin-table")
    assert table.locator("th").evaluate_all("ths=>ths.every(h=>getComputedStyle(h).whiteSpace==='nowrap')")
    assert table.locator("td.fin-money").first.evaluate("e=>getComputedStyle(e).textAlign")== "right"
    page.locator("#fin-report").evaluate("e=>e.scrollIntoView({behavior:'instant',block:'start'})")
    page.screenshot(path=OUT/"report-table-1440.png",animations="disabled")
    qa.nav(page,"Bookings")
    page.locator("#search").fill("No such synthetic booking")
    qa.button(page,"Reset booking filters").click()
    expect(qa.rows(page)).to_contain_text("DEMO-101")


if __name__=="__main__":
    OUT.mkdir(parents=True,exist_ok=True)
    qa.EVIDENCE=OUT
    with sync_playwright() as p:
        browser=p.chromium.launch(channel="msedge")
        for width in WIDTHS:
            qa.case(browser,f"All 17 views at {width}px",lambda p,w=width:view_inventory(p,w),width)
        for width in (320,1440):
            qa.case(browser,f"Sticky editor and validation at {width}px",lambda p,w=width:inspect_editor(p,w),width)
        for width in (320,360):
            qa.case(browser,f"Calendar grid and agenda at {width}px",calendar,width,touch=True)
        qa.case(browser,"Template, branding, editorial flag and table refinements",content_and_visual,1440)
        browser.close()
    (OUT/"results.json").write_text(json.dumps(qa.RESULTS,indent=2),encoding="utf-8")
    raise SystemExit(any(r["status"]!="PASS" for r in qa.RESULTS))

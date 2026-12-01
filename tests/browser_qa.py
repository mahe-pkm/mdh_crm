import csv
import io
import json
import os
import traceback
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

URL = os.getenv("MDH_QA_URL", "http://127.0.0.1:8180/prototype/")
EVIDENCE = Path(os.getenv("MDH_QA_EVIDENCE", "reports/evidence"))
EVIDENCE.mkdir(parents=True, exist_ok=True)
TYPES = {
    "Cab Only": ["travel", "cab"],
    "Hotel Only": ["hotel"],
    "Tour Package": ["travel", "cab", "hotel", "activity", "itinerary"],
    "Full Kerala Package": ["travel", "cab", "hotel", "activity", "itinerary"],
    "Activity / Experience": ["activity"],
    "Custom Package": ["travel"],
}
SECTIONS = ["travel", "cab", "hotel", "activity", "itinerary"]
RESULTS = []

def field(page, name):
    return page.locator(f'#booking [name="{name}"]')

def button(page, name):
    return page.get_by_role("button", name=name, exact=True)

def nav(page, name):
    toggle = page.locator("#nav-toggle")
    if toggle.is_visible() and toggle.get_attribute("aria-expanded") == "false":
        toggle.click()
    page.locator("#nav").get_by_role("button", name=name).click()

def new(page):
    page.locator("header .btnx").last.click()
    expect(page.get_by_role("heading", name="New booking")).to_be_visible()

def rows(page):
    return page.locator("tbody tr")

def open_booking(page, name):
    rows(page).filter(has_text=name).get_by_role("button",name="Open",exact=True).click()

def save(page):
    button(page,"Save booking").click()
    expect(page.get_by_role("heading",name="Bookings",exact=True)).to_be_visible(timeout=2000)

def identity(page, name, phone="7000000012"):
    field(page,"name").fill(name)
    field(page,"phone").fill(phone)

def set_details(page, category):
    visible = TYPES[category]
    for section in visible:
        expect(page.locator("#"+section)).to_be_visible()
    for section in set(SECTIONS)-set(visible):
        expect(page.locator("#"+section)).to_be_hidden()
    if category == "Custom Package":
        page.locator('[data-service="activity"]').check()
        visible = visible + ["activity"]
    if "travel" in visible:
        field(page,"start").fill("2026-12-03")
        field(page,"end").fill("2026-12-05")
        field(page,"pickup").fill("Synthetic Station")
    if "cab" in visible:
        field(page,"vehicle").select_option("Sedan")
    if "hotel" in visible:
        field(page,"hotel").fill("Synthetic Hotel")
        field(page,"checkin").fill("2026-12-03")
        field(page,"checkout").fill("2026-12-05")
        field(page,"rooms").fill("1")
    if "activity" in visible:
        field(page,"activity").fill("Synthetic Nature Walk")
        field(page,"activitydate").fill("2026-12-04T10:00")
        page.locator("[data-advanced-kind=activity] [data-advanced-field=participants]").first.fill("2")
    if "itinerary" in visible:
        field(page,"itinerary").fill("Day 1: Synthetic transfer")
    return visible

def category_case(page, category):
    new(page)
    identity(page,"Test "+category)
    field(page,"type").select_option(category)
    services = set_details(page,category)
    field(page,"total").fill("2500.51")
    field(page,"paid").fill("200.26")
    field(page,"kids").fill("1")
    expect(page.locator("#balance")).to_have_text("Due ₹2,300.25")
    save(page)
    row = rows(page).filter(has_text="Test "+category)
    booking_id = row.locator("td").first.inner_text()
    assert booking_id.startswith("DEMO-")
    expect(row.locator("td").nth(4)).to_have_text("3")
    page.reload()
    nav(page,"Bookings")
    open_booking(page,"Test "+category)
    expect(field(page,"type")).to_have_value(category)
    for section in services:
        expect(page.locator("#"+section)).to_be_visible()
    field(page,"route" if "travel" in services else "notes").fill("Edited synthetic note")
    save(page)
    expect(rows(page).filter(has_text="Test "+category).locator("td").first).to_have_text(booking_id)
    open_booking(page,"Test "+category)
    expect(field(page,"route" if "travel" in services else "notes")).to_have_value("Edited synthetic note")

def draft_case(page):
    new(page)
    field(page,"name").fill("Incomplete synthetic draft")
    button(page,"Save draft").click()
    expect(rows(page).filter(has_text="Incomplete synthetic draft")).to_contain_text("Draft")
    page.reload()
    nav(page,"Bookings")
    page.locator("#status").select_option("Draft")
    expect(rows(page)).to_have_count(1)
    open_booking(page,"Incomplete synthetic draft")
    expect(field(page,"status")).to_have_value("Draft")
    expect(page.locator("#view")).to_contain_text("Draft booking")
    field(page,"phone").fill("7000000030")
    button(page,"Save booking").click()
    expect(page.locator("#error-status")).to_contain_text("Choose a booking status")
    field(page,"status").select_option("Inquiry")
    save(page)
    expect(rows(page).filter(has_text="Incomplete synthetic draft")).to_contain_text("Inquiry")

def retained_case(page):
    new(page)
    identity(page,"Retained hotel record")
    field(page,"type").select_option("Hotel Only")
    field(page,"hotel").fill("Retained synthetic hotel")
    field(page,"type").select_option("Cab Only")
    expect(page.locator("#hotel")).to_be_hidden()
    expect(page.locator("#booking-type-note")).to_contain_text("entries are kept")
    save(page)
    page.reload()
    nav(page,"Bookings")
    open_booking(page,"Retained hotel record")
    expect(page.locator("#hotel")).to_be_hidden()
    page.locator('[data-service="hotel"]').check()
    expect(field(page,"hotel")).to_have_value("Retained synthetic hotel")
    field(page,"type").select_option("Hotel Only")
    expect(field(page,"hotel")).to_have_value("Retained synthetic hotel")

def validation_case(page):
    new(page)
    identity(page,"   ","  ")
    button(page,"Save booking").click()
    expect(page.locator("#error-name")).to_have_text("Enter the customer name.")
    expect(field(page,"name")).to_be_focused()
    identity(page,"Validation sample")
    field(page,"email").fill("invalid")
    field(page,"start").fill("2026-12-05")
    field(page,"end").fill("2026-12-03")
    field(page,"status").select_option("Lost")
    button(page,"Save booking").click()
    for key in ("email","end","reason"):
        expect(page.locator("#error-"+key)).to_be_visible()
    field(page,"email").fill("synthetic@example.invalid")
    field(page,"end").fill("2026-12-05")
    field(page,"reason").fill("Synthetic test reason")
    field(page,"type").select_option("Hotel Only")
    field(page,"checkin").fill("2026-12-05")
    field(page,"checkout").fill("2026-12-05")
    button(page,"Save booking").click()
    expect(page.locator("#error-checkout")).to_contain_text("after check-in")
    field(page,"checkout").fill("2026-12-06")
    save(page)

def csv_rows(page, label):
    with page.expect_download() as event:
        button(page,label).click()
    return list(csv.DictReader(io.StringIO(Path(event.value.path()).read_text(encoding="utf-8-sig"))))

def filters_case(page):
    nav(page,"Bookings")
    search = page.get_by_role("textbox",name="Search bookings")
    for query in ("DEMO-002","Traveller B","9000000001"):
        search.fill(query)
        expect(rows(page).first).to_contain_text("DEMO-002")
        expect(rows(page)).to_have_count(1)
    search.fill("")
    page.locator("#status").select_option("Inquiry")
    page.locator("#type").select_option("Cab Only")
    assert [r["id"] for r in csv_rows(page,"Export CSV")] == ["DEMO-002"]
    search.fill("no result")
    expect(rows(page)).to_contain_text("No matching bookings.")
    assert csv_rows(page,"Export CSV") == []
    nav(page,"Reports")
    assert len(csv_rows(page,"Export booking report")) == 3
    nav(page,"Follow-ups")
    assert len(csv_rows(page,"Export CSV")) == 2

def storage_read_case(page):
    page.evaluate("localStorage.setItem('mdh-demo-v1','{broken');")
    page.reload()
    expect(page.get_by_role("heading",name="Operations overview")).to_be_visible()
    expect(page.locator("#storage-warning")).to_contain_text("could not be read")
    assert page.evaluate("localStorage.getItem('mdh-demo-v1')") == "{broken"
    new(page)
    identity(page,"Storage recovery sample")
    button(page,"Save booking").click()
    expect(page.locator("#form-feedback")).to_contain_text("not saved")
    page.once("dialog",lambda d:d.accept())
    nav(page,"Settings")
    button(page,"Reset sample data").click()
    page.get_by_role("button",name="Reset bookings",exact=True).click()
    expect(page.locator("#storage-warning")).to_be_hidden()
    assert len(page.evaluate("JSON.parse(localStorage.getItem('mdh-demo-v1'))")) == 3

def storage_write_case(page):
    new(page)
    identity(page,"Storage retry sample")
    page.evaluate("""() => {
      window.originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = () => {throw new DOMException('Synthetic quota error','QuotaExceededError')};
    }""")
    button(page,"Save booking").click()
    expect(field(page,"name")).to_have_value("Storage retry sample")
    expect(page.locator("#form-feedback")).to_contain_text("Demo data was not saved")
    expect(page.locator("#storage-warning")).to_contain_text("could not save")
    page.evaluate("() => { Storage.prototype.setItem = window.originalSetItem; }")
    save(page)
    expect(page.locator("#storage-warning")).to_be_hidden()
    expect(rows(page).filter(has_text="Storage retry sample")).to_have_count(1)

def dirty_case(page):
    new(page)
    identity(page,"Unsaved synthetic booking")
    page.once("dialog",lambda d:d.dismiss())
    button(page,"Cancel").click()
    expect(field(page,"name")).to_have_value("Unsaved synthetic booking")
    page.once("dialog",lambda d:d.dismiss())
    page.locator("header .btnx").last.click()
    expect(field(page,"name")).to_have_value("Unsaved synthetic booking")
    page.once("dialog",lambda d:d.dismiss())
    nav(page,"Customers")
    expect(field(page,"name")).to_have_value("Unsaved synthetic booking")
    page.once("dialog",lambda d:d.accept())
    nav(page,"Customers")
    expect(page.get_by_role("heading",name="Customers")).to_be_visible()

def INR_case(page):
    new(page)
    identity(page,"Synthetic Credit")
    field(page,"total").fill("0.10")
    field(page,"paid").fill("0.30")
    expect(page.locator("#balance")).to_have_text("Credit ₹0.20")
    field(page,"paid").fill("0.10")
    expect(page.locator("#balance")).to_have_text("₹0.00")
    field(page,"paid").fill("0.30")
    save(page)
    expect(rows(page).filter(has_text="Synthetic Credit")).to_contain_text("Credit ₹0.20")

def timezone_case(page):
    test = "2026-12-02"
    page.evaluate("""date => {
        localStorage.setItem('mdh-demo-v1',JSON.stringify([
          {id:'DEMO-DATE',name:'Synthetic boundary',phone:'7000000070',type:'Cab Only',status:'Confirmed',
           start:date,total:1,paid:0,adults:1,kids:0}
        ]));
    }""",test)
    metric = page.locator(".tile").filter(has_text="Upcoming departures").locator("strong")
    page.clock.set_fixed_time(datetime(2026,12,2,18,29,tzinfo=timezone.utc))
    page.reload()
    expect(metric).to_have_text("1")
    page.clock.set_fixed_time(datetime(2026,12,2,18,30,tzinfo=timezone.utc))
    page.reload()
    expect(metric).to_have_text("0")
    expect(page.get_by_text("No upcoming travel.")).to_be_visible()

def module_case(page):
    nav(page,"Customers")
    expect(page.get_by_text("Sample Guest")).to_be_visible()
    page.locator(".customer-card").filter(has_text="Sample Guest").get_by_role("button",name="View booking").click()
    expect(field(page,"name")).to_have_value("Sample Guest")
    nav(page,"Follow-ups")
    expect(rows(page)).to_have_count(2)
    nav(page,"Payments & Accounts")
    expect(rows(page)).to_have_count(2)
    nav(page,"Calendar")
    for _ in range(2):
        if page.get_by_role("button",name="Sample Guest",exact=True).is_visible():
            break
        button(page,"Next month").click()
    button(page,"Sample Guest").click()
    expect(field(page,"name")).to_have_value("Sample Guest")
    nav(page,"Vehicles")
    expect(page.locator(".transport-cards")).to_contain_text("Trial Sedan")
    nav(page,"Packages")
    expect(page.get_by_role("button",name="Add package")).to_be_visible()
    nav(page,"Message Templates")
    expect(page.get_by_role("heading",name="Prepare a message draft")).to_be_visible()
    nav(page,"Settings")
    def setname():
        new(page)
        identity(page,"Reset synthetic")
        save(page)
    setname()
    nav(page,"Settings")
    button(page,"Reset sample data").click()
    page.get_by_role("button",name="Keep changes",exact=True).click()
    nav(page,"Bookings")
    expect(rows(page)).to_have_count(4)
    nav(page,"Settings")
    button(page,"Reset sample data").click()
    page.get_by_role("button",name="Reset bookings",exact=True).click()
    nav(page,"Bookings")
    expect(rows(page)).to_have_count(3)

def scroll_width(page):
    return page.evaluate("document.documentElement.scrollWidth - window.innerWidth")

def responsive_case(page, width):
    mobile = width <= 800
    assert scroll_width(page) <= 1, "dashboard page overflows"
    for amount in page.locator(".tile strong").all():
        assert amount.evaluate("(node) => { const range=document.createRange(); range.selectNodeContents(node); return range.getClientRects().length === 1; }"), "dashboard KPI wraps"
    if width == 1440:
        page.screenshot(path=EVIDENCE/"desktop-dashboard.png",animations="disabled")
    if mobile:
        page.keyboard.press("Tab")
        expect(page.locator("#nav-toggle")).to_be_focused()
        page.keyboard.press("Enter")
        expect(page.locator("#nav-toggle")).to_have_attribute("aria-expanded","true")
        assert page.evaluate("getComputedStyle(document.activeElement).outlineStyle") != "none"
        page.keyboard.press("Escape")
        expect(page.locator("#nav-toggle")).to_be_focused()
        expect(page.locator("#nav-toggle")).to_have_attribute("aria-expanded","false")
        page.keyboard.press("Enter")
        new(page)
        expect(page.locator("#nav-toggle")).to_have_attribute("aria-expanded","false")
    else:
        expect(page.locator("#nav")).to_be_visible()
        new(page)
    assert scroll_width(page) <= 1, "form page overflows"
    expect(field(page,"source")).to_have_value("")
    set_details(page,"Cab Only")
    if width == 390:
        page.evaluate("window.scrollTo(0, 0)")
        page.screenshot(path=EVIDENCE/"mobile-booking.png",animations="disabled")
    page.once("dialog",lambda d:d.accept())
    nav(page,"Bookings")
    region = page.get_by_role("region",name="Booking table")
    expect(region).to_be_visible()
    assert scroll_width(page) <= 1, "register page overflows"
    if width <= 1024:
        assert region.evaluate("(element) => element.scrollWidth > element.clientWidth")
    expect(page.get_by_role("textbox",name="Search bookings")).to_be_visible()
    nav(page,"Calendar")
    assert scroll_width(page) <= 1, "calendar page overflows"
    for _ in range(2):
        if page.get_by_role("button",name="Sample Guest",exact=True).is_visible():
            break
        button(page,"Next month").click()
    expect(button(page,"Sample Guest")).to_be_visible()
    if width <= 520:
        expect(page.locator(".calendar-list").get_by_role("button",name="Sample Guest")).to_be_visible()
    if width == 390:
        page.screenshot(path=EVIDENCE/"mobile-calendar.png",animations="disabled")
    if width == 768:
        page.screenshot(path=EVIDENCE/"tablet-calendar.png",animations="disabled")

def case(browser, label, action, width=1366, *, touch=False):
    context = browser.new_context(viewport={"width":width,"height":900 if width>800 else 844},
                                  timezone_id="America/Los_Angeles", has_touch=touch)
    page = context.new_page()
    errors = []
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("console",lambda msg:errors.append(msg.text) if msg.type=="error" else None)
    page.on("requestfailed",lambda req:errors.append(req.url+" "+str(req.failure)))
    try:
        response = page.goto(URL)
        assert response and response.status == 200
        expect(page.get_by_role("heading",name="Operations overview")).to_be_visible()
        action(page)
        assert not errors, errors
        result = {"case":label,"status":"PASS","evidence":"Browser assertions passed; no console errors or failed requests"}
    except Exception as error:
        result = {"case":label,"status":"FAIL","evidence":str(error) or traceback.format_exc(limit=3)}
        page.screenshot(path=EVIDENCE/("failed-"+str(len(RESULTS))+".png"))
    finally:
        context.close()
    RESULTS.append(result)
    print(result["status"]+" | "+label+" | "+result["evidence"],flush=True)

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv("MDH_BROWSER_CHANNEL","msedge"))
        print("Browser Chromium engine "+browser.version,flush=True)
        for category in TYPES:
            case(browser,category+": create, reload, edit, stable ID",lambda p: category_case(p,category))
        for label, test in [
            ("Incomplete draft, reload, draft filter and completion",draft_case),
            ("Booking type change, warning and retained service after reload",retained_case),
            ("Inline validation, focus and recovery",validation_case),
            ("Search, intersecting filters, empty state and real CSV download",filters_case),
            ("Malformed localStorage recovery and reset",storage_read_case),
            ("Failed localStorage save, preserved editor and retry",storage_write_case),
            ("Unsaved changes: cancel, new editor and navigation",dirty_case),
            ("Exact paise, due, zero and credit",INR_case),
            ("Dashboard Asia/Kolkata midnight in a Los Angeles browser",timezone_case),
            ("Customers, calendar, follow-ups, accounts, placeholders and reset",module_case),
        ]:
            case(browser,label,test)
        for width in (360,390,768,1024,1366,1440):
            case(browser,f"Responsive and navigation at {width}px",lambda p:responsive_case(p,width),width)
    EVIDENCE.joinpath("browser.json").write_text(json.dumps(RESULTS,indent=2,ensure_ascii=False),encoding="utf-8")
    raise SystemExit(any(row["status"]!="PASS" for row in RESULTS))

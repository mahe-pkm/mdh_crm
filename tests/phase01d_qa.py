import json
import os
from datetime import datetime, timezone
from pathlib import Path

import browser_qa as qa
from playwright.sync_api import expect, sync_playwright

OUT = Path(os.getenv("MDH_QA_EVIDENCE", "reports/evidence/phase-01d"))
qa.EVIDENCE = OUT
KEY = "mdh-demo-v1"

def fixture(id, name, kind="Cab Only", **data):
    return dict(id=id,name=name,type=kind,phone="7000000099",adults=2,kids=0,total=0,paid=0,status="Inquiry") | data

def load(page, data):
    page.evaluate("data => localStorage.setItem('mdh-demo-v1', JSON.stringify(data))",data)
    page.reload()

def record_row(page, name):
    return qa.rows(page).filter(has_text=name)

def css_background(node):
    return node.evaluate("(element) => getComputedStyle(element).backgroundColor")

def saved(page):
    return page.evaluate("JSON.parse(localStorage.getItem('mdh-demo-v1'))")

def reference_case(page):
    legacy = [
        fixture("DEMO-001","Original reference",reference="DEMO-001"),
        fixture("DEMO-c0ffeed0-beef-4234-88aa-012345678999","Synthetic legacy one",legacyMeta="retain me"),
        fixture("DEMO-c0ffeed0-beef-4234-88aa-012345678998","Synthetic legacy two",reference="DEMO-001"),
    ]
    load(page,legacy)
    qa.nav(page,"Bookings")
    reference = record_row(page,"Synthetic legacy one").locator("td").first.inner_text()
    displayed = qa.rows(page).locator("td:first-child").all_inner_texts()
    assert len(set(displayed)) == 3 and all(len(x) <= 9 for x in displayed)
    for field in (reference,legacy[1]["id"]):
        page.locator("#search").fill(field)
        expect(qa.rows(page)).to_have_count(1)
        expect(qa.rows(page)).to_contain_text("Synthetic legacy one")
    export = qa.csv_rows(page,"Export CSV")[0]
    assert (export["id"],export["reference"]) == (legacy[1]["id"],reference)
    page.locator("#search").fill("")
    for width in (1366,1440):
        page.set_viewport_size({"width":width,"height":900})
        region = page.get_by_role("region",name="Booking table")
        assert region.evaluate("(node) => node.scrollWidth <= node.clientWidth"), width
    page.screenshot(path=OUT/"after-register.png")
    qa.open_booking(page,"Synthetic legacy one")
    expect(page.get_by_role("heading",name="Edit "+reference)).to_be_visible()
    qa.field(page,"notes").fill("Retained after migration")
    qa.save(page)
    assert saved(page)[1]["id"] == legacy[1]["id"] and saved(page)[1]["legacyMeta"] == "retain me"
    page.reload()
    qa.nav(page,"Bookings")
    expect(record_row(page,"Synthetic legacy one").locator("td").first).to_have_text(reference)
    first = page
    second = first.context.new_page()
    second.goto(qa.URL)
    for tab,name in ((first,"Simultaneous A"),(second,"Simultaneous B")):
        qa.new(tab)
        qa.identity(tab,name)
    # Trigger both asynchronous form submissions before awaiting either result.
    for tab in (first,second):
        qa.button(tab,"Save booking").evaluate("(button) => button.click()")
    for tab in (first,second):
        expect(tab.get_by_role("heading",name="Bookings",exact=True)).to_be_visible()
    final = saved(first)
    assert len(final)==5 and len({row["reference"] for row in final})==5 and len({row["id"] for row in final})==5
    first.reload()
    qa.nav(first,"Bookings")
    active_reference = record_row(first,"Simultaneous A").locator("td").first.inner_text()
    qa.open_booking(first,"Simultaneous A")
    expect(first.get_by_role("heading",name="Edit "+active_reference)).to_be_visible()
    second.close()

def date_case(page):
    page.clock.set_fixed_time(datetime(2026,11,30,10,tzinfo=timezone.utc))
    data = [
        fixture("CAB","QA Cab",start="2026-11-30",end="2026-12-01"),
        fixture("HOTEL","QA Hotel","Hotel Only",start="2026-12-07",checkin="2026-11-30",checkout="2026-12-02",services=["hotel"]),
        fixture("TOUR","QA Tour","Tour Package",start="2026-12-02",end="2026-12-04"),
        fixture("FULL","QA Full","Full Kerala Package",start="2026-12-03",end="2026-12-05"),
        fixture("ACT","QA Activity","Activity / Experience",start="2026-11-25",activitydate="2026-12-01T00:01",services=["activity"]),
        fixture("CUSTOM","QA Custom","Custom Package",start="2026-11-09",checkin="2026-12-06",checkout="2026-12-07",services=["hotel"]),
        fixture("DRAFT","QA Undated draft","Hotel Only",status="Draft",start="2026-12-10",services=["hotel"]),
        fixture("INVALID","QA Invalid date","Cab Only",start="2026-11-31"),
        fixture("DEMO-003","QA Legacy hotel sample","Hotel Only",start="2026-11-20",end="2026-11-22",services=["hotel"],checkin="",checkout=""),
    ]
    load(page,data)
    kpi = page.locator(".tile").filter(has_text="Upcoming departures")
    expect(kpi.locator("strong")).to_have_text("6")
    for name in ("QA Hotel","QA Activity","QA Custom"):
        expect(page.locator(".split").get_by_text(name,exact=False)).to_contain_text(name)
    qa.nav(page,"Bookings")
    expected = {
        "QA Cab":"2026-11-30","QA Hotel":"2026-11-30","QA Tour":"2026-12-02","QA Full":"2026-12-03",
        "QA Activity":"2026-12-01","QA Custom":"2026-12-06","QA Undated draft":"—","QA Invalid date":"—",
        "QA Legacy hotel sample":"2026-11-20",
    }
    for name,start in expected.items():
        expect(record_row(page,name).locator("td.table-dates")).to_contain_text(start)
    expect(record_row(page,"QA Hotel").locator("td.table-dates")).to_contain_text("2026-12-02")
    page.locator("#search").fill("2026-12-01")
    export = {row["id"]:row for row in qa.csv_rows(page,"Export CSV")}
    assert set(export)=={"CAB","ACT"}
    assert export["ACT"]["start"]=="2026-12-01" and export["ACT"]["end"]==""
    qa.nav(page,"Calendar")
    expect(qa.button(page,"QA Hotel")).to_be_visible()
    expect(qa.button(page,"QA Activity")).to_have_count(0)
    qa.button(page,"Next month").click()
    expect(qa.button(page,"QA Activity")).to_be_visible()
    expect(qa.button(page,"QA Custom")).to_be_visible()
    expect(qa.button(page,"QA Undated draft")).to_have_count(0)
    qa.button(page,"QA Activity").click()
    expect(qa.field(page,"activitydate")).to_have_value("2026-12-01T00:01")

def validation_case(page):
    first_errors = {
      "Cab Only":["start","cabCharge"],"Hotel Only":["hotel","checkin","checkout"],
      "Tour Package":["start","end","itinerary"],"Full Kerala Package":["start","end","itinerary"],
      "Activity / Experience":["activity","activitydate","adults"],
    }
    for kind,keys in first_errors.items():
        qa.new(page)
        qa.identity(page,"Confirmation "+kind)
        qa.field(page,"type").select_option(kind)
        qa.field(page,"status").select_option("Confirmed")
        if kind=="Activity / Experience": qa.field(page,"adults").fill("")
        for key in keys:
            expect(qa.field(page,key)).to_have_attribute("required","")
            expect(qa.field(page,key).locator("xpath=ancestor::label").locator(".required-mark")).to_be_visible()
        qa.button(page,"Save booking").click()
        for key in keys: expect(page.locator("#error-"+key)).to_be_visible()
        first = "adults" if kind=="Activity / Experience" else keys[0]
        expect(qa.field(page,first)).to_be_focused()
        expect(qa.field(page,"name")).to_have_value("Confirmation "+kind)
        qa.set_details(page,kind)
        if kind=="Cab Only":
            qa.field(page,"cabCharge").fill("4.50")
            qa.field(page,"total").fill("15.53")
            qa.field(page,"paid").fill("2.01")
            expect(page.locator("#balance")).to_have_text("Due ₹13.52")
        if kind=="Activity / Experience": qa.field(page,"adults").fill("1")
        if kind=="Full Kerala Package":
            qa.field(page,"itinerary").fill("")
            qa.field(page,"itineraryPending").check()
            assert qa.field(page,"itinerary").get_attribute("required") is None
        qa.save(page)
        qa.open_booking(page,"Confirmation "+kind)
        expect(qa.field(page,"status")).to_have_value("Confirmed")
        if kind=="Hotel Only":
            qa.field(page,"checkout").fill("2026-12-02")
            qa.button(page,"Save booking").click()
            expect(page.locator("#error-checkout")).to_be_visible()
            qa.field(page,"checkout").fill("2026-12-05")
        qa.save(page)
    qa.new(page)
    qa.identity(page,"Switch away from invalid hidden service")
    qa.field(page,"cabCharge").fill("-20")
    qa.field(page,"start").fill("2026-12-09")
    qa.field(page,"end").fill("2026-12-08")
    qa.field(page,"type").select_option("Activity / Experience")
    qa.field(page,"status").select_option("Advance paid")
    qa.set_details(page,"Activity / Experience")
    qa.field(page,"total").fill("4.49")
    qa.field(page,"paid").fill("6.49")
    expect(page.locator("#balance")).to_have_text("Credit ₹2.00")
    qa.save(page)
    expect(record_row(page,"Switch away from invalid hidden service")).to_contain_text("Credit ₹2.00")
    qa.open_booking(page,"Switch away from invalid hidden service")
    expect(qa.field(page,"cabCharge")).to_have_value("-20")
    qa.field(page,"status").select_option("Cancelled")
    qa.button(page,"Save booking").click()
    expect(page.locator("#error-reason")).to_be_visible()
    expect(page.locator("#error-cancellationDate")).to_be_visible()
    qa.field(page,"reason").fill("Synthetic reason")
    qa.field(page,"cancellationDate").fill("2026-12-08")
    qa.save(page)
    qa.new(page)
    qa.field(page,"type").select_option("Custom Package")
    qa.field(page,"status").select_option("Completed")
    qa.button(page,"Save draft").click()
    expect(qa.rows(page).get_by_text("Draft",exact=True)).to_be_visible()
    qa.new(page)
    qa.identity(page,"Valid custom confirmation")
    qa.field(page,"type").select_option("Custom Package")
    qa.field(page,"status").select_option("On trip")
    qa.save(page)

def select_case(page):
    for width in (1440,360):
        page.set_viewport_size({"width":width,"height":900})
        qa.new(page)
        for select in page.locator("#booking select:visible").all():
            size = select.evaluate("""el => {
              const style=getComputedStyle(el), affordance=getComputedStyle(el.parentElement,'::after');
              return [el.getBoundingClientRect().height,style.appearance,parseFloat(style.paddingRight),affordance.position];
            }""")
            control = qa.field(page,"name").bounding_box()["height"]
            assert size == [control,"none",34,"absolute"],size
        qa.field(page,"status").select_option("Confirmed")
        if width==1440: page.screenshot(path=OUT/"after-editor.png")
        page.once("dialog",lambda d:d.accept())
        qa.nav(page,"Bookings")
        assert page.locator("#status").bounding_box()["height"] == page.locator("#search").bounding_box()["height"]

def KPI_case(page):
    load(page,[
        fixture("MAX","Large synthetic","Hotel Only",total=9999999999.99,paid=0.09),
        fixture("CAB","Exact two decimals","Cab Only",total=0.26,paid=0.01),
    ])
    chart = page.locator(".value-chart")
    expect(chart.locator("li")).to_have_count(6)
    expect(chart.locator("li").filter(has_text="Hotel Only")).to_contain_text("₹9,99,99,99,999.99")
    expect(chart.locator("li").filter(has_text="Cab Only")).to_contain_text("₹0.26")
    zero = chart.locator("li").filter(has_text="Tour Package")
    expect(zero).to_contain_text("₹0.00")
    assert zero.locator(".value-bar").bounding_box()["width"] == 0
    for width in (1440,1366,1024,768,390,360):
        page.set_viewport_size({"width":width,"height":900})
        metrics = page.locator(".kpi-money strong")
        expect(metrics.nth(0)).to_have_text("₹10,00,00,00,000.25")
        expect(metrics.nth(1)).to_have_text("₹0.10")
        expect(metrics.nth(2)).to_have_text("₹10,00,00,00,000.15")
        for metric in metrics.all():
            assert metric.evaluate("""node => {const range=document.createRange();range.selectNodeContents(node);
               const box=range.getBoundingClientRect(), tile=node.closest('.tile').getBoundingClientRect();
               return range.getClientRects().length===1 && box.right <= tile.right;}"""),width
        assert qa.scroll_width(page)==0,width
        tracks = [node.bounding_box() for node in chart.locator(".value-track").all()]
        assert len({(track["x"],track["width"]) for track in tracks})==1,width
        if width==1440: page.screenshot(path=OUT/"after-dashboard.png")

STATES = ["Inquiry","Quotation sent","Follow up required","Negotiation","Confirmed","Advance paid","On trip","Completed","Cancelled","Lost","Draft"]
def all_states(page):
    load(page,[fixture(str(i),f"State sample {i}",status=name) for i,name in enumerate(STATES)])
    qa.nav(page,"Bookings")

def badge_case(page):
    all_states(page)
    pills=page.locator(".pill")
    expect(pills).to_have_text(STATES)
    assert len({css_background(node) for node in pills.all()})==6
    assert len(set(page.locator("#nav svg path").evaluate_all("(paths)=>paths.map(path=>path.getAttribute('d'))")))==16
    assert page.locator("#nav svg:not([aria-hidden=true])").count()==0
    expect(page.locator(".workspace-label")).to_have_text("Demo workspace")

def responsive_case(page):
    for width in (360,390,768,1024,1366,1440):
        page.set_viewport_size({"width":width,"height":844 if width<=800 else 900})
        for target,selector in [("Bookings",".toolbar, .scroll"),("Calendar",".calendar, .panel"),
                                ("Dashboard",".panel, .kpi-grid"),("Editor",".panel, .fields")]:
            qa.new(page) if target=="Editor" else qa.nav(page,target)
            assert page.evaluate("""selector => [...document.querySelectorAll("main, header, "+selector)].every(el=>{
               const box=el.getBoundingClientRect();return box.left >= -0.05 && box.right <= innerWidth+0.05;
            })""",selector),(width,target)
            assert qa.scroll_width(page)==0,(width,target)
            if width<=800:
                for control in page.locator("header button:visible, #view .toolbar button:visible, #view .calendar-list button:visible").all():
                    size=control.bounding_box()
                    assert size["width"]>=44 and size["height"]>=44,(width,target,size)
        if width==390:
            qa.nav(page,"Calendar")
            page.screenshot(path=OUT/"after-mobile.png")
            qa.button(page,"Open navigation").click()
            page.keyboard.press("Escape")
            expect(qa.button(page,"Open navigation")).to_be_focused()

def contrast_case(page):
    all_states(page)
    def contrast(locator,mode="text"):
        return locator.evaluate("""(el,mode)=>{
          const rgb=value=>value.match(/[\\d.]+/g).map(Number);
          const lum=rgb=>rgb.slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
            .reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
          const style=getComputedStyle(el);
          const fg=rgb(mode==='focus'?style.outlineColor:style.color);
          let target=mode==='focus'?el.parentElement:el,bg;
          while(target){const c=rgb(getComputedStyle(target).backgroundColor);if(c.length===3 || c[3]===1){bg=c;break;}target=target.parentElement;}
          const a=lum(fg)+.05,b=lum(bg||[255,255,255])+.05;
          return Math.max(a,b)/Math.min(a,b);
        }""",mode)
    contrasts = {}
    def verify(node,threshold=4.5,mode="text"):
        label = node.inner_text().strip() or mode
        ratio = contrast(node,mode)
        contrasts[label] = round(ratio,3)
        assert ratio>=threshold,(label,ratio)
    for node in [page.locator("#view .muted").first,*page.locator("th,.pill").all()]:
        verify(node)
    qa.new(page)
    qa.field(page,"status").select_option("Confirmed")
    qa.button(page,"Save booking").click()
    for node in [qa.field(page,"name").locator("xpath=ancestor::label"),page.locator("#error-name"),
                 page.locator(".service-options label:has(input:disabled)").first]:
        verify(node)
    verify(qa.field(page,"name"),3,"focus")
    (OUT/"contrast-ratios.json").write_text(json.dumps(contrasts,indent=2),encoding="utf-8")

def operations_case(page):
    load(page,[
       fixture("ONE","Repeat synthetic customer",start="2026-11-30",total=10.43,paid=1.02,follow="2026-12-04"),
       fixture("TWO","Repeat synthetic customer","Hotel Only",hotel="Test hotel",checkin="2026-12-01",total=10,paid=11),
       fixture("THREE","Independent customer",phone="7000000998",total=1,paid=1),
    ])
    qa.nav(page,"Customers")
    card=page.locator(".customer-card").filter(has_text="Repeat synthetic customer")
    links=card.get_by_role("button",name="View booking")
    expect(links).to_have_count(2)
    links.nth(1).click()
    expect(qa.field(page,"type")).to_have_value("Hotel Only")
    qa.nav(page,"Follow-ups")
    expect(page.get_by_role("columnheader",name="Next follow-up")).to_be_visible()
    expect(qa.rows(page)).to_contain_text("2026-12-04")
    assert qa.csv_rows(page,"Export CSV")[0]["follow"]=="2026-12-04"
    qa.nav(page,"Payments & Accounts")
    summary=page.locator(".account-summary")
    expect(summary.locator("dd")).to_have_text(["₹12.02","₹9.41","₹1.00"])
    page.locator("#type").select_option("Hotel Only")
    expect(summary.locator("dd")).to_have_text(["₹11.00","₹0.00","₹1.00"])

CHECKS = [
  ("QA-001 separate references, legacy, CSV, desktop table, two tabs",reference_case),
  ("QA-002 dates across register, dashboard, calendar and export",date_case),
  ("QA-003 confirmation per category, drafts, hidden fields, cancellation",validation_case),
  ("QA-004 equal height and single caret at desktop and mobile",select_case),
  ("QA-005 large exact INR, zero bars and KPI layout",KPI_case),
  ("QA-006 status badges, navigation icons and header",badge_case),
  ("QA-007 fractional overflow, touch targets and drawer focus",responsive_case),
  ("QA-008 rendered contrast for text, badges, errors, disabled label and focus",contrast_case),
  ("QA-009 customer history, follow-up date and account summaries",operations_case),
]

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="msedge")
        print("Edge Chromium "+browser.version,flush=True)
        for label,check in CHECKS: qa.case(browser,label,check,1440)
        browser.close()
        chrome=pw.chromium.launch(channel="chrome")
        print("Chrome "+chrome.version,flush=True)
        qa.case(chrome,"QA-004 Chrome select parity",select_case,1440)
        chrome.close()
    (OUT/"targeted-results.json").write_text(json.dumps(qa.RESULTS,indent=2,ensure_ascii=False),encoding="utf-8")
    raise SystemExit(any(row["status"]!="PASS" for row in qa.RESULTS))

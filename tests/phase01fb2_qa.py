"""Synthetic transport acceptance. Run on existing Windows Edge/Chrome Playwright setup."""
import json, os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
import browser_qa as qa
from phase01e_qa import opened, rows, fill, input_field, add, review, saved

OUT=Path(os.getenv('MDH_QA_EVIDENCE','reports/evidence/phase-01fb2'))
OUT.mkdir(parents=True,exist_ok=True)
qa.EVIDENCE=OUT
KEY='mdh-demo-transport-v1'

def master(page):
    qa.nav(page,'Vehicles')
    expect(page.locator('.transport-cards')).to_contain_text('Trial Sedan')
    page.locator('[data-transport-search]').fill('Innova')
    expect(page.locator('.transport-cards')).not_to_contain_text('Trial Sedan')
    page.locator('[data-transport-search]').fill('')
    page.locator('[data-transport-add]').click()
    form=page.locator('#transport-master-form')
    for k,v in {'name':'Synthetic Test Van','registration':'DEMO-TEST-VAN','category':'Test Van','capacity':'8'}.items():
        form.locator(f'[name={k}]').fill(v)
    form.locator('[name=synthetic]').check()
    form.get_by_role('button',name='Save demo record').click()
    expect(page.locator('.transport-cards')).to_contain_text('Synthetic Test Van')
    db=page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',KEY)
    van=next(x for x in db['vehicles'] if x['name']=='Synthetic Test Van')
    page.once('dialog',lambda d:d.accept())
    page.locator(f'[data-transport-toggle="{van["id"]}"]').click()
    expect(page.locator('.transport-cards article').filter(has_text='Synthetic Test Van')).to_contain_text('Archived')
    page.once('dialog',lambda d:d.accept())
    page.locator(f'[data-transport-toggle="{van["id"]}"]').click()
    expect(page.locator('.transport-cards article').filter(has_text='Synthetic Test Van')).to_contain_text('Inactive')
    page.reload();qa.nav(page,'Vehicles')
    assert page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',KEY)['vehicles'][-1]['id']==van['id']
    qa.nav(page,'Drivers');expect(page.locator('.transport-cards')).to_contain_text('Demo Driver A')
    page.locator('[data-transport-add]').click()
    form=page.locator('#transport-master-form');form.locator('[name=name]').fill('Synthetic Driver');form.locator('[name=mobile]').fill('9000000199');form.locator('[name=synthetic]').check();form.get_by_role('button',name='Save demo record').click()
    expect(page.locator('.transport-cards')).to_contain_text('Synthetic Driver')

def booking(page):
    opened(page,'Synthetic transport QA','Cab Only')
    qa.field(page,'start').fill('2026-12-10');qa.field(page,'end').fill('2026-12-11');qa.field(page,'pickup').fill('Demo pickup')
    qa.field(page,'total').fill('15000.01');qa.field(page,'paid').fill('1000.02')
    a=rows(page,'cab').first
    fill(a,fleet='Trial Sedan',driverChoice='Demo Driver A',start='2026-12-10T10:00',end='2026-12-10T12:00',transportCost='1234.56',transportCostReason='PRIVATE TEST ESTIMATE')
    expect(input_field(a,'registration')).to_have_value('DEMO-VEH-01')
    expect(input_field(a,'driverMobile')).to_have_value('9000000101')
    a.locator('[data-transport-book=cost]').click()
    expect(a.locator('[data-transport-cost]')).to_have_text('Private estimate: recorded')
    b=add(page,'cab');fill(b,fleet='Trial Sedan',driverChoice='Demo Driver B',start='2026-12-10T11:00',end='2026-12-10T13:00')
    expect(b.locator('[data-transport-warning]')).to_contain_text('Vehicle conflict')
    fill(b,conflictReason='PRIVATE TEST CONFLICT');b.locator('[data-transport-book=warning]').click()
    expect(b.locator('[data-transport-warning]')).to_contain_text('Reason recorded')
    fill(b,status='cancelled');expect(a.locator('[data-transport-warning]')).not_to_contain_text('Vehicle conflict')
    fill(a,end='2026-12-10T13:00');expect(a.locator('[data-transport-cost]')).to_contain_text('changed')
    a.locator('[data-transport-book=cost]').click()
    result=review(page).inner_text();assert 'PRIVATE TEST' not in result and '9000000101' not in result and '1,234.56' not in result
    qa.save(page)
    r=next(x for x in saved(page) if x['name']=='Synthetic transport QA')
    assert r['total']==15000.01 and r['paid']==1000.02
    assert r['advanced']['cab'][0]['transportCostDecision']['paise']==123456
    assert len(r['advanced']['cab'][0]['transportCostHistory'])==1
    assert r['advanced']['cab'][1]['status']=='cancelled'
    page.reload();qa.nav(page,'Bookings');qa.open_booking(page,r['name'])
    expect(rows(page,'cab').first.locator('[data-transport-cost]')).to_contain_text('recorded')

def malformed(page):
    page.evaluate('(key)=>localStorage.setItem(key,"{bad json")',KEY)
    qa.nav(page,'Vehicles')
    expect(page.locator('[data-transport-error]')).to_contain_text('not replaced')
    expect(page.locator('[data-transport-add]')).to_be_disabled()
    assert page.evaluate('(key)=>localStorage.getItem(key)',KEY)=='{bad json'

def other_tab_conflict(page):
    opened(page, "Synthetic Late Conflict", "Cab Only")
    leg = rows(page, "cab").first
    fill(leg, fleet="Trial Sedan", driverChoice="Demo Driver A",
         start="2026-12-19T10:00", end="2026-12-19T12:00")
    expect(leg.locator("[data-transport-warning]")).to_contain_text("No local conflict")
    second = page.context.new_page()
    second.goto(qa.URL)
    opened(second, "Synthetic Existing Allocation", "Cab Only")
    fill(rows(second, "cab").first, fleet="Trial Innova", driverChoice="Demo Driver A",
         start="2026-12-19T11:00", end="2026-12-19T13:00")
    qa.save(second)
    latest = next(r for r in saved(second) if r["name"] == "Synthetic Existing Allocation")
    second.close()
    qa.button(page, "Save booking").click()
    expect(page.locator("#form-feedback")).to_contain_text("Review the transport warning")
    expect(leg.locator("[data-transport-warning]")).to_contain_text("Driver conflict")
    expect(leg.locator("[data-transport-warning]")).to_contain_text(latest["reference"])
    fill(leg, conflictReason="Private synthetic dispatch decision")
    leg.locator("[data-transport-book=warning]").click()
    qa.save(page)
    qa.open_booking(page, "Synthetic Late Conflict")
    leg = rows(page, "cab").first
    expect(leg.locator("[data-transport-warning]")).to_contain_text("Reason recorded")
    fill(leg, start="2026-12-19T13:00", end="2026-12-19T14:00")
    expect(leg.locator("[data-transport-warning]")).to_contain_text("No local conflict")


def historical_catalogue(page):
    opened(page, "Synthetic Archived Transport", "Cab Only")
    leg = rows(page, "cab").first
    fill(leg, fleet="Trial Sedan", driverChoice="Demo Driver A",
         start="2026-12-19T10:00", end="2026-12-19T12:00",
         transportCost="321.09", transportCostReason="PRIVATE ARCHIVED ESTIMATE")
    leg.locator("[data-transport-book=cost]").click()
    qa.save(page)
    previous = next(r for r in saved(page) if r["name"] == "Synthetic Archived Transport")
    row = previous["advanced"]["cab"][0]
    qa.nav(page, "Vehicles")
    page.locator('[data-transport-edit="demo-vehicle-1"]').click()
    form = page.locator("#transport-master-form")
    form.locator("[name=name]").fill("Synthetic Renamed Sedan")
    form.locator("[name=synthetic]").check()
    qa.button(page, "Save demo record").click()
    expect(page.locator(".transport-cards")).to_contain_text("Synthetic Renamed Sedan")
    page.once("dialog", lambda dialog:dialog.accept())
    page.locator('[data-transport-toggle="demo-vehicle-1"]').click()
    qa.nav(page, "Bookings")
    report = qa.csv_rows(page, "Export CSV")
    assert "PRIVATE ARCHIVED ESTIMATE" not in repr(report)
    assert "321.09" not in repr(report) and "9000000101" not in repr(report)
    qa.open_booking(page, previous["name"])
    leg = rows(page, "cab").first
    expect(input_field(leg,"vehicle")).to_have_value("Trial Sedan")
    expect(input_field(leg,"fleet").locator("option:checked")).to_have_text("Trial Sedan · historical/unavailable")
    expect(leg.locator("[data-transport-warning]")).to_contain_text("not active")
    fill(leg, fleet="Trial Innova", conflictReason="")
    expect(leg.locator("[data-transport-cost]")).to_contain_text("changed")
    leg.locator("[data-transport-book=cost]").click()
    qa.save(page)
    page.reload()
    current = next(r for r in saved(page) if r["id"] == previous["id"])
    allocated = current["advanced"]["cab"][0]
    assert allocated["id"] == row["id"]
    assert allocated["vehicleId"] == "demo-vehicle-2"
    assert allocated["transportAssignmentHistory"][0]["snapshot"] == row["vehicleSnapshot"]
    assert allocated["transportCostHistory"][0]["paise"] == 32109


def failed_master_write(page):
    qa.nav(page, "Vehicles")
    page.evaluate("""(key) => {
      const original = Storage.prototype.setItem;
      window.restoreTransportWrites = () => { Storage.prototype.setItem = original; };
      Storage.prototype.setItem = function(name,value) {
        if (name === key) throw new DOMException("Synthetic quota failure", "QuotaExceededError");
        return original.call(this,name,value);
      };
    }""", KEY)
    page.locator("[data-transport-add]").click()
    form = page.locator("#transport-master-form")
    for key,value in {"name":"Synthetic Retry","registration":"DEMO-RETRY","category":"Demo","capacity":"4"}.items():
        form.locator(f"[name={key}]").fill(value)
    form.locator("[name=synthetic]").check()
    qa.button(page,"Save demo record").click()
    expect(page.locator("[data-transport-error]")).to_contain_text("Storage write failed")
    expect(form.locator("[name=name]")).to_have_value("Synthetic Retry")
    assert page.evaluate("(key)=>localStorage.getItem(key)", KEY) is None
    page.evaluate("restoreTransportWrites()")
    qa.button(page,"Save demo record").click()
    expect(page.locator(".transport-cards")).to_contain_text("Synthetic Retry")
    before = page.evaluate("(key)=>localStorage.getItem(key)", KEY)
    qa.nav(page,"Settings")
    expect(qa.button(page,"Reset sample data")).to_have_accessible_description(
        "Reset restores the sample bookings and removes changes to those bookings, including synthetic financial entries. The hotel catalogue and rates are kept. The transport, package, activity and sightseeing catalogues are also kept."
    )
    qa.button(page,"Reset sample data").click()
    page.get_by_role("button",name="Reset bookings",exact=True).click()
    expect(page.locator("#toast")).to_contain_text("Sample data restored")
    assert page.evaluate("(key)=>localStorage.getItem(key)", KEY) == before


def driver_directory_status(page):
    from datetime import datetime, timezone

    page.clock.set_fixed_time(datetime(2026, 11, 26, 9, tzinfo=timezone.utc))
    page.evaluate("""(key) => {
      const catalogue = MDHTransport.fixture();
      catalogue.drivers[0].expiry = "2026-11-26";
      catalogue.drivers[1].expiry = "2026-11-25";
      catalogue.drivers[1].status = "inactive";
      catalogue.drivers.push({
        ...catalogue.drivers[1], id:"demo-driver-unknown", legacy:"", expiry:"",
        name:"Synthetic Unknown Expiry", status:"archived",
      });
      localStorage.setItem(key, JSON.stringify(catalogue));
    }""", KEY)
    qa.nav(page, "Drivers")
    status = page.locator("[data-transport-filter]")
    expect(status.locator("option")).to_have_text(["All", "Active", "Inactive", "Archived"])
    expect(page.locator(".transport-cards")).to_contain_text("Licence valid through 2026-11-26")
    expect(page.locator(".transport-cards")).to_contain_text("Licence expired 2026-11-25")
    expect(page.locator(".transport-cards")).to_contain_text("Licence expiry unknown")
    status.select_option("archived")
    expect(page.locator(".transport-cards article")).to_have_count(1)
    expect(page.locator(".transport-cards")).to_contain_text("Synthetic Unknown Expiry")
    assert qa.scroll_width(page) <= 1
    page.screenshot(path=OUT / "driver-licence-closure.png", animations="disabled")
    qa.nav(page, "Vehicles")
    expect(page.locator("[data-transport-filter] option[value=maintenance]")).to_have_count(1)


def private_estimate_history(page):
    name = "Synthetic History Closure"
    secret = "PRIVATE prior <b>reason</b>"
    opened(page, name, "Cab Only")
    qa.field(page, "total").fill("15000.01")
    qa.field(page, "paid").fill("1000.02")
    leg = rows(page, "cab").first
    fill(leg, fleet="Trial Sedan", driverChoice="Demo Driver A",
         start="2026-12-19T10:00", end="2026-12-19T12:00",
         transportCost="1234.56", transportCostReason=secret)
    leg.locator("[data-transport-book=cost]").click()
    fill(leg, transportCost="0", transportCostReason="PRIVATE zero estimate")
    leg.locator("[data-transport-book=cost]").click()
    fill(leg, transportCost="500", transportCostReason="PRIVATE current estimate")
    leg.locator("[data-transport-book=cost]").click()
    qa.save(page)
    page.reload()
    qa.nav(page, "Bookings")
    record = next(r for r in saved(page) if r["name"] == name)
    assert (record["total"], record["paid"]) == (15000.01, 1000.02)
    assert [x["paise"] for x in record["advanced"]["cab"][0]["transportCostHistory"]] == [123456, 0]
    export = qa.csv_rows(page, "Export CSV")
    assert all(token not in repr(export) for token in ("PRIVATE", "1234.56", "9000000101"))
    qa.rows(page).filter(has_text=name).get_by_role("button", name="Details", exact=True).click()
    expect(page.locator("#view")).not_to_contain_text("PRIVATE")
    expect(page.locator("#view")).not_to_contain_text("₹1,234.56")
    qa.button(page, "Edit booking").click()
    leg = rows(page, "cab").first
    summary = leg.get_by_text("Private estimate history", exact=True)
    summary.press("Space")
    expect(summary).to_be_focused()
    history = leg.locator("[data-transport-history]")
    expect(history.locator("li").nth(0)).to_contain_text("₹0.00")
    expect(history.locator("li").nth(1)).to_contain_text("₹1,234.56")
    expect(history.locator("li").nth(1)).to_contain_text(secret)
    expect(history.locator("b")).to_have_count(0)
    expect(history.locator("time")).to_have_count(2)
    assert qa.scroll_width(page) <= 1
    history.screenshot(path=OUT / "private-estimate-history-closure.png")
    customer_review = review(page)
    expect(customer_review).not_to_contain_text("PRIVATE")
    expect(customer_review).not_to_contain_text("₹1,234.56")
    expect(customer_review).not_to_contain_text("9000000101")


def responsive(page,width):
    qa.nav(page,'Vehicles');assert qa.scroll_width(page)<=1
    page.screenshot(path=OUT/f'vehicles-{width}.png',animations='disabled')
    qa.nav(page,'Drivers');assert qa.scroll_width(page)<=1
    opened(page,'Synthetic responsive transport','Cab Only')
    a=rows(page,'cab').first;assert qa.scroll_width(page)<=1
    if width<=768:assert a.locator('[data-transport-book=cost]').bounding_box()['height']>=44
    a.locator('[data-transport-book=cost]').focus();expect(a.locator('[data-transport-book=cost]')).to_be_focused()
    page.screenshot(path=OUT/f'transport-editor-{width}.png',animations='disabled')

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=os.getenv('MDH_BROWSER_CHANNEL','msedge'))
        for name,fn in [('Master lifecycle',master),('Booking conflict, cost history, cancellation and privacy',booking),('Malformed storage preservation',malformed),('Latest saved driver conflict across tabs',other_tab_conflict),('Archived identity, reassignment and CSV privacy',historical_catalogue),('Master write recovery and reset isolation',failed_master_write)]:qa.case(browser,name,fn,1440)
        for width in (360,390,768,1024,1366,1440):qa.case(browser,f'Transport responsive {width}',lambda p,w=width:responsive(p,w),width)
        qa.case(browser, "Driver-specific filter and licence expiry", driver_directory_status, 1440)
        qa.case(browser, "Saved estimate history, finance and redaction", private_estimate_history, 390)
        browser.close()
        chrome=pw.chromium.launch(channel='chrome');qa.case(chrome,'Chrome mobile transport',lambda p:responsive(p,390),390);chrome.close()
    (OUT/'phase01fb2-results.json').write_text(json.dumps(qa.RESULTS,indent=2),encoding='utf-8')
    raise SystemExit(any(x['status']!='PASS' for x in qa.RESULTS))

"""Served-site finance acceptance. Use an isolated synthetic browser context."""
import os,json
from datetime import datetime, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import browser_qa as qa
OUT=Path(os.getenv('MDH_QA_EVIDENCE','reports/evidence/phase-01fc'));OUT.mkdir(parents=True,exist_ok=True);qa.EVIDENCE=OUT

def seed(page):
    page.evaluate('''()=>localStorage.setItem('mdh-demo-v1',JSON.stringify([{id:'fin-a',reference:'DEMO-101',name:'Demo Finance',phone:'9000000000',type:'Tour Package',status:'Inquiry',total:15000.01,paid:1000.02,adults:2,kids:0,consultant:'Demo A',bookingDate:'2026-11-01',paymentDue:'2026-11-20',services:['hotel','cab','travel'],advanced:{version:2,scalars:{},hotel:[{id:'h1',property:'Demo lodge',supplierCost:'4500.01'}],cab:[{id:'c1',category:'Sedan',transportCost:'1234.56'}]}}]))''');page.reload();qa.nav(page,'Payments & Accounts');page.locator('[name=fin-booking]').select_option('fin-a')

def record(page):return page.evaluate("JSON.parse(localStorage.getItem('mdh-demo-v1'))[0]")
def fill(page,amount='500.03',date='2026-11-25',ref='DEMO-R1'):
    f=page.locator('#fin-form');f.locator('[name=amount]').fill(amount);f.locator('[name=date]').fill(date);f.locator('[name=reference]').fill(ref);return f

def receipt(page):
    f=fill(page);f.locator('[name=method]').select_option('UPI');f.locator('[name=notes]').fill('PRIVATE RECEIPT');f.locator('[name=confirmed]').check();f.locator('[name=openingAck]').check();qa.button(page,'Save demo entry').click();expect(page.locator('#fin-workspace')).to_contain_text('DEMO-R1')

def lifecycle(page):
    seed(page);receipt(page);r=record(page);assert r['paid']==1500.05 and r['finance']['openingPaise']==100002
    page.reload();qa.nav(page,'Payments & Accounts');page.locator('[name=fin-booking]').select_option('fin-a');expect(page.locator('#fin-workspace')).to_contain_text('DEMO-R1');f=fill(page);f.locator('[name=method]').select_option('UPI');f.locator('[name=confirmed]').check();qa.button(page,'Save demo entry').click();expect(page.locator('#fin-error')).to_contain_text('reference already exists');assert len(record(page)['finance']['receipts'])==1
    page.once('dialog',lambda d:d.accept());qa.nav(page,'Bookings');qa.open_booking(page,'Demo Finance');expect(qa.field(page,'paid')).to_have_attribute('readonly','');expect(qa.field(page,'paid')).to_have_value('1500.05')

def costs(page):
    seed(page);receipt(page);page.locator('[data-fin-kind=expense]').click();f=fill(page,'2000.04',ref='DEMO-E1');f.locator('[name=supplier]').fill('Demo supplier');f.locator('[name=estimateKey]').select_option('hotel:h1');f.locator('[name=payable]').check();qa.button(page,'Save demo entry').click();expect(page.locator('#fin-workspace')).to_contain_text('DEMO-E1');page.locator('[data-fin-kind=settlement]').click();f=fill(page,'1000.02',date='2026-11-26',ref='DEMO-S1');f.locator('[name=expenseId]').select_option(index=1);qa.button(page,'Save demo entry').click();expect(page.locator('#fin-workspace')).to_contain_text('DEMO-S1');r=record(page);assert r['paid']==1500.05 and r['total']==15000.01 and r['finance']['expenses'][0]['paise']==200004 and r['finance']['settlements'][0]['paise']==100002 and r['advanced']['hotel'][0]['supplierCost']=='4500.01';f=fill(page,'1000.03',ref='DEMO-S2');f.locator('[name=expenseId]').select_option(index=1);qa.button(page,'Save demo entry').click();expect(page.locator('#fin-error')).to_contain_text('exceeds remaining payable')

    f = fill(page, "500.01", ref="DEMO-S1")
    f.locator("[name=expenseId]").select_option(index=1)
    qa.button(page, "Save demo entry").click()
    expect(page.locator("#fin-error")).to_contain_text("reference already recorded")
    assert len(record(page)["finance"]["settlements"]) == 1
    page.once("dialog", lambda d: d.accept())
    qa.nav(page, "Reports")
    filters = page.locator("#fin-filters")
    filters.locator("[name=basis]").select_option("transaction")
    qa.button(page, "Apply report filters").click()
    data = qa.csv_rows(page, "Export filtered finance CSV")
    assert [(row["Kind"], row["Amount"]) for row in data] == [
        ("receipt", "500.03"), ("expense", "2000.04"), ("settlement", "1000.02"),
    ]


def reporting(page):
    seed(page);receipt(page);qa.nav(page,'Reports');page.locator('#fin-filters [name=basis]').select_option('transaction');page.locator('#fin-filters [name=from]').fill('2026-11-25');page.locator('#fin-filters [name=to]').fill('2026-11-25');qa.button(page,'Apply report filters').click();expect(page.locator('#fin-report-results')).to_contain_text('1 matching records');data=qa.csv_rows(page,'Export filtered finance CSV');assert len(data)==1 and data[0]['Amount']=='500.03' and data[0]['Kind']=='receipt';assert 'PRIVATE RECEIPT' not in str(data);page.locator('#fin-filters [name=from]').fill('2026-11-26');qa.button(page,'Apply report filters').click();expect(page.locator('#fin-report-results')).to_contain_text('chronological date range')

def storage_failure(page):
    seed(page);f=fill(page);f.locator('[name=confirmed]').check();f.locator('[name=openingAck]').check();page.evaluate("()=>{window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('Synthetic quota error','QuotaExceededError')}}");qa.button(page,'Save demo entry').click();expect(page.locator('#fin-error')).to_contain_text('not saved');expect(f.locator('[name=amount]')).to_have_value('500.03');assert 'finance' not in record(page);page.evaluate('()=>{Storage.prototype.setItem=window.originalSetItem}');qa.button(page,'Save demo entry').click();expect(page.locator('#fin-workspace')).to_contain_text('DEMO-R1');assert len(record(page)['finance']['receipts'])==1

def cross_tab(page):
    seed(page);f=fill(page);f.locator('[name=confirmed]').check();f.locator('[name=openingAck]').check();other=page.context.new_page();other.goto(qa.URL);other.evaluate("()=>{const rows=JSON.parse(localStorage.getItem('mdh-demo-v1'));rows[0].total=16000;localStorage.setItem('mdh-demo-v1',JSON.stringify(rows))}");qa.button(page,'Save demo entry').click();expect(page.locator('#fin-error')).to_contain_text('not saved');expect(f.locator('[name=amount]')).to_have_value('500.03');assert 'finance' not in record(page) and record(page)['total']==16000;other.close()

def accept_receipt(form, opening=False, method="Bank transfer"):
    form.locator("[name=method]").select_option(method)
    form.locator("[name=confirmed]").check()
    if opening:
        form.locator("[name=openingAck]").check()


def projections(page):
    page.clock.set_fixed_time(datetime(2026, 11, 26, 12, tzinfo=timezone.utc))
    seed(page)
    form = fill(page)
    accept_receipt(form)
    qa.button(page, "Save demo entry").click()
    assert "finance" not in record(page), "opening acknowledgement is required"
    form.locator("[name=openingAck]").check()
    qa.button(page, "Save demo entry").click()
    expect(page.locator("#fin-workspace")).to_contain_text("DEMO-R1")
    before = record(page)
    form = fill(page, "1000.01", ref="DEMO-R2")
    accept_receipt(form)
    qa.button(page, "Save demo entry").click()
    expect(page.locator("#fin-workspace")).to_contain_text("DEMO-R2")
    after = record(page)
    assert after["paid"] == 2500.06 and after["paymentDue"] == before["paymentDue"]
    assert after["finance"]["receipts"][0]["id"] == before["finance"]["receipts"][0]["id"]
    assert len({e["id"] for e in after["finance"]["receipts"]}) == 2
    expect(page.get_by_role("region", name="Recorded entry history")).to_contain_text("Bank transfer")
    page.evaluate("""() => {
      const key='mdh-demo-v1', rows=JSON.parse(localStorage.getItem(key));
      rows[0].paid=0;
      localStorage.setItem(key,JSON.stringify(rows));
    }""")
    page.reload()
    expect(page.locator(".tile").filter(has_text="Recorded net paid")).to_contain_text("₹2,500.06")
    qa.nav(page, "Bookings")
    expect(qa.rows(page).first).to_contain_text("₹2,500.06")
    qa.rows(page).first.get_by_role("button",name="Details",exact=True).click()
    qa.button(page, "Branded itinerary preview").click()
    expect(page.locator(".pkg-document")).to_contain_text("₹2,500.06")
    expect(page.locator(".pkg-document")).not_to_contain_text("DEMO-R1")
    expect(page.locator(".pkg-document")).not_to_contain_text("₹4,500.01")
    qa.nav(page, "Customers")
    page.get_by_role("button",name="Customer profile",exact=True).click()
    expect(page.locator("#view")).to_contain_text("₹2,500.06")
    qa.nav(page, "Calendar")
    page.locator("[data-ops-anchor]").fill("2026-11-20")
    page.locator("[data-ops-anchor]").dispatch_event("change")
    expect(page.locator(".ops-calendar [data-ops-kind=payment]")).to_contain_text("₹12,499.95")
    qa.nav(page, "Follow-ups")
    expect(page.locator(".ops-queue [data-ops-kind=payment]")).to_contain_text("₹12,499.95")
    qa.nav(page, "Payments & Accounts")
    page.locator("[name=fin-booking]").select_option("fin-a")
    expect(page.locator("#fin-workspace")).to_contain_text("DEMO-R2")
    form = fill(page, "12500.01", ref="DEMO-R3")
    accept_receipt(form)
    qa.button(page, "Save demo entry").click()
    expect(page.locator("#fin-workspace")).to_contain_text("DEMO-R3")
    qa.nav(page, "Bookings")
    expect(qa.rows(page).first).to_contain_text("Credit ₹0.06")
    qa.nav(page, "Follow-ups")
    expect(page.locator(".ops-queue [data-ops-kind=payment]")).to_have_count(0)
    page.locator("[data-ops-queue=History]").click()
    expect(page.locator(".ops-queue [data-ops-kind=payment]")).to_contain_text("Credit ₹0.06")


def replay_after_ambiguous_write(page):
    seed(page)
    form=fill(page)
    accept_receipt(form, opening=True)
    page.evaluate("""() => {
      const original=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value) {
        original.call(this,key,value);
        if(key==='mdh-demo-v1') {
          Storage.prototype.setItem=original;
          throw new DOMException('Synthetic interruption after write','UnknownError');
        }
      };
    }""")
    page.evaluate("""() => {
      const form=document.getElementById('fin-form');
      form.requestSubmit(); form.requestSubmit();
    }""")
    expect(page.locator("#fin-error")).to_contain_text("not saved")
    expect(form.locator("[name=amount]")).to_have_value("500.03")
    first=record(page)
    assert len(first["finance"]["receipts"]) == 1
    qa.button(page, "Save demo entry").click()
    expect(page.locator("#fin-workspace")).to_contain_text("DEMO-R1")
    assert record(page) == first


def booking_report(page):
    page.clock.set_fixed_time(datetime(2026, 11, 26, 12, tzinfo=timezone.utc))
    seed(page)
    receipt(page)
    page.evaluate("""() => {
      const key='mdh-demo-v1', rows=JSON.parse(localStorage.getItem(key));
      rows[0].consultant='=Demo consultant';
      rows[0].total=1;
      rows.push({...rows[0], id:'no-date', reference:'DEMO-102', bookingDate:'', consultant:'Demo legacy',
        name:'Demo unknown',status:'Confirmed',type:'Hotel Only',finance:null,
        total:2000.02,paid:10.01});
      localStorage.setItem(key,JSON.stringify(rows));
    }""")
    qa.nav(page,"Reports")
    result=page.locator("#fin-report-results")
    expect(result.get_by_role("status")).to_have_text("2 matching records")
    expect(result).to_contain_text("-₹5,733.57")
    first=qa.csv_rows(page,"Export filtered finance CSV")
    assert first[0]["Consultant"] == "'=Demo consultant"
    assert first[0]["Credit"] == "1499.05" and first[0]["Value less known estimates"] == "-5733.57"
    assert first[1]["Booking date"] == "" and first[1]["Overdue"] == "1990.01"
    filters=page.locator("#fin-filters")
    filters.locator("[name=from]").fill("2026-11-01")
    filters.locator("[name=to]").fill("2026-11-01")
    filters.get_by_role("combobox",name="Consultant",exact=True).select_option("=Demo consultant")
    filters.get_by_role("combobox",name="Booking status",exact=True).select_option("Confirmed")
    filters.get_by_role("combobox",name="Booking type",exact=True).select_option("Tour Package")
    qa.button(page,"Apply report filters").click()
    expect(result.get_by_role("status")).to_have_text("0 matching records")
    filters.get_by_role("combobox",name="Booking status",exact=True).select_option("Inquiry")
    qa.button(page,"Apply report filters").click()
    expect(result.get_by_role("status")).to_have_text("1 matching records")
    assert qa.csv_rows(page,"Export filtered finance CSV") == first[:1]
    expect(result).not_to_contain_text("PRIVATE RECEIPT")
    assert "PRIVATE RECEIPT" not in str(first) and "9000000000" not in str(first)


def reset_finance(page):
    seed(page)
    receipt(page)
    keys=["mdh-demo-hotels-v1","mdh-demo-transport-v1","mdh-demo-packages-v1"]
    before=page.evaluate("""keys => Object.fromEntries(keys.map(key => {
      localStorage.setItem(key, JSON.stringify({synthetic:'reset-test-marker'}));
      return [key, localStorage.getItem(key)];
    }))""",keys)
    qa.nav(page,"Settings")
    page.once("dialog",lambda dialog:dialog.accept())
    qa.button(page,"Reset sample data").click()
    expect(page.locator("#toast")).to_contain_text("Sample data restored")
    assert page.evaluate("""() => {
      const rows=JSON.parse(localStorage.getItem('mdh-demo-v1'));
      return rows.length===3 && rows.every(row=>!row.finance);
    }""")
    assert page.evaluate("keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))",keys) == before
    qa.nav(page,"Reports")
    page.locator("[name=basis]").select_option("transaction")
    qa.button(page,"Apply report filters").click()
    expect(page.locator("#fin-report-results").get_by_role("status")).to_have_text("0 matching records")


def responsive(page,width):
    seed(page)
    account=page.locator("#fin-account")
    assert page.evaluate("document.documentElement.scrollWidth-innerWidth")<=1
    booking=account.get_by_role("combobox",name="Select booking",exact=True)
    booking.focus()
    page.keyboard.press("Tab")
    expect(account.get_by_role("region",name="Estimate reconciliation references")).to_be_focused()
    expense=account.get_by_role("button",name="Record expense",exact=True)
    expense.focus()
    page.keyboard.press("Enter")
    expect(expense).to_be_focused()
    assert expense.evaluate("(e)=>getComputedStyle(e).outlineStyle")=="solid"
    form=page.locator("#fin-form")
    date_box, amount_box = form.evaluate("""e => ['date','amount'].map(name => {
      const {x,y,height}=e.elements[name].getBoundingClientRect();
      return {x,y,height};
    })""")
    if width<=800:
        obligation = form.locator("[name=payable]").locator("xpath=..")
        assert all(control.bounding_box()["height"]>=44 for control in (booking,expense,obligation))
        assert date_box["height"]>=44 and amount_box["height"]>=44
        assert date_box["x"] == amount_box["x"]
    else:
        assert abs(date_box["y"]-amount_box["y"])<=2, (date_box,amount_box)
    form.evaluate("(e)=>e.scrollIntoView({block:'start',behavior:'instant'})")
    page.screenshot(path=OUT/f"accounts-{width}.png",animations="disabled")
    qa.nav(page,"Reports")
    assert page.evaluate("document.documentElement.scrollWidth-innerWidth")<=1
    results=page.get_by_role("region",name="Filtered finance results")
    assert results.locator(".fin-money").first.evaluate("(e)=>getComputedStyle(e).whiteSpace")=="nowrap"
    if results.evaluate("(e)=>e.scrollWidth>e.clientWidth"):
        qa.button(page,"Export filtered finance CSV").focus()
        page.keyboard.press("Tab")
        expect(results).to_be_focused()
        assert results.evaluate("(e)=>getComputedStyle(e).outlineStyle")=="solid"
        page.keyboard.press("ArrowRight")
        page.wait_for_function("e=>e.scrollLeft>0",arg=results.element_handle(),timeout=3000)
        results.evaluate("(e)=>e.scrollLeft=0")
    page.locator("#fin-report").evaluate("(e)=>e.scrollIntoView({block:'start',behavior:'instant'})")
    page.screenshot(path=OUT/f"reports-{width}.png",animations="disabled")

if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(channel=os.getenv('MDH_BROWSER_CHANNEL','msedge'))
        for name,fn in [('Legacy opening, duplicate reference, ledger lock',lifecycle),('Expense linkage and supplier settlement',costs),('Transaction-date CSV and privacy',reporting),('Failed storage retry',storage_failure),('Cross-tab stale financial write',cross_tab),
            ('Legacy acknowledgement, partials, credit and six projections',projections),
            ('Duplicate submission and retry after interrupted write',replay_after_ambiguous_write),
            ('Booking-date combined filters and exact signed CSV',booking_report),
            ('Financial reset preserves catalogues',reset_finance)]:qa.case(b,name,fn)
        for width in (360,390,768,1024,1366,1440):qa.case(b,f'Finance responsive {width}',lambda p:responsive(p,width),width)
        b.close()
    (OUT/'browser.json').write_text(json.dumps(qa.RESULTS,indent=2),encoding='utf-8');raise SystemExit(any(x['status']!='PASS' for x in qa.RESULTS))

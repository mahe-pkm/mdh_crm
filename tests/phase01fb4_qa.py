"""Served-site acceptance on workstation. Synthetic data only."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import browser_qa as qa
OUT=Path(os.getenv('MDH_QA_EVIDENCE','reports/evidence/phase-01fb4'));OUT.mkdir(parents=True,exist_ok=True);qa.EVIDENCE=OUT

def fixtures(page):
    page.evaluate('''()=>{const r=[{id:'ops-1',reference:'DEMO-101',name:'Demo ops guest',phone:'9000000000',type:'Tour Package',status:'Confirmed',total:15000.01,paid:1000.02,adults:2,kids:0,consultant:'Demo consultant',start:'2026-12-01',end:'2026-12-04',pickup:'Demo Airport',drop:'Demo Station',follow:'2026-12-02',reminder:'2026-12-03',paymentDue:'2026-12-05',advanced:{version:2,scalars:{pickupTime:'08:00',followStaff:'Demo staff',reminderTime:'09:00'},hotel:[{id:'h1',property:'Demo lodge',checkin:'2026-12-01',checkout:'2026-12-03',status:'confirmed',supplierCost:'99999'},{id:'h2',property:'Cancelled lodge',checkin:'2026-12-01',checkout:'2026-12-03',status:'cancelled'}],cab:[{id:'c1',category:'Sedan',vehicle:'Demo car',driver:'Demo driver',driverMobile:'PRIVATE PHONE',start:'2026-12-01T21:00',end:'2026-12-02T00:00',status:'confirmed'}],activity:[{id:'a1',name:'Demo walk',date:'2026-12-02T10:30'}],itinerary:[{id:'d1',date:'2026-12-02',title:'Demo day',internal:'PRIVATE INTERNAL',stops:[{id:'s1',name:'Demo place',time:'11:00'}]}]}},{id:'ops-2',reference:'DEMO-102',name:'Demo unpaid guest',phone:'9000000001',type:'Hotel Only',status:'Inquiry',total:1000,paid:0,adults:1,kids:0,hotel:'Demo property',checkin:'2026-12-06',checkout:'2026-12-07'}];localStorage.setItem('mdh-demo-v1',JSON.stringify(r))}''')
    page.reload()

def jump(page,d='2026-12-01'):
    page.locator('[data-ops-anchor]').fill(d)
    page.locator('[data-ops-anchor]').dispatch_event('change')

def calendar(page):
    fixtures(page);qa.nav(page,'Calendar');jump(page)
    expect(page.locator('.ops-events').first).to_contain_text('Demo lodge')
    expect(page.locator('.ops-events').first).not_to_contain_text('Cancelled lodge')
    expect(page.locator('.ops-calendar')).not_to_contain_text('PRIVATE')
    expect(page.locator('.ops-calendar')).not_to_contain_text('99999')
    expect(page.locator('.ops-events').nth(1)).to_contain_text('Demo unpaid guest')
    event_type = page.get_by_role("combobox", name="Event type", exact=True)
    event_type.focus()
    page.keyboard.press("ArrowDown")
    expect(event_type).to_have_value("trip")
    event_type.select_option("hotel-in")
    expect(page.locator(".ops-events").first.locator("article")).to_have_count(2)
    page.locator('[data-ops-filter=history]').check();expect(page.locator('.ops-events').first.locator('article')).to_have_count(3)
    page.locator('[data-ops-clear]').click();page.locator('[data-ops-view=Week]').click();expect(page.locator('.ops-calendar h2')).to_have_text('2026-11-30 to 2026-12-06')
    page.locator('[data-ops-day="2026-12-02"]').click();expect(page.locator('.ops-calendar h2')).to_have_text('2026-12-02')
    expect(page.locator('.ops-events').first.locator('[data-ops-kind=transport]')).to_have_count(0)
    page.locator('[data-ops-view=Agenda]').click();expect(page.locator('.ops-events').first.locator('[data-ops-kind=transport]')).to_have_count(1)
    page.locator('[data-ops-from]').fill('2026-12-01');page.locator('[data-ops-to]').fill('2026-12-04');page.locator('[data-ops-range]').click();expect(page.locator('.ops-calendar h2')).to_have_text('2026-12-01 to 2026-12-04')
    page.locator('[data-ops-to]').fill('2026-11-30');page.locator('[data-ops-range]').click();expect(page.locator('.ops-calendar [role=alert]')).to_contain_text('chronological order')
    page.locator('.ops-events').first.locator('[data-ops-kind=hotel-in]').first.locator('button').click();expect(page.locator('#booking')).to_be_visible();qa.button(page,'Cancel').click();expect(page.locator('[data-ops-view=Agenda]')).to_have_attribute('aria-pressed','true')

def followups(page):
    fixtures(page);qa.nav(page,'Follow-ups');expect(page.locator('.ops-queue')).to_contain_text('Demo unpaid guest')
    page.locator('[data-ops-queue=Unscheduled]').click();expect(page.locator('.ops-queue .ops-events').first.locator('article')).to_have_count(1)
    page.locator('[data-ops-queue=Open]').click();page.locator('.ops-queue [data-ops-kind=follow] button').click();f=page.locator('#booking');f.locator('[name=follow]').evaluate('(e)=>e.closest("details").open=true');f.locator('[name=followState]').select_option('Snoozed');f.locator('[name=followSnooze]').fill('2026-12-07');f.locator('[name=paymentDue]').fill('2026-12-09')
    # Use an inquiry status to avoid fixture-only confirmation requirements unrelated to this test.
    f.locator('[name=status]').select_option('Inquiry');qa.button(page,'Save booking').click();expect(page.locator('.ops-queue')).to_be_visible();expect(page.locator('.ops-queue [data-ops-kind=follow]')).to_contain_text('2026-12-07');expect(page.locator('.ops-queue [data-ops-kind=payment]').filter(has_text='Demo ops guest')).to_contain_text('2026-12-09')
    r=page.evaluate("JSON.parse(localStorage.getItem('mdh-demo-v1')).find(r=>r.id==='ops-1')");assert r['total']==15000.01 and r['paid']==1000.02 and r['follow']=='2026-12-02'
    page.reload();qa.nav(page,'Follow-ups');expect(page.locator('.ops-queue [data-ops-kind=follow]')).to_contain_text('Snoozed');page.locator('.ops-queue [data-ops-kind=follow] button').click();f=page.locator('#booking');f.locator('[name=follow]').evaluate('(e)=>e.closest("details").open=true');f.locator('[name=followState]').select_option('Completed');qa.button(page,'Save booking').click();expect(page.locator('.ops-queue [data-ops-kind=follow]')).to_have_count(0);page.locator('[data-ops-queue=History]').click();expect(page.locator('.ops-queue [data-ops-kind=follow]')).to_contain_text('Completed')

def cross_tab_and_return(page):
    fixtures(page)
    qa.nav(page,"Calendar")
    jump(page)
    page.locator("[data-ops-view=Agenda]").click()
    page.locator("[data-ops-from]").fill("2026-12-01")
    page.locator("[data-ops-to]").fill("2026-12-04")
    page.locator("[data-ops-range]").click()
    page.locator("[data-ops-filter=staff]").select_option("Demo staff")
    page.locator("[data-ops-filter=type]").select_option("Tour Package")
    page.locator("[data-ops-filter=status]").select_option("Confirmed")
    page.locator("[data-ops-filter=query]").fill("DEMO-101")
    events = page.locator(".ops-events").first
    expect(events.locator("article")).to_have_count(1)
    assert "Customer follow-up" in events.inner_text()
    other = page.context.new_page()
    other.goto(qa.URL)
    other.evaluate("""() => {
      const records = JSON.parse(localStorage.getItem('mdh-demo-v1'));
      records[0].follow = '2026-12-03';
      localStorage.setItem('mdh-demo-v1', JSON.stringify(records));
    }""")
    expect(events.locator("article")).to_contain_text("2026-12-03")
    events.locator("button").click()
    qa.field(page,"notes").fill("Synthetic unsaved user text")
    other.evaluate("""() => {
      const records = JSON.parse(localStorage.getItem('mdh-demo-v1'));
      records[0].follow = '2026-12-04';
      localStorage.setItem('mdh-demo-v1', JSON.stringify(records));
    }""")
    expect(qa.field(page,"notes")).to_have_value("Synthetic unsaved user text")
    page.once("dialog",lambda dialog:dialog.dismiss())
    qa.button(page,"Cancel").click()
    expect(qa.field(page,"notes")).to_have_value("Synthetic unsaved user text")
    page.once("dialog",lambda dialog:dialog.accept())
    qa.button(page,"Cancel").click()
    expect(page.locator("[data-ops-view=Agenda]")).to_have_attribute("aria-pressed","true")
    expect(page.locator(".ops-calendar h2")).to_have_text("2026-12-01 to 2026-12-04")
    expect(page.locator("[data-ops-filter=staff]")).to_have_value("Demo staff")
    expect(events.locator("article")).to_contain_text("2026-12-04")
    other.close()


def lifecycle_and_storage(page):
    from datetime import datetime, timezone
    page.clock.set_fixed_time(datetime(2026,12,8,5,0,tzinfo=timezone.utc))
    fixtures(page)
    page.evaluate("""() => {
      const rows = JSON.parse(localStorage.getItem('mdh-demo-v1'));
      const first = rows[0], credit = rows[1];
      first.customerId = 'synthetic-customer';
      first.status = 'Inquiry';
      first.mode = 'Itemized';
      first.advanced.useCharges = true;
      first.advanced.charges = [{id:'line1',type:'Hotel',service:'hotel',allocationId:'h1',description:'Agreed stay',quantity:'1',unitPrice:'15000.01'}];
      first.advanced.hotel[0].hotelRateSnapshot = {effectivePaise:9999900,nights:[]};
      first.advanced.cab[0].transportCost = '123.45';
      first.advanced.cab[0].transportCostReason = 'PRIVATE ESTIMATE';
      first.advanced.cab[0].transportCostDecision = {
        paise:12345, reason:'PRIVATE ESTIMATE', projection:MDHTransport.projection(first.advanced.cab[0]),
      };
      first.advanced.packageSnapshot = {id:'p1',version:2,days:[]};
      credit.paid = 1500;
      credit.paymentDue = '2026-12-05';
      credit.followState = 'Pending';
      credit.advanced = {scalars:{followNote:'PRIVATE FOLLOW NOTE'}};
      localStorage.setItem('mdh-demo-v1',JSON.stringify(rows));
    }""")
    page.reload()
    before=page.evaluate("JSON.parse(localStorage.getItem('mdh-demo-v1'))[0]")
    qa.nav(page,"Follow-ups")
    queue=page.locator(".ops-queue")
    queue.locator("[data-ops-queue=Overdue]").click()
    expect(queue.locator("[data-ops-kind=payment]")).to_have_count(1)
    expect(queue.locator("[data-ops-kind=payment]")).to_contain_text("₹13,999.99")
    expect(queue).not_to_contain_text("99999")
    expect(queue).not_to_contain_text("PRIVATE")
    queue.locator("[data-ops-queue=Unscheduled]").click()
    expect(queue.locator("[data-ops-kind=follow]")).to_have_count(1)
    expect(queue.locator("[data-ops-kind=payment]")).to_have_count(0)
    queue.locator("[data-ops-queue=Open]").click()
    queue.locator("[data-ops-kind=follow]").filter(has_text="Demo ops guest").locator("button").click()
    form=page.locator("#booking")
    form.locator("[name=followState]").select_option("Cancelled")
    page.evaluate("""() => {
      const old=Storage.prototype.setItem;
      window.restoreOpsWrite=()=>{Storage.prototype.setItem=old};
      Storage.prototype.setItem=function(k,v){
        if(k==='mdh-demo-v1') throw new DOMException('Synthetic quota','QuotaExceededError');
        return old.call(this,k,v);
      };
    }""")
    qa.button(page,"Save booking").click()
    expect(page.locator("#form-feedback")).to_contain_text("Changes are still open")
    expect(form.locator("[name=followState]")).to_have_value("Cancelled")
    assert page.evaluate("JSON.parse(localStorage.getItem('mdh-demo-v1'))[0]") == before
    page.evaluate("restoreOpsWrite()")
    qa.button(page,"Save booking").click()
    expect(queue).to_be_visible()
    queue.locator("[data-ops-queue=History]").click()
    expect(queue.locator("[data-ops-kind=follow]")).to_contain_text("Cancelled")
    expect(queue.locator("[data-ops-kind=payment]")).to_contain_text("Credit ₹500.00")
    after=page.evaluate("JSON.parse(localStorage.getItem('mdh-demo-v1'))[0]")
    for key in ("id","reference","customerId","total","paid","follow","paymentDue"):
        assert before[key] == after[key], key
    for key in ("hotelRateSnapshot",):
        assert before["advanced"]["hotel"][0][key] == after["advanced"]["hotel"][0][key]
    assert after["advanced"]["hotel"][0]["supplierCost"] == "99999"
    assert after["advanced"]["cab"][0]["transportCost"] == "123.45"
    assert before["advanced"]["cab"][0]["transportCostDecision"] == after["advanced"]["cab"][0]["transportCostDecision"]
    assert before["advanced"]["packageSnapshot"] == after["advanced"]["packageSnapshot"]
    assert before["advanced"]["charges"][0]["id"] == after["advanced"]["charges"][0]["id"]
    assert before["advanced"]["charges"][0]["unitPrice"] == after["advanced"]["charges"][0]["unitPrice"]
    qa.nav(page,"Bookings")
    qa.rows(page).filter(has_text="Demo ops guest").get_by_role("button",name="Details",exact=True).click()
    qa.button(page,"Branded itinerary preview").click()
    for token in ("PRIVATE","99999","123.45","Cancelled lodge"):
        expect(page.locator(".pkg-document")).not_to_contain_text(token)


def responsive(page,width):
    fixtures(page);qa.nav(page,'Calendar');jump(page)
    assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
    if width<=800: assert page.locator('.ops-day').first.evaluate('e=>e.getBoundingClientRect().height')>=44
    page.screenshot(path=OUT/f'calendar-{width}.png',animations='disabled');qa.nav(page,'Follow-ups');assert page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
    page.screenshot(path=OUT/f'followups-{width}.png',animations='disabled')

if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(channel=os.getenv('MDH_BROWSER_CHANNEL','msedge'));qa.case(b,'Calendar sources, filters, dates and navigation',calendar,1440);qa.case(b,'Follow-up lifecycle and explicit payment date',followups,1440)
        for w in (360,390,768,1024,1366,1440):qa.case(b,f'Operations responsive {w}',lambda page,w=w:responsive(page,w),w)
        qa.case(b,"Cross-tab refresh and safe return",cross_tab_and_return,1440)
        qa.case(b,"Task history, financial privacy and storage retry",lifecycle_and_storage,1440)
        b.close()
        chrome=p.chromium.launch(channel="chrome")
        qa.case(chrome,"Chrome mobile calendar and queue",lambda page:responsive(page,390),390)
        chrome.close()
    (OUT/'phase01fb4-results.json').write_text(json.dumps(qa.RESULTS,indent=2),encoding='utf-8');raise SystemExit(any(x['status']!='PASS' for x in qa.RESULTS))

"""Phase 01E acceptance scenarios. Uses disposable browser contexts and synthetic data."""
from pathlib import Path
import json
import os
import browser_qa as qa
from playwright.sync_api import expect, sync_playwright
from phase01d_qa import fixture, load, saved, record_row

OUT = Path(os.getenv('MDH_QA_EVIDENCE', 'reports/evidence/phase-01e'))
OUT.mkdir(parents=True, exist_ok=True)
qa.EVIDENCE = OUT

def rows(page, kind):
    return page.locator(f'[data-advanced-kind="{kind}"]')

def input_field(row, name):
    return row.locator(f'[data-advanced-field="{name}"]').first

def fill(row, **data):
    for key, value in data.items():
        field=input_field(row,key)
        if field.evaluate('(e)=>e.tagName')=='SELECT':
            field.select_option(value)
        else:
            field.fill(value)

def add(page, kind):
    page.locator(f'[data-add-advanced="{kind}"]').click()
    return rows(page,kind).last

def opened(page, name, kind):
    qa.new(page)
    qa.identity(page,name)
    qa.field(page,'type').select_option(kind)

def review(page):
    page.locator('#advanced-review-button').click()
    return page.locator('#advanced-review')

def action(row, title):
    row.get_by_role('button',name=title,exact=True).click()

def migration(page):
    old=fixture('DEMO-legacy-01e','Synthetic v1 migration','Hotel Only',reference='DEMO-061', hotel='Legacy property',
        checkin='2026-12-07', checkout='2026-12-09', rooms=2, meal='Breakfast', total=300, paid=50.01, ages='6, , 8', kids=3,
        services=['hotel'], privateUnknown='keep',
        advanced={'version':1,'scalars':{'supplierCost':'701.23','hotelDestination':'Synthetic Hill'},
                  'hotel':[{'id':'stable-existing-hotel','property':'Extra legacy property','checkin':'2026-12-09','checkout':'2026-12-11','rooms':1,'unknownField':'kept'},
                           None], 'cab':[{'id':'hidden-vehicle','category':'Sedan'}]})
    load(page,[old])
    qa.nav(page,'Bookings')
    qa.open_booking(page,old['name'])
    expect(input_field(rows(page,'hotel').first,'supplierCost')).to_have_value('701.23')
    expect(page.locator('[data-child-age="0"]')).to_have_value('6')
    expect(page.locator('[data-child-age="1"]')).to_have_value('')
    expect(page.locator('[data-child-age="2"]')).to_have_value('8')
    before=rows(page,'hotel').first.get_attribute('data-row-id')
    action(rows(page,'hotel').nth(1),'Move up')
    qa.save(page)
    result=saved(page)[0]
    assert (result['id'],result['reference'],result['paid'],result['total'],result['privateUnknown'])==(old['id'],old['reference'],50.01,300,'keep')
    assert result['hotel']=='Extra legacy property'
    assert result['advanced']['version']==2 and result['advanced']['hotel'][0]['unknownField']=='kept'
    assert [r['id'] for r in result['advanced']['hotel']]==['stable-existing-hotel',before]
    assert result['advanced']['cab'][0]['id']=='hidden-vehicle'
    page.reload()
    qa.nav(page,'Bookings')
    qa.open_booking(page,old['name'])
    page.once('dialog',lambda d:d.accept())
    action(rows(page,'hotel').first,'Remove')
    qa.save(page)
    assert [r['id'] for r in saved(page)[0]['advanced']['hotel']]==[before]
    assert saved(page)[0]['hotel']=='Legacy property'

def charges(page):
    opened(page,'Synthetic linked pricing','Full Kerala Package')
    qa.field(page,'start').fill('2026-12-07')
    qa.field(page,'end').fill('2026-12-09')
    fill(rows(page,'hotel').first,property='Synthetic stay',checkin='2026-12-07',checkout='2026-12-09',rooms='1',supplierCost='7781.91')
    fill(rows(page,'activity').first,name='Synthetic visit',date='2026-12-08T08:30',participants='2')
    hotel=rows(page,'hotel').first.get_attribute('data-row-id')
    activity=rows(page,'activity').first.get_attribute('data-row-id')
    page.locator('#use-charge-lines').check()
    fill(add(page,'charges'),type='Package',description='Agreed package',quantity='1',unitPrice='100.01')
    fill(add(page,'charges'),type='Package Add-on',description='Active hotel add-on',quantity='2',unitPrice='0.33',service='hotel',allocationId=hotel)
    fill(add(page,'charges'),type='Package Add-on',description='Activity extra',quantity='1',unitPrice='19.56',service='activity',allocationId=activity)
    qa.field(page,'paid').fill('110.25')
    page.locator('#advanced-discount').fill('0.02')
    page.locator('[data-service=activity]').uncheck()
    expect(qa.field(page,'total')).to_have_value('100.65')
    expect(page.locator('#balance')).to_have_text('Credit ₹9.60')
    summary=review(page)
    expect(summary).to_contain_text('Active hotel add-on')
    for private in ('Activity extra','7,781.91','7781.91'):
        assert private not in summary.inner_text()
    duplicate=add(page,'charges')
    fill(duplicate,type='Package Add-on',description='Duplicate hotel charge',quantity='1',unitPrice='50.00',service='hotel',allocationId=hotel)
    expect(qa.field(page,'total')).to_have_value('100.65')
    qa.button(page,'Save booking').click()
    expect(input_field(duplicate,'allocationId')).to_be_focused()
    expect(page.locator('#form-feedback')).to_contain_text('only once')
    page.once('dialog',lambda d:d.accept())
    action(duplicate,'Remove')
    duplicate=add(page,'charges')
    fill(duplicate,type='Package',description='Duplicate package',quantity='1',unitPrice='120.00')
    expect(qa.field(page,'total')).to_have_value('100.65')
    qa.button(page,'Save booking').click()
    expect(page.locator('#form-feedback')).to_contain_text('Only one primary Package')
    page.once('dialog',lambda d:d.accept())
    action(duplicate,'Remove')
    fill(rows(page,'hotel').first,includedInPackage='Yes')
    expect(qa.field(page,'total')).to_have_value('99.99')
    qa.button(page,'Save booking').click()
    expect(page.locator('#form-feedback')).to_contain_text('already included')
    fill(rows(page,'hotel').first,includedInPackage='No')
    qa.save(page)
    rec=next(r for r in saved(page) if r['name']=='Synthetic linked pricing')
    assert rec['total']==100.65 and rec['paid']==110.25
    assert rec['advanced']['charges'][1]['allocationId']==hotel
    assert rec['advanced']['activity'][0]['id']==activity and 'activity' not in rec['services']

def customer_passengers(page):
    load(page,[fixture('c-a','Synthetic Prior Customer',phone='70000 00991',email='traveller@example.invalid'),
               fixture('c-b','Synthetic Prior Customer',phone='7000000991')])
    opened(page,'Unselected customer','Custom Package')
    qa.field(page,'phone').fill('7000000991')
    expect(page.locator('[data-select-customer]')).to_have_count(1)
    expect(qa.field(page,'name')).to_have_value('Unselected customer')
    page.locator('[data-select-customer]').click()
    expect(qa.field(page,'name')).to_have_value('Synthetic Prior Customer')
    expect(qa.field(page,'email')).to_have_value('traveller@example.invalid')
    qa.field(page,'kids').fill('2')
    child=page.locator('[data-child-age="0"]')
    child.fill('8')
    qa.field(page,'start').fill('2026-12-01')
    qa.field(page,'end').fill('2026-12-04')
    expect(page.locator('#travel-days')).to_contain_text('4')
    qa.field(page,'travelDaysOverride').fill('5')
    qa.field(page,'reminderTime').fill('10:30')
    qa.field(page,'reminderStaff').fill('Demo staff')
    qa.field(page,'reminderOffset').select_option('1 hour before')
    booking=review(page)
    expect(booking).to_contain_text('Travel days: 5')
    expect(booking).to_contain_text('4 (2 adults, 2 children)')
    child.fill('-5')
    qa.button(page,'Save booking').click()
    expect(child).to_be_focused()
    expect(child).to_have_attribute('aria-invalid','true')
    child.fill('8')
    qa.save(page)
    rec=saved(page)[2]
    assert rec['customerId']=='customer:c-a'
    assert rec['advanced']['childAges'][0]=='8'
    assert rec['advanced']['scalars']['reminderOffset']=='1 hour before'
    assert rec['advanced']['scalars']['reminderTime']=='10:30'
    qa.nav(page,'Customers')
    expect(page.locator('.customer-card').filter(has_text='Synthetic Prior Customer').get_by_role('button',name='View booking')).to_have_count(3)

def itinerary_and_legs(page):
    opened(page,'Synthetic timed trip','Tour Package')
    qa.field(page,'start').fill('2026-12-07')
    qa.field(page,'end').fill('2026-12-09')
    trip=rows(page,'cab').first
    fill(trip,category='Sedan',fleet='Trial Sedan',driverChoice='Demo Driver A',start='2026-12-07T10:00',end='2026-12-07T11:00')
    expect(input_field(trip,'registration')).to_have_value('DEMO-VEH-01')
    expect(input_field(trip,'driverMobile')).to_have_attribute('readonly','')
    second=add(page,'cab')
    fill(second,category='Innova',start='2026-12-08T10:00',end='2026-12-08T11:00')
    leg_id=second.get_attribute('data-row-id')
    action(second,'Move up')
    day=add(page,'itinerary')
    fill(day,date='2026-12-10',title='Synthetic extended day',description='<b>Synthetic description</b>',internal='PRIVATE-ITINERARY')
    action(day,'+ Add stop')
    fill(rows(page,'stop').first,name='First stop')
    action(day,'+ Add stop')
    fill(rows(page,'stop').last,name='Second stop')
    stop_id=rows(page,'stop').last.get_attribute('data-row-id')
    action(rows(page,'stop').last,'Move up')
    qa.field(page,'status').select_option('Confirmed')
    qa.button(page,'Save booking').click()
    expect(input_field(day,'overrideReason')).to_be_focused()
    fill(day,overrideReason='Synthetic late transfer')
    summary=review(page)
    expect(summary).to_contain_text('<b>Synthetic description</b>')
    assert '<b>Synthetic description</b>' not in summary.inner_html() and 'PRIVATE-ITINERARY' not in summary.inner_text()
    summary.screenshot(path=OUT/'desktop-review.png',animations='disabled')
    qa.save(page)
    saved_record=saved(page)[-1]['advanced']
    assert saved_record['cab'][0]['id']==leg_id and saved_record['itinerary'][0]['stops'][0]['id']==stop_id
    qa.open_booking(page,'Synthetic timed trip')
    page.once('dialog',lambda d:d.accept())
    action(rows(page,'stop').last,'Remove')
    qa.button(page,'Save draft').click()
    expect(page.get_by_role('heading',name='Bookings',exact=True)).to_be_visible()
    page.reload()
    qa.nav(page,'Bookings')
    qa.open_booking(page,'Synthetic timed trip')
    expect(rows(page,'stop')).to_have_count(1)
    expect(qa.field(page,'status')).to_have_value('Draft')

def responsive(page):
    opened(page,'Synthetic responsive booking','Hotel Only')
    fill(rows(page,'hotel').first,property='Synthetic mobile hotel',checkin='2026-12-08',checkout='2026-12-10',rooms='1')
    fill(add(page,'hotel'),property='Synthetic overnight',checkin='2026-12-10',checkout='2026-12-11',rooms='1')
    expect(rows(page,'hotel').first.get_by_role('button',name='Move up')).to_be_disabled()
    expect(rows(page,'hotel').last.get_by_role('button',name='Move down')).to_be_disabled()
    for width in (360,390,768,1024,1366,1440):
        page.set_viewport_size(dict(width=width,height=900))
        rows(page,'hotel').first.scroll_into_view_if_needed()
        assert page.evaluate("""() => {
            return document.documentElement.scrollWidth === innerWidth &&
             [...document.querySelectorAll('#hotel .advanced-row')].every(row=>row.getBoundingClientRect().right<=innerWidth);
        }"""),width
        for action_button in rows(page,'hotel').last.get_by_role('button').all():
            if width<=800: assert action_button.bounding_box()['height']>=44,width
        if width==390:
            rows(page,'hotel').first.evaluate("el => {el.scrollIntoView({block:'start'}); window.scrollBy(0,-84);}")
            page.screenshot(path=OUT/'mobile-allocations.png',animations='disabled')
        if width==1440: page.screenshot(path=OUT/'desktop-allocations.png',animations='disabled')

CHECKS = [
 ('Legacy scalar + v1 migration, stable reorder/removal and old paid amount',migration),
 ('Linked charge deduplication, package inclusion and hidden services',charges),
 ('Explicit customer selection, child ages and edited travel days',customer_passengers),
 ('Fleet fixture, leg/stop order, date exception, review privacy and draft reload',itinerary_and_legs),
 ('Repeatable fields and touch targets at all six widths',responsive),
]
if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='msedge')
        print('Edge Chromium '+browser.version,flush=True)
        for label,test in CHECKS:
            qa.case(browser,label,test,1440)
        browser.close()
    (OUT/'focused-results.json').write_text(json.dumps(qa.RESULTS,indent=2,ensure_ascii=False),encoding='utf8')
    raise SystemExit(any(result['status']!='PASS' for result in qa.RESULTS))

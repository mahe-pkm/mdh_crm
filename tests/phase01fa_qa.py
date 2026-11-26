"""Focused Phase 01F-A browser acceptance, using the existing isolated QA harness."""
import json, os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
import browser_qa as qa
OUT=Path(os.getenv('MDH_QA_EVIDENCE','reports/evidence/phase-01fa'))
OUT.mkdir(parents=True,exist_ok=True)
qa.EVIDENCE=OUT

def fixture(i, **overrides):
    return dict(id=f'LOCAL-{i}',reference=f'DEMO-{i:03}',name=f'Synthetic Guest {i:02}',phone=f'900000{i:04}',type='Cab Only',status='Inquiry',adults=2,kids=1,total=100.01,paid=20.02,start='2026-12-02',end='2026-12-04',bookingDate='2026-11-26',source='Website',consultant='Demo Consultant') | overrides

def load(page, rows):
    page.evaluate('(rows)=>localStorage.setItem("mdh-demo-v1",JSON.stringify(rows))',rows)
    page.reload()

def register(page):
    qa.nav(page,'Bookings')
    page.locator('#reg-advanced summary').click()

def filters(page):
    load(page,[fixture(1,email='sample@example.invalid'),fixture(2,source='Phone',consultant='Other',total=5,paid=6),fixture(3,bookingDate='',start='',end=''),fixture(4,source='',consultant='',total=2,paid=2)])
    register(page)
    page.locator('#search').fill('sample@example.invalid')
    expect(qa.rows(page)).to_have_count(1)
    page.locator('#search').fill('')
    page.locator('#reg-source').select_option('Website')
    page.locator('#reg-consultant').select_option('Demo Consultant')
    page.locator('#reg-payment').select_option('due')
    page.locator('#reg-travel-from').fill('2026-12-04')
    page.locator('#reg-travel-to').fill('2026-12-04')
    page.locator('#reg-booked-from').fill('2026-11-26')
    expect(qa.rows(page)).to_have_count(1)
    assert [r['id'] for r in qa.csv_rows(page,'Export CSV')]==['LOCAL-1']
    page.locator('#reg-travel-to').fill('2026-12-03')
    expect(page.locator('#reg-filter-error')).to_be_visible()
    assert qa.csv_rows(page,'Export CSV')==[]
    qa.button(page,'Clear all filters').click()
    expect(qa.rows(page)).to_have_count(4)
    page.locator('#reg-payment').select_option('credit')
    rows=qa.csv_rows(page,'Export CSV');assert len(rows)==1 and rows[0]['id']=='LOCAL-2' and rows[0]['balance']=='-1.00'
    assert 'email' not in rows[0] and 'phone' not in rows[0]

def pagination(page):
    load(page,[fixture(i) for i in range(1,24)])
    qa.nav(page,'Bookings')
    page.locator('#reg-page-size').select_option('10')
    expect(qa.rows(page)).to_have_count(10)
    qa.button(page,'Next').click();expect(qa.rows(page).first).to_contain_text('DEMO-011')
    assert len(qa.csv_rows(page,'Export CSV'))==23
    qa.rows(page).first.get_by_role('button',name='Details').click()
    expect(page.get_by_role('heading',name='Booking DEMO-011',exact=True)).to_be_visible()
    qa.button(page,'Back to list').click();expect(qa.rows(page).first).to_contain_text('DEMO-011')
    page.locator('#reg-page-size').select_option('25');expect(qa.rows(page)).to_have_count(23)
    page.locator('#search').fill('Guest 23');expect(qa.rows(page)).to_have_count(1)
    assert qa.csv_rows(page,'Export CSV')[0]['reference']=='DEMO-023'

def detail_privacy(page):
    r=fixture(1,type='Hotel Only',services=['hotel'],internal='PRIVATE INTERNAL NOTE',advanced={'version':2,'hotel':[{'id':'h1','property':'Synthetic <b>Stay</b>','checkin':'2026-12-02','checkout':'2026-12-04','supplierCost':'99887.66','notes':'PRIVATE SUPPLIER NOTE'}],'cab':[{'id':'v1','category':'HIDDEN VEHICLE'}]})
    load(page,[r]);qa.nav(page,'Bookings');qa.button(page,'Details').click()
    body=page.locator('#view');expect(body).to_contain_text('Synthetic <b>Stay</b>');expect(body).not_to_contain_text('PRIVATE INTERNAL NOTE');expect(body).not_to_contain_text('99887.66');expect(body).not_to_contain_text('PRIVATE SUPPLIER NOTE');expect(body).not_to_contain_text('HIDDEN VEHICLE');expect(body).to_contain_text('₹79.99')
    assert page.evaluate('JSON.parse(localStorage.getItem("mdh-demo-v1"))[0].advanced.hotel[0].id')=='h1'
    page.screenshot(path=OUT/'booking-detail.png')
    qa.button(page,'Edit booking').click();expect(page.get_by_role('heading',name='Edit DEMO-001')).to_be_visible()

def customer(page):
    load(page,[fixture(1,name='Synthetic Same',phone='9000000000',customerId='customer:one',email='one@example.invalid',total=10.01,paid=2),fixture(2,name='Synthetic Same',phone='9000000001',customerId='customer:one',total=5,paid=6),fixture(3,name='Synthetic Separate',phone='9000000000',customerId='customer:two')]);qa.nav(page,'Customers')
    page.locator('#crm-customer-search').fill('one@example.invalid');expect(page.locator('.customer-card')).to_have_count(1)
    qa.button(page,'Customer profile').click();expect(page.locator('#view')).to_contain_text('9000000001');expect(page.locator('#view')).not_to_contain_text('Synthetic Separate');expect(page.locator('.crm-history li')).to_have_count(2);expect(page.locator('#view')).to_contain_text('₹8.01');expect(page.locator('#view')).to_contain_text('₹1.00')
    page.screenshot(path=OUT/'customer-profile.png');qa.button(page,'Back to list').click();expect(page.locator('#crm-customer-search')).to_have_value('one@example.invalid')

def metadata(page):
    load(page,[fixture(1,bookingDate='')]);qa.nav(page,'Bookings');qa.open_booking(page,'Synthetic Guest 01');qa.field(page,'notes').fill('Edited legacy');qa.save(page)
    assert page.evaluate('JSON.parse(localStorage.getItem("mdh-demo-v1"))[0].bookingDate')==''
    qa.new(page);qa.identity(page,'Synthetic New');qa.save(page)
    assert page.evaluate('JSON.parse(localStorage.getItem("mdh-demo-v1")).find(r=>r.name==="Synthetic New").bookingDate===today()')

def responsive(page,width):
    qa.nav(page,'Bookings');page.locator('#reg-advanced summary').click()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
    if width>=1366:
        region=page.get_by_role('region',name='Booking table');assert region.evaluate('n=>n.scrollWidth<=n.clientWidth'),width
    control = page.locator('#reg-payment')
    target=44 if width<=800 else 38
    assert control.bounding_box()['height']==target,width
    assert control.evaluate("el=>getComputedStyle(el).appearance")=='none'
    control.focus()
    assert control.evaluate("el=>parseFloat(getComputedStyle(el).outlineWidth)>0")
    page.screenshot(path=OUT/f'register-{width}.png',animations='disabled')
    page.locator('[data-crm-action="detail"]').first.click();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
    qa.nav(page,'Customers')
    page.locator('[data-crm-action="customer"]').first.click();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width


def legacy_identity(page):
    load(page,[
        fixture(1,name='Synthetic Anchor',phone='90000 02001',total=10.01,paid=2,follow='2026-12-08'),
        fixture(2,name='Synthetic Anchor',phone='9000002001',customerId='customer:LOCAL-1',
                customerChoice='existing',total=5,paid=6,advanced={'scalars':{'roomPreferences':'Window only'}}),
        fixture(3,name='Synthetic Unconfirmed Match',phone='9000002001',email='private-match@example.invalid',total=91,paid=0),
        fixture(4,name='Synthetic Separate Identity',phone='9000002001',customerId='customer:other',total=88,paid=0),
    ])
    qa.nav(page,'Customers')
    search=page.locator('#crm-customer-search')
    search.fill('90000 02001')
    expect(page.locator('.customer-card').filter(has_text='Synthetic Anchor')).to_contain_text('Possible legacy phone matches')
    page.get_by_role('button',name='Customer profile · DEMO-001',exact=True).click()
    expect(page.locator('.crm-history li')).to_have_count(2)
    expect(page.locator('.crm-history')).not_to_contain_text('DEMO-003')
    expect(page.locator('#view')).not_to_contain_text('private-match@example.invalid')
    expect(page.locator('#view')).not_to_contain_text('DEMO-004')
    expect(page.locator('#view')).to_contain_text('₹8.01')
    expect(page.locator('#view')).to_contain_text('₹1.00')
    expect(page.locator('#view')).to_contain_text('Window only')
    expect(page.locator('#view')).to_contain_text('2026-12-08')
    qa.button(page,'View separate profile').click()
    expect(page.get_by_role('heading',name='Synthetic Unconfirmed Match',exact=True)).to_be_visible()
    expect(page.locator('.crm-history li')).to_have_count(1)
    expect(page.locator('.crm-history')).to_contain_text('DEMO-003')
    expect(page.locator('#view')).to_contain_text('₹91.00')
    qa.button(page,'Back to customer profile').click()
    expect(page.get_by_role('heading',name='Synthetic Anchor',exact=True)).to_be_visible()
    qa.button(page,'Back to list').click()
    expect(search).to_have_value('90000 02001')


def nested_navigation(page):
    data=[fixture(i,name='Synthetic Website '+str(i)) for i in range(1,23)]
    data += [fixture(23,name='Synthetic other source',source='Phone')]
    load(page,data)
    register(page)
    page.locator('#search').fill('Synthetic')
    page.locator('#reg-source').select_option('Website')
    page.locator('#reg-payment').select_option('due')
    page.locator('#reg-page-size').select_option('10')
    qa.button(page,'Next').click()
    expect(qa.rows(page).first).to_contain_text('DEMO-011')
    exported = qa.csv_rows(page,'Export CSV')
    assert len(exported)==22 and exported[0]['reference']=='DEMO-001' and exported[-1]['reference']=='DEMO-022'
    qa.rows(page).first.get_by_role('button',name='Details').click()
    qa.button(page,'Customer profile').click()
    qa.button(page,'Back to booking details').click()
    qa.button(page,'Back to list').click()
    expect(page.locator('#reg-source')).to_have_value('Website')
    expect(page.locator('#reg-payment')).to_have_value('due')
    expect(page.locator('#search')).to_have_value('Synthetic')
    expect(page.locator('#reg-page-size')).to_have_value('10')
    expect(qa.rows(page).first).to_contain_text('DEMO-011')
    qa.rows(page).first.get_by_role('button',name='Details').click()
    qa.button(page,'Edit booking').click()
    qa.field(page,'notes').fill('Unsaved synthetic change')
    page.once('dialog',lambda dialog:dialog.dismiss())
    qa.button(page,'Cancel').click()
    expect(qa.field(page,'notes')).to_have_value('Unsaved synthetic change')
    page.once('dialog',lambda dialog:dialog.accept())
    qa.button(page,'Cancel').click()
    expect(qa.rows(page).first).to_contain_text('DEMO-011')
    expect(page.locator('#reg-source')).to_have_value('Website')
    expect(page.locator('#reg-page-size')).to_have_value('10')
    qa.rows(page).first.get_by_role('button',name='Open',exact=True).click()
    qa.field(page,'notes').fill('Saved synthetic change')
    qa.save(page)
    expect(qa.rows(page).first).to_contain_text('DEMO-011')
    expect(page.locator('#reg-source')).to_have_value('Website')
    page.locator('#reg-booked-from').fill('2026-11-27')
    page.locator('#reg-booked-to').fill('2026-11-26')
    expect(page.locator('#reg-booked-to')).to_have_attribute('aria-invalid','true')
    page.locator('#reg-advanced summary').click()
    expect(page.locator('#reg-filter-error')).to_be_visible()
    qa.button(page,'Clear all filters').click()
    expect(page.locator('#search')).to_be_focused()
    expect(page.locator('#reg-filter-error')).to_be_hidden()


def csv_privacy(page):
    load(page,[fixture(1,name='=SUM(1,2)',source='@unsafe',consultant=' +sample',phone='9000000099',
                       email='private@example.invalid',internal='PRIVATE-CODE',notes='PRIVATE-NOT-EXPORTED',
                       total=5.05,paid=6.07,advanced={'hotel':[{'supplierCost':'99887.66'}]})])
    qa.nav(page,'Bookings')
    row=qa.csv_rows(page,'Export CSV')[0]
    assert set(row)=={'id','reference','name','type','start','end','total','paid','status','source','consultant','bookingDate','pax','balance'}
    assert (row['name'],row['source'],row['consultant'],row['balance'])==("'=SUM(1,2)","'@unsafe","' +sample","-1.02")
    assert all(mark not in str(row) for mark in ['private@example.invalid','9000000099','PRIVATE-CODE','PRIVATE-NOT-EXPORTED','99887.66'])


def structured_detail(page):
    data=fixture(1,type='Tour Package',services=['travel','cab','itinerary'],adults=3,kids=2,follow='2026-12-11',
        internal='PRIVATE-BOOKING',advanced={'version':2,'childAges':['8',''],
        'scalars':{'followTime':'14:30','followStaff':'Synthetic Staff','followNote':'PRIVATE-FOLLOW','roomPreferences':'Quiet room'},
        'cab':[{'id':'v1','category':'Sedan','driverMobile':'9912344321','notes':'PRIVATE-DRIVER'}],
        'itinerary':[{'id':'day-1','date':'2026-12-02','title':'Synthetic first day','internal':'PRIVATE-ITINERARY',
                      'stops':[{'id':'stop-1','name':'Synthetic first stop'},{'id':'stop-2','name':'Synthetic second stop'}]}]})
    load(page,[data])
    before=page.evaluate("localStorage.getItem('mdh-demo-v1')")
    qa.nav(page,'Bookings')
    qa.button(page,'Details').click()
    expect(page.locator('.crm-itinerary > li > ol > li')).to_have_text(['Synthetic first stop','Synthetic second stop'])
    expect(page.locator('#view')).to_contain_text('8, Unknown')
    expect(page.locator('#view')).to_contain_text('14:30')
    expect(page.locator('#view')).to_contain_text('Quiet room')
    assert 'PRIVATE-' not in page.locator('#view').inner_text()
    assert '9912344321' not in page.locator('#view').inner_text()
    qa.button(page,'Customer profile').click()
    assert 'PRIVATE-' not in page.locator('#view').inner_text()
    assert page.evaluate("localStorage.getItem('mdh-demo-v1')")==before


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=os.getenv('MDH_BROWSER_CHANNEL','msedge'))
        for name,fn in [('Combined filters and export',filters),('Pagination and return state',pagination),('Saved booking detail and privacy',detail_privacy),('Customer identity and profile summaries',customer),('New and legacy booking date metadata',metadata),('Legacy and explicit identity stay isolated',legacy_identity),('Nested navigation, filtered pages and editor return',nested_navigation),('CSV formula protection and exact signed credit',csv_privacy),('Structured read-only detail, follow-up and privacy',structured_detail)]:qa.case(browser,name,fn)
        for width in (360,390,768,1024,1366,1440):qa.case(browser,f'CRM responsive {width}',lambda p,w=width:responsive(p,w),width)
        browser.close()
    (OUT/'phase01fa-results.json').write_text(json.dumps(qa.RESULTS,indent=2,ensure_ascii=False),encoding='utf-8')
    raise SystemExit(any(r['status']!='PASS' for r in qa.RESULTS))

"""Focused candidate integration tests. Run against disposable browser contexts only."""
import os
from playwright.sync_api import sync_playwright, expect
URL=os.getenv('MDH_QA_URL','http://127.0.0.1:8180/prototype/')

def field(page,k): return page.locator(f'#booking [name="{k}"]')
def row(page,k,i=0): return page.locator(f'[data-advanced-kind="{k}"]').nth(i)
def fill(r, **kw):
    for k,v in kw.items():
        c=r.locator(f'[data-advanced-field="{k}"]').first
        if c.evaluate('(e)=>e.tagName')=='SELECT': c.select_option(v)
        else: c.fill(v)
def add(page,k): page.locator(f'[data-add-advanced="{k}"]').click()
def saved(page): return page.evaluate("JSON.parse(localStorage.getItem('mdh-demo-v1'))")
with sync_playwright() as p:
    b=p.chromium.launch(channel=os.getenv('MDH_BROWSER_CHANNEL','msedge'))
    ctx=b.new_context(viewport={'width':1440,'height':900});page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(URL);page.locator('header .btnx').last.click()
    field(page,'name').fill('Synthetic Phase 01E');field(page,'phone').fill('7000000098');field(page,'type').select_option('Full Kerala Package')
    field(page,'start').fill('2026-12-06');field(page,'end').fill('2026-12-10');field(page,'hotel').fill('Primary synthetic hotel');field(page,'checkin').fill('2026-12-06');field(page,'checkout').fill('2026-12-08');field(page,'rooms').fill('1')
    for name,ci,co in [('Second hotel','2026-12-08','2026-12-09'),('Third hotel','2026-12-09','2026-12-10')]:
        add(page,'hotel');fill(row(page,'hotel',page.locator('[data-advanced-kind="hotel"]').count()-1),property=name,checkin=ci,checkout=co,rooms='1',supplierCost='1234.56')
    hotel_ids=page.locator('[data-advanced-kind="hotel"]').evaluate_all('(els)=>els.map(e=>e.dataset.rowId)')
    row(page,'hotel',2).get_by_role('button',name='Move up').click();row(page,'hotel',1).get_by_role('button',name='Move up').click()
    add(page,'cab');fill(row(page,'cab',1),category='Sedan',start='2026-12-06T10:00',end='2026-12-06T12:00')
    add(page,'activity');fill(row(page,'activity',1),name='Synthetic walk',date='2026-12-07T10:00',participants='2')
    add(page,'itinerary');fill(row(page,'itinerary'),date='2026-12-06',title='Arrival',description='Guest-facing arrival',internal='PRIVATE-TEST')
    row(page,'itinerary').get_by_role('button',name='+ Add stop').click();fill(row(page,'stop'),name='Synthetic station',time='10:00')
    field(page,'mode').select_option('Package');page.locator('#use-charge-lines').check();add(page,'charges');fill(row(page,'charges'),type='Package',description='Agreed demo package',quantity='1',unitPrice='1000.01')
    add(page,'charges');fill(row(page,'charges',1),type='Package Add-on',description='Optional extra',quantity='2',unitPrice='0.13',service='activity')
    page.locator('#advanced-discount').fill('0.05');field(page,'paid').fill('1000.23');expect(page.locator('#balance')).to_have_text('Credit ₹0.01')
    page.locator('#advanced-review-button').click();expect(page.locator('#advanced-review')).to_contain_text('Synthetic station');assert 'PRIVATE-TEST' not in page.locator('#advanced-review').inner_text();assert '1,234.56' not in page.locator('#advanced-review').inner_text()
    field(page,'status').select_option('Confirmed');page.get_by_role('button',name='Save booking',exact=True).click();expect(page.get_by_role('heading',name='Bookings',exact=True)).to_be_visible()
    rec=next(r for r in saved(page) if r['name']=='Synthetic Phase 01E');assert rec['total']==1000.22 and rec['advanced']['hotel'][0]['id']==hotel_ids[2] and rec['advanced']['hotel'][1]['id']==hotel_ids[0] and rec['advanced']['hotel'][2]['id']==hotel_ids[1]
    page.reload();page.locator('#nav').get_by_role('button',name='Bookings').click();page.locator('tbody tr').filter(has_text='Synthetic Phase 01E').get_by_role('button',name='Open').click();expect(row(page,'hotel').locator('[data-advanced-field=property]')).to_have_value('Third hotel')
    # Invalid additional hotel date must block non-draft save; draft must remain possible.
    fill(row(page,'hotel',1),checkout='2026-12-01');page.get_by_role('button',name='Save booking',exact=True).click();expect(page.locator('#form-feedback')).to_contain_text('ordered dates');page.get_by_role('button',name='Save draft',exact=True).click();expect(page.get_by_role('heading',name='Bookings',exact=True)).to_be_visible()
    rec2=next(r for r in saved(page) if r['id']==rec['id']);assert rec2['status']=='Draft' and rec2['advanced']['hotel'][0]['id']==hotel_ids[2]
    assert not errors,errors
    print('PASS: repeatable rows, stable IDs, structured itinerary, charge math, review privacy, confirmation and draft persistence')
    ctx.close();b.close()

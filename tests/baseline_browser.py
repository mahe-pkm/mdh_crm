import csv, io, json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = 'http://127.0.0.1:8180/prototype/'
out = Path('reports/evidence')
out.mkdir(parents=True, exist_ok=True)
results = []
def check(case, defect, evidence):
    results.append({'case': case, 'status': 'FAIL' if defect else 'PASS', 'evidence': evidence})
def count(page):
    return page.locator('.tile').filter(has_text='Upcoming departures').locator('strong').inner_text()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='msedge')
    page = browser.new_page(viewport={'width':390,'height':844})
    page.on('dialog', lambda d: d.accept())
    page.goto(url)
    assert page.get_by_role('heading',name='Operations overview').is_visible()
    first = count(page)
    page.clock.set_fixed_time(1840924800000) # 2026-12-02 UTC
    page.reload()
    page.clock.set_fixed_time(1893456000000) # 2030-01-01 UTC
    page.reload()
    check('Dashboard date', count(page) == first, '2026 baseline upcoming '+first+'; 2030 upcoming '+count(page))
    page.get_by_role('button',name='Open navigation').click()
    aside_open = page.locator('#side').is_visible()
    page.locator('header button').last.evaluate('(button) => button.click()')
    check('Mobile menu after editor opens', aside_open and page.locator('#side').is_visible(), 'Sidebar still visible in booking editor after opening it from header')
    page.locator('#side').evaluate("s => s.classList.remove('open')")
    page.get_by_role('button',name='Save draft').click()
    page.locator('tr').last.get_by_role('button',name='Open').click()
    draft = page.locator('[name=status]').input_value()
    check('Draft reopening', draft == 'Inquiry', 'Reopened lifecycle selector: '+draft)
    page.locator('[name=type]').select_option('Hotel Only')
    page.locator('[name=hotel]').fill('Synthetic Alpine')
    page.locator('[name=type]').select_option('Cab Only')
    still_visible = page.locator('#hotel').is_visible()
    page.locator('[name=type]').select_option('Hotel Only')
    data = page.locator('[name=hotel]').input_value()
    check('Category visibility and retention', still_visible or data != 'Synthetic Alpine', f'Collapsed section itself visible: {still_visible}; field retained: {data}')
    page.locator('[name=name]').fill('   ')
    page.locator('[name=phone]').fill('   ')
    page.get_by_role('button',name='Save booking').click()
    check('Whitespace-only required values', page.locator('#booking').count() == 0, 'Whitespace-only fields were submitted')
    if page.locator('#booking').count(): page.get_by_role('button',name='Cancel').click()
    page.get_by_role('textbox',name='Search bookings').fill('DEMO-002')
    with page.expect_download() as download:
        page.get_by_role('button',name='Export CSV').click()
    contents = Path(download.value.path()).read_text(encoding='utf-8-sig')
    exported = list(csv.DictReader(io.StringIO(contents)))
    check('Filtered CSV', [r['id'] for r in exported] != ['DEMO-002'], f'{len(exported)} rows exported from one visible match')
    broken = browser.new_page()
    errors = []
    broken.on('pageerror',lambda e: errors.append(str(e)))
    broken.add_init_script("window.localStorage.setItem('mdh-demo-v1','malformed{');")
    broken.goto(url)
    check('Malformed storage', not broken.get_by_role('heading',name='Operations overview').is_visible(), '; '.join(errors))
    unsaved=browser.new_page()
    unsaved.goto(url)
    unsaved.get_by_role('button',name='New booking').click()
    unsaved.locator('[name=name]').fill('Unsaved baseline')
    unsaved.once('dialog',lambda d: d.dismiss())
    unsaved.get_by_role('button',name='Cancel').click()
    check('Dirty cancellation guard', unsaved.locator('#booking').count() == 0, 'Dismissing the dialog preserves the editor')
    credit=unsaved.locator('#balance')
    unsaved.locator('[name=total]').fill('0.10')
    unsaved.locator('[name=paid]').fill('0.30')
    form_text=credit.inner_text()
    check('Explicit credit presentation', 'credit' not in form_text.lower(), 'Balance output reads '+form_text)
    out.joinpath('baseline.json').write_text(json.dumps(results,indent=2,ensure_ascii=False),encoding='utf-8')
    for row in results:
        print(row)

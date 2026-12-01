"""Phase 01F-B3 candidate acceptance; actual browser execution required on workstation."""
import json, os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
import browser_qa as qa
from phase01e_qa import opened, rows, fill, add, review, saved
OUT=Path(os.getenv('MDH_QA_EVIDENCE','reports/evidence/phase-01fb3'));OUT.mkdir(parents=True,exist_ok=True);qa.EVIDENCE=OUT
KEY='mdh-demo-packages-v1'
def master(page):
    qa.nav(page,'Itineraries');expect(page.locator('#pkg-results article')).to_have_count(71)
    page.locator('[data-master-filter=dest]').select_option('Munnar');expect(page.locator('#pkg-results article')).to_have_count(55)
    page.locator('[data-master-filter=dir]').select_option('MATTUPETTY DIRECTION');expect(page.locator('#pkg-results article')).to_have_count(11)
    page.locator('[data-master-filter=search]').fill('Rose Garden');expect(page.locator('#pkg-results article')).to_have_count(1)
    page.once('dialog',lambda d:d.accept());page.locator('#pkg-results [data-pkg-action=place-toggle]').click()
    page.locator('[data-pkg-status]').select_option('active');expect(page.locator('#pkg-results article')).to_have_count(0)
    page.locator('[data-pkg-status]').select_option('archived');expect(page.locator('#pkg-results article')).to_have_count(1)
    page.once('dialog',lambda d:d.accept());page.locator('#pkg-results [data-pkg-action=place-toggle]').click()
    qa.nav(page,'Packages');page.locator('[data-pkg-action=new]').click();form=page.locator('#pkg-master-form');form.locator('[name=name]').fill('Demo revised template');form.locator('[name=destination]').fill('Munnar');form.locator('[name=dayTitle]').fill('Demo day');form.locator('[data-pkg-day-place]').select_option('mun-mat-1');form.locator('[data-pkg-action=day-add-place]').click();form.locator('[name=synthetic]').check();form.get_by_role('button',name='Save version').click();expect(page.locator('#pkg-results')).to_contain_text('Demo revised template')
    card=page.locator('#pkg-results article').filter(has_text='Demo revised template');card.locator('[data-pkg-action=edit]').click();form.locator('[name=name]').fill('Demo version two');form.locator('[name=synthetic]').check();form.get_by_role('button',name='Save version').click();expect(page.locator('#pkg-results')).to_contain_text('Demo version two')
    db=page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',KEY);x=next(x for x in db['packages'] if x['name']=='Demo version two');assert x['version']==2 and x['history'][0]['name']=='Demo revised template'
    qa.nav(page,'Activities / Experiences');page.locator('[data-pkg-action=new]').click();form.locator('[name=name]').fill('Demo test experience');form.locator('[name=location]').fill('Munnar');form.locator('[name=unit]').fill('per group');form.locator('[name=referencePrice]').fill('123.45');form.locator('[name=synthetic]').check();form.get_by_role('button',name='Save activity').click();expect(page.locator('#pkg-results')).to_contain_text('Demo test experience')
    page.reload();qa.nav(page,'Activities / Experiences');expect(page.locator('#pkg-results')).to_contain_text('Demo test experience')
def booking(page):
    opened(page,'Demo migration QA','Tour Package');qa.field(page,'start').fill('2026-12-01');qa.field(page,'end').fill('2026-12-03');qa.field(page,'total').fill('15000.01');qa.field(page,'paid').fill('1000.02')
    section=page.locator('#itinerary');section.evaluate('(e)=>e.open=true');picker=section.locator('[data-package-controls]');picker.evaluate('(e)=>e.open=true');picker.locator('select').select_option('demo-package-1');picker.locator('[data-package-book=apply]').click();expect(rows(page,'itinerary')).to_have_count(3);expect(rows(page,'stop')).to_have_count(2)
    picker.locator('[data-package-book=apply]').click();expect(picker.locator('[data-package-message]')).to_contain_text('Existing itinerary preserved');expect(rows(page,'itinerary')).to_have_count(3)
    day=rows(page,'itinerary').nth(1);place=day.locator('[data-place-picker]');place.evaluate('(e)=>e.open=true');place.locator('[data-place-filter=dest]').select_option('Munnar');place.locator('[data-place-filter=dir]').select_option('MATTUPETTY DIRECTION');place.locator('[data-place-choice]').select_option('mun-mat-4');place.locator('[data-package-book=place]').click();expect(rows(page,'stop')).to_have_count(3)
    fill(rows(page,'itinerary').nth(1),internal='PRIVATE ITINERARY MARKER')
    section.locator('[data-package-controls] > summary').evaluate("(e)=>e.scrollIntoView({behavior:'instant',block:'center'})")
    page.screenshot(path=OUT/'itinerary-editor.png',animations='disabled')
    act=rows(page,'activity').first;page.locator('#activity').evaluate('(e)=>e.open=true');ap=act.locator('[data-activity-picker]');ap.evaluate('(e)=>e.open=true');ap.locator('select').select_option('demo-activity-1');ap.locator('[data-package-book=activity]').click();expect(act.locator('[data-advanced-field=name]')).to_have_value('Demo nature walk')
    qa.button(page,'Save draft').click();expect(page.get_by_role('heading',name='Bookings',exact=True)).to_be_visible();r=next(x for x in saved(page) if x['name']=='Demo migration QA');assert r['total']==15000.01 and r['paid']==1000.02;assert r['advanced']['packageSnapshot']['version']==1;ids=[x['id'] for x in r['advanced']['itinerary']];assert len(ids)==3 and len(set(ids))==3
    page.reload();qa.nav(page,'Bookings');qa.rows(page).filter(has_text='Demo migration QA').get_by_role('button',name='Details',exact=True).click();qa.button(page,'Branded itinerary preview').click();preview=page.locator('.pkg-document');expect(preview).to_contain_text('Rose Garden');expect(preview).to_contain_text('₹15,000.01');expect(preview).not_to_contain_text('PRIVATE ITINERARY MARKER');expect(preview).not_to_contain_text('Kundala Lake');preview.screenshot(path=OUT/'branded-preview.png')
    qa.button(page,'Close preview').click();qa.button(page,'Edit booking').click();assert [x.get_attribute('data-row-id') for x in rows(page,'itinerary').all()]==ids

def catalog_data(page):
    return page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", KEY)


def toggle_archive(page, card):
    page.once("dialog", lambda dialog: dialog.accept())
    card.locator("[data-pkg-action=toggle]").click()


def version_and_archive(page):
    name = "Synthetic Package History"
    opened(page, name, "Tour Package")
    qa.field(page,"start").fill("2026-12-01")
    qa.field(page,"end").fill("2026-12-02")
    picker = page.locator("[data-package-controls]")
    picker.locator("summary").press("Space")
    picker.locator("select").select_option("demo-package-1")
    picker.locator("[data-package-book=apply]").click()
    expect(picker.locator("[data-package-message]")).to_contain_text("travel window")
    qa.field(page,"end").fill("2026-12-03")
    picker.locator("[data-package-book=apply]").click()
    expect(rows(page,"itinerary")).to_have_count(3)
    manual = rows(page,"itinerary").first
    manual.locator('[data-advanced-action="add-stop"]').click()
    fill(rows(page,"stop").first, name="Synthetic manual stop <tag>")
    qa.button(page,"Save draft").click()
    expect(page.get_by_role("heading",name="Bookings",exact=True)).to_be_visible()
    before = next(r for r in saved(page) if r["name"] == name)
    saved_snapshot = before["advanced"]["packageSnapshot"]
    assert saved_snapshot["version"] == 1

    qa.nav(page,"Packages")
    card = page.locator("#pkg-results article").filter(has_text="Demo Munnar itinerary")
    card.locator("[data-pkg-action=edit]").click()
    form = page.locator("#pkg-master-form")
    form.locator("[name=name]").fill("Synthetic Revised Template")
    form.locator(".pkg-day").nth(1).locator("[data-pkg-action=day-up]").click()
    form.locator("[name=synthetic]").check()
    qa.button(page,"Save version").click()
    revised = page.locator("#pkg-results article").filter(has_text="Synthetic Revised Template")
    expect(revised).to_contain_text("version 2")
    pkg = next(p for p in catalog_data(page)["packages"] if p["id"] == saved_snapshot["id"])
    assert pkg["days"][0]["title"] == "Sightseeing" and pkg["history"][0]["name"] == saved_snapshot["name"]
    toggle_archive(page,revised)
    expect(revised).to_contain_text("Archived")
    qa.nav(page,"Bookings")
    qa.open_booking(page,name)
    original = next(r for r in saved(page) if r["id"] == before["id"])
    assert original["advanced"]["packageSnapshot"] == saved_snapshot
    assert original["advanced"]["itinerary"] == before["advanced"]["itinerary"]
    picker = page.locator("[data-package-controls]")
    expect(picker.locator("[data-package-current]")).to_contain_text("version 1")
    expect(picker.locator("option[value=demo-package-1]")).to_have_count(0)
    qa.nav(page,"Packages")
    toggle_archive(page,revised)
    expect(revised).to_contain_text("Active")


def activity_and_stale_edit(page):
    qa.nav(page,"Activities / Experiences")
    card = page.locator("#pkg-results article").filter(has_text="Demo nature walk")
    card.locator("[data-pkg-action=edit]").click()
    form = page.locator("#pkg-master-form")
    form.locator("[name=name]").fill("Synthetic Stale Activity")
    second = page.context.new_page()
    second.goto(qa.URL)
    qa.nav(second,"Activities / Experiences")
    original = second.locator("#pkg-results article").filter(has_text="Demo nature walk")
    original.locator("[data-pkg-action=edit]").click()
    second_form = second.locator("#pkg-master-form")
    second_form.locator("[name=name]").fill("Synthetic Archived Walk")
    second_form.locator("[name=synthetic]").check()
    qa.button(second,"Save activity").click()
    expect(second.locator("#pkg-results")).to_contain_text("Synthetic Archived Walk")
    second.close()
    form.locator("[name=synthetic]").check()
    qa.button(page,"Save activity").click()
    expect(page.locator("#pkg-form-error")).to_contain_text("Catalogue record changed")
    page.once("dialog",lambda dialog: dialog.accept())
    qa.button(page,"Cancel").click()
    qa.nav(page,"Activities / Experiences")
    revised = page.locator("#pkg-results article").filter(has_text="Synthetic Archived Walk")
    toggle_archive(page,revised)
    expect(revised).to_contain_text("Archived")

    opened(page,"Synthetic Activity Link","Activity / Experience")
    row = rows(page,"activity").first
    picker = row.locator("[data-activity-picker]")
    expect(picker.locator("option[value=demo-activity-1]")).to_have_count(0)
    page.once("dialog",lambda dialog: dialog.accept())
    qa.nav(page,"Activities / Experiences")
    toggle_archive(page,revised)
    opened(page,"Synthetic Activity Link","Activity / Experience")
    row = rows(page,"activity").first
    picker = row.locator("[data-activity-picker]")
    picker.locator("summary").press("Space")
    picker.locator("select").select_option("demo-activity-1")
    picker.locator("[data-package-book=activity]").click()
    expect(row.locator('[data-advanced-field="name"]')).to_have_value("Synthetic Archived Walk")
    qa.button(page,"Save draft").click()
    expect(page.get_by_role("heading",name="Bookings",exact=True)).to_be_visible()
    record = next(r for r in saved(page) if r["name"]=="Synthetic Activity Link")
    copied = record["advanced"]["activity"][0]
    assert copied["activityId"] == "demo-activity-1"
    assert not record["advanced"]["charges"]
    page.reload()
    qa.nav(page,"Bookings")
    qa.open_booking(page,record["name"])
    assert rows(page,"activity").first.get_attribute("data-row-id") == copied["id"]


def storage_and_archived_template(page):
    qa.nav(page,"Packages")
    page.evaluate("""(key)=>{
      const old = Storage.prototype.setItem;
      window.restorePackageWrites = () => { Storage.prototype.setItem = old; };
      Storage.prototype.setItem = function(name,value) {
        if (name === key) throw new DOMException("Synthetic quota failure","QuotaExceededError");
        return old.call(this,name,value);
      };
    }""", KEY)
    page.locator("[data-pkg-action=new]").click()
    form = page.locator("#pkg-master-form")
    form.locator("[name=name]").fill("Synthetic Retried Package")
    form.locator("[name=dayTitle]").fill("Synthetic day")
    form.locator("[name=synthetic]").check()
    qa.button(page,"Save version").click()
    expect(page.locator("#pkg-form-error")).to_contain_text("could not be saved")
    expect(form.locator("[name=name]")).to_have_value("Synthetic Retried Package")
    assert catalog_data(page) is None
    page.evaluate("restorePackageWrites()")
    qa.button(page,"Save version").click()
    expect(page.locator("#pkg-results")).to_contain_text("Synthetic Retried Package")

    qa.nav(page,"Itineraries")
    page.locator("[data-master-filter=search]").fill("mun-mat-1")
    exact = page.locator('#pkg-results [data-pkg-id="mun-mat-1"]')
    page.once("dialog",lambda dialog: dialog.accept())
    exact.click()
    opened(page,"Synthetic Blocked Template","Tour Package")
    qa.field(page,"start").fill("2026-12-01")
    qa.field(page,"end").fill("2026-12-03")
    picker = page.locator("[data-package-controls]")
    picker.locator("summary").press("Space")
    picker.locator("select").select_option("demo-package-1")
    picker.locator("[data-package-book=apply]").click()
    expect(picker.locator("[data-package-message]")).to_contain_text("missing or archived")
    expect(rows(page,"itinerary")).to_have_count(0)
    before = page.evaluate("(key)=>localStorage.getItem(key)", KEY)
    page.once("dialog",lambda dialog: dialog.accept())
    qa.nav(page,"Settings")
    qa.button(page,"Reset sample data").click()
    page.get_by_role("button",name="Reset bookings",exact=True).click()
    expect(page.locator("#toast")).to_contain_text("Sample data restored")
    assert page.evaluate("(key)=>localStorage.getItem(key)", KEY) == before
    page.evaluate("(key)=>localStorage.setItem(key,'{bad JSON')", KEY)
    qa.nav(page,"Packages")
    expect(page.get_by_role("alert")).to_contain_text("storage unavailable or invalid")
    assert page.evaluate("(key)=>localStorage.getItem(key)", KEY) == "{bad JSON"


def legacy_document(page):
    from phase01fa_qa import fixture, load
    legacy = fixture(117, name="Synthetic <b>Legacy</b>", type="Tour Package",
                     itinerary="Legacy manual itinerary", paid=1000.02, total=15000.01,
                     advanced={"version":1,
                               "itinerary":[{"id":"legacy-day","stops":[{"id":"legacy-stop","name":"Legacy <b>stop</b>"}]}],
                               "hotel":[{"id":"private-hotel-legacy","property":"Cancelled legacy lodge","status":"cancelled"}]},
                     internal="PRIVATE LEGACY NOTE")
    load(page,[legacy])
    qa.nav(page,"Itineraries")
    trigger = qa.button(page,"Branded itinerary preview")
    trigger.press("Enter")
    panel = page.locator("#pkg-preview-slot")
    expect(panel).to_be_focused()
    preview = panel.locator(".pkg-document")
    for text in ("Synthetic <b>Legacy</b>","Legacy <b>stop</b>","Legacy manual itinerary",
                 "₹15,000.01","₹1,000.02","₹13,999.99"):
        expect(preview).to_contain_text(text)
    for text in ("PRIVATE LEGACY NOTE","Cancelled legacy lodge","Kundala Lake"):
        expect(preview).not_to_contain_text(text)
    expect(preview.locator("b")).to_have_count(0)
    logo=preview.locator("img")
    expect(logo).to_be_visible()
    assert logo.evaluate("(e)=>e.complete&&e.naturalWidth>0")
    qa.button(page,"Close preview").click()
    expect(trigger).to_be_focused()
    qa.nav(page,"Bookings")
    qa.open_booking(page,legacy["name"])
    assert rows(page,"itinerary").first.get_attribute("data-row-id") == "legacy-day"
    assert rows(page,"stop").first.get_attribute("data-row-id") == "legacy-stop"


def linked_financial_history(page):
    from phase01fa_qa import fixture, load
    original = fixture(120, name="Synthetic Existing Finances", type="Tour Package",
                       start="2026-12-01", end="2026-12-03", mode="Itemized",
                       services=["travel","hotel","cab","activity","itinerary"],
                       total=15000.01, paid=1000.02, customerId="synthetic-customer-120",
                       advanced={
                           "version":2, "useCharges":True,
                           "hotel":[{"id":"shared-id","property":"Synthetic Private Lodge",
                                     "checkin":"2026-12-01","checkout":"2026-12-02","rooms":"1",
                                     "supplierCost":"1111.01","hotelRateSnapshot":{"nights":[],"effectivePaise":111101}}],
                           "cab":[{"id":"private-cab","category":"Sedan","transportCost":"2222.02",
                                   "transportCostDecision":{"paise":222202,"reason":"PRIVATE Transport"}}],
                           "activity":[{"id":"shared-id","name":"Synthetic Old Activity"}],
                           "charges":[{"id":"hotel-charge-120","type":"Hotel","service":"hotel",
                                       "allocationId":"shared-id","description":"Agreed hotel charge",
                                       "quantity":"1","unitPrice":"15000.01"}],
                       })
    load(page,[original])
    qa.nav(page,"Bookings")
    qa.open_booking(page,original["name"])
    package = page.locator("[data-package-controls]")
    package.locator("summary").press("Space")
    package.locator("select").select_option("demo-package-1")
    package.locator("[data-package-book=apply]").click()
    expect(rows(page,"itinerary")).to_have_count(3)
    picker = rows(page,"activity").first.locator("[data-activity-picker]")
    picker.locator("summary").press("Space")
    picker.locator("select").select_option("demo-activity-1")
    page.once("dialog",lambda dialog:dialog.accept())
    picker.locator("[data-package-book=activity]").click()
    expect(rows(page,"activity").first.locator('[data-advanced-field="name"]')).to_have_value("Demo nature walk")
    expect(qa.field(page,"total")).to_have_value("15000.01")
    expect(page.locator("#balance")).to_have_text("Due ₹13,999.99")
    qa.button(page,"Save draft").click()
    expect(page.get_by_role("heading",name="Bookings",exact=True)).to_be_visible()
    page.reload()
    r = saved(page)[0]
    assert (r["id"],r["reference"],r["customerId"],r["total"],r["paid"]) == (
        original["id"],original["reference"],original["customerId"],15000.01,1000.02)
    before,after = original["advanced"],r["advanced"]
    assert after["hotel"][0]["hotelRateSnapshot"] == before["hotel"][0]["hotelRateSnapshot"]
    assert after["cab"][0]["transportCostDecision"] == before["cab"][0]["transportCostDecision"]
    assert after["hotel"][0]["supplierCost"] == "1111.01"
    assert after["cab"][0]["transportCost"] == "2222.02"
    assert len(after["charges"]) == 1
    assert all(after["charges"][0][k] == v for k,v in before["charges"][0].items())
    qa.nav(page,"Bookings")
    qa.button(page,"Details").click()
    qa.button(page,"Branded itinerary preview").click()
    preview = page.locator(".pkg-document")
    for value in ("₹1,111.01","₹2,222.02","PRIVATE Transport","hotelRateSnapshot"):
        expect(preview).not_to_contain_text(value)
    expect(preview).to_contain_text("₹13,999.99")


def inclusions_and_escape(page, width):
    from phase01fa_qa import fixture, load
    record = fixture(131, name="Synthetic Scope", type="Tour Package",
        services=["travel","cab","itinerary","hotel"],
        total=15000.01, paid=1000.02,
        advanced={"version":2,
            "packageSnapshot":{"id":"demo-package-1","name":"Synthetic v2","version":2,
                "inclusions":"- Sightseeing\nPackage <b>lunch</b>\n",
                "exclusions":"Personal purchases\npersonal  purchases",
                "hotelPreference":"PRIVATE HOTEL PREFERENCE"},
            "packageSnapshotHistory":[{"id":"demo-package-1","version":1,
                                       "inclusions":"Old snapshot lunch"}],
            "itinerary":[{"id":"demo-day","title":"Customized day","date":"2026-12-02",
                           "internal":"PRIVATE DAY NOTE","stops":[]}],
            "cab":[{"id":"c1","category":"Sedan","status":"confirmed",
                    "inclusions":"SIGHTSEEING\nCustom pickup",
                    "exclusions":"Optional detour","notes":"PRIVATE CAB NOTE",
                    "transportCost":"9090.91"},
                   {"id":"c2","status":"cancelled","category":"Cancelled Coach",
                    "inclusions":"Cancelled pickup","exclusions":"Cancelled detour"}],
            "hotel":[{"id":"h1","property":"Cancelled Lodge","status":"cancelled",
                      "supplierCost":"7612.34"}],
        })
    empty = fixture(132, name="Synthetic Empty", type="Cab Only", services=[])
    load(page,[record,empty])
    page.evaluate("""() => {
      const db = MDHPackages.fixture();
      db.packages[0].version = 3;
      db.packages[0].inclusions = 'Mutable catalogue lunch';
      localStorage.setItem('mdh-demo-packages-v1', JSON.stringify(db));
    }""")
    if width <= 768:
        qa.nav(page,"Itineraries")
        trigger=page.locator("#saved-itineraries article").filter(has_text=record["name"]).get_by_role("button")
    else:
        qa.nav(page,"Bookings")
        qa.rows(page).filter(has_text=record["name"]).get_by_role("button",name="Details",exact=True).click()
        trigger=qa.button(page,"Branded itinerary preview")
    trigger.press("Enter")
    slot=page.locator("#pkg-preview-slot")
    expect(slot).to_be_focused()
    doc=slot.locator(".pkg-document")
    inc=doc.locator("section").filter(has=page.get_by_role("heading",name="Inclusions",exact=True))
    exc=doc.locator("section").filter(has=page.get_by_role("heading",name="Exclusions",exact=True))
    expect(inc.locator("li")).to_have_text(["SIGHTSEEING","Custom pickup","Package <b>lunch</b>"])
    expect(exc.locator("li")).to_have_text(["Optional detour","Personal purchases"])
    expect(inc.locator("b")).to_have_count(0)
    for value in ("Customized day","₹15,000.01","₹1,000.02","₹13,999.99"):
        expect(doc).to_contain_text(value)
    for value in ("PRIVATE","9,090.91","Cancelled Coach","Cancelled pickup",
                  "Cancelled detour","Cancelled Lodge","Mutable catalogue lunch","Old snapshot lunch"):
        expect(doc).not_to_contain_text(value)
    assert qa.scroll_width(page) <= 1
    for asset in ("logo.webp","hero_bg.png","sep_1.png","sep_2.png"):
        page.wait_for_function("(n)=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/itinerary-brand/'+n))",arg=asset)
    expect(doc.locator("img")).to_be_visible()
    inc.evaluate("(e)=>e.scrollIntoView({behavior:'instant',block:'center'})")
    page.screenshot(path=OUT/f"closure-terms-{width}.png",animations="disabled")
    if width <= 768:
        page.get_by_role("button",name="Open navigation").click()
        page.keyboard.press("Escape")
        expect(slot).to_be_attached()
    qa.button(page,"Close preview").press("Escape")
    expect(slot).to_have_count(0)
    expect(trigger).to_be_focused()
    qa.nav(page,"Itineraries")
    page.locator("#saved-itineraries article").filter(has_text=empty["name"]).get_by_role("button").click()
    expect(page.locator(".pkg-document").get_by_role("heading",name="Inclusions",exact=True)).to_have_count(0)
    expect(page.locator(".pkg-document").get_by_role("heading",name="Exclusions",exact=True)).to_have_count(0)
    assert saved(page)[0]["advanced"]["packageSnapshot"]["version"] == 2


def responsive(page, width):
    for name in ("Packages", "Activities / Experiences", "Itineraries"):
        qa.nav(page,name)
        assert qa.scroll_width(page) <= 1
        if name == "Packages":
            page.screenshot(path=OUT/f"packages-{width}.png", animations="disabled")
    destination = page.locator("[data-master-filter=dest]")
    destination.press("Tab")
    direction = page.locator("[data-master-filter=dir]")
    expect(direction).to_be_focused()
    assert direction.evaluate("(e)=>getComputedStyle(e).outlineStyle") == "solid"
    assert direction.evaluate("(e)=>getComputedStyle(e).appearance") == "none"
    assert direction.evaluate("(e)=>getComputedStyle(e.parentElement,'::after').content") != "none"
    trigger = page.locator("[data-pkg-action=preview]").first
    if width <= 768:
        assert trigger.bounding_box()["height"] >= 44
        assert direction.bounding_box()["height"] >= 44
    trigger.click()
    preview = page.locator(".pkg-document")
    expect(preview).to_be_visible()
    assert qa.scroll_width(page) <= 1
    expect(preview.locator("img")).to_be_visible()
    assert preview.locator("img").evaluate("(e)=>e.complete&&e.naturalWidth>0")
    for asset in ("logo.webp","hero_bg.png","sep_1.png","sep_2.png"):
        page.wait_for_function(
            "(file)=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/itinerary-brand/'+file))",
            arg=asset,
        )
    preview.evaluate("(e)=>e.scrollIntoView({behavior:'instant',block:'start'})")
    page.screenshot(path=OUT/f"branded-preview-{width}.png", animations="disabled")

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=os.getenv('MDH_BROWSER_CHANNEL','msedge'))
        qa.case(browser,'Package/activity and place lifecycle',master,1440)
        qa.case(browser,'Apply template, add stops, save, preview and privacy',booking,1440)
        for width in (360,390,768,1024,1366,1440):qa.case(browser,f'Package responsive {width}',lambda p,w=width:responsive(p,w),width)
        for name, action in (
            ("Ordered package versions and historical archives", version_and_archive),
            ("Activity lifecycle and stale tab guard", activity_and_stale_edit),
            ("Failed storage, reset isolation and archived place template", storage_and_archived_template),
            ("Legacy document, HTML escaping and keyboard focus", legacy_document),
            ("Existing linked charges, customer and supplier histories", linked_financial_history),
        ):
            qa.case(browser,name,action,1440)
        qa.case(browser,"Saved terms and Escape on desktop",lambda p:inclusions_and_escape(p,1440),1440)
        browser.close()
        chrome=pw.chromium.launch(channel="chrome")
        qa.case(chrome,"Branded preview and catalogue in mobile Chrome",lambda p:responsive(p,390),390)
        qa.case(chrome,"Saved terms and Escape on mobile",lambda p:inclusions_and_escape(p,390),390)
        chrome.close()
    (OUT/'phase01fb3-results.json').write_text(json.dumps(qa.RESULTS,indent=2),encoding='utf-8')
    raise SystemExit(any(x['status']!='PASS' for x in qa.RESULTS))

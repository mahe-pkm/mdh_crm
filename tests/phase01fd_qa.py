"""Synthetic document acceptance. Default: real served site. --inline: mocked storage + inlined scripts, not served acceptance."""
import os,sys,re,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]/'prototype';INLINE='--inline' in sys.argv
URL=os.getenv('MDH_QA_URL','http://127.0.0.1:8180/prototype/')
fixture={'id':'fd-demo','reference':'DEMO-101','name':'Demo <Guest>','phone':'9000000000','email':'demo@example.invalid','type':'Tour Package','status':'Confirmed','total':15000.01,'paid':1500.05,'adults':2,'kids':1,'consultant':'Demo consultant','start':'2026-12-01','end':'2026-12-12','pickup':'Airport','drop':'Station','paymentDue':'2026-12-01','services':['travel','cab','hotel','itinerary'],'internal':'PRIVATE_INTERNAL','finance':{'version':1,'openingPaise':100002,'receipts':[{'id':'receipt-1','kind':'receipt','paise':50003,'date':'2026-11-26','method':'UPI','notes':'PRIVATE_RECEIPT','reference':'PRIVATE_REFERENCE'}],'expenses':[],'settlements':[]},'advanced':{'version':2,'scalars':{},'hotel':[{'id':'h','property':'Demo Hotel','checkin':'2026-12-01','checkout':'2026-12-12','supplierCost':'PRIVATE_COST'},{'id':'h2','property':'CANCELLED HOTEL','status':'cancelled'}],'cab':[{'id':'c','category':'Sedan','vehicle':'Demo Sedan','driver':'Demo Driver','driverMobile':'PRIVATE_DRIVER','registration':'DEMO-VEH-01','start':'2026-12-01T09:00','end':'2026-12-12T17:00','status':'confirmed','pickup':'Airport','drop':'Station','transportCost':'4500.00','notes':'PRIVATE_TRANSPORT'}],'itinerary':[{'id':f'd{i}','date':f'2026-12-{i:02d}','title':f'Journey day {i}','description':' '.join(['Demo planned travel description.']*20),'stops':[{'id':f's{i}','name':f'Demo stop {i}','description':'PRIVATE_UNREVIEWED'}]} for i in range(1,13)],'packageSnapshot':{'inclusions':'Breakfast\nTransfer','exclusions':'Entry fees'}}}

def extended(browser, out):
    import copy
    import fitz
    import browser_qa as qa

    result = []
    def run(name, test, width=1440):
        qa.EVIDENCE = out
        qa.case(browser, name, test, width, touch=width<=390)
        result.append(qa.RESULTS[-1])

    def seed(page, rows=None):
        page.evaluate("rows=>localStorage.setItem('mdh-demo-v1',JSON.stringify(rows))",rows or [fixture])
        page.reload()

    def document(page, kind, booking="fd-demo"):
        form=page.locator("#doc-form")
        form.get_by_role("combobox",name="Saved booking",exact=True).select_option(booking)
        form.get_by_role("combobox",name="Document type",exact=True).select_option(kind)
        if kind=="receipt":
            form.get_by_role("combobox",name="Individual dated receipt").select_option("receipt-1")
        qa.button(page,"Generate preview").click()
        return page.locator("#doc-output")

    def print_output(page):
        seed(page)
        qa.nav(page,"Document Centre")
        for kind,count in (("receipt",1),("itinerary",None)):
            doc=document(page,kind)
            expect(doc).to_contain_text("NOT ISSUED")
            page.evaluate("document.fonts.ready")
            for img in doc.locator("img").all():
                img.evaluate("e=>e.decode()")
            page.emulate_media(media="print")
            expect(page.locator("#nav")).to_be_hidden()
            page.pdf(path=out/f"print-{kind}.pdf",prefer_css_page_size=True,print_background=True)
            with fitz.open(out/f"print-{kind}.pdf") as pdf:
                assert len(pdf)==count if count else len(pdf)>1
                body="".join(p.get_text() for p in pdf)
                assert "NOT ISSUED" in body and "Generate preview" not in body and "Operations overview" not in body
                assert "PRIVATE_" not in body
                if kind=="receipt":
                    assert "500.03" in body and all(n not in body for n in ("1,000.02","1,500.05","receipt-1"))
                else:
                    for day in range(1,13):
                        assert re.search(rf"Journey day {day}\b",body),day
                    assert "Breakfast" in body and "Entry fees" in body and "15,000.01" in body
                for idx,pdf_page in enumerate(pdf,1):
                    assert abs(pdf_page.rect.width-595.28)<2 and abs(pdf_page.rect.height-841.89)<2
                    assert "NOT ISSUED" in pdf_page.get_text()
                    for word in pdf_page.get_text("words"):
                        assert 0<=word[0]<=word[2]<=pdf_page.rect.width and 0<=word[1]<=word[3]<=pdf_page.rect.height
                    pdf_page.get_pixmap(matrix=fitz.Matrix(1.2,1.2)).save(out/f"print-{kind}-{idx}.png")
                print(f"PRINT {kind}: {len(pdf)} A4 pages",flush=True)
            page.emulate_media(media="screen")
        page.screenshot(path=out/"itinerary-desktop.png",animations="disabled")

    def templates(page):
        seed(page,[{**fixture,"status":"Completed"},
                   {**fixture,"id":"fd-inquiry","status":"Inquiry","paymentDue":""}])
        original=page.evaluate("localStorage.getItem('mdh-demo-v1')")
        qa.nav(page,"Message Templates")
        book=page.get_by_role("combobox",name="Saved booking",exact=True)
        choose=page.get_by_role("combobox",name="Starter template",exact=True)
        book.select_option("fd-demo")
        source=ROOT.parent/"source/mdh-codex-handoff"
        expected=json.loads((source/"artifacts/message-templates.json").read_bytes())["templates"]
        assert page.evaluate("MDHDocumentReference.templates")==expected
        assert choose.locator("option").count()==8
        prepare=qa.button(page,"Prepare editable draft")
        for item in expected:
            choose.select_option(item["key"])
            if item["key"]=="payment_received_whatsapp":
                page.locator("[name=doc-receipt]").select_option("receipt-1")
            prepare.click()
            if item["key"]=="driver_details_whatsapp":
                expect(page.locator("#doc-feedback")).to_contain_text("deferred")
                continue
            field=page.locator("[name=draft-body]")
            expect(field).to_be_visible()
            assert "PRIVATE_" not in field.input_value()
            if item["channel"]=="email":
                expect(page.locator("[name=draft-subject]")).not_to_have_value("")
            field.fill("Editable local synthetic draft")
            expect(field).to_have_value("Editable local synthetic draft")
        choose.select_option("balance_reminder_whatsapp")
        book.select_option("fd-inquiry")
        prepare.click()
        expect(page.locator("#doc-feedback")).to_contain_text("explicit valid due date")
        choose.select_option("booking_confirmation_email")
        prepare.click()
        expect(page.locator("#doc-feedback")).to_contain_text("confirmed booking status")
        choose.select_option("thank_you_review_whatsapp")
        prepare.click()
        expect(page.locator("#doc-feedback")).to_contain_text("completed booking")
        book.select_option("fd-demo")
        choose.select_option("quotation_email")
        page.locator("[name=msg-enabled]").uncheck()
        qa.button(page,"Apply session template").click()
        page.locator("[name=msg-enabled]").check()
        prepare.click()
        expect(page.locator("#doc-feedback")).to_contain_text("inactive")
        page.locator("[name=msg-body]").fill("Edited {{customer_name}}")
        qa.button(page,"Apply session template").click()
        prepare.click()
        expect(page.locator("[name=draft-body]")).to_have_value("Edited Demo <Guest>")
        page.locator("[name=msg-body]").fill("{{customer_name")
        qa.button(page,"Apply session template").click()
        expect(page.locator("#doc-feedback")).to_contain_text("malformed placeholder")
        prepare.click()
        page.locator(".doc-draft").evaluate("(e)=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.screenshot(path=out/"communication-desktop.png",animations="disabled")
        other=page.context.new_page()
        other.goto(URL)
        other.evaluate("localStorage.setItem('mdh-demo-v1',localStorage.getItem('mdh-demo-v1')+' ')")
        expect(prepare).to_be_disabled()
        choose.select_option("quotation_email")
        choose.select_option("booking_confirmation_email")
        expect(prepare).to_be_disabled()
        expect(page.locator("#msg-output")).to_be_empty()
        assert json.loads(page.evaluate("localStorage.getItem('mdh-demo-v1')"))==json.loads(original)
        other.close()

    def administration(page):
        seed(page)
        raw=page.evaluate("localStorage.getItem('mdh-demo-v1')")
        qa.nav(page,"Settings")
        page.locator("[name=phone]").fill("DEMO LINE")
        qa.button(page,"Apply session settings").click()
        qa.nav(page,"Staff & Permissions")
        expect(page.locator("#view")).to_contain_text("Demo consultant")
        expect(page.locator("#view")).to_contain_text("not enforced")
        ref_sql=(ROOT.parent/"source/mdh-codex-handoff/database/seeds/001_reference_data.sql").read_text(encoding="utf-8")
        roles=[list(x) for x in re.findall(r"\('([^']+)', '([^']+)', '([^']+)', 1\)",ref_sql.split("INSERT IGNORE INTO permissions")[0])]
        permissions=[list(x) for x in re.findall(r"\('([^']+)', '([^']+)'\)",ref_sql.split("INSERT IGNORE INTO permissions")[1].split("INSERT IGNORE INTO lookup_options")[0])]
        grants={"administrator":[k for k,_ in permissions]}
        grants.update({key: re.findall(r"'([^']+)'",values) for key,values in re.findall(r"r.slug = '([^']+)'\s+AND p.permission_key IN \(([^)]+)\)",ref_sql)})
        assert (len(roles),len(permissions),len(grants))==(6,33,6)
        ref=page.evaluate("MDHDocumentReference")
        assert ref["roles"]==roles and ref["permissions"]==permissions
        assert {k:set(v) for k,v in ref["grants"].items()}=={k:set(v) for k,v in grants.items()}
        matrix=page.locator(".doc-matrix")
        expected=[["Granted" if key in grants[role] else "—" for _,role,_ in roles] for key,_ in permissions]
        assert matrix.locator("tbody tr").evaluate_all("rows=>rows.map(r=>Array.from(r.querySelectorAll('td'),x=>x.textContent))")==expected
        page.screenshot(path=out/"role-matrix-desktop.png",animations="disabled")
        qa.nav(page,"Settings")
        expect(page.locator("[name=phone]")).to_have_value("DEMO LINE")
        assert page.evaluate("localStorage.getItem('mdh-demo-v1')")==raw
        page.reload()
        qa.nav(page,"Settings")
        expect(page.locator("[name=phone]")).to_have_value("")

    def gates(page):
        seed(page, [fixture,
            {**fixture,"id":"draft","status":"Draft"},
            {**fixture,"id":"cancelled","status":"Cancelled"},
            {**fixture,"id":"inquiry","status":"Inquiry"},
            {**fixture,"id":"hidden-cab","services":["hotel"]},
            {**fixture,"id":"opening-only","finance":None}])
        qa.nav(page,"Document Centre")
        for kind,booking,note in (
            ("itinerary","draft","Draft, cancelled or lost"),
            ("quotation","cancelled","Draft, cancelled or lost"),
            ("confirmation","inquiry","confirmed travel status"),
            ("driver","hidden-cab","confirmed transport leg"),
        ):
            expect(document(page,kind,booking)).to_be_empty()
            expect(page.locator("#doc-feedback")).to_contain_text(note)
        receipt=document(page,"receipt","cancelled")
        expect(receipt).to_contain_text("500.03")
        expect(receipt).not_to_contain_text("1,000.02")
        page.locator("[name=doc-booking]").select_option("opening-only")
        assert page.locator("[name=doc-receipt] option").count()==1
        qa.button(page,"Generate preview").click()
        expect(page.locator("#doc-feedback")).to_contain_text("Undated opening balances")
        expect(page.locator("#doc-output")).to_be_empty()

    def responsive(page,width):
        seed(page)
        qa.nav(page,"Document Centre")
        doc=document(page,"itinerary")
        expect(doc).to_contain_text("Journey day 12")
        page.keyboard.press("Escape")
        expect(qa.button(page,"Generate preview")).to_be_focused()
        for name in ("Document Centre","Message Templates","Staff & Permissions","Settings"):
            qa.nav(page,name)
            assert page.evaluate("document.documentElement.scrollWidth-innerWidth")<=1, (width,name)
            if name=="Staff & Permissions":
                matrix=page.get_by_role("region",name="Scrollable role permission matrix")
                if width<=768:
                    matrix.focus()
                    page.keyboard.press("ArrowRight")
                    page.wait_for_function("document.querySelector('.doc-matrix').scrollLeft>0")
            if width<=600 and name=="Document Centre":
                assert qa.button(page,"Generate preview").bounding_box()["height"]>=44
            if width in (360,1440):
                page.screenshot(path=out/f"{name.lower().split()[0]}-{width}.png",animations="disabled")

    run("Document status, hidden transport and receipt gates",gates)
    run("Actual Chromium A4 printing, short receipt and 12-day itinerary",print_output)
    run("Eight templates, editing, gates, and stale cross-tab draft",templates)
    run("Exact source matrix, staff references and session-only settings",administration)
    for width in (360,390,768,1024,1366,1440):
        run(f"Four workspaces, keyboard and overflow at {width}px",lambda page,w=width:responsive(page,w),width)
    (out/"extended-results.json").write_text(json.dumps(result,indent=2),encoding="utf-8")
    assert all(x["status"]=="PASS" for x in result),result

if __name__ == '__main__':
 with sync_playwright() as p:
  executable=os.getenv('MDH_CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None)
  b=p.chromium.launch(**({'executable_path':executable} if executable else {}),headless=True,args=['--no-sandbox']);ctx=b.new_context(viewport={'width':1440,'height':900});pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  if INLINE:
   html=(ROOT/'index.html').read_text();scripts=re.findall(r'<script src="([^"]+)"></script>',html);styles=re.findall(r'<link[^>]*href="([^"]+\.css)"[^>]*>',html);html=re.sub(r'<script src="[^"]+"></script>','',html);html=re.sub(r'<link[^>]+stylesheet[^>]+>','',html);pg.set_content(html);pg.evaluate('''rows=>{const m=new Map([['mdh-demo-v1',JSON.stringify(rows)]]);Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}})}''',[fixture]);
   for f in styles:pg.add_style_tag(content=(ROOT/f).read_text())
   for f in scripts:pg.add_script_tag(content=(ROOT/f).read_text())
  else:
   pg.goto(URL);pg.evaluate("rows=>localStorage.setItem('mdh-demo-v1',JSON.stringify(rows))",[fixture]);pg.reload()
  def nav(name):pg.locator('#nav').get_by_role('button',name=name,exact=True).click()
  before=pg.evaluate("localStorage.getItem('mdh-demo-v1')");nav('Document Centre');f=pg.locator('#doc-form');f.locator('[name=doc-booking]').select_option('fd-demo')
  for kind,needle in [('quotation','15,000.01'),('confirmation','Booking confirmation'),('receipt','500.03'),('driver','Demo Driver'),('itinerary','Journey day 12')]:
   f.locator('[name=doc-kind]').select_option(kind)
   if kind=='receipt':f.locator('[name=doc-receipt]').select_option('receipt-1')
   f.get_by_role('button',name='Generate preview').click();expect(pg.locator('#doc-output')).to_contain_text(needle);expect(pg.locator('#doc-output')).to_contain_text('NOT ISSUED');assert 'PRIVATE_' not in pg.locator('#doc-output').inner_html();assert 'CANCELLED HOTEL' not in pg.locator('#doc-output').inner_text();assert pg.locator('#doc-output guest').count()==0
   if not INLINE:expect(pg.locator('#doc-output img').first).to_be_visible();assert pg.locator('#doc-output img').first.evaluate('(img)=>img.complete&&img.naturalWidth>0')
   print('PASS document',kind,flush=True)
  for width in (360,390,768,1024,1366,1440):
   pg.set_viewport_size({'width':width,'height':900});assert pg.evaluate('document.documentElement.scrollWidth-innerWidth')<=1,width
  pg.emulate_media(media='print');expect(pg.locator('#doc-output')).to_be_visible();expect(pg.locator('#nav')).not_to_be_visible();expect(pg.locator('#doc-form')).not_to_be_visible();pg.emulate_media(media='screen');print('PASS long itinerary print-media isolation and six widths',flush=True)
  pg.keyboard.press('Escape');expect(pg.locator('#doc-output')).to_be_empty();expect(f.get_by_role('button',name='Generate preview')).to_be_focused()
  nav('Message Templates');f=pg.locator('#msg-form');f.locator('[name=doc-booking]').select_option('fd-demo');f.locator('[name=msg-template]').select_option('payment_received_whatsapp');f.locator('[name=doc-receipt]').select_option('receipt-1');f.get_by_role('button',name='Prepare editable draft').click();expect(pg.locator('[name=draft-body]')).to_have_value(re.compile('500.03'));expect(pg.locator('#msg-output')).to_contain_text('No country code is inferred');assert 'PRIVATE_' not in pg.locator('[name=draft-body]').input_value();print('PASS receipt message and recipient ambiguity',flush=True)
  f.locator('[name=msg-template]').select_option('driver_details_whatsapp');f.get_by_role('button',name='Prepare editable draft').click();expect(pg.locator('#doc-feedback')).to_contain_text('deferred');print('PASS driver contact gate',flush=True)
  f.locator('[name=msg-template]').select_option('quotation_email');f.get_by_role('button',name='Prepare editable draft').click();expect(pg.locator('#msg-output')).to_contain_text('not sent');expect(pg.locator('#msg-output')).to_contain_text('company_phone');f.locator('[name=msg-body]').fill('{{unknown_token}}');f.get_by_role('button',name='Apply session template').click();expect(pg.locator('#doc-feedback')).to_contain_text('Unknown variables');print('PASS email and unresolved variables',flush=True)
  nav('Settings');pg.locator('[name=phone]').fill('DEMO PHONE');pg.get_by_role('button',name='Apply session settings').click();expect(pg.locator('#doc-feedback')).to_contain_text('Session settings applied');nav('Staff & Permissions');expect(pg.locator('.doc-matrix tbody tr')).to_have_count(33);assert pg.evaluate("localStorage.getItem('mdh-demo-v1')")==before;assert not errs,errs
  print('PASS settings/matrix and read-only booking data',flush=True)
  if not INLINE:
   nav('Document Centre');other=ctx.new_page();other.goto(URL);other.evaluate("()=>{const k='mdh-demo-v1',r=JSON.parse(localStorage.getItem(k));r[0].total=16000;localStorage.setItem(k,JSON.stringify(r))}");expect(pg.locator('#doc-feedback')).to_contain_text('changed in another tab');expect(pg.get_by_role('button',name='Generate preview')).to_be_disabled();other.close();print('PASS cross-tab preview invalidation',flush=True)
   pg.reload();nav('Document Centre');pg.locator('[name=doc-booking]').select_option('fd-demo');pg.locator('[name=doc-kind]').select_option('quotation');pg.get_by_role('button',name='Generate preview').click();expect(pg.locator('#doc-output')).to_contain_text('16,000.00');print('PASS reload latest source',flush=True)
  if not INLINE:
   evidence=Path(os.environ.get("MDH_QA_EVIDENCE","reports/evidence/phase-01fd/served"))
   evidence.mkdir(parents=True,exist_ok=True)
   extended(b,evidence)
  b.close()
  print('MODE', 'inline mocked storage' if INLINE else 'served site')

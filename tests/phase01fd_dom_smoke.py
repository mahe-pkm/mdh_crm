"""Inline document DOM test with mocked storage; not served-site acceptance."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import re,os
root=Path(__file__).resolve().parents[1]/'prototype'; html=(root/'index.html').read_text();scripts=re.findall(r'<script src="([^"]+)"></script>',html);styles=re.findall(r'<link[^>]*href="([^"]+\.css)"[^>]*>',html);html=re.sub(r'<script src="[^"]+"></script>','',html);html=re.sub(r'<link[^>]+stylesheet[^>]+>','',html)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('MDH_CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox']);pg=b.new_page(viewport={'width':1440,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.set_content(html);pg.evaluate('''()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}})}''')
 for f in styles:pg.add_style_tag(content=(root/f).read_text())
 for f in scripts:pg.add_script_tag(content=(root/f).read_text())
 expect(pg.get_by_role('heading',name='Operations overview')).to_be_visible(); print('Dashboard initialized',flush=True)
 def nav(name): pg.locator('#nav').get_by_role('button',name=name,exact=True).click()
 nav('Document Centre');f=pg.locator('#doc-form');f.locator('[name=doc-booking]').select_option(index=1);f.locator('[name=doc-kind]').select_option('quotation');f.get_by_role('button',name='Generate preview').click();expect(pg.locator('#doc-output')).to_contain_text('NOT ISSUED');expect(pg.locator('#doc-output')).to_contain_text('45,000.00');pg.keyboard.press('Escape');expect(pg.locator('#doc-output')).to_be_empty();print('Quotation and Escape focus return',flush=True)
 f.locator('[name=doc-kind]').select_option('confirmation');f.get_by_role('button',name='Generate preview').click();expect(pg.locator('#doc-output')).to_contain_text('Booking confirmation');f.locator('[name=doc-booking]').select_option(index=2);f.get_by_role('button',name='Generate preview').click();expect(pg.locator('#doc-feedback')).to_contain_text('confirmed travel status');print('Confirmation status guard',flush=True)
 f.locator('[name=doc-kind]').select_option('receipt');f.get_by_role('button',name='Generate preview').click();expect(pg.locator('#doc-feedback')).to_contain_text('dated receipt');print('Opening balance not a receipt',flush=True)
 nav('Message Templates');f=pg.locator('#msg-form');f.locator('[name=doc-booking]').select_option(index=1);f.locator('[name=msg-template]').select_option('quotation_email');f.get_by_role('button',name='Prepare editable draft').click();expect(pg.locator('[name=draft-body]')).to_have_value(re.compile('45000.00'));expect(pg.locator('#msg-output')).to_contain_text('not sent');f.locator('[name=msg-body]').fill('{{unknown_token}}');f.get_by_role('button',name='Apply session template').click();expect(pg.locator('#doc-feedback')).to_contain_text('Unknown variables');print('Editable draft and unknown token protection',flush=True)
 nav('Settings');pg.locator('[name=phone]').fill('+00 demo');pg.get_by_role('button',name='Apply session settings').click();expect(pg.locator('#doc-feedback')).to_contain_text('Session settings applied');nav('Staff & Permissions');expect(pg.locator('.doc-matrix tbody tr')).to_have_count(33);print('Session settings and 33-row reference matrix',flush=True)
 for width in (360,390,768,1024,1366,1440):
  pg.set_viewport_size({'width':width,'height':900});assert pg.evaluate('document.documentElement.scrollWidth-innerWidth')<=1,width
 print('Matrix overflow six widths',flush=True);assert not errs,errs;b.close()

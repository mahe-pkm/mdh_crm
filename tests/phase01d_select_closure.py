import json
from pathlib import Path

import browser_qa as qa
from playwright.sync_api import expect, sync_playwright

OUT = Path("reports/evidence/phase-01d-closure")
OUT.mkdir(parents=True, exist_ok=True)
qa.EVIDENCE = OUT

def inspect(page, region, other, target):
    controls = page.locator(region).locator("select:visible")
    assert controls.count()
    assert other.bounding_box()["height"] == target
    for control in controls.all():
        metrics = control.evaluate("""node => {
          const style = getComputedStyle(node);
          const arrow = getComputedStyle(node.parentElement, '::after');
          const picker = getComputedStyle(node, '::picker-icon');
          return {
            height: node.getBoundingClientRect().height,
            width: node.getBoundingClientRect().width,
            mode: style.appearance, gap: parseFloat(style.paddingRight),
            caret: arrow.content, position: arrow.position, native: picker.display,
            overflow: node.scrollHeight > node.clientHeight + 1
          }
        }""")
        assert metrics["height"] == target and metrics["width"] >= 44, metrics
        assert metrics["mode"] == "none" and metrics["gap"] >= 30, metrics
        assert metrics["caret"] == '""' and metrics["position"] == "absolute", metrics
        assert metrics["native"] in ("none","") and not metrics["overflow"], metrics
    assert qa.scroll_width(page) == 0

def keyboard(page, control, initial, following):
    control.focus()
    expect(control).to_be_focused()
    assert control.evaluate("""el => {
        const s=getComputedStyle(el);
        return s.outlineStyle === 'solid' && parseFloat(s.outlineWidth)>0;
    }""")
    expect(control).to_have_value(initial)
    page.keyboard.press("ArrowDown")
    expect(control).to_have_value(following)

def run_case(page, channel, width):
    target = 44 if width <= 800 else 38
    qa.nav(page,"Bookings")
    inspect(page,".toolbar",page.locator("#search"),target)
    keyboard(page,page.locator("#status"),"","Inquiry")
    page.screenshot(path=OUT/f"{channel}-{width}-register.png",animations="disabled")
    qa.new(page)
    inspect(page,"#booking",qa.field(page,"name"),target)
    keyboard(page,qa.field(page,"source"),"","WhatsApp")
    page.screenshot(path=OUT/f"{channel}-{width}-editor.png",animations="disabled")

if __name__=="__main__":
    versions = {}
    with sync_playwright() as pw:
        for channel in ("msedge","chrome"):
            browser = pw.chromium.launch(channel=channel)
            versions[channel] = browser.version
            for width in (390,768,1440):
                qa.case(browser,f"{channel} QA-004 at {width}px",lambda page: run_case(page,channel,width),width)
            browser.close()
    (OUT/"select-compatibility.json").write_text(json.dumps({"versions":versions,"cases":qa.RESULTS},indent=2),encoding="utf-8")
    raise SystemExit(any(row["status"]!="PASS" for row in qa.RESULTS))

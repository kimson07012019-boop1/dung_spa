"""Local front-end regression for week selection and existing booking forms."""
import os

from playwright.sync_api import expect, sync_playwright
from test_stock import login

url = os.getenv("SPA_TEST_URL", "http://localhost:8795")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width":1366,"height":850}, timezone_id="Asia/Ho_Chi_Minh")
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda e:errors.append(str(e)))
    login(page,url)
    page.click("#nav-cal")
    page.evaluate("""() => {
      selectedDateStr='2026-12-31';
      calDate=new Date(selectedDateStr+'T12:00');
      const a={id:'fixture',name:'An',phone:'0123456789',service:'Sáng',history:[],
       visits:[{session:1,time:'2026-12-28T09:00'}],usedSessions:1,totalSessions:4,price:20000,
       deposit:0,address:'',time:'2026-12-31T09:15'};
      appointments=[a,{...a,id:'second',time:'2026-12-31T09:25',visits:[]}];
      renderCalendar();
    }""")
    expect(page.locator(".week-head button")).to_have_count(7)
    expect(page.locator(".week-head button").first).to_have_attribute("data-date","2026-12-28")
    expect(page.locator(".week-head button").last).to_have_attribute("data-date","2027-01-03")
    expect(page.locator(".week-cell.chosen .week-event")).to_have_count(2)
    expect(page.locator(".week-event.mc-done")).to_have_count(1)
    page.click('[data-slot="2027-01-02T16:30"]')
    expect(page.locator("#inp-time")).to_have_value("2027-01-02T16:30")
    page.fill("#inp-name","Mỹ Linh")
    page.click("#booking .pick-time")
    page.click('#picker-grid [data-slot="2026-12-31T09:30"]')
    expect(page.locator("#inp-time")).to_have_value("2026-12-31T09:30")
    expect(page.locator("#inp-name")).to_have_value("Mỹ Linh")
    expect(page.locator("#conflict-warning")).to_be_visible()
    page.click("#cancel-add")
    page.click('[data-jump="7"]')
    expect(page.locator(".week-head button").first).to_have_attribute("data-date","2027-01-04")
    page.click('[data-jump="-7"]')
    page.click('[data-mode="month"]')
    expect(page.locator("#cal-days-grid")).to_be_visible()
    page.click('[data-day="2027-01-01"]')
    page.click('[data-mode="week"]')
    expect(page.locator(".week-head [aria-pressed=true]")).to_have_attribute("data-date","2027-01-01")
    for w in (320,390,760,960,1140,1366):
        page.set_viewport_size({"width":w,"height":800})
        assert page.evaluate("document.body.scrollWidth<=innerWidth"),w
        assert page.evaluate("new Set([...document.querySelectorAll('.week-head button')].map(b=>b.offsetTop)).size===1"),w
    page.set_viewport_size({"width":390,"height":844})
    page.click('[data-date="2026-12-31"]')
    page.locator(".week-event:visible").first.click()
    expect(page.locator("#profile")).to_be_visible()
    page.keyboard.press("Escape")
    page.click('[data-range="hours"]')
    page.click('[data-slot="2026-12-31T23:30"]')
    expect(page.locator("#inp-time")).to_have_value("2026-12-31T23:30")
    page.click("#cancel-add")
    page.evaluate("nextVisit('fixture')")
    page.click("#modal-next-apt .pick-time")
    page.click('#picker-grid [data-slot="2027-01-07T11:00"]')
    expect(page.locator("#next-apt-time")).to_have_value("2027-01-07T11:00")
    page.keyboard.press("Escape")
    page.click("#week-board [data-jump=today]")
    assert page.evaluate("currentDay()===selectedDateStr")
    assert not errors,errors
    browser.close()
    print("Weekly picker, overlap display, mobile, conflicts, month, new year and next visit passed")

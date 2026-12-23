"""Dashboard UI and calculations. Fixtures stay in the local browser."""
import os

from playwright.sync_api import expect, sync_playwright
from test_stock import login

url = os.getenv("SPA_TEST_URL", "http://localhost:8795")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    page.set_default_timeout(6000)
    errors, saves = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda r: saves.append(r.url) if r.url.endswith("/api/admin/save") else None)
    login(page, url)
    expect(page.locator("#tab-home")).to_be_visible()
    page.evaluate("""() => {appointments=[]; renderHome()}""")
    expect(page.locator("#today-list")).to_contain_text("Chưa có")
    expect(page.locator(".overview .rose strong")).to_have_text("—")
    page.evaluate("""() => {
      const today=currentDay();
      const now=new Date();
      const prev=toLocalDateStr(new Date(now.getFullYear(),now.getMonth()-1,1)).slice(0,7);
      const tomorrow=toLocalDateStr(new Date(now.getFullYear(),now.getMonth(),now.getDate()+1));
      const a={id:"a",name:"Mai",phone:"0900 000 012",service:"Serum",price:400000,deposit:150000,
        usedSessions:1,totalSessions:2,time:tomorrow+"T10:00",saleMonth:prev,
        visits:[{time:today+"T08:00",session:1}],address:"",history:[]};
      appointments=[a,{...a,id:"b",phone:"+84900000012",time:today+"T09:00",totalSessions:1,
        visits:[],saleMonth:today.slice(0,7)}, {...a,id:"c",name:"Ngọc <An>",phone:"0930000000",
        visits:[],time:today+"T10:30",totalSessions:1,saleMonth:today.slice(0,7)}];
      renderHome();
    }""")
    expect(page.locator("#today-list .home-item")).to_have_count(3)
    expect(page.locator("#recent .home-item")).to_have_count(2)
    expect(page.locator(".overview .rose strong")).to_have_text("50%")
    expect(page.locator(".overview .apricot strong")).to_contain_text("300.000")
    expect(page.locator("#earnings-info strong")).to_contain_text("450.000")
    for period in ["3","6","12"]:
        page.select_option("#period", period)
        expect(page.locator(".plot button")).to_have_count(int(period))
        page.locator(".plot button").nth(-2).tap()
        expect(page.locator(".plot [aria-pressed=true]")).to_contain_text("150.000")
    page.locator("#today-list .home-item").first.tap()
    expect(page.locator("#profile h2")).to_have_text("Mai")
    page.keyboard.press("Escape")
    page.fill("#quick-query","Ngọc")
    expect(page.locator("#suggestions .home-item")).to_contain_text("Ngọc <An>")
    page.locator("#suggestions .home-item").tap()
    expect(page.locator("#profile h2")).to_have_text("Ngọc <An>")
    page.keyboard.press("Escape")
    page.fill("#quick-query","Serum")
    page.press("#quick-query","Enter")
    expect(page.locator(".apt-item")).to_have_count(3)
    for button, destination in [
        (".overview .sky", "#tab-cal"),
        (".overview .rose", "#tab-list"),
        (".overview .lilac", "#tab-list"),
        (".overview .apricot", "#tab-rev"),
        (".shortcuts .rose", "#week-board"),
        (".shortcuts .sky", "#tab-list"),
        (".shortcuts .lilac", "#srv"),
        (".shortcuts .apricot", "#stock-dialog"),
    ]:
        page.click("#nav-home")
        page.click(button)
        expect(page.locator(destination)).to_be_visible()
        if button == ".overview .rose":
            expect(page.locator(".apt-item")).to_have_count(2)
        if button == ".overview .lilac":
            expect(page.locator(".apt-item")).to_have_count(1)
        page.keyboard.press("Escape")
    page.click("#nav-home")
    for width in [320,390,480,600,768,912,960,1024,1140,1280,1366,1536]:
        page.set_viewport_size({"width": width,"height": 840})
        assert page.evaluate("document.body.scrollWidth<=innerWidth"),width
        assert page.evaluate("""Array.from(document.querySelectorAll('.axis span'))
             .every(label=>label.offsetHeight<24)"""),width
    assert not errors and not saves, (errors, saves)
    browser.close()
    print("Dashboard, active packages, return visits, charts, search, shortcuts and layouts passed")

"""Multi-service bookings. Use only with an empty local Wrangler database."""
import os
from playwright.sync_api import sync_playwright, expect
from test_stock import login, save

url = os.getenv("SPA_TEST_URL", "http://localhost:8795")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium")
    t = browser.new_page(viewport={"width": 1440, "height": 900})
    t.set_default_timeout(7000)
    errors = []
    t.on("pageerror", lambda e: errors.append(str(e)))
    login(t, url)
    assert t.request.post(url + "/api/read", data={}).status == 410
    assert t.locator('a[href="/moc"]').count() == 0
    initial = t.evaluate("bookData()")
    assert not initial["appointments"]
    try:
        t.click("#nav-cal")
        t.click("#nav-add")
        t.fill("#inp-name", "Khách thử")
        t.fill("#inp-phone", "0900000000")
        t.click("#categories button:last-child")
        t.locator(".chip").first.click()
        t.click("#categories button:nth-child(2)")
        t.locator(".chip").first.click()
        expect(t.locator("#amount")).to_contain_text("1.350.000")
        t.locator(".order button").last.click()
        expect(t.locator("#amount")).to_contain_text("1.200.000")
        t.locator(".chip").first.click()
        for width in [320,390,768,900,1052,1280,1500]:
            t.set_viewport_size({"width":width,"height":860})
            assert t.evaluate("document.body.scrollWidth<=innerWidth"),width
        t.fill("#inp-deposit", "1250000")
        save(t, t.locator("#save-booking"))
        t.wait_for_selector("#tab-cal")
        t.reload()
        t.wait_for_selector("#desk")
        rows = t.evaluate("appointments")
        assert [a["deposit"] for a in rows] == [1200000,50000]
        assert [a["totalSessions"] for a in rows] == [10,1]
        assert rows[0]["time"] == rows[1]["time"]
        t.evaluate("openAppointment(appointments[1].id)")
        t.click('[onclick^="editAppointment"]')
        t.fill('[data-key="price"]', "175000")
        save(t, t.locator("#save-booking"))
        t.wait_for_selector("#tab-cal")
        assert t.evaluate("appointments.map(a=>a.price)") == [1200000,175000]
        assert not errors, errors
    finally:
        t.evaluate("async data=>{const {rev}=await request('read');await request('save',{data,rev})}", initial)
    print("Legacy access removal, multiple services, payments, editing and layout passed")

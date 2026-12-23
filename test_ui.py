"""Check branding, mobile gestures and reduced motion against local Wrangler."""
import os
from playwright.sync_api import expect, sync_playwright
from test_stock import login


def pull(page, distance):
    grip = page.locator("dialog[open] .sheet-grip")
    expect(grip).to_have_count(1)
    page.wait_for_function("!document.querySelector('dialog[open]').style.translate")
    box = grip.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + 16
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x, y + distance, steps=5)
    page.mouse.up()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.set_default_timeout(5000)
    errors, saves = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: saves.append(r.url) if r.url.endswith("/api/admin/save") else None)
    login(page, os.getenv("SPA_TEST_URL", "http://localhost:8795"))
    expect(page.locator("#brand")).to_have_text("LaHi Skinlab")
    assert page.evaluate("businessName('Dung Spa')") == "LaHi Skinlab"
    assert page.evaluate("businessName('An Nhiên')") == "An Nhiên"
    for motion in ("no-preference", "reduce"):
        page.emulate_media(color_scheme="dark", reduced_motion=motion)
        page.click("#nav-stock")
        page.click("#new-stock")
        dialog = page.locator("#stock-dialog")
        page.fill("#stock-name", "Test")
        pull(page, 5)
        expect(dialog).to_be_visible()
        pull(page, 245)
        expect(dialog).to_be_hidden()
        page.click("#nav-set")
        page.click("#tab-set .card h2 button")
        expect(page.locator("#srv .sheet-grip")).to_be_visible()
        page.set_viewport_size({"width": 1120, "height": 800})
        expect(page.locator("#srv .sheet-grip")).to_have_count(0)
        page.keyboard.press("Escape")
        expect(page.locator("#srv")).to_be_hidden()
        page.set_viewport_size({"width": 390, "height": 844})
    assert not saves and not errors, (saves, errors)
    browser.close()
    print("Brand, mobile sheet, reduced motion and dialog resizing passed")

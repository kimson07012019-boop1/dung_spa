"""Run with python test_stock.py against local Wrangler and its development D1."""

import os
import re
from pathlib import Path
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright


def login(page, url):
    if not re.fullmatch(r"http://localhost:\d{1,5}", url):
        raise ValueError("This test only runs against local Wrangler.")
    password = next(
        line.split("=", 1)[1].strip().strip("'\"")
        for line in Path(__file__).with_name(".dev.vars").read_text().splitlines()
        if line.startswith("ADMIN_PASSWORD=")
    )
    page.goto(url)
    page.fill("#email", "admin@gmail.com")
    page.fill("#key", password)
    page.click("#login")
    expect(page.locator("#desk")).to_be_visible()


def save(page, button):
    with page.expect_response("**/api/admin/save") as response:
        button.click()
    assert response.value.ok, response.value.status


def cleanup(page, name):
    # A failed UI assertion must not leave test data or revert unrelated changes.
    page.evaluate(
        """async name => {
          const {data, rev} = await request('read');
          if (!data?.inventory?.some(item => item.name === name)) return;
          data.inventory = data.inventory.filter(item => item.name !== name);
          await request('save', {data, rev});
        }""",
        name,
    )


def main():
    url = os.getenv("SPA_TEST_URL", "http://localhost:8795").rstrip("/")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path="/usr/bin/chromium")
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.set_default_timeout(7000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        login(page, url)
        name = f"Serum {uuid4().hex[:12]}"
        try:
            check_stock(page, name)
            assert not errors, errors
        finally:
            cleanup(page, name)
            browser.close()
    print("Stock smoke test passed")


def check_stock(page, name):
    row = page.locator("#stock-list .stk-row").filter(has_text=name)
    remaining = row.locator(".stk-uses")
    submit = page.locator("#stock-dialog button[type=submit]")
    page.click("#nav-stock")
    page.click("#new-stock")
    page.fill("#stock-name", name)
    page.select_option("#stock-unit", "ml")
    # An unscaled float calculation can incorrectly give 11 uses instead of 12.
    page.fill("#stock-quantity", "1,2")
    page.fill("#stock-dose", "0.1")
    page.fill("#stock-threshold", "3")
    save(page, submit)
    expect(remaining).to_contain_text("12 lượt")
    assert page.evaluate("document.body.scrollWidth <= innerWidth")

    row.locator(".stk-use").click()
    page.fill("#stock-uses", "13")
    submit.click()
    expect(page.locator("#stock-error")).to_be_visible()
    page.fill("#stock-uses", "10")
    save(page, submit)
    expect(remaining).to_contain_text("2 lượt")
    page.click("#tab-stock [data-filter=low]")
    expect(row.locator(".stk-state")).to_have_text("Sắp hết")
    page.click("#tab-stock [data-filter=all]")

    row.locator(".stk-in").click()
    page.fill("#stock-amount", "0,35")
    save(page, submit)
    expect(remaining).to_contain_text("5 lượt")
    page.click("#tab-stock [data-filter=low]")
    expect(row).to_have_count(0)
    page.set_viewport_size({"width": 1280, "height": 840})
    page.reload()
    page.click("#nav-stock")
    expect(remaining).to_contain_text("5 lượt")
    product = page.evaluate("name => inventory.find(p => p.name === name)", name)
    assert product["quantity"] == 550
    assert [entry["delta"] for entry in product["history"]][-2:] == [-1000, 350]
    status = page.evaluate(
        """async name => {
          const book = await request('read');
          book.data.inventory.find(item => item.name === name).quantity = -1;
          const result = await fetch('/api/admin/save', {
            method: 'POST', headers: {'Content-Type':'application/json'},
            body: JSON.stringify(book)
          });
          return result.status;
        }""",
        name,
    )
    assert status == 400, "Server must reject a negative stock balance"

    row.locator(".stk-detail").click()
    page.click("#stock-delete")
    page.click("#popup-cancel")
    page.click("#stock-delete")
    save(page, page.locator("#popup-accept"))
    expect(row).to_have_count(0)
    page.reload()
    page.click("#nav-stock")
    expect(row).to_have_count(0)


if __name__ == "__main__":
    main()

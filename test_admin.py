"""Run only on an isolated, empty local D1, after test_stock.py."""
from playwright.sync_api import sync_playwright, expect
from test_stock import login, save
from datetime import date, timedelta
import os
from uuid import uuid4

url = os.getenv('SPA_TEST_URL','http://localhost:8795')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/chromium')
    t = b.new_page(viewport={'width':390,'height':844}, timezone_id='Asia/Ho_Chi_Minh')
    t.set_default_timeout(6000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('dialog',lambda d:d.accept())
    login(t,url)
    expect(t.locator('#tab-home')).to_be_visible()
    t.click('#nav-cal')
    expect(t.locator('#tab-cal')).to_be_visible()
    initial = t.evaluate('bookData()')
    assert not initial['appointments'] and not initial['inventory'], 'Requires empty test database'
    today = t.evaluate("currentDay()")
    future = (date.fromisoformat(today).replace(day=1)+timedelta(days=32)).replace(day=1).isoformat()
    name = 'Mai Anh '+uuid4().hex[:5]
    try:
        t.click('#nav-stock')
        t.click('#new-stock')
        t.fill('#stock-name','Serum')
        t.select_option('#stock-unit','ml')
        t.fill('#stock-quantity','10')
        t.fill('#stock-dose','2,5')
        save(t,t.locator('#stock-dialog button[type=submit]'))
        expect(t.locator('.stk-uses')).to_contain_text('4 lượt')
        t.click('#nav-cal')
        t.click('[data-action=book]')
        t.locator('.chip').nth(1).click()
        t.fill('#inp-name',name)
        t.fill('#inp-phone','0900000000')
        t.fill('#inp-time',today+'T09:30')
        t.fill('#inp-deposit','400000')
        save(t,t.locator('#save-booking'))
        t.click('.mc-visit')
        t.click('.btn-session')
        t.click('.stk-plus')
        t.click('#stock-dialog button[type=submit]')
        t.fill('#next-apt-time',future+'T10:00')
        save(t,t.locator('#modal-next-apt .btn-primary'))
        expect(t.locator('#modal-next-apt')).to_be_hidden()
        expect(t.locator('.mc-visit')).to_contain_text('Buổi 2/10')
        t.reload()
        t.click("#nav-cal")
        expect(t.locator('.mc-visit')).to_contain_text('Đã xong')
        expect(t.locator('.usage')).to_contain_text('Hiện còn 3 lượt')
        t.click('#nav-stock')
        expect(t.locator('.stk-uses')).to_contain_text('3 lượt')
        t.click('#nav-list')
        expect(t.locator('.apt-item')).to_contain_text('1/10 buổi')
        t.click('#nav-rev')
        expect(t.locator('#stat-unpaid')).to_contain_text('800.000')
        t.click('#nav-set')
        with t.expect_download() as download:
            t.click('text=Tải bản sao')
        t.click('text=Khôi phục')
        t.set_input_files('#restore-file',download.value.path())
        t.wait_for_function("document.getElementById('import-text').value.includes('inventory')")
        save(t,t.locator('#modal-import .btn'))
        expect(t.locator('.usage')).to_contain_text('Hiện còn 3 lượt')
        for tab in ['cal','stock','list','rev','set']:
            t.click('#nav-'+tab)
            assert t.evaluate('document.body.scrollWidth<=innerWidth'),tab
        t.set_viewport_size({'width':1280,'height':840})
        t.click('#nav-list')
        t.click('.apt-item')
        save(t,t.locator('.apt-actions .btn-del'))
        expect(t.locator('.apt-item')).to_have_count(0)
        assert not errors, errors
    finally:
        t.evaluate("""async data=>{const {rev}=await request('read');await request('save',{data,rev})}""",initial)
    t.click('.account button:last-child')
    t.wait_for_selector('#gate')
    print('Booking, stock, calendar history, revenue, backup and logout passed.')

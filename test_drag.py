"""Real mouse and emulated touch input against an isolated local D1."""
import os
from playwright.sync_api import sync_playwright, expect
from test_stock import login, save

url = os.getenv('SPA_TEST_URL','http://localhost:8795')

def select(t, mobile):
    t.click('#nav-cal')
    t.click('[data-range]')
    btn = t.locator('.chosen [data-slot$="T05:15"]')
    btn.evaluate("b=>b.scrollIntoView({block:'center'})")
    box=btn.bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    end=y+2*box['height']
    if mobile:
        session=t.context.new_cdp_session(t)
        def touch(name,pos):
            session.send("Input.dispatchTouchEvent",{"type":name,"touchPoints":[{"x":x,"y":pos}] if pos else []})
        touch('touchStart',end)
        t.wait_for_timeout(400)
        touch('touchMove',y)
        expect(t.locator('.time-preview')).to_have_text('05:15–05:45')
        touch('touchEnd',None)
    else:
        t.mouse.move(x,y)
        t.mouse.down()
        t.mouse.move(x,end,steps=8)
        expect(t.locator('.time-preview')).to_have_text('05:15–05:45')
        t.mouse.up()
    expect(t.locator('#inp-time-end')).to_have_value('05:45')
    assert t.input_value('#inp-time').endswith('T05:15')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for mobile in (True,False):
        t=b.new_page(viewport=dict(width=390 if mobile else 1440,height=850),has_touch=mobile,is_mobile=mobile)
        t.set_default_timeout(6000)
        login(t,url)
        data=t.evaluate('bookData()')
        assert not data['appointments']
        select(t,mobile)
        if mobile:
            t.close()
            continue
        try:
            t.fill('#inp-name','Demo')
            t.fill('#inp-phone','0900000000')
            t.locator('.chip').first.click()
            save(t,t.locator('#save-booking'))
            t.wait_for_selector('#tab-cal')
            t.reload()
            t.click('#nav-cal')
            expect(t.locator('.week-event')).to_contain_text('05:15–05:45')
            assert t.evaluate("appointments[0].duration===30")
            t.evaluate("bookDay(currentDay(),'05:45')")
            expect(t.locator('#conflict-warning')).to_be_hidden()
            t.evaluate("bookDay(currentDay(),'05:30')")
            expect(t.locator('#conflict-warning')).to_be_visible()
            t.fill('#inp-time-end','05:00')
            assert not t.evaluate("by('inp-time-end').checkValidity()")
        finally:
            t.evaluate("async data=>{const {rev}=await request('read');await request('save',{data,rev})}",data)
    print('Mouse, touch, save, reload and adjacent appointments passed')

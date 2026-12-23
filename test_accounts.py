"""Use only on an isolated local Wrangler D1. Creates a disabled test user."""
import os
from pathlib import Path
from uuid import uuid4
from playwright.sync_api import sync_playwright, expect
from test_stock import login

url = os.getenv("SPA_TEST_URL","http://localhost:8795")
secret = next(line.split("=",1)[1].strip().strip("'\"") for line in Path(__file__).with_name(".dev.vars").read_text().splitlines() if line.startswith("ADMIN_PASSWORD="))
email = "staff-"+uuid4().hex[:8]+"@example.com"


def post(page,path,body=None):
    return page.request.post(url+"/api/admin/"+path,headers={"Origin":url},data=body or {})


def change(page,current,new):
    page.fill("#current-password",current)
    page.fill("#next-password",new)
    page.fill("#confirm-password",new)
    page.click("#password-form .btn")
    expect(page.locator("#password-dialog")).to_be_hidden()


with sync_playwright() as p:
    browser=p.chromium.launch(executable_path="/usr/bin/chromium")
    owner=browser.new_page(viewport=dict(width=390,height=844))
    staff=browser.new_page(viewport=dict(width=1280,height=840))
    other=browser.new_page()
    errors=[]
    for tab in [owner,staff,other]:
        tab.set_default_timeout(8000)
        tab.on("pageerror",lambda error:errors.append(str(error)))
    owner.on("dialog",lambda d:(errors.append(d.type),d.dismiss()))
    login(owner,url)
    login(other,url)
    owner.click("#nav-set")
    owner.click("#new-account")
    owner.fill("#staff-email",email.upper())
    initial=owner.input_value("#staff-password")
    assert len(initial)>=12
    owner.click("#save-account")
    row=owner.locator(".staff-row").filter(has_text=email)
    expect(row).to_contain_text("Chờ đổi mật khẩu")
    assert post(owner,"create",dict(email=email,password=initial)).status==409
    assert post(owner,"reset",dict(email="admin@gmail.com",password=initial)).status==400
    assert initial not in post(owner,"accounts").text()
    assert "verifier" not in post(owner,"accounts").text()
    staff.goto(url)
    staff.fill("#email",email)
    staff.fill("#key",initial)
    staff.click("#login")
    expect(staff.locator("#password-dialog")).to_be_visible()
    assert "data" not in post(staff,"read").json()
    assert post(staff,"save").status==403
    assert post(staff,"accounts").status==403
    staff.keyboard.press("Escape")
    expect(staff.locator("#password-dialog")).to_be_visible()
    personal=uuid4().hex
    change(staff,initial,personal)
    expect(staff.locator("#tab-home")).to_be_visible()
    staff.click("#nav-set")
    expect(staff.locator("#new-account")).to_be_hidden()
    expect(staff.locator("#change-password")).to_be_visible()
    for path in ["accounts","create","reset","disable"]:
        assert post(staff,path,dict(email="staff@example.com",password=uuid4().hex)).status==403
    book=post(staff,"read").json()
    assert book["data"]==post(owner,"read").json()["data"]
    assert post(staff,"save",book).ok
    book=post(staff,"read").json()
    book["data"]["bankInfo"]="other"
    assert post(staff,"save",book).status==403
    assert post(other,"login",dict(email=email,password=initial)).status==401
    assert post(other,"login",dict(email=email,password=personal)).ok
    assert post(staff,"password",dict(current=initial,password=uuid4().hex)).status==400
    staff.click("#change-password")
    new=uuid4().hex
    change(staff,personal,new)
    assert post(other,"read").status==401
    assert post(other,"login",dict(email=email,password=new)).ok
    row.locator(".reset-staff").click()
    reset=owner.input_value("#staff-password")
    owner.click("#save-account")
    expect(owner.locator("#account-dialog")).to_be_hidden()
    assert post(staff,"read").status==401
    assert post(other,"login",dict(email=email,password=new)).status==401
    assert post(other,"login",dict(email=email,password=reset)).json()["user"]["temporary"]
    row.locator(".toggle-staff").click()
    owner.click("#popup-accept")
    expect(row).to_contain_text("Đã khóa")
    assert post(other,"read").status==401
    assert post(other,"login",dict(email=email,password=reset)).status==401
    row.locator(".toggle-staff").click()
    owner.click("#popup-accept")
    expect(row).to_contain_text("Chờ đổi mật khẩu")
    assert post(other,"login",dict(email=email,password=reset)).ok
    row.locator(".toggle-staff").click()
    owner.click("#popup-accept")
    expect(row).to_contain_text("Đã khóa")
    # Test the owner change only with a development secret we can restore.
    if 8<=len(secret)<=128:
        login(other,url)
        new=uuid4().hex
        owner.click("#change-password")
        try:
            change(owner,secret,new)
            assert post(other,"read").status==401
            assert post(other,"login",dict(email="admin@gmail.com",password=secret)).status==401
            assert post(other,"login",dict(email="admin@gmail.com",password=new)).ok
        finally:
            assert post(owner,"password",dict(current=new,password=secret)).ok
    assert not errors, errors
    browser.close()
    print("Temporary passwords, staff access, owner changes, reset, locking and session revocation passed")

from playwright.sync_api import sync_playwright
import urllib.request, urllib.error, json
url='http://localhost:8790'
def call(action,key='',expected=200,**data):
    try: r=urllib.request.urlopen(urllib.request.Request(url+"/api/"+action,json.dumps(data).encode(),{"Authorization":key,"Content-Type":"application/json"}))
    except urllib.error.HTTPError as e: r=e
    assert r.status==expected,(action,r.status)
    return json.load(r)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=b.new_page(viewport={'width':375,'height':810})
    t.set_default_timeout(4000)
    t.on('pageerror',lambda e: print(e))
    t.on('dialog',lambda d:(print(d.message),d.dismiss()))
    t.goto(url+'/moc')
    t.click('#change')
    t.fill('#business','Mộc');t.click('#register')
    key=t.locator('dialog input').input_value()
    t.click('dialog button')
    t.click('#add')
    for f,v in [('name','An'),('service','Spa'),('price','250000')]:t.fill('[name='+f+']',v)
    t.select_option('form select','Đã thu');t.click('dialog form .primary')
    t.wait_for_selector('.row');t.reload();t.wait_for_selector('.row')
    assert '250.000' in t.inner_text('aside')
    assert t.evaluate('document.body.scrollWidth')<=375
    u=b.new_page();u.goto(url+'/moc');u.fill('#key',key);u.click('#login');u.wait_for_selector('.row')
    print('two devices ok')
    call('branch',key,name='B')
    a,c=[s['id'] for s in call('account',key)['sites']]
    staff=call('invite',key,site=a,name='Linh')['key']
    other=call('register',name='Other')['key']
    call('read',other,403,site=a)
    call('read',staff,403,site=c)
    x=call('read',key,site=a)
    call('save',key,site=a,data=x['data']+[dict(k=4,name='tea',status='Chi',date='2026-01-01',price='2000')],rev=x['rev'])
    call('save',key,409,site=a,**x)
    y=call('read',staff,site=a)
    assert len(y['data'])==1
    call('save',staff,403,site=a,rev=y['rev'],data=[])
    y['data'].append(dict(k=2,name='Mai'))
    call('save',staff,site=a,**y)
    assert len(call('read',key,site=a)['data'])==3
    call('remove',key,uid=call('account',key)['staff'][0]['uid'])
    call('account',staff,401)
    print('isolation, staff, revocation, conflict ok')

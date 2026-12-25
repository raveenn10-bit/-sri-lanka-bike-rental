# Local browser test of the whole system: every public page, every admin/ERP tab and the POS from registration to return. Never point it at production.
import json, re, subprocess, time, datetime as dt
from playwright.sync_api import sync_playwright
B="http://localhost:8799"; F=[]
def t(n,c,i=""):
    print(("PASS " if c else "FAIL ")+n+("" if c else f" -> {str(i)[:400]}")); c or F.append(n)
def sql(q):
    o=subprocess.run(["npx","wrangler","d1","execute","DB","--local","--json","--command",q],capture_output=True,text=True)
    try: return json.loads(o.stdout)[0]["results"]
    except Exception: raise SystemExit("SQL ERR "+o.stdout[-400:])
import hashlib
def last_otp():  # local SMS is simulated: set a known code on the newest OTP
    r=sql("SELECT id FROM otp_codes ORDER BY created_at DESC, rowid DESC LIMIT 1")[0]["id"]; h=hashlib.sha256((r+"123456").encode()).hexdigest(); sql(f"UPDATE otp_codes SET code_hash='{h}' WHERE id='{r}'"); return r
now=dt.datetime.utcnow(); Z=lambda d:(now+dt.timedelta(days=d)).strftime("%Y-%m-%dT%H:%M:00.000Z")
M="11111111-1111-1111-1111-111111111101"
sql("PRAGMA foreign_keys=OFF; DELETE FROM payments; DELETE FROM bookings; DELETE FROM job_cards; DELETE FROM spare_parts; DELETE FROM bike_units; DELETE FROM customers; DELETE FROM otp_codes; DELETE FROM staff; UPDATE settings SET value='1' WHERE setting_key='otp.required';")
sql(f"UPDATE bike_models SET available_quantity=1 WHERE is_active=1"); sql(f"INSERT INTO bookings (id,booking_number,model_id,customer_name,customer_phone,rental_plan,pickup_at,return_at,estimated_rental_lkr,deposit_lkr,status) VALUES ('hold','BK-T-HOLD','{M}','Test Holder','0779998887','daily','{Z(0.5)}','{Z(1.5)}',0,0,'approved')")
open("/tmp/doc.jpg","wb").write(__import__("base64").b64decode("/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="))
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":1280,"height":850}); g=c.new_page(); log=[]
    g.on("pageerror",lambda e:log.append("JS "+str(e))); g.on("console",lambda m:log.append("CON "+m.text) if m.type=="error" and "ERR_TUNNEL" not in m.text and "favicon" not in m.text and not re.search(r"status of 4\d\d",m.text) else None)
    g.on("response",lambda r:log.append(f"{r.status} {r.url}") if r.status>=500 and "localhost" in r.url else None)
    def clean(n):
        e=[x for x in log if "net::" not in x]; log.clear(); t(n+": no errors",not e,e[:3])
    # ---- public site
    sm=re.findall(r"<loc>https?://[^/]+(/?[^<]*)</loc>",g.request.get(B+"/sitemap.xml").text()); pages=[x or "/" for x in sm]+["/my-booking","/customer/login","/customer/register","/customer-login","/privacy","/terms"]
    bad=[]
    for u in dict.fromkeys(pages):
        r=g.goto(B+u); h=g.locator("h1").count(); w=g.evaluate("document.documentElement.scrollWidth-innerWidth")
        if r.status!=200 or h<1 or w>1: bad.append((u,r.status,h,w))
    t(f"{len(set(pages))} public pages open",not bad,bad); clean("public pages")
    for u in ("/robots.txt","/llms.txt","/manifest.json","/apple-touch-icon.png","/api/catalogue","/api/fx","/api/locations","/api/version"): t(u,g.request.get(B+u).status==200)
    for u in ("/keyfile.json","/no-such-page","/x/phpinfo.php"): t(f"{u} is 404",g.request.get(B+u).status==404,g.request.get(B+u).status)
    for u in ("/api/pos","/api/admin/bookings","/api/admin/members","/api/admin/finance","/api/workshop","/api/admin/staff","/api/admin/backup","/api/pos/bookings","/api/admin/doc?key=customer-docs/x.jpg"): t(f"{u} blocked without login",g.request.get(B+u).status in (401,403),g.request.get(B+u).status)
    log.clear()
    # ---- admin: every section and tab
    def login(portal,u,pw):
        g.goto(f"{B}/{portal}/login"); g.get_by_label("Username").fill(u); g.get_by_label("Password",exact=True).fill(pw); g.keyboard.press("Enter"); g.wait_for_url(f"{B}/{portal}")
    def tabs(who):
        side=g.locator("aside nav button, aside button").all_inner_texts(); seen=0
        for name in [x.strip() for x in side if x.strip() and x.strip() not in("Sign out",)]:
            g.locator("aside").get_by_role("button",name=name,exact=True).click(); g.wait_for_timeout(250)
            for i in range(g.locator("header button:visible").count()):
                x=g.locator("header button:visible").nth(i); n=x.inner_text()
                x.click(); g.wait_for_timeout(450); seen+=1
                body=g.locator("main").inner_text() if g.locator("main").count() else g.locator("body").inner_text()
                if re.search(r"undefined|NaN|\[object|No finance access",body): F.append(f"{who} {name}/{n}"); print("FAIL",who,name,n)
            clean(f"{who} › {name}")
        t(f"{who}: tabs opened",seen>5,(seen,side))
    login("admin","Admin","Admin2026"); g.wait_for_timeout(800); tabs("admin")
    r=g.evaluate("""async()=>{const r=await fetch('/api/admin/staff',{method:'POST',body:JSON.stringify({full_name:'M',username:'mgr1',password:'Test12345',role:'manager',permissions:['rentals','pos','customers','fleet','website','reports']})});return r.status}"""); t("create manager",r==200,r)
    c.clear_cookies(); login("admin","mgr1","Test12345"); g.wait_for_timeout(600); tabs("manager")
    # ---- POS as manager: register customer with documents, OTPs
    g.goto(B+"/pos"); g.get_by_role("button",name="Customers").click(); g.get_by_role("button",name="+ Add customer").click()
    fill=lambda l,v:g.get_by_label(l,exact=True).fill(v); box=lambda s:g.locator("div.rounded-xl.border.p-2",has_text=s)
    fill("Full name (as on NIC)","Kamal Perera"); fill("NIC / Passport no.","901234567V"); fill("Phone","0771112223"); fill("Guarantor name","Nimal"); fill("Guarantor phone","0774445556")
    for d in ("Photo — customer","Licence — front","NIC / Passport — front","Utility bill"):
        if box(d).count(): box(d).first.locator("input[type=file]").nth(1).set_input_files("/tmp/doc.jpg"); g.wait_for_timeout(500)
    gate=lambda k:g.locator("div.border-amber-200",has_text="OTP verification").nth(k)
    def verify(k):
        gate(k).locator("input").fill(""); last_otp(); gate(k).locator("input").fill("123456"); gate(k).get_by_role("button",name="Verify").click(); g.wait_for_timeout(900)
    g.get_by_role("button",name="Send OTP").last.click(); g.wait_for_timeout(900); verify(1)
    g.get_by_role("button",name="Send OTP").first.click(); g.wait_for_timeout(900); verify(0)
    g.get_by_role("button",name="Save",exact=True).click() if g.get_by_role("button",name="Save",exact=True).count() else None
    g.get_by_text("Saved ✓").first.wait_for(timeout=10000); t("register customer with documents + 2 OTPs",len(sql("SELECT 1 FROM customers WHERE phone='0771112223' AND photo_key IS NOT NULL"))==1); clean("customer registration")
    # ---- the client's problem: bike held by a booking
    g.get_by_role("button",name="➕ New rental").click(); g.locator("button",has_text="Honda Dio BS3").first.click(); g.get_by_placeholder("Search NIC or phone").fill("0771112223"); g.locator("button:has(svg.lucide-search)").first.click(); g.get_by_text("Customer loaded ✓").wait_for()
    g.get_by_role("alert").get_by_text("Test Holder").wait_for(); st=g.get_by_role("button",name=re.compile("^Start rental")); t("bike held by a booking: reason shown, start blocked",st.is_disabled() and g.get_by_text("is free for these dates — see the list").is_visible() and g.locator("button",has_text="Honda Dio BS3").get_by_text("Not free for these dates").count()==1); g.screenshot(path="/tmp/p1.png")
    g.set_viewport_size({"width":390,"height":844}); g.wait_for_timeout(200); t("reason visible on phone",g.get_by_text("is free for these dates — see the list").is_visible()); g.screenshot(path="/tmp/p2.png"); g.set_viewport_size({"width":1280,"height":850})
    g.get_by_role("alert").get_by_role("button",name="Open").click(); g.get_by_text("BK-T-HOLD").first.wait_for(); t("Open jumps to the booking",g.get_by_text("Hand over & start rental").count()==1)
    sql("DELETE FROM bookings WHERE id='hold'"); g.get_by_role("button",name="➕ New rental").click(); g.locator("button",has_text="Honda Dio BS3").get_by_text("1 free for these dates").wait_for(); t("after the booking is deleted the bike is free again",True)
    # ---- start: no connection, wrong path, OTP, expired OTP
    g.locator("button",has_text="Honda Dio BS3").first.click(); g.get_by_label("Number plate").fill("bfu6238"); g.get_by_label("Advance received (Rs)").fill("1000")
    g.route("**/api/pos",lambda r:r.abort()); st.click(); g.get_by_text("No connection").wait_for(); t("offline: message, button usable again",st.is_enabled()); g.unroute("**/api/pos")
    g.route("**/api/pos",lambda r:r.fulfill(status=500,content_type="text/html",body="<html>")); st.click(); g.get_by_text("could not finish this (500)").wait_for(); t("server error: message, not stuck",st.is_enabled()); g.unroute("**/api/pos"); log.clear()
    st.click(); g.wait_for_timeout(1500); print("   status:",g.locator("p[role=status]").inner_text()); g.get_by_text("Customer verification needed").wait_for(timeout=5000); g.wait_for_timeout(700); i=last_otp()
    # verify, but make the code stale before the start reaches the server
    hit=[]
    def stale(r):
        if not hit: hit.append(1); sql(f"UPDATE otp_codes SET used=1 WHERE id='{i}'")
        r.continue_()
    g.route("**/api/pos",stale)
    gate(0).locator("input").fill("123456"); gate(0).get_by_role("button",name="Verify").click(); g.get_by_text("New 6-digit code").or_(g.get_by_text("SMS status")).first.wait_for(timeout=15000); g.wait_for_timeout(500)
    g.unroute("**/api/pos"); n=last_otp(); t("expired verification: a new code is sent, not stuck",n!=i and gate(0).locator("input").is_visible())
    gate(0).locator("input").fill("123456"); gate(0).get_by_role("button",name="Verify").click(); g.get_by_text("Rental started").wait_for(timeout=15000); t("RENTAL STARTS",True)
    r=sql("SELECT * FROM bookings")[0]; t("saved: active, plate, advance",r["status"]=="active" and r["unit_plate"]=="BFU 6238" and r["paid_lkr"]==1000,r); clean("start rental")
    g.get_by_role("button",name="New sale").click(); g.locator("button",has_text="Honda Dio BS3").get_by_text("Not free for these dates").wait_for(); t("fleet updates after start",True)
    # ---- extend + pay, returns due, return
    g.get_by_role("button",name="Bookings / Extend / Pay").click(); g.locator("button",has_text="BFU 6238").first.click(); g.get_by_label("Payment received now (Rs)").fill("500"); g.get_by_role("button",name="Take payment").click(); g.get_by_text("Saved (active)").wait_for(); t("take payment",sql("SELECT paid_lkr p FROM bookings")[0]["p"]==1500)
    g.get_by_role("button",name="Returns due").click(); g.get_by_text("Bikes coming back").wait_for(); clean("extend / pay / returns due")
    g.get_by_role("button",name="Return bike").click(); g.locator("button",has_text="BFU 6238").first.click(); g.wait_for_timeout(300); g.get_by_role("button",name="Complete return").click(); g.get_by_text("Select a 1–5 star").first.wait_for(); t("return needs a rating",True)
    g.locator("button",has_text=re.compile("^[★☆]$")).nth(4).click(); g.get_by_role("button",name="Complete return").click(); g.get_by_text(re.compile(r"Saved \((returned|completed)\)")).wait_for(); t("RETURN BIKE",sql("SELECT rating r FROM bookings")[0]["r"]==5); clean("return")
    # ---- future booking then handover
    g.get_by_role("button",name="Bookings / Extend / Pay").click(); g.get_by_role("button",name=re.compile("New booking")).click(); clean("booking form")
    x=g.evaluate("""async([m,a,b])=>{const r=await fetch('/api/pos/bookings',{method:'POST',body:JSON.stringify({customer_name:'Kamal Perera',phone:'0771112223',model_id:m,pickup_at:a,return_at:b,advance:'500'})});return [r.status,await r.json()]}""",[M,(now+dt.timedelta(days=2)).strftime("%Y-%m-%dT%H:%M"),(now+dt.timedelta(days=3)).strftime("%Y-%m-%dT%H:%M")]); t("future booking",x[0]==201,x)
    g.goto(B+"/pos"); g.get_by_role("button",name="Bookings / Extend / Pay").click(); g.locator("button",has_text="BOOKED").first.click(); g.get_by_text("Hand over & start rental").wait_for(); g.get_by_text("Documents:").wait_for(); g.get_by_role("button",name="Send OTP").click(); g.wait_for_timeout(900); last_otp(); gate(0).locator("input").fill("123456"); gate(0).get_by_role("button",name="Verify").click(); g.get_by_text("Phone verified").wait_for()
    hb=g.get_by_role("button",name=re.compile("^Hand over bike")); hb.click(); g.wait_for_timeout(1800); t("HAND OVER BOOKING",sql("SELECT COUNT(*) n FROM bookings WHERE status='active'")[0]["n"]==1,g.locator("body").inner_text()[-300:]); clean("handover")
    i=sql("SELECT id FROM bookings WHERE status='active'")[0]["id"]
    for u in (f"/admin/invoice/{i}",f"/pos/docs?booking={i}"): 
        r=g.goto(B+u); t(f"print page {u.split('?')[0].replace(i,'…')}",r.status==200 and len(g.locator("body").inner_text())>50)
    clean("print pages")
    for u in ("/api/cron/reminders","/api/cron/late-charges"): s=g.request.get(B+u).status; t(f"{u} needs its secret",s in(401,403,405),s)
    b.close()
print("FAILED:",F or "none")

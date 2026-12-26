# Local test: Admin can skip OTP, staff cannot; deposit can be corrected after the rental starts (Admin only). Never run against production.
import json, subprocess, datetime as dt
from playwright.sync_api import sync_playwright
B="http://localhost:8799"; F=[]
def t(n,c,i=""): print(("PASS " if c else "FAIL ")+n,"" if c else i); c or F.append(n)
def sql(q):
    o=subprocess.run(["npx","wrangler","d1","execute","DB","--local","--json","--command",q],capture_output=True,text=True)
    try: return json.loads(o.stdout)[0]["results"]
    except Exception: raise SystemExit("SQL ERR "+o.stdout[-400:]+o.stderr[-400:])
sql("PRAGMA foreign_keys=OFF; DELETE FROM payments; DELETE FROM bookings; DELETE FROM customers; DELETE FROM otp_codes; DELETE FROM staff; DELETE FROM audit_logs; UPDATE bike_models SET available_quantity=3; UPDATE settings SET value='1' WHERE setting_key='otp.required';")
sql("INSERT INTO customers (id,full_name,nic,phone,customer_type,id_front_key,licence_key,bill_key,guarantor_name,guarantor_phone) VALUES ('c1','Kamal Test','991234567V','0771112223','local','k','k','k','G','0771112224')")
with sync_playwright() as p:
    b=p.chromium.launch(); er=[]
    def sess(u,pw):
        c=b.new_context(viewport={"width":390,"height":844}); g=c.new_page(); g.on("pageerror",lambda e:er.append(str(e))); g.on("dialog",lambda d:d.accept())
        g.goto(B+"/admin/login"); g.get_by_label("Username").fill(u); g.get_by_label("Password",exact=True).fill(pw); g.keyboard.press("Enter"); g.wait_for_url(B+"/admin"); return g
    J=lambda g,m,u,d=None:g.evaluate("""async([m,u,d])=>{const r=await fetch(u,{method:m,headers:{'Content-Type':'application/json'},body:d?JSON.stringify(d):undefined});return [r.status,await r.json().catch(()=>null)]}""",[m,u,d])
    a=sess("Admin","Admin2026"); J(a,"POST","/api/admin/staff",{"full_name":"M","username":"mgr1","password":"Test12345","role":"manager","permissions":["rentals","pos","customers"]}); m=sess("mgr1","Test12345")
    # register without any OTP
    cust={"full_name":"Nimal Skip","nic":"881234567V","phone":"0772223334","customer_type":"local","guarantor_name":"Gee","guarantor_phone":"0772223335","otp_id":"admin-skip","guarantor_otp_id":"admin-skip"}
    s=J(m,"POST","/api/admin/members",cust); t("manager cannot skip OTP at registration",s[0]==400 and not sql("SELECT 1 FROM customers WHERE phone='0772223334'"),s)
    s=J(a,"POST","/api/admin/members",cust); r=sql("SELECT phone_verified,guarantor_verified FROM customers WHERE phone='0772223334'"); t("admin registers without OTP, marked as not verified",s[0]==200 and r==[{"phone_verified":0,"guarantor_verified":0}],(s,r))
    t("registration skip is in the audit log",len(sql("SELECT 1 FROM audit_logs WHERE action='otp_skipped'"))==1)
    s=J(a,"POST","/api/admin/members",{**cust,"nic":"X1111111","phone":"0772223399","otp_id":""}); t("admin without choosing skip still needs OTP",s[0]==400,s)
    mod=sql("SELECT id,name FROM bike_models WHERE is_active=1 LIMIT 1")[0]; now=dt.datetime.utcnow(); I=lambda h:(now+dt.timedelta(hours=h)).strftime("%Y-%m-%dT%H:%M:00.000Z")
    base={"customer_id":"c1","phone":"0771112223","model_id":mod["id"],"plan":"daily","pickup_at":I(0),"return_at":I(24),"advance":"0","otp_id":"admin-skip"}
    s=J(m,"POST","/api/pos",base); t("manager cannot skip OTP at rental start",s[0]==400 and "Admin" in s[1]["error"],s)
    # admin on screen
    a.goto(B+"/pos"); a.wait_for_timeout(2500); a.get_by_text(mod["name"],exact=True).first.click(); q=a.locator("div:has(> button.bg-brand-charcoal) > input").first; q.fill("991234567V"); a.locator("div:has(> input) > button.bg-brand-charcoal").first.click()

    a.get_by_text("Kamal Test").first.wait_for(); a.get_by_label("Security deposit",exact=False).fill("3000"); a.get_by_text("Skip OTP (Admin)").click(); a.wait_for_timeout(400); a.screenshot(path="/tmp/skip.png")
    t("skip is shown on screen",a.get_by_text("OTP skipped by Admin").count()==1); a.locator("div.fixed.bottom-0 button").last.click(); a.wait_for_timeout(2500)
    r=sql("SELECT id,booking_number,status,deposit_lkr FROM bookings"); t("admin starts the rental without OTP, deposit 3000",len(r)==1 and r[0]["status"]=="active" and r[0]["deposit_lkr"]==3000,r); bid=r[0]["id"]
    t("start skip is in the audit log","otp_skipped" in sql("SELECT detail FROM audit_logs WHERE action='pos_start'")[0]["detail"]); t("no SMS code was sent",not sql("SELECT 1 FROM otp_codes"))
    # deposit after start
    def panel(g): g.goto(B+f"/pos?return={bid}"); g.get_by_text("Refundable deposit").first.wait_for(); g.wait_for_timeout(1200)
    panel(a); a.locator("div.rounded-2xl",has_text="Refundable deposit").last.get_by_text("Edit",exact=True).click(); a.get_by_label("New deposit (Rs)").fill("7500"); a.screenshot(path="/tmp/dep.png"); a.get_by_text("Save",exact=True).click(); a.get_by_text("Deposit updated ✓").wait_for()
    r=sql("SELECT deposit_lkr,paid_lkr,status FROM bookings")[0]; t("admin changes the deposit in POS, nothing else moves",r=={"deposit_lkr":7500,"paid_lkr":0,"status":"active"},r); t("no payment row is made",not sql("SELECT 1 FROM payments")); t("deposit change is in the audit log",'"deposit_lkr":7500' in sql("SELECT detail FROM audit_logs WHERE action='edit_bill'")[0]["detail"])
    panel(m); box=m.locator("div.rounded-2xl",has_text="Refundable deposit").last; t("manager sees the deposit without Edit","7,500" in box.inner_text() and "Edit" not in box.inner_text(),box.inner_text()); s=J(m,"PATCH","/api/admin/bookings",{"id":bid,"deposit_lkr":"1"}); t("manager cannot change it",s[0]==403,s)
    m.goto(B+"/pos"); m.wait_for_timeout(2500); t("manager has no Skip button",m.get_by_text("Skip OTP").count()==0 and m.get_by_text("Send OTP").count()==1)
    a.goto(B+"/admin"); a.wait_for_timeout(1500); a.get_by_text("Rentals",exact=True).locator("visible=true").first.click(); a.wait_for_timeout(800); a.get_by_text("All",exact=True).locator("visible=true").first.click(); a.wait_for_timeout(1200); a.get_by_text("Edit",exact=True).locator("visible=true").first.click()
    a.get_by_label("Refundable deposit",exact=False).fill("0"); a.screenshot(path="/tmp/edit.png"); a.get_by_text("Save",exact=True).locator("visible=true").click(); a.wait_for_timeout(1800); t("admin changes the deposit in Rentals, 0 allowed",sql("SELECT deposit_lkr FROM bookings")[0]["deposit_lkr"]==0)
    # booking handover with skip
    s=J(a,"POST","/api/pos/bookings",{"customer_name":"Kamal Test","phone":"0771112223","model_id":mod["id"],"plan":"daily","pickup_at":I(1),"return_at":I(25),"send_sms":"0"}); nb=s[1]["bookings"][0]["id"]
    s=J(m,"PATCH","/api/pos",{"id":nb,"action":"start","customer_id":"c1","otp_id":"admin-skip"}); t("manager cannot skip at handover",s[0]==400,s)
    s=J(a,"PATCH","/api/pos",{"id":nb,"action":"start","customer_id":"c1","otp_id":"admin-skip","deposit":"4000"}); r=sql(f"SELECT status,deposit_lkr FROM bookings WHERE id='{nb}'")[0]; t("admin hands over without OTP",s[0]==200 and r=={"status":"active","deposit_lkr":4000},(s,r))
    t("no sideways scroll",a.evaluate("document.documentElement.scrollWidth<=innerWidth")); b.close(); t("no page errors",not er,er)
print("FAILED:",F or "none")

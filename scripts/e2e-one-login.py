# Local test: one staff address (/admin) for the owner and staff. Run against `wrangler dev --port 8799`, never production.
from playwright.sync_api import sync_playwright
import json, time
B="http://localhost:8799"; F=[]
def t(n,c,i=""): print(("PASS " if c else "FAIL ")+n,"" if c else i); c or F.append(n)
with sync_playwright() as p:
    b=p.chromium.launch()
    def new(w=390,h=844):
        c=b.new_context(viewport={"width":w,"height":h}); g=c.new_page(); g.er=[]; g.on("pageerror",lambda e:g.er.append(str(e))); return c,g
    def login(g,u,pw):
        g.goto(B+"/admin/login"); g.get_by_label("Username").fill(u); g.get_by_label("Password",exact=True).fill(pw); g.keyboard.press("Enter")
    J=lambda g,m,u,d=None:g.evaluate("""async([m,u,d])=>{const r=await fetch(u,{method:m,headers:{'Content-Type':'application/json'},body:d?JSON.stringify(d):undefined});return [r.status,await r.json().catch(()=>null)]}""",[m,u,d])
    names=lambda c:sorted(k["name"] for k in c.cookies() if "session" in k["name"])
    c,g=new()
    for u in ("/admin","/erp","/erp/login","/erp/anything","/login","/pos"): g.goto(B+u); t(f"signed out {u} -> one login",g.url==B+"/admin/login",g.url)
    t("no ERP wording on the login",g.get_by_text("ERP").count()==0); login(g,"Admin","wrong"); g.get_by_text("Invalid username or password").wait_for(); t("wrong password refused",not names(c))
    login(g,"Admin","Admin2026"); g.wait_for_url(B+"/admin"); g.wait_for_timeout(1500); t("owner signs in",J(g,"GET","/api/admin/me")[1]["role"]=="admin" and names(c)==["slbr_admin_session"],names(c))
    g.goto(B+"/erp"); t("signed in /erp -> /admin",g.url==B+"/admin",g.url)
    if not any(x["username"]=="stafft" for x in J(g,"GET","/api/admin/staff")[1]["staff"]): t("staff account made",J(g,"POST","/api/admin/staff",{"full_name":"S","username":"stafft","password":"Test12345","role":"manager","permissions":["rentals","pos"]})[0]==200)
    # same browser, staff signs in after the owner: must not keep the owner's rights
    login(g,"stafft","Test12345"); g.wait_for_url(B+"/admin"); g.wait_for_timeout(2000); me=J(g,"GET","/api/admin/me")[1]
    t("staff after owner on the same phone is only staff",me["role"]=="staff" and names(c)==["slbr_erp_session"],(me,names(c)))
    for m,u in (("GET","/api/admin/finance"),("GET","/api/admin/staff"),("GET","/api/admin/backup"),("DELETE","/api/admin/bookings?id=none")): s=J(g,m,u)[0]; t(f"staff blocked: {m} {u}",s in(401,403),s)
    txt=g.locator("body").inner_text(); t("staff sees Rentals, not Finance / Staff & Access","Rentals" in txt and "Finance" not in txt and "Staff & Access" not in txt)
    g.goto(B+"/pos"); g.wait_for_timeout(1500); t("staff opens POS",g.url==B+"/pos" and J(g,"GET","/api/pos")[0]==200); g.locator('a[href="/admin"]').first.click(); g.wait_for_url(B+"/admin"); t("POS back button -> /admin",True)
    login(g,"Admin","Admin2026"); g.wait_for_url(B+"/admin"); g.wait_for_timeout(1200); t("owner after staff has full rights",J(g,"GET","/api/admin/me")[1]["role"]=="admin" and names(c)==["slbr_admin_session"])
    # a login made in the old ERP page keeps working; the old page sending portal=erp also works
    c2,g2=new(); g2.goto(B+"/"); r=J(g2,"POST","/api/portal-auth",{"portal":"erp","username":"stafft","password":"Test12345"}); g2.goto(B+"/erp"); t("old open ERP session continues at /admin",r[0]==200 and g2.url==B+"/admin",g2.url)
    J(g2,"POST","/api/portal-auth",{"portal":"erp","action":"logout"}); g2.goto(B+"/pos"); t("sign out clears everything",not names(c2) and g2.url==B+"/admin/login")
    c3,g3=new(1280,800); login(g3,"Admin","Admin2026"); g3.wait_for_url(B+"/admin"); g3.wait_for_timeout(1500); g3.screenshot(path="/tmp/one.png"); g3.get_by_text("Sign out").click(); g3.wait_for_url(B+"/admin/login"); t("Sign out button",not names(c3))
    # expired session popup inside an open page
    login(g3,"stafft","Test12345"); g3.wait_for_url(B+"/admin"); g3.wait_for_timeout(2000); c3.clear_cookies(); g3.evaluate("()=>{fetch('/api/pos?active=1')}"); g3.get_by_text("Please sign in again").wait_for(); g3.get_by_label("Password").fill("Test12345"); g3.get_by_text("Sign in & continue").click(); g3.wait_for_timeout(1500); t("expired login popup works",g3.get_by_text("Please sign in again").count()==0 and names(c3)==["slbr_erp_session"])
    for v in ((320,568),(390,844),(1024,768)):
        c4,g4=new(*v); g4.goto(B+"/admin/login"); g4.wait_for_timeout(2600); t(f"login layout {v}",g4.evaluate("document.documentElement.scrollWidth<=innerWidth")); 
        if v[0]==390: g4.screenshot(path="/tmp/login1.png")
    t("no page errors",not(g.er or g2.er or g3.er),(g.er,g2.er,g3.er))
print("FAILED:",F or "none")

# Local test: booking delete (Rentals, Fleet now, POS), fleet status, adding bikes by plate, payment <-> bill sync.
# Run against `wrangler dev --port 8799`. Never point it at production: it clears bookings and payments.
import json, subprocess, urllib.request, datetime as dt
from playwright.sync_api import sync_playwright
B="http://localhost:8799"
def call(m,p,b=None,ck=""):
    r=urllib.request.Request(B+p,method=m,data=json.dumps(b).encode() if b is not None else None,headers={"Content-Type":"application/json","Cookie":ck})
    try: x=urllib.request.urlopen(r)
    except urllib.error.HTTPError as e: x=e
    sc=x.headers.get_all("Set-Cookie") or []
    return x.status, json.loads(x.read() or b"{}"), "; ".join(c.split(";")[0] for c in sc)
def sql(q):
    o=subprocess.run(["npx","wrangler","d1","execute","DB","--local","--json","--command",q],capture_output=True,text=True)
    try: return json.loads(o.stdout)[0]["results"]
    except Exception: raise SystemExit("SQL ERR "+o.stdout[-500:]+o.stderr[-500:])
F=[]
def t(n,c,i=""):
    print(("PASS " if c else "FAIL ")+n+("" if c else f" -> {i}")); c or F.append(n)
now=dt.datetime.utcnow(); I=lambda h:(now+dt.timedelta(hours=h)).strftime("%Y-%m-%dT%H:%M:00.000Z")
M,M2=[x["id"] for x in sql("SELECT id FROM bike_models WHERE is_active=1 ORDER BY id LIMIT 2")]
sql("PRAGMA foreign_keys=OFF; DELETE FROM payments; DELETE FROM bookings; DELETE FROM bike_units;")
sql(f"UPDATE bike_models SET available_quantity=2 WHERE id='{M}'"); sql(f"UPDATE bike_models SET available_quantity=0 WHERE id='{M2}'")
def bk(i,st,a,b,plate="",paid=0,m=None):
    sql(f"INSERT INTO bookings (id,booking_number,model_id,customer_name,customer_phone,rental_plan,pickup_at,return_at,estimated_rental_lkr,deposit_lkr,paid_lkr,status,unit_plate) VALUES ('{i}','BK-T-{i.upper()}','{m or M}','Cust {i}','0771234567','daily','{I(a)}','{I(b)}',5000,0,{paid},'{st}','{plate}')")
    if paid: sql(f"INSERT INTO payments (id,booking_id,amount_lkr,method,kind,reference,status) VALUES ('p{i}','{i}',{paid},'cash','advance','R{i}','confirmed')")
bk("out1","active",-5,40,"BFJ 8590",1000); [bk(k,"approved",a,a+24,"",p) for k,a,p in (("t1",30,3500),("t2",60,2000),("t3",90,0),("t4",120,500))]
bk("old","completed",-90,-50,"BHW-0074"); bk("old2","completed",-90,-50,"bfj8590")
s,_,ck=call("POST","/api/portal-auth",{"portal":"admin","username":"Admin","password":"Admin2026"}); t("admin login",s==200)
fl=lambda c=None:call("GET","/api/pos/fleet",ck=ck if c is None else c)
G=lambda i:next(x for x in fl()[1]["models"] if x["id"]==i)
t("returned bike is listed as in, rented one is not",[u["plate"] for u in G(M)["units"]]==["BHW 0074"],G(M)["units"]); t("fleet needs login",fl("")[0]==401); g=G(M); t("fleet counts",(g["total"],len(g["out"]),len(g["booked"]),g["free"])==(2,1,4,1),g)
add=lambda p,m,c=None:call("POST","/api/admin/data/bike_units",{"plate_no":p,"model_id":m,"status":"available"},ck if c is None else c)
s,d,_=add("bff1111",M); t("add plate, total covers the rented one too",s==200 and d.get("total")==2,d)
s,d,_=add("BFF 2222",M); t("third plate raises total to 3",d.get("total")==3 and G(M)["free"]==2,d)
t("duplicate plate refused",add("BFF-1111",M)[0]==400); t("blank plate refused",add("",M)[0]==400)
s,d,_=add("BBB 1",M2); t("model with 0 bikes becomes available",d.get("total")==1 and G(M2)["free"]==1,d)
t("new bike shows in POS and website",next(x for x in call("GET","/api/pos",ck=ck)[1]["bikes"] if x["id"]==M2)["available_quantity"]==1)
P=lambda i:(sql(f"SELECT paid_lkr FROM bookings WHERE id='{i}'") or [{"paid_lkr":None}])[0]["paid_lkr"]
D=lambda p:call("DELETE",p,ck=ck)
t("deleting a payment lowers the bill",D("/api/admin/data/payments?id=pt1")[0]==200 and P("t1")==0,P("t1")); t("deleting it twice changes nothing",D("/api/admin/data/payments?id=pt1")[0]==404 and P("t1")==0)
pr=sql("SELECT * FROM payments WHERE id='pt2'")[0]
s,d,_=call("POST","/api/admin/data/payments",{"id":"pt2","booking_id":"t2","amount_lkr":2500,"method":"cash","kind":"advance","status":"confirmed"},ck); t("editing a payment moves the bill",s==200 and P("t2")==2500,(d,P("t2")))
s,d,_=call("POST","/api/admin/data/payments",{"booking_id":"BK-T-T3","amount_lkr":700,"method":"cash","kind":"partial","status":"confirmed"},ck); t("new payment by BK number",s==200 and P("t3")==700,(d,P("t3")))
t("unknown booking refused",call("POST","/api/admin/data/payments",{"booking_id":"BK-NOPE","amount_lkr":700,"method":"cash","kind":"partial","status":"confirmed"},ck)[0]==400)
t("delete needs admin login",call("DELETE","/api/admin/bookings?id=t1")[0] in (401,403) and P("t1") is not None)
with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def ctx(w,h):
        c=b.new_context(viewport={"width":w,"height":h}); c.add_cookies([{"name":k.split("=",1)[0],"value":k.split("=",1)[1],"url":B} for k in ck.split("; ")])
        g=c.new_page(); g.on("pageerror",lambda e:errs.append(str(e))); g.on("dialog",lambda d:d.accept()); return g
    def nav(g,*names):
        for n in names: g.get_by_text(n,exact=True).locator("visible=true").first.click(); g.wait_for_timeout(900)
    g=ctx(390,844); g.goto(B+"/admin"); g.wait_for_timeout(3000); nav(g,"Rentals","Booked"); g.wait_for_timeout(1500)
    card=g.locator("div.rounded-2xl",has_text="BK-T-T1").locator("visible=true").last
    try: g.get_by_text("Cust t1").locator("visible=true").first.wait_for(timeout=4000)
    except Exception: g.screenshot(path="/tmp/rent.png")
    g.screenshot(path="/tmp/rent.png"); card.get_by_text("Delete",exact=True).click(); g.wait_for_timeout(2000)
    t("phone: Delete on the rental card works",P("t1") is None); t("phone: result is shown",g.get_by_text("BK-T-T1 deleted ✓").count()>0)
    t("its payments are gone",not sql("SELECT 1 FROM payments WHERE booking_id='t1'")); w=g.evaluate("document.documentElement.scrollWidth"); t("phone: no sideways scroll",w<=390,w)
    g=ctx(1280,800); g.goto(B+"/admin"); g.wait_for_timeout(3000); nav(g,"Rentals","Booked"); g.wait_for_timeout(1500); g.screenshot(path="/tmp/rentd.png")
    btn=g.locator("tr",has_text="BK-T-T2").get_by_text("Delete",exact=True); bx=btn.bounding_box(); t("laptop: Delete visible without scrolling",bx and bx["x"]+bx["width"]<=1280,bx); btn.click(); g.wait_for_timeout(2000); t("laptop: Delete works",P("t2") is None)
    g=ctx(390,844); g.goto(B+"/pos"); g.wait_for_timeout(3000); g.screenshot(path="/tmp/pos.png",full_page=True); t("POS shows total / out per model",g.get_by_text("3 total").count()>0)
    nav(g,"⏱️ Bookings / extend") if g.get_by_text("⏱️ Bookings / extend",exact=True).count() else g.locator("button",has_text="⏱️").first.click(); g.wait_for_timeout(1500)
    g.get_by_text("Cust t3").locator("visible=true").first.click(); g.wait_for_timeout(1500); g.screenshot(path="/tmp/posb.png",full_page=True)
    g.get_by_text("🗑 Delete booking").click(); g.wait_for_timeout(2000); t("POS: Admin can delete a booking",P("t3") is None and not sql("SELECT 1 FROM payments WHERE booking_id='t3'")); t("POS: result is shown",g.get_by_text("BK-T-T3 deleted ✓").count()>0)
    g=ctx(390,844); g.goto(B+"/admin"); g.wait_for_timeout(3000); nav(g,"Fleet"); g.wait_for_timeout(2000); g.screenshot(path="/tmp/fleet.png",full_page=True)
    w=g.evaluate("document.documentElement.scrollWidth"); t("fleet phone: no sideways scroll",w<=390,w)
    g.get_by_text("🗑 Delete").first.click(); g.wait_for_timeout(2000); t("Fleet now: delete works",P("t4") is None); t("active rental untouched",P("out1")==1000)
    g.locator("button",has_text="+ Add a").first.click(); g.get_by_placeholder("BFC 1234").fill("BFF 1111"); g.get_by_text("Add bike",exact=True).click(); g.wait_for_timeout(1500); t("Fleet now: duplicate error visible in the form",g.get_by_text("already in the fleet").is_visible())
    g.get_by_placeholder("BFC 1234").fill("bzz4321"); g.get_by_text("Add bike",exact=True).click(); g.wait_for_timeout(2000); t("Fleet now: added bike appears",g.get_by_text("BZZ 4321",exact=True).count()>0)
    # manager: sees bookings, cannot delete
    b.close(); t("no page errors",not errs,errs)
print("\nFAILED:",F if F else "none")

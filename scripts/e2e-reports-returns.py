# Local test for daily report details, finance access and returns due. Run against `wrangler dev --port 8799`. Never point it at production.
import json, os, subprocess, urllib.request, datetime as dt
B="http://127.0.0.1:8799"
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
sl=dt.datetime.utcnow()+dt.timedelta(minutes=330); T=sl.date(); D=lambda n:(T+dt.timedelta(days=n)).isoformat()
U=lambda day,hm:(dt.datetime.fromisoformat(f"{day}T{hm}")-dt.timedelta(minutes=330))   # SL -> UTC
iso=lambda day,hm:U(day,hm).strftime("%Y-%m-%dT%H:%M:00.000Z"); ts=lambda day,hm:U(day,hm).strftime("%Y-%m-%d %H:%M:00")
M=sql("SELECT id FROM bike_models WHERE is_active=1 LIMIT 1")[0]["id"]
sql("PRAGMA foreign_keys=OFF; DELETE FROM payments; DELETE FROM bookings; DELETE FROM job_cards; DELETE FROM expenses; DELETE FROM part_sales; DELETE FROM staff WHERE username='mgrtest';")
def bk(i,plate,st,ret,act=None,paid=0,days=2):
    r=dt.datetime.strptime(ret,"%Y-%m-%dT%H:%M:00.000Z"); p=(r-dt.timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:00.000Z")
    sql(f"INSERT INTO bookings (id,booking_number,model_id,customer_name,customer_phone,rental_plan,pickup_at,return_at,estimated_rental_lkr,deposit_lkr,paid_lkr,status,unit_plate,actual_return_at) VALUES ('{i}','BK-T-{i}','{M}','Cust {i}','0771234567','daily','{p}','{ret}',5000,10000,{paid},'{st}','{plate}',{'NULL' if not act else repr(act)})")
bk("a","BFI-9074","active",iso(D(0),"23:59"),paid=14000); bk("b","bhw0074","returned",iso(D(0),"08:00"),iso(D(0),"00:05"),2800)
bk("c","BBW 6366","active",iso(D(-1),"23:58")); bk("d","BLM 8231","active",iso(D(1),"00:01")); bk("e","BDQ 0264","active",iso(D(5),"10:00"))
bk("f","BAI 7972","approved",iso(D(0),"20:00")); bk("g","BFL 4381","completed",iso(D(-1),"20:00"),iso(D(-1),"23:59"),2500)
def pay(i,b,amt,at,kind="advance",st="confirmed"): sql(f"INSERT INTO payments (id,booking_id,amount_lkr,method,kind,reference,status,created_at) VALUES ('{i}','{b}',{amt},'cash','{kind}','R{i}','{st}','{at}')")
pay("p1","a",14000,ts(D(0),"00:01")); pay("p2","b",2800,ts(D(0),"00:10"),"balance"); pay("p3","g",2500,ts(D(-1),"23:59"))
pay("p4","a",10000,ts(D(0),"00:02"),"deposit"); pay("p5","a",9999,ts(D(0),"00:02"),"advance","pending_verification"); pay("p6","b",300,ts(D(0),"00:12"),"refund")
lines=json.dumps([{"line":"1","part_id":"x","name":"Brake pad","qty":2,"unit_cost":800,"total":1600}])
sql(f"INSERT INTO job_cards (id,job_date,bike,work,garage,parts_cost_lkr,labour_lkr,status,parts_used) VALUES ('j1','{D(0)}','BFI-9074','Brakes','Nimal Garage',1600,1500,'open','{lines}')")
sql(f"INSERT INTO expenses (id,expense_date,category,description,amount_lkr,status) VALUES ('e1','{D(0)}','fuel','Van',1000,'approved'),('e2','{D(0)}','rent','Office',7000,'pending'),('e3','{D(0)}','other','No',50,'rejected')")
s,_,ck=call("POST","/api/portal-auth",{"portal":"admin","username":"Admin","password":"Admin2026"}); t("admin login",s==200)
s,d,_=call("GET",f"/api/admin/reports?daily=1&from={D(0)}&to={D(0)}",ck=ck); x=d["days"][0]
t("report rentals = 14000+2800-300",x["rentals"]==16500,x); t("deposit & unverified excluded, plates shown",[(i["plate"],i["amount"]) for i in d["income"]]==[("BFI 9074",14000),("BHW 0074",2800),("BHW 0074",-300)],d["income"])
t("costs parts/garage/expense",(x["parts"],x["garage"],x["expenses"],x["net"])==(1600,1500,1000,12400),x)
t("cost lines with vehicle",[(c["type"],c["plate"]) for c in d["costs"]]==[("Parts","BFI 9074"),("Garage","BFI 9074"),("Expense","")] and "Brake pad ×2" in d["costs"][0]["what"],d["costs"])
t("pending expense listed separately",len(d["pending"])==1 and d["pending"][0]["amount"]==7000,d["pending"])
s,w,_=call("GET",f"/api/admin/reports?daily=1&from={D(-6)}&to={D(0)}",ck=ck); t("7 days, newest first, totals = lines",len(w["days"])==7 and w["days"][0]["date"]==D(0) and sum(i["amount"] for i in w["income"])==sum(z["income"] for z in w["days"])==19000,w["days"])
t("23:59 payment stays on yesterday",w["days"][1]["rentals"]==2500,w["days"][1]); t("from after to rejected",call("GET",f"/api/admin/reports?daily=1&from={D(1)}&to={D(0)}",ck=ck)[0]==400)
s,f,_=call("GET",f"/api/admin/finance?date={D(0)}",ck=ck); t("ADMIN sees finance",s==200,f)
t("finance matches report",(f["today"]["income"],f["today"]["net"],len(f["sales"]),len(f["costs"]))==(16500,12400,3,3),f["today"]); t("finance returns today",[r["plate"] for r in f["returns"]]==["BHW 0074"],f["returns"])
s,f,_=call("GET","/api/admin/finance"); t("no login -> 401 clear message",s==401 and "expired" in f["error"],f)
R=lambda n:call("GET",f"/api/pos/returns?date={D(n)}",ck=ck)[1]; P=lambda l:[r["plate"] for r in l]
r=R(0); t("today due only active (not booked/returned)",P(r["due"])==["BFI 9074"],r["due"]); t("overdue = yesterday 23:58",P(r["overdue"])==["BBW 6366"] and r["overdue"][0]["late"],r["overdue"]); t("returned today",P(r["returned"])==["BHW 0074"],r["returned"])
t("14-day counts",[z["n"] for z in r["days"]]==[1,1,0,0,0,1]+[0]*8,r["days"]); t("tomorrow 00:01",P(R(1)["due"])==["BLM 8231"]); t("specific day +5",P(R(5)["due"])==["BDQ 0264"])
y=R(-1); t("past day: still-out bike not duplicated, returned listed",P(y["due"])==["BBW 6366"] and not y["overdue"] and P(y["returned"])==["BFL 4381"],y)
t("returns need login",call("GET","/api/pos/returns")[0]==401)
s,d,_=call("POST","/api/admin/staff",{"full_name":"Mgr","username":"mgrtest","password":"Test12345","role":"manager","permissions":["pos","rentals"]},ck=ck)
s,_,sk=call("POST","/api/portal-auth",{"portal":"erp","username":"mgrtest","password":"Test12345"})
t("staff login",s==200,d); t("staff sees returns",call("GET","/api/pos/returns",ck=sk)[0]==200); t("staff without permission blocked from finance",call("GET","/api/admin/finance",ck=sk)[0]==403); t("staff blocked from report",call("GET","/api/admin/reports?daily=1",ck=sk)[0]==403)
print("FAILED:",F or "none")

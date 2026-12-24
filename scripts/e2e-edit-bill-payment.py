# Local test for payments added while editing a bill. Run against `wrangler dev --port 8799`. Never point it at production.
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

R=iso(D(1),"10:00"); bk("a","BFI 9074","active",R); bk("r","BHW 0074","returned",iso(D(-1),"10:00"),iso(D(-1),"10:00")); bk("n","BBW 6366","approved",iso(D(3),"10:00"),paid=1000)
sql("INSERT INTO payments (id,booking_id,amount_lkr,method,kind,reference,status) VALUES ('p0','n',1000,'cash','advance','R0','confirmed')")
s,_,ck=call("POST","/api/portal-auth",{"portal":"admin","username":"Admin","password":"Admin2026"}); t("admin login",s==200)
E=lambda b,c=None:call("PATCH","/api/admin/bookings",b,ck=ck if c is None else c)[:2]
B1=lambda i:sql(f"SELECT paid_lkr,status,payment_method,late_fee_lkr FROM bookings WHERE id='{i}'")[0]
PY=lambda i:[(x["amount_lkr"],x["kind"],x["method"]) for x in sql(f"SELECT * FROM payments WHERE booking_id='{i}' ORDER BY created_at,rowid")]
FIN=lambda:call("GET",f"/api/admin/finance?date={D(0)}",ck=ck)[1]["today"]["income"]
full=[b for b in call("GET","/api/admin/bookings",ck=ck)[1]["bookings"] if b["id"]=="a"][0]
row={k:v for k,v in full.items() if k!="paid_lkr"}; f0=FIN()
s,d=E({**row,"payment_received":"1500","payment_method":"bank transfer","payment_ref":"refaaaa1"}); t("payment added from Edit Bill",s==200 and d["paid"]==1500,d)
t("bill, payment record & finance agree",B1("a")["paid_lkr"]==1500 and PY("a")==[(1500,"partial","bank transfer")] and FIN()-f0==1500,(B1("a"),PY("a")))
t("double submit is not counted twice",E({**row,"payment_received":"1500","payment_ref":"refaaaa1"})[0]==409 and B1("a")["paid_lkr"]==1500)
s,d=E({**row,"late_fee_lkr":"500","payment_received":"","payment_ref":"refaaaa2"}); t("edit without payment keeps paid amount",s==200 and B1("a")["paid_lkr"]==1500 and B1("a")["late_fee_lkr"]==500 and len(PY("a"))==1)
s,d=E({**row,"payment_received":700,"payment_ref":"refaaaa3"}); t("second payment adds up",B1("a")["paid_lkr"]==2200 and len(PY("a"))==2)
t("old open page cannot overwrite paid",E({**full})[0]==409 and B1("a")["paid_lkr"]==2200)
t("correction down",E({"id":"a","paid_lkr":2000,"paid_before":2200,"payment_ref":"refaaaa4"})[0]==200 and B1("a")["paid_lkr"]==2000 and PY("a")[-1][:2]==(200,"refund") and FIN()-f0==2000,PY("a"))
t("bad amounts rejected",E({"id":"a","payment_received":"-5"})[0]==400 and E({"id":"a","payment_received":"1.5"})[0]==400 and B1("a")["paid_lkr"]==2000)
s,d=E({"id":"r","payment_received":1}); t("returned: part payment stays returned",B1("r")["status"]=="returned",d); s,d=E({"id":"r","status":"returned","payment_received":d["balance"],"payment_method":"cash"}); t("returned: full payment -> completed",s==200 and d["balance"]==0 and B1("r")["status"]=="completed" and PY("r")[-1][1]=="balance",d)
E({"id":"n","payment_received":500}); t("before start -> advance",PY("n")[-1]==(500,"advance","cash") and B1("n")["paid_lkr"]==1500)
s,d,_=call("POST","/api/admin/bookings",{"model_id":M,"customer_name":"New","customer_phone":"0771234567","rental_plan":"daily","status":"pending","pickup_at":D(9)+"T09:00","return_at":D(10)+"T09:00","payment_received":"900"},ck=ck); t("new booking advance recorded",s==201 and B1(d["id"])["paid_lkr"]==900 and PY(d["id"])==[(900,"advance","cash")],d)
call("POST","/api/admin/staff",{"full_name":"M","username":"mgrtest","password":"Test12345","role":"manager","permissions":["pos","rentals"]},ck=ck); sk=call("POST","/api/portal-auth",{"portal":"erp","username":"mgrtest","password":"Test12345"})[2]
t("staff still cannot edit started bill",E({"id":"a","payment_received":10},sk)[0]==403); t("staff can take payment in POS",call("PATCH","/api/pos",{"id":"a","action":"pay","amount":"100","method":"cash"},ck=sk)[0]==200 and B1("a")["paid_lkr"]==2100)
x=sql("SELECT b.id FROM bookings b WHERE COALESCE(paid_lkr,0)<>COALESCE((SELECT SUM(CASE WHEN kind='refund' THEN -amount_lkr ELSE amount_lkr END) FROM payments p WHERE p.booking_id=b.id),0)"); t("every bill matches its payment records",not x,x)
print("FAILED:",F or "none")

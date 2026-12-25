# Local test for the extra helmet daily charge. Run against `wrangler dev --port 8799`. Never point it at production.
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

sql("DELETE FROM customers; UPDATE settings SET value='0' WHERE setting_key='otp.required'"); sql(f"UPDATE bike_models SET available_quantity=20 WHERE id='{M}'")
sql("INSERT INTO customers (id,full_name,phone,nic,customer_type,photo_key,id_front_key,licence_key,bill_key) VALUES ('c1','Cust','94771234567','901234567V','local','k','k','k','k')")
s,_,ck=call("POST","/api/portal-auth",{"portal":"admin","username":"Admin","password":"Admin2026"}); t("admin login",s==200)
get=lambda i:call("GET",f"/api/admin/bookings?id={i}",ck=ck)[1]["bookings"][0]
m=sql(f"SELECT daily_rate_lkr d,weekly_rate_lkr w,monthly_rate_lkr mo,COALESCE(discount_pct,0) o FROM bike_models WHERE id='{M}'")[0]; assert m["o"]==0
now=(dt.datetime.utcnow()+dt.timedelta(minutes=330)); k=[0]
def rent(plan,days,**x):
    k[0]+=1; st=now.strftime("%Y-%m-%dT%H:%M"); en=(now+dt.timedelta(days=days)).strftime("%Y-%m-%dT%H:%M")
    return call("POST","/api/pos",{"model_id":M,"customer_id":"c1","plan":plan,"pickup_at":st,"return_at":en,"unit_plate":f"TST {k[0]}","method":"cash",**x},ck=ck)
s,d,_=rent("daily",3,helmets_out="1",extra_helmet_rate="100"); t("1 helmet is free",s==201 and d["total"]==3*m["d"],d)
s,d,_=rent("daily",3,helmets_out="2",extra_helmet_rate="100"); a=d["id"]; t("2 helmets, 3 days = +300",d["total"]==3*m["d"]+300,d)
s,d,_=rent("daily",1,helmets_out="2",extra_helmet_rate="100"); t("2 helmets, 1 day = +100",d["total"]==m["d"]+100,d)
s,d,_=rent("weekly",7,helmets_out="2"); t("weekly = 7 days, default rate 100",d["total"]==m["w"]+700,d)
s,d,_=rent("monthly",30,helmets_out="3",extra_helmet_rate="50"); t("monthly, 2 extra at edited Rs 50 = +3000",d["total"]==m["mo"]+3000,d)
s,d,_=rent("daily",2,helmets_out="2",extra_helmet_rate="0"); t("rate 0 = no charge",d["total"]==2*m["d"],d)
s,d,_=rent("daily",2,helmets_out="0"); t("0 helmets no negative",d["total"]==2*m["d"],d)
s,d,_=rent("daily",2,helmets_out="2",discount_pct="10"); t("% discount stays on rental only",d["total"]==2*m["d"]-round(2*m["d"]*.1)+200,d)
P=lambda b:call("PATCH","/api/pos",b,ck=ck)
s,d,_=P({"id":a,"action":"extend","days":"2","method":"cash"}); t("extend 2 days adds helmet days",s==200 and d["total"]==5*m["d"]+500,d); t("bill line shown",any(l["label"]=="Extra helmet × 1 (5 days)" and l["amount"]==500 for l in d["lines"]),d["lines"])
E=lambda b:call("PATCH","/api/admin/bookings",b,ck=ck)
s,d,_=E({"id":a,"extra_helmet_rate_lkr":"150"}); t("Edit Bill changes rate",s==200 and d["balance"]==5*m["d"]+750,d)
s,d,_=P({"id":a,"action":"return","rating":"5","odometer_in":"","service_kind":"","helmets_in":"1","helmet_rate":"4300","method":"cash"}); t("return: extra charge + missing helmet are separate",s==200 and d["total"]==5*m["d"]+750+4300,d)
bk("old","OLD 1","active",iso(D(1),"10:00")); sql("UPDATE bookings SET helmets_out=2 WHERE id='old'"); s,d,_=P({"id":"old","action":"pay","amount":"1","method":"cash"}); t("existing rental with 2 helmets keeps its old bill",s==200 and not any("Extra helmet" in l["label"] for l in d["lines"]),d)
s,d,_=E({"id":"old","customer_name":"x"}); t("editing it does not add the charge",s==200 and get("old")["extra_helmet_rate_lkr"]==0)
bk("fut","","approved",iso(D(3),"10:00")); s,d,_=P({"id":"fut","action":"start","customer_id":"c1","unit_plate":"FUT 1","helmets_out":"2","extra_helmet_rate":"120","method":"cash"}); t("booking handover adds charge",s==200 and any(l["label"].startswith("Extra helmet") and l["amount"]==240 for l in d["lines"]),d)

print("FAILED:",F or "none")

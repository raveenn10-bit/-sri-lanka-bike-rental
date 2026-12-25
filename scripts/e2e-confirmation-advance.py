# Local test for the advance shown in booking confirmations. Run against `wrangler dev --port 8799`. Never point it at production.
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

sql(f"UPDATE bike_models SET available_quantity=20 WHERE id='{M}'")
R=sql(f"SELECT daily_rate_lkr d, COALESCE(discount_pct,0) o FROM bike_models WHERE id='{M}'")[0]; assert R["o"]==0; R=R["d"]
s,_,ck=call("POST","/api/portal-auth",{"portal":"admin","username":"Admin","password":"Admin2026"}); t("admin login",s==200)
new=lambda **x:call("POST","/api/pos/bookings",{"customer_name":"Theekshana Athukorala","phone":"0771234567","model_id":M,"pickup_at":D(5)+"T09:30","return_at":D(8)+"T09:30",**x},ck=ck)
want=lambda paid,bal:f"Advance paid: Rs.{paid:,}. Balance: Rs.{bal:,}. Once confirmed"
s,d,_=new(advance="2000"); i=d["bookings"][0]["id"]; T1=d["confirmation"]; print(T1); t("advance and balance in message",want(2000,3*R-2000) in T1,T1)
m=sql("SELECT message FROM sms_logs WHERE template='booking_confirmed' ORDER BY created_at DESC, rowid DESC LIMIT 1")[0]["message"]; t("SMS text is the same",m==T1,m)
t("resend shows the same",call("PATCH","/api/pos/bookings",{"id":i,"action":"confirm"},ck=ck)[1]["confirmation"]==T1)
call("PATCH","/api/pos",{"id":i,"action":"pay","amount":"1000","method":"cash"},ck=ck); x=call("PATCH","/api/pos/bookings",{"id":i,"action":"confirm"},ck=ck)[1]["confirmation"]; t("later payment included on resend",want(3000,3*R-3000) in x,x)
s,d,_=new(); t("no advance: message unchanged","Advance" not in d["confirmation"] and "Balance" not in d["confirmation"],d)
s,d,_=new(advance="5000",qty="2"); t("2 bikes: balance of both",want(5000,6*R-5000) in d["confirmation"],d)
s,d,_=new(advance=str(3*R)); t("paid in full: balance 0",want(3*R,0) in d["confirmation"],d)
bk("w","","pending",iso(D(9),"10:00"),paid=500); s,d,_=call("PATCH","/api/pos/bookings",{"id":"w","action":"approve"},ck=ck); t("approved request with payment",want(500,2*R-500) in d["confirmation"],d)
old=sql("SELECT body FROM sms_templates WHERE id='booking_confirmed'")[0]["body"].replace("'","''")
sql("UPDATE sms_templates SET body='Hi {name}, paid {amount}, due {balance}' WHERE id='booking_confirmed'"); s,d,_=new(advance="2000"); t("custom template with {amount} not doubled",d["confirmation"]==f"Hi Theekshana Athukorala, paid 2,000, due {3*R-2000:,}",d)
sql("UPDATE sms_templates SET body='Hi {name}, booked.' WHERE id='booking_confirmed'"); s,d,_=new(advance="2000"); t("custom template without markers",d["confirmation"].endswith(f"booked. Advance paid: Rs.2,000. Balance: Rs.{3*R-2000:,}."),d)
sql(f"UPDATE sms_templates SET body='{old}' WHERE id='booking_confirmed'")
print("FAILED:",F or "none")

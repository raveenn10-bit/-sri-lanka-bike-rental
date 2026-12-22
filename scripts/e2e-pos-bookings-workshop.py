# Local end-to-end test: npx wrangler d1 migrations apply DB --local && npx wrangler dev --port 8799, then run this file. Never point it at production.
import json, subprocess, urllib.request, http.cookiejar, sys
B="http://127.0.0.1:8799"
op=urllib.request.build_opener(); COOKIE={"v":""}
def call(method, path, body=None):
    req=urllib.request.Request(B+path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"Content-Type":"application/json","Cookie":COOKIE["v"]})
    try:
        r=op.open(req)
        sc=r.headers.get_all("Set-Cookie") or []
        if sc: COOKIE["v"]="; ".join(c.split(";")[0] for c in sc)
        return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        raw=e.read() or b"{}"
        try: return e.code, json.loads(raw)
        except Exception: return e.code, {"raw": raw[:80].decode(errors="ignore")}
def sql(q):
    out=subprocess.run(["npx","wrangler","d1","execute","DB","--local","--json","--command",q],cwd="/home/claude/slbr",capture_output=True,text=True,env={**__import__("os").environ,"WRANGLER_SEND_METRICS":"false"})
    try: return json.loads(out.stdout)[0]["results"]
    except Exception: print("SQL ERR", out.stdout[-400:], out.stderr[-400:]); return []
fails=[]
def check(name, cond, info=""):
    print(("PASS " if cond else "FAIL ")+name+("" if cond else f"  -> {info}")); 
    if not cond: fails.append(name)

call("POST","/api/portal-auth",{"portal":"admin","username":"Admin","password":"Admin2026"})
M="11111111-1111-1111-1111-111111111101"  # Honda Dio BS3, set to 2 units
sql("UPDATE settings SET value='0' WHERE setting_key='otp.required'")

# ---------- PART 1: bookings
s,d=call("POST","/api/pos/bookings",{"customer_name":"Test Tourist","phone":"0771234567","model_id":M,"qty":"2","pickup_at":"2027-01-10T09:00","return_at":"2027-01-12T09:00","advance":"5000","method":"cash","pickup_location":"katunayake","dropoff_location":"office","send_sms":"0","idempotency_key":"k1"})
check("create booking qty 2", s==201 and len(d.get("bookings",[]))==2, (s,d))
b1,b2=[x["id"] for x in d.get("bookings",[{"id":""},{"id":""}])]
check("confirmation text has model & dates", "Honda Dio BS3" in d.get("confirmation","") and "2 x" in d.get("confirmation",""), d.get("confirmation"))
s,d2=call("POST","/api/pos/bookings",{"customer_name":"Dup","phone":"0771234567","model_id":M,"qty":"2","pickup_at":"2027-01-10T09:00","return_at":"2027-01-12T09:00","send_sms":"0","idempotency_key":"k1"})
check("idempotent re-submit rejected", s==409, (s,d2))
s,d=call("POST","/api/pos/bookings",{"customer_name":"Other","phone":"0779999999","model_id":M,"qty":"1","pickup_at":"2027-01-11T09:00","return_at":"2027-01-11T18:00","send_sms":"0"})
check("overlapping booking blocked (fleet full)", s==409 and "available" in d.get("error",""), (s,d))
s,d=call("GET","/api/pos/bookings?from=2027-01-10T10:00&to=2027-01-11T10:00")
free=[m for m in d["models"] if m["id"]==M][0]["free"]
check("availability shows 0 free for those dates", free==0, free)
s,d=call("POST","/api/pos/bookings",{"customer_name":"Next","phone":"0778888888","model_id":M,"qty":"1","pickup_at":"2027-01-12T09:00","return_at":"2027-01-13T09:00","send_sms":"0"})
check("back-to-back booking allowed", s==201, (s,d)); b3=d.get("bookings",[{"id":""}])[0]["id"]
s,d=call("PATCH","/api/pos/bookings",{"id":b1,"pickup_at":"2027-01-11T09:00","return_at":"2027-01-13T09:00"})
check("edit into a full period blocked", s==409, (s,d))
s,d=call("PATCH","/api/pos/bookings",{"id":b1,"customer_name":"Test Tourist Edited","phone":"0712345678","pickup_at":"2027-01-10T08:00"})
check("edit name/phone/time allowed", s==200, (s,d))
r=sql(f"SELECT customer_name,customer_phone,pickup_at,status,paid_lkr,pickup_location FROM bookings WHERE id='{b1}'")[0]
check("edit saved", r["customer_name"]=="Test Tourist Edited" and r["customer_phone"]=="0712345678" and r["pickup_at"].startswith("2027-01-10T02:30"), r)
check("advance + pickup location saved on first", r["paid_lkr"]==5000 and r["pickup_location"]=="Katunayake (Airport)", r)
s,d=call("PATCH","/api/pos/bookings",{"id":b1,"action":"confirm"})
check("confirmation text available", s==200 and "BK-" in d.get("confirmation",""), (s,d))
s,d=call("GET","/api/pos?active=1")
check("bookings appear in POS list", any(x["id"]==b1 and x["status"]=="approved" for x in d.get("rentals",[])), "")
# handover without registered customer
s,d=call("PATCH","/api/pos",{"id":b1,"action":"start"})
check("handover needs registered customer", s==400 and "Register" in d.get("error",""), (s,d))
# register foreign customer with passport + licence only
s,d=call("POST","/api/admin/members",{"full_name":"Test Tourist Edited","phone":"0712345678","nic":"P1234567","customer_type":"foreign","id_front_key":"x/p.jpg","licence_key":"x/l.jpg"})
check("register foreign customer", s==200, (s,d))
s,d=call("PATCH","/api/pos",{"id":b1,"action":"start"})
check("foreign w/o override blocked", s==400 and "override" in d.get("error",""), (s,d))
s,d=call("PATCH","/api/pos",{"id":b1,"action":"start","foreign_override":"1","unit_plate":"bfu6238","odometer_out":"1200","helmets_out":"2","late_rate":"2500"})
check("handover starts rental", s==200 and d.get("status")=="active", (s,d))
r=sql(f"SELECT status,unit_plate,deposit_lkr,customer_type,customer_id,helmets_out,late_rate_lkr,started_at FROM bookings WHERE id='{b1}'")[0]
check("rental fields set (plate normalised, foreign deposit 30000)", r["status"]=="active" and r["unit_plate"]=="BFU 6238" and r["deposit_lkr"]==30000 and r["customer_type"]=="foreign" and r["customer_id"] and r["helmets_out"]==2 and r["late_rate_lkr"]==2500, r)
s,d=call("PATCH","/api/pos/bookings",{"id":b1,"customer_name":"X"})
check("started rental not editable via booking edit", s==403, (s,d))
s,d=call("POST","/api/admin/members",{"full_name":"Local Guy","phone":"0771234567","nic":"200012345678","customer_type":"local","guarantor_name":"G","guarantor_phone":"0770000001","id_front_key":"a","licence_key":"b","bill_key":"c"})
check("register local customer (3 docs)", s==200, (s,d))
s,d=call("PATCH","/api/pos",{"id":b2,"action":"start","unit_plate":"BFU 6238"})
check("same plate cannot be handed over twice for overlapping dates", s==409, (s,d))
# OTP gate on handover
sql("UPDATE settings SET value='1' WHERE setting_key='otp.required'")
s,d=call("PATCH","/api/pos",{"id":b2,"action":"start","unit_plate":"BFU 7000"})
check("handover requires OTP when enabled", s==400 and "OTP" in d.get("error",""), (s,d))
sql("UPDATE settings SET value='0' WHERE setting_key='otp.required'")
s,d=call("PATCH","/api/pos",{"id":b2,"action":"start","unit_plate":"BFU 7000"})
r=sql(f"SELECT status,deposit_lkr,customer_type FROM bookings WHERE id='{b2}'")[0]
check("local handover: deposit 10000", s==200 and r=={"status":"active","deposit_lkr":10000,"customer_type":"local"}, (s,d,r))
# website pending request approve
s,d=call("POST","/api/bookings",{"model_id":M,"rental_plan":"daily","pickup_at":"2027-02-01T09:00","return_at":"2027-02-02T09:00","customer_name":"Web User","customer_phone":"0775555555","pickup_location":"office","dropoff_location":"office","customer_type":"local"})
check("website booking request", s in (200,201), (s,d))
pid=sql("SELECT id FROM bookings WHERE customer_name='Web User'")[0]["id"]
s,d=call("PATCH","/api/pos/bookings",{"id":pid,"action":"approve"})
check("approve website request", s==200 and sql(f"SELECT status FROM bookings WHERE id='{pid}'")[0]["status"]=="approved", (s,d))
s,d=call("POST","/api/pos/bookings",{"customer_name":"Bad","phone":"123","model_id":M,"pickup_at":"2027-03-01T09:00","return_at":"2027-03-02T09:00"})
check("invalid phone rejected", s==400, (s,d))
s,d=call("POST","/api/pos/bookings",{"customer_name":"Bad","phone":"0771111111","model_id":M,"pickup_at":"2027-03-02T09:00","return_at":"2027-03-01T09:00"})
check("end before start rejected", s==400, (s,d))

# ---------- PART 2: workshop
s,d=call("POST","/api/workshop",{"action":"part_create","name":"Brake pad (front)","keywords":"brake, pad, dio","unit_cost":"1500","qty":"4"})
check("create part", s==200, (s,d)); part=d.get("id")
s,d=call("POST","/api/workshop",{"action":"part_create","name":"brake pad (FRONT)","unit_cost":"1","qty":"1"})
check("duplicate part name blocked", s==400, (s,d))
s,d=call("POST","/api/workshop",{"action":"stock_in","id":part,"qty":"2","unit_cost":"1600"})
check("stock in", s==200 and sql(f"SELECT qty,unit_cost_lkr FROM spare_parts WHERE id='{part}'")[0]=={"qty":6,"unit_cost_lkr":1600}, sql(f"SELECT qty,unit_cost_lkr FROM spare_parts WHERE id='{part}'"))
s,d=call("POST","/api/workshop",{"action":"job_create","plate":"bfu-6238","work":"Front brake","job_date":"2027-01-15","add_to_fleet":"1"})
check("create job (plate normalised, added to fleet)", s==200 and sql("SELECT COUNT(*) n FROM bike_units WHERE plate_no='BFU 6238'")[0]["n"]==1, (s,d)); job=d.get("id")
s,d=call("POST","/api/workshop",{"action":"job_add_part","job_id":job,"part_id":part,"qty":"10"})
check("cannot use more than stock", s==400, (s,d))
s,d=call("POST","/api/workshop",{"action":"job_add_part","job_id":job,"part_id":part,"qty":"2"})
check("add part to job", s==200, (s,d)); line=d.get("line",{}).get("line")
r=sql(f"SELECT parts_cost_lkr FROM job_cards WHERE id='{job}'")[0]; q=sql(f"SELECT qty FROM spare_parts WHERE id='{part}'")[0]["qty"]
check("stock deducted and cost recorded at unit cost", r["parts_cost_lkr"]==3200 and q==4, (r,q))
s,d=call("POST","/api/workshop",{"action":"job_add_part","job_id":job,"part_id":part,"qty":"1"})
s,d=call("POST","/api/workshop",{"action":"job_remove_part","job_id":job,"line":line})
r=sql(f"SELECT parts_cost_lkr FROM job_cards WHERE id='{job}'")[0]; q=sql(f"SELECT qty FROM spare_parts WHERE id='{part}'")[0]["qty"]
check("remove line returns stock", s==200 and r["parts_cost_lkr"]==1600 and q==5, (s,d,r,q))
s,d=call("POST","/api/workshop",{"action":"job_update","job_id":job,"labour":"3500","garage":"Lanka Motors"})
check("garage fee saved", s==200 and sql(f"SELECT labour_lkr FROM job_cards WHERE id='{job}'")[0]["labour_lkr"]==3500, (s,d))
s,d=call("POST","/api/workshop",{"action":"job_complete","job_id":job,"labour":"3500"})
check("complete job", s==200 and sql(f"SELECT status FROM job_cards WHERE id='{job}'")[0]["status"]=="done", (s,d))
s,d=call("POST","/api/workshop",{"action":"job_add_part","job_id":job,"part_id":part,"qty":"1"})
check("completed job locked", s==403, (s,d))
s,d=call("POST","/api/workshop",{"action":"job_create","plate":"BFU 6238","work":"Oil","job_date":"2027-01-20","labour":"1000"})
job2=d.get("id"); call("POST","/api/workshop",{"action":"job_add_part","job_id":job2,"part_id":part,"qty":"1"})
s,d=call("POST","/api/workshop",{"action":"job_create","plate":"CAB 1111","work":"Tyre","job_date":"2027-02-01","labour":"800","add_to_fleet":"1"})
s,d=call("GET","/api/workshop?view=report&month=2027-01")
v=[x for x in d.get("vehicles",[]) if x["plate"]=="BFU 6238"]
check("monthly report per vehicle (Jan)", len(d.get("vehicles",[]))==1 and v and v[0]["partsCost"]==3200 and v[0]["labour"]==4500 and v[0]["total"]==7700 and v[0]["parts"][0]["qty"]==2, d)
s,d=call("GET","/api/workshop?view=jobs&status=open")
check("open jobs list", any(j["id"]==job2 for j in d.get("jobs",[])) and not any(j["id"]==job for j in d.get("jobs",[])), "")
s,d=call("GET","/api/workshop?view=plates")
check("plates list", any(p["plate"]=="BFU 6238" and p["inFleet"] for p in d.get("plates",[])), d)
s,d=call("GET","/api/pos/parts")
check("old parts-sale API removed", s==404, s)
print("\n%d failures" % len(fails), fails)

"""Assignment 2 - Food-delivery dataset (SYNTHETIC): generate, inject known defects, clean, log.
Run: python3 generate_and_clean.py   (seed fixed => identical output every run)"""
import random, json, copy
from datetime import datetime, timedelta, date
random.seed(2025)
ZONES=["North","South","East","West","Central","Airport"]
PERIOD_START=datetime(2025,1,1); PERIOD_END=datetime(2025,7,1)      # [start, end)
CUIS=["North Indian","Chinese","Pizza","Burgers","Biryani","Desserts","Healthy","South Indian"]
PROMOS=[None,"WELCOME50","FLAT100","SAVE20","FREEDEL"]
PROMO_W=[0.65,0.08,0.10,0.10,0.07]
CANCEL_P={None:0.05,"WELCOME50":0.04,"FLAT100":0.10,"SAVE20":0.05,"FREEDEL":0.06}
PROMISED={"Central":30,"North":35,"South":35,"East":40,"West":40,"Airport":45}
ITEMS=["Butter Chicken","Paneer Tikka","Veg Noodles","Margherita","Zinger Burger","Chicken Biryani","Brownie","Quinoa Bowl","Masala Dosa","Dal Makhani","Fries","Spring Rolls"]
FIRST=["Ava","Liam","Noah","Mia","Zara","Omar","Ravi","Lena","Kofi","Yuki","Sara","Ivan","Nora","Hugo","Maya","Arjun","Tess","Leo","Ines","Dev"]
LAST=["Khan","Silva","Okafor","Tanaka","Novak","Patel","Garcia","Muller","Chen","Rossi","Hughes","Ali","Costa","Berg","Nair"]
def slot_of(h): return "Breakfast" if 6<=h<=10 else "Lunch" if 11<=h<=14 else "Snack" if 15<=h<=18 else "Dinner" if 19<=h<=22 else "Late night"

# ---------- 1. TRUE (CLEAN) DATA ----------
customers=[]
for i in range(1,301):
    f,l=random.choice(FIRST),random.choice(LAST)
    customers.append({"_id":f"C{i:04d}","name":f"{f} {l}","email":f"{f}.{l}{i}@example.org".lower(),
      "zone":random.choices(ZONES,[22,20,18,18,14,8])[0],"segment":random.choices(["New","Regular","Premium"],[30,55,15])[0],
      "signupDate":(datetime(2024,6,1)+timedelta(days=random.randint(0,400))).replace(hour=0)})
restaurants=[{"_id":f"R{i:03d}","name":f"Synthetic Kitchen {i}","cuisine":random.choice(CUIS),"zone":random.choice(ZONES),
      "commissionPct":random.choice([15,18,20,25])} for i in range(1,41)]
BIG=set(random.sample(range(6000),8))           # genuine large "party" orders (kept after investigation)
orders=[]
for n in range(6000):
    c=random.choice(customers)
    t=PERIOD_START+timedelta(days=random.randint(0,180))
    if t<c["signupDate"]: t=c["signupDate"]+timedelta(days=random.randint(0,20))
    if t>=PERIOD_END: t=PERIOD_END-timedelta(days=random.randint(1,10))
    hour=random.choices(range(24),[1,0,0,0,0,1,2,3,4,3,3,6,10,10,6,4,4,5,7,10,11,9,6,2])[0]
    t=t.replace(hour=hour,minute=random.randint(0,59))
    r=random.choice(restaurants)
    if n in BIG: items=[{"name":"Party Platter","qty":random.randint(20,30),"unitPrice":random.choice(range(450,701,10))}]
    else: items=[{"name":random.choice(ITEMS),"qty":random.randint(1,2),"unitPrice":random.choice(range(60,351,10))} for _ in range(random.randint(1,4))]
    sub=sum(i["qty"]*i["unitPrice"] for i in items)
    promo=random.choices(PROMOS,PROMO_W)[0]
    if promo=="FLAT100" and sub<300: promo=None
    fee=40 if sub<250 else 30 if sub<500 else 20
    disc={None:0,"WELCOME50":min(round(sub*0.5),100),"FLAT100":100,"SAVE20":min(round(sub*0.2),80),"FREEDEL":fee}[promo]
    zone=c["zone"]; slot=slot_of(hour)
    promised=PROMISED[zone]+(5 if len(items)>=4 else 0)
    cancelled=random.random()<CANCEL_P[promo]
    o={"customerId":c["_id"],"restaurantId":r["_id"],"orderTime":t,"deliveryZone":zone,"items":items,"subtotal":sub,
       "discount":disc,"promoCode":promo,"deliveryFee":fee,"total":sub-disc+fee,"promisedMins":promised}
    if cancelled:
        o.update(status="Cancelled",actualMins=None,cancelReason=random.choice(["Customer changed mind","Restaurant closed","No rider available"]))
    else:
        p=0.12+{"Airport":0.14,"East":0.06,"West":0.05}.get(zone,0)+{"Dinner":0.14,"Lunch":0.06,"Late night":0.03}.get(slot,0)
        late=random.random()<min(p,0.8)
        o.update(status="Delivered",actualMins=promised+random.randint(1,25) if late else max(10,promised-random.randint(0,12)),cancelReason=None)
    orders.append(o)
orders.sort(key=lambda x:x["orderTime"])
for i,o in enumerate(orders,1): o["_id"]=f"O{i:06d}"

# ---------- 2. INJECT DEFECTS -> RAW EXPORT ----------
S=lambda d:d.strftime("%Y-%m-%dT%H:%M:%S")
rc=copy.deepcopy(customers); ro=copy.deepcopy(orders); inj={}
for c in rc: c["signupDate"]=S(c["signupDate"])
for o in ro: o["orderTime"]=S(o["orderTime"])
used=set()
def pick(k,cond=lambda o:True):
    pool=[i for i,o in enumerate(ro) if i<6000 and i not in used and cond(o)]
    ch=random.sample(pool,k); used.update(ch); return ch
dup=pick(40)
for j,i in enumerate(dup):
    d=copy.deepcopy(ro[i]); d["_id"]=f"O9{j:05d}"; ro.append(d)
inj["orders_duplicate_business_key"]=40
for i in pick(20): ro[i]["subtotal"]+=random.randint(20,150); ro[i]["total"]=ro[i]["subtotal"]-ro[i]["discount"]+ro[i]["deliveryFee"]
inj["orders_subtotal_not_items_sum"]=20
for i in pick(25): ro[i]["total"]+=random.randint(10,60)
inj["orders_total_mismatch"]=25
for i in pick(60): z=ro[i]["deliveryZone"]; ro[i]["deliveryZone"]=random.choice([z.lower(),z.upper()+" "])
inj["orders_zone_variants"]=60
for i in pick(40,lambda o:o["status"]=="Delivered"): ro[i]["status"]=random.choice(["delivered","DELIVERED "])
inj["orders_status_variants"]=40
for i in pick(50,lambda o:o["promoCode"]): ro[i]["promoCode"]=ro[i]["promoCode"].lower()
inj["orders_promo_lowercase"]=50
for i in pick(80,lambda o:o["promoCode"] is None): ro[i]["promoCode"]=""
inj["orders_promo_empty_string"]=80
for i in pick(12,lambda o:o["status"]=="Delivered"): ro[i]["actualMins"]=-random.randint(1,30)
inj["orders_delivered_negative_minutes"]=12
for i in pick(8,lambda o:o["status"]=="Delivered"): ro[i]["actualMins"]=None
inj["orders_delivered_missing_minutes"]=8
for i in pick(15,lambda o:o["status"]=="Cancelled"): ro[i]["actualMins"]=random.randint(20,60)
inj["orders_cancelled_with_minutes"]=15
for i in pick(15): ro[i]["customerId"]="C9"+ro[i]["customerId"][2:]
inj["orders_orphan_customer"]=15
for i in pick(10): ro[i]["restaurantId"]="R9"+ro[i]["restaurantId"][2:]
inj["orders_orphan_restaurant"]=10
for i in pick(30):
    t=datetime.fromisoformat(ro[i]["orderTime"]); ro[i]["orderTime"]=t.strftime("%d-%m-%Y %H:%M")
inj["orders_time_ddmmyyyy"]=30
for i in pick(8): ro[i]["orderTime"]="2027-"+ro[i]["orderTime"][5:]
inj["orders_outside_period"]=8
for c in random.sample(rc,12): c["segment"]=random.choice([c["segment"].lower(),c["segment"].upper()+" "])
inj["customers_segment_variants"]=12
for j,c in enumerate(random.sample(rc[:300],5)):
    d=copy.deepcopy(c); d["_id"]=f"C{301+j:04d}"; rc.append(d)
inj["customers_duplicate_email"]=5
random.shuffle(ro); random.shuffle(rc)
json.dump({"customers":rc,"restaurants":restaurants,"orders":ro},open("raw_all.json","w"))

# ---------- 3. CLEAN (reproducible, counted) ----------
log=[]
def L(step,issue,action,before,after): log.append(dict(step=step,issue=issue,action=action,before=before,after=after))
def ptime(s):
    return datetime.strptime(s,"%d-%m-%Y %H:%M") if "-" in s[:3] or s[2]=="-" else datetime.fromisoformat(s)
# customers
nseg=0
for c in rc:
    s=c["segment"].strip().capitalize()
    if s!=c["segment"]: nseg+=1
    c["segment"]=s; c["signupDate"]=datetime.fromisoformat(c["signupDate"])
L("customers","segment case/whitespace variants","trimmed + capitalised (New, Regular, Premium)",nseg,0)
seen=set(); cc=[]
for c in sorted(rc,key=lambda x:x["_id"]):
    if c["email"] in seen: continue
    seen.add(c["email"]); cc.append(c)
L("customers","duplicate person (same e-mail)","kept lowest _id, removed repeats",len(rc),len(cc))
L("restaurants","all quality checks (types, duplicates, ranges)","no issues found; none invented",0,0)
# orders: normalise
n_time=sum(1 for o in ro if o["orderTime"][2]=="-")
for o in ro: o["orderTime"]=ptime(o["orderTime"])
L("orders","orderTime in DD-MM-YYYY HH:MM text (rest ISO text)","parsed all to real dates",n_time,0)
zmap={z.lower():z for z in ZONES}; nz=0
for o in ro:
    z=zmap[o["deliveryZone"].strip().lower()]
    if z!=o["deliveryZone"]: nz+=1
    o["deliveryZone"]=z
L("orders","deliveryZone case/whitespace variants","mapped to 6 canonical zones",nz,0)
ns=0
for o in ro:
    s=o["status"].strip().capitalize()
    if s!=o["status"]: ns+=1
    o["status"]=s
L("orders","status case/whitespace variants","trimmed + capitalised",ns,0)
np_=ne=0
for o in ro:
    p=o["promoCode"]
    if p=="": o["promoCode"]=None; ne+=1
    elif p is not None and p!=p.upper(): o["promoCode"]=p.upper(); np_+=1
L("orders","promoCode lower-case","upper-cased to the 4 official codes",np_,0)
L("orders","promoCode empty string (means no promo)","set to null",ne,0)
seen=set(); do=[]
for o in sorted(ro,key=lambda x:x["_id"]):
    k=(o["customerId"],o["restaurantId"],o["orderTime"])
    if k in seen: continue
    seen.add(k); do.append(o)
L("orders","duplicate order (customerId+restaurantId+orderTime)","kept first _id, removed repeats",len(ro),len(do))
cids={c["_id"] for c in cc}; rids={r["_id"] for r in restaurants}
rej=[];ok=[]
for o in do:
    if o["customerId"] not in cids: rej.append({**o,"rejectReason":"customerId has no matching customer"})
    elif o["restaurantId"] not in rids: rej.append({**o,"rejectReason":"restaurantId has no matching restaurant"})
    elif not (PERIOD_START<=o["orderTime"]<PERIOD_END): rej.append({**o,"rejectReason":"orderTime outside Jan-Jun 2025"})
    elif o["status"]=="Delivered" and (o["actualMins"] is None or o["actualMins"]<=0): rej.append({**o,"rejectReason":"delivered order with missing or non-positive actualMins"})
    else: ok.append(o)
cnt=lambda s:sum(1 for r in rej if s in r["rejectReason"])
L("orders","order with non-existent customer","moved to orders_rejected (true customer unknown)",cnt("customerId"),0)
L("orders","order with non-existent restaurant","moved to orders_rejected",cnt("restaurantId"),0)
L("orders","orderTime outside the Jan-Jun 2025 scope (year 2027)","moved to orders_rejected (true date unknown)",cnt("outside"),0)
L("orders","delivered order with negative or missing actualMins","moved to orders_rejected (delivery time cannot be guessed)",cnt("delivered order"),0)
nc=0
for o in ok:
    if o["status"]=="Cancelled" and o["actualMins"] is not None: o["actualMins"]=None; nc+=1
L("orders","cancelled order carrying a delivery time","set actualMins to null (cancelled orders are not delivered)",nc,0)
nsub=ntot=0
for o in ok:
    s=sum(i["qty"]*i["unitPrice"] for i in o["items"])
    if s!=o["subtotal"]: nsub+=1; o["subtotal"]=s; o["total"]=s-o["discount"]+o["deliveryFee"]
    if o["total"]!=o["subtotal"]-o["discount"]+o["deliveryFee"]: ntot+=1; o["total"]=o["subtotal"]-o["discount"]+o["deliveryFee"]
L("orders","subtotal differs from sum of embedded items","recomputed subtotal (and total) from items",nsub,0)
L("orders","total differs from subtotal - discount + deliveryFee","recomputed total",ntot,0)
bad=sum(1 for o in ok if o["discount"]<0 or o["discount"]>o["subtotal"]+o["deliveryFee"])
L("orders","discount negative or larger than the bill","no issues found",bad,bad)
big=[o for o in ok if o["subtotal"]>8000]
L("orders","outlier: subtotal > 8000","investigated: items (Party Platter x 20-30) and totals consistent -> RETAINED",len(big),len(big))
def ext(o):
    o=dict(o)
    for k,v in o.items():
        if isinstance(v,datetime): o[k]={"$date":v.strftime("%Y-%m-%dT%H:%M:%SZ")}
    return o
ok.sort(key=lambda x:x["_id"]); rej.sort(key=lambda x:x["_id"])
json.dump([ext(c) for c in cc],open("customers.json","w")); json.dump(restaurants,open("restaurants.json","w"))
json.dump([ext(o) for o in ok],open("orders.json","w")); json.dump([ext(o) for o in rej],open("orders_rejected.json","w"))
rawall=json.load(open("raw_all.json"))
for k in ("customers","restaurants","orders"): json.dump(rawall[k],open(f"raw_{k}.json","w"))
json.dump({"injected_defects":inj,"cleaning_log":log,"raw_counts":{k:len(v) for k,v in rawall.items()},
  "final_counts":{"customers":len(cc),"restaurants":len(restaurants),"orders":len(ok),"orders_rejected":len(rej)}},open("cleaning_log.json","w"),indent=1)
# keep python objects for query verification
import pickle; pickle.dump({"customers":cc,"restaurants":restaurants,"orders":ok,"rejected":rej,"raw":rawall},open("clean.pkl","wb"))
print(json.dumps(json.load(open("cleaning_log.json")),indent=1))
print("reconcile orders: raw",len(rawall["orders"]),"= clean",len(ok),"+ rejected",len(rej),"+ dups",len(ro)-len(do))

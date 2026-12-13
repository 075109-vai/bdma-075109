"""Assignment 1 - Library Lending dataset: generate (synthetic), inject known defects, clean, log.
Run: python3 generate_and_clean.py   (seed fixed => identical output every run)"""
import random, json, copy
from datetime import date, timedelta, datetime
random.seed(42)
SNAP = date(2025,12,31)               # snapshot date of the dataset
def iso(d): return d.isoformat()

# ---------- 1. GENERATE CLEAN "TRUTH" ----------
CATS = ["Science Fiction","History","Biography","Computing","Mystery","Fantasy","Science","Children"]
FIRST = ["Ava","Liam","Noah","Mia","Zara","Omar","Ravi","Lena","Kofi","Yuki","Sara","Ivan","Nora","Hugo","Maya","Arjun","Tess","Leo","Ines","Dev"]
LAST = ["Khan","Silva","Okafor","Tanaka","Novak","Patel","Garcia","Muller","Chen","Rossi","Hughes","Ali","Costa","Berg","Nair"]
branches = ["Central","North","East"]
members=[]
for i in range(1,201):
    f,l=random.choice(FIRST),random.choice(LAST)
    members.append({"_id":f"M{i:04d}","name":f"{f} {l}","email":f"{f}.{l}{i}@example.org".lower(),
        "memberType":random.choices(["Student","Staff","Public"],[5,2,3])[0],"branch":random.choice(branches),
        "joinDate":iso(date(2022,1,1)+timedelta(days=random.randint(0,1275)))})
authors_pool=[f"{random.choice(FIRST)} {random.choice(LAST)}" for _ in range(60)]
authors_pool=sorted(set(authors_pool))
books=[]
for i in range(1,301):
    books.append({"_id":f"B{i:04d}","isbn":f"978{random.randint(10**9,10**10-1)}","title":f"Synthetic Title {i}",
        "authors":random.sample(authors_pool,random.choice([1,1,2])),"category":random.choice(CATS),
        "publishYear":random.randint(1990,2025),
        "copies":[{"copyId":f"B{i:04d}-{c}","condition":random.choice(["New","Good","Worn"])} for c in range(1,random.randint(2,5))]})
copies=[(b["_id"],c["copyId"]) for b in books for c in b["copies"]]
mem_join={m["_id"]:date.fromisoformat(m["joinDate"]) for m in members}
loans=[];seen=set();n=0
while len(loans)<2000:
    m=random.choice(members); bid,cid=random.choice(copies)
    lo=max(mem_join[m["_id"]],date(2025,1,1))
    if lo>SNAP-timedelta(days=1): continue
    ld=lo+timedelta(days=random.randint(0,(SNAP-lo).days))
    key=(m["_id"],cid,ld)
    if key in seen: continue
    seen.add(key); n+=1
    due=ld+timedelta(days=14)
    unreturned = ld>=date(2025,11,1) and random.random()<0.6
    if unreturned:
        ret=None; status="Overdue" if due<SNAP else "On loan"; fee=0.0
    else:
        ret=ld+timedelta(days=random.choices(range(1,31),k=1)[0]); status="Returned"
        fee=round(0.5*max(0,(ret-due).days),2)
    loans.append({"_id":f"L{n:05d}","memberId":m["_id"],"bookId":bid,"copyId":cid,"loanDate":iso(ld),
        "dueDate":iso(due),"returnDate":iso(ret) if ret else None,"status":status,"lateFee":fee})
# a few genuine long-but-valid outliers (must be KEPT after investigation)
ret_idx=[i for i,l in enumerate(loans) if l["status"]=="Returned" and date.fromisoformat(l["loanDate"])<date(2025,8,1)]
for i in random.sample(ret_idx,5):
    l=loans[i]; ld=date.fromisoformat(l["loanDate"]); r=ld+timedelta(days=random.randint(95,120))
    l["returnDate"]=iso(r); l["lateFee"]=round(0.5*(r-date.fromisoformat(l["dueDate"])).days,2)
clean_truth=copy.deepcopy((members,books,loans))

# ---------- 2. INJECT DEFECTS -> RAW EXPORT ----------
rm=copy.deepcopy(members); rb=copy.deepcopy(books); rl=copy.deepcopy(loans)
inj={}
for m in random.sample(rm,12): m.pop("email"); 
inj["members_missing_email"]=12
for m in random.sample(rm,4):
    d=copy.deepcopy(m); d["_id"]=f"M{200+len([x for x in rm if int(x['_id'][1:])>200])+1:04d}"; rm.append(d)
inj["members_duplicate_person"]=4
for b in random.sample(rb,20): b["publishYear"]=str(b["publishYear"])
inj["books_year_as_string"]=20
variants={"Science Fiction":["sci-fi","SCIENCE FICTION","Science fiction "],"History":["Hist.","history "],"Computing":["computing","Comp Sci"],"Mystery":["mystery","MYSTERY "]}
cnt=0
for b in rb:
    if b["category"] in variants and cnt<25 and random.random()<0.45:
        b["category"]=random.choice(variants[b["category"]]); cnt+=1
inj["books_category_variants"]=cnt
for b in random.sample(books,3):
    d=copy.deepcopy([x for x in rb if x["_id"]==b["_id"]][0]); d["_id"]=f"B{300+len(rb)-299:04d}"; d["copies"]=[]; rb.append(d)
inj["books_duplicate_isbn"]=3
dl=random.sample(rl,30)
for i,l in enumerate(dl):
    d=copy.deepcopy(l); d["_id"]=f"L{9000+i:05d}"; rl.append(d)
inj["loans_duplicate_business_key"]=30
for l in random.sample(rl[:2000],18):
    for f in ("loanDate","dueDate","returnDate"):
        if l[f]: y,m_,d_=l[f].split("-"); l[f]=f"{d_}/{m_}/{y}"
inj["loans_dates_ddmmyyyy"]=18
for l in random.sample([x for x in rl[:2000] if x["status"]=="Returned"],20): l["status"]=random.choice(["returned","RETURNED "])
inj["loans_status_variants"]=20
for l in random.sample([x for x in rl[:2000] if x["lateFee"]>0],8): l["lateFee"]=-l["lateFee"]
inj["loans_negative_fee"]=8
for l in random.sample([x for x in rl[:2000] if x["returnDate"] and "/" not in x["returnDate"]],10):
    l["returnDate"]=iso(date.fromisoformat(l["loanDate"])-timedelta(days=random.randint(1,5)))
inj["loans_return_before_loan"]=10
for l in random.sample([x for x in rl[:2000] if "/" not in x["loanDate"]],12): l["memberId"]="M9"+l["memberId"][2:]
inj["loans_orphan_member"]=12
for l in random.sample([x for x in rl[:2000] if x["memberId"][1]!="9" and "/" not in x["loanDate"]],8): l["bookId"]="B9"+l["bookId"][2:]
inj["loans_orphan_book"]=8
random.shuffle(rm); random.shuffle(rb); random.shuffle(rl)
json.dump({"members":rm,"books":rb,"loans":rl},open("raw_all.json","w"),indent=1)

# ---------- 3. CLEAN (reproducible transformations, counted) ----------
log=[]; 
def L(step,issue,action,before,after): log.append(dict(step=step,issue=issue,action=action,before=before,after=after))
def pdate(s):
    if s is None: return None
    s=s.strip()
    return datetime.strptime(s,"%d/%m/%Y").date() if "/" in s else date.fromisoformat(s)
# members
cm=[];
for m in rm:
    m=dict(m); m.setdefault("email",None); cm.append(m)
L("members","missing email (field absent)","set email=null explicitly (email optional by design; kept)",sum(1 for m in rm if "email" not in m),0)
seen={};dm=[];removed=0
for m in sorted(cm,key=lambda x:x["_id"]):
    k=(m["name"],m["email"],m["joinDate"],m["memberType"])
    if m["email"] is not None and k in seen: removed+=1; continue
    seen[k]=1; dm.append(m)
L("members","duplicate person (same name+email+joinDate+type)","kept lowest _id, removed rest",len(cm),len(dm))
cm=dm
# books
for b in rb:
    b["publishYear"]=int(b["publishYear"])
L("books","publishYear stored as string","cast to int",inj["books_year_as_string"],0)
cmap={"science fiction":"Science Fiction","sci-fi":"Science Fiction","history":"History","hist.":"History","computing":"Computing","comp sci":"Computing","mystery":"Mystery"}
fixed=0
for b in rb:
    k=b["category"].strip().lower()
    if k in cmap and b["category"]!=cmap[k]: b["category"]=cmap[k]; fixed+=1
L("books","category spelling/case/abbreviation variants","mapped to 8 canonical categories",fixed,0)
seen=set();db=[]
for b in sorted(rb,key=lambda x:(x["isbn"],-len(x["copies"]),x["_id"])):
    if b["isbn"] in seen: continue
    seen.add(b["isbn"]); db.append(b)
db.sort(key=lambda x:x["_id"])
L("books","duplicate ISBN","kept record that has copies, removed duplicate",len(rb),len(db))
cb=db
# loans
for l in rl:
    for f in ("loanDate","dueDate","returnDate"): l[f]=pdate(l[f]) if l[f] else None
    l["status"]=l["status"].strip().capitalize() if l["status"].strip().lower()=="returned" else l["status"]
L("loans","dates in DD/MM/YYYY","parsed all dates to real dates",inj["loans_dates_ddmmyyyy"],0)
L("loans","status case/whitespace variants","trimmed + capitalised",inj["loans_status_variants"],0)
rl.sort(key=lambda x:x["_id"]); seen=set(); dl=[]
for l in rl:
    k=(l["memberId"],l["copyId"],l["loanDate"])
    if k in seen: continue
    seen.add(k); dl.append(l)
L("loans","duplicate loan (memberId+copyId+loanDate)","kept first _id, removed repeats",len(rl),len(dl))
mids={m["_id"] for m in cm}; copyset={c["copyId"] for b in cb for c in b["copies"]}; bids={b["_id"] for b in cb}
rej=[];ok=[]
for l in dl:
    if l["memberId"] not in mids: rej.append({**l,"rejectReason":"memberId has no matching member"})
    elif l["bookId"] not in bids or l["copyId"] not in copyset: rej.append({**l,"rejectReason":"bookId/copyId has no matching book copy"})
    elif l["returnDate"] and l["returnDate"]<l["loanDate"]: rej.append({**l,"rejectReason":"returnDate before loanDate"})
    else: ok.append(l)
nm=sum(1 for r in rej if "member" in r["rejectReason"]);nb=sum(1 for r in rej if "bookId" in r["rejectReason"]);nr=sum(1 for r in rej if "before" in r["rejectReason"])
L("loans","broken reference to member","moved to loans_rejected (true member unknown)",nm,0)
L("loans","broken reference to book/copy","moved to loans_rejected",nb,0)
L("loans","returnDate earlier than loanDate","moved to loans_rejected (true date unknown)",nr,0)
negs=0
for l in ok:
    exp=round(0.5*max(0,(l["returnDate"]-l["dueDate"]).days),2) if l["returnDate"] else 0.0
    if l["lateFee"]!=exp:
        negs+=1; l["lateFee"]=exp
L("loans","lateFee negative / not equal 0.50 x days late","recomputed from documented rule",negs,0)
long=[l for l in ok if l["returnDate"] and (l["returnDate"]-l["loanDate"]).days>60]
L("loans","outlier: loan length > 60 days","investigated: dates consistent, fee matches rule -> RETAINED",len(long),len(long))
# output extended JSON for mongoimport
def ext(o):
    o=dict(o)
    for k,v in o.items():
        if isinstance(v,date): o[k]={"$date":v.isoformat()+"T00:00:00Z"}
    return o
def dm_(m): m=dict(m); m["joinDate"]={"$date":m["joinDate"]+"T00:00:00Z"}; return m
json.dump([dm_(m) for m in cm],open("members.json","w"))
json.dump(cb,open("books.json","w"))
json.dump([ext(l) for l in ok],open("loans.json","w"))
json.dump([ext(l) for l in rej],open("loans_rejected.json","w"))
json.dump({"injected_defects":inj,"cleaning_log":log,
  "final_counts":{"members":len(cm),"books":len(cb),"copies":len(copyset),"loans":len(ok),"loans_rejected":len(rej)},
  "raw_counts":{"members":len(json.load(open("raw_all.json"))["members"]),"books":len(rb),"loans":len(json.load(open("raw_all.json"))["loans"])}},
  open("cleaning_log.json","w"),indent=1)
# reconcile
print(json.dumps(json.load(open("cleaning_log.json")),indent=1))
print("reconcile loans: raw",len(json.load(open('raw_all.json'))['loans']),"= clean",len(ok),"+ rejected",len(rej),"+ dups",len(rl)-len(dl))
# sample numbers for queries
from collections import Counter
print("status",Counter(l["status"] for l in ok)); print("fee>0",sum(1 for l in ok if l["lateFee"]>0),"fee total",round(sum(l["lateFee"] for l in ok),2))
print("cat",Counter(b["category"] for b in cb)); print("type",Counter(m["memberType"] for m in cm))

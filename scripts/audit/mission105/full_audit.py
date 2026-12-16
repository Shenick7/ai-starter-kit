#!/usr/bin/env python3
"""Mission 10.5M full offline structural audit, 11 Dec corpus. Resumable.
Per-category: rows, exact dup (within), word stats, empty, under25/over60,
LSH near-dup pairs >=0.50 and 0.40-0.50, max Jaccard, first25 + all opening share.
Global exact dup via truncated sha256 set persisted to hashes.bin."""
import re, time, hashlib, json, glob, os, statistics, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audit_gate as ac
from collections import Counter
BASE=os.environ.get("AUDIT_BASE",".")  # dir containing corpus/ and output/
CORPUS=os.environ.get("AUDIT_CORPUS", os.path.join(BASE,"corpus"))
OUT=os.environ.get("AUDIT_OUT", os.path.join(BASE,"full-audit"))
os.makedirs(OUT,exist_ok=True)

def parse_pack(path):
    text=open(path,encoding="utf-8").read()
    parts=re.split(r"\n### (\d+)\. ",text)
    rows=[]
    for i in range(1,len(parts),2):
        body=parts[i+1].strip()
        title,_,rest=body.partition("\n")
        rows.append({"n":int(parts[i]),"title":title.strip(),"text":rest.strip()})
    return rows

files=sorted(glob.glob(os.path.join(CORPUS,"*","*.md")))
print("packs",len(files),flush=True)
res_path=f"{OUT}/results.jsonl"; hash_path=f"{OUT}/hashes.bin"; log_path=f"{OUT}/progress.log"
done={}
if os.path.exists(res_path):
    for line in open(res_path):
        try:
            r=json.loads(line); done[r["slug"]]=r
        except Exception: pass
print("already done",len(done),flush=True)
global_hashes=set()
if os.path.exists(hash_path):
    data=open(hash_path,"rb").read()
    for i in range(0,len(data)-15,16): global_hashes.add(data[i:i+16])
    print("hashes loaded",len(global_hashes),flush=True)

t_start=time.time(); processed=0
with open(res_path,"a") as rf, open(hash_path,"ab") as hf, open(log_path,"a") as lf:
    for path in files:
        slug=os.path.basename(path)[:-len("-pack.md")]
        if slug in done: continue
        t0=time.time()
        try:
            rows=parse_pack(path)
            hashes=[]; new_hashes=[]
            global_dup=0
            for r in rows:
                h=hashlib.sha256(ac.normalize_body(r["text"]).encode()).digest()[:16]
                hashes.append(h)
                if h in global_hashes: global_dup+=1
                else: global_hashes.add(h); new_hashes.append(h)
            exact_dup=len(hashes)-len(set(hashes))
            wc=[ac.word_count(r["text"]) for r in rows] or [0]
            sh=[set(ac.shingles(ac.skeleton_text(ac.normalize_body(r["text"])))) for r in rows]
            sigs=[ac.minhash_signature(sorted(s)) for s in sh]
            cand=ac.lsh_candidate_pairs(sigs)
            pairs50=pairs40=0; maxj=0.0
            for a,b in cand:
                j=ac.jaccard_exact(sh[a],sh[b])
                if j>maxj: maxj=j
                if j>=0.50: pairs50+=1
                elif j>=0.40: pairs40+=1
            def share(sub):
                op=[" ".join(ac.normalize_body(r["text"]).split()[:4]) for r in sub]
                c=Counter(op); return round(sum(v for v in c.values() if v>1)/max(len(op),1),3)
            rec={"slug":slug,"rows":len(rows),"exact_dup_within":exact_dup,
              "global_dup_rows":global_dup,"words_min":min(wc),"words_max":max(wc),
              "words_mean":round(statistics.mean(wc),1),"under25":sum(1 for w in wc if w<25),
              "over60":sum(1 for w in wc if w>60),"empty":sum(1 for r in rows if not r["text"]),
              "lsh_candidates":len(cand),"pairs50":pairs50,"pairs40":pairs40,
              "max_jaccard":round(maxj,3),"first25_share":share(rows[:25]),
              "all_share":share(rows),"t_s":round(time.time()-t0,3)}
        except Exception as e:
            rec={"slug":slug,"error":str(e)[:200],"t_s":round(time.time()-t0,3)}
            new_hashes=[]
        for h in new_hashes: hf.write(h)
        hf.flush()
        rf.write(json.dumps(rec)+"\n"); rf.flush()
        processed+=1
        if processed%250==0:
            msg=f"{time.strftime('%H:%M:%S')} processed_new={processed} total_done={len(done)+processed}/{len(files)} elapsed_min={round((time.time()-t_start)/60,1)} last={slug}"
            print(msg,flush=True); lf.write(msg+"\n"); lf.flush()
print("DONE processed_new",processed,"elapsed_min",round((time.time()-t_start)/60,1),flush=True)

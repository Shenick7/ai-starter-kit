#!/usr/bin/env python3
"""Mission 10.5M pilot benchmark: 10 categories, offline markdown packs only.
Reuses auto-check-category.py skeleton/shingle/minhash/lsh/jaccard."""
import re, time, hashlib, json, glob, os, statistics, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audit_gate as ac
BASE=os.environ.get("AUDIT_BASE",".")  # dir containing corpus/ and output/
CORPUS=os.environ.get("AUDIT_CORPUS", os.path.join(BASE,"corpus"))

WANT=["tatkal-booking","aadhaar-update","up-police-exam","blood-donation","10k-race",
"cardiologist","yoga","dhundhari-language","annaprashan-ceremony","kannada-script"]
files={}
for p in glob.glob(os.path.join(CORPUS,"*","*.md")):
    slug=os.path.basename(p)[:-len("-pack.md")]
    if slug in WANT: files[slug]=p
print("found",sorted(files))

def parse_pack(path):
    text=open(path,encoding="utf-8").read()
    parts=re.split(r"\n### (\d+)\. ",text)
    rows=[]
    for i in range(1,len(parts),2):
        body=parts[i+1].strip()
        title,_,rest=body.partition("\n")
        rows.append({"n":int(parts[i]),"title":title.strip(),"text":rest.strip()})
    return rows

results=[]
for slug in WANT:
    if slug not in files: results.append({"slug":slug,"missing":True}); continue
    t0=time.time(); rows=parse_pack(files[slug]); t_parse=time.time()-t0
    t0=time.time()
    hashes=[hashlib.sha256(ac.normalize_body(r["text"]).encode()).hexdigest() for r in rows]
    exact_dup=len(hashes)-len(set(hashes))
    wc=[ac.word_count(r["text"]) for r in rows]
    struct={"rows":len(rows),"exact_dup":exact_dup,"words_min":min(wc),"words_max":max(wc),
            "words_mean":round(statistics.mean(wc),1),"under25":sum(1 for w in wc if w<25),
            "over60":sum(1 for w in wc if w>60),"empty":sum(1 for r in rows if not r["text"])}
    t_struct=time.time()-t0
    t0=time.time()
    sh=[set(ac.shingles(ac.skeleton_text(ac.normalize_body(r["text"])))) for r in rows]
    sigs=[ac.minhash_signature(sorted(s)) for s in sh]
    cand=ac.lsh_candidate_pairs(sigs)
    pairs50=pairs40=0; maxj=0.0
    for a,b in cand:
        j=ac.jaccard_exact(sh[a],sh[b]); maxj=max(maxj,j)
        if j>=0.50: pairs50+=1
        elif j>=0.40: pairs40+=1
    # first-four-words share (gate metric, first 25)
    openings=[" ".join(ac.normalize_body(r["text"]).split()[:4]) for r in rows[:25]]
    from collections import Counter
    c=Counter(openings); share=sum(v for v in c.values() if v>1)/max(len(openings),1)
    t_near=time.time()-t0
    results.append({"slug":slug,**struct,"lsh_candidates":len(cand),"pairs>=0.50":pairs50,
      "pairs0.40-0.50":pairs40,"max_jaccard":round(maxj,3),"first25_opening_share":round(share,2),
      "t_parse_s":round(t_parse,3),"t_struct_s":round(t_struct,3),"t_near_s":round(t_near,3),
      "t_total_s":round(t_parse+t_struct+t_near,3)})
    print(results[-1],flush=True)

ok=[r for r in results if not r.get("missing")]
tot=sum(r["t_total_s"] for r in ok); per=tot/len(ok)
print(json.dumps({"categories":len(ok),"total_s":round(tot,2),"per_category_s":round(per,3),
 "extrapolated_10201_categories_hours_single_core":round(per*10201/3600,2)},indent=1))
json.dump(results,open(os.path.join(BASE,"benchmark-10cat.json"),"w"),indent=1)

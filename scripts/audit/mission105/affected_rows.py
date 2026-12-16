#!/usr/bin/env python3
"""Unique affected rows: rows in >=1 verified near-dup pair J>=0.50.
Recomputes only categories with pairs50>0 in full-audit/results.jsonl,
identical normalization/skeleton/shingle/LSH/exact-Jaccard as full-audit.py.
Categories with pairs50==0 contribute 0 by definition of that run.
Lower bound: LSH candidate generation can miss pairs (see METHOD)."""
import re, json, glob, os, time, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audit_gate as ac
from multiprocessing import Pool
BASE=os.environ.get("AUDIT_BASE",".")  # dir containing corpus/ and output/
CORPUS=os.environ.get("AUDIT_CORPUS", os.path.join(BASE,"corpus"))
OUT=os.environ.get("AUDIT_OUT", os.path.join(BASE,"full-audit"))

def parse_pack(path):
    text=open(path,encoding="utf-8").read()
    parts=re.split(r"\n### (\d+)\. ",text); rows=[]
    for i in range(1,len(parts),2):
        body=parts[i+1].strip(); title,_,rest=body.partition("\n")
        rows.append({"n":int(parts[i]),"text":rest.strip()})
    return rows

files={os.path.basename(p)[:-len("-pack.md")]:p for p in glob.glob(os.path.join(CORPUS,"*","*.md"))}
results=[json.loads(l) for l in open(f"{OUT}/results.jsonl")]
targets=[r for r in results if r.get("pairs50",0)>0]

def work(r):
    slug=r["slug"]; rows=parse_pack(files[slug])
    sh=[set(ac.shingles(ac.skeleton_text(ac.normalize_body(x["text"])))) for x in rows]
    sigs=[ac.minhash_signature(sorted(s)) for s in sh]
    cand=ac.lsh_candidate_pairs(sigs)
    affected=set(); pairs50=0
    for a,b in cand:
        if ac.jaccard_exact(sh[a],sh[b])>=0.50:
            pairs50+=1; affected.add(rows[a]["n"]); affected.add(rows[b]["n"])
    return {"slug":slug,"rows":len(rows),"pairs50_recomputed":pairs50,
            "pairs50_original":r["pairs50"],"match":pairs50==r["pairs50"],
            "affected_rows":len(affected),
            "affected_share":round(len(affected)/max(len(rows),1),4)}

if __name__=="__main__":
    t0=time.time()
    with Pool(4) as p:
        out=p.map(work,targets,chunksize=8)
    out.sort(key=lambda x:-x["pairs50_original"])
    mism=[x for x in out if not x["match"]]
    summary={"basis":"11 Dec 2026 offline corpus, category-local, LSH candidates + exact Jaccard >=0.50, lower bound",
      "categories_with_pairs50":len(out),"categories_zero_pairs50":len(results)-len(out),
      "total_rows_audited":sum(r["rows"] for r in results),
      "unique_affected_rows_total":sum(x["affected_rows"] for x in out),
      "affected_share_of_audited_rows":round(sum(x["affected_rows"] for x in out)/sum(r["rows"] for r in results),6),
      "pairs50_total_recomputed":sum(x["pairs50_recomputed"] for x in out),
      "pairs50_total_original":sum(x["pairs50_original"] for x in out),
      "mismatched_categories":len(mism),
      "categories_all_1025_affected":sum(1 for x in out if x["affected_rows"]==1025),
      "categories_ge_1000_affected":sum(1 for x in out if x["affected_rows"]>=1000),
      "categories_ge_500_affected":sum(1 for x in out if x["affected_rows"]>=500),
      "elapsed_s":round(time.time()-t0,1),
      "worst100_by_pairs50_with_affected":out[:100],
      "worst100_by_affected_rows":sorted(out,key=lambda x:(-x["affected_rows"],-x["pairs50_original"]))[:100]}
    with open(f"{OUT}/affected-rows.jsonl","w") as f:
        for x in sorted(out,key=lambda x:x["slug"]): f.write(json.dumps(x)+"\n")
    json.dump(summary,open(f"{OUT}/affected-summary.json","w"),indent=1)
    print(json.dumps({k:v for k,v in summary.items() if not k.startswith("worst100")},indent=1))
    print("TOP10",json.dumps(out[:10],indent=1))

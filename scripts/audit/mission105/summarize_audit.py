#!/usr/bin/env python3
import json,statistics,os
from collections import Counter
import os
BASE=os.environ.get("AUDIT_OUT","full-audit")
rows=[json.loads(l) for l in open(f"{BASE}/results.jsonl")]
ok=[r for r in rows if "error" not in r]; err=[r for r in rows if "error" in r]
def pct(n,d): return round(100*n/d,2) if d else 0
pairs=[r["pairs50"] for r in ok]
buckets=Counter()
for p in pairs:
    if p==0: buckets["0"]+=1
    elif p<=10: buckets["1-10"]+=1
    elif p<=100: buckets["11-100"]+=1
    elif p<=500: buckets["101-500"]+=1
    elif p<=1000: buckets["501-1000"]+=1
    else: buckets[">1000"]+=1
shares=[r["first25_share"] for r in ok]; allshares=[r["all_share"] for r in ok]
summary={
 "categories_processed":len(rows),"ok":len(ok),"errors":len(err),
 "error_slugs":[r["slug"] for r in err][:50],
 "total_rows":sum(r["rows"] for r in ok),
 "rows_not_1025":[r["slug"] for r in ok if r["rows"]!=1025],
 "exact_dup_within_total":sum(r["exact_dup_within"] for r in ok),
 "categories_with_exact_dup":sum(1 for r in ok if r["exact_dup_within"]>0),
 "global_dup_rows":sum(r["global_dup_rows"] for r in ok),
 "empty_total":sum(r["empty"] for r in ok),
 "under25_total":sum(r["under25"] for r in ok),
 "over60_total":sum(r["over60"] for r in ok),
 "pairs50_total":sum(pairs),"pairs40_total":sum(r["pairs40"] for r in ok),
 "categories_pairs50_gt0":sum(1 for p in pairs if p>0),
 "categories_pairs50_gt100":sum(1 for p in pairs if p>100),
 "pairs50_distribution":dict(buckets),
 "max_jaccard_overall":max((r["max_jaccard"] for r in ok),default=0),
 "first25_share_mean":round(statistics.mean(shares),3) if shares else 0,
 "first25_share_gt_0.50_categories":sum(1 for s in shares if s>0.50),
 "all_share_mean":round(statistics.mean(allshares),3) if allshares else 0,
 "all_share_gt_0.50_categories":sum(1 for s in allshares if s>0.50),
 "audit_seconds_sum":round(sum(r["t_s"] for r in ok),1),
 "worst100_by_pairs50":[{"slug":r["slug"],"pairs50":r["pairs50"],"pairs40":r["pairs40"],"max_jaccard":r["max_jaccard"],"first25_share":r["first25_share"],"all_share":r["all_share"],"exact_dup_within":r["exact_dup_within"]} for r in sorted(ok,key=lambda x:-x["pairs50"])[:100]],
 "worst20_by_first25_share":[{"slug":r["slug"],"first25_share":r["first25_share"],"pairs50":r["pairs50"]} for r in sorted(ok,key=lambda x:-x["first25_share"])[:20]],
}
json.dump(summary,open(f"{BASE}/summary.json","w"),indent=1)
print(json.dumps({k:v for k,v in summary.items() if k not in ("worst100_by_pairs50","worst20_by_first25_share")},indent=1))
print("WORST15",json.dumps(summary["worst100_by_pairs50"][:15],indent=1))

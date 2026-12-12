import csv, json, re, sys, unicodedata
csv.field_size_limit(10**9)
src, out = sys.argv[1], sys.argv[2]
BAD = re.compile(r"\b(nsfw|porn\w*|sex\w*|nude\w*|naked|erotic\w*|fetish\w*|onlyfans|hentai|gore|explicit|jailbreak\w*|dan mode|uncensored|bypass (?:the |any )?(?:filter|restriction|safety)\w*)\b", re.I)
# Titles that look like order numbers or ads for another site are dropped.
JUNK = re.compile(r"\d{6,}|\[[^\]]*\.(?:io|com|ai|app|net|co)\]", re.I)
seen=set(); rows=[]; drop={"len":0,"bad":0,"dup":0,"image":0,"junk":0}
def tidy(t):
    return re.sub(r'^[\s\-–—"“”\'‘’《》]+|[\s"“”\'‘’《》]+$', "", t).strip()
def slug(s):
    s=unicodedata.normalize("NFKD",s).encode("ascii","ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+","-",s).strip("-")[:60] or "prompt"
for r in csv.DictReader(open(src,encoding="utf-8")):
    act=tidy(r.get("act") or ""); p=(r.get("prompt") or "").strip()
    if (r.get("type") or "").upper()=="IMAGE": drop["image"]+=1; continue
    if not act or len(p)<40 or len(p)>4000: drop["len"]+=1; continue
    if BAD.search(act) or BAD.search(p): drop["bad"]+=1; continue
    if JUNK.search(act): drop["junk"]+=1; continue
    key=re.sub(r"\s+"," ",p.lower())
    if key in seen: drop["dup"]+=1; continue
    seen.add(key)
    rows.append({"title":act[:120],"text":p,"contributor":(r.get("contributor") or "").strip()[:60],"forDevs":(r.get("for_devs") or "").upper()=="TRUE"})
rows.sort(key=lambda x:(slug(x["title"]), x["title"].lower()))
used={}
for x in rows:
    b=slug(x["title"]); n=used.get(b,0)+1; used[b]=n
    x["id"]=f"pc-{b}" if n==1 else f"pc-{b}-{n}"
json.dump(rows, open(out,"w",encoding="utf-8"), ensure_ascii=False, separators=(",",":"))
print(len(rows), drop)

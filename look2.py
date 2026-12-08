"""usage: python look2.py REGEX [max]  -> enUS entries matching REGEX with their trTR text"""
import json, re, sys
en = {t["sno"]: t for t in json.load(open("strings/enUS.json", encoding="utf-8"))}
tr = {t["sno"]: t for t in json.load(open("strings/trTR.json", encoding="utf-8"))}
rx = re.compile(sys.argv[1], re.I); mx = int(sys.argv[2]) if len(sys.argv) > 2 else 15
n = 0
for sno, t in en.items():
    for k, v in t["entries"].items():
        if rx.search(v):
            print(f"[{t['name']}:{k}] {v!r}\n   -> {tr.get(sno,{}).get('entries',{}).get(k)!r}")
            n += 1
            if n >= mx: sys.exit()

import json,sys,re
sys.stdout.reconfigure(encoding='utf-8')
L=lambda l:{t['sno']:t for t in json.load(open(f'strings/{l}.json',encoding='utf-8'))}
en,tr=L('enUS'),L('trTR')
pat=re.compile('|'.join(sys.argv[1:]))
n=0
for s,t in en.items():
    for k,v in t['entries'].items():
        if pat.search(v) and len(v)<60 and s in tr:
            print(t['name'],'|',k,'|',v,'|',tr[s]['entries'].get(k)); n+=1
            if n>40: raise SystemExit

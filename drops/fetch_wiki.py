"""Fextralife Diablo 4 wiki'sinden (MediaWiki API) eşsiz/mitik eşya ve boss sayfalarını indirir.

Kullanım:  python drops/fetch_wiki.py      -> drops/cache/*.json
Ardından:  python drops/build_drops.py     -> extension/data/drops.json
"""
import json, os, sys, time, urllib.parse, urllib.request

API = "https://diablo4.wiki.fextralife.com/api.php"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36"
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "cache")

ITEM_CATEGORIES = [
    "All Mythic Items", "Mythic Unique Accessories", "Mythic Unique Amulets", "Mythic Unique Armor",
    "Mythic Unique Chests", "Mythic Unique Helms", "Mythic Unique Rings", "Mythic Unique Shields",
    "Mythic Unique Staves", "Mythic Unique Swords", "Mythic Unique Two-Handed Swords", "Mythic Unique Weapons",
    "Unique Accessories", "Unique Amulets", "Unique Armor", "Unique Axes", "Unique Boots", "Unique Bows",
    "Unique Chests", "Unique Crossbows", "Unique Daggers", "Unique Flails", "Unique Focuses", "Unique Glaives",
    "Unique Gloves", "Unique Helms", "Unique Maces", "Unique Pants", "Unique Polearms", "Unique Rings",
    "Unique Scythes", "Unique Shields", "Unique Staves", "Unique Swords", "Unique Totems",
    "Unique Two-Handed Axes", "Unique Two-Handed Maces", "Unique Two-Handed Scythes",
    "Unique Two-Handed Staves", "Unique Two-Handed Swords", "Unique Wands", "Unique Weapons",
]
# Boss (Lair) sayfaları: hedefli düşme listeleri burada.
BOSS_PAGES = [
    "Echo of Varshan", "Grigoire The Galvanic Saint", "The Beast in the Ice", "Lord Zir", "Urivar",
    "Echo of Andariel", "Duriel Maggot King", "Harbinger of Hatred", "Belial", "Echo of Lilith",
    "Bosses", "Boss Ladder", "All Mythic Items",
]


def get(params):
    params = dict(params, format="json", formatversion="2")
    url = API + "?" + urllib.parse.urlencode(params)
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # ağ hatası -> tekrar dene
            print("  tekrar:", e, file=sys.stderr)
            time.sleep(2 + attempt * 3)
    raise SystemExit("API'ye ulaşılamadı: " + url)


def category_members(cat):
    out, cont = [], {}
    while True:
        d = get(dict(action="query", list="categorymembers", cmtitle="Category:" + cat,
                     cmlimit="500", cmnamespace="0", **cont))
        out += [m["title"] for m in d["query"]["categorymembers"]]
        if "continue" not in d:
            return out
        cont = {"cmcontinue": d["continue"]["cmcontinue"]}


def fetch_pages(titles):
    pages = {}
    titles = list(titles)
    for i in range(0, len(titles), 40):
        chunk = titles[i:i + 40]
        d = get(dict(action="query", prop="revisions|categories", rvprop="content|timestamp",
                     rvslots="main", cllimit="max", redirects="1", titles="|".join(chunk)))
        redirects = {r["from"]: r["to"] for r in d["query"].get("redirects", [])}
        for p in d["query"]["pages"]:
            if p.get("missing"):
                continue
            rev = p["revisions"][0]
            pages[p["title"]] = {
                "title": p["title"],
                "wikitext": rev["slots"]["main"]["content"],
                "timestamp": rev.get("timestamp"),
                "categories": [c["title"].split(":", 1)[1] for c in p.get("categories", [])],
            }
        for src, dst in redirects.items():
            if dst in pages:
                pages[dst].setdefault("aliases", []).append(src)
        print(f"  {min(i + 40, len(titles))}/{len(titles)}")
        time.sleep(0.4)
    return pages


def game_unique_names():
    import re
    path = os.path.join(os.path.dirname(HERE), "strings", "enUS.json")
    if not os.path.exists(path):
        return set()
    out = set()
    for t in json.load(open(path, encoding="utf-8")):
        n = t["name"]
        if n.startswith("Item_") and "Unique" in n and not re.search(r"Fish|Cheat|Cosmetic|Talisman|PTR|Boost", n):
            v = (t["entries"].get("Name") or "").strip()
            v = re.sub(r"\s+", " ", v)
            if v and len(v) < 60 and not re.search(r"[\[\]{}|#<>]", v):
                out.add(v)
    return out


def main():
    os.makedirs(CACHE, exist_ok=True)
    cats = {}
    for c in ITEM_CATEGORIES:
        cats[c] = category_members(c)
        print(c, len(cats[c]))
    items = {t for v in cats.values() for t in v}
    # Kategorisi farklı olan eşsizler için (ör. Crown of Lucion -> "Helms"): oyundaki tüm eşsiz adlarını da dene.
    items |= game_unique_names()
    items = sorted(items)
    print("eşya sayfası:", len(items))
    item_pages = fetch_pages(items)
    boss_pages = fetch_pages(BOSS_PAGES)
    info = get(dict(action="query", meta="siteinfo"))["query"]["general"]
    json.dump({"fetched": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "site": info.get("base"),
               "categories": cats, "items": item_pages, "bosses": boss_pages},
              open(os.path.join(CACHE, "wiki.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("yazıldı:", os.path.join(CACHE, "wiki.json"))


if __name__ == "__main__":
    main()

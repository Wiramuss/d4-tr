"""drops/cache/wiki.json (fetch_wiki.py çıktısı) + oyun dizgileri -> extension/data/drops.json

Kaynak: Fextralife Diablo 4 Wiki (MediaWiki API). Eşya sayfalarındaki "How to get ..." bölümü ve
İn Patronu sayfalarındaki "target-farmed" listeleri ayrıştırılır. Patron, in, anahtar, ganimet, etkinlik
ve sınıf adlarının Türkçesi oyundan çıkarılmış strings/trTR.json içinden alınır (aşağıdaki T sözlüğü
her adın hangi dizgi kaydından geldiğini yorumda belirtir).

Kullanım:  python drops/build_drops.py
"""
import difflib, json, os, re, sys, time, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WIKI = os.path.join(HERE, "cache", "wiki.json")
OUT = os.path.join(ROOT, "extension", "data", "drops.json")
SITE = "https://diablo4.wiki.fextralife.com/"

# ---------------------------------------------------------------- oyun dizgileri
def load_strings():
    en = json.load(open(os.path.join(ROOT, "strings", "enUS.json"), encoding="utf-8"))
    tr = {t["sno"]: t for t in json.load(open(os.path.join(ROOT, "strings", "trTR.json"), encoding="utf-8"))}
    return en, tr


def clean_tr(s):
    if not s:
        return s
    m = re.match(r"\[n1\](.*?)\[n2\]", s)  # dilbilgisi biçimleri: ilkini al
    if m:
        s = m.group(1)
    s = re.sub(r"\{[^}]*\}", "", s)
    return s.strip()


def fold(s):
    """İngilizce/Türkçe adları karşılaştırmak için: küçük harf, aksan yok, yalnız harf+rakam."""
    s = s.replace("İ", "i").replace("I", "i").replace("ı", "i")
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]", "", s)


# Türkçe adlar: hepsi strings/trTR.json'dan (tablo adı / anahtar yorumda).
T = {
    # İn Patronları (PartyFinder_Tags tagname_bl_* ve World_Boss_* NameDetail)
    "varshan": "Varshan", "grigoire": "Grigoire", "beast": "Buzdaki Canavar", "zir": "Lort Zir",
    "urivar": "Urivar", "andariel": "Andariel", "duriel": "Duriel", "harbinger": "Nefret Müjdecisi",
    "butcher": "Kasap", "bartuc": "Kaosun Lordu Bartuc",       # Actor_S10_Bartuc_Boss
    "astaroth": "Astaroth",                                     # Actor_astaroth_boss
    "belial": "Yalanlar Lordu Belial",                          # tagname_bl_gigabelial
    "mephisto": "Sahte Nebi'nin Yankısı",                       # World_Boss_Skov_UberMephisto Name
    # Patron inleri (World_Boss_* Name)
    "lair_varshan": "Habis Yuva", "lair_grigoire": "Tövbekârlar Salonu", "lair_zir": "Kadimin Mevkisi",
    "lair_beast": "Buzul Çatlak", "lair_duriel": "Açık Buz Yarığı", "lair_andariel": "Asılı Adamın Salonu",
    "lair_urivar": "Yargı Tarlaları", "lair_harbinger": "Müjdecinin İni", "lair_belial": "Düzenbazın Sarayı",
    # İstif anahtarları (Item_BossSummoning_*)
    "key_initiate": "İn Anahtarı", "key_greater": "Büyük İn Anahtarı", "key_superior": "Üstün İn Anahtarı",
    "key_mephisto": "Sahte Nebi Özü",
    # Patron ganimetleri (Item_Collection_Item_*) — Horadrim Küpü'nde Bileştirme için
    "trophy_varshan": "Habis Kalp", "trophy_grigoire": "Canlı Çelik", "trophy_beast": "Damıtılmış Korku",
    "trophy_zir": "Enfes Kan", "trophy_urivar": "Yargıç Maskesi", "trophy_andariel": "İğneli Bebek",
    "trophy_duriel": "Izdırap Parçacığı", "trophy_harbinger": "Tiksindirici Kalp", "trophy_butcher": "Taze Et",
    "trophy_astaroth": "Kömürleşmiş Dük'ün Külü", "trophy_bartuc": "Kaotik Öz",
    # Etkinlik / sistem adları
    "lair_bosses": "İn Patronları",              # GameGuide_Category Lair Bosses_Name
    "nightmare": "Kâbus Zindanları",             # Quest_QST_NightmareSigil_Tutorial
    "cube": "Horadrim Küpü",                     # Challenge_Global Challenge_Category_116
    "transmute": "Öğe Dönüştürme",               # Recipe_X2_HoradricCube_RecycleUnique Category
    "amalgam": "Bileştirme",                     # Recipe_X2_HoradricCube_Combine
    "runewords": "Rün Kelimeleri",               # Tutorial_Runes_Introduction
    "jeweler": "Kuyumcu",                        # Vendor Jeweler
    "spark": "Göz Alıcı Kıvılcım",               # Item_CraftingMaterial_Salvage_Uber_Unique
    "torment": "İşkence",                        # WorldTiers WorldTier4
    "torment1": "İşkence I",
    "mythic": "Mitik Eşsiz", "unique": "Eşsiz",  # Stash RarityMythic / RarityUnique
    "elite": "Seçkin",
}
CLASS_TR = {  # General PlayerClass*
    "barbarian": "Barbar", "druid": "Druid", "necromancer": "Ölüm Büyücüsü", "rogue": "Haydut",
    "sorcerer": "Büyücü", "sorceress": "Büyücü", "spiritborn": "Ruhdoğumlu", "paladin": "Paladin",
    "warlock": "Kara Büyücü",
}
# Fextralife'taki patron yazımları -> kimlik
BOSS_ALIASES = [
    ("varshan", ["echo of varshan", "varshan"]),
    ("grigoire", ["grigoire the galvanic saint", "grigoire, the galvanic saint", "grigoire"]),
    ("beast", ["the beast in the ice", "beast in the ice"]),
    ("zir", ["lord zir"]),
    ("urivar", ["urivar"]),
    ("andariel", ["andariel maiden of anguish", "andariel, maiden of anguish", "echo of andariel", "andariel"]),
    ("duriel", ["duriel maggot king", "duriel, king of maggots", "duriel, the king of maggots", "duriel"]),
    ("harbinger", ["harbinger of hatred"]),
    ("butcher", ["the butcher", "butcher"]),
    ("bartuc", ["bartuc, lord of chaos", "bartuc"]),
    ("astaroth", ["astaroth"]),
    ("belial", ["belial, lord of lies", "belial"]),
]
BOSS_PAGE = {  # hedef listesi güncel olan patron sayfaları (Echo of Andariel sayfası eski, kullanılmaz)
    "Echo of Varshan": "varshan", "Grigoire The Galvanic Saint": "grigoire", "The Beast in the Ice": "beast",
    "Lord Zir": "zir", "Urivar": "urivar", "Duriel Maggot King": "duriel", "Harbinger of Hatred": "harbinger",
}
# İn kademesi (Fextralife "Lair Boss Rework" + oyunda World_Boss_*_DropDesc): İlk kademe İstifinden Büyük İn Anahtarı çıkar.
INITIATE = {"varshan", "grigoire", "beast", "zir", "urivar"}
GREATER = {"andariel", "duriel", "harbinger"}
BOSS_ORDER = ["varshan", "grigoire", "beast", "zir", "urivar", "andariel", "duriel", "harbinger",
              "butcher", "bartuc", "astaroth", "belial", "mephisto"]
WEAPON_TR = {  # ItemType_* Name
    "axe": "Balta", "bow": "Yay", "crossbow": "Arbalet", "glaive": "Kılıçlı Mızrak", "mace": "Gürz",
    "polearm": "Gönderli Silah", "quarterstaff": "Dövüş Asası", "scythe": "Tırpan", "staff": "Asa",
    "sword": "Kılıç", "dagger": "Hançer", "wand": "Değnek", "flail": "Zincirli Gürz", "focus": "Odak",
    "shield": "Kalkan", "totem": "Totem",
}
SUPER_UNIQUES = {  # Süper eşsiz canavarlar (Actor_*_RareSpawn) ve yerleri (LevelArea_*)
    "pitiless gur": ("Acımasız Gur", None),
    "gaspar stilbian": ("Gaspar Stilbian", "Yalçın Kaya"),
    "trembling mass": ("Sarsılan Kütle", "Hastalıklı Rıhtım; yalnızca gündüz"),
}


def boss_in(text):
    """Metinde geçen patron kimlikleri (sırayla, tekrarsız)."""
    t = text.lower()
    found = []
    for bid, names in BOSS_ALIASES:
        for n in names:
            i = t.find(n)
            if i >= 0:
                found.append((i, bid))
                t = t.replace(n, " " * len(n))
                break
    return [b for _, b in sorted(found) if b not in []]


def strip_wiki(s):
    s = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[https?://\S+ ([^\]]*)\]", r"\1", s)
    s = re.sub(r"'''?|<[^>]+>|&nbsp;", "", s)
    return s.replace("’", "'").strip()


def how_section(w):
    parts = re.split(r'(<htmltag tagname="h[234]"[^>]*>.*?</htmltag>)', w, flags=re.S)
    out, take = [], False
    for p in parts:
        if p.startswith("<htmltag"):
            h = strip_wiki(p).lower()
            take = bool(re.search(r"how to (get|obtain|find|farm|craft)|where to (find|get)", h))
            if take and "craft" in h:
                out.append("\n@@CRAFT\n")
            continue
        if take:
            out.append(p)
    return "\n".join(out)


def main():
    if not os.path.exists(WIKI):
        sys.exit("Önce: python drops/fetch_wiki.py")
    wiki = json.load(open(WIKI, encoding="utf-8"))
    en, tr = load_strings()

    # Oyundaki eşsiz eşya adları: fold(ingilizce) -> (ingilizce, türkçe)
    canon = {}
    for t in en:
        n = t["name"]
        if not n.startswith("Item_") or "Unique" not in n or "Fish" in n or "Cheat" in n:
            continue
        e = t["entries"].get("Name")
        trn = clean_tr(tr.get(t["sno"], {}).get("entries", {}).get("Name"))
        if e and trn and fold(e) not in canon:
            canon[fold(e)] = (re.sub(r"\s+", " ", e).strip(), re.sub(r"\s+", " ", trn))
    game_names = json.load(open(os.path.join(ROOT, "extension", "data", "game.json"), encoding="utf-8"))["names"]

    def lair_note(bid):
        bits = []
        if T.get("lair_" + bid):
            bits.append(T["lair_" + bid])
        if bid in INITIATE:
            bits.append("İstif: " + T["key_initiate"])
        elif bid in GREATER:
            bits.append("İstif: " + T["key_greater"])
        return bits

    # Patron sayfalarından hedef listeleri
    page_targets = {}
    for page, bid in BOSS_PAGE.items():
        p = wiki["bosses"].get(page)
        if not p:
            continue
        m = re.search(r"target-farmed to try to get the following(.*?)(?:<htmltag tagname=\"h3\" class=\"titlearea\">|\Z)",
                      p["wikitext"], re.S)
        if m:
            for it in re.findall(r"^\*\s*\[\[([^|\]]+)(?:\|[^\]]*)?\]\]", m.group(1), re.M):
                page_targets.setdefault(fold(re.sub(r"\s*\(.*\)$", "", it)), set()).add(bid)

    # "Bosses" sayfasındaki "Pool of Lair Boss Unique Drops" (genel eşsiz havuzu) listesi
    general_pool = set()
    bw = wiki["bosses"].get("Bosses", {}).get("wikitext", "")
    mg = re.search(r'id="GeneralUniques".*?(?=<htmltag tagname="h3" class="bonfire">What are)', bw, re.S)
    if mg:
        general_pool = {fold(x) for x in re.findall(r"^\*\s*\[\[([^|\]]+)", mg.group(0), re.M)}

    items, unmatched, conflicts, fuzzy = {}, [], [], []
    for title, p in sorted(wiki["items"].items()):
        w = p["wikitext"]
        if not re.match(r"\s*\{\{\s*(?:Template:)?Infobox_", w) and "How to get" not in w:
            continue  # liste/kategori sayfası
        mname = re.search(r"\|\s*name\s*=\s*([^\n]+)", w)
        en_name = re.sub(r"\[\[File:.*", "", mname.group(1)) if mname else title
        en_name = strip_wiki(en_name.split("|")[0]).strip() or title
        base = re.sub(r"\s*\((?:[^)]*)\)\s*$", "", en_name).strip()
        variant = re.search(r"\(([^)]*)\)\s*$", title)
        key = fold(base)
        if key not in canon:
            key2 = fold(re.sub(r"\s*\(.*\)$", "", title))
            if key2 in canon:
                key = key2
            else:  # wiki yazım hataları (ör. "Mjolnic Ring" -> "Mjölnic Ryng")
                close = difflib.get_close_matches(key, list(canon), n=1, cutoff=0.8)
                if close:
                    fuzzy.append((title, canon[close[0]][0]))
                    key = close[0]
        is_mythic = "Mythic" in (w.split("\n", 1)[0]) or any("Mythic" in c for c in p.get("categories", []))
        sec = how_section(w)
        text = strip_wiki(sec)
        sources = []

        def add(typ, name, note=None):
            s = {"type": typ, "name_tr": name}
            if note:
                s["note_tr"] = note
            if s not in sources:
                sources.append(s)

        # 1) hedefli patronlar
        targets = []
        for m in re.finditer(r"can (?:now )?b[ae] targ\w*-farmed by (?:summoning and defeating|participating in) (?:either )?([^\n]+)", text, re.I):
            seg = re.split(r"\.(?:\s|$)|\[", m.group(1))[0]
            if "nightmare dungeon" in seg.lower():
                add("dungeon", T["nightmare"], "Hedefli düşüş")
            for b in boss_in(seg):
                if b not in targets:
                    targets.append(b)
        trophies = {}
        for m in re.finditer(r"pool drop of ([^\n]+?),? using a Boss Trophy\.?\s*\n\s*\*\s*x(\d+)\s*([^\n(]+)", text, re.I):
            bs = boss_in(m.group(1))
            if bs:
                trophies[bs[0]] = int(m.group(2))
        from_page = sorted({b for b in page_targets.get(key, set())}, key=BOSS_ORDER.index)
        if targets and from_page and set(from_page) - set(targets):
            conflicts.append((en_name, targets, from_page))
        if not targets:
            targets = [b for b in from_page]
        for b in targets:
            note = ["Hedefli düşüş"] + lair_note(b)
            if b in trophies or ("trophy_" + b in T and b in trophies):
                note.append(f"{T['cube']} {T['amalgam']}: {trophies[b]}× {T['trophy_' + b]}")
            add("boss", T[b], " · ".join(note))
        for b, n in trophies.items():  # ganimeti var ama hedef cümlesi yok
            if b not in targets:
                add("boss", T[b], f"{T['cube']} {T['amalgam']}: {n}× {T['trophy_' + b]}")
        general = bool(re.search(r"general unique pool", text, re.I)) or key in general_pool or fold(base) in general_pool
        if general:
            add("boss", "Tüm " + T["lair_bosses"], "Genel eşsiz havuzu (rastgele)")
        if general or set(targets) & (INITIATE | GREATER):
            add("boss", T["belial"], f"İstif havuzu istenen İn Patronu seçilerek ayarlanabilir · {T['lair_belial']} · İstif: {T['key_superior']}")
        # 2) mitik
        # "All Mythic Items" sayfası: mitikler tüm İşkence patronlarından düşer, dünyada çok nadir.
        if is_mythic or re.search(r"Mythic Unique pool", text, re.I):
            add("boss", "Tüm " + T["lair_bosses"], f"{T['mythic']} havuzu · {T['torment1']}+ · patron başına 5 deneme × %1,5")
            add("boss", T["mephisto"], f"{T['mythic']} düşürebilir · İstif: {T['key_mephisto']}")
            add("world", "Dünya düşüşü", f"{T['torment1']}+ · son derece nadir")
        # 3) süper eşsiz canavar
        for m in re.finditer(r"by defeating (?:the Super Unique Monster |a Super Unique Monster called )?([A-Z][A-Za-z' ]+?)(?:,| at |\.|\s*\[|$)", text):
            nm = m.group(1).strip().lower()
            if nm in SUPER_UNIQUES:
                trn, where = SUPER_UNIQUES[nm]
                add("world", trn, "Süper Eşsiz canavar" + (" · " + where if where else ""))
        # 4) rastgele dünya düşüşü
        if re.search(r"drops at any Difficulty Tier|randomly be obtained by defeating", text, re.I) and not is_mythic:
            add("world", "Rastgele dünya düşüşü", "Her zorlukta; İşkence kademesi yükseldikçe şans artar")
        # 5) üretim
        mrw = re.search(r"crafting Runewords.*?Runes:\s*((?:\n\s*\*[^\n]+)+)", text, re.S)
        if mrw:
            runes = [r.strip(" *") for r in mrw.group(1).strip().split("\n") if r.strip(" *")]
            runes = [game_names.get(r.lower(), r) for r in runes]
            mb = re.search(r"Base Item \(White Quality\):\s*([^\n]+)", text)
            add("craft", f"{T['runewords']} ({T['cube']})", " + ".join(runes) + (f" · taban: {WEAPON_TR.get(variant.group(1).lower(), variant.group(1))}" if variant else ""))
        mj = re.search(r"crafted at The Jeweler, and its ingredients are:\s*((?:\n\s*\*[^\n]+)+)", text)
        if mj:
            ing = []
            for r in mj.group(1).strip().split("\n"):
                r = r.strip(" *")
                mm = re.match(r"x?(\d+)\s*(.+)", r)
                if mm:
                    nm = mm.group(2).strip()
                    nm = T["spark"] if nm.lower() == "resplendent spark" else game_names.get(nm.lower(), nm)
                    ing.append(f"{mm.group(1)}× {nm}")
            add("craft", T["jeweler"], " + ".join(ing))
        if re.search(r"Upgrade to Unique", text):
            add("craft", f"{T['cube']} · {T['transmute']}", "Aynı türden sıradan eşya + İlkel Toz → rastgele eşsiz")
        mc = re.search(r"can only drop for (?:the )?([A-Za-z, ]+?) class", text)
        cls = None
        if mc:
            cl = [CLASS_TR.get(c.strip().lower()) for c in re.split(r",|\band\b", mc.group(1)) if c.strip()]
            cls = [c for c in cl if c]

        drop_sources = [s for s in sources if s["type"] != "craft"]
        if not sources:
            unmatched.append(title)
            continue
        if key in canon:
            en_c, tr_c = canon[key]
        else:
            en_c, tr_c = base, game_names.get(base.lower())
        k = en_c.lower()
        entry = items.get(k)
        url = SITE + urllib_quote(title)
        if entry:  # aynı adlı varyantlar (rün kelimeleri: farklı taban silahlar)
            for s in sources:
                if s["type"] == "craft" and s["name_tr"].startswith(T["runewords"]):
                    continue
                if s not in entry["sources"]:
                    entry["sources"].append(s)
            if variant:
                for s in entry["sources"]:
                    vt = WEAPON_TR.get(variant.group(1).lower(), variant.group(1))
                    if s["name_tr"].startswith(T["runewords"]) and vt not in s.get("note_tr", "").split("taban: ")[-1].split(", "):
                        s["note_tr"] += ", " + vt
            continue
        entry = {"en": en_c, "tr": tr_c, "sources": sources, "url": url}
        if is_mythic:
            entry["mythic"] = True
        if cls:
            entry["class_tr"] = cls
        if not drop_sources:
            entry["craft_only"] = True
        items[k] = entry

    meta = {
        "source": "Fextralife Diablo 4 Wiki (diablo4.wiki.fextralife.com, MediaWiki API) — eşya sayfalarındaki 'How to get' bölümleri ve İn Patronu sayfalarındaki hedefli düşüş listeleri",
        "game_strings": "Patron/in/anahtar/ganimet/etkinlik adları: oyundan çıkarılan strings/trTR.json",
        "patch": "Lord of Hatred · Sezon 15 (yama 3.2.x) — wiki sayfaları en son " + max(
            p["timestamp"] for p in list(wiki["items"].values()) + list(wiki["bosses"].values()))[:10] + " tarihinde düzenlenmiş",
        "fetched": wiki["fetched"],
        "built": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "count": len(items),
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({"meta": meta, "items": items}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("eşya:", len(items), "->", OUT)
    print("kaynaksız sayfa:", len(unmatched), unmatched)
    notr = [v["en"] for v in items.values() if not v["tr"]]
    print("Türkçe adı bulunamayan:", len(notr), notr)
    print("yakın eşleşme ile düzeltilen ad:", fuzzy)
    print("patron sayfası ile çelişen (eşya sayfası esas alındı):", len(conflicts))
    for c in conflicts:
        print("  ", c)


def urllib_quote(title):
    import urllib.parse
    return urllib.parse.quote(title.replace(" ", "_"), safe="_(),'")


if __name__ == "__main__":
    main()

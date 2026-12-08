"""Build extension/data/game.json from the extracted enUS/trTR game strings."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent

# Lower rank wins when one English text has different Turkish texts in different tables.
RANKS = [
    r"Power_(Barbarian|Druid|Necro\w*|Rogue|Sorcerer|Spiritborn|Paladin|Warlock)_",
    r"SkillTags$",
    r"Affix_legendary",
    r"Item_.*Unique",
    r"(ParagonBoard|ParagonNode|ParagonGlyph)",
    r"Item_Rune",
    r"(ItemType_|ItemLabels|UIToolTips|SkillsUI|AttributeDescriptions)",
    r"(Power_|Item_|Affix_)",
]
TEMPLATE_TABLES = re.compile(
    r"^(Power_|Affix_|Item_.*Unique|Item_Rune|Paragon|AttributeDescriptions|SkillTags|UIToolTips)", re.I)
SKIP = re.compile(r"DONOTSHIP|\(PH\)|\(DNS\)|\[PH\]|_Test|DNT", re.I)
HOLE = re.compile(r"\[[^\[\]]*(?:\[[^\[\]]*\])?[^\[\]]*\]%?x?|\{(?!/?c[_}]|/?u\}|if|else|icon)[^{}]*\}")


def rank(table):
    for i, pattern in enumerate(RANKS):
        if re.match(pattern, table, re.I):
            return i
    return len(RANKS)


def clean_name(text):
    """'[n1]X[n2]Y' -> 'X'; also drops colour tags."""
    parts = [p for p in re.split(r"\[[a-z0-9]{1,3}\]", text) if p.strip()]
    return re.sub(r"\{/?c[^}]*\}|\{/?u\}", "", parts[0]).strip() if parts else ""


def branches(text):
    """Expand {if:X}a{else}b{/if}: yield the 'all true' and 'all false' variants."""
    for keep_first in (True, False):
        out = text
        while True:
            m = re.search(r"\{if:[^}]*\}((?:(?!\{if:).)*?)\{/if\}", out, re.S)
            if not m:
                break
            first, _, second = m.group(1).partition("{else}")
            out = out[:m.start()] + (first if keep_first else second) + out[m.end():]
        yield out


PLURAL = re.compile(r"\|4([^:;|{}\[\]]+?)[:;]([A-Za-zÀ-ſ']+);?")


def plural(text, which):
    """Resolve D4's '|4second:seconds;' marker to one form (1 = singular, 2 = plural)."""
    return PLURAL.sub(lambda m: m.group(which), text)


def to_lines(text):
    text = re.sub(r"\{/?c[^}]*\}|\{/?u\}|\{icon:[^}]*\}", "", text).replace("\xa0", " ")
    return [re.sub(r"[ \t]+", " ", line).strip() for line in re.split(r"[\r\n]+", text) if line.strip()]


def split_holes(line):
    """Return (literal parts, placeholder keys)."""
    parts, keys, pos = [], [], 0
    for m in HOLE.finditer(line):
        parts.append(line[pos:m.start()])
        keys.append(re.sub(r"\s", "", m.group()).lower())
        pos = m.end()
    parts.append(line[pos:])
    return parts, keys


def main():
    en, tr = ({t["sno"]: t for t in json.loads((ROOT / "strings" / f"{loc}.json").read_text("utf-8"))}
              for loc in ("enUS", "trTR"))
    names, templates = {}, {}

    def add_name(english, turkish, score):
        key = english.strip().lower()
        turkish = turkish.strip()
        if len(key) > 1 and turkish and (key not in names or score < names[key][0]):
            names[key] = (score, turkish)

    for sno, table in en.items():
        other = tr.get(sno)
        name = table["name"] or ""
        if not other or SKIP.search(name):
            continue
        score = rank(name)
        for label, english in table["entries"].items():
            turkish = other["entries"].get(label)
            if not turkish or SKIP.search(english):
                continue
            plain = clean_name(english)
            if len(plain) <= 60 and not re.search(r"[\[\]{}\r\n]", plain):
                tr_plain = clean_name(turkish)
                if name.startswith("Affix_legendary") and label == "Name":
                    full = f"{tr_plain} Yüzü"
                    if plain.lower().startswith("of "):
                        add_name(f"Aspect {plain}", full, score)
                    else:
                        add_name(f"{plain} Aspect", full, score)
                else:  # keep identical names too, so a lower-ranked table cannot override them
                    add_name(plain, tr_plain, score)
            if not TEMPLATE_TABLES.match(name):
                continue
            variants = [(e, plural(t, 1)) for which in (2, 1)
                        for e, t in zip(branches(plural(english, which)), branches(turkish))]
            for en_variant, tr_variant in variants:
                en_lines, tr_lines = to_lines(en_variant), to_lines(tr_variant)
                if len(en_lines) != len(tr_lines):
                    continue
                for e, t in zip(en_lines, tr_lines):
                    parts, keys = split_holes(e)
                    tr_parts, tr_keys = split_holes(t)
                    literal = "".join(parts)
                    if e == t or len(re.findall(r"[A-Za-z]", literal)) < 6 or (tr_keys and not keys):
                        continue
                    # map every Turkish hole to the English hole with the same expression
                    order = [keys.index(k) if k in keys else min(i, len(keys) - 1)
                             for i, k in enumerate(tr_keys)]
                    templates.setdefault(e, [parts, tr_parts, order])
                    if name == "AttributeDescriptions":
                        # bare stat label, e.g. '+[x] Maximum Life' -> 'Maximum Life'
                        bare, tr_bare = (
                            re.sub(r"^[+x%\s]+|[\s:]+$", "", " ".join(p.strip() for p in side).strip())
                            for side in (parts, tr_parts))
                        if 3 < len(bare) <= 60:
                            add_name(bare, tr_bare, len(RANKS) + 1)

    out = ROOT / "extension" / "data"
    out.mkdir(parents=True, exist_ok=True)
    data = {"names": {k: v[1] for k, v in names.items()}, "templates": list(templates.values())}
    (out / "game.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(len(names), "names,", len(templates), "templates,",
          round((out / "game.json").stat().st_size / 1e6, 1), "MB")


if __name__ == "__main__":
    main()

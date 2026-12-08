// Pure translation logic: no DOM, so it can be tested with node.
(function (root) {
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const words = (s) => s.toLowerCase().match(/[a-z]{3,}/g) || [];
  // A number as the sites print it: "+25%", "x32%", "+x32%", "[63%]", "x [80 - 100%]", "1.5"; otherwise any short text,
  // which must then be a known name (see fromTemplate).
  const VALUE = String.raw`((?:[+\-]?x?\s?\[?[\d.,]+(?:\s*-\s*[\d.,]+)?%?\]?%?x?|[+\-]?x?\s?\[[^\]]*\]%?x?)(?:\[[x+]\])?|.{0,40}?)`;

  function createTranslator(game, manual) {
    const names = new Map(Object.entries(game.names));
    const extra = new Map(
      Object.entries(manual || {}).map(([k, v]) => [norm(k).toLowerCase(), v])
    );

    // manual.json keys with {1}, {2}... are the site's own sentences with numbers in them.
    const NUMBER = String.raw`([+\-]?x?\s?\[?[\d.,]+(?:\s*-\s*[\d.,]+)?%?\]?%?x?|[+\-]?x?\s?\[[^\]]*\]%?x?|X)`;
    const manualTemplates = [];
    for (const [key, value] of Object.entries(manual || {})) {
      if (!/\{\d\}/.test(key)) continue;
      const holes = [];
      const source = norm(key)
        .split(/(\{\d\})/)
        .map((p) => (/^\{\d\}$/.test(p) ? (holes.push(p), NUMBER) : esc(p).replace(/ /g, "\\s*")))
        .join("");
      manualTemplates.push([new RegExp("^" + source + "$", "i"), holes, value]);
    }
    function fromManualTemplate(text) {
      for (const [re, holes, value] of manualTemplates) {
        const m = re.exec(text);
        if (m) return value.replace(/\{\d\}/g, (h) => m[holes.indexOf(h) + 1] ?? h);
      }
      return null;
    }

    // Index each template under its rarest literal word.
    const freq = new Map();
    for (const [parts] of game.templates)
      for (const w of new Set(words(parts.join(" "))))
        freq.set(w, (freq.get(w) || 0) + 1);
    const index = new Map();
    for (const t of game.templates) {
      // "{a} {b} Damage" and the like fit almost anything and give broken Turkish ("Yetenek: Goril Hasar").
      if (t[0].length > 1 && words(t[0].join(" ")).length < 2) continue;
      let best = null;
      for (const w of words(t[0].join(" ")))
        if (best === null || freq.get(w) < freq.get(best)) best = w;
      if (best === null) continue;
      if (!index.has(best)) index.set(best, []);
      index.get(best).push(t);
    }

    // For near matches: every long template under its three rarest words.
    let fuzzyIndex = null;
    function fuzzyCandidates(text) {
      if (fuzzyIndex === null) {
        fuzzyIndex = new Map();
        for (const t of game.templates) {
          const ws = [...new Set(words(t[0].join(" ")))];
          if (ws.length < 6) continue;
          ws.sort((x, y) => freq.get(x) - freq.get(y));
          for (const w of ws.slice(0, 3)) {
            if (!fuzzyIndex.has(w)) fuzzyIndex.set(w, []);
            fuzzyIndex.get(w).push(t);
          }
        }
      }
      const out = new Set();
      for (const w of new Set(words(text))) for (const t of fuzzyIndex.get(w) || []) out.add(t);
      return out;
    }

    function fromTemplate(text) {
      let found = null;
      let foundLength = -1;
      for (const w of new Set(words(text))) {
        for (const [parts, trParts, order] of index.get(w) || []) {
          const length = parts.join("").length;
          if (length <= foundLength || length > text.length + 5) continue;
          // The sites drop or double the game's "+" / "x" in front of a number ("X Primary Resource", "+x32%").
          const source = parts
            .map((p, i) => {
              const e = esc(p).replace(/ /g, "\\s*");
              return i === parts.length - 1 ? e : e.replace(/\\\+$/, "\\+?").replace(/(^|\\s\*)x$/, "$1x?");
            })
            .join(VALUE);
          const m = new RegExp("^" + source + "$", "i").exec(text);
          if (!m) continue;
          // Words caught by a hole must be translatable too, or "Shock Skill Damage" would come out half English.
          const values = m.slice(1).map((value = "", hole) => {
            if (/[A-Za-z]{2}/.test(value))
              return names.get(value.toLowerCase()) ?? (value.length < 40 ? translate(value) : null);
            if (/\+$/.test(parts[hole])) value = value.replace(/^\+/, "");
            if (/(^|\s)x$/.test(parts[hole])) value = value.replace(/^\+?x\s?/, "");
            return value;
          });
          if (values.includes(null)) continue;
          let out = trParts[0];
          order.forEach((hole, i) => {
            out += (values[hole] ?? "") + trParts[i + 1];
          });
          found = norm(out);
          foundLength = length;
        }
      }
      return found;
    }

    function name(text) {
      const key = text.toLowerCase();
      const found = extra.get(key) ?? names.get(key);
      if (found !== undefined) return found;
      // the sites drop or add the game's leading "The": "Beast in Ice" is the game's "The Beast in Ice"
      const other = key.startsWith("the ") ? key.slice(4) : "the " + key;
      return names.get(other) ?? null;
    }

    const cache = new Map();
    function compute(text) {
      const direct = name(text) ?? fromManualTemplate(text);
      if (direct !== null) return direct;

      let m = /^Updated on (\w+) (\d+), (\d{4})\.?$/.exec(text);
      if (m) {
        const month = "January February March April May June July August September October November December"
          .split(" ").indexOf(m[1]);
        const tr = "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split(" ");
        if (month >= 0) return `${m[2]} ${tr[month]} ${m[3]} tarihinde güncellendi.`;
      }

      m = /^Rank (\d+)(\/\d+)?$/i.exec(text);
      if (m) return `Kademe ${m[1]}${m[2] || ""}`;

      // "+3 Maximum Life", "Cooldown:", "Spark 5/5" and friends
      m = /^([^A-Za-z]*)(.*?)(\s*[:(][^A-Za-z]*|\s+\d[\d/]*|[^A-Za-z)'’]*)$/.exec(text);
      if (m && (m[1] || m[3])) {
        const core = name(m[2]);
        if (core !== null) return m[1] + core + m[3];
      }
      m = /^(\(\d+\) Set:|Set \(\d+\):)\s*(.+)$/.exec(text);
      if (m) {
        const rest = translate(m[2]);
        return rest === null ? null : `${m[1]} ${rest}`;
      }
      return fromSite(text) ?? fromRanks(text) ?? fromTemplate(text) ?? fromBareTemplate(text) ?? fromBullet(text) ??
        fromLabel(text) ?? fromNote(text) ?? fromList(text) ?? fromPair(text) ?? fromFuzzy(text) ??
        fromSentences(text);
    }

    // d4builds and Mobalytics copy the game's descriptions but drop the "(x)" extras, fix a comma or use an older
    // wording: "absorbing [63%] of your Maximum Life in damage" for the game's "...Maximum Life ([x]) in damage".
    // Line the words up with the template's (a hole takes a number) and accept a close match.
    const NUM = /^(?:[+\-]?x?\s?\[[^\]]*\]%?x?|[+\-]?x?\d[\d.,]*%?x?(?:\s?-\s?\d[\d.,]*%?)?)$/;
    const tokens = (s) =>
      s.match(/[+\-]?x?\s?\[[^\]]*\]%?x?|[+\-]?x?\d[\d.,]*%?x?(?:\s?-\s?\d[\d.,]*%?)?|[A-Za-z][A-Za-z'’]*/g) || [];
    const HOLE = {};
    const fuzzyCache = new Map();
    function templateTokens(parts) {
      if (!fuzzyCache.has(parts)) {
        const out = [];
        const optional = [];
        parts.forEach((p, i) => {
          out.push(...tokens(p).map((t) => t.toLowerCase()));
          if (i < parts.length - 1) {
            optional.push(/\(\s*$/.test(p) && /^\s*\)/.test(parts[i + 1]));
            out.push(HOLE);
          }
        });
        fuzzyCache.set(parts, [out, optional]);
      }
      return fuzzyCache.get(parts);
    }

    function fromFuzzy(text) {
      const b = tokens(text);
      const bWords = b.filter((t) => !NUM.test(t));
      if (bWords.length < 6) return null;
      const lower = b.map((t) => t.toLowerCase());
      let best = null;
      let bestScore = 0.86;
      {
        for (const t of fuzzyCandidates(text)) {
          const [parts, trParts, order] = t;
          const [a, optional] = templateTokens(parts);
          if (Math.abs(a.length - b.length) > Math.max(4, b.length * 0.25)) continue;
          // longest common subsequence, a hole matches one number
          const n = a.length;
          const k = b.length;
          const dp = Array.from({ length: n + 1 }, () => new Uint16Array(k + 1));
          const eq = (x, y) => (x === HOLE ? NUM.test(b[y]) : x === lower[y]);
          for (let i = n - 1; i >= 0; i--)
            for (let j = k - 1; j >= 0; j--)
              dp[i][j] = eq(a[i], j) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
          const score = (2 * dp[0][0]) / (n + k);
          if (score <= bestScore) continue;
          // walk the alignment: every number of the text must land in a hole or on the same number
          const values = [];
          let hole = 0;
          let ok = true;
          let i = 0;
          let j = 0;
          while (i < n && j < k) {
            if (eq(a[i], j) && dp[i][j] === dp[i + 1][j + 1] + 1) {
              if (a[i] === HOLE) values[hole++] = b[j];
              i++;
              j++;
            } else if (dp[i + 1][j] >= dp[i][j + 1]) {
              if (a[i] === HOLE) hole++;
              i++;
            } else {
              if (NUM.test(b[j])) ok = false;
              j++;
            }
          }
          for (; j < k; j++) if (NUM.test(b[j])) ok = false;
          optional.forEach((opt, h) => {
            if (values[h] === undefined && !opt) ok = false;
          });
          if (!ok) continue;
          let out = trParts[0];
          order.forEach((h, idx) => {
            out += (values[h] ?? "") + trParts[idx + 1];
          });
          best = norm(out.replace(/\s*\(\s*\)/g, ""));
          bestScore = score;
        }
      }
      return best;
    }

    const CLASSES = {
      barbarian: "Barbar", barb: "Barbar", druid: "Druid", necromancer: "Ölüm Büyücüsü", necro: "Ölüm Büyücüsü",
      rogue: "Haydut", sorcerer: "Büyücü", sorceress: "Büyücü", sorc: "Büyücü", spiritborn: "Ruhdoğumlu",
      sb: "Ruhdoğumlu", paladin: "Paladin", warlock: "Kara Büyücü",
    };
    const MONTHS = "january february march april may june july august september october november december".split(" ");
    const AYLAR = "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık".split(" ");
    const month = (w) => MONTHS.findIndex((x) => x.startsWith(w.toLowerCase().slice(0, 3)));
    // Decorative image names: "Seeker connector", "Deer selected background", "Hawezar filter", "Diablo 4 Helm Slot"
    const DECOR = [
      [/ node selected background$/i, " düğümü seçili arka planı"], [/ node background$/i, " düğümü arka planı"],
      [/ selected background$/i, " seçili arka planı"], [/ background$/i, " arka planı"],
      [/ connector$/i, " bağlantısı"], [/ filter$/i, " filtresi"], [/ Slot$/, " Yuvası"], [/ icon$/i, " simgesi"],
    ];

    /** One or more skill names written next to each other: "Leap Trample", "Incinerate Hydra". */
    function skills(text) {
      const direct = name(text);
      if (direct !== null) return direct;
      const w = text.split(" ");
      for (let i = w.length - 1; i > 0; i--) {
        const a = name(w.slice(0, i).join(" "));
        const b = a === null ? null : skills(w.slice(i).join(" "));
        if (b !== null) return `${a} ${b}`;
      }
      return fromPair(text);
    }

    // "Ball Lightning Sorcerer Endgame Build Guide", "Whirlwind Barb", "Trample Leap Druid", "Hydra Sorcerer Leveling Build"
    function buildTitle(text, bare) {
      const m = /^(.+?) (\w+)(?: (Endgame|Leveling))?(?: (Build Guide|Build|Guide))?$/i.exec(text);
      if (!m || !CLASSES[m[2].toLowerCase()]) return null;
      if (!bare && !m[3] && !m[4] && !/^(barb|sorc|necro|sb)$/i.test(m[2])) return null;
      const skill = skills(m[1]);
      if (skill === null) return null;
      const phase = m[3] ? (/^end/i.test(m[3]) ? " Oyun Sonu" : " Seviye Atlama") : "";
      const kind = { "build guide": " Yapı Rehberi", build: " Yapısı", guide: " Rehberi" }[(m[4] || "").toLowerCase()] || "";
      return `${skill} ${CLASSES[m[2].toLowerCase()]}${phase}${kind}`;
    }

    // "1h Mace", "2h Scythe": the game's own weapon type names.
    function fromWeapon(text) {
      const m = /^([12])h (\w+)$/i.exec(text);
      if (!m) return null;
      return m[1] === "2" ? names.get(`two-handed ${m[2].toLowerCase()}`) ?? null : names.get(m[2].toLowerCase()) ?? null;
    }

    // The sites' own page furniture around game names.
    function fromSite(text) {
      let m = /^Navigated to (.+)$/.exec(text);
      if (m) return `${translate(m[1]) ?? m[1]} sayfasına gidildi`;
      m = /^(.+?) (· D4 Builds|- Diablo 4)$/.exec(text);
      if (m) {
        const inner = translate(m[1]);
        return inner === null ? null : `${inner} ${m[2]}`;
      }
      m = /^(.+?) - (Diablo 4) (\w+) Build Guide$/.exec(text);
      if (m && CLASSES[m[3].toLowerCase()]) {
        const inner = translate(m[1]);
        return inner === null ? null : `${inner} - ${m[2]} ${CLASSES[m[3].toLowerCase()]} Yapı Rehberi`;
      }
      m = /^Diablo 4 (.+)$/.exec(text);
      if (m) {
        const inner = translate(m[1]);
        return inner === null ? null : `Diablo 4 ${inner}`;
      }
      m = buildTitle(text, false);
      if (m !== null) return m;
      m = /^(.+?) - By (.+)$/.exec(text);
      if (m) {
        const inner = buildTitle(m[1], true) ?? translate(m[1]);
        return inner === null ? null : `${inner} - Yapan: ${m[2]}`;
      }
      // "Whirlwind Barb (S16)", "Trample Leap Druid (S16 )"
      m = /^(.+?)\s*\((S\d+)\s*\)?$/.exec(text);
      if (m) {
        const inner = buildTitle(m[1], true) ?? translate(m[1]) ?? skills(m[1]);
        return inner === null ? null : `${inner} (${m[2]})`;
      }
      for (const [re, tr] of DECOR) {
        if (!re.test(text)) continue;
        const core = text.replace(re, "");
        const inner = name(core) ?? translate(core);
        return inner === null ? null : inner + tr;
      }
      m = fromWeapon(text);
      if (m !== null) return m;
      // dates: "Dec 7, 2026", "6th of December 2026"; ages: "4d ago", "6min ago"
      m = /^(\w{3,9})\.? (\d{1,2}), (\d{4})$/.exec(text);
      if (m && month(m[1]) >= 0) return `${m[2]} ${AYLAR[month(m[1])]} ${m[3]}`;
      m = /^(\d{1,2})(?:st|nd|rd|th) of (\w+),? (\d{4})$/.exec(text);
      if (m && month(m[2]) >= 0) return `${m[1]} ${AYLAR[month(m[2])]} ${m[3]}`;
      m = /^(\d+)\s?(min|h|d|w|m|y)o? ago$/.exec(text);
      if (m) return `${m[1]} ${{ min: "dk", h: "sa", d: "gün", w: "hafta", m: "ay", y: "yıl" }[m[2]]} önce`;
      m = /^([\d.,]+\s?K?) Favorites?$/i.exec(text);
      if (m) return `${m[1]} Favori`;
      return null;
    }

    // Item lines the sites write without the game's number:
    // "Ranks to Ball Lightning", "+2 Ranks to Shock Skills", "+1 Set count to Tal Rasha's Threefold Way".
    // The Turkish follows the game's own wording ("X için +2", "X Yeteneklerine +2", "X için +1 Set sayısı").
    function fromRanks(text) {
      let m = /^(\+?\d+ )?Set count to (.+?)\.?$/i.exec(text);
      if (m) {
        const set = name(m[2]);
        return set === null ? null : `${set} için ${(m[1] || "+1 ").trim()} Set sayısı`;
      }
      m = /^(\+?[\d.]+ )?Ranks? (?:to|of) (?:your |the )?(.+?)$/i.exec(text);
      if (!m) return null;
      const value = m[1] ? ` ${m[1].trim()}` : "";
      const skill = name(m[2]);
      if (skill !== null) return `${skill} için${value} Kademe`;
      const tag = /^(.+?)s? Skills?$/i.exec(m[2]);
      const tagName = tag && (name(tag[1]) ?? name(tag[1] + "s"));
      if (tagName) return `${tagName} Yeteneklerine${value} Kademe`;
      if (/^all skills$/i.test(m[2])) return `Tüm Yeteneklere${value} Kademe`;
      return null;
    }

    // Stat labels without their number: "Gorilla Skill Damage" is the game's "+[x] Gorilla Skill Damage".
    function fromBareTemplate(text) {
      if (/^[+\-x\d\[]/.test(text) || text.split(" ").length > 12) return null;
      const out = fromTemplate("+" + text) ?? fromTemplate("+1 " + text);
      if (out === null) return null;
      const clean = norm(out.replace(/(^|\s)\+1?(?=\s|$)|\+1?\s*(?=$)/g, " ").replace(/\s+([.,:])/g, "$1"));
      return /[+\d]/.test(clean) ? null : clean;
    }

    // "★Cain's Wild Lightning: Lightning Damage", "◆Intelligence", "- Ice Armor"
    function fromBullet(text) {
      const m = /^([★◆•·▪►✦✓✔→]+\s*|[-–—]\s+)(.+)$/.exec(text);
      if (!m) return null;
      const rest = translate(m[2]);
      return rest === null ? null : m[1] + rest;
    }

    // "Maximum Life (Worldly Endurance - Defensive)": main text plus a note in brackets.
    function fromNote(text) {
      const m = /^(.+?)\s*\(([^()]+)\)$/.exec(text);
      if (!m) return null;
      const main = name(m[1]) ?? translate(m[1]);
      if (main === null) return null;
      const parts = m[2].split(/( - | – |, )/);
      const note = parts.map((p, i) => (i % 2 ? p : /[A-Za-z]{2}/.test(p) ? name(p) ?? translate(p) : p));
      return note.includes(null) ? null : `${main} (${note.join("")})`;
    }

    // "Hydra: Frigid Hydra", "Mobility: Movement Speed (Natural Motion)",
    // "Sorcerer · Utility", "Cir. Cast 5 Skills ..."
    function fromLabel(text) {
      const known = (part) => name(part) ?? fromPair(part) ?? fromWeapon(part);
      let m = /^([^:.·]{2,40}?)(:\s*| · )(.+?)(?: \(([^()]+)\))?$/.exec(text);
      if (m) {
        const a = known(m[1]);
        const b = a === null ? null : known(m[3]) ?? translate(m[3]);
        const c = m[4] === undefined ? "" : known(m[4]);
        if (a !== null && b !== null && c !== null) {
          // the game text matched by b may carry the label already ("Pasif: ...")
          if (b.toLowerCase().startsWith(a.toLowerCase() + ":")) return b + (c && ` (${c})`);
          return a + m[2] + b + (c && ` (${c})`);
        }
      }
      m = /^([A-Z][a-z]{1,5})\. (.+)$/.exec(text);
      if (m) {
        const rest = translate(m[2]);
        if (rest !== null) return `${m[1]}. ${rest}`;
      }
      return null;
    }

    // Several sentences, or a sentence followed by a stat: translate each piece.
    function fromSentences(text) {
      // pieces and the separators between them; " - " starts a bullet line in the game's tooltips
      const pieces = text.split(/((?<=[.!:])\s+(?=[A-Z0-9+(\[-])|\s+-\s+(?=[A-Z+\[\d]))/);
      if (pieces.length < 3) return null;
      const n = (pieces.length + 1) / 2;
      // a game line can hold several of the site's sentences: try every grouping, longest first
      const best = new Array(n + 1).fill(undefined);
      best[n] = "";
      for (let i = n - 1; i >= 0; i--) {
        best[i] = null;
        for (let j = n; j > i; j--) {
          if (best[j] === null || (i === 0 && j === n)) continue;
          const chunk = pieces.slice(2 * i, 2 * j - 1).join("");
          const out = translate(chunk) ?? (/[A-Za-z]{2}/.test(chunk) ? null : chunk);
          if (out === null) continue;
          best[i] = out + (j < n ? pieces[2 * j - 1].replace(/\s+/g, " ") : "") + best[j];
          break;
        }
      }
      return best[0];
    }

    // "Helm, Chest, Shield (+50%)" or "Codex • Sorcerer": every item must be known.
    function fromList(text) {
      const parts = text.split(/(\s*[,•]\s*| - )/);
      if (parts.length < 3) return null;
      const out = parts.map((part, i) => {
        if (i % 2) return part;
        const [, core, note] = /^(.*?)(\s*\([^)]*\))?$/.exec(part);
        const found = name(core);
        return found === null ? null : found + (note || "");
      });
      return out.includes(null) ? null : out.join("");
    }

    // d4builds writes skill modifiers as "<modifier> <skill>".
    function fromPair(text) {
      const w = text.split(" ");
      if (w.length < 2 || w.length > 7 || !w.every((x) => /^([A-Z]|of$|in$|the$|at$)/.test(x))) return null;
      for (let i = w.length - 1; i > 0; i--) {
        const skill = name(w.slice(i).join(" "));
        const modifier = name(w.slice(0, i).join(" "));
        if (skill !== null && modifier !== null) return `${skill}: ${modifier}`;
      }
      return null;
    }

    /** Translate one whole string; returns null when there is nothing to change. */
    function translate(raw) {
      const text = norm(raw);
      if (!/[A-Za-z]{2}/.test(text)) return null;
      if (!cache.has(text)) cache.set(text, compute(text));
      const result = cache.get(text);
      return result === null || result === text ? null : result;
    }

    return { translate };
  }

  const api = { createTranslator };
  if (typeof module !== "undefined") module.exports = api;
  else root.D4TR = api;
})(this);

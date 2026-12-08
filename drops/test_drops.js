// node drops/test_drops.js — drops.js'in İngilizce ve Türkçe (game.json) adla eşya tanımasını sınar.
const fs = require("fs"), path = require("path"), vm = require("vm");
const ext = path.join(__dirname, "..", "extension");
const drops = JSON.parse(fs.readFileSync(path.join(ext, "data", "drops.json"), "utf8"));
const game = JSON.parse(fs.readFileSync(path.join(ext, "data", "game.json"), "utf8"));
const noop = () => {};
const window = { __d4trDropsTestData: { drops, game }, addEventListener: noop };
const document = { addEventListener: noop, body: {}, documentElement: {} };
vm.runInNewContext(fs.readFileSync(path.join(ext, "drops.js"), "utf8"), { window, document, chrome: undefined, setTimeout, clearTimeout });
const { lookup } = window.__d4trDrops;
let ok = 0, bad = 0;
const check = (name, wantEn) => {
  const it = lookup(name);
  const good = it && it.en === wantEn;
  good ? ok++ : bad++;
  if (!good) console.log("HATA:", JSON.stringify(name), "->", it && it.en, "beklenen", wantEn);
};
// her eşya: İngilizce, oyun Türkçesi, game.json Türkçesi, büyük harf
for (const [k, it] of Object.entries(drops.items)) {
  check(it.en, it.en);
  check(it.en.toUpperCase(), it.en);
  if (it.tr) check(it.tr, it.en);
  if (game.names[k]) check(game.names[k], it.en);
}
// örnekler
check("Harlequin Crest", "Harlequin Crest");
check("Soytarı Arması", "Harlequin Crest");
check("SOYTARI ARMASI", "Harlequin Crest");
check("Lucion'un Tacı", "Crown of Lucion");
check("Ahavarion, Spear of Lycander", "Ahavarion, Spear of Lycander");
console.log(lookup("Primary Core Stat") ? "HATA: eşya olmayan metin eşleşti" : "eşya olmayan metin eşleşmedi: tamam");
console.log(`tamam: ${ok}, hata: ${bad}`);
process.exit(bad ? 1 : 0);

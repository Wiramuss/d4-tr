# Katkı rehberi / Contributing

Katkılar memnuniyetle karşılanır. Türkçe ya da İngilizce yazabilirsin.

## Yanlış çeviri bildirmek
**Issues → Yanlış çeviri bildirimi** şablonunu kullan: sayfa adresi, İngilizce metin, gösterilen Türkçe ve oyundaki beklenen Türkçe.
Oyun içi adlar oyunun kendi dosyalarından gelir; bu yüzden "oyunda şöyle yazıyor" ekran görüntüsü çok işe yarar.

## Elle çeviri eklemek (`extension/data/manual.json`)
Sitelerin kendi yazıları (menüler, başlıklar, açıklamalar) ve oyunda karşılığı olmayan cümleler `extension/data/manual.json` içinde elle çevrilir.
1. Dosyada mevcut girdilerin biçimine bak ve aynısını izle (İngilizce metin → Türkçe karşılık).
2. Oyunda bulunan bir ad için **elle girdi ekleme**; o adlar `game.json`'dan (oyun dosyalarından) gelir.
3. Geçerli JSON olduğundan emin ol: `node -e "JSON.parse(require('fs').readFileSync('extension/data/manual.json','utf8'))"`
4. `node test_coverage.js` ve `node drops/test_drops.js` komutlarını çalıştır.

## Geliştirme
- Eklentiyi test etmek için `extension/` klasörünü "Paketlenmemiş öğe yükle" ile yükle.
- Zip üretmek: `node scripts/package.js`
- `raw/`, `strings/` ve `drops/cache/` git'e girmez (oyun dosyaları / önbellek).
- Oyun yaması sonrası veri yenileme adımları README'de.

## Pull request
Küçük, odaklı PR'lar aç. PR şablonundaki kutuları doldur. Oyun metinlerini wiki vb. kaynaklardan kopyalama; kaynağı oyun dosyalarıdır.

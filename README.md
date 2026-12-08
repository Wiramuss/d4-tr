# Diablo 4 Yapıları Türkçe

d4builds.gg ve mobalytics.gg/diablo-4 sayfalarını Diablo IV'ün **oyun içi Türkçe** adlarıyla gösteren Chrome/Brave eklentisi. Beceri, yüz, eşsiz eşya, glif ve istatistik adları oyundaki Türkçe metinle birebir aynıdır. Bir eşyanın üstüne gelince nereden (hangi boss, zindan ya da etkinlikten) düştüğü de görünür.

## Kurulum

1. Bu depoyu indir (Code → Download ZIP) ve aç.
2. `chrome://extensions` sayfasında **Geliştirici modu**nu aç.
3. **Paketlenmemiş öğe yükle** → `extension` klasörünü seç.

## Oyun yaması sonrası güncelleme

Türkçe adlar, kurulu oyunun yerel dosyalarındaki enUS ve trTR yazı tablolarından üretilir (Python, Node.js ve .NET gerekir):

```
python casc_static.py "<Diablo IV klasörü>" raw "StringList-Text-(enUS|trTR).dat$" "CoreTOC.dat$"
dotnet run --project extractor -c Release -- raw strings
python build_dict.py
node test_coverage.js
```

Sitenin kendi yazıları ve oyunda karşılığı olmayan cümleler `extension/data/manual.json` içinde elle çevrilmiştir.

## Yasal not

Bu, ticari olmayan bir hayran projesidir; Blizzard Entertainment, d4builds.gg ya da Mobalytics ile bağlantısı yoktur. `extension/data/game.json` içindeki oyun adları ve yazıları, oyunun kendi dosyalarından çıkarılmıştır ve Blizzard Entertainment'a aittir. Diablo, Blizzard Entertainment, Inc.'in ticari markasıdır. Hak sahibinin isteği üzerine ilgili içerik kaldırılır.

Eşyaların düşme yerleri herkese açık Diablo 4 wikilerinden derlenmiştir; kaynaklar `extension/data/drops.json` içinde belirtilir.

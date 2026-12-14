<div align="center">

# Diablo 4 Yapıları Türkçe

**d4builds.gg ve mobalytics.gg Diablo 4 yapı sayfalarını oyunun resmi Türkçe adlarıyla göster. Üstüne gelince eşyanın nereden düştüğünü de gör.**

[![Sürüm](https://img.shields.io/github/v/release/Wiramuss/d4-tr?label=s%C3%BCr%C3%BCm)](https://github.com/Wiramuss/d4-tr/releases/latest)
[![Lisans](https://img.shields.io/github/license/Wiramuss/d4-tr)](LICENSE)
[![CI](https://github.com/Wiramuss/d4-tr/actions/workflows/ci.yml/badge.svg)](https://github.com/Wiramuss/d4-tr/actions/workflows/ci.yml)
[![CodeQL](https://github.com/Wiramuss/d4-tr/actions/workflows/codeql.yml/badge.svg)](https://github.com/Wiramuss/d4-tr/actions/workflows/codeql.yml)
[![VirusTotal](https://img.shields.io/badge/VirusTotal-her%20s%C3%BCr%C3%BCm%20taran%C4%B1r-394EFF?logo=virustotal&logoColor=white)](#güvenlik--virüs-taraması)

[English](README.en.md) · [İndir](https://github.com/Wiramuss/d4-tr/releases/latest) · [Sorun bildir](https://github.com/Wiramuss/d4-tr/issues/new/choose)

![d4builds.gg sayfası Türkçe](docs/screenshots/hero.png)

</div>

Chrome, Brave ve Edge için bir eklenti. Beceri, yüz (aspect), eşsiz eşya, glif ve istatistik adları **oyundaki Türkçe metinle birebir** aynıdır; ezbere "Kıvılcım mı Spark mı?" derdi biter.

## Önce / sonra

| Eklenti yok | Eklenti var |
|---|---|
| ![Önce](docs/screenshots/before.png) | ![Sonra](docs/screenshots/hero.png) |

## Özellikler

- Beceri, yüz, eşsiz/mitik eşya, glif, ekipman yuvası ve arayüz metinleri oyun içi Türkçe adlarıyla.
- **"Nereden düşer?" kutusu:** eşyanın üstüne gelince hangi boss, zindan ya da etkinlikten düştüğü ve üretim yolu görünür.
- Sitenin kendi menü ve başlıkları da Türkçe.
- Tüm veri eklentinin içindedir; çalışırken internetten bir şey indirmez.
- Boş izin listesi: tarayıcı geçmişine, sekmelerine ya da çerezlerine erişmez.

### Galeri

| | |
|---|---|
| ![Eşya ve nereden düşer](docs/screenshots/drops-lucion.png) | ![Üretim yolu](docs/screenshots/drops-esu.png) |
| Eşsiz eşya üstüne gelince "Nereden düşer?" kutusu | Düşmeyen / üretilen eşyalarda üretim yolu |
| ![Beceri adları](docs/screenshots/skills-leveling.png) | ![mobalytics.gg](docs/screenshots/mobalytics.png) |
| Beceri ağacı ve seviye atlama sırası | mobalytics.gg yapı sayfası |

Brave'de yüklü görünümü (adres çubuğunda eklenti simgesi):

![Brave penceresi](docs/screenshots/brave-window.png)

## Desteklenen siteler

| Site | Durum |
|---|---|
| [d4builds.gg](https://d4builds.gg) | Tam destek (adlar + "Nereden düşer?") |
| [mobalytics.gg/diablo-4](https://mobalytics.gg/diablo-4) | Adlar çevrilir |

## Kurulum

Eklenti mağazada değildir; elle yüklenir (1 dakika).

1. [Releases](https://github.com/Wiramuss/d4-tr/releases/latest) sayfasından **`d4-tr-<sürüm>.zip`** dosyasını indir.
2. Zip'i **kalıcı bir klasöre çıkar** (ör. `Belgelerim\d4-tr`). Yükledikten sonra klasörü silme ya da taşıma; tarayıcı eklentiyi oradan okur.
3. **Brave:** adres çubuğuna `brave://extensions` yaz. Sağ üstten **Geliştirici modu**nu aç.
4. **Paketlenmemiş öğe yükle**'ye tıkla ve zip'i çıkardığın klasörü (içinde `manifest.json` olan) seç.
5. [d4builds.gg](https://d4builds.gg/builds/ball-lightning-sorcerer-endgame/) üzerinde bir yapı aç; adlar Türkçe görünmeli.

> **Chrome:** `chrome://extensions` · **Edge:** `edge://extensions`. Adımlar aynıdır.
>
> Zip yerine kaynaktan yüklemek istersen depoyu indirip `extension` klasörünü seçebilirsin.

### Güncelleme

Yeni sürüm zip'ini indir, eski klasörün üzerine çıkar, sonra `brave://extensions` (veya `chrome://extensions`) sayfasında eklentinin **yenile** düğmesine bas.

### Sorun giderme (Brave Shields)

Brave'in Shields özelliği bazen sayfanın betiklerini engelleyerek siteyi bozabilir. Eklenti sayfa adlarını değiştirdiği için bundan etkilenmez ama site hiç yüklenmiyorsa ya da boşsa: adres çubuğundaki aslan simgesine tıkla, bu site için **Shields'i kapat** ya da "Betikleri engelle" seçeneğini kapat, sayfayı yenile. Eklentinin kendisi için Shields ayarı gerekmez.

Eklenti çalışmıyorsa: `brave://extensions` sayfasında eklentinin **açık** olduğunu ve hata göstermediğini kontrol et; sonra sayfayı <kbd>Ctrl</kbd>+<kbd>F5</kbd> ile yenile.

## Nasıl çalışır?

- Türkçe adlar, oyunun kendi yerel dosyalarındaki enUS ve trTR yazı tablolarından üretilir (`extension/data/game.json`). Yani oyunda ne yazıyorsa sayfada da o yazar.
- `translate.js` sayfadaki İngilizce adı sözlükte bulup değiştirir; `content.js` sayfa değişikliklerini (React gibi dinamik içerik) izler.
- Sitelerin kendi yazıları ve oyunda karşılığı olmayan cümleler `extension/data/manual.json` içinde elle çevrilmiştir.
- `drops.js` eşyanın üstüne gelince "Nereden düşer?" kutusunu `extension/data/drops.json`'dan gösterir.

## Güvenlik / virüs taraması

Kullanıcı betiği ve eklenti indirmek güven ister; o yüzden her şey açık:

- **Her sürüm zip'i, GitHub Actions ile otomatik olarak [VirusTotal](https://www.virustotal.com)'da taranır.** Sürüm notlarının altındaki "VirusTotal" tablosunda dosyanın raporuna bağlantı vardır.
- Sürümle birlikte **`SHA256SUMS.txt`** yayınlanır. İndirdiğin dosyanın bozulmadığını doğrulamak için PowerShell'de:

  ```powershell
  Get-FileHash .\d4-tr-1.2.0.zip -Algorithm SHA256
  ```

  Çıkan değer `SHA256SUMS.txt` içindekiyle aynı olmalıdır.
- Zip'i kendin de üretebilirsin: `node scripts/package.js` (aynı kaynaktan her seferinde aynı zip çıkar).
- **Uzaktan kod yoktur.** Eklenti dışarıdan betik yüklemez, `eval` kullanmaz, hiçbir sunucuya veri göndermez.
- **İstenen yetkiler:** `permissions` listesi boştur. Yalnızca iki siteye içerik betiği ekler:
  - `https://d4builds.gg/*` ve `https://mobalytics.gg/*`: adları çevirmek için sayfayı okuyup değiştirmek.
  - `web_accessible_resources` (`data/*.json`): eklentinin kendi sözlüğünü aynı iki sitede yükleyebilmesi için.
- Kaynak kodun tamamı bu depoda; CodeQL her değişiklikte taranır. Güvenlik açığı için bkz. [SECURITY.md](SECURITY.md).

## Sık sorulanlar

**Hesabımı / verilerimi okuyor mu?** Hayır. Sunucuya hiçbir şey göndermez, izin istemez.

**Çeviri yanlış ya da İngilizce kalmış.** [Yanlış çeviri bildirimi](https://github.com/Wiramuss/d4-tr/issues/new/choose) aç: sayfa adresi, İngilizce metin, gösterilen Türkçe ve oyundaki Türkçe.

**Oyun yamalanınca ne olur?** Yeni içerik için sözlük yeniden üretilir (aşağıda); bu bir sürüm güncellemesi olarak yayınlanır.

**Mobil / Firefox?** Şimdilik yalnızca Chromium tabanlı masaüstü tarayıcılar (Chrome, Brave, Edge).

**"Geliştirici modu" güvenli mi?** Yalnızca elle yüklenen eklentileri açar; mağaza dışı olduğu için gereklidir. Zip'in SHA-256'sını ve VirusTotal raporunu kontrol edebilirsin.

## Katkı

Çeviri düzeltmeleri, yeni site desteği ve hata düzeltmeleri için bkz. [CONTRIBUTING.md](CONTRIBUTING.md).

## Oyun yaması sonrası güncelleme (bakım)

Türkçe adlar, kurulu oyunun yerel dosyalarındaki enUS ve trTR yazı tablolarından üretilir (Python, Node.js ve .NET gerekir):

```
python casc_static.py "<Diablo IV klasörü>" raw "StringList-Text-(enUS|trTR).dat$" "CoreTOC.dat$"
dotnet run --project extractor -c Release -- raw strings
python build_dict.py
node test_coverage.js
node drops/test_drops.js
node scripts/package.js
```

`raw/`, `strings/` ve `drops/cache/` git'e girmez. Sitenin kendi yazıları ve oyunda karşılığı olmayan cümleler `extension/data/manual.json` içinde elle çevrilmiştir.

## Yasal not

Bu, ticari olmayan bir hayran projesidir; Blizzard Entertainment, d4builds.gg ya da Mobalytics ile bağlantısı yoktur. `extension/data/game.json` içindeki oyun adları ve yazıları, oyunun kendi dosyalarından çıkarılmıştır ve Blizzard Entertainment'a aittir. Diablo, Blizzard Entertainment, Inc.'in ticari markasıdır. Hak sahibinin isteği üzerine ilgili içerik kaldırılır.

Eşyaların düşme yerleri herkese açık Diablo 4 wikilerinden derlenmiştir; kaynaklar `extension/data/drops.json` içinde belirtilir.

## Lisans

Kaynak kod ve araçlar [MIT](LICENSE) lisanslıdır. Oyun metinleri (`extension/data/game.json`) MIT kapsamında **değildir**; yukarıdaki yasal nota bakın.

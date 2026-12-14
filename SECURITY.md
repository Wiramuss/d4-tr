# Güvenlik politikası / Security policy

## Desteklenen sürümler
Yalnızca en son sürüm desteklenir. / Only the latest release is supported.

## Açık bildirme / Reporting a vulnerability
Güvenlik açığı bulduysan lütfen herkese açık issue açma. Bunun yerine bu depodaki
**Security → Report a vulnerability** (özel güvenlik danışmanlığı) yolunu kullan.
Please do not open a public issue; use GitHub's private "Report a vulnerability" feature.

## Eklenti neyi yapar / yapmaz
- Uzaktan kod çalıştırmaz, `eval` kullanmaz, dış sunucuya veri göndermez.
- Yalnızca `d4builds.gg` ve `mobalytics.gg` sayfalarında çalışır.
- İstek (permissions) listesi boştur; sadece iki siteye içerik betiği enjekte eder.
- Her sürüm zip'i VirusTotal ile otomatik taranır (bkz. README).

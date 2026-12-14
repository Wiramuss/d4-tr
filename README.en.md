<div align="center">

# Diablo 4 Builds in Turkish

**Shows d4builds.gg and mobalytics.gg Diablo 4 build pages with the game's official in-game Turkish names, plus a "Where does it drop?" box on hover.**

[![Release](https://img.shields.io/github/v/release/Wiramuss/d4-tr)](https://github.com/Wiramuss/d4-tr/releases/latest)
[![License](https://img.shields.io/github/license/Wiramuss/d4-tr)](LICENSE)
[![CI](https://github.com/Wiramuss/d4-tr/actions/workflows/ci.yml/badge.svg)](https://github.com/Wiramuss/d4-tr/actions/workflows/ci.yml)
[![CodeQL](https://github.com/Wiramuss/d4-tr/actions/workflows/codeql.yml/badge.svg)](https://github.com/Wiramuss/d4-tr/actions/workflows/codeql.yml)
[![VirusTotal](https://img.shields.io/badge/VirusTotal-every%20release%20scanned-394EFF?logo=virustotal&logoColor=white)](#security--virus-scanning)

[Türkçe](README.md) · [Download](https://github.com/Wiramuss/d4-tr/releases/latest) · [Report an issue](https://github.com/Wiramuss/d4-tr/issues/new/choose)

![d4builds.gg page in Turkish](docs/screenshots/hero.png)

</div>

A Chrome / Brave / Edge extension for Turkish Diablo 4 players. Skill, aspect, unique item, glyph and stat names match the **in-game Turkish text exactly**.

## Before / after

| Without the extension | With the extension |
|---|---|
| ![Before](docs/screenshots/before.png) | ![After](docs/screenshots/hero.png) |

## Features

- Skills, aspects, unique/mythic items, glyphs, gear slots and UI text in the in-game Turkish names.
- **"Nereden düşer?" (where does it drop) box:** hover an item to see which boss, dungeon or event drops it, and how to craft it.
- Site menus and headings translated too.
- All data ships inside the extension; nothing is downloaded at runtime.
- Empty `permissions` list: no access to history, tabs or cookies.

| | |
|---|---|
| ![Drops](docs/screenshots/drops-lucion.png) | ![Crafting](docs/screenshots/drops-esu.png) |
| Drop box on a unique item | Crafting path for items that do not drop |
| ![Skills](docs/screenshots/skills-leveling.png) | ![mobalytics.gg](docs/screenshots/mobalytics.png) |
| Skill tree and leveling order | mobalytics.gg build page |

Installed in Brave (extension icon in the toolbar):

![Brave window](docs/screenshots/brave-window.png)

## Supported sites

| Site | Status |
|---|---|
| [d4builds.gg](https://d4builds.gg) | Full (names + drop box) |
| [mobalytics.gg/diablo-4](https://mobalytics.gg/diablo-4) | Names translated |

## Installation

The extension is not in a store; load it manually (about a minute).

1. Download **`d4-tr-<version>.zip`** from [Releases](https://github.com/Wiramuss/d4-tr/releases/latest).
2. **Extract it to a permanent folder** (e.g. `Documents\d4-tr`). Do not delete or move it afterwards; the browser reads the extension from there.
3. **Brave:** go to `brave://extensions` and switch on **Developer mode** (top right).
4. Click **Load unpacked** and pick the extracted folder (the one containing `manifest.json`).
5. Open a build on [d4builds.gg](https://d4builds.gg/builds/ball-lightning-sorcerer-endgame/); names should appear in Turkish.

> **Chrome:** `chrome://extensions` - **Edge:** `edge://extensions`. Same steps.

### Updating

Download the new zip, extract over the old folder, then press the extension's reload button on the extensions page.

### Troubleshooting (Brave Shields)

Brave Shields can block scripts and break a site. If the site is blank or does not load: click the lion icon in the address bar, turn Shields off for that site (or disable "Block scripts"), and reload. The extension itself needs no Shields setting.

If it does not work, check the extension is **enabled** and shows no errors, then hard-reload the page with <kbd>Ctrl</kbd>+<kbd>F5</kbd>.

## How it works

- Turkish names are generated from the enUS and trTR string tables in the installed game's local files (`extension/data/game.json`), so the page shows exactly what the game shows.
- `translate.js` finds English names in a dictionary; `content.js` watches dynamic page changes.
- Site-specific strings and sentences with no in-game counterpart are translated by hand in `extension/data/manual.json`.
- `drops.js` renders the drop box from `extension/data/drops.json`.

## Security / virus scanning

- **Every release zip is scanned automatically on [VirusTotal](https://www.virustotal.com) by GitHub Actions.** The release notes contain a "VirusTotal" table linking to the report.
- Each release ships **`SHA256SUMS.txt`**. Verify your download in PowerShell:

  ```powershell
  Get-FileHash .\d4-tr-1.2.0.zip -Algorithm SHA256
  ```

  The value must match the one in `SHA256SUMS.txt`.
- You can build the zip yourself: `node scripts/package.js` (reproducible output).
- **No remote code**: no external scripts, no `eval`, no data sent anywhere.
- **Permissions:** the `permissions` list is empty. It only injects a content script on `https://d4builds.gg/*` and `https://mobalytics.gg/*`, and exposes `data/*.json` (its own dictionary) to those two sites.
- The full source is in this repo and CodeQL scans it. See [SECURITY.md](SECURITY.md).

## FAQ

**Does it read my account or data?** No. It sends nothing anywhere and requests no permissions.

**A translation is wrong / still English.** Open a [translation report](https://github.com/Wiramuss/d4-tr/issues/new/choose) with the page URL, English text, shown Turkish and the expected in-game Turkish.

**What happens after a game patch?** The dictionary is regenerated and released as an update (see below).

**Firefox / mobile?** Chromium-based desktop browsers only for now.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Maintenance after a game patch

Needs Python, Node.js and .NET:

```
python casc_static.py "<Diablo IV folder>" raw "StringList-Text-(enUS|trTR).dat$" "CoreTOC.dat$"
dotnet run --project extractor -c Release -- raw strings
python build_dict.py
node test_coverage.js
node drops/test_drops.js
node scripts/package.js
```

`raw/`, `strings/` and `drops/cache/` are git-ignored.

## Legal note

This is a non-commercial fan project, not affiliated with Blizzard Entertainment, d4builds.gg or Mobalytics. The game names and text in `extension/data/game.json` are extracted from the game's own files and belong to Blizzard Entertainment. Diablo is a trademark of Blizzard Entertainment, Inc. Content will be removed at the rights holder's request.

Item drop locations were compiled from public Diablo 4 wikis; sources are listed in `extension/data/drops.json`.

## License

Source code and tooling: [MIT](LICENSE). Game text (`extension/data/game.json`) is **not** covered by the MIT license; see the legal note above.

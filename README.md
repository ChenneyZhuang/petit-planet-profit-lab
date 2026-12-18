<div align="center">

# 🌿 Petit Planet Profit Lab

**An unofficial, zero-backend crafting & cooking profit calculator for *Petit Planet* (星布谷地)**

**English** · [简体中文](./README.zh-CN.md)

[![Live EN](https://img.shields.io/badge/Live_EN-petit.ichenney.com-2e8b57?style=flat-square)](https://petit.ichenney.com)
[![Live ZH](https://img.shields.io/badge/Live_ZH-xbgd.ichenney.com-2e8b57?style=flat-square)](https://xbgd.ichenney.com)
[![CI](https://github.com/ChenneyZhuang/petit-planet-profit-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/ChenneyZhuang/petit-planet-profit-lab/actions/workflows/ci.yml)
[![Zero Backend](https://img.shields.io/badge/Stack-Vanilla_HTML%2FCSS%2FJS-blue?style=flat-square)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](./LICENSE)

</div>

Helps players answer three practical questions—**what furniture to craft**, **what dishes to cook**, and **how to turn materials on hand into maximum Dough profit**—backed by cross-verified multi-source audits rather than outdated guides.

---

## 🌐 Live Site

| Edition | URL | Notes |
|---|---|---|
| **English UI** | **<https://petit.ichenney.com>** | Auto-selects English interface (use the top-right toggle to switch to 中文 anytime) |
| **Chinese UI (简体中文)** | **<https://xbgd.ichenney.com>** | Default Simplified Chinese interface |

> **Full English Localization:** Both UI controls and all **690+ game items, recipes, materials, and ingredients** are localized in English on `petit.ichenney.com` (official English names synced from GamesDB with community-aligned fallbacks), and search/filter inputs accept both English and Chinese names.

---

## ✨ Key Features

- **🪑 Furniture Crafting Catalog (`319` items · `111` materials)**
  - Union of GamesDB blueprints and Mumu DB craftable items, cross-checked against BWiki and NiaMeowDB.
  - Excludes event-limited, gacha, uncatalogued, quest, and unconfirmed recipes by default (toggleable anytime for full comparison).
  - Sort by **Profit Margin (%)**, **Direct Profit**, **Profit per Material**, **Material Cost**, or **Sell Price**.
  - One-click presets: *Scrap Wood Only*, *Frostpine Only*, *Wood Only*, *Ore Only*, *Flower Only*, *Bug Only*, and *Single-Material Recipes*.
- **🎒 Hand-Held Material Calculator (`localStorage`)**
  - Enter 1–5 materials you just gathered to see **craftable quantity** and **total profit** per furniture recipe, or filter down to craftable-only items.
- **🍳 Cooking Profit Catalog (`153` dishes · `107` ingredients)**
  - Union of Ask Petit Planet (`132` verified) and Ludens (`153` dish names), with Secret, Freestyle, and Festival/Test-suspect dishes clearly tagged.
  - Compares **Direct Sell** (`Beginner ×1.0` / `Master ×1.1` / `Proficient ×1.15` / `Perfect ×1.2`, verified half-up rounding), **Star Orders** (customizable reward + delivery fee), and **Stamina / Coin**.
  - Supports **Fish/Seafood Star** (`1★` / `2★ ×1.1` / `3★ ×1.3`) and **Crop Market** (`×0.5` – `×2.0`) opportunity-cost multipliers.
  - **"Only selected" specific-ingredient trial**: pick specific ingredients like `罗非鱼` (Tilapia) or `草莓` (Strawberry) to match compatible recipe slots and recalculate profit on the fly.
- **📦 Click-to-Lookup Reverse Usage**
  - Click any material or ingredient name in the table to open a modal listing every furniture item or dish it can craft/cook, sorted by profit.
- **🔗 Shareable URLs & Offline Preview**
  - All filters, sorting, multipliers, and active tabs sync to URL query parameters. Also works by opening `index.html` directly or generating a self-contained `preview-standalone.html`.

---

## 📐 Calculation Rules & Data Integrity

- **Furniture Margin:** `(Sell Price − Material Direct Sell Value) ÷ Material Direct Sell Value`
  - Material opportunity costs use base tiers (`1★` for bugs/fish, base tier for flowers).
- **Cooking Direct Profit:** `round_half_up(Base Ingredient Sum × Proficiency Multiplier) − Opportunity Cost`
  - **Shop Ingredient Trap:** Shop Meat / Egg / Milk cost `10` Dough to buy, but only add `2` to a dish's base value (`-8` Dough per unit at Beginner proficiency). Affected dishes are flagged and can be excluded in one click.
- **Data Transparency:** Event-limited, gacha, uncatalogued, single-source, or unconfirmed recipes are explicitly tagged instead of mixed silently into default rankings. See [`docs/DATA_MODEL.md`](./docs/DATA_MODEL.md) and [`research/`](./research/).

---

## 📁 Project Structure

```text
.
├── index.html                  # Zero-build static entrypoint
├── assets/
│   ├── i18n.js                 # Automatic EN/ZH localization & URL/hostname routing
│   ├── app.js                  # Furniture catalog, hand-held calculator & reverse lookup modal
│   ├── cooking.js              # Cooking catalog, multipliers & specific-ingredient trial
│   └── style.css               # Responsive layout, light/dark themes & sticky headers
├── data/
│   ├── furniture.json          # 319 furniture recipes with per-field provenance
│   ├── materials.json          # 111 crafting materials & base sell prices
│   ├── recipes.json            # 153 cooking recipes (Ask + Ludens union)
│   ├── ingredients.json        # 107 cooking ingredients & shop flags
│   ├── patches.json            # Incremental data patch file (single source for updates)
│   └── data.js                 # Generated browser bundle consumed by index.html
├── scripts/
│   ├── rebuild_data.py         # Apply data/patches.json & rebuild data.js + standalone preview
│   ├── test_site.js            # 213 automated frontend & data consistency assertions
│   ├── validate.py             # Furniture profit & ratio validation
│   └── validate_cooking.py     # Cooking half-up rounding & combo cost validation
├── docs/DATA_MODEL.md          # JSON schema & provenance specification
└── research/                   # Furniture & cooking multi-source audit reports
```

---

## 🛠️ Local Development & Verification

No build toolchain or server is required—open `index.html` directly in a browser, or run the local verification suite:

```bash
# 1. Apply incremental data patches (data/patches.json) and rebuild data/data.js + preview-standalone.html
python3 scripts/rebuild_data.py

# 2. Run 213 automated frontend logic & data consistency assertions
node scripts/test_site.js

# 3. Validate furniture & cooking formulas
python3 scripts/validate.py
python3 scripts/validate_cooking.py
```

---

## 🤝 Contributing, Feedback & Issues

Found an outdated price after a game patch, verified an unconfirmed blueprint in-game, want to contribute English item translations (`name_en`), or spotted a UI/calculation bug?

- **[Report a Data Correction](https://github.com/ChenneyZhuang/petit-planet-profit-lab/issues/new?template=data-correction.md)** — outdated prices, wrong recipes, or in-game verification results
- **[Report a Bug or Request a Feature](https://github.com/ChenneyZhuang/petit-planet-profit-lab/issues/new?template=bug-or-feature.md)** — UI glitches, formula issues, or new calculator ideas
- **[Browse All Issues](https://github.com/ChenneyZhuang/petit-planet-profit-lab/issues)** — both **English** and **Chinese** reports are welcome!

For direct Pull Requests updating item data:
1. Edit `data/patches.json` (or the relevant `data/*.json` files).
2. Run `python3 scripts/rebuild_data.py` to regenerate `data/data.js`.
3. Verify `node scripts/test_site.js`, `python3 scripts/validate.py`, and `python3 scripts/validate_cooking.py` all pass before opening a PR.

---

## 📚 Data Sources & References

All data is compiled and cross-verified from public community wikis and databases (every record carries per-field `provenance` metadata in `data/*.json`):

| Source | Scope | URL |
|---|---|---|
| **GamesDB** | Furniture crafting blueprints (`316`) & recipes | <https://gamesdb.gg/petit-planet/zh/recipes> |
| **Mumu Petit Planet DB (木木家具图鉴)** | Furniture sell prices, categories, sets, obtain methods & catalog flags | <https://mumu-petitplanet.com/furniture/> |
| **Ask Petit Planet** | Verified cooking recipes (`132`), cookware, unlock levels, stamina & Glenn shop | <https://askpetitplanet.com/zh-hans/wiki/cooking> · <https://askpetitplanet.com/zh-hans/wiki/glenn> |
| **Ludens Petit Planet Guide** | Cooking proficiency prices (`154` rows) & cheapest ingredient combos | <https://guide.ludens.com.tw/petit-planet/cooking-price/> |
| **BWiki (星布谷地 Wiki)** | Furniture catalog, material/crop/creature prices & cross-checks | <https://wiki.biligame.com/xbgd/%E5%9B%BE%E9%89%B4/%E5%AE%B6%E5%85%B7> |
| **GameNavi** | Creature & insect base sell prices | <https://gamenavi.net/petit-planet/> |
| **PetitPlanetGuide** | Creature price cross-verification | <https://petitplanetguide.net/> |
| **PetitPlanet101** | Cooking optional ingredient cross-verification | <https://petitplanet101.com/> |
| **NiaMeowDB** | Furniture & confirmed material counts cross-check (`808` / `253`) | <https://meowdb.com/db/petit-planet/furniture> |
| **PetitPlanetWiki.cc** | Final Beta crafting data comparison (`313` blueprints) | <https://petitplanetwiki.cc/wiki/crafting/> |

> **Upstream Note:** Mumu DB and BWiki reference community-extracted game data from `pid.im` / `planet_wiki` (documented in the audit reports below).

Audit reports & specification:
- [Furniture Data Audit (2026-12-19)](./research/2026-12-19-data-audit.md)
- [Cooking Data Audit (2026-12-19)](./research/2026-12-19-cooking-audit.md)
- [Data Model Specification](./docs/DATA_MODEL.md)

---

## ⚠️ Disclaimer & License

- This is an **unofficial fan-made tool** and is **not** affiliated with miHoYo / HoYoverse.
- All game names, item names, and underlying game data belong to their respective rights holders. No game icon or art assets are distributed in this repository.
- Source code is licensed under the [MIT License](./LICENSE).

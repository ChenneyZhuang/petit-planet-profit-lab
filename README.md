**English** | [简体中文](./README.zh-CN.md)

# 🌿 Petit Planet Profit Lab

[![CI](https://github.com/ChenneyZhuang/petit-planet-profit-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/ChenneyZhuang/petit-planet-profit-lab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

An unofficial, zero-backend crafting and cooking profit calculator for ***Petit Planet* (星布谷地)**. It helps players figure out **what to craft, what to cook, and how to use the materials on hand** for maximum Dough profit—backed by multi-source audits rather than outdated guides.

## 🌐 Live Site

| Edition | URL | Notes |
|---|---|---|
| **English UI** | **<https://petit.ichenney.com>** | Auto-selects English interface (top-right toggle to switch to 中文 anytime) |
| **Chinese UI (简体中文)** | **<https://xbgd.ichenney.com>** | Default Simplified Chinese interface |

> **Note on Item Names:** While UI controls, tables, filters, and formulas are localized in English on `petit.ichenney.com`, in-game item names are currently displayed in their original Chinese until official/community English item mappings are added.

---

## ✨ Key Features

- **Furniture Crafting Catalog (319 items · 111 materials)**
  - Union of GamesDB blueprints and Mumu DB craftable items, cross-checked against BWiki and NiaMeowDB.
  - Filters out event-limited, gacha, uncatalogued, quest, and unconfirmed recipes by default (toggleable for full comparison).
  - Sort by **Profit Margin (%)**, **Direct Profit**, **Profit per Material**, **Material Cost**, or **Sell Price**.
  - Presets for *Scrap Wood Only*, *Frostpine Only*, *Wood Only*, *Ore Only*, *Flower Only*, *Bug Only*, and *Single-Material Recipes*.
- **🎒 Hand-Held Material Calculator (`localStorage`)**
  - Enter 1–5 materials you just gathered to see **craftable quantity** and **total profit** per furniture recipe, or filter to craftable-only items.
- **🍳 Cooking Profit Catalog (153 dishes · 107 ingredients)**
  - Union of Ask Petit Planet (132 verified) and Ludens (153 dish names), with Secret, Freestyle, and Festival/Test-suspect dishes clearly tagged.
  - Compares **Direct Sell** (at Beginner `×1.0` / Master `×1.1` / Proficient `×1.15` / Perfect `×1.2`, verified half-up rounding), **Star Orders** (customizable reward + delivery fee), and **Stamina / Coin**.
  - Supports **Fish/Seafood Star** (`1★` / `2★ ×1.1` / `3★ ×1.3`) and **Crop Market** (`×0.5` – `×2.0`) opportunity-cost multipliers.
  - **"Only selected" specific-ingredient trial**: enter specific ingredients like `罗非鱼` (Tilapia) or `草莓` (Strawberry) to match compatible recipe slots and recalculate profit on the fly.
- **📦 Click-to-Lookup Reverse Usage**
  - Click any material or ingredient name in the table to open a modal listing every furniture item or dish it can make, sorted by profit.
- **🔗 Shareable URLs & Offline Preview**
  - All filters, sorting, multipliers, and active tab sync to URL query parameters. Also supports opening `index.html` locally or generating a single-file `preview-standalone.html`.

---

## 📐 Methodology & Calculation Rules

- **Furniture Margin:** `(Sell Price − Material Direct Sell Value) ÷ Material Direct Sell Value`
  - Material opportunity costs use base tiers (`1★` for bugs/fish, base tier for flowers).
- **Cooking Direct Profit:** `round_half_up(Base Ingredient Sum × Proficiency Multiplier) − Opportunity Cost`
  - **Shop Ingredient Trap:** Shop Meat / Egg / Milk cost `10` Dough to buy, but only count as `2` in dish base value (`-8` per unit at Beginner level). Dishes using shop ingredients are flagged and can be excluded with one click.
- **Data Integrity:** Uncertain, event-only, or single-source items are explicitly tagged rather than mixed silently into the default rankings. See [`docs/DATA_MODEL.md`](./docs/DATA_MODEL.md) and the audit reports in [`research/`](./research/).

---

## 📚 Data Sources & References

All data is compiled and cross-verified from public community wikis and databases (every record carries per-field `provenance` metadata in `data/*.json`):

| Source | Scope | URL |
|---|---|---|
| **GamesDB** | Furniture crafting blueprints (316) & recipes | <https://gamesdb.gg/petit-planet/zh/recipes> |
| **Mumu Petit Planet DB (木木家具图鉴)** | Furniture sell prices, categories, sets, obtain methods & catalog flags | <https://mumu-petitplanet.com/furniture/> |
| **Ask Petit Planet** | Verified cooking recipes (132), cookware, unlock levels, stamina & Glenn shop | <https://askpetitplanet.com/zh-hans/wiki/cooking> · <https://askpetitplanet.com/zh-hans/wiki/glenn> |
| **Ludens Petit Planet Guide** | Cooking proficiency prices (154 rows) & cheapest ingredient combos | <https://guide.ludens.com.tw/petit-planet/cooking-price/> |
| **BWiki (星布谷地 Wiki)** | Furniture catalog, material/crop/creature prices & cross-checks | <https://wiki.biligame.com/xbgd/%E5%9B%BE%E9%89%B4/%E5%AE%B6%E5%85%B7> |
| **GameNavi** | Creature & insect base sell prices | <https://gamenavi.net/petit-planet/> |
| **PetitPlanetGuide** | Creature price cross-verification | <https://petitplanetguide.net/> |
| **PetitPlanet101** | Cooking optional ingredient cross-verification | <https://petitplanet101.com/> |
| **NiaMeowDB** | Furniture & confirmed material counts cross-check (808 / 253) | <https://meowdb.com/db/petit-planet/furniture> |
| **PetitPlanetWiki.cc** | Final Beta crafting data comparison (313 blueprints) | <https://petitplanetwiki.cc/wiki/crafting/> |

Audit reports:
- [Furniture Data Audit (2026-12-19)](./research/2026-12-19-data-audit.md)
- [Cooking Data Audit (2026-12-19)](./research/2026-12-19-cooking-audit.md)
- [Data Model Specification](./docs/DATA_MODEL.md)

---

## 🛠️ Local Development & Testing

No build toolchain or server is required—open `index.html` directly in a browser, or run:

```bash
# 1. Apply incremental data patches (data/patches.json) and rebuild data.js + preview-standalone.html
python3 scripts/rebuild_data.py

# 2. Run 212 automated frontend & data consistency assertions
node scripts/test_site.js

# 3. Validate furniture & cooking formulas
python3 scripts/validate.py
python3 scripts/validate_cooking.py
```

---

## 🐛 Feedback, Data Corrections & Issues

Found an outdated price after a game patch, verified an unconfirmed blueprint in-game, want to help translate item names into English, or spotted a bug?

👉 **[Open a GitHub Issue](https://github.com/ChenneyZhuang/petit-planet-profit-lab/issues)** — both English and Chinese reports are welcome!

---

## ⚠️ Disclaimer & License

- This is an **unofficial fan-made tool** and is **not** affiliated with miHoYo / HoYoverse.
- All game names, item names, and underlying game data belong to their respective rights holders. No game icon assets are distributed in this repository.
- Code is licensed under the [MIT License](./LICENSE).

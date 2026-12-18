<div align="center">

# 🌿 星布谷地利润实验室 · Petit Planet Profit Lab

**一个非官方的《星布谷地 / Petit Planet》纯静态家具制作与料理利润计算器**

[English](./README.md) · **简体中文**

[![中文站](https://img.shields.io/badge/中文站-xbgd.ichenney.com-2e8b57?style=flat-square)](https://xbgd.ichenney.com)
[![English](https://img.shields.io/badge/English-petit.ichenney.com-2e8b57?style=flat-square)](https://petit.ichenney.com)
[![CI](https://github.com/ChenneyZhuang/petit-planet-profit-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/ChenneyZhuang/petit-planet-profit-lab/actions/workflows/ci.yml)
[![Zero Backend](https://img.shields.io/badge/技术栈-纯静态_HTML%2FCSS%2FJS-blue?style=flat-square)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](./LICENSE)

</div>

基于多来源交叉审计，回答玩家最关心的三个问题：**做什么家具最赚？烧什么菜最赚？手头材料怎么用最值？**——不依赖过期攻略或单来源猜测。

---

## 🌐 在线访问

| 版本 | 网址 | 说明 |
|---|---|---|
| **简体中文版** | **<https://xbgd.ichenney.com>** | 默认简体中文界面（右上角可随时切换 English） |
| **English Edition** | **<https://petit.ichenney.com>** | 自动切换英文界面 |

> **英文版全量英文化：** `petit.ichenney.com` 已完成全部界面控件以及 **690+ 家具、材料、菜谱、食材名称与分类/槽位** 的全量英文化（官方英文名同步自 GamesDB），且搜索与筛选框同时支持中英文输入。

---

## ✨ 核心功能

- **🪑 家具制作母表（`319` 款成品 · `111` 种材料）**
  - 对齐 GamesDB 制造配方与木木家具图鉴并集，结合 BWiki、NiaMeowDB 交叉核价。
  - 默认屏蔽活动限定、唤舟限定、图鉴没算、任务物品及可获得性未确认条目（可一键展开对比）。
  - 支持按 **利润率**、**单次差价**、**每份材料差价**、**材料价**、**售价** 排序，内置「只用碎木」「只用寒松木」「只用木材类」「单一材料配方」等快捷筛选。
- **🎒 手头材料试算（`localStorage` 本地保存）**
  - 折叠区填写刚刷到的 1~5 样材料及数量，表格自动计算**可做件数与总差价**，并支持勾选「只看手头够做」。
- **🍳 料理收益母表（`153` 道菜谱 · `107` 种食材）**
  - 合并 Ask Petit Planet（`132` 已核验）与 Ludens（`153` 菜名），单独标注秘方、什锦保底与节日/测试嫌疑菜谱。
  - 对比 **直卖格连**（入门 `×1.0` / 掌握 `×1.1` / 熟练 `×1.15` / 完美 `×1.2`，half-up 取整已核验）、**星订单**（自定义报酬 + 配送费）与 **回力气 / 碎钱性价比**。
  - 支持 **鱼/海鲜星级**（`1★` / `2★ ×1.1` / `3★ ×1.3`）与 **菜市作物倍率**（`×0.5` ~ `×2.0`）机会成本切换。
  - **「只用所选食材」具体食材试算**：直接输入 `罗非鱼`、`草莓` 等具体食材，自动匹配兼容槽位并按所选食材真实单价重算利润。
- **📦 点击材料 / 食材反查用途**
  - 点击表格内任意材料或食材名，弹出原生弹窗列出所有可制作的家具或料理并按收益排序。
- **🔗 链接分享 & 单文件离线预览**
  - 筛选、排序、倍率与页签状态实时同步到 URL 参数，可直接复制分享；本地可直接双击 `index.html` 或生成单文件 `preview-standalone.html` 离线打开。

---

## 📐 计算口径与数据透明度

- **家具利润率**：`（成品售价 − 材料直卖价）÷ 材料直卖价`（昆虫/鱼按 `1★` 基础价，花卉按基础档）。
- **料理直卖利润**：`round_half_up(食材基础价总和 × 熟练度倍率) − 食材机会成本`
  - **商店食材提示**：商店肉/蛋/奶买入 `10` 碎钱，但计入菜价基础值仅 `2`（每份入门先亏 `8`），页面已醒目标注并支持「🚫 不用商店食材」一键排除。
- **数据透明度**：活动限定、唤舟限定、图鉴未计入、单来源或待游戏内实测裁决的条目均显式标注，不混入默认榜单。详见 [`docs/DATA_MODEL.md`](./docs/DATA_MODEL.md) 与 [`research/`](./research/) 审计报告。

---

## 📁 项目结构

```text
.
├── index.html                  # 纯静态入口页面（无需构建即可打开）
├── assets/
│   ├── i18n.js                 # 中英文自动切换与 URL / 域名语言路由
│   ├── app.js                  # 家具母表、手头材料试算与反查弹窗
│   ├── cooking.js              # 料理母表、星级/菜市倍率与具体食材试算
│   └── style.css               # 响应式布局、浅色/深色模式与粘性表头
├── data/
│   ├── furniture.json          # 319 款家具配方与字段级来源溯源（provenance）
│   ├── materials.json          # 111 种制作材料与基础售价
│   ├── recipes.json            # 153 道料理菜谱（Ask + Ludens 并集）
│   ├── ingredients.json        # 107 种料理食材与商店食材标记
│   ├── patches.json            # 增量数据补丁（推荐的数据更新入口）
│   └── data.js                 # 供 index.html 直接加载的打包数据脚本
├── scripts/
│   ├── rebuild_data.py         # 应用 data/patches.json 并重建 data.js 与离线预览
│   ├── test_site.js            # 213 项前端逻辑与数据一致性自动化测试
│   ├── validate.py             # 家具利润率与比例校验
│   └── validate_cooking.py     # 料理 half-up 取整与组合成本校验
├── docs/DATA_MODEL.md          # JSON 字段模型与来源溯源规范
└── research/                   # 家具与料理多来源数据审计报告
```

---

## 🛠️ 本地开发与校验

无需安装前端打包工具，直接用浏览器打开 `index.html` 即可；如需增量改数据或跑校验：

```bash
# 1. 应用 data/patches.json 增量补丁，并重建 data/data.js 与 preview-standalone.html
python3 scripts/rebuild_data.py

# 2. 运行 213 项前端逻辑与数据一致性自动化测试
node scripts/test_site.js

# 3. 运行家具与料理数值公式校验
python3 scripts/validate.py
python3 scripts/validate_cooking.py
```

---

## 🤝 参与贡献与问题反馈（Issues）

如果你在游戏内实测发现售价/配方变动、确认了某张创想卡的可获得性、想帮忙补充英文物品译名（`name_en`），或者遇到了页面 Bug、有新功能建议：

- **[提交数据纠错](https://github.com/ChenneyZhuang/petit-planet-profit-lab/issues/new?template=data-correction.md)** — 售价变动、配方勘误、游戏内实测结果反馈
- **[反馈 Bug / 功能建议](https://github.com/ChenneyZhuang/petit-planet-profit-lab/issues/new?template=bug-or-feature.md)** — 页面异常、公式问题或新功能建议
- **[查看全部 Issues](https://github.com/ChenneyZhuang/petit-planet-profit-lab/issues)** — **中英文反馈均可**！

如果你想直接提交 Pull Request 更新数据：
1. 修改 `data/patches.json`（或对应的 `data/*.json`）。
2. 运行 `python3 scripts/rebuild_data.py` 重新生成 `data/data.js`。
3. 确认 `node scripts/test_site.js`、`python3 scripts/validate.py` 与 `python3 scripts/validate_cooking.py` 全部通过后再发起 PR。

---

## 📚 数据来源与参考引用

所有数据均整理并交叉核对自以下公开玩家社区与数据库（每条记录在 `data/*.json` 中均附带 `provenance` 出处字段）：

| 来源 | 用途与覆盖 | 链接 |
|---|---|---|
| **GamesDB** | 家具制造蓝图配方（`316` 条） | <https://gamesdb.gg/petit-planet/zh/recipes> |
| **木木家具图鉴** | 家具售价、分类、套组、取得方式与图鉴标记 | <https://mumu-petitplanet.com/furniture/> |
| **Ask Petit Planet** | 料理已核验菜谱（`132` 道）、厨具、解锁等级、回力气与格连商店 | <https://askpetitplanet.com/zh-hans/wiki/cooking> · <https://askpetitplanet.com/zh-hans/wiki/glenn> |
| **Ludens 料理指南** | 料理四档熟练度售价（`154` 行）与最便宜食材组合 | <https://guide.ludens.com.tw/petit-planet/cooking-price/> |
| **BWiki（星布谷地）** | 家具图鉴、材料/作物/生物单价交叉核对 | <https://wiki.biligame.com/xbgd/%E5%9B%BE%E9%89%B4/%E5%AE%B6%E5%85%B7> |
| **GameNavi** | 昆虫与生物基础售价核对 | <https://gamenavi.net/petit-planet/> |
| **PetitPlanetGuide** | 生物单价交叉核对 | <https://petitplanetguide.net/> |
| **PetitPlanet101** | 料理可选食材交叉核对 | <https://petitplanet101.com/> |
| **NiaMeowDB** | 家具与已确认材料数量交叉核对（`808` / `253`） | <https://meowdb.com/db/petit-planet/furniture> |
| **PetitPlanetWiki.cc** | Final Beta 旧版配方对照（`313` 条） | <https://petitplanetwiki.cc/wiki/crafting/> |

> **上游数据源说明：** 木木家具图鉴与 BWiki 中部分条目与配方引自玩家从正式版游戏文件整理的 `pid.im` / `planet_wiki`（详见下方审计报告）。

审计报告与数据模型：
- [家具模块数据审计报告（2026-12-19）](./research/2026-12-19-data-audit.md)
- [料理模块多来源审计报告（2026-12-19）](./research/2026-12-19-cooking-audit.md)
- [数据模型说明](./docs/DATA_MODEL.md)

---

## ⚠️ 免责声明与开源协议

- 本项目为**非官方玩家自制工具**，与米哈游 / HoYoverse 无关。
- 游戏名称、物品名称及相关数据归其权利方所有；本仓库不分发任何游戏图标或美术素材。
- 代码基于 [MIT License](./LICENSE) 开源。

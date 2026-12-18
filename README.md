# 星布谷地利润实验室 · Petit Planet Profit Lab

一个非官方的《星布谷地 / Petit Planet》纯静态制作与料理利润计算器，回答三个核心问题：

1. **做什么家具卖最赚？** 按利润率、单次差价、每份材料差价排序，支持材料多选（只用碎木、只用寒松木、只用木材类等）与「手头材料试算」。
2. **烧什么菜最赚？** 按菜谱熟练度、鱼/海鲜星级、菜市作物倍率、星订单报酬计算，对比直卖、交星订单、自己吃回力气三种去向。
3. **手里的材料/食材怎么用最值？** 点击任意材料或食材即可弹窗反查所有可用配方与收益对比；料理页签「只用所选食材」支持直接输入具体食材（如 `罗非鱼`、`草莓`）做槽位匹配与实时利润试算。

## 在线访问 / Live Site

- 🇨🇳 中文版：<https://xbgd.ichenney.com>
- 🌐 English Edition：<https://petit.ichenney.com>（自动启用英文界面，支持右上角一键切换中/英文）

> **Petit Planet Profit Lab** is an unofficial, zero-backend crafting & cooking profit calculator for *Petit Planet* (*星布谷地*). It helps you find the highest-margin furniture & dishes, reverse-lookup uses for any material/ingredient, calculate craftable quantities from hand-held materials, and compare direct selling vs. Star Orders vs. stamina value.

## 主要特性

- **家具母表 319 条 + 111 种材料**：GamesDB 与木木家具图鉴并集对齐，默认屏蔽活动限定 / 唤舟 / 图鉴没算 / 可获得性未确认条目（可一键展开对比）。
- **料理母表 153 道 + 107 种食材**：Ask Petit Planet 与 Ludens 合并对齐，支持四档熟练度倍率（half-up 取整）、商店食材负溢价提示、具体食材槽位实时试算。
- **手头材料试算 & 点击反查**：家具支持录入 1~5 样刚刷到的材料（存于浏览器 `localStorage`），实时算出可做件数与总差价；表格内点击任意材料或食材名弹出用途反查表。
- **纯静态零后端 & 可分享 URL**：筛选、排序、倍率与页签状态实时同步至 URL 参数，可直接复制分享链接。

## 本地使用与开发

- 直接用浏览器打开 `index.html` 即可使用（或运行 `python3 scripts/build_preview.py` 生成单文件离线版 `preview-standalone.html`）。
- 增量更新数据：编辑 `data/patches.json` 后运行：
  ```bash
  python3 scripts/rebuild_data.py
  ```
- 运行全量校验与 209 项自动化测试：
  ```bash
  node scripts/test_site.js
  python3 scripts/validate.py
  python3 scripts/validate_cooking.py
  ```

## 数据口径与免责声明

- 利润率 =（成品售价 − 材料直卖价）÷ 材料直卖价；材料价为机会成本（昆虫/鱼按 1★、花卉按基础档）。
- 每条数据带来源、核对日期与可信度标记；详见 `docs/DATA_MODEL.md` 及 `research/` 审计报告。
- 数据整理自公开玩家社区（GamesDB、木木家具图鉴、BWiki、Ask Petit Planet、Ludens）。
- 本项目为非官方玩家自制工具，与米哈游 / HoYoverse 无关；游戏名称与数据归其权利方所有，游戏图标素材不随仓库分发。

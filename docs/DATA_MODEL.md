# 数据模型

## materials.json

每种材料：`id`、`name_zh`、`aliases`（繁简/异名）、`tags`（木材/矿石/花卉/昆虫/鱼/海鲜/作物/水果/商店食材/杂物…）、`sell_price`（直卖基础价）、`buy_price`（如商店有售）、`price_kind`（fixed / star_scaled / flower_tier / market_variable / unsellable）、`sources`（获取途径）、`provenance`（来源 URL + 核对日期 + 可信度）。

价格规则：昆虫/鱼/海鲜 2★×1.1、3★×1.3；花卉四档 2/12/48/240；作物菜市价浮动（0.5–2 倍基础价），料理机会成本单独输入。

## furniture.json

每款成品：`id`、`name_zh`、`category`、`set`、`materials`（[{material_id, qty}]）、`sell_price`、`recipe_source`（创想卡来源）、`item_source`（成品来源，与创想卡分开）、`availability`（normal / event / gacha / uncatalogued / unconfirmed / quest）、`in_catalog`、`provenance`。

派生字段（前端计算，不落盘）：材料价、差价、利润率、每单位指定材料差价、可做件数。

## recipes.json（料理，第二阶段）

每道菜：`id`、`name_zh`、`slots`（[{kind: 具体食材/品类, quality_requirement}]）、`tool`、`unlock`、`strength`、`buff`、`provenance`。

售价 = round(Σ 食材基础售价 × 熟练度倍率)；倍率 入门 1.0 / 掌握 1.1 / 熟练 1.15 / 完美 1.2。利润 = 售价 − Σ 食材机会成本。星订单利润 = 報酬 + 配送费 − Σ 机会成本。

## 筛选语义

- 「只用木头」= 配方所有材料 tags ⊆ {木材}（可再放宽为「主要材料是木材」）。
- 「包含寒松木」= materials 含该 id；「排除昆虫」= 无材料带昆虫 tag。
- 默认榜单只含 availability=normal 且 sell_price 有值；其余可勾选显示并带标记。

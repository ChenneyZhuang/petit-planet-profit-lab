#!/usr/bin/env python3
"""合并 Ask 132 + Ludens 154 行 -> data/recipes.json / data/ingredients.json，并把料理数据追加进 data/data.js。"""
import json, pathlib
import zhconv

ROOT = pathlib.Path(__file__).resolve().parent.parent
ask = json.load(open(ROOT / "data/raw/cooking-ask.json"))
lud = json.load(open(ROOT / "data/raw/cooking-ludens.json"))
ing = json.load(open(ROOT / "data/raw/cooking-ingredients.json"))

# Ask 简体名 -> Ludens 繁体转简体名（异名对齐，人工核对）
ALIAS = {
    "三色果米糕": "三色果米制糕点", "乡野粥": "乡村风味粥", "卡拉红汁炖肉": "卡拉红酱炖肉",
    "四时蔬果汤": "四季蔬果汤", "塔法果一杯": "塔法果昔", "恰卡贝羹": "恰卡拉卡贝羹",
    "梦幻冲击土豆派": "梦幻冲击马铃薯派", "梦幻流心菠萝挞": "梦幻流心凤梨塔",
    "梦幻番茄汤汁面": "梦幻番茄汤面", "梦幻草莓奶蛋糕": "梦幻草莓奶油蛋糕",
    "梦幻蒜蓉海鲜咖": "梦幻蒜蓉海鲜咖喱", "海岸风情烤串": "海岸风情串烧",
    "海鲜大铺面": "综合海鲜面", "炽汁多果烤串": "炽汁多果串烧", "茄茄擂辣饭": "茄茄擂椒饭",
    "草莓奶蛋糕": "草莓奶油蛋糕", "菠萝烩饭": "凤梨烩饭", "蒜香流心奶面包": "蒜香流心奶油面包",
    "蔬山土豆泥": "蔬山马铃薯泥", "蔬风烤鱼": "蔬食风烤鱼", "蘑菇果蔬烤串": "蕈菇果蔬串烧",
    "露营方便烤鱼": "露营简易烤鱼", "香米糕": "香米制糕点",
}
# Ludens 独有 21 道的口径标记
LUD_ONLY_KIND = {
    "家常什锦烧烤": "freestyle", "家常什锦饮品": "freestyle", "珍稀什锦烧烤": "freestyle",
    "珍稀什锦饮品": "freestyle", "梦幻什锦烧烤": "freestyle", "梦幻什锦饮品": "freestyle",
    "年有馀庆羹": "festival_suspect", "新春汤圆": "festival_suspect", "新春水饺": "festival_suspect",
    "羊羊得意糕": "festival_suspect",
}
SHOP = {"肉", "蛋", "奶"}
ING_ALIAS = {"酪梨": "牛油果", "马铃薯": "土豆", "高丽菜": "卷心菜", "凤梨": "菠萝",
             "松球鱼": "松毬鱼", "青蟹": "锯缘青蟹", "稻米": "水稻", "白百合": None}

ing_by_name = {x["name_zh"]: x for x in ing}
# 鲜花基础档代表价 2（ingredients 中有四档代表条目时取普通档）
DERIVED = {  # 由 Ludens 最便宜组合总价反推，非单品页直读
    "皇帝星斑": 162, "紫礁螯虾": 173, "斑马虾蛄": 203, "火焰海胆": 214,
    "女神鸟尾蛤": 194, "红斑新岩瓷蟹": 203, "紫色海扇蛤": 60,
}
DAY1 = ["小麦", "水稻", "辣椒", "大蒜", "火龙果"]  # 梦幻果王：1天作物150 / 2天作物300（组合总价反推一致）
def ing_price(name_simp):
    name = name_simp
    for a, b in [("马铃薯", "土豆"), ("高丽菜", "卷心菜"), ("凤梨", "菠萝"), ("小黄瓜", "黄瓜")]:
        name = name.replace(a, b)
    name = ING_ALIAS.get(name, name)
    if name is None:
        return 2, "鲜花基础档"
    x = ing_by_name.get(name)
    if x and x["sell_price"] is not None:
        return x["sell_price"], name
    if name_simp in DERIVED:
        return DERIVED[name_simp], name
    if name.startswith("梦幻果王"):
        crop = name[4:]
        return (150 if crop in DAY1 else 300), name
    return None, name

SLOT_TAGS = [
    ("紫色品质 鱼", "紫色鱼"), ("紫色品质 海鲜", "紫色海鲜"),
    ("鱼", "鱼"), ("海鲜", "海鲜"), ("虾", "海鲜"), ("贝", "海鲜"), ("蟹", "海鲜"),
    ("龙虾", "海鲜"), ("海胆", "海鲜"),
    ("肉", "商店食材"), ("蛋", "商店食材"), ("奶", "商店食材"), ("荤食", "荤食"),
    ("水果", "水果"), ("苹果", "水果"), ("芒果", "水果"), ("蓝莓", "水果"), ("草莓", "水果"),
    ("甜瓜", "水果"), ("菠萝", "水果"), ("凤梨", "水果"), ("李子", "水果"),
    ("牛油果", "水果"), ("仙人掌果", "水果"), ("火龙果", "水果"), ("百香果", "水果"),
    ("鲜花", "鲜花"), ("小麦", "谷物"), ("谷物", "谷物"), ("水稻", "谷物"),
    ("玉米", "谷物"), ("稻米", "谷物"),
    ("蔬菜", "蔬菜"), ("番茄", "蔬菜"), ("土豆", "蔬菜"), ("胡萝卜", "蔬菜"),
    ("卷心菜", "蔬菜"), ("辣椒", "蔬菜"), ("大蒜", "蔬菜"), ("黄瓜", "蔬菜"),
    ("茄子", "蔬菜"), ("马铃薯", "蔬菜"),
    ("蘑菇", "蘑菇"), ("菇类", "蘑菇"), ("竹笋", "竹笋"),
]
def slot_tags(slots):
    """每个槽位至少贡献一个品类 tag，避免 tags 缩水冒充单品类：
    金色槽位除「金色食材」外再补真实品类；素/荤任意槽记「任意食材」；
    映射不到的槽位记「未分类」占位（宁可筛不中，不可误筛）。"""
    tags = []
    for s in slots or []:
        slot_tag_list = []
        if "金色" in s:
            slot_tag_list.append("金色食材")
        if "或" in s and "水果" not in s:
            slot_tag_list.append("任意食材")
        else:
            for kw, tag in SLOT_TAGS:
                if kw in s:
                    slot_tag_list.append(tag)
                    break
            else:
                slot_tag_list.append("未分类")
        for tag in slot_tag_list:
            if tag not in tags:
                tags.append(tag)
    return tags

lud_by_simp = {}
for x in lud:
    simp = zhconv.convert(x["name_zh"], "zh-cn")
    lud_by_simp.setdefault(simp, x)  # 谷物粥重复行只取一条

recipes, seen = [], set()
for a in ask:
    name = a["name_zh"]
    l = lud_by_simp.get(ALIAS.get(name, name))
    seen.add(ALIAS.get(name, name))
    recipes.append((name, a, l))
for simp, l in lud_by_simp.items():
    if simp not in seen:
        recipes.append((simp, None, l))

out = []
for i, (name, a, l) in enumerate(sorted(recipes, key=lambda t: t[0]), 1):
    combo, combo_cost, opp_cost, combo_missing = [], 0, 0, []
    if l:
        for c in l["cheapest_combo"]:
            cs = zhconv.convert(c, "zh-cn")
            price, canon = ing_price(cs)
            combo.append({"name": cs, "base_price": price})
            if price is None:
                combo_missing.append(cs)
            else:
                combo_cost += price
                opp_cost += 10 if canon in SHOP else price
    slots = (a or {}).get("slots") or [zhconv.convert(s, "zh-cn") for s in (l or {}).get("slots", [])]
    kind = "normal" if a else LUD_ONLY_KIND.get(name, "secret")
    prov = []
    if a:
        prov.append({"source": "Ask Petit Planet 烹饪", "url": "https://askpetitplanet.com/zh-hans/wiki/cooking", "date": "2026-12-19", "fields": "slots/tool/unlock/strength/buff"})
    if l:
        prov.append({"source": "Ludens 料理售价与熟练度", "url": "https://guide.ludens.com.tw/petit-planet/cooking-price/", "date": "2026-12-19", "fields": "slots/cheapest_combo/prices"})
    out.append({
        "id": f"r{i:03d}", "name_zh": name,
        "aliases": [l["name_zh"]] if l and l["name_zh"] != name else [],
        "slots": slots, "slot_tags": slot_tags(slots),
        "tool": (a or {}).get("tool"), "unlock": (a or {}).get("unlock"),
        "strength": (a or {}).get("strength", (l or {}).get("strength")),
        "buff": (a or {}).get("buff"), "quality": (a or {}).get("quality"),
        "catalog_base_price": (a or {}).get("base_price"),
        "cheapest_combo": combo,
        "combo_base_cost": combo_cost if l and not combo_missing else None,
        "combo_opportunity_cost": opp_cost if l and not combo_missing else None,
        "combo_missing_price": combo_missing,
        "price_beginner": (l or {}).get("price_beginner"),
        "price_master": (l or {}).get("price_master"),
        "price_proficient": (l or {}).get("price_proficient"),
        "kind": kind, "provenance": prov,
        "notes": (a or {}).get("notes"),
    })

meta = {"generated": "2026-12-19", "game_version": "1.0.0",
        "counts": {"recipes": len(out), "ask_verified": sum(1 for r in out if any(p["source"].startswith("Ask") for p in r["provenance"])),
                   "ludens": sum(1 for r in out if any(p["source"].startswith("Ludens") for p in r["provenance"]))},
        "price_model": "售价=round(食材基础价总和×熟练度倍率 入门1.0/掌握1.1/熟练1.15/完美1.2)；图鉴固定档价10/20/50为另一口径，见审计报告"}
json.dump({"meta": meta, "recipes": out}, open(ROOT / "data/recipes.json", "w"), ensure_ascii=False, indent=1)
json.dump({"meta": {"generated": "2026-12-19", "counts": {"ingredients": len(ing)}}, "ingredients": ing},
          open(ROOT / "data/ingredients.json", "w"), ensure_ascii=False, indent=1)

# 追加料理数据到 data.js（家具数据之后）
data_js = (ROOT / "data/data.js").read_text()
marker = "\nwindow.PP_COOKING = "
if marker in data_js:
    data_js = data_js.split(marker)[0]
data_js += marker + json.dumps({"meta": meta, "recipes": out, "ingredients": ing}, ensure_ascii=False) + ";\n"
(ROOT / "data/data.js").write_text(data_js)
print(meta["counts"], "combo_missing:", [(r["name_zh"], r["combo_missing_price"]) for r in out if r["combo_missing_price"]])
print("combo_cost != price_beginner:", [(r["name_zh"], r["combo_base_cost"], r["price_beginner"]) for r in out if r["combo_base_cost"] is not None and r["combo_base_cost"] != r["price_beginner"]][:20])

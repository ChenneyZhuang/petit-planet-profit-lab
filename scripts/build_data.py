#!/usr/bin/env python3
"""合并 GamesDB 316 蓝图 + 木木可制作 316，生成 data/furniture.json、data/materials.json、data/data.js。
依赖：zhconv（繁简转换，仅构建时用）。原始分段在 data/raw/。
"""
import json, collections, datetime, pathlib, re
import zhconv

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
TODAY = datetime.date.today().isoformat()

def simp(x):
    return zhconv.convert(x, "zh-cn") if x else x

# 木木(繁→简后)名 -> GamesDB 名 的异名对齐（审计+人工核对）
ALIAS = {
    "不知寒梅盆栽": "不知寒梅盆景",
    "专业摄影机": "专业摄像机",
    "凉草编织圆桌": "凉草编织圆几",
    "凉草编织壁饰": "凉草编织壁挂",
    "凉草编织边桌": "凉草编织边几",
    "双色松叶牡丹": "双色大花马齿苋",
    "松叶牡丹盆栽": "大花马齿苋盆栽",
    "缤纷松叶牡丹": "缤纷大花马齿苋",
    "双色小理花盆栽": "双色小丽花盆栽",
    "小理花盆栽": "小丽花盆栽",
    "缤纷小理花箱": "缤纷小丽花箱",
    "黄小理花挂画": "黄小丽花挂画",
    "双色孤挺花盆栽": "双色朱顶红盆栽",
    "孤挺花盆栽": "朱顶红盆栽",
    "缤纷孤挺花箱": "缤纷朱顶红箱",
    "听丰年植栽架": "听丰年种植架",
    "听丰年竹百叶窗": "听丰年竹叶帘",
    "手作诱虫灯": "手作虫灯",
    "艳粉蝶挂画": "报喜斑粉蝶挂画",
    "拾穗麦草堆": "拾穗麦草垛",
    "毛绒偶憩玩偶篮": "毛绒偶憩玩偶筐",
    "点星悬挂装饰": "点星挂饰",
    "美味餐厅招牌": "美味餐吧招牌",
    "阅读室收纳柜": "阅读室储物柜",
}
# 墙纸=壁纸 系统性异名
for _n in ["拾穗黄昏", "果果乐", "桃林侠风", "毛绒偶憩", "泊光百叶", "牧流云吉祥",
           "画室专注", "萤雪岩", "落日原", "裁荷", "露芽星"]:
    ALIAS[_n + "壁纸"] = _n + "墙纸"

# 可获得性未确认（审计结论）：商店套组隐藏配方
UNCONFIRMED = {"得闲竹椅", "得闲茶几"}
QUEST = {"神秘堆堆", "神秘祖传汤药"}

def load_segments(prefix):
    out = []
    for i in range(1, 5):
        out += json.load(open(RAW / f"{prefix}-seg{i}.json", encoding="utf-8"))
    return out

games = load_segments("gamesdb")
mumu = load_segments("mumu")
assert len(games) == 316, len(games)
assert len(mumu) == 316, len(mumu)

# 木木按简体名索引（异名对齐后）
mumu_by_name = {}
for x in mumu:
    n = simp(x["name_tw"])
    n = ALIAS.get(n, n)
    mumu_by_name[n] = x

furniture = []
matched_mumu = set()
for idx, g in enumerate(games, 1):
    name = g["name"]
    m = mumu_by_name.get(name)
    # 第二条同名鹤长生书法组（松枝+芦苇+朱砂矿石）不与木木条目合并
    is_dup_recipe = name == "鹤长生书法组" and any(mm["name"] == "松枝" for mm in g["materials"])
    if is_dup_recipe:
        m = None
    if m:
        matched_mumu.add(name)
    flags = m["flags"] if m else []
    if name in UNCONFIRMED or is_dup_recipe:
        availability = "unconfirmed"
    elif name in QUEST:
        availability = "quest"
    elif "event" in flags:
        availability = "event"
    elif "gacha" in flags:
        availability = "gacha"
    elif "uncatalogued" in flags:
        availability = "uncatalogued"
    else:
        availability = "normal"
    aliases = []
    if m and simp(m["name_tw"]) != name:
        aliases.append(simp(m["name_tw"]))
    if m and m["name_tw"] not in aliases and m["name_tw"] != name:
        aliases.append(m["name_tw"])
    obtain = re.sub(r"萨飞.+?赠礼获得", "萨飞里赠礼获得", simp(m["obtain"])) if m else None
    entry = {
        "id": f"f{idx:03d}",
        "name_zh": name,
        "aliases": aliases,
        "category": simp(m["category"]) if m else None,
        "set": simp(m["set"]) if m and m.get("set") else None,
        "materials": [{"name": mm["name"], "qty": mm["qty"]} for mm in g["materials"]],
        "sell_price": m["sell_price"] if m else None,
        "availability": availability,
        "recipe_source": obtain,
        "item_source": None,
        "in_catalog": not ({"event", "gacha", "uncatalogued"} & set(flags)),
        "provenance": [
            {"source": "GamesDB 制造配方", "url": "https://gamesdb.gg/petit-planet/zh/recipes", "date": TODAY, "fields": "materials"},
        ] + ([{"source": "木木家具图鉴", "url": "https://mumu-petitplanet.com/furniture/", "date": TODAY,
               "fields": "sell_price/category/set/obtain/flags"}] if m else []),
        "notes": [],
    }
    if is_dup_recipe:
        entry["notes"].append("GamesDB 第二条同名配方（松枝+芦苇+朱砂矿石），木木无此条，疑似任务/重要物品版，可获得性未确认")
    if name in UNCONFIRMED:
        entry["notes"].append("数据层有配方，但创想卡在 1.0.0 是否实际可获得未核实（审计结论）")
    if not m and not is_dup_recipe:
        entry["notes"].append("木木可制作名单无此款，售价/分类未核到")
    if obtain:
        entry["notes"].append("recipe_source 为木木「取得方式」原文，未区分创想卡来源与成品来源")
    furniture.append(entry)

# 木木独有（GamesDB 无配方）：流理台、芳草花艺瓶、橙端粉蝶挂画
idx = len(furniture)
for name, m in mumu_by_name.items():
    if name in matched_mumu:
        continue
    idx += 1
    flags = m["flags"]
    availability = ("event" if "event" in flags else "gacha" if "gacha" in flags
                    else "uncatalogued" if "uncatalogued" in flags else "normal")
    furniture.append({
        "id": f"f{idx:03d}",
        "name_zh": name,
        "aliases": [m["name_tw"]] if m["name_tw"] != name else [],
        "category": simp(m["category"]),
        "set": simp(m["set"]) if m.get("set") else None,
        "materials": [],
        "sell_price": m["sell_price"],
        "availability": availability,
        "recipe_source": simp(m["obtain"]),
        "item_source": None,
        "in_catalog": not ({"event", "gacha", "uncatalogued"} & set(flags)),
        "provenance": [{"source": "木木家具图鉴", "url": "https://mumu-petitplanet.com/furniture/",
                        "date": TODAY, "fields": "sell_price/category/set/obtain/flags"}],
        "notes": ["木木标可制作但 GamesDB 无此蓝图，配方材料未核到"],
    })

# ---- materials ----
price_rows = []
for fn in ["material-prices-nonflower.json", "material-prices-flower.json"]:
    p = RAW / fn
    if p.exists():
        price_rows += json.load(open(p, encoding="utf-8"))
price_by_name = {r["name"]: r for r in price_rows}

mat_names = []
for f in furniture:
    for mm in f["materials"]:
        if mm["name"] not in mat_names:
            mat_names.append(mm["name"])

materials = []
for i, name in enumerate(sorted(mat_names), 1):
    r = price_by_name.get(name, {})
    tags = r.get("tags") or (["花卉"] if r.get("tier") else [])
    materials.append({
        "id": f"m{i:03d}",
        "name_zh": name,
        "aliases": r.get("aliases", []),
        "tags": tags,
        "sell_price": r.get("sell_price"),
        "price_kind": r.get("price_kind") or ("flower_tier" if "花卉" in tags else "fixed"),
        "provenance": ([{"source": r.get("source", "见 source_url"), "url": r["source_url"], "date": TODAY}]
                       if r.get("source_url") else []),
        "notes": [r["note"]] if r.get("note") else (["单价未核到"] if r.get("sell_price") is None else []),
    })
mat_id = {m["name_zh"]: m["id"] for m in materials}
for f in furniture:
    for mm in f["materials"]:
        mm["material_id"] = mat_id[mm["name"]]

meta = {
    "generated": TODAY,
    "game_version": "1.0.0",
    "sources": ["https://gamesdb.gg/petit-planet/zh/recipes", "https://mumu-petitplanet.com/furniture/"],
    "counts": {
        "furniture": len(furniture),
        "materials": len(materials),
        "normal": sum(1 for f in furniture if f["availability"] == "normal"),
        "with_sell_price": sum(1 for f in furniture if f["sell_price"] is not None),
        "materials_missing_price": [m["name_zh"] for m in materials if m["sell_price"] is None],
    },
}

(ROOT / "data" / "furniture.json").write_text(
    json.dumps({"meta": meta, "furniture": furniture}, ensure_ascii=False, indent=1), encoding="utf-8")
(ROOT / "data" / "materials.json").write_text(
    json.dumps({"meta": meta, "materials": materials}, ensure_ascii=False, indent=1), encoding="utf-8")
data_js_path = ROOT / "data" / "data.js"
cooking_tail = ""
if data_js_path.exists():
    existing_js = data_js_path.read_text(encoding="utf-8")
    marker = "\nwindow.PP_COOKING = "
    if marker in existing_js:
        cooking_tail = marker + existing_js.split(marker, 1)[1].lstrip("\n")
data_js_path.write_text(
    "window.PP_DATA = " + json.dumps(
        {"meta": meta, "materials": materials, "furniture": furniture}, ensure_ascii=False) + ";\n" +
    cooking_tail.lstrip("\n"),
    encoding="utf-8")
print(json.dumps(meta["counts"], ensure_ascii=False))
print("availability", collections.Counter(f["availability"] for f in furniture))

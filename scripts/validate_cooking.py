#!/usr/bin/env python3
"""料理校验：Ludens 公式重算（half-up 整数式）、组合成本对账、榜单抽查。"""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
recipes = json.load(open(ROOT / "data/recipes.json"))["recipes"]
lud_path = ROOT / "data/raw/cooking-ludens.json"
if lud_path.exists():
    lud = json.load(open(lud_path))
else:
    print("提示：缺少 data/raw/cooking-ludens.json，改用 data/recipes.json 中带 Ludens 售价的条目校验。")
    lud = [r for r in recipes if r.get("price_beginner") is not None and r.get("price_master") is not None]

def sell(base, mult):  # half-up，避免浮点与银行家舍入
    return (base * mult + 50) // 100

ok_m = ok_p = 0
bad = []
for x in lud:
    if sell(x["price_beginner"], 110) == x["price_master"]:
        ok_m += 1
    else:
        bad.append((x["name_zh"], "master", x["price_beginner"], x["price_master"]))
    if sell(x["price_beginner"], 115) == x["price_proficient"]:
        ok_p += 1
    else:
        bad.append((x["name_zh"], "proficient", x["price_beginner"], x["price_proficient"]))
print(f"Ludens 公式重算：掌握 {ok_m}/{len(lud)}，熟练 {ok_p}/{len(lud)}，不一致 {bad}")

mismatch = [(r["name_zh"], r["combo_base_cost"], r["price_beginner"]) for r in recipes
            if r["combo_base_cost"] is not None and r["combo_base_cost"] != r["price_beginner"]]
print(f"母表 {len(recipes)} 道；组合基础价 != 入门价：{mismatch}")
print("缺组合价：", [r["name_zh"] for r in recipes if r["combo_opportunity_cost"] is None])

for label, mult in [("入门", 100), ("掌握", 110), ("熟练", 115), ("完美", 120)]:
    rows = sorted(((sell(r["price_beginner"], mult) - r["combo_opportunity_cost"], r["name_zh"])
                   for r in recipes if r["combo_opportunity_cost"] is not None), reverse=True)
    print(label, "直卖利润 top5:", rows[:5], "bottom3:", rows[-3:])
star = sorted(((160 - r["combo_opportunity_cost"], r["name_zh"]) for r in recipes
               if r["combo_opportunity_cost"] is not None), reverse=True)
print("星订单160 top5:", star[:5])

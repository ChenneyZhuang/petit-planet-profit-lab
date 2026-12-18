#!/usr/bin/env python3
"""校验：原图第1页14款 vs research/page1-verification.csv；1.2倍占比；异常项；缺价清单。"""
import csv, json, pathlib, collections

ROOT = pathlib.Path(__file__).resolve().parent.parent
furn = json.load(open(ROOT / "data/furniture.json", encoding="utf-8"))["furniture"]
mats = {m["name_zh"]: m for m in json.load(open(ROOT / "data/materials.json", encoding="utf-8"))["materials"]}

def profit(f):
    if f["sell_price"] is None or not f["materials"]:
        return None
    cost = 0
    for mm in f["materials"]:
        p = mats[mm["name"]]["sell_price"]
        if p is None:
            return None
        cost += p * mm["qty"]
    if cost == 0:
        return None
    return cost, f["sell_price"] - cost, (f["sell_price"] - cost) / cost

rows = []
for f in furn:
    pr = profit(f)
    rows.append((f, pr))

calcable = [(f, pr) for f, pr in rows if pr]
print(f"母表 {len(furn)} 款，可算利润 {len(calcable)} 款")
print("availability", dict(collections.Counter(f["availability"] for f in furn)))
print("normal 且可算", sum(1 for f, pr in calcable if f["availability"] == "normal"))

# 第1页校验
print("\n== 原图第1页14款校验 ==")
page1_csv = ROOT / "research/page1-verification.csv"
if page1_csv.exists():
    by_name = {}
    for f, pr in rows:
        by_name.setdefault(f["name_zh"], (f, pr))
    ok = 0
    total = 0
    with open(page1_csv, encoding="utf-8-sig") as fh:
        for r in csv.DictReader(fh):
            total += 1
            name = r["成品"]
            f, pr = by_name[name]
            exp_cost, exp_sell = int(r["材料价_重算"]), int(r["成品售价_核对"])
            exp_diff, exp_rate = int(r["差价_重算"]), r["利润率_重算"]
            got_rate = f"{pr[2]*100:.2f}".rstrip("0").rstrip(".") + "%"
            good = pr[0] == exp_cost and f["sell_price"] == exp_sell and pr[1] == exp_diff
            ok += good
            print(f"{'PASS' if good else 'FAIL'} {name}: 材料价{pr[0]}/{exp_cost} 售价{f['sell_price']}/{exp_sell} 差价{pr[1]}/{exp_diff} 利润率{got_rate}/{exp_rate}")
    print(f"第1页 {ok}/{total} 通过")
    assert ok == total, f"第1页校验存在失败项: {ok}/{total}"
else:
    print("（跳过：未包含本地 research/page1-verification.csv）")

# 1.2 倍占比（售价与材料价*1.2 相差 <=1 碎钱，容四舍五入）
near = [(f, pr) for f, pr in calcable if abs(f["sell_price"] - pr[0] * 1.2) <= 1]
print(f"\n售价≈材料价×1.2（±1）: {len(near)}/{len(calcable)} = {len(near)/len(calcable):.1%}")
exact20 = [(f, pr) for f, pr in calcable if abs(pr[2] - 0.2) < 0.005]
print(f"利润率≈20%: {len(exact20)}/{len(calcable)} = {len(exact20)/len(calcable):.1%}")

print("\n== 异常项：利润率 >50% ==")
for f, pr in sorted(calcable, key=lambda x: -x[1][2]):
    if pr[2] > 0.5:
        print(f"{pr[2]*100:7.2f}% 差价{pr[1]:+5d} 材料价{pr[0]:4d} 售价{f['sell_price']:4d} [{f['availability']}] {f['name_zh']}  "
              + "、".join(f"{mm['name']}×{mm['qty']}" for mm in f["materials"]))
print("\n== 异常项：利润率 <0 ==")
for f, pr in sorted(calcable, key=lambda x: x[1][2]):
    if pr[2] < 0:
        print(f"{pr[2]*100:7.2f}% 差价{pr[1]:+5d} 材料价{pr[0]:4d} 售价{f['sell_price']:4d} [{f['availability']}] {f['name_zh']}  "
              + "、".join(f"{mm['name']}×{mm['qty']}" for mm in f["materials"]))

print("\n== 利润率 20%~50%（非标准档）==")
for f, pr in sorted(calcable, key=lambda x: -x[1][2]):
    if 0.205 < pr[2] <= 0.5:
        print(f"{pr[2]*100:7.2f}% 差价{pr[1]:+5d} [{f['availability']}] {f['name_zh']}")
print("\n== 利润率 0~19.5%（非标准档）==")
for f, pr in sorted(calcable, key=lambda x: x[1][2]):
    if 0 <= pr[2] < 0.195:
        print(f"{pr[2]*100:7.2f}% 差价{pr[1]:+5d} [{f['availability']}] {f['name_zh']}")

print("\n== 只用木头 top10（normal）==")
wood = [(f, pr) for f, pr in calcable if f["availability"] == "normal" and f["materials"] and
        all("木材" in mats[mm["name"]]["tags"] for mm in f["materials"])]
for f, pr in sorted(wood, key=lambda x: (-x[1][2], -x[1][1]))[:10]:
    print(f"{pr[2]*100:6.2f}% 差价{pr[1]:+4d} {f['name_zh']}  " + "、".join(f"{mm['name']}×{mm['qty']}" for mm in f["materials"]))
print(f"只用木头共 {len(wood)} 款")

print("\n== 不可算利润清单 ==")
for f, pr in rows:
    if not pr:
        why = []
        if not f["materials"]:
            why.append("无配方")
        if f["sell_price"] is None:
            why.append("无售价")
        missing = [mm["name"] for mm in f["materials"] if mats[mm["name"]]["sell_price"] is None]
        if missing:
            why.append("材料缺价:" + ",".join(missing))
        print(f"[{f['availability']}] {f['name_zh']} ({';'.join(why)})")
print("\n材料缺价:", [n for n, m in mats.items() if m["sell_price"] is None])
assert len(furn) > 0 and len(calcable) > 0, "家具母表或可算利润条目为空"

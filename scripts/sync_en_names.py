#!/usr/bin/env python3
"""从 GamesDB 中英双语 _payload.json 自动同步官方英文名，并补齐缺失条目到 4 个 JSON 数据文件。"""
import json
import pathlib
import re
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
CJK_RE = re.compile(r"[\u4e00-\u9fff]")

MANUAL_EN = {
    # 家具（3 条）
    "流理台": "Kitchen Counter",
    "芳草花艺瓶": "Fragrant Grass Vase",
    "橙端粉蝶挂画": "Great Orange-Tip Framed Painting",
    # 菜谱（5 条）
    "家常什锦饮品": "Homestyle Mixed Drink",
    "年有馀庆羹": "Abundant New Year Soup",
    "新春水饺": "Spring Festival Dumplings",
    "梦幻什锦饮品": "Dreamy Mixed Drink",
    "珍稀什锦饮品": "Rare Mixed Drink",
    # 食材（5 条）
    "甘蔗": "Sugarcane",
    "唐鱼": "White Cloud Mountain Minnow",
    "红钩吻鲑": "Sockeye Salmon",
    "锯缘青蟹": "Mud Crab",
    "高腰海胆": "Tall-Spined Sea Urchin",
}


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "ignore")


def resolve_nuxt(arr, idx, depth=0):
    if depth > 12:
        return None
    v = arr[idx]
    if isinstance(v, list):
        if len(v) == 2 and isinstance(v[0], str) and v[0] in ("ShallowReactive", "Reactive", "Ref"):
            return resolve_nuxt(arr, v[1], depth + 1)
        return [resolve_nuxt(arr, x, depth + 1) if isinstance(x, int) else x for x in v]
    if isinstance(v, dict):
        return {k: (resolve_nuxt(arr, val, depth + 1) if isinstance(val, int) else val) for k, val in v.items()}
    return v


def walk_pair(e, z, out):
    if isinstance(e, dict) and isinstance(z, dict):
        if isinstance(z.get("name"), str) and isinstance(e.get("name"), str):
            out.setdefault(z["name"], e["name"])
        for k in set(e.keys()) & set(z.keys()):
            walk_pair(e[k], z[k], out)
    elif isinstance(e, list) and isinstance(z, list) and len(e) == len(z):
        for ei, zi in zip(e, z):
            walk_pair(ei, zi, out)


def collect_gamesdb_pairs():
    zh2en = {}
    for sec in ("recipes", "furniture", "cooking", "items"):
        h_en = fetch(f"https://gamesdb.gg/petit-planet/{sec}")
        h_zh = fetch(f"https://gamesdb.gg/petit-planet/zh/{sec}")
        m_en = re.search(rf'href="(/petit-planet/{sec}/_payload\.json[^"]*)"', h_en)
        m_zh = re.search(rf'href="(/petit-planet/zh/{sec}/_payload\.json[^"]*)"', h_zh)
        if not (m_en and m_zh):
            raise RuntimeError(f"GamesDB {sec} 未找到 _payload.json")
        p_en = json.loads(fetch("https://gamesdb.gg" + m_en.group(1)))
        p_zh = json.loads(fetch("https://gamesdb.gg" + m_zh.group(1)))
        d_en = resolve_nuxt(p_en, 2)
        d_zh = resolve_nuxt(p_zh, 2)
        vals_en = list(d_en.values()) if isinstance(d_en, dict) else [d_en]
        vals_zh = list(d_zh.values()) if isinstance(d_zh, dict) else [d_zh]
        walk_pair(vals_en, vals_zh, zh2en)
    return zh2en


def main():
    zh2en = collect_gamesdb_pairs()
    zh2en.update(MANUAL_EN)

    targets = [
        ("data/furniture.json", "furniture"),
        ("data/materials.json", "materials"),
        ("data/recipes.json", "recipes"),
        ("data/ingredients.json", "ingredients"),
    ]
    for rel_path, key in targets:
        path = ROOT / rel_path
        data = json.loads(path.read_text(encoding="utf-8"))
        rows = data[key]
        missing = []
        has_cjk = []
        for row in rows:
            zh = row["name_zh"]
            en = zh2en.get(zh)
            if not en:
                missing.append(zh)
                continue
            if CJK_RE.search(en):
                has_cjk.append((zh, en))
            row["name_en"] = en
        assert not missing, f"{rel_path} 缺少英文名: {missing}"
        assert not has_cjk, f"{rel_path} 英文名含汉字: {has_cjk}"
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"{rel_path}: {len(rows)}/{len(rows)} 已写入 name_en")


if __name__ == "__main__":
    main()

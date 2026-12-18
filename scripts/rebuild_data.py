#!/usr/bin/env python3
"""从基线 JSON（furniture/materials/recipes/ingredients）+ data/patches.json 增量重建 data/data.js 与 preview-standalone.html。
用法：python3 scripts/rebuild_data.py [--write-json]
"""
import argparse
import json
import pathlib
import build_preview

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"


def apply_patches(items, updates):
    if not updates:
        return 0
    applied = 0
    by_id = {x["id"]: x for x in items if "id" in x}
    by_name = {x["name_zh"]: x for x in items if "name_zh" in x}
    for key, patch in updates.items():
        if not isinstance(patch, dict):
            continue
        target = by_id.get(key) or by_name.get(key)
        if target is not None:
            target.update(patch)
            applied += 1
        else:
            print(f"警告：补丁键 {key!r} 未匹配到任何条目，已跳过")
    return applied


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write-json", action="store_true", help="将 patches.json 的修改写回 4 份基线 JSON")
    args = parser.parse_args()

    furn_doc = json.loads((DATA / "furniture.json").read_text(encoding="utf-8"))
    mat_doc = json.loads((DATA / "materials.json").read_text(encoding="utf-8"))
    rec_doc = json.loads((DATA / "recipes.json").read_text(encoding="utf-8"))
    ing_doc = json.loads((DATA / "ingredients.json").read_text(encoding="utf-8"))

    patch_path = DATA / "patches.json"
    total_patched = 0
    if patch_path.exists():
        patches = json.loads(patch_path.read_text(encoding="utf-8"))
        total_patched += apply_patches(furn_doc["furniture"], patches.get("furniture_updates"))
        total_patched += apply_patches(mat_doc["materials"], patches.get("material_updates"))
        total_patched += apply_patches(rec_doc["recipes"], patches.get("recipe_updates"))
        total_patched += apply_patches(ing_doc["ingredients"], patches.get("ingredient_updates"))

    if args.write_json and total_patched:
        (DATA / "furniture.json").write_text(json.dumps(furn_doc, ensure_ascii=False, indent=1), encoding="utf-8")
        (DATA / "materials.json").write_text(json.dumps(mat_doc, ensure_ascii=False, indent=1), encoding="utf-8")
        (DATA / "recipes.json").write_text(json.dumps(rec_doc, ensure_ascii=False, indent=1), encoding="utf-8")
        (DATA / "ingredients.json").write_text(json.dumps(ing_doc, ensure_ascii=False, indent=1), encoding="utf-8")

    pp_data = {
        "meta": furn_doc["meta"],
        "materials": mat_doc["materials"],
        "furniture": furn_doc["furniture"],
    }
    pp_cooking = {
        "meta": rec_doc["meta"],
        "recipes": rec_doc["recipes"],
        "ingredients": ing_doc["ingredients"],
    }
    out_js = (
        "window.PP_DATA = " + json.dumps(pp_data, ensure_ascii=False) + ";\n"
        "window.PP_COOKING = " + json.dumps(pp_cooking, ensure_ascii=False) + ";\n"
    )
    (DATA / "data.js").write_text(out_js, encoding="utf-8")
    print(f"已重建 data/data.js（应用补丁 {total_patched} 条）")
    build_preview.main()


if __name__ == "__main__":
    main()

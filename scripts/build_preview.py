#!/usr/bin/env python3
"""生成单文件预览 preview-standalone.html：把 CSS / 数据 / JS 全部内嵌进 index.html，
方便在手机上直接打开（不需要起服务器）。改完 assets 或 data 后重跑本脚本。"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent


def read(rel):
    return (ROOT / rel).read_text(encoding="utf-8")


def main():
    html = read("index.html")
    html = re.sub(
        r'<link rel="stylesheet" href="assets/style\.css(?:\?[^"]*)?">',
        lambda _: "<style>\n" + read("assets/style.css") + "\n</style>",
        html,
    )
    for src in ("data/data.js", "assets/i18n.js", "assets/app.js", "assets/cooking.js"):
        html = re.sub(
            rf'<script src="{re.escape(src)}(?:\?[^"]*)?"></script>',
            lambda _, s=src: "<script>\n" + read(s) + "\n</script>",
            html,
        )
    assert 'src="data/' not in html and 'src="assets/' not in html and "assets/style.css" not in html, \
        "仍有外部引用，内嵌失败"
    out = ROOT / "preview-standalone.html"
    out.write_text(html, encoding="utf-8")
    print(f"已生成 {out}（{out.stat().st_size // 1024} KB）")


if __name__ == "__main__":
    main()

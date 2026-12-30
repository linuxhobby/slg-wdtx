#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把 collect_rounds.py 抓到的逐屏日志截图 OCR 缓存，并按相邻页重叠行拼接为整段文本。
用法: python tools/stitch_rounds.py captures/s03 [out.md]
缓存: captures/s03/_ocr_cache.json  （删掉缓存即可强制重 OCR）
"""
import difflib
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pc_control as pc  # noqa: E402

X0, X1, Y0, Y1 = 832, 1700, 330, 800
Y_TOL = 13


def norm(s):
    s = re.sub(r"[\s，。、;；:：()（）\[\]【】「」『』\"'“”‘’,\.\-—]", "", s)
    return s


def page_lines(items):
    """把 OCR 框按 y 聚成行，行内按 x 拼接。"""
    its = [it for it in items if X0 <= it[0] <= X1 and Y0 <= it[1] <= Y1 and it[5] >= 0.45]
    its.sort(key=lambda t: (t[1], t[0]))
    rows = []
    for it in its:
        x, y, w, h, t, sc = it
        if rows and abs(y - rows[-1]["y"]) <= Y_TOL:
            rows[-1]["items"].append(it)
            rows[-1]["y"] = min(rows[-1]["y"], y)
        else:
            rows.append({"y": y, "items": [it]})
    out = []
    for r in rows:
        r["items"].sort(key=lambda t: t[0])
        # 行内若 x 间隔过大(>40px) 可能是两栏，但日志区为单栏，仍拼接
        txt = "".join(i[4] for i in r["items"])
        out.append({"y": int(r["y"]), "t": txt, "n": norm(txt)})
    return out


def sim(a, b):
    if not a or not b:
        return 0.0
    if a == b:
        return 1.0
    return difflib.SequenceMatcher(None, a, b).ratio()


def align(acc, page):
    """返回 page 中应与 acc 重叠的行数 s（即 page[:s] 是已见过的内容）。"""
    if not acc:
        return 0
    best, bs = 0.0, 0
    maxs = min(len(page), len(acc))
    for s in range(1, maxs + 1):
        # page[0] 对齐 acc[len(acc)-s]
        score = 0.0
        for i in range(s):
            score += sim(page[i]["n"], acc[len(acc) - s + i]["n"])
        score /= s
        if score > best + 1e-9:
            best, bs = score, s
    # 至少要 0.62 平均相似才认为是对齐；否则按 0 重叠处理（整页追加）
    return bs if best >= 0.62 else 0


def main():
    d = sys.argv[1] if len(sys.argv) > 1 else "captures/s03"
    out_md = sys.argv[2] if len(sys.argv) > 2 else os.path.join(d, "..", "s03_rounds_text.md")
    cache_path = os.path.join(d, "_ocr_cache.json")
    cache = {}
    if os.path.exists(cache_path):
        cache = json.load(open(cache_path, encoding="utf-8"))
    names = []
    for r in range(1, 6):
        k = 0
        while True:
            p = os.path.join(d, "r%d_p%02d.png" % (r, k))
            if not os.path.exists(p):
                break
            names.append(os.path.basename(p))
            k += 1
    print("pages", len(names), flush=True)
    for i, n in enumerate(names):
        p = os.path.join(d, n)
        st = os.stat(p)
        key = "%d_%d" % (st.st_size, int(st.st_mtime))
        if cache.get(n, {}).get("key") == key:
            continue
        items = pc.ocr_items(p)
        cache[n] = {"key": key, "items": items}
        if i % 10 == 0:
            print("ocr", i, n, flush=True)
            json.dump(cache, open(cache_path, "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(cache, open(cache_path, "w", encoding="utf-8"), ensure_ascii=False)
    print("ocr done", flush=True)

    lines_md = ["# 样本 #3 战报详情逐回合日志（OCR 自动拼接）", ""]
    for r in range(1, 6):
        acc = []
        k = 0
        while True:
            n = "r%d_p%02d.png" % (r, k)
            if n not in cache:
                break
            page = page_lines(cache[n]["items"])
            s = align(acc, page)
            added = page[s:]
            for it in added:
                acc.append(it)
            print("round", r, "page", k, "lines", len(page), "overlap", s, "acc", len(acc), flush=True)
            k += 1
        lines_md.append("## 第%d回合（该页签起共 %d 页，拼出 %d 行）" % (r, k, len(acc)))
        lines_md.append("")
        lines_md.extend(it["t"] for it in acc)
        lines_md.append("")
    open(out_md, "w", encoding="utf-8").write("\n".join(lines_md))
    print("written", out_md, flush=True)


if __name__ == "__main__":
    main()

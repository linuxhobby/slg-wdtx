#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
批量 OCR：把一文件夹的战报截图转成按图分节的 Markdown 文本，供人工/模型读取与建档。
用法（在包根目录）:
  python tools/ocr_to_md.py captures/s01 --out captures/s01_ocr.md
  python tools/ocr_to_md.py a.png b.png --out out.md
可选: --min-score 0.5（丢弃低置信行）；--no-sort（不按行重排）
依赖: rapidocr_onnxruntime, pillow（pip install rapidocr_onnxruntime pillow）
"""
import argparse
import glob
import os
import sys


def collect(paths):
    files = []
    for p in paths:
        if os.path.isdir(p):
            for ext in ("*.png", "*.jpg", "*.jpeg", "*.bmp", "*.webp"):
                files += glob.glob(os.path.join(p, ext))
        else:
            files.append(p)
    return sorted(files, key=lambda x: os.path.basename(x))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("--out", default="ocr_output.md")
    ap.add_argument("--min-score", type=float, default=0.5)
    ap.add_argument("--no-sort", action="store_true")
    a = ap.parse_args()

    files = collect(a.inputs)
    if not files:
        print("no images", file=sys.stderr)
        sys.exit(1)

    from rapidocr_onnxruntime import RapidOCR
    ocr = RapidOCR()

    out = [f"# OCR 结果（{len(files)} 张）\n"]
    for i, f in enumerate(files, 1):
        res, _ = ocr(f)
        items = []
        for it in (res or []):
            box, text, score = it[0], it[1], float(it[2]) if len(it) > 2 else 1.0
            if score < a.min_score or not str(text).strip():
                continue
            xs = [p[0] for p in box]
            ys = [p[1] for p in box]
            items.append(((min(ys) + max(ys)) / 2, (min(xs) + max(xs)) / 2, str(text).strip()))
        if not a.no_sort:
            items.sort(key=lambda t: (int(t[0] // 14), t[1]))
        out.append(f"\n## {os.path.basename(f)}\n")
        for _, _, t in items:
            out.append(t + "\n")
        print(f"[ocr] {i}/{len(files)} {os.path.basename(f)}  {len(items)} lines", flush=True)

    with open(a.out, "w", encoding="utf-8") as fp:
        fp.write("".join(out))
    print("written:", os.path.abspath(a.out))


if __name__ == "__main__":
    main()

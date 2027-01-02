#!/usr/bin/env python3
"""生成本地净版竖版立绘 web/img/codex/hero_art_{id}.jpg（222x309）。

做法：对 hero_av_{id}.jpg 左上角原图自带的「御值菱形 + 兵种圆标」
（区域 x=0..46, y=0..91）做调和修补（Laplace 方程，右/下边界为 Dirichlet，
上/左贴边为 Neumann），其余像素保持不变。无角标的图（男主公/女主公）直接复制。
依赖系统 ffmpeg 解码/编码 JPEG；核心算法只用 Python 标准库。
"""
from __future__ import annotations

import concurrent.futures as cf
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "web" / "img" / "codex"
W, H = 222, 309
X0, X1, Y0, Y1 = 0, 46, 0, 91


def load(path: Path) -> bytearray:
    out = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        capture_output=True, check=True).stdout
    if len(out) != W * H * 3:
        raise ValueError(f"unexpected size {len(out)} for {path}")
    return bytearray(out)


def save(buf: bytearray, path: Path) -> None:
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{W}x{H}", "-i", "-", "-q:v", "2", str(path)],
        input=bytes(buf), check=True)


def has_badge(buf: bytearray) -> bool:
    """徽标菱形区域内的红色像素计数（bd 红 > 60 且明显红于绿蓝）。"""
    red = 0
    for y in range(4, 40):
        for x in range(6, 36):
            i = (y * W + x) * 3
            r, g, b = buf[i], buf[i + 1], buf[i + 2]
            if r > 60 and r > g * 2 and r > b * 2:
                red += 1
    return red >= 50


def inpaint(buf: bytearray, sweeps: int = 400) -> int:
    """调和修补左上角矩形[X0..X1]x[Y0..Y1]，SOR 迭代，返回迭代次数。"""
    w, h = W, H
    idx = lambda x, y: (y * w + x) * 3  # noqa: E731
    # 初值：右边界列与下边界行的均值
    total = [0.0, 0.0, 0.0]
    cnt = 0
    for y in range(Y0, Y1 + 1):
        i = idx(X1 + 1, y)
        for c in range(3):
            total[c] += buf[i + c]
        cnt += 1
    for x in range(X0, X1 + 1):
        i = idx(x, Y1 + 1)
        for c in range(3):
            total[c] += buf[i + c]
        cnt += 1
    avg = [v / cnt for v in total]
    grid = {(x, y): list(avg) for y in range(Y0, Y1 + 1) for x in range(X0, X1 + 1)}
    # 固定边界（右列、下行）
    right = {y: [float(buf[idx(X1 + 1, y) + c]) for c in range(3)] for y in range(Y0, Y1 + 1)}
    bottom = {x: [float(buf[idx(x, Y1 + 1) + c]) for c in range(3)] for x in range(X0, X1 + 1)}
    omega = 1.85
    done = 0
    for it in range(sweeps):
        done = it + 1
        maxd = 0.0
        for y in range(Y0, Y1 + 1):
            for x in range(X0, X1 + 1):
                p = grid[(x, y)]
                tl = grid[(x - 1, y)] if x > X0 else p
                tr = grid[(x + 1, y)] if x < X1 else right[y]
                tu = grid[(x, y - 1)] if y > Y0 else p
                td = grid[(x, y + 1)] if y < Y1 else bottom[x]
                for c in range(3):
                    s = (tl[c] + tr[c] + tu[c] + td[c]) * 0.25
                    nv = p[c] + omega * (s - p[c])
                    if nv < 0.0:
                        nv = 0.0
                    elif nv > 255.0:
                        nv = 255.0
                    d = abs(nv - p[c])
                    if d > maxd:
                        maxd = d
                    p[c] = nv
        if maxd < 0.02:
            break
    for (x, y), p in grid.items():
        i = idx(x, y)
        buf[i] = int(round(p[0]))
        buf[i + 1] = int(round(p[1]))
        buf[i + 2] = int(round(p[2]))
    return done


def process(src: Path) -> tuple[str, str, int]:
    dst = SRC_DIR / ("hero_art_" + src.stem[len("hero_av_"):] + ".jpg")
    buf = load(src)
    if not has_badge(buf):
        shutil.copyfile(src, dst)
        return dst.name, "copy", 0
    n = inpaint(buf)
    save(buf, dst)
    return dst.name, "inpaint", n


def main() -> int:
    files = sorted(SRC_DIR.glob("hero_av_*.jpg"))
    if not files:
        print("no hero_av_*.jpg found", file=sys.stderr)
        return 1
    t0 = time.time()
    with cf.ProcessPoolExecutor() as ex:
        for name, mode, n in ex.map(process, files):
            print(f"{name} {mode} {n}")
    print(f"done {len(files)} files in {time.time() - t0:.1f}s")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

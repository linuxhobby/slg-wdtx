#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PC 端战报采集：自动定时截屏 + 画面去重（重复页自动跳过）。
适用：官方 PC 端/模拟器上看战报，手动慢慢点“下一页”，脚本在后台每隔 interval 秒抓一张。

用法（在包根目录）:
  python tools/pc_capture.py --out captures/s01 --interval 1.0
  python tools/pc_capture.py --out captures/s01 --box 0,0,1920,1080   # 只截游戏窗口区域
  python tools/pc_capture.py --out captures/s01 --diff 6              # 去重阈值（0~255 平均差），默认 5

说明:
  - 只截主屏；多屏/缩放异常时请用 --box 指定区域（左上角 x,y + 宽高）。
  - 画面和上一张几乎一样（平均像素差 < diff）就丢弃，所以“停在一页不动”不会重复存。
  - Ctrl+C 结束，打印保存数量与目录；--stop-file 指定文件出现时自动退出。
依赖: pillow, numpy（pip install pillow numpy）
"""
import argparse
import ctypes
import os
import time

import numpy as np
from PIL import ImageGrab


def set_dpi_aware():
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(2)
    except Exception:
        try:
            ctypes.windll.user32.SetProcessDPIAware()
        except Exception:
            pass


def fingerprint(img):
    g = img.convert("L").resize((32, 32))
    return np.asarray(g, dtype=np.float32)


def parse_box(s):
    if not s:
        return None
    x, y, w, h = [int(v) for v in s.split(",")]
    return (x, y, x + w, y + h)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="captures")
    ap.add_argument("--interval", type=float, default=1.0)
    ap.add_argument("--box", default="", help="x,y,w,h；留空=整屏")
    ap.add_argument("--diff", type=float, default=5.0, help="去重阈值(0~255)，越小越敏感")
    ap.add_argument("--max", type=int, default=0, help="最多保存张数，0=不限")
    ap.add_argument("--stop-file", default="", help="该文件出现时自动停止（便于远程收尾）")
    a = ap.parse_args()

    set_dpi_aware()
    os.makedirs(a.out, exist_ok=True)
    box = parse_box(a.box)
    last = None
    n = 0
    t0 = time.time()
    print(f"[capture] out={os.path.abspath(a.out)} interval={a.interval}s diff={a.diff} box={box or 'full'}")
    print("[capture] 现在开始慢慢翻战报（每页停 1~2 秒），脚本自动抓新页面；Ctrl+C 结束。")
    try:
        while True:
            if a.stop_file and os.path.exists(a.stop_file):
                print("[capture] stop-file detected, exiting.")
                break
            img = ImageGrab.grab(bbox=box, all_screens=True)
            fp = fingerprint(img)
            changed = True if last is None else float(np.mean(np.abs(fp - last))) > a.diff
            if changed:
                n += 1
                name = f"{n:03d}_{int((time.time() - t0) * 1000):07d}.png"
                img.save(os.path.join(a.out, name))
                last = fp
                print(f"[capture] saved {name}  ({img.width}x{img.height})")
                if a.max and n >= a.max:
                    break
            time.sleep(a.interval)
    except KeyboardInterrupt:
        pass
    print(f"[capture] done: {n} 张 -> {os.path.abspath(a.out)}")


if __name__ == "__main__":
    main()

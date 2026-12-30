#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
自动逐回合采集战报详情日志（拖动滚动，不依赖滚轮）。
用法: python tools/collect_rounds.py [输出目录] [--rounds 1,2,3,4,5]
说明:
  - 需先人工把游戏切到战报「详情」页（任意回合均可）。
  - 回合页签坐标按 1920x1080、窗口 rect(121,78,1753,932) 标定:
        预=878  一=1014  二=1150  三=1285  四=1420  五=1555  (y=260)
  - 每回合先拖回顶部，再逐屏拖动 (1150,720)->(1150,440)，画面不变即到底。
"""
import ctypes
import os
import sys
import time

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pc_control as pc  # noqa: E402

u = ctypes.windll.user32
TABS = {1: 1014, 2: 1150, 3: 1285, 4: 1420, 5: 1555}
TAB_Y = 260
LOG_BOX = (840, 340, 1640, 800)   # x0,y0,x1,y1 日志区域


def drag(x0, y0, x1, y1, steps=20, hold=0.12):
    u.SetCursorPos(x0, y0)
    time.sleep(0.08)
    u.mouse_event(0x0002, 0, 0, 0, 0)
    time.sleep(hold)
    for i in range(1, steps + 1):
        u.SetCursorPos(int(x0 + (x1 - x0) * i / steps), int(y0 + (y1 - y0) * i / steps))
        time.sleep(0.02)
    time.sleep(hold)
    u.mouse_event(0x0004, 0, 0, 0, 0)


def grab_fp(path):
    img = pc.shot(path)
    box = LOG_BOX
    reg = img.convert("L").crop(box).resize((200, 115))
    return np.asarray(reg, dtype=np.float32)


def main():
    out_dir = "captures/s03"
    rounds = [1, 2, 3, 4, 5]
    args = sys.argv[1:]
    if args and not args[0].startswith("--"):
        out_dir = args.pop(0)
    if len(args) >= 2 and args[0] == "--rounds":
        rounds = [int(x) for x in args[1].split(",")]
    os.makedirs(out_dir, exist_ok=True)

    hwnd, rect = pc.focus_game("三国志")
    print("window", hwnd, rect, flush=True)
    for r in rounds:
        pc.click(TABS[r], TAB_Y)
        time.sleep(1.4)
        # 校准结论：点击回合页签 = 直接跳到该回合日志顶部（不要向上拖，会把上一回合拖回来）
        # 逐屏向下
        k = 0
        prev = None
        while k < 70:
            path = os.path.join(out_dir, "r%d_p%02d.png" % (r, k))
            fp = grab_fp(path)
            if prev is not None:
                diff = float(np.mean(np.abs(fp - prev)))
                print("round", r, "page", k, "diff", round(diff, 2), flush=True)
                if diff < 0.8:
                    os.remove(path)
                    break
            else:
                print("round", r, "page", k, "start", flush=True)
            prev = fp
            drag(1150, 720, 1150, 440)
            time.sleep(0.8)
            k += 1
        print("round", r, "pages", k, flush=True)
    print("DONE", flush=True)


if __name__ == "__main__":
    main()

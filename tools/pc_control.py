#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PC 端桌面控制小工具（Windows，仅用 ctypes + Pillow；OCR 可选 rapidocr_onnxruntime）。
用法示例（在包根目录）:
  python tools/pc_control.py list
  python tools/pc_control.py shot captures/tmp.png
  python tools/pc_control.py ocr  captures/tmp.png
  python tools/pc_control.py click 938 427
  python tools/pc_control.py focus 三国志
其他脚本也可以 import: from pc_control import focus_game, click, shot, ocr_items
"""
import ctypes
import ctypes.wintypes as wt
import sys
import time

try:
    ctypes.windll.shcore.SetProcessDpiAwareness(2)
except Exception:
    try:
        ctypes.windll.user32.SetProcessDPIAware()
    except Exception:
        pass

u = ctypes.windll.user32
EnumProc = ctypes.WINFUNCTYPE(ctypes.c_bool, wt.HWND, wt.LPARAM)


def list_windows():
    out = []

    def cb(hwnd, lp):
        if u.IsWindowVisible(hwnd):
            n = u.GetWindowTextLengthW(hwnd)
            if n:
                buf = ctypes.create_unicode_buffer(n + 1)
                u.GetWindowTextW(hwnd, buf, n + 1)
                r = wt.RECT()
                u.GetWindowRect(hwnd, ctypes.byref(r))
                out.append((hwnd, buf.value, (r.left, r.top, r.right, r.bottom)))
        return True

    u.EnumWindows(EnumProc(cb), 0)
    return out


def find_window(keyword):
    for h, t, r in list_windows():
        if keyword in t:
            return h, t, r
    return None


def focus_game(keyword="三国志", topmost=True):
    """把标题含 keyword 的窗口置顶并切前台；返回 (hwnd, rect)。"""
    w = find_window(keyword)
    if not w:
        raise RuntimeError(f"window not found: {keyword}")
    h, t, r = w
    u.ShowWindow(h, 9)
    if topmost:
        # HWND_TOPMOST=-1, SWP_NOMOVE=2, SWP_NOSIZE=1, SWP_SHOWWINDOW=0x40
        u.SetWindowPos(h, -1, 0, 0, 0, 0, 0x0002 | 0x0001 | 0x0040)
    try:
        u.SetForegroundWindow(h)
    except Exception:
        pass
    time.sleep(0.6)
    return h, r


def untop(hwnd):
    # HWND_NOTOPMOST=-2
    u.SetWindowPos(hwnd, -2, 0, 0, 0, 0, 0x0002 | 0x0001)


def click(x, y, pause=0.05):
    u.SetCursorPos(int(x), int(y))
    time.sleep(pause)
    u.mouse_event(0x0002, 0, 0, 0, 0)
    time.sleep(0.04)
    u.mouse_event(0x0004, 0, 0, 0, 0)


def wheel(delta=-360, x=None, y=None):
    if x is not None:
        u.SetCursorPos(int(x), int(y))
        time.sleep(0.05)
    u.mouse_event(0x0800, 0, 0, int(delta), 0)


def key(vk):
    u.keybd_event(vk, 0, 0, 0)
    time.sleep(0.03)
    u.keybd_event(vk, 0, 2, 0)


def shot(path=None):
    from PIL import ImageGrab
    img = ImageGrab.grab(all_screens=True)
    if path:
        img.save(path)
    return img


def ocr_items(path, min_score=0.5):
    from rapidocr_onnxruntime import RapidOCR
    ocr = RapidOCR()
    res, _ = ocr(path)
    items = []
    for it in (res or []):
        box, text, score = it[0], it[1], float(it[2]) if len(it) > 2 else 1.0
        if score < min_score or not str(text).strip():
            continue
        xs = [p[0] for p in box]
        ys = [p[1] for p in box]
        items.append((int(min(xs)), int(min(ys)), int(max(xs) - min(xs)), int(max(ys) - min(ys)), str(text).strip(), round(score, 2)))
    return items


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "list":
        for h, t, r in list_windows():
            print(h, repr(t), r)
    elif cmd == "shot":
        shot(sys.argv[2] if len(sys.argv) > 2 else "shot.png")
        print("saved")
    elif cmd == "ocr":
        for it in ocr_items(sys.argv[2]):
            print(it)
    elif cmd == "click":
        click(int(sys.argv[2]), int(sys.argv[3]))
        print("clicked")
    elif cmd == "focus":
        h, r = focus_game(sys.argv[2] if len(sys.argv) > 2 else "三国志")
        print("focused", h, r)
        untop(h)
    else:
        print(__doc__)

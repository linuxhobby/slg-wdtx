#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
战斗内核 v0.5 参考计算器 + 自检。
用法:
  python calc.py selftest
  python calc.py stat  --base 122.2 --card 0.2 --tech 12 --flat 0
  python calc.py dmg   --atk 314.17 --def 49.4 --rate 1 --bonus 0 --morale 100 --extra 1 --reduce 1
  python calc.py skill --atk 155.1 --def 219.81 --rate 1.2286 --bonus 0.036   # 战法：额外打印 ±5% 浮动区间
说明:
  --extra  受到最终增伤乘区（如 十胜十败 ×1.2）
  --reduce 受到最终减伤乘区（如 鏖斗 ×0.55；抵御 ×0）
  目标统率为负时按 0 夹底（v0.5 K40）。
  v0.5 起取消「战法统一 ×0.93」常数：样本 #3 多数点 0.97–1.04，统一 0.93 不成立，保留 ±5% 浮动候选【待验证】。
所有函数与常数来自 knowledge/battle_kernel_v0.5.md；自检必须全部 PASS 才可引用。
"""
import argparse
import sys

K_ATK = 1842.0      # 兵刃基准常数（分子）
K_DEF = 755.0       # 兵刃分母常数
MORALE_PER_POINT = 0.007
SKILL_FLOAT = 0.05   # 【待验证】战法 ±5% 浮动候选（仅用于 skill 子命令区间显示，不进主公式）
CARD_TIER = {"凡": 0.05, "良": 0.10, "优": 0.20}   # 兵种卡阶位（社区经验口径，官方未公布公式）


def stat_in_battle(base, card=0.0, tech=0.0, flat=0.0):
    """战内四维 = 裸面板×(1+兵种卡阶位加成) + 学府科技 + 装备/兵书平值"""
    return base * (1.0 + card) + tech + flat


def morale_mult(morale=100.0):
    return 1.0 - MORALE_PER_POINT * (100.0 - morale)


def damage(atk, dfn, rate=1.0, bonus=0.0, morale=100.0, extra=1.0, reduce=1.0):
    """兵刃伤害 = K_ATK*武力/(K_DEF+max(目标统率,0)) * 伤害率 * (1+增伤) * 士气 * 受终增 * 受终减"""
    dfn = max(dfn, 0.0)
    return K_ATK * atk / (K_DEF + dfn) * rate * (1.0 + bonus) * morale_mult(morale) * extra * reduce


def apply_fear(value, stacks=1):
    """畏惧：四维同乘（1层 -20%，2层 -40%，【高概率】可叠层）"""
    return value * (1.0 - 0.20 * stacks)


def shield_est(intel):
    """玉肌花貌 叠盾档估计 ≈0.5×(400+智力)（【高概率】拟合）"""
    return 0.5 * (400.0 + intel)


def _close(a, b, tol=1.5):
    return abs(a - b) <= tol


def selftest():
    ok = True
    cases = []

    def chk(name, got, exp, tol=1.5):
        nonlocal ok
        good = _close(got, exp, tol)
        ok = ok and good
        cases.append((name, round(got, 3), exp, "PASS" if good else "FAIL"))

    # 属性链（8 点，样本 #1）
    chk("赵云智 122.2×1.2+12", stat_in_battle(122.2, 0.20, 12, 0), 158.64, 0.01)
    chk("赵云速 114.4×1.2+12", stat_in_battle(114.4, 0.20, 12, 0), 149.28, 0.01)
    chk("赵云统 172.6×1.2+12+3.08", stat_in_battle(172.6, 0.20, 12, 3.08), 222.20, 0.01)
    chk("甄氏武 29.8×1.2+12", stat_in_battle(29.8, 0.20, 12, 0), 47.76, 0.01)
    chk("马超智 71.2×1.2+12", stat_in_battle(71.2, 0.20, 12, 0), 97.44, 0.01)
    chk("左慈智 187.6×1.2（守军无科技）", stat_in_battle(187.6, 0.20, 0, 0), 225.12, 0.01)
    chk("卢植智 126.63×1.1", stat_in_battle(126.63, 0.10, 0, 0), 139.29, 0.01)
    chk("糜芳武 86.27×1.1", stat_in_battle(86.27, 0.10, 0, 0), 94.89, 0.01)
    # 伤害（3 点，样本 #1）
    chk("马超普攻 719", damage(314.17, 49.4), 719, 1.2)
    chk("赵云普攻 797（骑射12.5%）", damage(309.66, 49.4, 1.0, 0.125), 797, 1.2)
    chk("赵云普攻 836（骑射15%，龙威+20武）", damage(334.66, 92.49, 1.0, 0.15), 836, 1.2)
    # 士气 / 畏惧 / 结算次序
    chk("士气81 → −13.3%", morale_mult(81.0), 1 - 0.133, 0.002)
    chk("畏惧 −20% 左慈智 225.12→180.09", apply_fear(225.12, 1), 180.09, 0.05)
    chk("畏惧 −40% 卢植智 139.29→83.57", apply_fear(139.29, 2), 83.57, 0.05)
    chk("糜芳 速度 51.2×0.6+17.8=48.51", 51.2 * 0.6 + 17.8, 48.51, 0.02)
    # 盾档（【高概率】拟合，仅演示函数；由实测盾值反推智力档）
    chk("叠盾档 智224→312（甄氏）", shield_est(224), 312, 1.0)
    # 样本 #3 新增校验（v0.5）
    chk("张燕普攻 147（统率0夹底×士气88×鏖斗0.55）",
        damage(119.88, -25.0, 1.0, 0.0, 88.0, 1.0, 0.55), 147, 1.0)
    chk("夏侯渊 用兵奇疾 5级 373（+3.6%）",
        damage(155.1, 219.81, 1.2286, 0.036), 373, 1.0)
    chk("许褚 裸衣鏖斗 144% R1 1148（10级）",
        damage(328.2, 21.75, 1.44, 0.04, 97.0), 1148, 8.0)
    chk("十胜十败 ×1.2 乘区 1378（同点 R2）",
        damage(328.2, 21.75, 1.44, 0.04, 97.0, 1.2), 1378, 10.0)
    chk("十胜十败 140% 1318", damage(328.2, 21.75, 1.40, 0.04, 97.0, 1.2), 1318, 15.0)
    chk("许褚普攻 951（杨修统21.75，+4%，受终增×1.2）",
        damage(328.2, 21.75, 1.0, 0.04, 97.0, 1.2), 951, 2.0)
    chk("抵御 ×0 → 0 伤害", damage(155.1, 219.81, 1.2286, 0.036, 100.0, 1.0, 0.0), 0.0, 0.01)
    print(f"{'case':44s} {'got':>10s} {'expect':>10s}  result")
    for n, g, e, r in cases:
        print(f"{n:44s} {g:10.3f} {e:10.3f}  {r}")
    print("SELFTEST", "OK" if ok else "FAILED")
    return 0 if ok else 1


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd")
    sub.add_parser("selftest")
    for name in ("stat", "dmg", "skill"):
        p = sub.add_parser(name)
        if name == "stat":
            p.add_argument("--base", type=float, required=True)
            p.add_argument("--card", type=float, default=0.0)
            p.add_argument("--tech", type=float, default=0.0)
            p.add_argument("--flat", type=float, default=0.0)
        else:
            p.add_argument("--atk", type=float, required=True)
            p.add_argument("--def", dest="dfn", type=float, required=True)
            p.add_argument("--rate", type=float, default=1.0)
            p.add_argument("--bonus", type=float, default=0.0)
            p.add_argument("--morale", type=float, default=100.0)
            p.add_argument("--extra", type=float, default=1.0)
            p.add_argument("--reduce", type=float, default=1.0)
    a = ap.parse_args()
    if a.cmd == "stat":
        print(round(stat_in_battle(a.base, a.card, a.tech, a.flat), 3))
    elif a.cmd == "dmg":
        print(round(damage(a.atk, a.dfn, a.rate, a.bonus, a.morale, a.extra, a.reduce), 2))
    elif a.cmd == "skill":
        d = damage(a.atk, a.dfn, a.rate, a.bonus, a.morale, a.extra, a.reduce)
        print(round(d, 2), "| ±5% 浮动区间:", round(d * (1 - SKILL_FLOAT), 2), "~", round(d * (1 + SKILL_FLOAT), 2))
    else:
        sys.exit(selftest())


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""《三国志：王道天下》S1 官方数据确定性查询与配队合规校验。

用法（均在 skill 根目录下，脚本自动定位 ../data）：
  python scripts/query.py hero 周瑜
  python scripts/query.py skill 焚焰照云
  python scripts/query.py search 燃烧 --type 主动
  python scripts/query.py bond 琴瑟和鸣
  python scripts/query.py arm 踏弩手
  python scripts/query.py equip 蓄势
  python scripts/query.py teams --keyword 守备之书
  python scripts/query.py check plan.json
"""

import argparse
import json
import re
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

DATA = Path(__file__).resolve().parent.parent / "data" / "raw"
APT = {3: "优", 2: "良", 1: "凡", 0: "无"}
APT_KEY = {"枪": "spearman", "骑": "cavalry", "盾": "shield", "弓": "archers", "器": "mechanical"}
STAT = ["power", "intelligence", "defense", "speed", "political", "charm"]
STAT_CN = ["武力", "智力", "统率", "速度", "政治", "魅力"]
BOOK_REQ = {
    "守备之书": "枪", "强攻之书": "枪", "急袭之书": "骑", "追击之书": "骑",
    "鼓舞之书": "盾", "齐射之书": "弓", "激流之书": "弓", "兵势之书": "互不相同",
}


def load(prefix):
    for p in sorted(DATA.glob(prefix)):
        return json.loads(p.read_text(encoding="utf-8"))
    raise FileNotFoundError(prefix)


H = load("sgzwdtx-hero-*.json")
S = load("sgzwdtx-skill-*.json")
Y = load("sgzwdtx-yuanfen-*.json")
A = load("sgzwdtx-arm-*.json")
E = load("sgzwdtx-equip-skill-*.json")
Z = load("sgzwdtx-zhugong-*.json")
TG = load("sgzwdtx_teamgroup_data.json")
KH = load("sgzwdtx_khteam_data.json")

H_BY_NAME = {h["name"]: h for h in H}
S_BY_NAME = {s["name"]: s for s in S}
S_BY_ID = {s["id"]: s for s in S}
A_BY_NAME = {a["name"]: a for a in A}
Y_BY_NAME = {y["name"]: y for y in Y}
E_BY_NAME = {e["name"]: e for e in E}
HERO_ID = {h["id"]: h["name"] for h in H}


def hero_view(h):
    return {
        "name": h["name"], "country": h["country"], "quality": h["quality"],
        "cost": h["unit_cost"], "archetype": h["archetype"],
        "atk_range": h["atk_range"], "move_range": h["move_range"],
        "aptitude": {k: APT[h[field]] for k, field in APT_KEY.items()},
        "stats": {STAT_CN[i]: {"base": h[STAT[i]], "grow": h[STAT[i] + "_grow"],
                               "lv50": round(h[STAT[i]] + h[STAT[i] + "_grow"] * 49)}
                  for i in range(6)},
        "selfskill": skill_view(h["selfskill"]),
        "destiny": [y["name"] for y in Y if y["id"] in (h.get("destiny") or [])],
        "pol_skill": h.get("pol_skill"), "pol_type": h.get("pol_type"),
    }


def skill_view(s):
    if not isinstance(s, dict):
        return s
    return {
        "name": s["name"], "type": s.get("type"), "quality": s.get("quality"),
        "pr": s.get("pr"), "attack_range": s.get("attack_range"), "aims": s.get("aims"),
        "able": s.get("able"), "effect": s.get("effect"), "self": s.get("self"),
        "info": s.get("info"),
    }


def arm_view(a):
    return {
        "name": a["name"], "type": a["type"], "quality": a["quality"],
        "attack": a["attribute"][0], "defense": a["attribute"][1],
        "range": a["attribute"][2], "march": a["attribute"][3], "move": a["attribute"][4],
        "trait1": [a["trait1_name"], a["trait1_desc"]],
        "trait2": [a["trait2_name"], a["trait2_desc"]],
    }


def bond_view(y):
    return {
        "name": y["name"], "info": y["info"],
        "members": [m["name"] for m in y["hero_list"]],
        "need": (re.search(r"缘分关系(\d+)人", y["info"]) or [None, "?"])[1],
    }


def official_teams():
    out = []
    for src, obj in [("官方配将", TG), ("开荒/共存", KH)]:
        for sea in obj["seasons"]:
            for grp in sea["groups"]:
                for t in grp:
                    out.append({
                        "source": src, "title": t.get("title") or t.get("name") or "",
                        "desc": t.get("desc_txt", ""), "cost": t.get("t_cost"),
                        "members": [
                            {"role": p.get("role"), "hero": HERO_ID.get(p["wj"], str(p["wj"])),
                             "arm": p.get("arm"),
                             "skills": [S_BY_ID[j]["name"] for j in p.get("jns", []) if j in S_BY_ID]}
                            for p in t.get("team_data", [])
                        ],
                        "positions": {k: v.get("hero") for k, v in t.get("tag", {}).items() if v.get("hero")},
                    })
    return out


def check_plan(plan):
    """校验配队方案，返回 errors / warnings / info。"""
    errors, warnings, info = [], [], []
    cap = plan.get("cap", 20)
    owned_h = set(plan.get("owned_heroes", []))
    owned_s = set(plan.get("owned_skills", []))
    used_s = []
    teams = plan.get("teams", [])

    for ti, t in enumerate(teams, 1):
        tname = t.get("name", f"队{ti}")
        members = t.get("members", [])
        if len(members) != 3:
            errors.append(f"[{tname}] 人数 {len(members)} ≠ 3")
        total = sum(H_BY_NAME.get(m["hero"], {}).get("unit_cost", 0) for m in members)
        if total > cap:
            errors.append(f"[{tname}] 御值 {total} > 上限 {cap}")
        info.append(f"[{tname}] 御值 {total}/{cap}")

        roles = [m.get("role", "") for m in members]
        if roles.count("主") != 1:
            errors.append(f"[{tname}] 主将数量 {roles.count('主')} ≠ 1")

        arms = [m.get("arm", "") for m in members]
        arm_types = [A_BY_NAME[a]["type"] if a in A_BY_NAME else None for a in arms]
        arm_kinds = [x[0] if x else None for x in arm_types]
        for m in members:
            hn, an = m["hero"], m.get("arm", "")
            if hn not in H_BY_NAME:
                errors.append(f"[{tname}] 武将不存在：{hn}")
                continue
            if owned_h and hn not in owned_h:
                errors.append(f"[{tname}] 武将不在卡池：{hn}")
            h = H_BY_NAME[hn]
            self_name = h["selfskill"]["name"]
            if m.get("selfskill") and m["selfskill"] != self_name:
                errors.append(f"[{tname}] {hn} 自带战法应为「{self_name}」，写了「{m['selfskill']}」")
            self_skills = m.get("skills", [])
            if len(self_skills) > 2:
                errors.append(f"[{tname}] {hn} 可学战法 {len(self_skills)} 本 > 2")
            if an:
                if an not in A_BY_NAME:
                    errors.append(f"[{tname}] 兵种不存在：{an}")
                else:
                    atype = A_BY_NAME[an]["type"]
                    q = A_BY_NAME[an]["quality"]
                    apt = APT[h[APT_KEY[atype[0]]]] if atype[0] in APT_KEY else "?"
                    need = "优" if q == 3 else "良"
                    rank = {"无": 0, "凡": 1, "良": 2, "优": 3}
                    if rank[apt] < rank[need]:
                        errors.append(f"[{tname}] {hn} 带 {an}（{q}阶需{need}）但适性为{apt}")
            for sn in self_skills:
                if sn not in S_BY_NAME:
                    errors.append(f"[{tname}] 战法不存在：{sn}")
                    continue
                s = S_BY_NAME[sn]
                if s.get("self"):
                    errors.append(f"[{tname}] {sn} 是 {s['self']} 的自带战法，不可学习")
                if owned_s and sn not in owned_s:
                    errors.append(f"[{tname}] 战法不在卡池：{sn}")
                used_s.append((tname, sn))
                if s.get("type") == "兵书":
                    req = BOOK_REQ.get(sn)
                    if req == "互不相同":
                        if len(set(arm_kinds)) != 3:
                            errors.append(f"[{tname}] {sn} 要求三人兵种类型互不相同")
                    elif req:
                        if any(x != req for x in arm_kinds):
                            errors.append(f"[{tname}] {sn} 要求三人皆{req}兵")

        # 缘分
        for y in Y:
            need = int((re.search(r"缘分关系(\d+)人", y["info"]) or [None, 0])[1])
            hit = [m["hero"] for m in members if m["hero"] in [x["name"] for x in y["hero_list"]]]
            if len(hit) >= need:
                info.append(f"[{tname}] 缘分成立：{y['name']}（{hit}）→ {y['info']}")

        # 射程覆盖提示
        pos_table = {
            "行1前": [2, 3, 2, 3, 3, 4], "行1后": [3, 4, 3, 4, 4, 5],
            "行2前": [2, 3, 1, 2, 2, 3], "行2后": [3, 4, 2, 3, 3, 4],
            "行3前": [3, 4, 2, 3, 2, 3], "行3后": [4, 5, 3, 4, 3, 4],
        }
        for m in members:
            pos = m.get("pos")
            if pos not in pos_table:
                continue
            sn_list = [S_BY_NAME[x]["name"] for x in m.get("skills", []) if x in S_BY_NAME]
            if m["hero"] in H_BY_NAME:
                sn_list.append(H_BY_NAME[m["hero"]]["selfskill"]["name"])
            maxr = max([S_BY_NAME[x]["attack_range"] for x in sn_list if x in S_BY_NAME] or [0])
            cover = sum(1 for d in pos_table[pos] if d <= maxr)
            info.append(f"[{tname}] {m['hero']} {pos} 最大战法射程 {maxr}，覆盖敌位 {cover}/6")

    seen = {}
    for tname, sn in used_s:
        if sn in seen and seen[sn] != tname:
            errors.append(f"跨队战法冲突：{sn} 同时用于 {seen[sn]} 与 {tname}")
        seen[sn] = tname
    return {"errors": errors, "warnings": warnings, "info": info, "ok": not errors}


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    for c in ["hero", "skill", "bond", "arm", "equip"]:
        p = sub.add_parser(c); p.add_argument("name")
    p = sub.add_parser("search"); p.add_argument("keyword")
    p.add_argument("--type"); p.add_argument("--quality"); p.add_argument("--limit", type=int, default=30)
    p = sub.add_parser("teams"); p.add_argument("--keyword"); p.add_argument("--source")
    p = sub.add_parser("check"); p.add_argument("file")
    a = ap.parse_args()

    if a.cmd == "hero":
        res = hero_view(H_BY_NAME[a.name]) if a.name in H_BY_NAME else {"error": "武将不存在", "similar": [n for n in H_BY_NAME if a.name in n]}
    elif a.cmd == "skill":
        res = skill_view(S_BY_NAME[a.name]) if a.name in S_BY_NAME else {"error": "战法不存在", "similar": [n for n in S_BY_NAME if a.name in n]}
    elif a.cmd == "bond":
        res = bond_view(Y_BY_NAME[a.name]) if a.name in Y_BY_NAME else [bond_view(y) for y in Y if a.name in [m["name"] for m in y["hero_list"]]]
    elif a.cmd == "arm":
        res = arm_view(A_BY_NAME[a.name]) if a.name in A_BY_NAME else [arm_view(x) for x in A if x["type"] == a.name]
    elif a.cmd == "equip":
        res = {k: v for k, v in E_BY_NAME[a.name].items()} if a.name in E_BY_NAME else [{"name": e["name"], "type": e["type"], "effect": e["effect"], "max_value": e["max_value"]} for e in E if e["type"] == a.name]
    elif a.cmd == "search":
        out = [skill_view(s) for s in S
               if (a.keyword in s["name"] or a.keyword in s["info"])
               and (not a.type or s["type"] == a.type)
               and (not a.quality or s["quality"] == a.quality)]
        res = out[:a.limit]
    elif a.cmd == "teams":
        res = [t for t in official_teams()
               if (not a.source or t["source"] == a.source)
               and (not a.keyword or a.keyword in json.dumps(t, ensure_ascii=False))]
    else:
        res = check_plan(json.loads(Path(a.file).read_text(encoding="utf-8")))
    print(json.dumps(res, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

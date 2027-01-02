#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从本包官方 raw 数据与账号底座生成 GitHub Pages 静态网页数据。

用法（在包根目录执行）：python tools/build_web_data.py
输出：web/data/game.json、web/data/roster.json
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
OUT = ROOT / "web" / "data"
OUT.mkdir(parents=True, exist_ok=True)

APT = {3: "优", 2: "良", 1: "凡", 0: "无"}
APT_KEY = {"枪": "spearman", "骑": "cavalry", "盾": "shield", "弓": "archers", "器": "mechanical"}
STAT_CN = ["武力", "智力", "统率", "速度", "政治", "魅力"]
STAT_KEY = ["power", "intelligence", "defense", "speed", "political", "charm"]
BOOK_REQ = {
    "守备之书": "枪", "强攻之书": "枪", "急袭之书": "骑", "追击之书": "骑",
    "鼓舞之书": "盾", "齐射之书": "弓", "激流之书": "弓", "兵势之书": "互不相同",
}
POS_TABLE = {
    "行1前": [2, 3, 2, 3, 3, 4], "行1后": [3, 4, 3, 4, 4, 5],
    "行2前": [2, 3, 1, 2, 2, 3], "行2后": [3, 4, 2, 3, 3, 4],
    "行3前": [3, 4, 2, 3, 2, 3], "行3后": [4, 5, 3, 4, 3, 4],
}


def load(prefix):
    for p in sorted(RAW.glob(prefix)):
        return json.loads(p.read_text(encoding="utf-8"))
    raise FileNotFoundError(prefix)


def local_img(rel):
    return rel if (ROOT / "web" / rel[2:]).is_file() else ""


def slim_skill(s):
    return {
        "id": s["id"], "name": s["name"], "type": s["type"], "quality": s["quality"],
        "img": local_img(f"./img/codex/skill_{s['id']}.jpg"),
        "pr": s["pr"], "attack_range": s["attack_range"], "aims": s["aims"],
        "effect": s["effect"], "able": s["able"], "info": s["info"], "self": s.get("self"),
    }


def slim_hero(h):
    return {
        "id": h["id"], "name": h["name"], "country": h["country"],
        "icon": local_img(f"./img/codex/hero_{h['id']}.jpg"),
        "avatar": local_img(f"./img/codex/hero_av_{h['id']}.jpg"),
        "unit_cost": h["unit_cost"], "quality": h["quality"], "archetype": h["archetype"],
        "atk_range": h["atk_range"], "move_range": h["move_range"],
        "apt": {k: APT[h[v]] for k, v in APT_KEY.items()},
        "stats": {cn: h[key] for cn, key in zip(STAT_CN, STAT_KEY)},
        "selfskill": slim_skill(h["selfskill"]) if isinstance(h.get("selfskill"), dict) else None,
        "destiny": h.get("destiny") or [],
    }


def main():
    heroes = [slim_hero(x) for x in load("sgzwdtx-hero-*.json")]
    skills = [slim_skill(x) for x in load("sgzwdtx-skill-*.json")]
    arms = []
    for x in load("sgzwdtx-arm-*.json"):
        a = {k: x[k] for k in ("id", "name", "type", "quality", "trait1_name", "trait1_desc",
                               "trait2_name", "trait2_desc", "attribute") if k in x}
        a["img"] = local_img(f"./img/codex/arm_{x['id']}.jpg")
        arms.append(a)
    hero_id = {h["name"]: h["id"] for h in heroes}
    bonds = [
        {"id": y["id"], "name": y["name"], "info": y["info"],
         "members": [m["name"] for m in y["hero_list"]],
         "member_icons": [local_img(f"./img/codex/hero_{hero_id[m['name']]}.jpg")
                          for m in y["hero_list"] if m["name"] in hero_id]}
        for y in load("sgzwdtx-yuanfen-*.json")
    ]
    equip = [
        {k: e[k] for k in ("id", "name", "type", "effect", "max_value") if k in e}
        for e in load("sgzwdtx-equip-skill-*.json")
    ]
    lords = []
    for x in load("sgzwdtx-zhugong-*.json"):
        l = slim_hero(x)
        l["icon"] = local_img("./img/codex/lord_icon.jpg") or l["icon"]
        l["avatar"] = local_img("./img/codex/lord_avatar.jpg") or l["avatar"]
        lords.append(l)

    game = {
        "meta": {
            "source": "data/raw/*.json（本包内置官方全量数据）",
            "counts": {"heroes": len(heroes), "skills": len(skills), "arms": len(arms),
                       "bonds": len(bonds), "equip": len(equip), "lords": len(lords)},
        },
        "bookReq": BOOK_REQ, "posTable": POS_TABLE,
        "heroes": heroes, "skills": skills, "arms": arms,
        "bonds": bonds, "equip": equip, "lords": lords,
    }
    (OUT / "game.json").write_text(
        json.dumps(game, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    roster = json.loads((ROOT / "data/account/current_roster.json").read_text(encoding="utf-8"))
    active = {
        "meta": roster["meta"],
        "owned_heroes": roster["owned_heroes"],
        "owned_skills": roster["owned_skills"],
        "lord_profile": roster.get("lord_profile"),
        "diff_from_20261229": roster["diff_from_20261229"],
        "related_note": roster["related_note"],
    }
    (OUT / "roster.json").write_text(
        json.dumps(active, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("web data built:", {k: v for k, v in game["meta"]["counts"].items()},
          "| roster:", len(active["owned_heroes"]), "将 /", len(active["owned_skills"]), "战法")


if __name__ == "__main__":
    main()

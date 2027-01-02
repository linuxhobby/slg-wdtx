#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从本包官方 raw 数据与账号底座生成 GitHub Pages 静态网页数据。

用法（在包根目录执行）：python tools/build_web_data.py
输出：web/data/game.json、web/data/roster.json、web/data/teams.json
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
ARM_TYPE_CN = {"枪兵": "枪", "骑兵": "骑", "盾兵": "盾", "弓兵": "弓"}

TEAM_THEMES = [
    ("taoyuan", "桃园枪"), ("shuqiang", "蜀枪"), ("shuqi", "蜀骑"),
    ("wugong", "吴弓"), ("weidun", "魏盾"), ("lvbu", "吕布骑"),
    ("kaihuang", "开荒"), ("other", "其他"),
]
TEAM_FITS = [("low", "零氪低氪"), ("farm", "打地开荒"), ("pvp", "PVP"), ("adv", "进阶")]
# 三人阵容题材与昵称（按武将集合匹配，不依赖顺序）
TEAM_COMPOSE = {
    frozenset(["刘备", "张飞", "诸葛亮"]): ("shuqiang", "飞猪枪"),
    frozenset(["孙权", "吕蒙", "小乔"]): ("wugong", "鼠辈弓"),
    frozenset(["曹操", "贾诩", "荀彧"]): ("weidun", "魏智盾"),
    frozenset(["曹操", "贾诩", "夏侯惇"]): ("weidun", "魏盾"),
    frozenset(["吕布", "貂蝉", "高顺"]): ("lvbu", "无双骑"),
    frozenset(["吕布", "鲁肃", "周泰"]): ("lvbu", "吕布混骑"),
    frozenset(["关羽", "张飞", "刘备"]): ("taoyuan", "桃园枪"),
    frozenset(["关羽", "法正", "关索"]): ("shuqiang", "蜀枪"),
    frozenset(["赵云", "马超", "马云騄"]): ("shuqi", "蜀骑"),
    frozenset(["马超", "马云騄", "诸葛亮"]): ("shuqi", "蜀骑"),
    frozenset(["刘备", "张飞", "赵云"]): ("shuqi", "蜀骑"),
    frozenset(["赵云", "刘备", "甄氏"]): ("shuqi", "蜀骑"),
    frozenset(["马超", "刘备", "乐进"]): ("shuqi", "蜀骑"),
    frozenset(["曹操", "典韦", "许褚"]): ("other", "虎卫盾"),
    frozenset(["袁绍", "张角", "鲍三娘"]): ("other", "袁绍召唤"),
    frozenset(["孙策", "孙坚", "小乔"]): ("other", "吴枪"),
}
# 每个阵容的「导读 / 微调」：依据官方说明、阵容数据与同阵容变体归纳，非官方评级
COMPOSE_GUIDE = {
    frozenset(["刘备", "张飞", "诸葛亮"]): {
        "intro": "蜀枪三核：刘备主将负责治疗与减伤，张飞前排输出与控制，诸葛亮辅助输出；官方评语为白板也能用的主力枪。",
        "tweak": "可对照同阵容变体 #05 / #11 / #14 / #24 更换战法与兵种卡（白毦兵 / 青州兵 / 虎卫军）；张飞位可换关羽组成桃园枪（#08 / #19）；满红主公可学专长「愈战愈勇」替换张飞（官方 #01 注）。",
    },
    frozenset(["孙权", "吕蒙", "小乔"]): {
        "intro": "吴弓单核：孙权主将越红越强，吕蒙前排控制与减伤，小乔增伤与治疗。",
        "tweak": "同阵容另有 #06 / #12 / #16 / #22 / #26 变体，差异在小乔第三战法、吕蒙控制战法（兵不厌诈 / 一夫当关）与站位；面对枪兵可选 #12「专打枪兵」变体。",
    },
    frozenset(["曹操", "贾诩", "荀彧"]): {
        "intro": "魏智盾：曹操主将，贾诩制造混乱控制，荀彧辅助输出；携带藤甲兵 / 丹阳精兵 / 虎贲卫。",
        "tweak": "官方 #03 为混乱控制体系，#25 改为三藤甲兵并带决水断堤；同阵营可参考夏侯惇版魏盾（#07 / #10 / #13 / #15 / #20）调整前排。",
    },
    frozenset(["吕布", "貂蝉", "高顺"]): {
        "intro": "吕布主将爆发，高顺 / 貂蝉辅助控制，全骑高机动。",
        "tweak": "官方 #04 注「高顺可换董卓」；同阵容 #09 / #17 / #21 差异在兵种卡（虎豹骑 / 凉州铁骑 / 羽林骁骑 / 虎卫军 / 飞熊军）与战法（以战养战、风掣雷行、兵势之书 / 追击之书、锋矢阵），可按现有卡替换。",
    },
    frozenset(["曹操", "贾诩", "夏侯惇"]): {
        "intro": "魏盾变体：曹操主将减伤辅助，贾诩混乱输出，夏侯惇前排承伤反击。",
        "tweak": "官方 #13 注「夏侯惇越红越强，等主公三红可用主公学习专长愈战愈勇代替夏侯惇，这队非常吃盾兵兵种科技」；同阵容 #07 / #10 / #15 / #20 差异在战法（后发制人、烈火燎原、鼓舞之书、兵不厌诈等），可按需替换。",
    },
    frozenset(["关羽", "张飞", "刘备"]): {
        "intro": "桃园枪：关羽主将爆发，张飞前排，刘备回复与减伤；三人同队可触发缘分「桃园之誓」。",
        "tweak": "官方 #19 注「前期兵刃队多带守备之书；兵刃队少则把守备之书改成强攻之书」；开荒可用 #38 桃园队（大戟士 / 青州兵 / 白毦兵，开 10 级地特化）。",
    },
    frozenset(["赵云", "马超", "马云騄"]): {
        "intro": "蜀骑双核：赵云、马超主副输出，马云騄辅助，全骑高机动。",
        "tweak": "官方 #18 注「马云騄一速，挂料敌在心提供易伤；赵云 + 马超双核心爆发」；可参考 #23 马超 / 马云騄 / 诸葛亮变体；开荒可用 68元赵云队（#31）或赵云进阶队（#40）过渡。",
    },
    frozenset(["马超", "马云騄", "诸葛亮"]): {
        "intro": "马超主将、马云騄辅助、诸葛亮辅助输出，骑兵与弓兵混编。",
        "tweak": "可对照 #18 赵云 + 马超 + 马云騄双核骑变体；开荒可用马超队（#35）或马超乐进队（#41）过渡。",
    },
    frozenset(["吕布", "鲁肃", "周泰"]): {
        "intro": "吕布主将输出，鲁肃辅助治疗与减伤，周泰护卫保护核心；枪 / 弓 / 盾混编。",
        "tweak": "官方未附说明；缺鲁肃 / 周泰时可退回无双骑变体（#04 / #09 / #17 / #21），用高顺 / 貂蝉组成全骑。",
    },
    frozenset(["关羽", "法正", "关索"]): {
        "intro": "蜀枪变体：关羽主将爆发，法正辅助，关索前锋催战；三人全枪兵。",
        "tweak": "官方未附说明；可对照桃园枪（#08 / #19）与飞猪枪（#01 等）更换辅助位，缺关羽时可用刘备张飞诸葛亮版本替代。",
    },
    frozenset(["刘备", "张飞", "赵云"]): {
        "intro": "刘备（主）+ 张飞 + 赵云，全骑（飞熊军 / 羽林骁骑 / 白马义从）19 御，官方标注开 10 级地特化。",
        "tweak": "开 10 级地特化，御值偏高；日常可参考桃园队（#38）或飞猪枪（#01 等）。",
    },
    frozenset(["赵云", "刘备", "甄氏"]): {
        "intro": "赵云（主）+ 刘备 + 甄氏，白马义从 / 羽林骁骑全骑 16 御。",
        "tweak": "官方注「没刘备可主公拜师」；可由 68元赵云队（#31）过渡，后期转刘备赵云张飞队（#37）。",
    },
    frozenset(["马超", "刘备", "乐进"]): {
        "intro": "马超（主）+ 刘备 + 乐进，虎豹骑 / 羽林骁骑全骑 18 御。",
        "tweak": "官方注「马超可换赵云，没刘备可主公拜师」；可由马超队（#35）或乐进队（#36）过渡。",
    },
    frozenset(["曹操", "典韦", "许褚"]): {
        "intro": "虎卫队：许褚（主）+ 典韦 + 曹操，丹阳精兵 / 钩镶锐士 / 荆楚勇士全盾 19 御，官方标注开 10 级地特化。",
        "tweak": "开 10 级地特化；缺许褚 / 典韦时可参考魏盾变体（#07 等）替换前排。",
    },
    frozenset(["袁绍", "张角", "鲍三娘"]): {
        "intro": "袁绍（主）+ 张角 + 鲍三娘，荆楚勇士 / 丹阳精兵 / 刀牌手全盾 17 御；官方标注召唤型、战斗回合较长。",
        "tweak": "可由袁绍队（#32，13 御开荒版）过渡。",
    },
    frozenset(["孙策", "孙坚", "小乔"]): {
        "intro": "吴国枪兵队：孙策（主）+ 孙坚 + 小乔，校刀武卫 / 青州兵 / 白毦兵全枪 16 御。",
        "tweak": "开荒可用孙策弓兵版（#34）过渡；官方吴弓（#02 等）可作对照。",
    },
}

FARM_GUIDE = {
    "farm-1-1": ("0 氪起手队：男主公（主）+ 孙坚 + 诸葛瑾，全骁骑兵 11 御，低御值开荒。",
                 "0 氪起步方案；后续可按预算升级到 6元首充党（#30，甄氏换诸葛瑾）或 68元赵云队（#31）。"),
    "farm-2-1": ("6 元首充开荒队：男主公（主）+ 孙坚 + 甄氏，全骁骑兵 11 御。",
                 "与 #29「0氪专属」仅诸葛瑾 → 甄氏；后续可转 68元赵云队（#31）。"),
    "farm-3-1": ("68 元开荒队：赵云（主）+ 男主公 + 甄氏，全骁骑兵 12 御。",
                 "后续可升级赵云进阶队（#40，加入刘备与白马义从）或刘备赵云张飞队（#37，开 10 级地特化）。"),
    "farm-4-1": ("袁绍队：袁绍（主）+ 男主公 + 甄氏，全刀牌手盾兵 13 御开荒。",
                 "官方注「橙色技能可换紫色下位」；后期可转袁绍召唤队（#42，17 御）。"),
    "farm-5-1": ("关羽队：关羽（主）+ 男主公 + 甄氏，全骁骑兵 13 御开荒。",
                 "官方注「橙色技能可换紫色下位」；后期可转桃园队（#38）或官方桃园枪（#08 / #19）。"),
    "farm-6-1": ("孙策队：孙策（主）+ 男主公 + 甄氏，全臂弩手弓兵 12 御开荒。",
                 "官方注「橙色技能可换紫色下位」；后期可转吴国枪兵队伍（#43）或官方吴弓（#02 等）。"),
    "farm-7-1": ("马超队：马超（主）+ 男主公 + 甄氏，全骁骑兵 12 御；官方标注追击型队伍。",
                 "官方注「追击型队伍，橙色技能可换紫色下位」；后期可转马超乐进队（#41）或官方蜀骑（#18 / #23）。"),
    "farm-8-1": ("乐进队：男主公（主）+ 乐进 + 甄氏，全骁骑兵 11 御开荒。",
                 "官方注「第二天送乐进，橙色技能可换紫色下位」；后期可转马超乐进队（#41）。"),
    "farm-9-1": ("刘备（主）+ 张飞 + 赵云，全骑（飞熊军 / 羽林骁骑 / 白马义从）19 御，官方标注开 10 级地特化。",
                 "开 10 级地特化，御值偏高；日常可参考桃园队（#38）或飞猪枪（#01 等）。"),
    "farm-10-1": ("桃园枪兵队：关羽（主）+ 张飞 + 刘备，大戟士 / 青州兵 / 白毦兵 20 御，官方标注开 10 级地特化。",
                  "与官方桃园一队（#08 / #19）战法略有差异，可按 #19 注替换守备之书 / 强攻之书。"),
    "farm-11-1": ("虎卫队：许褚（主）+ 典韦 + 曹操，丹阳精兵 / 钩镶锐士 / 荆楚勇士全盾 19 御，官方标注开 10 级地特化。",
                  "开 10 级地特化；缺许褚 / 典韦时可参考魏盾变体（#07 等）替换前排。"),
    "farm-12-1": ("赵云（主）+ 刘备 + 甄氏，白马义从 / 羽林骁骑全骑 16 御。",
                  "官方注「没刘备可主公拜师」；可由 68元赵云队（#31）过渡，后期转刘备赵云张飞队（#37）。"),
    "farm-13-1": ("马超（主）+ 刘备 + 乐进，虎豹骑 / 羽林骁骑全骑 18 御。",
                  "官方注「马超可换赵云，没刘备可主公拜师」；可由马超队（#35）或乐进队（#36）过渡。"),
    "farm-14-1": ("袁绍（主）+ 张角 + 鲍三娘，荆楚勇士 / 丹阳精兵 / 刀牌手全盾 17 御；官方标注召唤型、战斗回合较长。",
                  "可由袁绍队（#32，13 御开荒版）过渡。"),
    "farm-15-1": ("吴国枪兵队：孙策（主）+ 孙坚 + 小乔，校刀武卫 / 青州兵 / 白毦兵全枪 16 御。",
                  "开荒可用孙策弓兵版（#34）过渡；官方吴弓（#02 等）可作对照。"),
}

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
        "art": local_img(f"./img/codex/hero_art_{h['id']}.jpg"),
        "unit_cost": h["unit_cost"], "quality": h["quality"], "archetype": h["archetype"],
        "atk_range": h["atk_range"], "move_range": h["move_range"],
        "apt": {k: APT[h[v]] for k, v in APT_KEY.items()},
        "stats": {cn: h[key] for cn, key in zip(STAT_CN, STAT_KEY)},
        "selfskill": slim_skill(h["selfskill"]) if isinstance(h.get("selfskill"), dict) else None,
        "destiny": h.get("destiny") or [],
    }


def point_text(arr):
    nz = [(i, v) for i, v in enumerate(arr or []) if v]
    if not nz:
        return ""
    if len(nz) == 1 and nz[0][1] == 50:
        return f"全{STAT_CN[nz[0][0]]}"
    return " ".join(f"{STAT_CN[i]}{v}" for i, v in nz)


def team_tags(source, name, desc):
    if source == "farm":
        if "0氪" in name:
            return "low", ["零氪", "开荒", "打地"]
        if "首充" in name or "首充" in desc:
            return "low", ["6元首充", "开荒", "打地"]
        if "68元" in name or "68元" in desc:
            return "low", ["68元", "开荒", "打地"]
        if "橙色技能可换紫色" in desc:
            return "low", ["可降配", "开荒", "打地"]
        if "开10级地" in desc:
            return "farm", ["打地", "开10级地"]
        if "召唤" in name or "召唤" in desc:
            return "adv", ["进阶", "召唤", "长回合"]
        if "进阶" in name or "可换" in desc or "拜师" in desc:
            return "adv", ["进阶", "可替换"]
        return "adv", ["进阶"]
    tags = ["PVP"]
    if "白板" in desc:
        tags.append("白板可用")
    if "最强" in desc:
        tags.append("主力")
    if "克制" in desc and "兵刃" in desc:
        tags.append("克兵刃")
    if "专打" in desc:
        tags.append("兵种克制")
    if "控制" in desc:
        tags.append("控制")
    if "共存" in desc or "2队" in desc or "3队" in desc:
        tags.append("多队共存")
    return "pvp", tags


def build_official_teams(heroes, skills, arms, cap):
    hero_by_id = {h["id"]: h for h in heroes}
    skill_by_id = {s["id"]: s for s in skills}
    arm_by_name = {a["name"]: a for a in arms}
    theme_label = dict(TEAM_THEMES)
    out, no = [], 0
    sources = [
        ("official", "官方配将", "sgzwdtx_teamgroup_data.json"),
        ("farm", "开荒/共存", "sgzwdtx_khteam_data.json"),
    ]
    for code, source_label, fname in sources:
        data = load(fname)
        for gi, group in enumerate(data["seasons"][0]["groups"], 1):
            for ti, t in enumerate(group, 1):
                no += 1
                tag = t.get("tag", {})
                role_of, pos_of = {}, {}
                for k, v in tag.items():
                    if v.get("hero"):
                        role_of[v["hero"]] = v.get("role") or ""
                        pos_of[v["hero"]] = f"行{v.get('hang', 0) + 1}{k[0]}"
                team_data = t.get("team_data", [])
                team_point = t.get("team_point", [])
                members, arm_names, arm_types = [], [], []
                for mi, row in enumerate(team_data):
                    h = hero_by_id.get(row["wj"])
                    if not h:
                        continue
                    arm = arm_by_name.get(row.get("arm"), {})
                    atype = arm.get("type", "")
                    ap = arm.get("attribute") or ["", "", "", "", ""]
                    sk_list = []
                    for si, sid in enumerate(row.get("jns", [])):
                        sk = skill_by_id.get(sid)
                        if not sk:
                            continue
                        kind = "可学"
                        if sk.get("self") == "主公" or (si == 0 and row.get("isZc")):
                            kind = "专长"
                        elif h.get("selfskill") and sk["name"] == h["selfskill"].get("name"):
                            kind = "自带"
                        sk_list.append({
                            "name": sk["name"], "quality": sk["quality"], "kind": kind,
                            "title": f"{kind}战法 · {sk['type']}·{sk['pr']}%·射{sk['attack_range']}·{sk['aims']}",
                        })
                    hero_name = h["name"]
                    members.append({
                        "hero": hero_name, "heroId": h["id"],
                        "role": (role_of.get(hero_name) or "").replace("副1", "副").replace("副2", "副"),
                        "pos": pos_of.get(hero_name, ""),
                        "cost": h["unit_cost"], "country": h["country"], "icon": h["icon"], "art": h.get("art", ""),
                        "arm": arm.get("name", row.get("arm", "")),
                        "armType": ARM_TYPE_CN.get(atype, atype[:1]),
                        "armQuality": arm.get("quality", 1),
                        "armRange": ap[2], "armMove": ap[4],
                        "points": point_text(team_point[mi] if mi < len(team_point) else []),
                        "skills": sk_list,
                    })
                    arm_names.append(arm.get("name", row.get("arm", "")))
                    arm_types.append(atype)
                if not members:
                    continue
                hs = frozenset(m["hero"] for m in members)
                desc = (t.get("desc_txt") or "").strip()
                name_field = (t.get("name") or "").strip()
                main = next((m["hero"] for m in members if m["role"] == "主"), members[0]["hero"])
                compose = TEAM_COMPOSE.get(hs)
                if code == "farm" and "男主公" in hs:
                    theme, nickname = "kaihuang", ""
                elif compose:
                    theme, nickname = compose
                else:
                    theme, nickname = ("kaihuang" if code == "farm" else "other"), ""
                if code == "official":
                    title = f"{main}队"
                    sub = nickname or theme_label[theme]
                else:
                    title = name_field or f"{main}队"
                    if len(set(arm_names)) == 1:
                        sub = f"全{arm_names[0]}"
                    elif len(set(arm_types)) == 1 and arm_types[0]:
                        sub = f"全{ARM_TYPE_CN.get(arm_types[0], arm_types[0][:1])}"
                    else:
                        sub = theme_label[theme]
                fit, tags = team_tags(code, name_field or title, desc)
                tid = f"{code}-{gi}-{ti}"
                if code == "official" and hs in COMPOSE_GUIDE:
                    guide, tweak = COMPOSE_GUIDE[hs]["intro"], COMPOSE_GUIDE[hs]["tweak"]
                elif tid in FARM_GUIDE:
                    guide, tweak = FARM_GUIDE[tid]
                else:
                    guide, tweak = "", ""
                out.append({
                    "no": no, "id": tid,
                    "guide": guide, "tweak": tweak,
                    "source": code, "sourceLabel": source_label,
                    "group": gi, "groupIndex": ti,
                    "title": title, "sub": sub, "desc": desc,
                    "cost": t.get("t_cost"), "theme": theme, "themeLabel": theme_label[theme],
                    "fit": fit, "tags": tags, "members": members,
                })
    return {
        "meta": {"count": len(out), "cap": cap, "source": "官方配将 28 + 开荒/共存 15（data/raw）"},
        "themes": [{"id": k, "label": v} for k, v in TEAM_THEMES],
        "fits": [{"id": k, "label": v} for k, v in TEAM_FITS],
        "teams": out,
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

    teams = build_official_teams(heroes, skills, arms, roster.get("meta", {}).get("cap", 20))
    (OUT / "teams.json").write_text(
        json.dumps(teams, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("web data built:", {k: v for k, v in game["meta"]["counts"].items()},
          "| roster:", len(active["owned_heroes"]), "将 /", len(active["owned_skills"]), "战法",
          "| teams:", len(teams["teams"]))


if __name__ == "__main__":
    main()

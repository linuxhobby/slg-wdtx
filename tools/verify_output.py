# -*- coding: utf-8 -*-
"""配将结果输出前的确定性逐词校验器。

用法:
    python verify_output.py <待输出文本.md>      # 校验文件
    python verify_output.py -                      # 从 stdin 读取

校验项:
  1. 文本中每个 a→b 数值区间是否能在官方战法原文中找到
  2. 文本中「（类型·发动率%·射N·目标）」式战法元数据是否与官方某战法完全一致
  3. 引号/书名号内疑似专名是否为官方武将/战法/兵种/缘分名
  4. 易错词与已作废表述（枪兵之书、防具、大盾兵? 等）
  5. 社区经验口径、终测数据、C 层拟合胜率是否带标注
  6. 双向/方向性词条的降级表述检查

退出码: 0=无 ERROR, 1=存在 ERROR
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data', 'raw')
H = json.load(open(os.path.join(D, 'sgzwdtx-hero-XZuure.json'), encoding='utf-8'))
S = json.load(open(os.path.join(D, 'sgzwdtx-skill-AaDnTZ.json'), encoding='utf-8'))
A = json.load(open(os.path.join(D, 'sgzwdtx-arm-zoUMtw.json'), encoding='utf-8'))
Y = json.load(open(os.path.join(D, 'sgzwdtx-yuanfen-RbWdoX.json'), encoding='utf-8'))
HERO = {x['name'] for x in H}
SKILL = {x['name']: x for x in S}
ARM = {x['name'] for x in A}
BOND = {x['name'] for x in Y}
ALL_NAMES = HERO | set(SKILL) | ARM | BOND
INFOS = '\n'.join(x['info'] for x in S)

# 全库所有 a→b 区间（含省略 % 的官方错字写法，统一按数值对收录）
RANGES = set()
for s in S:
    for m in re.finditer(r'(\d+(?:\.\d+)?)\s*%?\s*[→\-]\s*(\d+(?:\.\d+)?)\s*%?', s['info']):
        RANGES.add((float(m.group(1)), float(m.group(2))))

META = {(x['type'], int(x['pr']), int(x['attack_range'] or 0), x['aims'] or '') for x in S}

BAD_WORDS = ['枪兵之书', '大盾兵?', '防具', '男主公不是', '友军主将须在', '郭嘉必须在许褚 2 格内']
iss = []
def err(cat, msg): iss.append(('ERROR', cat, msg))
def warn(cat, msg): iss.append(('WARN ', cat, msg))

def main(text):
    # 1. 数值区间：带 % 且上下文不含「胜率/敏感性」的才视为战法数值区间（严格）
    PAT = r'(\d+(?:\.\d+)?)\s*(%?)\s*[→]\s*(\d+(?:\.\d+)?)\s*(%?)'
    found = list(re.finditer(PAT, text))
    strict, loose, rate_ctx = [], [], []
    for m in found:
        x = (float(m.group(1)), float(m.group(3)))
        ctx = text[max(0, m.start()-24):m.end()+24]
        if not (m.group(2) or m.group(4)): loose.append(x)
        elif re.search(r'胜率|敏感性|模拟', ctx): rate_ctx.append(x)
        else: strict.append(x)
    bad = [x for x in strict if x not in RANGES]
    print(f'[1] 数值区间 a→b：文本 {len(found)} 处（战法口径 {len(strict)}／胜率上下文 {len(rate_ctx)}／非战法 {len(loose)}），官方库 {len(RANGES)} 组；严格未匹配 {len(bad)} 处')
    for x in sorted(set(bad)):
        err('数值区间', f'{x[0]:g}%→{x[1]:g}% 不在任何官方战法原文中')
    for x in sorted(set(rate_ctx)):
        warn('数值区间', f'{x[0]:g}%→{x[1]:g}% 出现在胜率/敏感性上下文，属模拟器数据非战法词条')
    for x in sorted(set(loose)):
        if x not in RANGES:
            warn('数值区间', f'{x[0]:g}→{x[1]:g} 不带%，非战法数值区间（移动力/危险度/战损），确认无误即可')

    # 2. 战法元数据括号（类型·N%·射N·目标）
    metas = re.findall(r'[（(](被动|主动|追击|指挥|阵法|兵书)·(\d+)%·射(\d+)·([^）)]*)[）)]', text)
    print(f'[2] 战法元数据括号：{len(metas)} 处')
    for t, pr, rg, aim in metas:
        aim = aim.replace('·准备1回合', '').strip()
        key = (t, int(pr), int(rg), aim)
        if key not in META:
            err('战法元数据', f'{key} 与官方任一战法的 类型/发动率/射程/目标 组合不符')

    # 3. 专名检查：中文引号/书名号内长度 2-8 的疑似专名
    quoted = re.findall(r'[「『《]([^」』》]{2,10})[」』》]', text)
    unknown = [q for q in quoted if q not in ALL_NAMES and not re.fullmatch(r'[\d%→\-\.]+', q)]
    known = [q for q in quoted if q in ALL_NAMES]
    print(f'[3] 引号专名：{len(quoted)} 处，命中官方库 {len(known)}，非库内 {len(unknown)}（非库内仅提示，可能是状态/机制词）')
    for q in sorted(set(unknown)):
        warn('专名', f'「{q}」不是官方武将/战法/兵种/缘分名，确认是状态或机制词而非写错的名称')

    # 4. 易错词
    print('[4] 易错词扫描')
    for w in BAD_WORDS:
        if w in text:
            err('易错词', f'出现已作废/错误表述：{w}')

    # 5. 口径标注
    print('[5] 口径等级标注')
    if re.search(r'20%\s*(?:全属性)?(?:同兵种)?加成|同兵种加成', text):
        if not re.search(r'社区经验口径|官方未公布公式', text):
            err('口径', '出现「20% 同兵种加成」但未标注「社区经验口径/官方未公布公式」')
    if re.search(r'终测|隆中测试|战损比|万损战功', text):
        if not re.search(r'终测|隆中测试', text):
            err('口径', '引用终测大数据但缺少赛季标注')
    if re.search(r'\d+(?:\.\d+)?%\s*[（(]?(?:满级|同口径|C 层|v2|胜率)', text) or re.search(r'胜[率]?\s*\d+(?:\.\d+)?%', text):
        if not re.search(r'C 层拟合|不可当真实|不等于实测|仅作同口径', text):
            err('口径', '出现模拟器胜率但未标注「C 层拟合／仅同口径相对比较／不可当真实 PVP 胜率」')

    # 6. 方向性词条降级
    print('[6] 方向性词条')
    if '受到、造成伤害时' in text and '无锁定效果目标' not in text:
        warn('方向', '「裸衣鏖斗」双向减伤已写出，但需同时写明条件「来源为无锁定效果目标」')
    if '玉肌花貌' in text and '黄巾力士' in text and '官方未明示' not in text:
        warn('方向', '护盾与召唤物同现，须注明召唤物是否计入「我军全体」官方未明示')

    e = sum(1 for x in iss if x[0] == 'ERROR')
    w = sum(1 for x in iss if x[0] == 'WARN ')
    print(f'\n结论：ERROR {e} 条 / WARN {w} 条')
    for lv, cat, msg in iss:
        print(f'  [{lv}] {cat}: {msg}')
    return 1 if e else 0

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(2)
    src = sys.stdin.read() if sys.argv[1] == '-' else open(sys.argv[1], encoding='utf-8').read()
    sys.exit(main(src))

/* 配队合规校验：与 tools/query.py check 同口径 */
import { RANK_VALUE, posLabel } from './constants.js';
import { S } from './state.js';
import { effectiveSelf, heroApt, isOwnedHero, isOwnedSkill } from './data.js';

export function checkPlan() {
  const errors = [], info = [], warnings = [];
  const cap = S.roster.meta.cap;
  const members = S.slots;
  const total = members.reduce((sum, m) => sum + (m.hero && S.H.get(m.hero) ? S.H.get(m.hero).unit_cost : 0), 0);
  if (members.filter((m) => m.role === '主').length !== 1) errors.push('主将数量 ≠ 1');
  if (total > cap) errors.push(`御值 ${total} > 上限 ${cap}`);
  info.push(`御值 ${total}/${cap}`);

  const used = new Map();
  const usedHero = new Map();
  const armKinds = members.map((m) => m.arm && S.AR.get(m.arm) ? S.AR.get(m.arm).type[0] : null);
  const allBooks = [];

  members.forEach((m, i) => {
    const label = `${i + 1}号位`;
    const h = m.hero ? S.H.get(m.hero) : null;
    const a = m.arm ? S.AR.get(m.arm) : null;
    if (!h) { errors.push(`${label} 尚未选择武将`); return; }
    if (!isOwnedHero(h.name)) warnings.push(`${label} 武将未拥有（不在当前卡池）：${h.name}`);
    if (usedHero.has(h.name)) errors.push(`武将重复：${h.name}（${usedHero.get(h.name)} 与 ${label}）`);
    else usedHero.set(h.name, label);
    if (a) {
      const apt = heroApt(h.name);
      const need = a.quality === 3 ? '优' : '良';
      if (RANK_VALUE[apt[a.type[0]]] < RANK_VALUE[need]) {
        errors.push(`${label} ${h.name} 带 ${a.name}（${a.quality}阶需${need}）但适性为${apt[a.type[0]]}`);
      }
    } else {
      warnings.push(`${label} 未选择兵种卡`);
    }
    const sl = m.skills.filter(Boolean);
    sl.forEach((sn) => {
      const sk = S.SK.get(sn);
      if (!sk) { errors.push(`${label} 战法不存在：${sn}`); return; }
      if (sk.self) errors.push(`${label} ${sn} 是 ${sk.self} 的自带战法，不可学习`);
      if (!isOwnedSkill(sn)) warnings.push(`${label} 战法未拥有（不在当前卡池）：${sn}`);
      if (used.has(sn)) errors.push(`战法重复：${sn}（${used.get(sn)} 与 ${label}）`);
      else used.set(sn, label);
      if (sk.type === '兵书') allBooks.push(sn);
    });

    const es = effectiveSelf(h.name);
    const names = sl.concat(es ? [es.name] : []);
    const maxr = Math.max(0, ...names.map((n) => S.SK.get(n) ? S.SK.get(n).attack_range : 0));
    const cover = (S.game.posTable[m.pos] || []).filter((d) => d <= maxr).length;
    info.push(`${h.name} ${posLabel(m.pos)} 最大战法射程 ${maxr}，覆盖敌位 ${cover}/6`);
  });

  allBooks.forEach((name) => {
    const req = S.game.bookReq[name];
    if (req === '互不相同') {
      if (new Set(armKinds.filter(Boolean)).size !== 3) errors.push(`${name} 要求三人兵种类型互不相同`);
    } else if (req) {
      if (armKinds.some((k) => k !== req)) errors.push(`${name} 要求三人皆${req}兵`);
    }
  });

  const heroNames = members.map((m) => m.hero).filter(Boolean);
  S.game.bonds.forEach((y) => {
    const hit = heroNames.filter((n) => y.members.includes(n));
    const need = parseInt((y.info.match(/缘分关系(\d+)人/) || [0, 0])[1], 10);
    if (hit.length >= need) info.push(`缘分成立：${y.name}（${hit.join('、')}）→ ${y.info}`);
  });
  const camps = heroNames.map((n) => S.H.get(n) && S.H.get(n).country);
  if (camps.length === 3 && camps.every((c) => c === camps[0])) {
    info.push(`同阵营「${camps[0]}」齐心 +10%【社区经验口径，官方未公布公式】`);
  }
  return { errors, warnings, info, total, cap, ok: errors.length === 0 };
}

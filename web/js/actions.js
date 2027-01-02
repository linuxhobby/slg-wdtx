/* 配队操作：加入武将、导出 plan.json、复制摘要 */
import { S } from './state.js';
import { posLabel } from './constants.js';
import { effectiveSelf, heroApt, lordSelf, ownedHeroNames, ownedSkillNames } from './data.js';
import { checkPlan } from './validator.js';
import { toast } from './modals.js';
import { renderBuilder, switchTab } from './render.js';

export function addHeroToSlot(name) {
  if (S.slots.some((m) => m.hero === name)) {
    switchTab('builder');
    toast(`${name} 已在队伍中，武将不可重复使用`);
    return;
  }
  let idx = S.slots.findIndex((m) => !m.hero);
  if (idx < 0) idx = 0;
  S.slots[idx].hero = name;
  const h = S.H.get(name);
  if (h) {
    S.slots[idx].arm = '';
    const apt = heroApt(h.name);
    const eligible = S.game.arms.filter((a) => apt[a.type[0]] !== '无');
    const best = eligible.find((a) => a.quality === 3) || eligible[0];
    if (best) S.slots[idx].arm = best.name;
  }
  switchTab('builder');
  renderBuilder();
  toast(`已将 ${name} 加入 ${idx + 1}号位`);
}

export function exportPlan() {
  const r = checkPlan();
  const plan = {
    cap: r.cap,
    owned_heroes: ownedHeroNames(),
    owned_skills: ownedSkillNames(),
    teams: [{
      name: '网页配队',
      members: S.slots.map((m) => ({
        hero: m.hero, role: m.role, pos: m.pos, arm: m.arm,
        skills: m.skills.filter(Boolean),
      })).filter((m) => m.hero),
    }],
  };
  const blob = new Blob([JSON.stringify(plan, null, 2) + '\n'], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'plan.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`已导出 plan.json（校验 errors ${r.errors.length}）`);
}

export function copySummary() {
  const r = checkPlan();
  const lines = [`御值 ${r.total}/${r.cap}，errors ${r.errors.length}`];
  S.slots.forEach((m, i) => {
    const h = m.hero ? S.H.get(m.hero) : null;
    if (!h) return;
    const es = effectiveSelf(h.name);
    lines.push(`${i + 1}号位 ${m.role}｜${h.name}（${h.country} ${h.unit_cost}御）${posLabel(m.pos)} ${m.arm || '未选兵种'}｜${lordSelf(h.name) ? '当前专长' : '自带'} ${es ? es.name : '—'}｜可学 ${m.skills.filter(Boolean).join('、') || '—'}`);
  });
  r.errors.forEach((e) => lines.push('✕ ' + e));
  r.info.forEach((x) => lines.push('· ' + x));
  const text = lines.join('\n');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast('摘要已复制到剪贴板'), () => toast('复制失败，请手动选中'));
  } else toast('当前浏览器不支持剪贴板 API');
}

/* 弹窗与轻量提示 */
import { $, APT_KEY, RANK_CLASS, esc, fmtMeta, gradeTag } from './constants.js';
import { S } from './state.js';
import { effectiveSelf, isOwnedHero, isOwnedSkill } from './data.js';

export function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 2200);
}

export function modal(title, body) {
  $('modalTitle').textContent = title;
  $('modalBody').innerHTML = body;
  $('modal').hidden = false;
}

export function closeModal() { $('modal').hidden = true; }

export function skillModal(name) {
  const s = S.SK.get(name);
  if (!s) return;
  const owned = isOwnedSkill(name);
  modal(`${esc(s.name)} ${gradeTag(s.quality)}`, `
    <div class="modal-media">
      ${s.img ? `<img class="modal-portrait" src="${esc(s.img)}" alt="${esc(s.name)}">` : ''}
      <div class="kv-grid">
      <div class="kv"><span>类型</span><b>${esc(s.type)}</b></div>
      <div class="kv"><span>品质</span><b>${esc(s.quality)}${owned ? ' · 已拥有' : ''}</b></div>
      <div class="kv"><span>发动率</span><b>${esc(s.pr)}%</b></div>
      <div class="kv"><span>射程</span><b>${esc(s.attack_range)}</b></div>
      <div class="kv"><span>目标</span><b>${esc(s.aims)}</b></div>
      <div class="kv"><span>效果标签</span><b>${esc((s.effect || []).join(' / ') || '—')}</b></div>
      <div class="kv"><span>可用兵种</span><b>${esc(s.able || '—')}</b></div>
      ${s.self ? `<div class="kv"><span>自带归属</span><b>${esc(s.self)}</b></div>` : ''}
      </div>
    </div>
    <div class="info-text"><h4>官方原文（a→b 为满级区间）</h4>${esc(s.info)}</div>
  `);
}

export function heroModal(name) {
  const h = S.H.get(name);
  if (!h) return;
  const owned = isOwnedHero(name);
  const lp = h.name === '女主公' ? S.roster.lord_profile : null;
  const aptMap = lp ? lp.aptitudes : h.apt;
  const apt = Object.keys(APT_KEY).map((k) =>
    `<div class="apt ${RANK_CLASS[aptMap[k]]}">${k}<small>${aptMap[k]}</small></div>`).join('');
  const stats = Object.entries(lp ? lp.attributes : h.stats).map(([k, v]) =>
    `<div class="kv"><span>${esc(k)}</span><b>${typeof v === 'object' ? v.value + '(+' + v.grow + ')' : v}</b></div>`).join('');
  const es = effectiveSelf(h.name);
  const oe = owned ? S.roster.owned_heroes.find((x) => x.name === name) : null;
  modal(`${esc(h.name)} ${h.country} · ${h.unit_cost}御`, `
    <div class="modal-media">
      ${(h.art || h.avatar || h.icon) ? `<img class="modal-portrait${(h.art || h.avatar) ? '' : ' square'}" src="${esc(h.art || h.avatar || h.icon)}" alt="${esc(h.name)}">` : ''}
      <div class="kv-grid">
      <div class="kv"><span>阵营 / 御值</span><b>${esc(h.country)} · ${h.unit_cost} 御</b></div>
      <div class="kv"><span>品质 / 定位</span><b>${h.quality}星 · ${esc(h.archetype)}</b></div>
      <div class="kv"><span>射程 / 移动</span><b>${h.atk_range} / ${h.move_range}</b></div>
      <div class="kv"><span>账号卡池</span><b>${owned ? '已拥有' : '未拥有'}</b></div>
      ${oe ? `<div class="kv"><span>获得日期</span><b>${esc(oe.acquired_at || '待补录')}</b></div>` +
        `<div class="kv"><span>来源</span><b>${esc(oe.source || '未知')}</b></div>` : ''}
      </div>
    </div>
    <div class="apt-row" style="margin-bottom:14px">${apt}</div>
    <div class="info-text" style="margin-bottom:12px"><h4>${lp ? '当前专长（基础自带：天命之人）' : '自带战法'}：${esc(es.name)}</h4>${
      fmtMeta(es) + '\n' + esc(es.info)}</div>
    <div class="kv-grid">${stats}</div>
    ${lp ? `<div class="info-text" style="margin-top:12px"><h4>主公当前资料（用户截图 · 确定）</h4>` +
      `师承：${esc(lp.mentor)}　｜　当前专长：${esc(lp.current_specialty)}（${esc(lp.specialty_meta)}，${lp.specialty_cost} 御，10 专长可切换）<br>` +
      `专长效果（游戏内显示，1 级）：${esc(lp.specialty_effect_lv1)}</div>` : ''}
  `);
}

export function armModal(name) {
  const a = S.game.arms.find((x) => x.name === name);
  if (!a) return;
  modal(`${esc(a.name)} ${esc(a.type)}${a.quality}阶`, `
    <div class="kv-grid">
      <div class="kv"><span>兵种类型</span><b>${esc(a.type)}</b></div>
      <div class="kv"><span>卡阶</span><b>${a.quality} 阶${a.quality === 3 ? '（需优）' : '（需良）'}</b></div>
    </div>
    <div class="info-text"><h4>特性一：${esc(a.trait1_name || '—')}</h4>${esc(a.trait1_desc || '—')}</div>
    <div class="info-text" style="margin-top:10px"><h4>特性二：${esc(a.trait2_name || '—')}</h4>${esc(a.trait2_desc || '—')}</div>
  `);
}

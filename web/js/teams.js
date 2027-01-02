/* 主流推荐队伍：渲染 43 套官方配将并按御值 / 题材 / 适合场景筛选 */
import { posLabel } from './constants.js';
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CAMP_CLASS = { '魏': 'camp-wei', '蜀': 'camp-shu', '吴': 'camp-wu', '群': 'camp-qun' };
const BOARD = ['行3后', '行3前', '行2后', '行2前', '行1后', '行1前'];
const COST_BANDS = [
  ['all', '全部'], ['low', '11–13 御'], ['mid', '16–18 御'], ['high', '19–20 御'],
];
const TAG_CLASS = {
  '零氪': 'zero', '6元首充': 'zero', '68元': 'zero',
  '开荒': 'farm', '打地': 'farm', '开10级地': 'farm',
  'PVP': 'pvp', '进阶': 'adv', '可替换': 'adv', '召唤': 'adv', '长回合': 'adv',
  '可降配': 'budget', '超我上限': 'over',
};

const costBand = (n) => (n <= 13 ? 'low' : n <= 18 ? 'mid' : 'high');

function tagClass(text) {
  if (TAG_CLASS[text]) return TAG_CLASS[text];
  if (text.startsWith('超我')) return 'over';
  return '';
}

function renderMember(m) {
  const skills = (m.skills || []).map((s) => {
    const q = (s.quality || 'A');
    return `<span class="share-skill ${q.toLowerCase()}" title="${esc(s.title || '')}"><b>${esc(q)}</b> ${esc(s.name)}</span>`;
  }).join('');
  const camp = CAMP_CLASS[m.country] || 'camp-zhu';
  return `<div class="share-card">
    <div class="share-portrait">
      <span class="share-cost"><small>御</small>${esc(m.cost)}</span>
      <span class="share-arm-type">${esc(m.armType)}</span>
      <img src="${esc(m.art || m.icon)}" alt="${esc(m.hero)}" loading="lazy">
      <div class="share-namebar">
        <span class="share-camp ${camp}">${esc(m.country)}</span>
        <b>${esc(m.hero)}</b>
        <span class="share-level">Lv —</span>
      </div>
    </div>
    <div class="share-arm-row"><span class="share-arm-name arm-${esc(m.armQuality)}">${esc(m.arm)}</span><span class="share-arm-stat">射${esc(m.armRange)} 移${esc(m.armMove)}</span></div>
    <div class="share-role-row"><span class="share-role${m.role === '主' ? '' : ' sub'}">${esc(m.role || '副')}</span>${esc(posLabel(m.pos) || '—')}</div>
    <div class="share-skills">${skills}</div>
    <div class="share-point-row"><span class="share-point-label">推荐加点数</span><span class="share-point-val">${esc(m.points || '—')}</span></div>
  </div>`;
}

export function renderTeam(t, cap) {
  const members = t.members || [];
  const posMap = new Map(members.map((m) => [m.pos, m]));
  const hexes = BOARD.map((pos) => {
    const m = posMap.get(pos);
    if (!m) return `<div class="hex empty"><div class="hex-in">${esc(posLabel(pos))}</div></div>`;
    return `<div class="hex occupied"><div class="hex-in"><b>${esc(m.hero)}</b><small>${esc(m.role)} · ${esc(posLabel(pos))}</small></div></div>`;
  }).join('');
  const tags = [...(t.tags || [])];
  if (cap && t.cost > cap) tags.push('超我上限');
  const tagHtml = tags.map((tg) => `<span class="team-tag ${tagClass(tg)}">${esc(tg)}</span>`).join('');
  const main = members.find((m) => m.role === '主');
  const others = members.filter((m) => m !== main).map((m) => m.hero);
  const kicker = `#${String(t.no).padStart(2, '0')} · ${esc(t.sourceLabel)} · ${esc(t.themeLabel)} · ${main ? `${esc(main.hero)}（主）` : ''}${others.length ? ` / ${others.map(esc).join(' / ')}` : ''}`;
  const desc = t.desc
    ? `<p><b>说明</b>：${esc(t.desc).replace(/\r?\n/g, '<br>')}</p>` : '';
  const guide = t.guide ? `<p><b>导读</b>：${esc(t.guide)}</p>` : '';
  const tweak = t.tweak ? `<p><b>微调</b>：${esc(t.tweak)}</p>` : '';
  const arms = members.map((m) => `${esc(m.arm)}（${esc(m.armType)}·${esc(m.armQuality)}阶）`).join(' / ');
  const search = [
    t.title, t.sub, t.themeLabel, t.sourceLabel, t.desc, t.guide, t.tweak, ...(t.tags || []),
    ...members.flatMap((m) => [m.hero, m.arm, ...(m.skills || []).map((s) => s.name)]),
  ].join(' ').toLowerCase();
  return `<article class="share-panel" id="team-${esc(t.no)}" data-cost="${costBand(t.cost)}" data-theme="${esc(t.theme)}" data-fit="${esc(t.fit)}" data-search="${esc(search)}">
    <div class="share-header">
      <div class="share-header-left">
        <span class="share-badge">${esc(t.sourceLabel)}</span>
        <div>
          <h4 class="share-team-name">${esc(t.title)} <span>${esc(t.sub)}</span></h4>
          <p class="share-team-kicker">${kicker}</p>
          <div class="team-tags">${tagHtml}</div>
        </div>
      </div>
      <span class="share-score">${esc(t.cost)} 御</span>
    </div>
    <div class="share-body">
      <div class="share-cards">${members.map(renderMember).join('')}</div>
      <aside class="share-board">
        <div class="board-head"><span>阵型</span><small>6 格部署 · ${esc(t.cost)} 御</small></div>
        <div class="hex-grid">${hexes}</div>
        <div class="board-notes">
          ${guide}
          ${tweak}
          ${desc}
          <p><b>兵种</b>：${arms}</p>
        </div>
      </aside>
    </div>
  </article>`;
}

function buildFilters(data, state, onChange) {
  const box = document.getElementById('teamFilters');
  const countOf = (key, val) => data.teams.filter((t) => {
    if (val === 'all') return true;
    if (key === 'cost') return costBand(t.cost) === val;
    if (key === 'theme') return t.theme === val;
    return t.fit === val;
  }).length;
  const groups = [
    ['cost', '御值', COST_BANDS],
    ['theme', '题材', [['all', '全部'], ...data.themes.map((x) => [x.id, x.label])]],
    ['fit', '适合', [['all', '全部'], ...data.fits.map((x) => [x.id, x.label])]],
  ];
  box.innerHTML = groups.map(([key, label, opts]) => `
    <div class="filter-row">
      <span class="filter-label">${label}</span>
      <div class="pills" data-filter="${key}">
        ${opts.map(([val, text]) => `<button type="button" class="pill${state[key] === val ? ' active' : ''}" data-value="${val}">${esc(text)}<small>${countOf(key, val)}</small></button>`).join('')}
      </div>
      ${key === 'fit' ? '<label class="team-search"><input type="search" id="teamSearch" placeholder="搜索武将 / 战法 / 说明" aria-label="搜索官方配将队伍"></label>' : ''}
    </div>`).join('');
  box.addEventListener('click', (e) => {
    const btn = e.target.closest('.pill');
    if (!btn || !box.contains(btn)) return;
    const grp = btn.closest('[data-filter]');
    const key = grp.dataset.filter;
    state[key] = btn.dataset.value;
    grp.querySelectorAll('.pill').forEach((p) => p.classList.toggle('active', p === btn));
    onChange();
  });
  const input = document.getElementById('teamSearch');
  input.addEventListener('input', () => {
    state.q = input.value;
    onChange();
  });
}

async function main() {
  const list = document.getElementById('teamList');
  const loading = document.getElementById('teamLoading');
  const empty = document.getElementById('teamEmpty');
  const countEl = document.getElementById('teamCount');
  let data;
  try {
    data = await fetch('./data/teams.json').then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    });
  } catch (err) {
    if (loading) loading.textContent = '官方配将数据载入失败，请刷新重试。';
    console.error(err);
    return;
  }
  const cap = data.meta && data.meta.cap;
  list.innerHTML = data.teams.map((t) => renderTeam(t, cap)).join('');
  if (loading) loading.hidden = true;

  const state = { cost: 'all', theme: 'all', fit: 'all', q: '' };
  const apply = () => {
    const q = state.q.trim().toLowerCase();
    let shown = 0;
    for (const el of list.children) {
      const ok = (state.cost === 'all' || el.dataset.cost === state.cost)
        && (state.theme === 'all' || el.dataset.theme === state.theme)
        && (state.fit === 'all' || el.dataset.fit === state.fit)
        && (!q || el.dataset.search.includes(q));
      el.hidden = !ok;
      if (ok) shown += 1;
    }
    countEl.textContent = `当前显示 ${shown} / ${data.meta.count} 套官方配将队伍`;
    empty.hidden = shown !== 0;
  };
  buildFilters(data, state, apply);
  apply();
}

if (document.getElementById('teamList')) main();

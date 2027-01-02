/* 三国志.王道天下.配将台 —— 入口模块（纯静态，无外部依赖） */
import { $, CAMPS } from './js/constants.js';
import { S, makeSlots } from './js/state.js';
import { loadData } from './js/data.js';
import { closeModal, heroModal, skillModal } from './js/modals.js';
import {
  renderBuilder, renderCodex, renderHeroes, renderPoolStats,
  renderRules, renderSkills, switchTab,
} from './js/render.js';
import { addHeroToSlot, copySummary, exportPlan } from './js/actions.js';

const NAV_CATS = ['heroes', 'skills', 'arms', 'bonds', 'equip', 'lords'];

function syncNav(tab, cat) {
  const key = tab === 'codex' ? (cat === 'skills' ? 'skills' : 'heroes') : tab;
  document.querySelectorAll('.topbar .tab-link[data-nav]').forEach((a) => {
    const on = a.dataset.nav === key;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

function bind() {
  document.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  $('campPills').innerHTML = CAMPS.map((c) => `<button class="pill${c === '全部' ? ' active' : ''}" data-camp="${c}">${c}</button>`).join('');
  const types = ['全部'].concat(Array.from(new Set(S.roster.owned_skills.map((n) => S.SK.get(n) && S.SK.get(n).type).filter(Boolean))));
  $('typePills').innerHTML = types.map((t) => `<button class="pill${t === '全部' ? ' active' : ''}" data-stype="${t}">${t}</button>`).join('');

  $('campPills').addEventListener('click', (e) => {
    const b = e.target.closest('[data-camp]'); if (!b) return;
    S.camp = b.dataset.camp;
    $('campPills').querySelectorAll('.pill').forEach((x) => x.classList.toggle('active', x === b));
    renderHeroes();
  });
  $('typePills').addEventListener('click', (e) => {
    const b = e.target.closest('[data-stype]'); if (!b) return;
    S.skillType = b.dataset.stype;
    $('typePills').querySelectorAll('.pill').forEach((x) => x.classList.toggle('active', x === b));
    renderSkills();
  });
  $('heroSearch').addEventListener('input', renderHeroes);
  $('skillSearch').addEventListener('input', renderSkills);
  $('codexSearch').addEventListener('input', renderCodex);
  $('codexTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-codex]'); if (!b) return;
    S.codexCat = b.dataset.codex; renderCodex();
    syncNav('codex', S.codexCat);
    try { history.replaceState(null, '', '?tab=codex&cat=' + encodeURIComponent(S.codexCat)); } catch (_) { /* 静态预览忽略 */ }
  });
  $('codexList').addEventListener('click', (e) => {
    const row = e.target.closest('[data-codex-idx]'); if (!row) return;
    const r = $('codexList')._rows[Number(row.dataset.codexIdx)];
    if (r && r.fn) r.fn();
  });
  $('heroGrid').addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) { addHeroToSlot(add.dataset.add); return; }
    const card = e.target.closest('[data-hero]');
    if (card) heroModal(card.dataset.hero);
  });
  ['skillGridS', 'skillGridA'].forEach((id) => $(id).addEventListener('click', (e) => {
    const card = e.target.closest('[data-skill]');
    if (card) skillModal(card.dataset.skill);
  }));

  $('slots').addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.role !== undefined) S.slots[+t.dataset.role].role = t.value;
    else if (t.dataset.hero !== undefined) {
      const i = +t.dataset.hero;
      S.slots[i].hero = t.value;
      S.slots[i].arm = '';
      S.slots[i].skills = ['', ''];
    } else if (t.dataset.pos !== undefined) S.slots[+t.dataset.pos].pos = t.value;
    else if (t.dataset.arm !== undefined) S.slots[+t.dataset.arm].arm = t.value;
    else if (t.dataset.skill !== undefined) {
      const [i, j] = t.dataset.skill.split('-').map(Number);
      S.slots[i].skills[j] = t.value;
    }
    renderBuilder();
  });
  $('btnClear').addEventListener('click', () => {
    S.slots = makeSlots();
    renderBuilder();
  });
  $('btnCopy').addEventListener('click', copySummary);
  $('btnExport').addEventListener('click', exportPlan);
}

async function init() {
  try {
    await loadData();
    $('loading').remove();
    renderPoolStats();
    bind();
    renderHeroes();
    renderSkills();
    renderBuilder();
    renderCodex();
    renderRules();
    const params = new URLSearchParams(location.search);
    const wantCat = params.get('cat');
    if (wantCat && NAV_CATS.includes(wantCat)) {
      S.codexCat = wantCat;
      renderCodex();
    }
    const wantTab = params.get('tab');
    const tab = ['pool', 'builder', 'codex', 'rules'].includes(wantTab) ? wantTab : 'pool';
    switchTab(tab);
    syncNav(tab, S.codexCat);
  } catch (err) {
    $('loading').textContent = '数据加载失败：' + err.message + '（请通过 HTTP 服务或 GitHub Pages 打开，不要直接双击 file://）';
  }
}

init();

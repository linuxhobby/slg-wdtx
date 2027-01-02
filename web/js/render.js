/* 页面渲染 */
import { $, APT_KEY, CAMP_CLASS, CODEX_CATS, GRADE_CN, POSITIONS, RANK_CLASS, esc, fmtMeta, gradeTag, posLabel } from './constants.js';
import { S } from './state.js';
import { campOf, effectiveSelf, heroApt, isOwnedHero, isOwnedSkill, lordSelf, ownedHeroNames, ownedSkillNames } from './data.js';
import { checkPlan } from './validator.js';
import { armModal, heroModal, modal, skillModal } from './modals.js';

export function switchTab(tab) {
  S.tab = tab;
  document.querySelectorAll('.tab-btn').forEach((b) => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  ['pool', 'builder', 'codex'].forEach((t) => { $('tab-' + t).hidden = t !== tab; });
}

export function renderPoolStats() {
  const m = S.roster.meta, b = m.book_count || {};
  const stats = [
    [m.owned_hero_count, 'S 级武将'],
    [m.owned_skill_count, '可学战法'],
    [m.skill_grade_counts.S + ' / ' + m.skill_grade_counts.A, 'S / A 分布'],
    [Object.values(b).reduce((a, c) => a + c, 0), '本兵书'],
  ];
  $('poolStats').innerHTML = stats.map(([v, k]) =>
    `<div class="stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('');
  $('poolBadge').textContent = `当前卡池 ${m.owned_hero_count} 将 · ${m.owned_skill_count} 战法 · ${m.cap} 御`;
  const gc0 = m.skill_grade_counts || {};
  $('footerMeta').textContent =
    (m.server ? `服务器：${m.server}　｜　` : '') +
    `卡池：${m.owned_hero_count} 将 / ${m.owned_skill_count} 战法（S ${gc0.S ?? 0} · A ${gc0.A ?? 0}）　｜　` +
    `收集时间：${m.collected_at || m.batch_date}`;
  const collected = m.collected_at || m.batch_date;
  const adds = (m.additions || []).map((a) => {
    const items = (a.items || []).map(esc).join('、');
    return a.date === collected ? items : `${esc(a.date)} 追加 ${items}`;
  }).join('；');
  $('poolNotice').innerHTML =
    (m.server ? `<b>服务器</b>：${esc(m.server)}　｜　` : '') +
    `<b>收集时间</b>：${esc(collected)}` + (adds ? `　｜　<b>追加</b>：${adds}` : '');
  const tl = m.timeline || [];
  $('poolTimeline').innerHTML = tl.length
    ? `<h4>收集时间轴</h4>` + tl.map((e) =>
        `<div class="tl-item"><div class="tl-date">${esc(e.date)}</div>` +
        `<div class="tl-body"><div class="tl-title">${esc(e.title || '')}</div>` +
        (e.items || []).map((x) => `<div class="tl-line">${esc(x)}</div>`).join('') +
        `</div></div>`).join('')
    : '';
}

function ownedMeta(name) {
  const e = (S.roster.owned_heroes.find((x) => x.name === name) ||
    S.roster.owned_skills.find((x) => x.name === name) || {});
  return e;
}

function heroMetaLine(name) {
  const e = ownedMeta(name);
  const src = e.source ? esc(e.source) : '未知';
  const date = e.acquired_at ? `获得日期 ${esc(e.acquired_at)}` : '获得日期待补录';
  return `<div class="hero-src">来源：${src} · ${date}</div>`;
}

export function renderHeroes() {
  const q = $('heroSearch').value.trim().toLowerCase();
  const list = S.roster.owned_heroes
    .map((x) => S.H.get(x.name))
    .filter(Boolean)
    .filter((h) => S.camp === '全部' || (S.camp === '主' ? h.country === '群' && h.unit_cost === 3 : h.country === S.camp))
    .filter((h) => !q || h.name.toLowerCase().includes(q) ||
      (h.selfskill && h.selfskill.name.toLowerCase().includes(q)) ||
      (lordSelf(h.name) || '').toLowerCase().includes(q));
  $('heroCount').textContent = `(${list.length} / ${S.roster.owned_heroes.length})`;
  $('heroGrid').innerHTML = list.map((h) => {
    const aptMap = heroApt(h.name);
    const camp = campOf(h);
    return `
    <div class="hero-card" data-hero="${esc(h.name)}">
      <div class="hero-top">
        <div class="hero-avatar ${CAMP_CLASS[camp] || 'camp-qun'}" title="阵营：${esc(camp)}">${esc(camp)}</div>
        <div>
          <div class="hero-name">${esc(h.name)} <span class="tag cost">${h.unit_cost}御</span><span class="tag cost self-tag" title="${lordSelf(h.name) ? '当前专长' : '自带战法'}">${esc(effectiveSelf(h.name).name)}</span><span class="tag owned">已拥有</span></div>
          <div class="hero-sub">${esc((h.archetype || []).join(' · '))}</div>
        </div>
      </div>
      ${heroMetaLine(h.name)}
      <div class="apt-row">${Object.keys(APT_KEY).map((k) =>
        `<div class="apt ${RANK_CLASS[aptMap[k]]}">${k}<small>${aptMap[k]}</small></div>`).join('')}</div>
      <button class="hero-add" data-add="${esc(h.name)}">加入配队 →</button>
    </div>`;
  }).join('');
}

export function renderSkills() {
  const q = $('skillSearch').value.trim().toLowerCase();
  const list = S.roster.owned_skills
    .map((x) => S.SK.get(x.name))
    .filter(Boolean)
    .filter((s) => S.skillType === '全部' || s.type === S.skillType)
    .filter((s) => !q || (s.name + ' ' + s.type + ' ' + (s.effect || []).join(' ') + ' ' + s.info)
      .toLowerCase().includes(q));
  const sList = list.filter((s) => s.quality === 'S');
  const aList = list.filter((s) => s.quality === 'A');
  const card = (s) => `
    <div class="skill-card q-${esc(s.quality)}" data-skill="${esc(s.name)}">
      <div class="row"><span class="name">${esc(s.name)}</span>${gradeTag(s.quality)}</div>
      <div class="meta">${esc(fmtMeta(s))}</div>
      <div class="meta">${esc((s.effect || []).join(' / '))}</div>
    </div>`;
  $('skillCount').textContent = `(${list.length} / ${S.roster.owned_skills.length})`;
  const gc = S.roster.meta.skill_grade_counts || {};
  $('skillCountS').textContent = `(${sList.length} / ${gc.S ?? 0})`;
  $('skillCountA').textContent = `(${aList.length} / ${gc.A ?? 0})`;
  $('skillGridS').innerHTML = sList.map(card).join('') || '<p class="muted">无匹配 S 级战法</p>';
  $('skillGridA').innerHTML = aList.map(card).join('') || '<p class="muted">无匹配 A 级战法</p>';
}

export function renderBuilder() {
  const ownedH = ownedHeroNames();
  const ownedS = ownedSkillNames();
  const ownedHSet = new Set(ownedH);
  const ownedSSet = new Set(ownedS);
  const heroNames = ownedH.concat(S.game.heroes.map((x) => x.name).filter((n) => !ownedHSet.has(n)));
  const learnable = S.game.skills.filter((x) => !x.self).map((x) => x.name);
  const skillNames = ownedS.concat(learnable.filter((n) => !ownedSSet.has(n)));
  const check = checkPlan();
  const panel = $('builderPanel');
  const picked = S.slots.filter((m) => m.hero).map((m) => m.hero);
  const done = picked.length === 3;
  const slotCn = ['一', '二', '三'];

  const cardsHtml = S.slots.map((slot, i) => {
    const h = slot.hero ? S.H.get(slot.hero) : null;
    const apt = h ? heroApt(h.name) : null;
    const es = h ? effectiveSelf(h.name) : null;
    const arm = slot.arm ? S.AR.get(slot.arm) : null;
    const armType = arm ? arm.type[0] : '';
    const arms = S.game.arms.filter((a) => !apt || RANK_CLASS[apt[a.type[0]]] !== 'r0');
    const usedElsewhere = new Set();
    const usedHeroesElsewhere = new Set();
    S.slots.forEach((sl, j) => {
      if (j !== i) {
        if (sl.hero) usedHeroesElsewhere.add(sl.hero);
        sl.skills.forEach((x) => { if (x) usedElsewhere.add(x); });
      }
    });
    const skillOpts = (val) => `<option value="">— 未选择 —</option>` + skillNames.map((sn) => {
      const sk = S.SK.get(sn);
      const taken = usedElsewhere.has(sn) && sn !== val;
      const own = ownedSSet.has(sn) ? '（已拥有）' : '';
      return `<option value="${esc(sn)}"${sn === val ? ' selected' : ''}${taken ? ' disabled' : ''}>${esc(sn)} ${esc(sk ? fmtMeta(sk) : '')}${own}${taken ? '（他位已选）' : ''}</option>`;
    }).join('');
    const camp = h ? campOf(h) : '';
    const av = h ? (h.art || h.icon || h.avatar || '') : '';
    const skTags = [];
    if (es) {
      skTags.push(`<span class="share-skill ${esc((es.quality || 'a').toLowerCase())}" title="${esc((lordSelf(h.name) ? '当前专长' : '自带战法') + ' · ' + fmtMeta(es))}"><b>${esc(es.quality || '—')}</b> ${esc(es.name)}</span>`);
    }
    slot.skills.forEach((sn) => {
      const sk = sn ? S.SK.get(sn) : null;
      if (sk) skTags.push(`<span class="share-skill ${esc((sk.quality || 'a').toLowerCase())}" title="${esc('可学战法 · ' + fmtMeta(sk))}"><b>${esc(sk.quality || '—')}</b> ${esc(sk.name)}</span>`);
    });
    if (!skTags.length) skTags.push('<span class="bld-skill-empty">尚未选择战法</span>');
    return `
      <div class="share-card bld-card">
        <div class="share-portrait">
          <span class="bld-slot-label">${esc(slotCn[i])}号位 · ${slot.role === '主' ? '主将' : '副将'}</span>
          ${h ? `<span class="share-cost"><small>御</small>${h.unit_cost}</span>` : ''}
          ${armType ? `<span class="share-arm-type">${esc(armType)}</span>` : ''}
          ${h ? `<img src="${esc(av)}" alt="${esc(h.name)}" loading="lazy">` : '<span class="bld-portrait-empty">未选武将</span>'}
          ${h ? `<div class="share-namebar"><span class="share-camp ${CAMP_CLASS[camp] || 'camp-qun'}">${esc(camp)}</span><b>${esc(h.name)}</b><span class="share-level">${esc(h.unit_cost)} 御</span></div>` : ''}
        </div>
        <div class="bld-fields">
          <label><span>武将</span><select class="bld-select" data-hero="${i}"><option value="">— 未选择 —</option>${heroNames.map((n) => {
            const x = S.H.get(n);
            const own = ownedHSet.has(n) ? '（已拥有）' : '';
            const takenHero = usedHeroesElsewhere.has(n) && n !== slot.hero;
            return `<option value="${esc(n)}"${n === slot.hero ? ' selected' : ''}${takenHero ? ' disabled' : ''}>${esc(n)} · ${x.unit_cost}御 · ${esc(x.country)}${own}${takenHero ? '（他位已选）' : ''}</option>`;
          }).join('')}</select></label>
          <div class="bld-row2">
            <label><span>身份</span><select class="bld-select" data-role="${i}"><option value="主"${slot.role === '主' ? ' selected' : ''}>主将</option><option value="副"${slot.role === '副' ? ' selected' : ''}>副将</option></select></label>
            <label><span>站位</span><select class="bld-select" data-pos="${i}">${POSITIONS.map((p) => `<option value="${p}"${p === slot.pos ? ' selected' : ''}>${posLabel(p)}</option>`).join('')}</select></label>
          </div>
          <label><span>兵种卡</span><select class="bld-select" data-arm="${i}"><option value="">— 未选择 —</option>${arms.map((a) => {
            const rank = apt ? apt[a.type[0]] : '';
            return `<option value="${esc(a.name)}"${a.name === slot.arm ? ' selected' : ''}>${esc(a.name)}（${esc(a.type)}${a.quality}阶${rank ? ' · ' + rank : ''}）</option>`;
          }).join('')}</select></label>
        </div>
        <div class="share-arm-row bld-armrow">
          <span class="share-arm-name ${arm ? 'arm-' + arm.quality : 'bld-arm-none'}">${esc(arm ? arm.name : '兵种卡未选')}</span>
          <span class="share-arm-stat">${arm ? `射${esc(arm.attribute[2])} 移${esc(arm.attribute[4])}` : ''}</span>
        </div>
        <div class="share-skills">${skTags.join('')}</div>
        <div class="bld-fields bld-skill-fields">
          <label><span>可学①</span><select class="bld-select" data-skill="${i}-0">${skillOpts(slot.skills[0])}</select></label>
          <label><span>可学②</span><select class="bld-select" data-skill="${i}-1">${skillOpts(slot.skills[1])}</select></label>
        </div>
      </div>`;
  }).join('');

  const boardOrder = ['行3后', '行3前', '行2后', '行2前', '行1后', '行1前'];
  const hex = boardOrder.map((p) => {
    const idx = S.slots.findIndex((s) => s.pos === p && s.hero);
    if (idx >= 0) {
      const sl = S.slots[idx];
      return `<div class="hex occupied"><div class="hex-in"><b>${esc(sl.hero)}</b><small>${sl.role === '主' ? '主' : '副'} · ${esc(posLabel(p))}</small></div></div>`;
    }
    return `<div class="hex empty"><div class="hex-in">${esc(posLabel(p))}</div></div>`;
  }).join('');

  const bondInfo = check.info.filter((x) => x.startsWith('缘分成立') || x.includes('齐心'));
  const notes = [];
  notes.push(`<p><b>队员</b>：${picked.length ? esc(picked.join('、')) : '尚未选择'}（${check.total} / ${check.cap} 御）</p>`);
  notes.push(bondInfo.length
    ? bondInfo.slice(0, 3).map((x) => `<p><b>加成</b>：${esc(x)}</p>`).join('')
    : '<p><b>缘分 / 齐心</b>：选齐三人后自动提示成立的缘分与同阵营齐心。</p>');
  const stateText = !done ? `已选 ${picked.length}/3 人`
    : (check.errors.length ? `${check.errors.length} 项待修正` : '校验通过');
  const bondHit = (check.info.find((x) => x.startsWith('缘分成立：')) || '').match(/^缘分成立：([^（]+)/);
  const teamSub = done ? ((bondHit && bondHit[1]) ? `${bondHit[1]} · 三人齐备` : '三人齐备') : `已选 ${picked.length}/3 人`;
  const hasError = done && check.errors.length > 0;
  panel.innerHTML = `
    <div class="share-panel bld-share${hasError ? ' bld-has-error' : ''}">
      <div class="share-header">
        <div class="share-header-left">
          <span class="share-badge">配将台</span>
          <div>
            <h4 class="share-team-name">我的配队 <span>${esc(teamSub)}</span></h4>
            <p class="share-team-kicker">在卡片内选择武将与战法，头像、兵种、战法标签与站位板实时更新（与「推荐配队」同一版式）。</p>
          </div>
        </div>
        <span class="share-score">${check.total} / ${check.cap} 御 · ${esc(stateText)}</span>
      </div>
      <div class="share-body">
        <div class="share-cards">${cardsHtml}</div>
        <aside class="share-board">
          <div class="board-head"><span>阵型</span><small>6 格部署 · 上3下1</small></div>
          <div class="hex-grid">${hex}</div>
          <div class="board-notes">${notes.join('')}<p><b>校验</b>：${hasError ? '✕ ' + check.errors.length + ' 项错误' : done ? '✓ errors 0' : '选齐三人后自动校验'}${check.warnings.length ? ` · ${check.warnings.length} 项提醒` : ''}</p></div>
        </aside>
      </div>
    </div>`;
  renderCheck(check);
}

export function renderCheck(result = checkPlan()) {
  const r = result;
  $('costMeter').textContent = `${r.total} / ${r.cap} 御`;
  $('costMeter').style.color = r.total > r.cap ? 'var(--red)' : 'var(--gold)';
  const lines = [];
  if (r.ok) lines.push('<div class="check-line ok">✓ 规则校验通过（errors 0）；兵种加成 5%/10%/20% 与站位覆盖均为社区经验口径，官方未公布公式。</div>');
  r.errors.forEach((e) => lines.push(`<div class="check-line error">✕ ${esc(e)}</div>`));
  r.warnings.forEach((w) => lines.push(`<div class="check-line warn">! ${esc(w)}</div>`));
  r.info.forEach((x) => lines.push(`<div class="check-line info">· ${esc(x)}</div>`));
  $('checkResult').innerHTML = lines.join('');

  const items = [];
  S.slots.forEach((m, i) => {
    const h = m.hero ? S.H.get(m.hero) : null;
    const es = h ? effectiveSelf(h.name) : null;
    if (es) {
      items.push(`<div class="detail-item"><b>${esc(h.name)} · ${lordSelf(h.name) ? '当前专长' : '自带'} ${esc(es.name)}</b> ${esc(fmtMeta(es))}<br><span class="muted">${esc(es.info)}</span></div>`);
    }
    m.skills.filter(Boolean).forEach((sn) => {
      const sk = S.SK.get(sn);
      if (sk) items.push(`<div class="detail-item"><b>${i + 1}号位 · ${esc(sk.name)}</b> ${esc(fmtMeta(sk))}<br><span class="muted">${esc(sk.info)}</span></div>`);
    });
  });
  $('builderDetail').innerHTML = items.length ? items.join('') : '选择武将与战法后，这里展示官方元数据与原文。';
}

function buildCodexRows() {
  const q = $('codexSearch').value.trim().toLowerCase();
  switch (S.codexCat) {
    case 'heroes':
      return S.game.heroes.filter((x) => !q || (x.name + x.country + (x.selfskill ? x.selfskill.name : '')).toLowerCase().includes(q))
        .map((x) => ({ name: x.name, img: x.icon || '', avatar: x.art || x.avatar || x.icon || '', camp: x.country, cost: x.unit_cost, tags: [x.country, x.unit_cost + '御'], desc: (lordSelf(x.name) ? '当前专长 ' : '') + (effectiveSelf(x.name) ? effectiveSelf(x.name).name : '—'), owned: isOwnedHero(x.name), fn: () => heroModal(x.name) }));
    case 'skills': {
      const list = S.game.skills.filter((x) => !q || (x.name + x.type + (x.effect || []).join('') + x.info).toLowerCase().includes(q));
      const lordOrder = new Map(S.game.lords.map((l, i) => [l.name, i]));
      const order = (x) => (x.self === '主公' ? (lordOrder.has(x.name) ? lordOrder.get(x.name) : 99) : 1000);
      list.sort((a, b) => order(a) - order(b));
      return list.map((x) => ({ name: x.name, img: x.img || '', quality: x.quality, special: x.self === '主公', tags: [x.quality, x.type, x.pr + '%'], desc: fmtMeta(x) + ' ' + x.info, metaLine: `${x.type} · ${x.pr}% · 射${x.attack_range} · ${x.aims}`, owned: isOwnedSkill(x.name), fn: () => skillModal(x.name) }));
    }
    case 'arms':
      return S.game.arms.filter((x) => !q || (x.name + x.type + (x.trait1_desc || '') + (x.trait2_desc || '')).toLowerCase().includes(q))
        .map((x) => ({ name: x.name, img: x.img || '', quality: x.quality, type: x.type, tags: [x.type, x.quality + '阶'], desc: [x.trait1_name, x.trait2_name].filter(Boolean).join(' · '), fn: () => armModal(x.name) }));
    case 'bonds':
      return S.game.bonds.filter((x) => !q || (x.name + x.info + x.members.join('')).toLowerCase().includes(q))
        .map((x) => ({ name: x.name, icons: x.member_icons || [], members: x.members, tags: [x.members.length + '人'], desc: x.info, fn: () => modal(esc(x.name), `<div class="info-text"><h4>成员</h4>${esc(x.members.join('、'))}</div><div class="info-text" style="margin-top:10px"><h4>效果原文</h4>${esc(x.info)}</div>`) }));
    case 'equip': {
      const list = S.game.equip.filter((x) => !q || (x.name + x.type + x.effect).toLowerCase().includes(q));
      const tOrder = { 武器: 0, 甲胄: 1, 宝物: 2 };
      list.sort((a, b) => (tOrder[a.type] ?? 9) - (tOrder[b.type] ?? 9));
      return list.map((x) => ({ name: x.name, type: x.type, tags: [x.type], effect: x.effect, maxValue: x.max_value, desc: x.effect + '（满值 ' + x.max_value + '）', fn: () => modal(esc(x.name), `<div class="kv-grid"><div class="kv"><span>类型</span><b>${esc(x.type)}</b></div><div class="kv"><span>满值</span><b>${esc(x.max_value)}</b></div></div><div class="info-text">${esc(x.effect)}</div>`) }));
    }
    case 'lords':
      return S.game.lords.filter((x) => !q || (x.name + x.country + (x.selfskill ? x.selfskill.name : '')).toLowerCase().includes(q))
        .map((x) => {
          const sk = x.selfskill || {};
          return { name: x.name, img: sk.img || '', camp: x.country, cost: x.unit_cost, tags: [x.country, x.unit_cost + '御'], desc: fmtMeta(sk) + ' ' + sk.info, metaLine: `专长战法 · ${sk.type || '—'} · ${sk.pr ?? '—'}% · 射${sk.attack_range ?? '—'} · ${sk.aims || '—'}`, fn: () => skillModal(sk.name || x.name) };
        });
    default:
      return [];
  }
}

export function renderCodex() {
  $('codexTabs').innerHTML = CODEX_CATS.map(([k, label]) =>
    `<button class="pill${S.codexCat === k ? ' active' : ''}" data-codex="${k}">${label} (${S.game.meta.counts[k]})</button>`).join('');
  const rows = buildCodexRows();
  rows.forEach((r, i) => { r._i = i; });
  const listEl = $('codexList');
  if (S.codexCat === 'heroes') {
    listEl.className = 'codex-list codex-grid';
    listEl.innerHTML = rows.length ? rows.map((r) => `
    <div class="codex-card is-hero" data-codex-idx="${r._i}">
      <div class="codex-card-portrait">
        ${r.avatar ? `<img src="${esc(r.avatar)}" alt="${esc(r.name)}" loading="lazy">` : `<span class="codex-card-noimg">${esc(r.name.slice(0, 1))}</span>`}
        <span class="codex-card-cost">${esc(r.cost)} 御</span>
        ${r.owned ? '<span class="codex-card-owned">已拥有</span>' : ''}
      </div>
      <div class="codex-card-body">
        <div class="codex-card-head"><b>${esc(r.name)}</b><span class="codex-card-skill" title="${esc(r.desc)}">${esc(r.desc)}</span><span class="tag">${esc(r.camp)}</span></div>
      </div>
    </div>`).join('') : '<p class="muted" style="padding:20px 0">无匹配条目</p>';
  } else if (S.codexCat === 'skills') {
    const gradeCls = { S: 's', A: 'a', B: 'b' };
    listEl.className = 'codex-list codex-grid';
    listEl.innerHTML = rows.length ? rows.map((r) => `
    <div class="codex-card is-skill" data-codex-idx="${r._i}">
      <div class="codex-card-portrait">
        ${r.img ? `<img src="${esc(r.img)}" alt="${esc(r.name)}" loading="lazy">` : `<span class="codex-card-noimg">${esc(r.name.slice(0, 1))}</span>`}
        <span class="codex-card-grade"><span class="tag ${gradeCls[r.quality] || 'a'}">${esc(r.quality)} ${esc(GRADE_CN[r.quality] || '')}</span>${r.special ? '<span class="tag special">专长</span>' : ''}</span>
        ${r.owned ? '<span class="codex-card-owned">已拥有</span>' : ''}
      </div>
      <div class="codex-card-body">
        <div class="codex-card-head skill-head"><b>${esc(r.name)}</b></div>
        <span class="codex-card-meta">${esc(r.metaLine)}</span>
      </div>
    </div>`).join('') : '<p class="muted" style="padding:20px 0">无匹配条目</p>';
  } else if (S.codexCat === 'lords') {
    listEl.className = 'codex-list codex-grid';
    listEl.innerHTML = rows.length ? rows.map((r) => `
    <div class="codex-card is-skill" data-codex-idx="${r._i}">
      <div class="codex-card-portrait">
        ${r.img ? `<img src="${esc(r.img)}" alt="${esc(r.name)}" loading="lazy">` : `<span class="codex-card-noimg">${esc(r.name.slice(0, 1))}</span>`}
        <span class="codex-card-grade"><span class="tag special">专长</span></span>
      </div>
      <div class="codex-card-body">
        <div class="codex-card-head"><b>${esc(r.name)}</b><span class="tag">${esc(r.camp)} · ${esc(r.cost)}御</span></div>
        <span class="codex-card-meta">${esc(r.metaLine)}</span>
      </div>
    </div>`).join('') : '<p class="muted" style="padding:20px 0">无匹配条目</p>';
  } else if (S.codexCat === 'arms') {
    const tierCls = { 1: 'b', 2: 'a', 3: 's' };
    listEl.className = 'codex-list codex-grid';
    listEl.innerHTML = rows.length ? rows.map((r) => `
    <div class="codex-card is-arm" data-codex-idx="${r._i}">
      <div class="codex-card-portrait">
        ${r.img ? `<img src="${esc(r.img)}" alt="${esc(r.name)}" loading="lazy">` : `<span class="codex-card-noimg">${esc(r.name.slice(0, 1))}</span>`}
        <span class="codex-card-grade"><span class="tag ${tierCls[r.quality] || 'a'}">${esc(r.quality)} 阶</span></span>
      </div>
      <div class="codex-card-body">
        <div class="codex-card-head"><b>${esc(r.name)}</b><span class="tag">${esc(r.type)}</span></div>
        <span class="codex-card-meta" title="${esc(r.desc)}">${esc(r.desc || '—')}</span>
      </div>
    </div>`).join('') : '<p class="muted" style="padding:20px 0">无匹配条目</p>';
  } else if (S.codexCat === 'bonds') {
    listEl.className = 'codex-list codex-grid';
    listEl.innerHTML = rows.length ? rows.map((r) => `
    <div class="codex-card is-bond" data-codex-idx="${r._i}">
      <div class="codex-card-portrait bond-portrait b-${Math.min(r.icons.length, 5)}">
        ${r.icons.length ? r.icons.map((u, i) => `<img src="${esc(u)}" alt="${esc(r.members[i] || '')}" loading="lazy">`).join('') : `<span class="codex-card-noimg">${esc(r.name.slice(0, 1))}</span>`}
        <span class="codex-card-grade"><span class="tag">${esc(r.members.length)} 人</span></span>
      </div>
      <div class="codex-card-body">
        <div class="codex-card-head"><b>${esc(r.name)}</b></div>
        <span class="codex-card-meta" title="${esc(r.members.join('、'))}">${esc(r.members.join('、'))}</span>
      </div>
    </div>`).join('') : '<p class="muted" style="padding:20px 0">无匹配条目</p>';
  } else if (S.codexCat === 'equip') {
    listEl.className = 'codex-list codex-grid';
    const hueOf = (i) => (rows.length > 1 ? 10 + (30 * i) / (rows.length - 1) : 25).toFixed(1);
    listEl.innerHTML = rows.length ? rows.map((r, i) => `
      <div class="codex-card is-equip equip-${({ 宝物: 'treasure', 武器: 'weapon', 甲胄: 'armor' })[r.type] || 'treasure'}" style="--eq-h:${hueOf(i)}" data-codex-idx="${r._i}">
      <div class="codex-card-portrait">
        <span class="codex-card-grade"><span class="tag equip-type">${esc(r.type)}</span></span>
        <div class="equip-cover">
          <span class="equip-name">${esc(r.name)}</span>
          <span class="equip-max"><em>满值</em>${esc(r.maxValue)}</span>
        </div>
      </div>
      <div class="codex-card-body">
        <span class="codex-card-effect" title="${esc(r.effect)}">${esc(r.effect)}</span>
      </div>
    </div>`).join('') : '<p class="muted" style="padding:20px 0">无匹配条目</p>';
  } else {
    listEl.className = 'codex-list';
    listEl.innerHTML = rows.length ? rows.map((r) => `
    <div class="codex-row" data-codex-idx="${r._i}">
      <div class="codex-left">
        ${r.img ? `<img class="codex-thumb" src="${esc(r.img)}" alt="" loading="lazy">` : ('img' in r ? `<span class="codex-thumb placeholder">${esc(r.name.slice(0, 1))}</span>` : '')}
        <div class="codex-main">
          <b>${esc(r.name)}</b>
          ${(r.tags || []).map((t) => (['S', 'A', 'B'].includes(t) ? gradeTag(t) : `<span class="tag">${esc(t)}</span>`)).join('')}
          ${r.owned ? '<span class="tag owned">已拥有</span>' : ''}
        </div>
      </div>
      <div class="codex-desc" title="${esc(r.desc)}">${esc(r.desc)}</div>
    </div>`).join('') : '<p class="muted" style="padding:20px 0">无匹配条目</p>';
  }
  listEl._rows = rows;
}

export function renderRules() {
  $('rulesGrid').innerHTML = `
    <div class="rule-card"><h3>兵种与站位（社区经验口径）</h3><ul>
      <li>兵种加成 <b>5% / 10% / 20%</b>、同阵营齐心最多 <b>+10%</b>、站位距离矩阵均为社区经验口径，<b>官方未公布公式</b>。</li>
      <li>档位由<b>兵种卡阶位</b>决定；适性（优/良/凡/无）只是准入条件。</li>
      <li>基础克制环：枪→骑、骑→盾、盾→弓、弓→枪；器械被所有兵种克制。3 阶卡上几乎不存在，实战以走格/追击体系为主。</li>
    </ul></div>
    <div class="rule-card"><h3>配队硬约束</h3><ul>
      <li>3 人编队、1 名主将、御值上限 <b>18</b>；同队与跨队可学战法 <b>1/1 唯一</b>。</li>
      <li>自带战法固定不可作为可学战法分配。</li>
      <li>兵书条件：<code>追击之书</code> 需三人皆骑兵；<code>兵势之书</code> 需三人兵种类型互不相同。</li>
    </ul></div>
  `;
}

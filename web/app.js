/* 王道天下 · 配将台 —— 纯静态前端，无外部依赖 */
(function () {
  'use strict';

  const APT_KEY = { '枪': 'spearman', '骑': 'cavalry', '盾': 'shield', '弓': 'archers', '器': 'mechanical' };
  const RANK_CLASS = { '优': 'r3', '良': 'r2', '凡': 'r1', '无': 'r0' };
  const POSITIONS = ['行1前', '行1后', '行2前', '行2后', '行3前', '行3后'];
  const CAMPS = ['全部', '主', '魏', '蜀', '吴', '群'];

  const S = {
    game: null, roster: null,
    H: new Map(), SK: new Map(), AR: new Map(),
    tab: 'pool', camp: '全部', grade: '全部', skillType: '全部',
    codexCat: 'heroes',
    slots: [
      { role: '主', hero: '', pos: '行1前', arm: '', skills: ['', ''] },
      { role: '副', hero: '', pos: '行2前', arm: '', skills: ['', ''] },
      { role: '副', hero: '', pos: '行3前', arm: '', skills: ['', ''] },
    ],
  };

  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtMeta = (s) => `(${s.type}·${s.pr}%·射${s.attack_range}·${s.aims})`;
  const gradeTag = (g) => `<span class="tag ${g === 'S' ? 's' : 'a'}">${esc(g)}</span>`;

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 2200);
  }

  function modal(title, body) {
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = body;
    $('modal').hidden = false;
  }
  function closeModal() { $('modal').hidden = true; }

  function skillModal(name) {
    const s = S.SK.get(name);
    if (!s) return;
    const owned = isOwnedSkill(name);
    modal(`${esc(s.name)} ${gradeTag(s.quality)}`, `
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
      <div class="info-text"><h4>官方原文（a→b 为满级区间）</h4>${esc(s.info)}</div>
    `);
  }

  function heroModal(name) {
    const h = S.H.get(name);
    if (!h) return;
    const owned = isOwnedHero(name);
    const lp = h.name === '男主公' ? S.roster.lord_profile : null;
    const aptMap = lp ? lp.aptitudes : h.apt;
    const apt = Object.keys(APT_KEY).map((k) =>
      `<div class="apt ${RANK_CLASS[aptMap[k]]}">${k}<small>${aptMap[k]}</small></div>`).join('');
    const stats = Object.entries(lp ? lp.attributes : h.stats).map(([k, v]) =>
      `<div class="kv"><span>${esc(k)}</span><b>${typeof v === 'object' ? v.value + '(+' + v.grow + ')' : v}</b></div>`).join('');
    modal(`${esc(h.name)} ${h.country} · ${h.unit_cost}御`, `
      <div class="kv-grid">
        <div class="kv"><span>阵营 / 御值</span><b>${esc(h.country)} · ${h.unit_cost} 御</b></div>
        <div class="kv"><span>品质 / 定位</span><b>${h.quality}星 · ${esc(h.archetype)}</b></div>
        <div class="kv"><span>射程 / 移动</span><b>${h.atk_range} / ${h.move_range}</b></div>
        <div class="kv"><span>账号卡池</span><b>${owned ? '已拥有' : '未拥有'}</b></div>
      </div>
      <div class="apt-row" style="margin-bottom:14px">${apt}</div>
      <div class="info-text" style="margin-bottom:12px"><h4>${lp ? '当前专长（基础自带：天命之人）' : '自带战法'}：${esc(effectiveSelf(h.name).name)}</h4>${
        fmtMeta(effectiveSelf(h.name)) + '\n' + esc(effectiveSelf(h.name).info)}</div>
      <div class="kv-grid">${stats}</div>
      ${h.name === '男主公' && S.roster.lord_profile ? (() => {
        const lp = S.roster.lord_profile;
        return `<div class="info-text" style="margin-top:12px"><h4>主公当前资料（用户截图 · 确定）</h4>` +
          `师承：${esc(lp.mentor)}　｜　当前专长：${esc(lp.current_specialty)}（${esc(lp.specialty_meta)}，${lp.specialty_cost} 御，10 专长可切换）<br>` +
          `专长效果（游戏内显示，1 级）：${esc(lp.specialty_effect_lv1)}</div>`;
      })() : ''}
    `);
  }

  const lordSelf = (name) => (name === '男主公' && S.roster.lord_profile
    ? S.roster.lord_profile.current_specialty : null);
  const effectiveSelf = (name) => {
    const h = S.H.get(name);
    const ls = lordSelf(name);
    if (ls) return S.SK.get(ls) || { name: ls, type: '主动', pr: 50, attack_range: 5, aims: '群体', info: S.roster.lord_profile.specialty_effect_lv1 };
    return h && h.selfskill ? h.selfskill : null;
  };
  const isOwnedHero = (name) => S.roster.owned_heroes.some((x) => x.name === name);
  const isOwnedSkill = (name) => S.roster.owned_skills.some((x) => x.name === name);
  const ownedHeroNames = () => S.roster.owned_heroes.map((x) => x.name);
  const ownedSkillNames = () => S.roster.owned_skills.map((x) => x.name);

  function renderPoolStats() {
    const m = S.roster.meta, b = m.book_count || {};
    const stats = [
      [m.owned_hero_count, 'S 级武将'],
      [m.owned_skill_count, '可学战法'],
      [m.skill_grade_counts.S + ' / ' + m.skill_grade_counts.A, 'S / A 分布'],
      [Object.values(b).reduce((a, c) => a + c, 0), '本兵书'],
    ];
    $('poolStats').innerHTML = stats.map(([v, k]) =>
      `<div class="stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('');
    $('poolBadge').textContent = `${m.owned_hero_count} 将 · ${m.owned_skills || m.owned_skill_count} 战法 · ${m.cap} 御`;
    const d = S.roster.diff_from_20261229;
    $('poolNotice').innerHTML =
      `<b>来源</b>：${esc(m.source)}　｜　<b>等级</b>：笔记未给武将/战法等级，均按未知处理。<br>` +
      `<b>较 2026-12-29 批次</b>：新增 ${d.added_heroes.length} 将 / ${d.added_skills.length} 战法，消失 ${d.removed_heroes.length} 将 / ${d.removed_skills.length} 战法` +
      `（按名称计，含「男主公→主公」记法变更；实际新增 10 名、消失 5 名武将）；` +
      `旧方案（v2 两队、南蛮三才阵等）已失效并归档。<br>` +
      `<b>口径校正</b>：${(m.user_confirmed || []).concat(m.discrepancies || []).map(esc).join('；')}`;
  }

  function renderHeroes() {
    const q = $('heroSearch').value.trim().toLowerCase();
    const list = S.roster.owned_heroes
      .map((x) => S.H.get(x.name))
      .filter(Boolean)
      .filter((h) => S.camp === '全部' || (S.camp === '主' ? h.country === '群' && h.unit_cost === 3 : h.country === S.camp))
      .filter((h) => !q || h.name.toLowerCase().includes(q) ||
        (h.selfskill && h.selfskill.name.toLowerCase().includes(q)) ||
        (lordSelf(h.name) || '').toLowerCase().includes(q));
    $('heroCount').textContent = `(${list.length} / ${S.roster.owned_heroes.length})`;
    $('heroGrid').innerHTML = list.map((h) => `
      <div class="hero-card" data-hero="${esc(h.name)}">
        <div class="hero-top">
          <div class="hero-avatar">${esc(h.name[0])}</div>
          <div>
            <div class="hero-name">${esc(h.name)} <span class="tag cost">${h.unit_cost}御</span></div>
            <div class="hero-sub">${esc(h.country)} · ${esc(h.archetype)}</div>
          </div>
        </div>
        <div class="self-skill">${lordSelf(h.name) ? '当前专长' : '自带'} <b>${esc(effectiveSelf(h.name).name)}</b>${lordSelf(h.name) ? ' · 师承赵云' : ''}</div>
        <div class="apt-row">${Object.keys(APT_KEY).map((k) =>
          `<div class="apt ${RANK_CLASS[h.apt[k]]}">${k}<small>${h.apt[k]}</small></div>`).join('')}</div>
        <button class="hero-add" data-add="${esc(h.name)}">加入配队 →</button>
      </div>
    `).join('');
  }

  function renderSkills() {
    const q = $('skillSearch').value.trim().toLowerCase();
    const list = S.roster.owned_skills
      .map((x) => S.SK.get(x.name))
      .filter(Boolean)
      .filter((s) => S.grade === '全部' || s.quality === S.grade)
      .filter((s) => S.skillType === '全部' || s.type === S.skillType)
      .filter((s) => !q || (s.name + ' ' + s.type + ' ' + (s.effect || []).join(' ') + ' ' + s.info)
        .toLowerCase().includes(q));
    $('skillCount').textContent = `(${list.length} / ${S.roster.owned_skills.length})`;
    $('skillGrid').innerHTML = list.map((s) => `
      <div class="skill-card" data-skill="${esc(s.name)}">
        <div class="row"><span class="name">${esc(s.name)}</span>${gradeTag(s.quality)}</div>
        <div class="meta">${esc(fmtMeta(s))}</div>
        <div class="meta">${esc((s.effect || []).join(' / '))}</div>
      </div>
    `).join('');
  }

  function renderBuilder() {
    const ownedH = ownedHeroNames();
    const allSkills = ownedSkillNames();
    $('slots').innerHTML = S.slots.map((slot, i) => {
      const h = slot.hero ? S.H.get(slot.hero) : null;
      const arms = S.game.arms.filter((a) => {
        if (!h) return true;
        return RANK_CLASS[h.apt[a.type[0]]] !== 'r0';
      });
      const usedElsewhere = new Set();
      S.slots.forEach((sl, j) => { if (j !== i) sl.skills.forEach((x) => x && usedElsewhere.add(x)); });
      const skillOpts = (val) => `<option value="">— 未选择 —</option>` + allSkills.map((sn) => {
        const sk = S.SK.get(sn);
        const dis = usedElsewhere.has(sn) && sn !== val ? ' disabled' : '';
        const suffix = usedElsewhere.has(sn) && sn !== val ? '（他位已选）' : '';
        return `<option value="${esc(sn)}"${sn === val ? ' selected' : ''}${dis}>${esc(sn)} ${esc(sk ? fmtMeta(sk) : '')}${suffix}</option>`;
      }).join('');
      return `
        <div class="slot">
          <div class="slot-head">
            <h3>${i === 0 ? '一' : i === 1 ? '二' : '三'}号位</h3>
            <label>身份 <select data-role="${i}">
              <option value="主"${slot.role === '主' ? ' selected' : ''}>主将</option>
              <option value="副"${slot.role === '副' ? ' selected' : ''}>副将</option>
            </select></label>
          </div>
          <div class="field"><label>武将（${esc(h ? h.country + ' · ' + h.unit_cost + '御' : '从当前卡池选择')}）</label>
            <select data-hero="${i}"><option value="">— 未选择 —</option>${ownedH.map((n) => {
              const x = S.H.get(n);
              return `<option value="${esc(n)}"${n === slot.hero ? ' selected' : ''}>${esc(n)} · ${x.unit_cost}御 · ${esc(x.country)}</option>`;
            }).join('')}</select>
          </div>
          <div class="field"><label>站位（社区经验口径）</label>
            <select data-pos="${i}">${POSITIONS.map((p) =>
              `<option value="${p}"${p === slot.pos ? ' selected' : ''}>${p}</option>`).join('')}</select>
          </div>
          <div class="field"><label>兵种卡${h ? '（仅列适性准入：良/优）' : ''}</label>
            <select data-arm="${i}"><option value="">— 未选择 —</option>${arms.map((a) => {
              const rank = h ? h.apt[a.type[0]] : '';
              return `<option value="${esc(a.name)}"${a.name === slot.arm ? ' selected' : ''}>${esc(a.name)}（${esc(a.type)}${a.quality}阶${rank ? ' · ' + rank : ''}）</option>`;
            }).join('')}</select>
          </div>
          <div class="field"><label>可学战法 ①</label><select data-skill="${i}-0">${skillOpts(slot.skills[0])}</select></div>
          <div class="field"><label>可学战法 ②</label><select data-skill="${i}-1">${skillOpts(slot.skills[1])}</select></div>
          <div class="self-box">${h && lordSelf(h.name) ? '当前专长（可切换）' : '自带（不可替换）'}：<b>${esc(h ? effectiveSelf(h.name).name : '—')}</b></div>
        </div>`;
    }).join('');
    renderCheck();
  }

  function checkPlan() {
    const errors = [], info = [], warnings = [];
    const cap = S.roster.meta.cap;
    const members = S.slots;
    const total = members.reduce((sum, m) => sum + (m.hero && S.H.get(m.hero) ? S.H.get(m.hero).unit_cost : 0), 0);
    if (members.filter((m) => m.role === '主').length !== 1) errors.push('主将数量 ≠ 1');
    if (total > cap) errors.push(`御值 ${total} > 上限 ${cap}`);
    info.push(`御值 ${total}/${cap}`);

    const used = new Map();
    const armKinds = members.map((m) => m.arm && S.AR.get(m.arm) ? S.AR.get(m.arm).type[0] : null);
    const allBooks = [];

    members.forEach((m, i) => {
      const label = `${i + 1}号位`;
      const h = m.hero ? S.H.get(m.hero) : null;
      const a = m.arm ? S.AR.get(m.arm) : null;
      if (!h) { errors.push(`${label} 尚未选择武将`); return; }
      if (!isOwnedHero(h.name)) errors.push(`${label} 武将不在卡池：${h.name}`);
      if (a) {
        const need = a.quality === 3 ? '优' : '良';
        const rank = { '无': 0, '凡': 1, '良': 2, '优': 3 }[h.apt[a.type[0]]];
        if (rank < { '无': 0, '凡': 1, '良': 2, '优': 3 }[need]) {
          errors.push(`${label} ${h.name} 带 ${a.name}（${a.quality}阶需${need}）但适性为${h.apt[a.type[0]]}`);
        }
      } else {
        warnings.push(`${label} 未选择兵种卡`);
      }
      const sl = m.skills.filter(Boolean);
      sl.forEach((sn) => {
        const sk = S.SK.get(sn);
        if (!sk) { errors.push(`${label} 战法不存在：${sn}`); return; }
        if (sk.self) errors.push(`${label} ${sn} 是 ${sk.self} 的自带战法，不可学习`);
        if (!isOwnedSkill(sn)) errors.push(`${label} 战法不在卡池：${sn}`);
        if (used.has(sn)) errors.push(`战法重复：${sn}（${used.get(sn)} 与 ${label}）`);
        else used.set(sn, label);
        if (sk.type === '兵书') allBooks.push({ name: sn, pos: i });
      });

      const es = effectiveSelf(h.name);
      const names = sl.concat(es ? [es.name] : []);
      const maxr = Math.max(0, ...names.map((n) => S.SK.get(n) ? S.SK.get(n).attack_range : 0));
      const cover = (S.game.posTable[m.pos] || []).filter((d) => d <= maxr).length;
      info.push(`${h.name} ${m.pos} 最大战法射程 ${maxr}，覆盖敌位 ${cover}/6`);
    });

    allBooks.forEach(({ name, pos }) => {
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

  function renderCheck() {
    const r = checkPlan();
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

  function addHeroToSlot(name) {
    let idx = S.slots.findIndex((m) => !m.hero);
    if (idx < 0) idx = 0;
    S.slots[idx].hero = name;
    const h = S.H.get(name);
    if (h) {
      S.slots[idx].arm = '';
      const eligible = S.game.arms.filter((a) => h.apt[a.type[0]] !== '无');
      const best = eligible.find((a) => a.quality === 3) || eligible[0];
      if (best) S.slots[idx].arm = best.name;
    }
    switchTab('builder');
    renderBuilder();
    toast(`已将 ${name} 加入 ${idx + 1}号位`);
  }

  function exportPlan() {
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

  function copySummary() {
    const r = checkPlan();
    const lines = [`御值 ${r.total}/${r.cap}，errors ${r.errors.length}`];
    S.slots.forEach((m, i) => {
      const h = m.hero ? S.H.get(m.hero) : null;
      if (!h) return;
      const es = effectiveSelf(h.name);
      lines.push(`${i + 1}号位 ${m.role}｜${h.name}（${h.country} ${h.unit_cost}御）${m.pos} ${m.arm || '未选兵种'}｜${lordSelf(h.name) ? '当前专长' : '自带'} ${es ? es.name : '—'}｜可学 ${m.skills.filter(Boolean).join('、') || '—'}`);
    });
    r.errors.forEach((e) => lines.push('✕ ' + e));
    r.info.forEach((x) => lines.push('· ' + x));
    const text = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast('摘要已复制到剪贴板'), () => toast('复制失败，请手动选中'));
    } else toast('当前浏览器不支持剪贴板 API');
  }

  const CODEX_CATS = [
    ['heroes', '武将'], ['skills', '战法'], ['arms', '兵种'],
    ['bonds', '缘分'], ['equip', '装备特技'], ['lords', '主公专长'],
  ];

  function renderCodex() {
    $('codexTabs').innerHTML = CODEX_CATS.map(([k, label]) =>
      `<button class="pill${S.codexCat === k ? ' active' : ''}" data-codex="${k}">${label} (${S.game.meta.counts[k]})</button>`).join('');
    const q = $('codexSearch').value.trim().toLowerCase();
    const cat = S.codexCat;
    let rows = [];
    if (cat === 'heroes') {
      rows = S.game.heroes.filter((x) => !q || (x.name + x.country + (x.selfskill ? x.selfskill.name : '')).toLowerCase().includes(q))
        .map((x) => ({ name: x.name, tags: [x.country, x.unit_cost + '御'], desc: (lordSelf(x.name) ? '当前专长 ' : '自带 ') + (effectiveSelf(x.name) ? effectiveSelf(x.name).name : '—'), owned: isOwnedHero(x.name), fn: () => heroModal(x.name) }));
    } else if (cat === 'skills') {
      rows = S.game.skills.filter((x) => !q || (x.name + x.type + (x.effect || []).join('') + x.info).toLowerCase().includes(q))
        .map((x) => ({ name: x.name, tags: [x.quality, x.type, x.pr + '%'], desc: fmtMeta(x) + ' ' + x.info, owned: isOwnedSkill(x.name), fn: () => skillModal(x.name) }));
    } else if (cat === 'arms') {
      rows = S.game.arms.filter((x) => !q || (x.name + x.type + (x.trait1_desc || '') + (x.trait2_desc || '')).toLowerCase().includes(q))
        .map((x) => ({ name: x.name, tags: [x.type, x.quality + '阶'], desc: [x.trait1_name, x.trait2_name].filter(Boolean).join(' · '), fn: () => armModal(x.name) }));
    } else if (cat === 'bonds') {
      rows = S.game.bonds.filter((x) => !q || (x.name + x.info + x.members.join('')).toLowerCase().includes(q))
        .map((x) => ({ name: x.name, tags: [x.members.length + '人'], desc: x.info, fn: () => modal(esc(x.name), `<div class="info-text"><h4>成员</h4>${esc(x.members.join('、'))}</div><div class="info-text" style="margin-top:10px"><h4>效果原文</h4>${esc(x.info)}</div>`) }));
    } else if (cat === 'equip') {
      rows = S.game.equip.filter((x) => !q || (x.name + x.type + x.effect).toLowerCase().includes(q))
        .map((x) => ({ name: x.name, tags: [x.type], desc: x.effect + '（满值 ' + x.max_value + '）', fn: () => modal(esc(x.name), `<div class="kv-grid"><div class="kv"><span>类型</span><b>${esc(x.type)}</b></div><div class="kv"><span>满值</span><b>${esc(x.max_value)}</b></div></div><div class="info-text">${esc(x.effect)}</div>`) }));
    } else if (cat === 'lords') {
      rows = S.game.lords.filter((x) => !q || (x.name + x.country + (x.selfskill ? x.selfskill.name : '')).toLowerCase().includes(q))
        .map((x) => ({ name: x.name, tags: [x.country, x.unit_cost + '御'], desc: '自带 ' + (x.selfskill ? x.selfskill.name : '—'), fn: () => heroModal(x.name) }));
    }
    rows.forEach((r, i) => { r._i = i; });
    $('codexList').innerHTML = rows.length ? rows.map((r) => `
      <div class="codex-row" data-codex-idx="${r._i}">
        <div class="codex-main">
          <b>${esc(r.name)}</b>
          ${(r.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
          ${r.owned ? '<span class="tag owned">已拥有</span>' : ''}
        </div>
        <div class="codex-desc" title="${esc(r.desc)}">${esc(r.desc)}</div>
      </div>`).join('') : '<p class="muted" style="padding:20px 0">无匹配条目</p>';
    $('codexList')._rows = rows;
  }

  function armModal(name) {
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

  function renderRules() {
    $('rulesGrid').innerHTML = `
      <div class="rule-card"><h3>数据口径（铁律）</h3><ul>
        <li>武将、战法、缘分、兵种、装备特技名称与数值全部来自本包 <code>data/raw/*.json</code>，禁止凭记忆补写。</li>
        <li>官方 <code>a→b</code> 不得只写上限，不得编造 1–10 级分档。</li>
        <li>四档可信度：<code>确定 / 高概率 / 待验证 / 不可验证</code>。</li>
        <li>不给模拟胜率；未指定对手时不称「唯一最强」。</li>
      </ul></div>
      <div class="rule-card"><h3>兵种与站位（社区经验口径）</h3><ul>
        <li>兵种加成 <b>5% / 10% / 20%</b>、同阵营齐心最多 <b>+10%</b>、站位距离矩阵均为社区经验口径，<b>官方未公布公式</b>。</li>
        <li>档位由<b>兵种卡阶位</b>决定；适性（优/良/凡/无）只是准入条件。</li>
        <li>基础克制环：枪→骑、骑→盾、盾→弓、弓→枪；器械被所有兵种克制。3 阶卡上几乎不存在，实战以走格/追击体系为主。</li>
      </ul></div>
      <div class="rule-card"><h3>配队硬约束</h3><ul>
        <li>3 人编队、1 名主将、御值上限 <b>18</b>；同队与跨队可学战法 <b>1/1 唯一</b>。</li>
        <li>自带战法固定不可作为可学战法分配。</li>
        <li>兵书条件：<code>追击之书</code> 需三人皆骑兵；<code>兵势之书</code> 需三人兵种类型互不相同。</li>
        <li>输出前必须双校验：<code>python tools/query.py check plan.json</code> → errors 0；<code>python tools/verify_output.py 输出.md</code> → ERROR 0。</li>
      </ul></div>
      <div class="rule-card"><h3>本地刷新与部署</h3><ul>
        <li>数据更新后运行 <code>python tools/build_web_data.py</code> 重建 <code>web/data/*.json</code>。</li>
        <li>完整性自检：<code>python smoke_test.py</code>。</li>
        <li>本页为纯静态站点，可直接部署到 GitHub Pages（仓库 <code>Settings → Pages</code> 选 <code>/web</code> 或启用内置 Actions 工作流）。</li>
        <li><b>隐私提示</b>：若仓库公开，当前账号卡池与差异记录将随网页公开；介意请使用私有仓库或仅部署官方图鉴数据。</li>
      </ul></div>
    `;
  }

  function switchTab(tab) {
    S.tab = tab;
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    ['pool', 'builder', 'codex', 'rules'].forEach((t) => { $('tab-' + t).hidden = t !== tab; });
  }

  function bind() {
    document.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

    $('campPills').innerHTML = CAMPS.map((c) => `<button class="pill${c === '全部' ? ' active' : ''}" data-camp="${c}">${c}</button>`).join('');
    $('gradePills').innerHTML = ['全部', 'S', 'A'].map((g) => `<button class="pill${g === '全部' ? ' active' : ''}" data-grade="${g}">${g}</button>`).join('');
    const types = ['全部'].concat(Array.from(new Set(S.roster.owned_skills.map((n) => S.SK.get(n) && S.SK.get(n).type).filter(Boolean))));
    $('typePills').innerHTML = types.map((t) => `<button class="pill${t === '全部' ? ' active' : ''}" data-stype="${t}">${t}</button>`).join('');

    $('campPills').addEventListener('click', (e) => {
      const b = e.target.closest('[data-camp]'); if (!b) return;
      S.camp = b.dataset.camp;
      $('campPills').querySelectorAll('.pill').forEach((x) => x.classList.toggle('active', x === b));
      renderHeroes();
    });
    $('gradePills').addEventListener('click', (e) => {
      const b = e.target.closest('[data-grade]'); if (!b) return;
      S.grade = b.dataset.grade;
      $('gradePills').querySelectorAll('.pill').forEach((x) => x.classList.toggle('active', x === b));
      renderSkills();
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
    $('skillGrid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-skill]');
      if (card) skillModal(card.dataset.skill);
    });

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
      S.slots = [
        { role: '主', hero: '', pos: '行1前', arm: '', skills: ['', ''] },
        { role: '副', hero: '', pos: '行2前', arm: '', skills: ['', ''] },
        { role: '副', hero: '', pos: '行3前', arm: '', skills: ['', ''] },
      ];
      renderBuilder();
    });
    $('btnCopy').addEventListener('click', copySummary);
    $('btnExport').addEventListener('click', exportPlan);
  }

  async function init() {
    try {
      const [g, r] = await Promise.all([
        fetch('./data/game.json').then((x) => x.json()),
        fetch('./data/roster.json').then((x) => x.json()),
      ]);
      S.game = g; S.roster = r;
      g.heroes.forEach((h) => S.H.set(h.name, h));
      g.skills.forEach((s) => S.SK.set(s.name, s));
      g.arms.forEach((a) => S.AR.set(a.name, a));
      $('loading').remove();
      renderPoolStats(); bind();
      renderHeroes(); renderSkills(); renderBuilder(); renderCodex(); renderRules();
      switchTab('pool');
    } catch (err) {
      $('loading').textContent = '数据加载失败：' + err.message + '（请通过 HTTP 服务或 GitHub Pages 打开，不要直接双击 file://）';
    }
  }

  init();
})();

/* 常量与通用 DOM / 文本工具 */
export const APT_KEY = { '枪': 'spearman', '骑': 'cavalry', '盾': 'shield', '弓': 'archers', '器': 'mechanical' };
export const RANK_CLASS = { '优': 'r3', '良': 'r2', '凡': 'r1', '无': 'r0' };
export const RANK_VALUE = { '无': 0, '凡': 1, '良': 2, '优': 3 };
export const POSITIONS = ['行1前', '行1后', '行2前', '行2后', '行3前', '行3后'];
export const posLabel = (p) => String(p || '').replace(/^行(\d)([前后])$/, '$2$1');
export const CAMPS = ['全部', '主', '魏', '蜀', '吴', '群'];
export const CAMP_CLASS = { '魏': 'camp-wei', '蜀': 'camp-shu', '吴': 'camp-wu', '群': 'camp-qun', '主': 'camp-zhu' };
export const CODEX_CATS = [
  ['heroes', '武将'], ['skills', '战法'], ['lords', '主公专长'],
  ['bonds', '缘分'], ['equip', '装备特技'], ['arms', '兵种'],
];

export const $ = (id) => document.getElementById(id);
export const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtMeta = (s) => `(${s.type}·${s.pr}%·射${s.attack_range}·${s.aims})`;
export const GRADE_CN = { S: '名品', A: '上品', B: '良品' };
export const gradeTag = (g) => `<span class="tag ${({ S: 's', A: 'a', B: 'b' })[g] || 'a'}" title="${GRADE_CN[g] || esc(g)}">${esc(g)}</span>`;

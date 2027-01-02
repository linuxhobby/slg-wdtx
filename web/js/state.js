/* 应用状态（ES 模块共享活绑定） */
export function makeSlots() {
  return [
    { role: '主', hero: '', pos: '行1前', arm: '', skills: ['', ''] },
    { role: '副', hero: '', pos: '行2前', arm: '', skills: ['', ''] },
    { role: '副', hero: '', pos: '行3前', arm: '', skills: ['', ''] },
  ];
}

/* 配将台默认展示：官方桃园队（关羽主 / 张飞 / 刘备，桃园之誓缘分） */
export function makeTaoyuanSlots() {
  return [
    { role: '主', hero: '关羽', pos: '行1前', arm: '大戟士', skills: ['奇门遁甲', '落井下石'] },
    { role: '副', hero: '张飞', pos: '行2前', arm: '青州兵', skills: ['威震三军', '龙战于野'] },
    { role: '副', hero: '刘备', pos: '行3前', arm: '白毦兵', skills: ['方圆阵', '合军聚众'] },
  ];
}

export const S = {
  game: null, roster: null,
  H: new Map(), SK: new Map(), AR: new Map(),
  tab: 'pool', camp: '全部', skillType: '全部',
  codexCat: 'heroes',
  slots: makeTaoyuanSlots(),
};

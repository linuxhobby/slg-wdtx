/* 应用状态（ES 模块共享活绑定） */
export function makeSlots() {
  return [
    { role: '主', hero: '', pos: '行1前', arm: '', skills: ['', ''] },
    { role: '副', hero: '', pos: '行2前', arm: '', skills: ['', ''] },
    { role: '副', hero: '', pos: '行3前', arm: '', skills: ['', ''] },
  ];
}

export const S = {
  game: null, roster: null,
  H: new Map(), SK: new Map(), AR: new Map(),
  tab: 'pool', camp: '全部', skillType: '全部',
  codexCat: 'heroes',
  slots: makeSlots(),
};

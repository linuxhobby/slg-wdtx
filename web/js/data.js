/* 数据加载、索引与卡池查询 */
import { S } from './state.js';

export async function loadData() {
  const [g, r] = await Promise.all([
    fetch('./data/game.json').then((x) => x.json()),
    fetch('./data/roster.json').then((x) => x.json()),
  ]);
  S.game = g;
  S.roster = r;
  g.heroes.forEach((h) => S.H.set(h.name, h));
  g.skills.forEach((s) => S.SK.set(s.name, s));
  g.arms.forEach((a) => S.AR.set(a.name, a));
}

export const lordSelf = (name) => (name === '女主公' && S.roster.lord_profile
  ? S.roster.lord_profile.current_specialty : null);

export function effectiveSelf(name) {
  const h = S.H.get(name);
  const ls = lordSelf(name);
  if (ls) {
    return S.SK.get(ls) || {
      name: ls, type: '主动', pr: 50, attack_range: 5, aims: '群体',
      info: S.roster.lord_profile.specialty_effect_lv1,
    };
  }
  return h && h.selfskill ? h.selfskill : null;
}

export function heroApt(name) {
  const h = S.H.get(name);
  return lordSelf(name) ? S.roster.lord_profile.aptitudes : (h ? h.apt : {});
}

export const isOwnedHero = (name) => S.roster.owned_heroes.some((x) => x.name === name);

/* 阵营徽记：普通武将为魏/蜀/吴/群；主公未拜师前显示「主」，拜师后取师父阵营 */
export function campOf(h) {
  if (!h) return '';
  const isLord = /主公$/.test(h.name) || (h.selfskill && h.selfskill.self === '主公');
  if (!isLord) return h.country || '';
  const lp = S.roster.lord_profile;
  if (h.name === '女主公' && lp && lp.mentor) {
    const mentor = (S.game.heroes || []).find((x) => lp.mentor.includes(x.name));
    if (mentor && mentor.country) return mentor.country;
  }
  return '主';
}
export const isOwnedSkill = (name) => S.roster.owned_skills.some((x) => x.name === name);
export const ownedHeroNames = () => S.roster.owned_heroes.map((x) => x.name);
export const ownedSkillNames = () => S.roster.owned_skills.map((x) => x.name);

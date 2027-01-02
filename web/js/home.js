/* 首页精选组队：刘备队 / 孙权队 / 曹操队（取自官方配将 #01 / #02 / #03） */
import { renderTeam } from './teams.js';

const PICKS = ['official-1-1', 'official-1-2', 'official-1-3'];
const box = document.getElementById('homeTeamList');

async function main() {
  try {
    const data = await fetch('./data/teams.json').then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    });
    const picks = PICKS.map((id) => data.teams.find((t) => t.id === id)).filter(Boolean);
    box.innerHTML = picks.map((t) => renderTeam(t, data.meta && data.meta.cap)).join('');
  } catch (err) {
    box.innerHTML = '<p class="team-loading">精选组队数据载入失败，请刷新重试。</p>';
    console.error(err);
  }
}

main();

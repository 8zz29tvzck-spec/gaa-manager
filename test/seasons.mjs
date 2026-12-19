// Builds the world from a fixed seed and simulates two seasons. Fails on any exception.
import { buildWorld, advanceYear, teamRating } from '../world.js';
import { week, isSeasonOver } from '../loop.js';
import { table } from '../season.js';
import { total } from '../engine.js';

const W = buildWorld('test-seed', 'MAY');
const scores = []; let twos = 0, goals = 0, games = 0, et = 0, pens = 0;
for (let s = 0; s < 2; s++) {
  let g = 0;
  while (!isSeasonOver(W) && g++ < 60) week(W);
  if (!isSeasonOver(W)) throw new Error('season did not finish');
  for (const f of W.fx) { scores.push(total(f.res.h), total(f.res.a)); twos += f.res.h.two + f.res.a.two; goals += f.res.h.g + f.res.a.g; games++; if (f.res.et) et++; if (f.res.pens) pens++; }
  const c = W.comps;
  console.log(W.year, 'SFC', c.SFC.champ, 'TC', c.TC.champ, 'NFL D1 top', table(W, 'D1')[0].id, 'prov', Object.values(c.PROV).map(p => p.champ).join(' '), 'fixtures', W.fx.length, 'weeks', W.wk);
  const mine = W.fx.filter(f => f.h === 'MAY' || f.a === 'MAY').length;
  console.log('  Mayo games', mine, 'SFC teams', c.SFC.teams.length, 'TC teams', c.TC.teams.length);
  advanceYear(W);
}
const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
console.log('games', games, 'avg team score', avg.toFixed(1), 'goals/game', (goals / games).toFixed(2), 'twos/game', (twos / games).toFixed(2), 'ET', et, 'pens', pens);
const rank = Object.keys(W.teams).map(id => [id, teamRating(W, id)]).sort((a, b) => b[1] - a[1]);
console.log('ratings', rank.map(([a, b]) => a + ':' + b).join(' '));
console.log('OK');

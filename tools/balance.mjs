// Balance check: plays many first seasons (or several seasons each) and prints how closely results follow team strength.
// node tools/balance.mjs [worlds=40] [seasons=1] [mode=real]
import { buildWorld, advanceYear, teamRating } from '../world.js';
import { week, isSeasonOver } from '../loop.js';
import { total } from '../engine.js';
let UNI = null; try { UNI = await import('../universe.js'); } catch {}
const N = +(process.argv[2] || 40), Y = +(process.argv[3] || 1), mode = process.argv[4] || 'real';
const B = [[0, 2], [3, 5], [6, 9], [10, 15], [16, 99]], win = B.map(() => [0, 0]), sam = {}, rankOf = [];
let g = 0, pts = 0, goals = 0, twos = 0, draws = 0;
for (let i = 0; i < N; i++) {
  const W = buildWorld('bal' + i, 'WIC'); W.user = null; if (UNI) UNI.initUniverse(W, mode);
  for (let y = 0; y < Y; y++) {
    const rt = Object.fromEntries(Object.keys(W.teams).map(id => [id, teamRating(W, id)]));
    const order = Object.keys(rt).sort((a, b) => rt[b] - rt[a]);
    let k = 0; while (!isSeasonOver(W) && k++ < 60) week(W);
    for (const f of W.fx) {
      const d = rt[f.h] - rt[f.a], t = total(f.res.h) - total(f.res.a); g++; pts += total(f.res.h) + total(f.res.a); goals += f.res.h.g + f.res.a.g; twos += f.res.h.two + f.res.a.two;
      if (!t) draws++;
      const b = B.findIndex(([lo, hi]) => Math.abs(d) >= lo && Math.abs(d) <= hi); win[b][1]++; win[b][0] += !t ? 0.5 : (t > 0) === (d >= 0) ? 1 : 0;
    }
    const c = W.comps.SFC.champ; sam[c] = (sam[c] || 0) + 1; rankOf.push(order.indexOf(c) + 1);
    if (y < Y - 1) advanceYear(W);
  }
}
console.log(`${N} worlds x ${Y} seasons, ${mode}: ${g} games, avg score ${(pts / g / 2).toFixed(1)}, goals/game ${(goals / g).toFixed(2)}, two-pointers/game ${(twos / g).toFixed(2)}, draws ${(100 * draws / g).toFixed(1)}%`);
console.log('stronger side wins, by rating gap:', B.map(([a, b], i) => `${a}-${b}: ${(100 * win[i][0] / win[i][1]).toFixed(0)}% (${win[i][1]})`).join('  '));
console.log('Sam Maguire winners:', Object.entries(sam).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '), '| average pre-season rank of the winner', (rankOf.reduce((a, b) => a + b, 0) / rankOf.length).toFixed(1));

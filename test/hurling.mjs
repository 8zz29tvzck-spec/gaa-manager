// Hurling (stage c): builds a hurling world, simulates two seasons and checks the competition structure. Fails on any exception.
import { buildWorld, advanceYear, teamRating } from '../world.js';
import { week, isSeasonOver } from '../loop.js';
import { pack, unpack } from '../save.js';
import { total } from '../engine.js';

const ok = (c, msg) => { if (!c) throw new Error(msg); };
const W = buildWorld('test-seed', 'LIM', 'hurling');
ok(W.sport === 'hurling' && Object.keys(W.teams).length === 28, 'hurling world');
ok(W.comps.NFL.divs[0].join() === 'KLK,CLA,TIP,GAL,DUB,COR,LIM', '1A order');
const kk = W.fx.filter(f => f.comp === 'NFL' && (f.h === 'KLK' || f.a === 'KLK')).sort((a, b) => a.wk - b.wk).map(f => f.h === 'KLK' ? f.a : f.h);
ok(kk.join() === 'LIM,COR,DUB,GAL,TIP,CLA', 'Kilkenny 2027 league order ' + kk.join());
let goals = 0, pts = 0, n = 0, twos = 0;
for (let s = 0; s < 2; s++) {
  let g = 0;
  while (!isSeasonOver(W) && g++ < 60) week(W);
  ok(isSeasonOver(W), 'season did not finish');
  const c = W.comps;
  ok(W.fx.filter(f => f.comp === 'PROV' && f.grp === 'Munster' && f.stage !== 'F').length === 10, 'Munster round robin');
  ok(W.fx.filter(f => f.comp === 'PROV' && f.grp === 'Leinster' && f.stage !== 'F').length === 15, 'Leinster round robin');
  ok(W.fx.filter(f => f.comp === 'SFC').length === 5, 'All-Ireland QF, SF, F');
  ok(W.fx.filter(f => f.comp === 'TC').length === 17, 'Joe McDonagh 15 + SF + F');
  for (const f of W.fx) { goals += f.res.h.g + f.res.a.g; pts += total(f.res.h) + total(f.res.a); twos += f.res.h.two + f.res.a.two; n += 2; }
  console.log(W.year, 'SHC', c.SFC.champ, 'JMcD', c.TC.champ, 'Munster', c.PROV.Munster.champ, 'Leinster', c.PROV.Leinster.champ, 'fixtures', W.fx.length);
  advanceYear(W);
  ok(W.comps.PROV.Leinster.teams.length === 6 && W.comps.TC.teams.length === 6, 'promotion and relegation keep six and six');
}
ok(twos === 0, 'no two-pointers in hurling');
console.log('avg team score', (pts / n).toFixed(1), 'goals per team', (goals / n).toFixed(2));
const W2 = unpack(pack(W));
ok(W2.sport === 'hurling', 'save keeps sport');
console.log('ratings', Object.keys(W.teams).slice(0, 12).map(id => id + ':' + teamRating(W, id)).join(' '));
console.log('OK');

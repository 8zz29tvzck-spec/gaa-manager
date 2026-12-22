// The leadership group and the desk: every request and answer runs, trust moves both ways, a call helps, and the group mends itself.
import { buildWorld, advanceYear, squadOf } from '../world.js'; import { week, isSeasonOver } from '../loop.js'; import { pack, unpack } from '../save.js';
import * as UNI from '../universe.js'; import * as VO from '../voices.js'; import * as LD from '../leaders.js'; import * as MV from '../moves.js'; import { rng } from '../rng.js';
const { DESK } = LD, ok = (c, t) => { if (!c) throw new Error(t); }, bad = t => /undefined|NaN|\[object|null/.test(t);
const start = (s, c) => { const W = buildWorld(s, c); UNI.initUniverse(W, 'open'); VO.begin(W, { n: 'Test', past: 'club' }); return W; };
const hit = {}, tr = [];
for (let i = 0; i < 8; i++) {
  let W = start('ld' + i, ['KER', 'WIC', 'GAL', 'CAV'][i % 4]); const g0 = LD.ensure(W); ok(new Set(LD.ids(W)).size === 5, 'five leaders');
  if (i % 2) g0.trust = 25;
  for (let y = 0; y < 2; y++) { let g = 0;
    while (!isSeasonOver(W) && g++ < 60) { week(W); ok(LD.gaps(W) === 0, 'group mends itself');
      for (const d of DESK.waiting(W)) { ok(!bad(d.t + d.x + d.ch.join()), 'text ' + d.t + d.x); if (d.type !== 'lead') { DESK.answer(W, d.id, 0); continue; } if ((W.wk + i) % 9 === 0) continue; const c = (i + W.wk) % d.ch.length, say = DESK.answer(W, d.id, c); ok(say && !bad(say), 'answer ' + d.a.sub + say); hit[d.a.sub + c] = 1; }
      if (!LD.canMeet(W)) ok(!bad(LD.meet(W, ['room', 'std', 'plan'][W.wk % 3])), 'meeting');
      if (W.wk === 8) W = unpack(pack(W)); }
    tr.push(Math.round(LD.ensure(W).trust)); VO.endSeason(W); advanceYear(W); }
}
// Every request, every answer, whether or not a season happened to raise it.
const W = start('all', 'GAL'), sq = () => squadOf(W, W.user), gen = sq().find(p => p.gen && !LD.roleName(W, p.id)); MV.movesWeek(W); W.mv.ev = 3;
for (const [sub, n] of Object.entries({ rest: 2, slack: 3, pick: 2, keep: 2, food: 3, club: 3, venue: 2, kid: 2, air: 2 })) for (let i = 0; i < n; i++) {
  const G = LD.ensure(W), t = W.mv.talks[0]; const a = DESK.ask(W, 'lead', { sub, pid: sub === 'keep' ? t.pid : ['slack', 'pick', 'kid'].includes(sub) ? gen.id : G.cap, by: sub === 'kid' ? G.g[0] : G.vice });
  const d = DESK.waiting(W).find(x => x.id === 'd' + a.id), say = d && DESK.answer(W, d.id, i); ok(say && !bad(say + d.t + d.x), `${sub} ${i}: ${say}`); if (sub === 'kid' && !i) ok(LD.roleName(W, gen.id), 'kid joins'); if (gen && LD.roleName(W, gen.id)) { const r = LD.ensure(W); r.g = r.g.map(x => (x === gen.id ? null : x)); LD.fillGaps(W); r.g = r.g.map(x => (x === gen.id ? sq().find(p => !LD.roleName(W, p.id)).id : x)); }
}
// High trust means they ring; low trust means they do not; one call each.
const t = W.mv.talks[0]; W.lg.trust = 40; ok(!LD.caller(W, t), 'no call without trust'); W.lg.trust = 80; const me = t.me; ok(LD.call(W, t) && t.me > me + 4 && !LD.caller(W, t), 'one call a player');
// Letting a leader go costs trust, and his place is filled.
const cap = W.lg.cap, was = W.lg.trust; MV.cut(W, cap, false); ok(W.lg.trust < was, 'trust falls'); week(W); ok(W.lg.cap && W.lg.cap !== cap, 'new captain');
ok(LD.choose(W, 'cap', W.lg.g[1]).includes('captain'), 'choose');
console.log(`leaders OK, answers seen in play ${Object.keys(hit).length}: ${Object.keys(hit).sort().join(' ')}; trust at season end ${tr.join(' ')}`);

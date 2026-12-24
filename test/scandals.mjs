// Scandals and the Monday after: every choice and follow-up runs, real players only get harmless parts, and the numbers stay in range.
import { buildWorld, squadOf } from '../world.js'; import { week } from '../loop.js';
import * as UNI from '../universe.js'; import * as VO from '../voices.js'; import * as ST from '../stories.js'; import * as SC from '../scandals.js'; import * as LD from '../leaders.js'; import { TALES } from '../tales.js';
const ok = (c, t) => { if (!c) throw new Error(t); }, bad = t => /undefined|NaN|\[object|null/.test(t);
const start = s => { const W = buildWorld(s, 'ROS'); UNI.initUniverse(W, 'open'); VO.begin(W, { n: 'Test', past: 'club' }); week(W); return W; };
const HARSH = ['karaoke', 'twin', 'pond', 'cousins', 'quiet', 'exams']; let n = 0;
const base = ['a', 'b', 'c'].map(s => start('sc' + s)), steps = new Set();
for (const k of [...Object.keys(SC.SCANDALS), ...Object.keys(TALES)]) { const seen = new Set(); let total = 1;
  for (let s = 0; s < 9; s++) for (let c = 0; c < 3; c++) {
    const W = structuredClone(base[s % 3]); W.seed += s; W.uni.st.act = []; if (k === 'exams') W.wk = 14; const S = ST.start(W, k); if (!S) continue;
    const { d } = ST.pending(W).find(x => x.s === S); total = d.ch.length; if (!d.ch[c]) continue; ok(!bad(d.t + d.x + d.ch.map(x => x[0] + x[1]).join()), k + ' text ' + d.x);
    if (HARSH.includes(k)) ok(W.players[S.v.pid].gen, k + ' uses an invented player');
    const say = ST.choose(W, S.id, c); ok(say && !bad(say), `${k} ${c}: ${say}`); seen.add(c); steps.add(k + c); n++;
    if (S.step !== 'a' && W.uni.st.act.includes(S)) { S.at = 0; const out = ST.storyWeek(W); ok(out.length && !out.some(bad), `${k} follow-up ${out}`); steps.add(k + S.step); }
    ok(W.board.conf >= 0 && W.board.conf <= 100 && W.uni.fans >= 0 && W.uni.fans <= 100, 'range'); }
  ok(seen.size === total && total > 1, `${k}: only ${seen.size} of ${total} choices ran`); }
// No storyline comes back until most of the others have had a turn.
{ const W = start('deck'), when = {}; for (let i = 0; i < 260; i++) { W.wk = 2 + i % 20; if (W.wk === 2) { W.year++; W.uni.st.act = []; } ST.storyWeek(W); for (const { s, d } of ST.pending(W)) ST.choose(W, s.id, 0); } const U = W.uni.st.used; ok(U.length > 40, `only ${U.length} storylines`); U.forEach((k, i) => { if (when[k] !== undefined) ok(i - when[k] > 30, `${k} came back after ${i - when[k]}`); when[k] = i; }); }
const W0 = start('party'), res = {}; let mess = 0, all = 0;
for (const where of Object.keys(SC.PARTY.where[1])) for (const rule of Object.keys(SC.PARTY.rule[1])) for (const boss of Object.keys(SC.PARTY.boss[1])) for (let s = 0; s < 12; s++) {
  const W = W0; W.uni.party = null; W.seed = 'p' + s; W.board.conf = 50; LD.ensure(W).trust = 55; const P = SC.hold(W, { where, rule, boss }); all++; ok(P.t && !bad(P.t) && SC.hold(W, null) === P, 'party once'); const R = res[where] || (res[where] = [0, 0]); R[1]++;
  if (P.mess) { mess++; R[0]++; const t = SC.fallout(W, s % 3); ok(t && !bad(t) && SC.fallout(W, 0) === null, 'fallout'); } }
W0.uni.party = null; ok(SC.hold(W0, null).t, 'called off'); W0.uni.party = null; ok(SC.partyOver(W0), 'happens without you');
console.log(`scandals OK, all ${steps.size} choices and follow-ups in ${Object.keys(SC.SCANDALS).length + Object.keys(TALES).length} incidents and storylines ran (${n} times); the Monday goes wrong: ${Object.entries(res).map(([k, v]) => `${k} ${Math.round(100 * v[0] / v[1])}%`).join(', ')}`);

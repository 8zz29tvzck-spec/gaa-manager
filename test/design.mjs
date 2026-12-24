// Plays you make yourself: always legal, saved and cleaned up properly, used in matches, worth what the designer says, and never a sure thing.
import assert from 'node:assert';
import { buildWorld } from '../world.js'; import { newMatch } from '../loop.js'; import { runTo, createMatch, summary, defaultTactics } from '../engine.js'; import { CONFIG } from '../config.js';
import * as UNI from '../universe.js'; import * as VO from '../voices.js'; import * as DZ from '../design.js'; import * as PB from '../playbook.js'; import * as DU from '../designui.js';
globalThis.matchMedia = () => ({ matches: false }); globalThis.innerWidth = 430; globalThis.innerHeight = 932;
const W = buildWorld('design', 'KER'); UNI.initUniverse(W, 'open'); VO.begin(W, { n: 'Test', past: 'club' }); const ALL = DZ.RUNNERS.flatMap(s => Object.keys(DZ.WAYS).flatMap(k => [0, 1, 2].map(n => DZ.build(s, k, n))));

// Every set of choices gives a proper play: on the field, the shot taken from where that shot is taken, and a film that runs to the end.
assert.equal(ALL.length, 54);
for (const d of ALL) {
  const id = d.path.join() + d.k + DZ.decoys(d).length, P = DZ.compile(d), F = DZ.film(d); assert(DZ.valid(d), id); assert(P.base > 0.6 && P.base < 1.35, id + P.base); assert(F.dur > 3 && F.dur < 9, id + F.dur);
  let last = null; const men = {}; for (let t = 0; t <= F.dur; t += 1 / 30) {
    const [b, who] = F.ballAt(t); assert(b.every(Number.isFinite)); if (last) assert(Math.hypot(b[0] - last[0], b[1] - last[1]) * 30 < 75, `${id} ball jumps at ${t}`); last = b;
    for (const s in DZ.START) { const p = F.at(+s, t); if (men[s]) assert(Math.hypot(p[0] - men[s][0], p[1] - men[s][1]) * 30 < 10.5, `${id}: ${s} too fast at ${t.toFixed(1)}`); men[s] = p; } if (who !== null) assert(Math.hypot(b[0] - F.at(who, t)[0], b[1] - F.at(who, t)[1]) < 1.5, `${id} ball away from its man`);
  }
}
// Drag the shot anywhere: it stays a legal play for the same man.
for (let i = 0; i < 400; i++) { const d = DZ.copy(ALL[i % 54]), z = d.path[1]; DZ.aim(d, [(i * 7.3) % 80 - 10, (i * 11.7) % 90 - 45]); assert(DZ.valid(d) && d.path[1] === z, `aim ${i}`); }
for (const bad of [null, {}, { ...ALL[0], k: 'x' }, { ...ALL[0], path: [9] }, { ...ALL[0], run: {} }, { ...ALL[0], k: 'goal' }]) assert(!DZ.valid(bad));

// Saving: names are cleaned, six at most, and a changed play has to be partly learned again.
const id = PB.saveDesign(W, { ...ALL[0], n: ' <b>Long & short</b> ' }); assert.equal(id, 'my1'); assert(!/[<>&"]/.test(PB.mine(W)[0].n)); PB.book(W).k[id] = 0.9; PB.book(W).tape[id] = 0.5;
PB.saveDesign(W, { ...PB.mine(W)[0], n: 'Renamed' }); assert.equal(PB.known(W, id), 0.9, 'a new name costs nothing'); PB.saveDesign(W, { ...ALL[4], id }); assert.equal(PB.known(W, id), 0.65); assert.equal(PB.tape(W, id), 0); assert.equal(PB.mine(W).length, 1);
for (let i = 0; i < 9; i++) PB.saveDesign(W, ALL[i + 10]); assert.equal(PB.mine(W).length, DZ.MAX); assert.equal(new Set(PB.mine(W).map(d => d.id)).size, DZ.MAX); assert.equal(new Set(PB.mine(W).map(d => d.n)).size, DZ.MAX);
W.tactics.KER.plays = { ...W.tactics.KER.plays, att: 'my3' }; PB.savePlan(W, 0); const k3 = PB.known(W, 'my3'); PB.rehearse(W, true); assert(PB.known(W, 'my3') > k3, 'practice'); assert(PB.tape(W, 'my3') > 0, 'and others see it');

// In a match: used, shot by the man you chose, reported, repeated exactly, and saved with the career.
const f = W.fx.find(x => x.h === 'KER' || x.a === 'KER'), us = f.h === 'KER' ? 0 : 1, play = w => runTo(newMatch(w, f)), m = play(W), ev = m.ev.filter(e => e.play === 'my3'), man = W.teams.KER.sheet.xi[PB.mine(W)[2].path[1]];
assert(m.s[us].rv.plays.my3?.[0] > 0, 'used in the match'); assert(ev.length > 0 && ev.every(e => e.dz && e.call)); assert(ev.some(e => e.pid === man), 'the man you chose');
assert.deepEqual(summary(play(JSON.parse(JSON.stringify(W)))), summary(m), 'the same after saving and loading'); assert(!/undefined|NaN/.test(JSON.stringify(PB.review(m.s[us].rv, m.s[1 - us].rv, true, PB.allPlays(W)))));
PB.dropDesign(W, 'my3'); assert.equal(W.tactics.KER.plays.att, null); PB.loadPlan(W, 0); assert(!W.tactics.KER.plays.att, 'a saved plan forgets a play you deleted'); W.tactics.KER.plays.att = 'gone'; play(W); // a leftover name does no harm
{ const O = JSON.parse(JSON.stringify(W)); delete O.pb.mine; assert.equal(PB.mine(O).length, 0); runTo(newMatch(O, f)); DU.mineCard(O, { id: 'DUB', tac: {} }); } // an older save

// The number on the screen is the number in the match, and each kind of play has a day when it is the wrong one.
const side = (cid, t, x) => ({ id: cid, name: cid, short: cid, xi: W.teams[cid].sheet.xi.map(i => W.players[i]), lines: CONFIG.slots, bench: [], tactics: { ...defaultTactics(), ...t }, ...x });
for (const [d, tac] of [[ALL[1], { style: 'def' }], [ALL[17], { style: 'att' }], [ALL[4], {}]]) {
  const P = DZ.compile(d), J = DU.judge(W, d, { id: 'MEA', tac }); let go = 0, ok = 0;
  for (let i = 0; i < 160; i++) { const v = runTo(createMatch({ seed: 'c' + i, neutral: true, home: side('KER', { plays: { att: 'my1' } }, { mine: { my1: P }, pb: { k: { my1: 0.8 }, tape: {} } }), away: side('MEA', tac) })).s[0].rv.plays.my1; if (v) { go += v[0]; ok += v[1]; } }
  assert(Math.abs(J.pct - ok / go) < 0.06, `${d.k}: shows ${J.pct.toFixed(2)}, gets ${(ok / go).toFixed(2)}`);
}
const top = tac => ALL.map(d => [d.k, DU.judge(W, d, { id: 'MEA', tac }).v]).sort((a, b) => b[1] - a[1])[0][0]; assert.equal(top({ style: 'def' }), 'two'); assert.equal(top({ style: 'att' }), 'goal');
console.log('design OK: 54 plays built, drawn, saved, used and priced');

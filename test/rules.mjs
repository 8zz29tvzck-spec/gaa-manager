// The match rules: how often each one comes up, that answers replay exactly, that the chance on the button is the chance you get, and that no answer always wins.
import { buildWorld } from '../world.js'; import { newMatch, applyMatch, sideFor } from '../loop.js'; import { step, answer, runTo, summary, total } from '../engine.js';
import * as U from '../universe.js'; import * as R from '../rules.js'; import { sheetIssues, available } from '../club.js'; import { always } from '../tools/setpieces.mjs';
const ok = (c, t) => { if (!c) throw new Error(t); }, key = m => { const s = summary(m); return JSON.stringify([s.h, s.a, s.win, s.ps]); };
const W = buildWorld('rules', 'KER'); U.initUniverse(W, 'real'); const T = {}, asked = {}, hit = {}; let n = 0, pts = 0, stops = 0, reds = 0, most = 0;
for (const f of W.fx.slice(0, 112)) {
  // One side answers for itself, cycling through the choices; the same answers must give the same match.
  const m = newMatch(W, f); m.coach = n % 2; let k = 0; const first = n;
  while (!m.done) { step(m); let guard = 0; while (m.ask) { ok(++guard < 9, 'asks in a loop'); const q = m.ask; asked[q.kind] = (asked[q.kind] || 0) + 1; stops++; k++;
    ok(q.opts.length >= 2 && q.opts.every(o => o.label && R.words(o)) && !/NaN|undefined/.test(R.question(q, total(m.s[q.side].sc) - total(m.s[1 - q.side].sc)) + q.opts.map(o => o.label + R.words(o)).join()), 'words ' + q.kind); for (const o of q.opts) if (o.ways) ok(R.odds(o).reduce((s, [p]) => s + p, 0) <= 1.0001, 'odds');
    if (q.kind === 'side') ok(q.opts[0].two === (q.c.d >= 20 || !!m.R.trial), 'what a sideline is worth'); if (q.kind === 'breach') ok(q.opts.length === (m.R.trial ? 3 : 2), 'the 13 metre free is a league trial');
    const o = q.opts[(first + k) % q.opts.length], me = m.s[q.side], b = total(me.sc), id = `${q.kind} ${o.v}`; step(m); ok(m.ask === q, 'the match waits'); answer(m, o.v);
    if (o.ways?.length && o.v !== 'short') { const h = hit[id] || (hit[id] = [0, 0, 0]); h[0]++; h[1] += R.odds(o).reduce((s, [p]) => s + p, 0); h[2] += total(me.sc) > b ? 1 : 0; } } }
  const again = runTo(newMatch(W, f, summary(m).inputs)); ok(key(again) === key(m), 'replay differs');
  const plain = runTo(newMatch(W, f)), lazy = newMatch(W, f); lazy.coach = 0; runTo(lazy); ok(key(plain) === key(lazy), 'left alone it is the same match'); most = Math.max(most, k);
  for (const e of plain.ev) T[e.type + (e.src === '45' ? 45 : '')] = (T[e.type + (e.src === '45' ? 45 : '')] || 0) + 1; n++; pts += plain.s.reduce((s, x) => s + total(x.sc), 0);
  for (const s of plain.s) for (const b of s.bin.filter(x => x.red)) { reds++; ok(plain.ps[b.id].min < 95 && plain.ps[b.id].r, 'sent off'); const t = plain.ev.find(e => e.type === 'red' && e.pid === b.id).t; ok(!plain.ev.some(e => e.t > t && e.pid === b.id && ['goal', 'point', 'two', 'free', 'free2', 'sub', 'back'].includes(e.type)), 'he is gone for good'); ok(!plain.ev.some(e => e.type === 'sub' && e.out === b.id), 'and is not replaced'); }
}
const per = k => (T[k] || 0) / n, near = (k, a, b) => ok(per(k) >= a && per(k) <= b, `${k} ${per(k).toFixed(2)} a game`);
near('breach', 0.3, 0.9); near('yellow', 1.8, 4.2); near('black', 0.8, 2.2); near('penalty', 0.08, 0.45); near('mark', 3, 7); near('free45', 0.7, 2); near('red', 0.02, 0.35); ok(pts / n > 37 && pts / n < 50, 'total score ' + pts / n);
for (const [k, [c, want, got]] of Object.entries(hit)) if (c > 25) ok(Math.abs(want - got) < 3.5 * Math.sqrt(c) * 0.5 + 0.03 * c, `${k}: shown ${(want / c).toFixed(2)}, got ${(got / c).toFixed(2)} of ${c}`);
ok(most <= 6, 'too many stops ' + most); ok(stops / n > 1 && stops / n < 5.5, 'stops a match ' + stops / n);
// A straight red costs the next match, two cautions do not, and old saves have neither.
{ const f = W.fx.find(x => x.h === 'KER'), m = runTo(newMatch(W, f)), [a, b] = m.s[0].on.map(o => o.p); m.ps[a.id].r = 'straight'; m.ps[b.id].r = 'two'; applyMatch(W, f, m); ok(!available(a) && a.ban === 1 && (b.inj || available(b)), 'ban'); ok(sheetIssues(W, 'KER').some(x => x.includes('suspended')), 'told about it');
  const g = W.fx.find(x => !x.res && (x.h === 'KER' || x.a === 'KER')); W.user = 'KER'; ok(!sideFor(W, 'KER', g).xi.includes(a), 'left out'); applyMatch(W, g, runTo(newMatch(W, g))); ok(!a.ban, 'served'); }
// Trials stay in the league.
ok(R.rulesOf('NFL').breach === 13 && R.rulesOf('NFL').arcEnd && ['SFC', 'TC', 'PROV'].every(c => R.rulesOf(c).breach === 20 && !R.rulesOf(c).arcEnd), 'trial rules');
const E = [{ 45: 'kick' }, { 45: 'short' }, { breach: 'tap' }, { breach: 'arc' }, { breach: 'blast' }, { mark: 'on' }, { side: 'kick' }].map(p => always(p, 'NFL', 200)[0]); ok(E.every(w => w > 0.39 && w < 0.61), 'one answer wins too often ' + E);
console.log(`rules OK, ${n} games, ${(stops / n).toFixed(1)} stops a match (most ${most}): ${Object.entries(asked).map(([k, v]) => `${k} ${v}`).join(', ')}; ${(pts / n).toFixed(1)} points a game, ${reds} sent off`);
console.log(Object.entries(hit).map(([k, [c, w, g]]) => `${k} shown ${Math.round(100 * w / c)}% got ${Math.round(100 * g / c)}% (${c})`).join('; '));

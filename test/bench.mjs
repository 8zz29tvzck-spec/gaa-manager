// The sideline: shouts, called plays and big decisions replay exactly, stay within their limits, and never contradict the match they are asked in.
import { buildWorld } from '../world.js'; import { newMatch } from '../loop.js'; import { step, answer, order, runTo, summary, total, minute } from '../engine.js';
import * as U from '../universe.js'; import * as R from '../rules.js'; import { SHOUTS, shoutBlock, callBlock, facts, hands, DECIDE } from '../bench.js'; import { row, tray, report } from '../boxui.js'; import { PLAYS } from '../playbook.js';
const ok = (c, t) => { if (!c) throw new Error(t); }, key = m => { const s = summary(m); return JSON.stringify([s.h, s.a, s.win, s.ps, s.box]); }, clean = (s, t) => ok(s && !/NaN|undefined|null|\[object/.test(s), `${t}: ${s}`);
const W = buildWorld('bench', 'KER'); U.initUniverse(W, 'real'); const ks = Object.keys(SHOUTS), ps = Object.keys(PLAYS), kinds = {}; let n = 0, used = 0, called = 0, most = 0, stops = 0, rival = 0;
for (const f of W.fx.slice(0, 80)) {
  const m = newMatch(W, f), me = n % 2, b = m.s[me].box; let k = 0, i = 0, half = {}; m.coach = me; order(m, { side: me, kind: 'box', on: true });
  while (!m.done) { step(m); while (m.ask) { const q = m.ask, d = DECIDE[q.kind]; k++; clean(R.question(q, total(m.s[q.side].sc) - total(m.s[1 - q.side].sc)) + q.opts.map(o => o.label + R.words(o)).join(' '), q.kind);
      if (d) { kinds[q.kind] = (kinds[q.kind] || 0) + 1; ok(q.opts.some(o => o.v === q.def), 'the default is a choice ' + q.kind); if (q.kind === 'man' || q.kind === 'extra') ok(m.s[0].bin.concat(m.s[1].bin).length, 'a man is off'); if (q.kind === 'late') ok(minute(m) >= 55, 'late means late'); }
      answer(m, q.opts[(n + k) % q.opts.length].v); }
    if (m.done) break; const h = m.period; half[h] = half[h] || [0, 0];
    if (!shoutBlock(b) && ++i % 9 === 0) { const s = ks[(n + used) % 6]; clean(facts(m, me, s), s); order(m, { side: me, kind: 'shout', k: s, id: s === 'feed' ? hands(m, me)[n % 3].p.id : null }); half[h][0]++; used++; ok(b.sh, 'it is on'); }
    if (!callBlock(b) && i % 7 === 0) { order(m, { side: me, kind: 'call', k: ps[(n + called) % ps.length] }); half[h][1]++; called++; }
    ok(half[h][0] <= 2 && half[h][1] <= 2, 'two of each a half'); if (i % 40 === 3) for (const w of ['shout', 'feed', 'play']) clean(row(m, me) + tray(m, me, w), 'markup ' + w); }
  ok(!shoutBlock || b.log.length <= 4, 'shouts logged'); clean(report(b.log) || 'none', 'report'); ok(b.log.every(q => q.txt), 'each shout says what it did'); rival += m.s[1 - me].box.log.length; most = Math.max(most, k); stops += k;
  ok(key(runTo(newMatch(W, f, summary(m).inputs))) === key(m), 'replay differs'); n++;
}
ok(most <= 6, 'too many stops ' + most); ok(Object.keys(DECIDE).every(k => kinds[k]), 'never asked: ' + Object.keys(DECIDE).filter(k => !kinds[k])); ok(rival / n > 0.3, 'the other manager shouts too');
// Switched off, nobody asks and nobody is told anything on your behalf that differs from a match left alone.
{ const f = W.fx[3], a = runTo(newMatch(W, f)), b = newMatch(W, f); b.coach = null; order(b, { side: 0, kind: 'box', on: false }); while (!b.done) { step(b); ok(!b.ask, 'off means off'); } ok(key(a) === key(b), 'off is the same match'); }
console.log(`bench OK, ${n} games: ${used} shouts, ${called} plays called, ${(rival / n).toFixed(1)} rival shouts and ${(stops / n).toFixed(1)} stops a match (most ${most}); ${Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join(', ')}`);

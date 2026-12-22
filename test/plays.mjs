// The playbook: no single set-up wins against everything, learning and being read both matter, and matches with plays replay exactly.
import { duel } from '../tools/tactics.mjs';
import { defaultTactics, runTo, summary } from '../engine.js';
import { buildWorld } from '../world.js';
import { newMatch } from '../loop.js';
import { PLAYS, LEARN, book, known, tape, rehearse, savePlan, loadPlan, tacNow } from '../playbook.js';
const ok = (c, t) => { if (!c) throw new Error(t); };
const D = defaultTactics(), all = v => Object.fromEntries(Object.keys(PLAYS).map(k => [k, v]));
// Each shape has something that beats it.
const shapes = [['def', 'short', 'mixed', 'normal'], ['att', 'short', 'drop', 'low'], ['def', 'long', 'push', 'high'], ['bal', 'mixed', 'mixed', 'normal']].map(([style, kickout, press, range]) => ({ ...D, style, kickout, press, range }));
const answers = [{ ...D, style: 'att', press: 'drop', range: 'low' }, { ...D, press: 'push', range: 'high' }, { ...D, style: 'def', press: 'push', range: 'high' }, { ...D, style: 'att', kickout: 'short', press: 'drop' }, { ...D, style: 'def', kickout: 'mixed' }, { ...D, style: 'att', kickout: 'short', press: 'push', range: 'low' }];
for (const s of shapes) { const best = Math.max(...answers.map(a => duel(a, s, 200))); ok(best > 0.5, `nothing beats ${JSON.stringify(s)}: ${best}`); }
// A learned playbook helps; once rivals have it on tape the gain goes.
const T = { ...D, plays: { kick: 'pod', set: 'screen', att: 'square' } };
const good = duel(T, D, 500, { k: all(1), tape: all(0) }), read = duel(T, D, 500, { k: all(1), tape: all(1) });
ok(good > read, `learned ${good} read ${read}`); ok(good < 0.75, `playbook too strong ${good}`);
// Learning, tape, resting a play, saved plans.
const W = buildWorld('plays', 'KER'); W.tactics.KER = { ...T };
for (let i = 0; i < 6; i++) rehearse(W, true);
ok(known(W, 'pod') > 0.9 && tape(W, 'pod') > 0.6 && known(W, 'loop') === LEARN.start, 'learning');
savePlan(W, 0); W.tactics.KER = { ...D, plays: { kick: 'wing' } }; const was = tape(W, 'pod');
for (let i = 0; i < 4; i++) rehearse(W, true);
ok(tape(W, 'pod') < was, 'a rested play goes fresh'); ok(loadPlan(W, 0) && W.tactics.KER.plays.kick === 'pod', 'saved plan'); ok(!loadPlan(W, 2), 'empty plan');
ok(book(W).plans.length === 3, 'three plans');
// Late plans only start late and only with two or more in it.
const L = { ...D, lead: 'hold', chase: 'goals' };
ok(tacNow(L, 54, 5) === L && tacNow(L, 60, 1) === L && tacNow(L, 60, 3).kickout === 'short' && tacNow(L, 60, -3).goals === 1, 'late plans');
// Old saves have no plays, marking or press in their tactics; and a match with plays replays exactly.
const f = W.fx.find(x => x.h === 'KER' || x.a === 'KER');
const a = summary(runTo(newMatch(W, f))), b = summary(runTo(newMatch(W, f))); ok(JSON.stringify([a.h, a.a, a.rv]) === JSON.stringify([b.h, b.a, b.rv]), 'replay differs');
W.tactics.KER = { style: 'bal', kickout: 'mixed', range: 'normal' }; const o = summary(runTo(newMatch(W, f))); ok(o.h.poss > 20 && o.a.poss > 20 && o.h.p + o.a.p > 5, 'old tactics');
console.log(`plays OK, learned ${(good * 100).toFixed(0)}%, read ${(read * 100).toFixed(0)}%`);

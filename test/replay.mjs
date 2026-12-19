// A live match with user changes replays exactly from its seed and stored inputs.
import { buildWorld } from '../world.js';
import { newMatch } from '../loop.js';
import { step, runTo, summary, doSub } from '../engine.js';
const W = buildWorld('replay', 'KER');
const f = W.fx.find(x => x.h === 'KER' || x.a === 'KER');
const us = f.h === 'KER' ? 0 : 1;
const m = newMatch(W, f);
for (let i = 0; i < 30; i++) step(m);
m.inputs.push({ tick: m.tick, side: us, kind: 'tac', tac: { style: 'att', range: 'high' } }); m.s[us].tac.style = 'att'; m.s[us].tac.range = 'high';
const sd = m.s[us]; const inp = { tick: m.tick, side: us, kind: 'sub', out: sd.on[5].p.id, in: sd.bench[1].id };
if (!doSub(m, us, inp.out, inp.in)) throw new Error('sub failed'); m.inputs.push(inp);
runTo(m);
const a = summary(m);
const b = summary(runTo(newMatch(W, f, a.inputs)));
const k = s => JSON.stringify([s.h, s.a, s.win]);
if (k(a) !== k(b)) { console.log(k(a), k(b)); throw new Error('replay differs'); }
console.log('replay OK', k(a));

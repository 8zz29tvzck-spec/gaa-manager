// What each play you could design is worth per go, next to the standard ones, for an average side against several set-ups.
// Usage: node tools/designs.mjs [games per play and set-up]
import { createMatch, runTo, defaultTactics } from '../engine.js'; import { buildWorld } from '../world.js'; import { CONFIG } from '../config.js'; import { PLAYS } from '../playbook.js'; import * as DZ from '../design.js';
const W = buildWorld('tac', process.argv[3] || 'GAL'), id = process.argv[3] || 'GAL', xi = W.teams[id].sheet.xi.map(i => W.players[i]), N = +(process.argv[2] || 40), D = defaultTactics();
const S = [0, 9000].map(o => xi.map(p => ({ ...p, id: p.id + o }))), FOES = { plain: {}, packed: { style: 'def' }, open: { style: 'att' }, push: { press: 'push' }, drop: { press: 'drop' } };
const mine = {}; for (const s of DZ.RUNNERS) for (const k of Object.keys(DZ.WAYS)) for (const n of [0, 1, 2]) mine[`${s + 1} ${k} ${n}`] = DZ.compile(DZ.build(s, k, n));
const all = { ...Object.fromEntries(['square', 'loop', 'runner'].map(k => [k, PLAYS[k]])), ...mine }, rows = [];
for (const k of Object.keys(all)) {
  const out = Object.values(FOES).map(foe => { let n = 0, p = 0; for (let i = 0; i < N; i++) { const m = runTo(createMatch({ seed: `z${i}${k}`, neutral: true, home: { id: 'A', name: 'A', short: 'A', xi: S[0], lines: CONFIG.slots, bench: [], tactics: { ...D, plays: { att: k } }, mine, pb: { k: { [k]: 0.8 }, tape: {} } }, away: { id: 'B', name: 'B', short: 'B', xi: S[1], lines: CONFIG.slots, bench: [], tactics: { ...D, ...foe } } })), v = m.s[0].rv.plays[k]; if (v) { n += v[0]; p += v[2]; } } return p / n; });
  rows.push([k, ...out, out.reduce((a, b) => a + b) / out.length]);
}
rows.sort((a, b) => b.at(-1) - a.at(-1)); console.log('play'.padEnd(12), ...Object.keys(FOES).map(k => k.padStart(7)), '    all'); for (const r of rows) console.log(r[0].padEnd(12), ...r.slice(1).map(v => v.toFixed(2).padStart(7)));

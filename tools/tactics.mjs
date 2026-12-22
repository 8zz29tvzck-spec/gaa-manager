// Plays every main set-up against every other with two equal sides, to check that no single set-up beats everything.
import { createMatch, runTo, summary, defaultTactics, total } from '../engine.js'; import { buildWorld } from '../world.js'; import { CONFIG } from '../config.js'; import { MARK, PLAYS } from '../playbook.js';
const W = buildWorld('tac', 'GAL'), xi = W.teams.GAL.sheet.xi.map(i => W.players[i]), N = +(process.argv[2] || 120);
const cl = off => xi.map(p => ({ ...p, id: p.id + off })); const S = [cl(0), cl(9000)];
const side = (i, tac, pb) => ({ id: 'T' + i, name: 'T', short: 'T', xi: S[i], lines: CONFIG.slots, bench: [], tactics: tac, pb });
export const duel = (A, B, n = N, pb = null) => { let w = 0; for (let k = 0; k < n; k++) { const sw = k % 2, m = runTo(createMatch({ seed: 'd' + k + JSON.stringify([A, B]), home: side(0, sw ? B : A, sw ? null : pb), away: side(1, sw ? A : B, sw ? pb : null), neutral: true })), d = total(m.s[0].sc) - total(m.s[1].sc); w += !d ? 0.5 : (d > 0) === !sw ? 1 : 0; } return w / n; };
const D = defaultTactics(), sets = []; for (const style of ['def', 'bal', 'att']) for (const kickout of ['short', 'mixed', 'long']) for (const press of ['drop', 'mixed', 'push']) for (const range of ['low', 'normal', 'high']) sets.push({ ...D, style, kickout, press, range });
const nm = s => [s.style, s.kickout, s.press, s.range].join('/');
if (process.argv[1].endsWith('tactics.mjs')) {
  const field = sets.filter((_, i) => i % 7 === 2), res = sets.map(a => { const v = field.map(b => duel(a, b, Math.ceil(N / 4))); return [nm(a), v.reduce((x, y) => x + y) / v.length, Math.min(...v)]; }).sort((a, b) => b[1] - a[1]);
  console.log('best against a mixed field:', res.slice(0, 6).map(x => `${x[0]} ${(100 * x[1]).toFixed(0)}%`).join(', ')); console.log('worst:', res.slice(-4).map(x => `${x[0]} ${(100 * x[1]).toFixed(0)}%`).join(', '));
  const best = sets.find(s => nm(s) === res[0][0]), c = sets.map(s => [nm(s), duel(s, best, N)]).sort((a, b) => b[1] - a[1])[0]; console.log(`${nm(best)} is beaten by ${c[0]} (${(100 * c[1]).toFixed(0)}%)`);
  for (const g of ['style', 'kickout', 'press', 'range']) console.log(g, [...new Set(sets.map(s => s[g]))].map(v => { const l = res.filter(x => sets.find(s => nm(s) === x[0])[g] === v); return `${v} ${(100 * l.reduce((a, b) => a + b[1], 0) / l.length).toFixed(1)}`; }).join('  '));
  console.log('marking v nobody:', Object.keys(MARK).map(k => `${k} ${(100 * duel({ ...D, mark: k }, D, N * 6)).toFixed(0)}`).join('  '));
  for (const [l, pb] of [['new', { k: {}, tape: {} }], ['known', { k: Object.fromEntries(Object.keys(PLAYS).map(k => [k, 1])), tape: {} }], ['known but read', { k: Object.fromEntries(Object.keys(PLAYS).map(k => [k, 1])), tape: Object.fromEntries(Object.keys(PLAYS).map(k => [k, 1])) }]]) console.log('plays', l, Object.entries(PLAYS).map(([k, p]) => `${k} ${(100 * duel({ ...D, plays: { [p.f]: k } }, D, N * 4, pb)).toFixed(0)}`).join('  '));
}

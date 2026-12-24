// Real players: their real ages where we have them, nobody who has retired, and somebody to stand in goal.
import assert from 'node:assert'; import { readFileSync } from 'node:fs'; import { buildWorld } from '../world.js'; import { BORN } from '../data/ages.js'; import { PANELS } from '../data/panels.js';
const gone = readFileSync(new URL('../tools/panels_raw.txt', import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('RETIRED|')).map(l => l.split('|').slice(1, 3)), n = Object.values(BORN).reduce((a, o) => a + Object.keys(o).length, 0); let seen = 0;
for (const seed of ['one', 'two']) {
  const W = buildWorld(seed, 'KER'), all = Object.values(W.players);
  for (const p of all) { const y = p.real && BORN[p.cty]?.[p.n]; if (y) { seen++; assert.equal(p.age, 2027 - y, p.n); } assert(p.age >= 17 && p.age <= 41, `${p.n} is ${p.age}`); }
  for (const [c, name] of gone) assert(!all.some(p => p.real && p.cty === c && p.n === name), `${name} has retired`);
  for (const t of Object.values(W.teams)) { const G = t.players.map(id => W.players[id]).filter(p => p.line === 'GK'); assert(G.length >= 2, `${t.id} keepers`); if (PANELS[t.id]?.xv.length) assert(G.some(p => p.n === PANELS[t.id].xv[0]), `${t.id} first keeper`); }
}
assert(seen > 180); for (const [c, o] of Object.entries(BORN)) for (const [name, y] of Object.entries(o)) assert([...PANELS[c].xv, ...PANELS[c].subs].includes(name) && y > 1984 && y < 2009, `${name} is not on the panel`);
console.log(`panels OK: ${n} real birth years, ${seen / 2} of them on panels, ${gone.length} retired players left out`);

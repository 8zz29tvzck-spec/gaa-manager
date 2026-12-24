// Does one answer beat all the others? Plays equal sides where one always gives the same answer, against a side left to its selectors.
// node tools/setpieces.mjs [games=400]
import { createMatch, step, answer, defaultTactics, total } from '../engine.js'; import { buildWorld } from '../world.js'; import { CONFIG } from '../config.js'; import { rulesOf } from '../rules.js';
const W = buildWorld('tac', 'GAL'), xi = W.teams.GAL.sheet.xi.map(i => W.players[i]), cl = off => xi.map(p => ({ ...p, id: p.id + off })), T = [cl(0), cl(9000)], side = i => ({ id: 'T' + i, name: 'T', short: 'T', xi: T[i], lines: CONFIG.slots, bench: [], tactics: defaultTactics() });
// Answers are numbered over both sides, so ask as coach and answer from the plan; anything not in the plan goes to the selectors.
export function always(plan, comp, n) { let w = 0, d = 0; for (let k = 0; k < n; k++) { const me = k % 2, m = createMatch({ seed: 'sp' + k, home: side(0), away: side(1), neutral: true, rules: rulesOf(comp) }); m.coach = me; runTo2(m, plan); const x = (total(m.s[me].sc) - total(m.s[1 - me].sc)); d += x; w += x > 0 ? 1 : x ? 0 : 0.5; } return [w / n, d / n]; }
function runTo2(m, plan) { while (!m.done) { if (m.ask) answer(m, plan[m.ask.kind] || m.ask.def); step(m); } }
if (process.argv[1].endsWith('setpieces.mjs')) { const N = +(process.argv[2] || 400);
  for (const comp of ['NFL', 'SFC']) for (const p of [{}, { 45: 'kick' }, { 45: 'short' }, { side: 'kick' }, { side: 'short' }, { breach: 'tap' }, { breach: 'arc' }, ...(comp === 'NFL' ? [{ breach: 'blast' }] : []), { mark: 'kick' }, { mark: 'on' }, { pen: 'over' }]) { const [w, d] = always(p, comp, N); console.log(comp, JSON.stringify(p), `wins ${(100 * w).toFixed(1)}%, margin ${d.toFixed(2)}`); } }

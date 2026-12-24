// Your backroom team: five people, ability 1 to 20. A 10 changes nothing, better people help and poor ones cost you a little.
// Nobody is paid a wage here: bringing in somebody good costs an evening to persuade them and some goodwill with the board.
// Everyone is invented. Your selector is the one from the storylines (W.uni.cast.sel). State: W.staff. Every number is a game estimate.
import * as CO from './coach.js?v=20261224165913';
import { rng, hash } from './rng.js?v=20261224165913';
import { personName } from './gen.js?v=20261224165913';
import { clamp, past } from './universe.js?v=20261224165913';

export const ROLES = {
  sel: ['Selector', 'New plays are learned faster.'], phys: ['Physio', 'Injured players come back sooner.'], sc: ['Strength and conditioning', 'Legs recover faster between games.'],
  anal: ['Analyst', 'Rivals take longer to read your plays.'], lia: ['Player liaison', 'Spirits recover faster, and players are easier to talk round.'],
};
const KEYS = Object.keys(ROLES), d = a => (a - 10) / 10;
const make = (r, W, role, lo, hi) => { const g = r.chance(0.35) ? 'F' : 'M'; return { role, n: personName(r, g), g, a: r.int(lo, hi) }; };
export function ensure(W) {
  if (!W.uni || !W.user) return null;
  if (!W.staff || W.staff.cty !== W.user) { const r = rng(hash(W.seed, 'staff', W.user, W.year)), mid = clamp(Math.round((W.teams[W.user].rep - 40) / 4.5), 6, 11); W.staff = { cty: W.user, list: KEYS.slice(1).map(k => make(r, W, k, mid - 2, mid + 3)), pool: null }; }
  const s = W.staff; if (s.pool?.y !== W.year) { const r = rng(hash(W.seed, 'staffpool', W.year, W.user)); s.pool = { y: W.year, list: KEYS.flatMap(k => [make(r, W, k, 8, 12), make(r, W, k, 11, 18)]).map((x, i) => ({ ...x, id: i })) }; } return s;
}
export const head = (W, role) => (role === 'sel' ? (W.uni ? { role: 'sel', ...W.uni.cast.sel } : null) : ensure(W)?.list.find(x => x.role === role) || null);
export const team = W => KEYS.map(k => head(W, k)).filter(Boolean);
const ab = (W, k) => head(W, k)?.a ?? 10;
export const word = a => (a >= 17 ? 'One of the best in the country' : a >= 14 ? 'Very good' : a >= 11 ? 'Good' : a >= 9 ? 'Solid' : a >= 7 ? 'Learning' : 'Out of their depth');
export const learn = W => 1 + 0.3 * d(ab(W, 'sel')), tapeMult = W => 1 - 0.3 * d(ab(W, 'anal')) - (past(W, 'analyst') ? 0.05 : 0), condBonus = W => 2.5 * d(ab(W, 'sc')), healChance = W => Math.max(0, 0.06 + 0.2 * d(ab(W, 'phys'))), lift = W => 0.5 * d(ab(W, 'lia')), pull = W => 2 * d(ab(W, 'lia'));
export const cost = x => Math.max(1, Math.round((x.a - 6) * 0.6)); // board goodwill
export function hire(W, id) { // costs an evening and some goodwill; the person they replace is thanked and goes
  const s = ensure(W), x = s.pool.list.find(y => y.id === id); if (!x || W.mv.ev < 1) return ''; W.mv.ev--; W.board.conf = clamp(W.board.conf - cost(x), 0, 100); s.pool.list = s.pool.list.filter(y => y !== x); const old = head(W, x.role);
  if (x.role === 'sel') W.uni.cast.sel = { n: x.n, g: x.g, a: x.a }; else { s.list = s.list.filter(y => y.role !== x.role); s.list.push({ role: x.role, n: x.n, g: x.g, a: x.a }); }
  return `${x.n} joins your backroom team.${old ? ` You thank ${old.n} for everything.` : ''}`;
}
export function staffWeek(W) { if (!ensure(W)) return; const r = rng(hash(W.seed, 'staffweek', W.year, W.wk)), c = condBonus(W), h = healChance(W) + CO.has(W, 'heal'), l = lift(W); for (const pid of W.teams[W.user].players) { const p = W.players[pid]; if (p.inj > 1 && r.chance(h)) p.inj--; p.cond = clamp(p.cond + c + CO.has(W, 'fresh'), 40, 100); if ((p.mo ?? 60) < 60 || l < 0) p.mo = clamp((p.mo ?? 60) + l, 5, 100); } }

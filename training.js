// What you do with the week. One choice, and it stays until you change it: rest, running, set plays, the young lads or a bit of everything.
// Also the club games you can go to once your own season is over, which fill a notebook of men to ring in the winter.
// State: W.tr = { cty, k, base, say, watch }. Every number is a game estimate.
import { rng, hash } from './rng.js?v=20261224170757';
import { ratingFor, makePlayer, resetIds, getNextId } from './gen.js?v=20261224170757';
import { clamp, shift } from './universe.js?v=20261224170757';
import { outOf } from './season.js?v=20261224170757';

export const PLAN = {
  mix: ['A bit of everything', 'Nothing gained, nothing lost.'],
  rest: ['Rest', 'Fresher legs for the next game. Set plays barely move on.'],
  run: ['Hard running', 'Heavy legs this week. Games take less out of them for months.'],
  plays: ['Set plays', 'The plays you carry are learned much faster. A little tiring.'],
  kids: ['The young lads', 'Brings on players of 22 and under. Set plays suffer.'],
};
const COND = { mix: 0, rest: 9, run: -9, plays: -2, kids: -2 };
const LEARN = { mix: 1, rest: 0.3, run: 0.6, plays: 1.9, kids: 0.4 };
const BASE = { up: 0.16, fade: 0.025, saves: 0.28 }; // saves: how much less a match takes out of a fully fit panel
const KID_CHANCE = 0.55, KID_AGE = 22, NOTEBOOK = 4;

export function ensure(W) {
  if (!W.tr || W.tr.cty !== W.user) W.tr = { cty: W.user, k: 'mix', base: 0, say: '', watch: [] };
  return W.tr;
}
export const plan = W => ensure(W).k;
export function setPlan(W, k) { if (PLAN[k]) ensure(W).k = k; }
export const learn = W => LEARN[plan(W)];
export const matchLoad = W => 1 - BASE.saves * ensure(W).base;
export const fitWord = v => (v >= 0.75 ? 'as fit as any panel in the country' : v >= 0.45 ? 'well conditioned' : v >= 0.15 ? 'getting there' : 'none yet');
const squad = W => W.teams[W.user].players.map(id => W.players[id]);
// Average condition of the men picked to start.
export function legsOf(W, id) {
  const l = (W.teams[id].sheet?.xi || []).map(pid => W.players[pid]).filter(Boolean);
  return l.length ? Math.round(l.reduce((s, p) => s + p.cond, 0) / l.length) : 100;
}

export function trainWeek(W) {
  const T = ensure(W), k = T.k, r = rng(hash(W.seed, 'train', W.year, W.wk));
  for (const p of squad(W)) if (!p.inj) p.cond = clamp(p.cond + COND[k], 40, 100);
  T.base = clamp(T.base + (k === 'run' ? BASE.up : -BASE.fade), 0, 1);
  T.say = ''; T.saw = '';
  if (k !== 'kids') return;
  const pool = squad(W).filter(p => p.age <= KID_AGE && !p.inj && ratingFor(p) < p.pot);
  if (pool.length && r.chance(KID_CHANCE)) { const p = r.pick(pool); shift(p, 1); T.say = `${p.n} is coming on. He is up to ${ratingFor(p)}.`; }
}
// What a sensible coach would do this week. Used when you hand training over.
export function sensible(W) {
  const soon = W.fx.some(f => !f.res && f.wk >= W.wk && f.wk <= W.wk + 1 && (f.h === W.user || f.a === W.user)), legs = legsOf(W, W.user);
  if (soon && legs < 72) return 'rest';
  if (!soon && !seasonDone(W) && ensure(W).base < 0.8) return 'run';
  if (Object.values(W.tactics[W.user]?.plays || {}).some(x => x && (W.pb?.k?.[x] ?? 0) < 0.85)) return 'plays';
  return seasonDone(W) ? 'kids' : 'mix';
}

// ---------- club games, once your county is out ----------
export const seasonDone = W => W.comps.SFC.teams.length > 0 && !!(outOf(W, W.user, 'SFC') || outOf(W, W.user, 'TC'));
export const canWatch = W => !!W.uni && seasonDone(W) && W.mv?.ev > 0;
const WIDTH = [0, 6, 3, 1];
// What you make of him so far: a range that always holds his real rating, and narrows each time you see him.
export function verdict(w) { const v = ratingFor(w.p), d = WIDTH[Math.min(w.seen, 3)], lo = v - d + Math.round(w.off * d); return d <= 1 ? `${v}` : `${lo} to ${lo + d * 2}`; }
export function watch(W, i = null) { // i: someone in the notebook to see again; null: a new game
  const T = ensure(W); if (!canWatch(W)) return '';
  if (i !== null) { const w = T.watch[i]; if (!w || w.seen >= 3) return ''; W.mv.ev--; w.seen++; return `You go to see ${w.p.n} again. You would put him at ${verdict(w)}.`; }
  if (T.watch.length >= NOTEBOOK) return '';
  W.mv.ev--; T.n = (T.n || 0) + 1;
  const r = rng(hash(W.seed, 'clubgame', W.year, W.user, T.n));
  resetIds(W.pid);
  const p = makePlayer(r, '', r.pick(['FB', 'HB', 'MF', 'HF', 'FF', 'GK']), W.teams[W.user].rep - 9 + r.normal(0, 5), r.int(19, 26));
  W.pid = getNextId();
  const w = { p, seen: 1, off: r.next() * 1.6 - 0.8 }; T.watch.push(w);
  return `A wet Friday and a good crowd. ${p.n}, ${p.age}, catches your eye. Somewhere from ${verdict(w)}, you think.`;
}
export function forget(W, i) { ensure(W).watch.splice(i, 1); }
export const full = W => ensure(W).watch.length >= NOTEBOOK;
// In the winter the notebook becomes men you can ring.
export function takeWatched(W) {
  const T = ensure(W), out = T.watch.map(w => { w.p.age++; w.p.link = 'you went to see him play for his club'; W.players[w.p.id] = w.p; return { pid: w.p.id, link: w.p.link, also: [], own: 0, from: W.user, seen: w.seen }; });
  T.watch = []; T.base = Math.round(T.base * 40) / 100; return out;
}

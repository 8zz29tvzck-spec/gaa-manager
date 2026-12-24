// You as a manager: experience from every game, and a skill to choose at each level. It goes with you from county to county.
// State: W.uni.co = { xp, lv, own, last }. No game imports beyond config and rng, so any module can ask has(). Every size is a game estimate.
import { CONFIG } from './config.js?v=20261224165913';
import { rng, hash } from './rng.js?v=20261224165913';

const C = CONFIG.coach;
export const GROUPS = { field: 'On the field', people: 'People', county: 'The county' };
// id: [group, name, what it does]. The sizes are in CONFIG.coach.skill, and each one is read by the system it changes.
export const SKILLS = {
  quick: ['field', 'Quick study', 'Set plays are learned faster'],
  speech: ['field', 'Big speech', 'Good half-time talks land harder'],
  voice: ['field', 'Voice that carries', 'Your shouts last longer'],
  fresh: ['field', 'Fresh legs', 'Players recover more condition each week'],
  heal: ['field', 'Careful hands', 'Injured players have a better chance of being back early'],
  youth: ['people', 'Good with young lads', 'Players of 23 and under improve more over a winter'],
  late: ['people', 'Late bloomers', 'Players from 24 to 28 improve more over a winter'],
  calm: ['people', 'Steady hand', 'Bad days cost less morale'],
  loyal: ['people', 'Worth staying for', 'Talks with your own players start on better terms'],
  trust: ['people', 'Players\' manager', 'Your leaders come to trust you sooner'],
  draw: ['people', 'Big name', 'Players who could declare for you start out keener'],
  board: ['county', 'Boardroom manner', 'Defeats cost less with the board'],
  fans: ['county', 'Crowd favourite', 'Good results win the public over faster'],
  eve: ['county', 'Never home', 'More evenings each week for players and club games'],
  goal: ['county', 'Goal driven', 'Targets earn more experience'],
};
const UNIT = { voice: v => `${v} minutes`, fresh: v => `${v} points`, loyal: v => `${v} points`, draw: v => `${v} points`, eve: v => `${v} evening` };
export const text = id => `${SKILLS[id][2]} (+${UNIT[id] ? UNIT[id](C.skill[id]) : `${Math.round(C.skill[id] * 100)}%`}).`.replace(/(cost less.*)\(\+/, '$1(−');

const fresh = () => ({ xp: 0, lv: 0, own: [], last: null });
// A career begun before this existed starts with credit for the games already won.
export function state(W) {
  if (!W.uni) return fresh();
  if (!W.uni.co) { const co = W.uni.co = fresh(); add(co, Math.min(C.credit, (W.uni.tot?.w || 0) * C.xp.win / 2)); }
  return W.uni.co;
}
// How much a skill is worth right now: its size if you have it, 0 if not.
export const has = (W, id) => (W?.user && W.uni?.co?.own?.includes(id) ? C.skill[id] : 0);
export const need = lv => C.level[0] + C.level[1] * lv;
export const top = Object.keys(SKILLS).length;
function add(co, v) { co.xp += Math.round(v); while (co.lv < top && co.xp >= need(co.lv)) { co.xp -= need(co.lv); co.lv++; } }
export const due = W => Math.min(top, state(W).lv) - state(W).own.length;

// Adds experience and remembers what this week earned: last = { at, L: [[why, xp]], from, to }
const stamp = W => W.year * 60 + W.wk;
export function earn(W, L) {
  const co = state(W), from = co.lv, at = stamp(W); L = L.filter(x => x[1] > 0); if (!L.length) return;
  L.forEach(x => add(co, x[1]));
  co.last = co.last?.at === at ? { at, L: [...co.last.L, ...L], from: co.last.from, to: co.lv } : { at, L, from, to: co.lv };
}
// up: how much stronger they were rated. ko: a knockout game.
export function game(W, won, drew, up, ko) {
  const X = C.xp; if (!W.user || !W.uni) return;
  earn(W, [[won ? 'Win' : drew ? 'Draw' : 'Lessons from a defeat', won ? X.win : drew ? X.draw : X.loss], ['Beat a stronger side', won && up >= 3 ? X.upset : 0], ['Knockout win', won && ko ? X.ko : 0]]);
}
// Three to choose from, one from each group while there are any left. The same three until you choose.
export function offer(W) {
  const co = state(W), r = rng(hash(W.seed, 'skill', co.own.length)), left = Object.keys(SKILLS).filter(k => !co.own.includes(k));
  const out = Object.keys(GROUPS).map(g => left.filter(k => SKILLS[k][0] === g)).filter(L => L.length).map(L => r.pick(L));
  while (out.length < Math.min(3, left.length)) out.push(r.pick(left.filter(k => !out.includes(k))));
  return out;
}
export function learn(W, id) { if (due(W) < 1 || !offer(W).includes(id)) return false; state(W).own.push(id); return true; }

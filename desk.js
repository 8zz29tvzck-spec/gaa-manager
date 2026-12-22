// The desk: things people bring to you that need an answer. Each kind registers how it reads and what each answer does,
// so storylines, leaders and incidents all wait in one place, run out in one way, and can be handled by the same screens.
// State lives in W.desk: { id, q: [{ id, k, until, ... }] }. No DOM here.
import { rng, hash } from './rng.js?v=20261222053139';
import * as ST from './stories.js?v=20261222053139';

export function register(k, o) { (register.k ||= {})[k] = o; } // a function property, so modules can register in any load order
const state = W => W.desk || (W.desk = { id: 0, q: [] });
export const clock = W => W.year * 60 + W.wk;
export function ask(W, k, o, weeks = 2) { const D = state(W), a = { id: ++D.id, k, until: clock(W) + weeks + 1, ...o }; D.q.push(a); return a; }
const read = (W, a) => { try { return register.k[a.k]?.view(W, a) || null; } catch { return null; } }; // someone it is about may have left
// Everything waiting: { id, type, t: title, x: text, ch: [[label, note]], def, left: weeks }
export function waiting(W) {
  if (!W.uni) return [];
  const now = clock(W);
  return [...ST.pending(W).map(({ s, d }) => ({ id: 's' + s.id, type: 'story', k: s.k, step: s.step, t: d.t, x: d.x, ch: d.ch.map(c => [c[0], c[1]]), def: d.def || 0, left: s.until - now })),
    ...state(W).q.map(a => { const d = read(W, a); return d && { id: 'd' + a.id, type: a.k, t: d.t, x: d.x, ch: d.ch, def: d.def || 0, left: a.until - now, a }; }).filter(Boolean)];
}
export function answer(W, id, i) {
  if (id[0] === 's') return ST.choose(W, +id.slice(1), i);
  const D = state(W), a = D.q.find(x => 'd' + x.id === id), d = a && read(W, a); if (!d || !d.ch[i]) return null;
  D.q = D.q.filter(x => x !== a);
  return register.k[a.k].answer(W, a, i, rng(hash(W.seed, 'desk', a.id, W.year, i))) || 'Done.';
}
// Once a week: drop what no longer applies, and let your selector answer what you left too long.
export function deskWeek(W) {
  const D = state(W), out = [];
  for (const a of D.q.slice()) {
    const d = read(W, a); if (!d) { D.q = D.q.filter(x => x !== a); continue; }
    if (clock(W) >= a.until) { const i = d.def || 0, say = answer(W, 'd' + a.id, i); out.push(`You did not answer "${d.t}", so your selector did: ${d.ch[i][0].toLowerCase()}. ${say}`); }
  }
  return out;
}
// Dismissing only hides something: nothing is decided, and it can be brought back until it lapses.
export const isHidden = (W, key) => (state(W).hid || []).includes(key);
export function hide(W, keys, live) { const D = state(W); D.hid = [...new Set([...(D.hid || []), ...keys])].filter(k => live.includes(k)); }
export const unhide = W => { state(W).hid = []; };
export const clear = W => { if (W.desk) { W.desk.q = []; W.desk.hid = []; } };

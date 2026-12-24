// Handing decisions to your backroom team: one at a time, or a whole kind of decision for good. How good the calls are depends on
// who makes them. The biggest ones always stay with you: promises, storylines that run on, who joins and who leaves, and
// your leaders when they want it out in the open. State: W.staff.dg = { on, log, fresh }.
import { rng, hash } from './rng.js?v=20261224140132';
import * as STAFF from './staff.js?v=20261224140132';
import * as DESK from './desk.js?v=20261224140132';
import * as LD from './leaders.js?v=20261224140132';
import { clamp } from './universe.js?v=20261224140132';
import { squadOf } from './world.js?v=20261224140132';
import { ratingFor, legs } from './gen.js?v=20261224140132';
import { sheetIssues, fit } from './club.js?v=20261224140132';
import { SCANDALS } from './scandals.js?v=20261224140132';
import * as TR from './training.js?v=20261224140132';
import { book } from './playbook.js?v=20261224140132';

export const DUTIES = {
  team: ['Late changes to the team', 'sel', 'Replaces injured men and rests tired ones when the man behind him would do better. Your picks come back in when they are right.'],
  train: ['Training', 'sc', 'Chooses what to work on each week. A poor one picks at random now and then.'],
  scout: ['Scouting reports', 'anal', 'A full report on the next opponent without costing you an evening. A poor analyst misses some weeks.'],
  lead: ['Requests from the leaders', 'lia', 'Dinners, days out and tired legs. Anything serious still comes to you.'],
  trouble: ['Small bits of trouble', 'lia', 'Goats, group chats and misspelled jerseys. Anything that could come back to bite you stays with you.'],
  colour: ['Around the panel', 'sel', 'Buses, boots, floods and podcasts.'],
};
// Only stories that end with the answer. Everything that runs on, or could cost you your job, is yours.
const MINE = { trouble: ['groupchat', 'goat', 'karaoke', 'jersey', 'twin', 'streaker', 'pond'], colour: ['boots', 'bus', 'profile', 'flood', 'podcast'] };
const data = W => { const s = STAFF.ensure(W); return s && (s.dg || (s.dg = { on: {}, log: [], fresh: 0 })); };
export const get = W => data(W) || { on: {}, log: [], fresh: 0 };
export const holder = (W, k) => STAFF.head(W, DUTIES[k][1]);
export const isOn = (W, k) => !!get(W).on[k];
export function set(W, k, on) { const g = data(W); if (on) g.on[k] = 1; else delete g.on[k]; }
export function dutyOf(d) { if (d.type === 'lead') return ['air', 'keep', 'pick'].includes(d.a.sub) ? null : 'lead'; if (d.type !== 'story') return null; return Object.keys(MINE).find(k => MINE[k].includes(d.k) && d.step === 'a') || null; }
// What can never be dismissed: a leader who needs you, a scandal that could cost you, and anything about a player leaving.
export const big = d => (d.type === 'board' ? true : d.type === 'lead' ? ['air', 'keep', 'pick'].includes(d.a.sub) : d.type === 'story' && d.k in SCANDALS && !dutyOf(d));
export const odds = a => clamp(0.37 + a * 0.03, 0.4, 0.97); // how often they make the call you would want
export const judgement = a => (a >= 17 ? 'rarely gets one wrong' : a >= 13 ? 'has good judgement' : a >= 9 ? 'gets most of them right' : 'is hit and miss');
function log(W, by, t) { const g = data(W); g.log.unshift({ y: W.year, w: W.wk, by: by.n, t }); g.log.length = Math.min(g.log.length, 12); g.fresh = Math.min(12, (g.fresh || 0) + 1); return t; }
const mood = W => { const s = squadOf(W, W.user); return s.reduce((t, p) => t + (p.mo ?? 60) * 2.2 + p.cond * 0.7 + (p.inj ? -6 : 0) + ratingFor(p), 0) / s.length; };
const worth = W => W.board.conf * (W.board.conf < 40 ? 1.6 : 1) + W.uni.fans * 0.5 + mood(W) + LD.ensure(W).trust * 0.6; // what a sensible person would weigh up
// Try each answer on a copy of the world, rank them, and let the person's ability decide whether they pick the best one.
export function rank(W, id, n) { return [...Array(n).keys()].map(i => { const C = JSON.parse(JSON.stringify(W)); DESK.answer(C, id, i); return [i, worth(C)]; }).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
export function decide(W, id) {
  const d = DESK.waiting(W).find(x => x.id === id), k = d && dutyOf(d), by = k && holder(W, k); if (!by) return null;
  const R = rank(W, id, d.ch.length), r = rng(hash(W.seed, 'dg', id, W.year, by.n)), i = r.chance(odds(by.a)) ? R[0] : r.pick(R.slice(1)), say = DESK.answer(W, id, i);
  return { by, i, best: i === R[0], text: log(W, by, `${d.t}: ${d.ch[i][0].toLowerCase()}. ${say}`) };
}
const LINES = ['GK', 'FB', 'FB', 'FB', 'HB', 'HB', 'HB', 'MF', 'MF', 'HF', 'HF', 'HF', 'FF', 'FF', 'FF'], TIRED = 66;
const now = (p, i) => fit(p, LINES[i]) * legs(p); // what he is worth this weekend, tired legs included, the same sum the match engine does
export function fixTeam(W) {
  const by = holder(W, 'team'), g = data(W), t = W.teams[W.user], r = rng(hash(W.seed, 'fix', W.year, W.wk)), out = []; if (!by || !t.sheet) return null;
  const S = t.sheet, own = p => p && p.cty === W.user, swap = (i, q) => { const old = W.players[S.xi[i]], j = S.bench.indexOf(q.id); S.xi[i] = q.id; if (j >= 0) { if (own(old) && !old.inj) S.bench[j] = old.id; else S.bench.splice(j, 1); } };
  // Your own picks come straight back in when they are right again, unless you have changed the place yourself since.
  g.cover = (g.cover || []).filter(([i, pid, q]) => { const p = W.players[pid]; if (S.xi[i] !== q || !own(p) || S.xi.includes(pid)) return false; if (p.inj || now(p, i) < now(W.players[q], i) - 2) return true; swap(i, p); out.push(`${p.n} is back in`); return false; });
  S.xi.forEach((pid, i) => {
    const p = W.players[pid], bad = !own(p) || p.inj, spent = !bad && p.cond < TIRED && i > 0; if (!bad && !spent) return;
    const c = squadOf(W, W.user).filter(q => !q.inj && !S.xi.includes(q.id)).sort((a, b) => now(b, i) - now(a, i)).slice(0, 3); if (!c.length || (spent && (LD.ids(W).includes(pid) || now(c[0], i) < now(p, i) + 1))) return;
    const q = r.chance(odds(by.a)) ? c[0] : r.pick(c), first = g.cover.find(x => x[0] === i); swap(i, q); if (first) first[2] = q.id; else if (own(p)) g.cover.push([i, pid, q.id]); out.push(own(p) ? `${q.n} in for ${p.n}` : `${q.n} comes in`);
  });
  return out.length ? log(W, by, `Team changes: ${out.join(', ')}.`) : null;
}
export function scoutFor(W) { const by = holder(W, 'scout'), f = W.fx.find(x => x.wk === W.wk && !x.res && (x.h === W.user || x.a === W.user)); if (!by || !f || book(W).scout === f.id) return null; if (!rng(hash(W.seed, 'scout', f.id)).chance(odds(by.a))) return null; book(W).scout = f.id; return log(W, by, `A full report on ${W.teams[f.h === W.user ? f.a : f.h].name} is ready.`); }
export function trainFor(W) { const by = holder(W, 'train'), r = rng(hash(W.seed, 'trainfor', W.year, W.wk)); if (by) TR.setPlan(W, r.chance(odds(by.a)) ? TR.sensible(W) : r.pick(Object.keys(TR.PLAN))); }
// Everything you have handed over. Safe to call at any time.
export function run(W) {
  if (!data(W) || W.uni.end?.sacked) return []; const out = [];
  for (const d of DESK.waiting(W)) { const k = dutyOf(d); if (k && isOn(W, k)) { const x = decide(W, d.id); if (x) out.push(x.text); } }
  if (isOn(W, 'team') && (data(W).cover?.length || sheetIssues(W, W.user).length || W.teams[W.user].sheet?.xi.some(id => W.players[id]?.cond < TIRED))) { const x = fixTeam(W); if (x) out.push(x); }
  if (isOn(W, 'train')) trainFor(W);
  if (isOn(W, 'scout')) { const x = scoutFor(W); if (x) out.push(x); } return out;
}

// The sideline: shouts, called plays, and the bigger decisions that stop the match for you. Pure rules and wording, no DOM.
// The engine asks this file what a shout is worth. Every number is a game estimate and lives in CONFIG.bench.
import { CONFIG } from './config.js?v=20261224164239';
import { PLAYS } from './playbook.js?v=20261224164239';
import { legs } from './gen.js?v=20261224164239';

const B = CONFIG.bench, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), pct = v => `${Math.round(v * 100)}%`;
const total = sc => sc.g * CONFIG.score.goal + sc.p;
// How much a man has left, and a side: 1 is fresh.
export function energy(m, o) { const mins = (m.t - o.from) / 60, rate = 0.0062 - o.p.a.stamina * 0.000042; return clamp(1 - mins * rate, 0.55, 1); }
export const energyOf = (m, i) => { const l = m.s[i].on.filter(o => o.line !== 'GK'); return l.reduce((s, o) => s + energy(m, o) * (0.5 + 0.5 * legs(o.p)), 0) / Math.max(1, l.length); };
const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`, sur = n => n.slice(n.indexOf(' ') + 1);

// n: name. d: what it does and costs. on: 1 = about your attack, -1 = about your defence. say: how it lands, from well to badly.
export const SHOUTS = {
  settle: { n: 'Settle it down', d: 'Better shots, but fewer of them. Best after a run of wides.', on: 1, say: ['They needed to hear that.', 'Heads nod. Back to basics.', 'They were not rushing it anyway.'] },
  fast: { n: 'Move it early', d: 'More chances, worse shots, and it tires your own. Best when their legs are going first.', on: 1, say: ['They are already a yard behind.', 'The ball starts to move.', 'Their legs are fine. It is all a bit frantic.'] },
  feed: { n: 'Give it to...', d: 'One forward gets the ball far more. They work it out after a few shots.', on: 1, say: ['And he wants it.', 'And he wants it.', 'And he wants it.'] },
  tight: { n: 'Get in their faces', d: 'Fewer shots for them, more frees and cards for you. Takes energy.', on: -1, say: ['Every one of them is touch-tight.', 'They tighten up.', 'They are too tired to get near anybody.'] },
  mind: { n: 'Mind the house', d: 'Cuts out goals, but gives them the space in front. Best when they are getting in.', on: -1, say: ['The gap down the middle is gone.', 'Bodies back on the square.', 'Nobody was getting in anyway.'] },
  lift: { n: 'Ask for more', d: 'Everyone lifts. Best when behind or just scored against. Falls flat when you are well up.', on: 0, say: ['That got a reaction.', 'A few heads come up.', 'That went down badly. They thought they were going well.'] },
};
const lead = (m, i) => total(m.s[i].sc) - total(m.s[1 - i].sc);
const lately = (m, mins, f) => m.ev.filter(e => e.t >= m.t - mins * 60 && e.side >= 0 && f(e)).length;
const wides = (m, i) => lately(m, 12, e => e.side === i && ['wide', 'wide2', 'freewide', 'lost'].includes(e.type)), sights = (m, i) => lately(m, 15, e => e.side !== i && ['goal', 'save', 'penalty'].includes(e.type)), hurt = (m, i) => lately(m, 6, e => e.side !== i && ['goal', 'two', 'free2'].includes(e.type));

// How well a shout suits the moment. 1 = as described, below 1 = little to gain, below 0 = it backfires.
export function fit(m, i, k) {
  const d = lead(m, i), us = energyOf(m, i), them = energyOf(m, 1 - i);
  if (k === 'settle') return [0.45, 0.85, 1.25][wides(m, i)] ?? 1.45;
  if (k === 'fast') return clamp(0.8 + (us - them) * 7 + (0.86 - them) * 2.5, 0.3, 1.45);
  if (k === 'tight') return clamp(0.95 + (us - 0.85) * 5, 0.3, 1.25);
  if (k === 'mind') return [0.5, 1.1][sights(m, i)] ?? 1.4;
  if (k === 'lift') return d < -12 ? 0.5 : d < 0 || hurt(m, i) ? 1.25 : d <= 4 ? 0.6 : -0.6;
  return 1;
}
// The facts that matter for each one. The judgement stays yours.
export function facts(m, i, k) {
  const d = lead(m, i), at = d > 0 ? `${d} up` : d < 0 ? `${-d} down` : 'Level';
  if (k === 'settle') return `${plural(wides(m, i), 'miss', 'misses')} in 12 minutes`;
  if (k === 'fast') return `Legs: yours ${pct(energyOf(m, i))}, theirs ${pct(energyOf(m, 1 - i))}`;
  if (k === 'tight') return `Your legs are at ${pct(energyOf(m, i))}`;
  if (k === 'mind') return `${plural(sights(m, i), 'sight')} of your goal in 15 minutes`;
  if (k === 'lift') return hurt(m, i) ? `${at}, and just hurt` : at;
  return 'Pick a forward';
}
// Who is worth more ball: what they have done today, and what they can do.
export const hands = (m, i) => m.s[i].on.filter(o => ['HF', 'FF', 'MF'].includes(o.line) && !m.s[i].bin.some(b => b.id === o.p.id)).map(o => { const s = m.ps[o.p.id]; return [o, o.p.a.kick + (o.line === 'FF' ? 4 : o.line === 'MF' ? -8 : 0) + s.g * 3 + s.p * 1.5 - s.w * 2]; }).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
export const newBox = () => ({ sh: null, nx: null, left: B.shouts, plays: B.plays, log: [], own: 0, dq: {}, ord: null });
export const shoutBlock = b => (b.sh ? 'They are still on your last shout.' : b.left < 1 ? 'That is all they will listen to this half.' : '');
export const callBlock = b => (b.nx ? 'A play is already called.' : b.plays < 1 ? 'No more called plays this half.' : '');
const short = n => (n.includes(' ') ? `${n[0]}. ${sur(n)}` : n);
// By surname, unless two men out there share it.
const byName = (on, id) => { const n = on.find(o => o.p.id === id)?.p.n; return !n ? 'him' : on.filter(o => sur(o.p.n) === sur(n)).length > 1 ? n : sur(n); };
export const shoutName = (m, i, s) => (s.k === 'feed' ? `Give it to ${byName(m.s[i].on, s.id)}` : SHOUTS[s.k].n);

// ---------- effects ----------
// What a shout does to one number: 1 when there is none. good grows with how well it suits the moment, cost never changes.
export function sx(sd, key) {
  const s = sd.box?.sh; if (!s) return 1; const F = B.fx[s.k], g = F.good[key], c = F.cost[key];
  return (g === undefined ? 1 : Math.max(0.3, 1 + (g - 1) * s.s)) * (c ?? 1);
}
const snap = (m, i) => { const s = m.s[i].sc; return { sh: s.sh, w: s.w, pts: total(s), g: s.g }; };
export function shout(m, i, k, id = null) { // returns the line for the commentary, or null if they will not listen
  const sd = m.s[i], b = sd.box, n = b.log.filter(q => q.k === k && (k !== 'feed' || q.id === id)).length; if (!SHOUTS[k] || shoutBlock(b) || (k === 'feed' && !sd.on.some(o => o.p.id === id))) return null;
  const f = fit(m, i, k), s = Math.round(f * (B.again[n] ?? B.again[B.again.length - 1]) * 100) / 100, log = { k, id, t: m.t, s };
  b.sh = { k, id, s, n: 0, until: m.t + (B.mins + (sd.voice || 0)) * 60, log, was: [snap(m, 0), snap(m, 1)] }; b.left--; b.log.push(log); if (k === 'fast' || k === 'tight') for (const o of sd.on) o.from -= B.tire * 60;
  return `"${shoutName(m, i, b.sh)}!" ${n && f > 0 ? (k === 'feed' ? 'They have seen this one.' : 'They have heard it before, though.') : SHOUTS[k].say[s >= 1.05 ? 0 : s >= 0.6 ? 1 : 2]}`;
}
// It wears off. Says what happened while it was on.
export function worn(m, i) {
  const b = m.s[i].box, s = b.sh, a = SHOUTS[s.k].on < 0 ? 1 - i : i, now = snap(m, a), was = s.was[a], pts = now.pts - was.pts, name = shoutName(m, i, s); b.sh = null;
  s.log.txt = `${s.k === 'feed' ? `He had ${plural(s.n, 'shot')}. ` : ''}${m.s[a].short}: ${plural(now.sh - was.sh, 'shot')}, ${plural(pts, 'point')}.`; s.log.name = name; return `"${name}" has worn off. ${s.log.txt}`;
}
// A side with nobody shouting for it (rivals, and your own selectors when you are not watching) judges the moment fairly well, not perfectly.
export function rival(m, i, r) {
  const sd = m.s[i], b = sd.box, late = m.t > m.half * 90; if (shoutBlock(b) || !r.chance(B.rival + (late ? 0.03 : 0))) return null; const wise = 0.8 + (sd.coach || 12) / 12;
  return r.weighted(['settle', 'fast', 'tight', 'mind', 'lift'].map(k => [k, Math.max(0.02, fit(m, i, k) - 0.35) ** wise * (b.log.some(q => q.k === k) ? 0.3 : 1)]));
}

// A kick-out call made on the day, for the men it is made against: worth more than the same setting left on from the start, for good and bad.
const READ = { short: { push: -0.1, drop: 0.07 }, long: { push: 0.07, drop: -0.09 }, mixed: {} };
export const called = (ours, theirs) => (ours.ord?.kickout || theirs.ord?.press ? READ[ours.kickout][theirs.press] || 0 : 0);

// ---------- the decisions that stop the match ----------
// opts(c): the choices. pick: what the sideline does left alone. ask: the question. An order (tac, slow) lasts for the minutes given in for.
const long = o => o.p.a.range, fit15 = sd => sd.on.filter(o => o.line !== 'GK' && !sd.bin.some(b => b.id === o.p.id)), top = (sd, f) => fit15(sd).reduce((x, o) => (f(o) > f(x) ? o : x));
const HOW = { short: 'short', mixed: 'mixing them up', long: 'long' }, PRESS = { push: 'pushing up on you', mixed: 'mixing it up', drop: 'dropping off' };
export const DECIDE = {
  up: { t: 'Their kick-out', for: 14, ask: c => `They have kept ${c.kw} of ${c.ko}, and they are going ${HOW[c.foe.kickout]}. What do you do about the next few?`, opts: () => [
    { v: 'push', label: 'Push up on them', note: 'Squeezes a short one. Leaves room behind if they go long.', tac: { press: 'push' } },
    { v: 'drop', label: 'Drop bodies in under it', note: 'Good against the long one. Gives the short one away.', tac: { press: 'drop' } },
    { v: 'same', label: 'Leave it as it is', note: 'Trust the plan.' }], pick: c => ({ short: 'push', long: 'drop' }[c.foe.kickout] || 'same') },
  own: { t: 'Our kick-out', for: 14, ask: c => `You have kept ${c.kw} of ${c.ko}, and they are ${PRESS[c.foe.press]}. Where does the next one go?`, opts: c => [
    { v: 'short', label: 'Short to a corner', note: 'Usually kept. Lose one and they are in on goal.', tac: { kickout: 'short' } },
    { v: 'long', label: `Long on top of ${top(c.sd, o => o.p.a.catch + (o.line === 'MF' ? 6 : 0)).p.n}`, note: 'A fight for it, but win it and you are away.', tac: { kickout: 'long' } },
    { v: 'mixed', label: 'Keep them guessing', note: 'A bit of both.', tac: { kickout: 'mixed' } }], pick: c => ({ push: 'long', drop: 'short' }[c.foe.press] || 'mixed') },
  man: { t: 'A man in the bin', for: 10, ask: c => `You are down to fourteen for ten minutes. How do you get through it?`, opts: () => [
    { v: 'kill', label: 'Kill the clock', note: 'Hold the ball and get bodies back. Fewer chances for everybody.', tac: { style: 'def', range: 'low' }, slow: 1.6 },
    { v: 'same', label: 'Play as you were', note: 'With a gap in it.' },
    { v: 'go', label: 'Go at them anyway', note: 'More chances at both ends.', tac: { style: 'att' } }], pick: (c, mg, mn) => (mg >= 0 ? 'kill' : mg < -4 && mn > 50 ? 'go' : 'same') },
  extra: { t: 'They are a man down', for: 10, ask: () => 'You have ten minutes with an extra man. How do you use it?', opts: () => [
    { v: 'push', label: 'Push up and go for the kill', note: 'More chances, and more room behind you.', tac: { press: 'push', style: 'att' }, slow: 0.9, up: 0.05 },
    { v: 'wait', label: 'Work the free man', note: 'Patient, and only the good shot.', tac: { range: 'low', kickout: 'short' }, good: 1.1 },
    { v: 'same', label: 'Change nothing', note: 'Do not get carried away.' }], pick: (c, mg) => (mg < 0 ? 'push' : 'wait') },
  subs: { t: 'The bench', ask: c => `Your legs are at ${pct(c.legs)}, theirs at ${pct(c.legs2)}, and you have ${c.left} changes left. When do you spend them?`, opts: c => [
    { v: 'now', label: `${c.swaps.length} on now`, note: c.swaps.map(([o, p]) => `${short(p.n)} for ${short(o.p.n)}`).join(', ') },
    { v: 'drip', label: 'One at a time', note: 'Your selectors pick the moments.' },
    { v: 'wait', label: 'Keep them for the last ten', note: 'Tired until then, and fresh when it matters.' }], pick: c => (c.sd.auto && c.legs < 0.84 ? 'now' : 'drip') },
  late: { t: 'Late on, and you have it', ask: (c, mg) => `${plural(c.mins, 'minute')} left and you are ${mg ? `${Math.abs(mg)} ${mg > 0 ? 'up' : 'down'}` : 'level'}. What do you tell them?`, opts: (c, mg) => { const o = top(c.sd, long), near = top(c.sd, x => x.p.a.kick), L = B.late, p1 = clamp(L.one * (0.62 + 0.38 * near.p.a.kick / 74), 0.4, 0.88), p2 = clamp(L.two * (0.45 + 0.55 * o.p.a.range / 74), 0.16, 0.55), g = clamp(L.goal * (1 + (near.p.a.kick - c.keep) * 0.006) * ({ def: 0.75, att: 1.25 }[c.pack] || 1), 0.08, 0.36); return [
    { v: 'one', label: 'Take the safe point', who: near, ways: [[p1, 1]] }, { v: 'two', label: `Get ${o.p.n} a two-pointer`, who: o, ways: [[p2, 2]] },
    mg > 0 ? { v: 'hold', label: 'Keep the ball', note: `${pct(L.keep)} to still have it when nearly two minutes are gone`, ways: [] } : { v: 'goal', label: 'Go for goal', who: near, ways: [[g, 3], [L.over, 1]] }]; } },
};

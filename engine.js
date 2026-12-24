// Possession-by-possession Gaelic football match engine.
// Seeded: the same seed, teams and inputs give the same match. Live changes (tactics, subs) are stored as
// inputs keyed by possession tick, so a match can be replayed exactly.
import { CONFIG } from './config.js?v=20261224170536';
import { rng, hash } from './rng.js?v=20261224170536';
import { PLAYS, edgeOf, tacNow, LEARN, COUNTER } from './playbook.js?v=20261224170536';
import { KINDS, choose, worthAsking, rulesOf } from './rules.js?v=20261224170536';
import * as BX from './bench.js?v=20261224170536';
import { ratingFor, legs } from './gen.js?v=20261224170536';

const M = CONFIG.match;
export const SETP = CONFIG.setp; // the same object the engine reads, for tests that need rare things to happen often
export const TACTICS = {
  style: { def: 'Defensive', bal: 'Balanced', att: 'Attacking' },
  kickout: { short: 'Short', mixed: 'Mixed', long: 'Long' },
  press: { drop: 'Drop off', mixed: 'Mixed', push: 'Push up' },
  range: { low: 'Work it in', normal: 'Normal', high: 'Shoot from distance' },
};
export const defaultTactics = () => ({ style: 'bal', kickout: 'mixed', press: 'mixed', range: 'normal', plays: {}, mark: 'none', lead: 'same', chase: 'same' });

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;

// side: { id, name, short, xi: [player], lines: [line per slot], bench: [player], tactics, home }
export function createMatch({ seed, home, away, ko = false, subsMax = 5, neutral = false, inputs = [], env = {}, rules = null, half = M.half }) {
  // env: multipliers for this match from the weather and the season's theme (two, goal, conv, black, free).
  const mk = (s, isHome) => ({
    id: s.id, name: s.name, short: s.short, home: isHome && !neutral, auto: s.auto !== false,
    tac: { ...defaultTactics(), ...(s.tactics || {}) },
    on: s.xi.map((p, i) => ({ p, line: s.lines[i], from: 0 })),
    bench: s.bench.slice(), subs: 0, bin: [], sc: { g: 0, p: 0, two: 0, w: 0, sh: 0, fr: 0, poss: 0, sp: {} },
    cond: s.cond ?? 1, talk: 1, box: BX.newBox(), coach: s.coach || 0, voice: s.voice || 0, pb: s.pb || null, used: {}, book: s.mine ? { ...PLAYS, ...s.mine } : PLAYS, rv: { ko: 0, kw: 0, two: [0, 0], plays: {}, late: null },
  });
  const m = {
    seed, ko, subsMax, neutral, half, inputs: inputs.map(x => ({ ...x })), rb: rng(`box|${seed}`), r: rng(`match|${seed}`),
    t: 0, tick: 0, period: 1, periodEnd: half * 60 + 60 * 2, ball: 0, done: false,
    no: {}, film: false, s: [mk(home, true), mk(away, false)], ev: [], ps: {}, et: false, pens: null, env, R: rules || rulesOf('SFC'), cau: {}, asks: 0, stops: 0, ask: null, coach: null,
  };
  m.periodEnd = half * 60 + 60 * m.r.int(1, 4);
  m.ball = m.r.chance(0.5) ? 0 : 1; // throw-in
  for (const sd of m.s) { sd.on.forEach((o, i) => { m.no[o.p.id] = i + 1; }); sd.bench.forEach((p, i) => { m.no[p.id] = 16 + i; }); }
  for (const sd of m.s) for (const o of sd.on) m.ps[o.p.id] = { g: 0, p: 0, two: 0, w: 0, min: 0, from: 0 };
  return m;
}

export const minute = m => Math.floor(m.t / 60) + 1;
export const scoreStr = sc => `${sc.g}-${String(sc.p).padStart(2, '0')}`;
export const total = sc => sc.g * CONFIG.score.goal + sc.p;

const { energy, energyOf } = BX;
function eff(m, sd, o, attr) {
  const form = 1 + (o.p.form || 0) * 0.01 + ((o.p.mo ?? 60) - 60) * 0.0006; // morale is worth up to about 3%
  return o.p.a[attr] * (0.78 + 0.22 * energy(m, o)) * legs(o.p) * sd.cond * sd.talk * form;
}
function onLine(sd, ...lines) { return sd.on.filter(o => lines.includes(o.line) && !sd.bin.some(b => b.id === o.p.id)); }

// Team unit strengths from who is on the field now.
function units(m, i) {
  const sd = m.s[i];
  const f = (lines, attrs) => avg((l => (l.length ? l : sd.on.filter(o => o.line !== 'GK' && !sd.bin.some(b => b.id === o.p.id))))(onLine(sd, ...lines)).map(o => avg(attrs.map(a => eff(m, sd, o, a)))));
  const short = 1 - 0.07 * sd.bin.length; // a man down in the sin bin
  const homeB = sd.home ? 1.5 : 0;
  return {
    att: (f(['HF', 'FF'], ['kick', 'pass', 'vision', 'pace']) * 0.75 + f(['MF'], ['pass', 'kick']) * 0.25 + homeB) * short,
    def: (f(['FB', 'HB'], ['tackle', 'mark', 'pace', 'strength']) * 0.85 + f(['GK'], ['keep']) * 0.15 + homeB) * short,
    mid: (f(['MF'], ['catch', 'strength', 'stamina']) * 0.8 + f(['GK'], ['pass']) * 0.2 + homeB) * short,
    keep: f(['GK'], ['keep']),
  };
}

// The man your marker would follow: their most dangerous forward on the field.
export function danger(sd) { return sd.on.filter(o => o.line === 'FF' || o.line === 'HF').sort((a, b) => ratingFor(b.p, b.line) + b.p.a.kick * 0.3 - ratingFor(a.p, a.line) - a.p.a.kick * 0.3)[0] || null; }
// The chance of a shot from play, before the play, the marker and the sideline change it. The play designer reads the same numbers.
export function shotChance(kind, a, keep, TA, TD, hurl = false) {
  if (kind === 'goal') return M.conv.goal * (0.7 + 0.3 * a.kick / 70) * (1.25 - 0.25 * keep / 70);
  if (kind === 'two') return M.conv.two * (0.55 + 0.45 * a.range / 72) * (TA.range === 'high' ? 0.92 : 1) * ({ def: 1.07, att: 0.92 }[TD.style] || 1);
  return M.conv.point * (0.65 + 0.35 * a.kick / 72) * (hurl ? { low: 1.04, high: 0.94 }[TA.range] || 1 : { def: 0.95, att: 1.03 }[TD.style] || 1);
}
// A set play called now: its edge over what the other side is doing, or null if it is not called.
function callPlay(m, i, fam, foe, p) {
  const sd = m.s[i], nx = sd.box.nx && sd.book[sd.box.nx]?.f === fam ? sd.box.nx : null, k = nx || sd.tac.plays?.[fam], P = sd.book[k]; if (!P || M.twoTry === 0 || !nx && !m.r.chance(p)) return null; if (nx) { sd.box.nx = null; log(m, i, 'called', { txt: `${P.n}, just as it was called from the line.` }); }
  const [lines, at] = P.use, man = P.mine ? sd.on[P.slot] : null, own = o => avg(at.map(a => o.p.a[a])), mine = man ? own(man) * 0.75 + sd.on[P.feed].p.a.pass * 0.25 : avg(onLine(sd, ...lines).map(own)), theirs = avg(m.s[1 - i].on.filter(o => o.line !== 'GK').map(o => ratingFor(o.p, o.line)));
  const used = sd.used[k] = (sd.used[k] || 0) + 1, e = edgeOf(P, { skill: mine - theirs + 4, known: sd.pb?.k?.[k] ?? (sd.pb ? LEARN.start : LEARN.rival), tape: sd.pb?.tape?.[k] || 0, used, foe });
  const R = sd.rv.plays[k] || (sd.rv.plays[k] = [0, 0, 0]); R[0]++; return { k, e, R, P, man: man && !sd.bin.some(b => b.id === man.p.id) ? man : null };
}
function pickShooter(m, sd, kind, marked = null) {
  const pool = sd.on.filter(o => o.line !== 'GK' && !sd.bin.some(b => b.id === o.p.id));
  const lw = { FF: 5, HF: 3.4, MF: 1.4, HB: 0.8, FB: 0.25 };
  const attr = kind === 'two' ? 'range' : 'kick', fed = sd.box.sh?.k === 'feed' ? sd.box.sh.id : null;
  return m.r.weighted(pool.map(o => [o, (lw[o.line] || 0.2) * Math.pow(o.p.a[attr] / 60, kind === 'two' ? 3 : 2) * (kind === 'goal' && o.line === 'FF' ? 1.6 : 1) * (marked && o.p.id === marked.p.id ? 0.4 : 1) * (o.p.id === fed ? CONFIG.bench.feed.pick : 1)]));
}
function freeTaker(sd, r) { // the best man takes most of them, but one side of the field suits somebody's other foot
  const pool = sd.on.filter(o => o.line !== 'GK' && !sd.bin.some(b => b.id === o.p.id)).sort((a, b) => b.p.a.free - a.p.a.free || a.p.id - b.p.id);
  return r.chance(CONFIG.match.other) && pool[1] ? pool[1] : pool[0];
}

function log(m, side, type, extra = {}) {
  const e = { t: m.t, min: minute(m), side, type, ...extra }; m.ev.push(e);
  // For highlights only: who was on the field, the score after it, and how the chance came about. It uses its own random numbers, so it can never touch the match.
  if (m.film && side >= 0 && !e.txt) { e.i = m.ev.length - 1; e.per = m.period; e.k = m.tick; e.sc = m.s.map(s => ({ ...s.sc })); e.on = m.s.map(s => s.on.map(o => (s.bin.some(b => b.id === o.p.id && !(['black', 'red'].includes(type) && b.id === extra.pid)) ? null : { p: o.p, no: m.no[o.p.id] }))); e.how = howOf(m, e);
    const w = !e.src && m.ev.findLast(x => x.k === m.tick - 1 && (x.type === 'steal' ? x.side === side : x.type === 'turnover' && x.side !== side)); if (w && ['goal', 'save', 'point', 'two', 'wide', 'wide2'].includes(type)) e.from = w.i; } // the shot at the end of the ball they had just won
}
function howOf(m, e) {
  if (e.src) return e.src === 'markon' ? 'high' : null;
  if (e.dz) return 'design';
  if (e.play) return { square: 'high', runner: 'solo', loop: 'pass', quick: 'quick' }[e.play] || 'pass';
  const o = m.s[e.side].on.find(x => x.p.id === e.pid); if (!o || !['goal', 'save', 'point', 'two', 'wide', 'wide2'].includes(e.type)) return null;
  if (m.ev.slice(-4).some(x => x.type === 'steal' && x.side === e.side && m.t - x.t < 60)) return 'steal';
  const a = o.p.a, two = e.type === 'two' || e.type === 'wide2'; return rng(hash(m.seed, 'how', e.i)).weighted([['pass', 3], ['solo', two ? 0.15 : clamp((a.pace + a.stamina - 110) / 45, 0.2, 1.6)], ['high', ['goal', 'save'].includes(e.type) ? clamp((a.catch + a.strength - 110) / 60, 0.1, 1) : 0]]);
}

function applyInput(m, inp) {
  const sd = m.s[inp.side];
  if (inp.kind === 'tac') sd.tac = { ...sd.tac, ...inp.tac };
  else if (inp.kind === 'sub') doSub(m, inp.side, inp.out, inp.in);
  else if (inp.kind === 'shout') { const t = BX.shout(m, inp.side, inp.k, inp.id); if (t) log(m, inp.side, 'shout', { txt: t }); }
  else if (inp.kind === 'call') { if (!inp.k) { if (sd.box.nx) { sd.box.nx = null; sd.box.plays++; } } else if (!BX.callBlock(sd.box)) { sd.box.nx = inp.k; sd.box.plays--; } }
  else if (inp.kind === 'box') sd.box.own = inp.on; // somebody is on the sideline doing his own shouting
  else if (inp.kind === 'auto') sd.auto = inp.on;
  else if (inp.kind === 'talk') sd.talk = inp.v; // the half-time talk, as a multiplier for the rest of the match
}

// Something the sideline does now. It takes effect at once and is stored, so a replay does it at the same moment.
const DONE = new WeakSet();
export function order(m, inp) { const x = { tick: m.tick, ...inp }; m.inputs.push(x); DONE.add(x); applyInput(m, x); }

export function doSub(m, side, outId, inId) {
  const sd = m.s[side];
  if (sd.subs >= m.subsMax + (m.et ? 2 : 0)) return false;
  const oi = sd.on.findIndex(o => o.p.id === outId), bi = sd.bench.findIndex(p => p.id === inId);
  if (oi < 0 || bi < 0 || sd.bin.some(b => b.id === outId)) return false;
  const out = sd.on[oi], inp = sd.bench[bi];
  m.ps[out.p.id].min += (m.t - out.from) / 60;
  sd.on[oi] = { p: inp, line: out.line, from: m.t };
  sd.bench.splice(bi, 1); sd.subs++;
  m.ps[inp.id] = m.ps[inp.id] || { g: 0, p: 0, two: 0, w: 0, min: 0, from: m.t };
  log(m, side, 'sub', { pid: inp.id, out: out.p.id, name: inp.n, outName: out.p.n });
  return true;
}

// The assistant (or the AI) makes changes from the 45th minute: tiring players off for fresher legs.
function autoSubs(m, side) {
  const sd = m.s[side];
  if (!sd.auto || m.t < 45 * 60 || sd.subs >= m.subsMax || !sd.bench.length) return;
  if (sd.box.hold > m.t || m.r.next() > 0.08) return;
  const s = swap(m, sd); if (s) { const inp = { tick: m.tick, side, kind: 'sub', out: s[0].p.id, in: s[1].id, ai: true }; m.inputs.push(inp); doSub(m, side, inp.out, inp.in); }
}
// The most tired man worth changing, and who comes on for him.
function swap(m, sd, not = []) {
  let worst = null, wv = 99;
  for (const o of sd.on) {
    if (o.line === 'GK' || sd.bin.some(b => b.id === o.p.id) || not.some(x => x[0] === o)) continue;
    const v = ratingFor(o.p, o.line) * legs(o.p) * (0.78 + 0.22 * energy(m, o));
    if (v < wv) { wv = v; worst = o; }
  }
  if (!worst) return null;
  const cand = sd.bench.filter(p => p.line !== 'GK' && !p.inj && !not.some(x => x[1] === p)).map(p => [p, ratingFor(p, worst.line) * legs(p) - (p.line === worst.line ? 0 : 5)]).sort((a, b) => b[1] - a[1])[0];
  return cand && cand[1] >= wv - 2 ? [worst, cand[0]] : null;
}

// ---------- set pieces ----------
const book = (sd, k, made) => { const x = sd.sc.sp[k] || (sd.sc.sp[k] = [0, 0]); x[0]++; if (made) x[1]++; };
function score(m, i, o, pts, type, extra) {
  const A = m.s[i], st = m.ps[o.p.id]; if (pts === 3) { A.sc.g++; st.g++; } else { A.sc.p += pts; st.p += pts; if (pts === 2) { A.sc.two++; st.two++; } }
  log(m, i, type, { pid: o.p.id, name: o.p.n, ...extra });
}
function miss(m, i, o, type, extra) { m.s[i].sc.w++; m.ps[o.p.id].w++; log(m, i, type, { pid: o.p.id, name: o.p.n, ...extra }); }
function caution(m, i, o, type) { // any two of yellow and black and he is gone for good
  const D = m.s[i], n = m.cau[o.p.id] = (m.cau[o.p.id] || 0) + 1; m.ps[o.p.id][type === 'black' ? 'b' : 'y'] = 1;
  if (n > 1) return sendOff(m, i, o, 'two');
  if (type === 'black') { D.bin.push({ id: o.p.id, name: o.p.n, until: m.t + 600 }); m.down = i; } log(m, i, type, { pid: o.p.id, name: o.p.n });
}
function sendOff(m, i, o, why) {
  const D = m.s[i]; m.ps[o.p.id].min += Math.max(0, m.t - o.from) / 60; m.ps[o.p.id].r = why; o.from = Infinity;
  D.bin.push({ id: o.p.id, name: o.p.n, until: Infinity, red: true }); log(m, i, 'red', { pid: o.p.id, name: o.p.n, why }); m.short = i;
}
const guilty = (m, D) => { const pool = D.on.filter(o => ['FB', 'HB', 'MF'].includes(o.line) && !D.bin.some(b => b.id === o.p.id)); return pool.length ? m.r.weighted(pool.map(o => [o, m.cau[o.p.id] ? CONFIG.setp.careful : 1])) : null; };
// Puts a choice to side i. Answers are inputs numbered by n, so a match replays exactly; without one the sideline takes its usual option.
function propose(m, kind, i, c, done) {
  const A = m.s[i], D = m.s[1 - i], mg = total(A.sc) - total(D.sc), mn = m.t / 60;
  Object.assign(c, { sd: A, R: m.R, keep: units(m, 1 - i).keep, att: units(m, i).att, pack: tacOf(D, mn, -mg, m.t).style, foe: tacOf(D, mn, -mg, m.t) });
  const n = ++m.asks, opts = KINDS[kind].opts(c, mg), def = choose(kind, opts, mg, mn, c), cap = BX.DECIDE[kind] ? CONFIG.setp.stops : mn < 50 ? CONFIG.bench.early : CONFIG.bench.sets, q = { kind, side: i, n, c, opts, def, done };
  const inp = m.inputs.find(x => x.kind === 'ans' && x.n === n && opts.some(o => o.v === x.v));
  if (inp) return settle(m, q, inp.v);
  if (m.coach === i && m.stops < cap && worthAsking(kind, mg, mn)) { m.stops++; m.ask = q; return; }
  settle(m, q, def);
}
// Your answer. Stored with the other inputs.
export function answer(m, v) { const q = m.ask; if (!q) return; const o = q.opts.find(x => x.v === v) || q.opts.find(x => x.v === q.def); m.ask = null; m.inputs.push({ tick: m.tick, side: q.side, kind: 'ans', n: q.n, v: o.v }); settle(m, q, o.v); }
const pickFor = (m, A, pts) => pickShooter(m, A, pts === 3 ? 'goal' : pts === 2 ? 'two' : 'point');
function settle(m, q, v) {
  const { kind, side: i, c, done } = q, o = q.opts.find(x => x.v === v), A = m.s[i], r = m.r, d = 1 - i, src = kind === 'mark' && v === 'on' ? 'markon' : kind, at = kind === 'side' ? { d: c.d, s: c.s } : undefined;
  if (kind === 'red') { if (o.tac) { A.tac = { ...A.tac, ...o.tac }; log(m, i, 'reshape', { v }); } return done(); }
  if (BX.DECIDE[kind] && !o.who) return manage(m, i, kind, o, done);
  A.sc.sh++; let pts = 0; for (const [p, n] of o.ways) if (r.chance(p)) { pts = n; break; }
  if (kind === 'late') { const type = { 3: 'goal', 2: 'two', 1: 'point' }[pts]; if (v === 'two') { A.rv.two[0]++; if (pts) A.rv.two[1]++; } if (pts) { score(m, i, o.who, pts, type, {}); return done(d, true); } if (v === 'goal') { if (r.chance(0.5)) return saved(m, i, o.who, {}, done); } miss(m, i, o.who, v === 'two' ? 'wide2' : 'wide', {}); return done(d, true); }
  book(A, kind, pts > 0); const far = kind === 'breach' && v === 'arc' || kind === 'side' && o.two; if (far || pts === 2) { A.rv.two[0]++; if (pts === 2) A.rv.two[1]++; }
  if (v === 'short') { // worked from hand to hand: an ordinary shot, or the ball is lost
    if (pts) { score(m, i, pickFor(m, A, pts), pts, { 3: 'goal', 2: 'two', 1: 'point' }[pts], { src: 'short' }); return done(d, true); }
    if (r.chance(0.55)) { miss(m, i, pickFor(m, A, 1), 'wide', { src: 'short' }); return done(d, true); }
    log(m, d, 'lost', { of: kind }); return done(d, false);
  }
  const w = o.who, e = { src, at, v, at13: m.R.breach === 13 }; if (['45', 'breach', 'side'].includes(kind)) A.sc.fr++;
  if (kind === 'pen' && v === 'goal' || kind === 'mark' && v === 'on' || v === 'blast') {
    if (pts) { score(m, i, w, pts, pts === 3 ? 'goal' : 'point', e); return done(d, true); }
    if (kind === 'pen' && r.chance(0.35)) { miss(m, i, w, 'wide', e); return done(d, true); }
    return saved(m, i, w, e, done);
  }
  const t = kind === 'mark' || v === 'over' ? 'point' : pts === 2 ? 'free2' : 'free';
  if (pts) score(m, i, w, pts, t, e); else miss(m, i, w, kind === 'mark' || v === 'over' ? 'wide' : 'freewide', { ...e, far });
  done(d, true);
}
// The decisions that are not a shot: how the next while is played, or who comes on.
function manage(m, i, kind, o, done) {
  const A = m.s[i], K = BX.DECIDE[kind];
  if (kind === 'late') { // hold on to it
    m.t += CONFIG.bench.late.secs; if (m.r.chance(CONFIG.bench.late.keep)) { log(m, i, 'order', { txt: 'They keep it, and keep it, and the clock runs.' }); return done(i, false); }
    log(m, 1 - i, 'turnover', {}); return done(1 - i, false);
  }
  if (kind === 'subs') { if (o.v === 'now') for (const [x, p] of swaps(m, A)) doSub(m, i, x.p.id, p.id); else if (o.v === 'wait') A.box.hold = (m.half * 2 - 10) * 60; return done(); }
  if (o.tac || o.slow) { A.box.ord = { tac: o.tac || {}, slow: o.slow || 1, good: o.good || 1, up: o.up || 0, until: m.t + K.for * 60 }; log(m, i, 'order', { txt: `From the sideline: ${o.label[0].toLowerCase() + o.label.slice(1)}.` }); } done();
}
const swaps = (m, sd) => { const L = []; while (L.length < Math.min(3, m.subsMax - sd.subs)) { const s = swap(m, sd, L); if (!s) break; L.push(s); } return L; };
// The settings a side is really playing: its own, a late plan, then whatever the sideline has asked for.
const tacOf = (sd, mn, mg, t) => { const x = tacNow(sd.tac, mn, mg), o = sd.box.ord; return o && t < o.until ? { ...x, ...o.tac, slow: o.slow, good: o.good, up: o.up, ord: o.tac } : x; };
// A stopped shot: round the post for a 45, loose in the square, or held.
function saved(m, i, o, extra, done) {
  const out = m.r.chance(CONFIG.setp.saveOut); miss(m, i, o, 'save', { ...extra, out });
  if (out) return propose(m, '45', i, {}, done); done(m.r.chance(0.3) ? i : 1 - i, false);
}

// One possession.
export function step(m) {
  if (m.done || m.ask) return;
  for (const inp of m.inputs) if (inp.tick === m.tick && !inp.ai && !DONE.has(inp)) applyInput(m, inp);
  m.tick++;
  const r = m.r, X = m.env || {}, a = m.ball, d = 1 - a, A = m.s[a], D = m.s[d];
  const ua = units(m, a), ud = units(m, d);
  A.sc.poss++;
  const mg = total(A.sc) - total(D.sc), mn = m.t / 60, TA = tacOf(A, mn, mg, m.t), TD = tacOf(D, mn, -mg, m.t);
  if (M.twoTry !== 0) for (const i of [0, 1]) { const b = m.s[i].box; if (b.sh && m.t >= b.sh.until) log(m, i, 'worn', { txt: BX.worn(m, i) }); if (!b.own) { const k = BX.rival(m, i, m.rb); if (k) { const t = BX.shout(m, i, k); if (t) log(m, i, 'shout', { txt: t }); } } }
  if (TA.late && !A.rv.late) A.rv.late = TA.late; if (TD.late && !D.rv.late) D.rv.late = TD.late;
  const adv = m.adv?.side === a ? m.adv : null; m.adv = null; // a kick-out won high up, or an easy one, carries into this attack
  const mk = D.tac.mark, star = mk === 'star' ? danger(A) : null;
  const q = (ua.att - ud.def) / 10 * (M.qScale ?? 1); // hurling: a smaller edge from the rating gap
  const st = { def: -0.09, bal: M.twoTry === 0 ? 0 : 0.015, att: 0.08 }, stD = { def: -0.11, bal: 0, att: 0.06 };
  const rangeMul = { low: 0.5, normal: 1, high: 1.7 }[TA.range];
  // Hurling has no two-pointer: shooting from distance means more shots at a lower success rate.
  const hurl = M.twoTry === 0;
  const shotP = clamp(M.shotRate * (1 + q * 0.35 + st[TA.style] + stD[TD.style] + (adv?.shot || 0) + (TA.up || 0) + (mk === 'star' ? 0.005 : mk === 'frees' ? 0.008 : 0) - (A.tac.mark === 'mid' ? 0.02 : 0)) * BX.sx(A, 'shot') * BX.sx(D, 'shotE') * (hurl ? { low: 0.94, normal: 1, high: 1.07 }[TA.range] : 1), 0.25, 0.85);
  m.t += Math.round(r.int(...M.secs) * (TA.slow || 1));
  // sin-bin returns
  for (const sd of m.s) sd.bin = sd.bin.filter(b => { if (m.t >= b.until) { log(m, m.s.indexOf(sd), 'back', { pid: b.id, name: b.name }); return false; } return true; });

  let next = d, kickout = false;
  const hurlOnly = M.twoTry === 0, K = CONFIG.setp, end = (n, k) => { if (n !== undefined) { next = n; kickout = k; } after(m, { a, d, TA, TD, next, kickout, hurl: hurlOnly }); };
  if (!hurlOnly && !m.et && mn >= m.half * 2 - 9 && mn < m.half * 2 + 1 && mg >= -3 && mg <= 2 && (A.box.dq.late || 0) < 2 && !(m.t - A.box.dq.at < 240)) { // the last few minutes, and it is there to be won
    A.box.dq.late = (A.box.dq.late || 0) + 1; A.box.dq.at = m.t; return propose(m, 'late', a, { mins: Math.max(1, Math.ceil(m.half * 2 - mn)) }, end);
  }
  if (r.chance(M.blackCard * (X.black || 1) * BX.sx(D, 'black'))) {
    const pool = D.on.filter(o => (o.line === 'FB' || o.line === 'HB' || o.line === 'MF') && !D.bin.some(b => b.id === o.p.id));
    if (pool.length && hurlOnly) { const o = r.pick(pool); D.bin.push({ id: o.p.id, name: o.p.n, until: m.t + 600 }); log(m, d, 'black', { pid: o.p.id, name: o.p.n }); }
    else if (pool.length) caution(m, d, guilty(m, D), 'black');
  }
  if (!hurlOnly) {
    if (r.chance(K.yellow)) { const o = guilty(m, D); if (o) caution(m, d, o, 'yellow'); }
    if (r.chance(K.straight * m.R.reds)) { const o = guilty(m, D); if (o) sendOff(m, d, o, 'straight'); }
    // Four back, three up: easier to forget with everyone behind the ball and the legs gone.
    if (r.chance(K.breachRate * { def: 1.5, bal: 1, att: 0.7 }[TD.style] * (mn > 50 ? 1.5 : 0.8))) { log(m, d, 'breach', { d: m.R.breach }); return propose(m, 'breach', a, {}, end); }
  }
  if (r.chance(shotP)) {
    A.sc.sh++;
    if (r.chance(M.freeShare * (X.free || 1) * BX.sx(D, 'freeE') * (mk === 'frees' ? 0.78 : 1))) {
      const o = freeTaker(A, r), pl = callPlay(m, a, 'set', TD, 0.34); const far = pl ? pl.k === 'arc' : r.chance(M.farFree);
      if (pl?.k === 'quick') {
        const g = pickShooter(m, A, 'goal', star); A.sc.fr++;
        if (r.chance(clamp(0.27 * (1 + pl.e * 0.9) * (0.7 + 0.3 * g.p.a.kick / 70), 0.05, 0.6))) { A.sc.g++; m.ps[g.p.id].g++; pl.R[1]++; pl.R[2] += 3; log(m, a, 'goal', { pid: g.p.id, name: g.p.n, play: pl.k }); }
        else { A.sc.w++; m.ps[g.p.id].w++; log(m, a, 'save', { pid: g.p.id, name: g.p.n, play: pl.k }); }
      } else {
      const conv = clamp((X.conv || 1) * (far ? M.conv.freeTwo : M.conv.free) * (0.6 + 0.4 * (far ? (o.p.a.free + o.p.a.range) / 2 : o.p.a.free) / 75) * (pl ? (pl.k === 'arc' ? 0.96 + pl.e * 0.5 : 1 + pl.e * 0.2) : 1), 0.15, 0.95);
      A.sc.fr++;
      const two = far && M.farPts === 2;
      if (two) A.rv.two[0]++;
      if (r.chance(conv)) { const pts = two ? 2 : 1; if (two) A.rv.two[1]++; if (pl) { pl.R[1]++; pl.R[2] += pts; } A.sc.p += pts; if (two) A.sc.two++; m.ps[o.p.id].p += pts; if (two) m.ps[o.p.id].two++; log(m, a, two ? 'free2' : far ? 'freefar' : 'free', { pid: o.p.id, name: o.p.n }); }
      else { A.sc.w++; m.ps[o.p.id].w++; log(m, a, 'freewide', { pid: o.p.id, name: o.p.n, far }); }
      }
      kickout = true;
    } else {
      const pl = callPlay(m, a, 'att', TD, 0.24);
      const goalP = M.goalTry * (X.goal || 1) * (1 + q * 0.4) * (TA.style === 'att' ? 1.25 : TA.style === 'def' ? 0.85 : 1) * (hurl ? 1 : { def: 0.72, bal: 1, att: 1.22 }[TD.style] * (TA.goals ? 1.9 : 1) * (adv?.goal || 1)) * BX.sx(D, 'goalE');
      const kind = pl ? pl.P.kind || { square: 'goal', loop: 'two', runner: 'point' }[pl.k] : r.chance(goalP) ? 'goal' : r.chance(M.twoTry * rangeMul * (X.two || 1)) ? 'two' : 'point';
      if (!hurl && !pl && kind === 'goal' && r.chance(K.penalty * m.R.denial)) { // hauled down with the goal in front of him
        const f = pickShooter(m, A, 'goal', star); log(m, a, 'penalty', { pid: f.p.id, name: f.p.n }); if (r.chance(Math.min(1, K.denyBlack * m.R.denial))) { const g = guilty(m, D); if (g) caution(m, d, g, 'black'); }
        A.sc.sh--; return propose(m, 'pen', a, {}, end);
      }
      if (!hurl && !pl && kind === 'point' && r.chance(K.markRate)) { // kicked in from the 45 or further, caught clean inside the 20
        const f = r.weighted(fielders(A, ['FF', 'HF', 'MF']).map(x => [x, Math.pow(x.p.a.catch / 60, 3) * (x.line === 'FF' ? 3 : 1)])); A.sc.sh--; log(m, a, 'mark', { pid: f.p.id, name: f.p.n, inside: 1 }); return propose(m, 'mark', a, { who: f }, end);
      }
      if (pl?.P.lose && r.chance(pl.P.lose)) { A.sc.sh--; log(m, a, 'turnover', { lost: pl.P.n }); return end(); } // too many moving parts, and somebody dropped it
      const dz = pl?.man && pl.P.mine ? { dz: { path: pl.P.path, run: pl.P.run }, call: pl.P.n } : {}, o = pl?.man || pickShooter(m, A, kind, star);
      let conv = shotChance(kind, o.p.a, ud.keep, TA, TD, hurl);
      if (pl) conv *= pl.P.mine ? pl.P.base + pl.e * pl.P.per : pl.k === 'square' ? 0.74 + pl.e * 0.6 : pl.k === 'loop' ? 0.95 + pl.e * 0.5 : 1.05 + pl.e * 0.4;
      if (star && o.p.id === star.p.id) conv *= 0.84;
      const fed = A.box.sh?.k === 'feed' && A.box.sh.id === o.p.id ? A.box.sh : null; if (fed) { fed.n++; conv *= fed.n <= CONFIG.bench.feed.edge[1] ? 1 + (CONFIG.bench.feed.edge[0] - 1) * fed.s : CONFIG.bench.feed.read; }
      if (kind === 'two') A.rv.two[0]++;
      conv = clamp(conv * BX.sx(A, 'conv') * BX.sx(D, 'convE') * (TA.good || 1) * (1 + q * 0.12) * (kind === 'goal' ? 1 : X.conv || 1), 0.08, 0.92);
      if (r.chance(conv)) {
        if (kind === 'goal') { A.sc.g++; m.ps[o.p.id].g++; }
        else { const pts = kind === 'two' ? 2 : 1; A.sc.p += pts; m.ps[o.p.id].p += pts; if (kind === 'two') { A.sc.two++; m.ps[o.p.id].two++; } }
        if (kind === 'two') A.rv.two[1]++; if (pl) { pl.R[1]++; pl.R[2] += kind === 'goal' ? 3 : kind === 'two' ? 2 : 1; }
        log(m, a, kind, { pid: o.p.id, name: o.p.n, play: pl?.k, ...dz });
        kickout = true;
      } else {
        if (!hurl && kind !== 'goal' && r.chance(kind === 'two' ? K.tip2 : K.tip)) { m.ps[o.p.id].w++; A.sc.w++; log(m, a, 'tip', { pid: o.p.id, name: o.p.n }); return propose(m, '45', a, {}, end); }
        if (!hurl && kind === 'goal' && r.chance(0.55)) return saved(m, a, o, { play: pl?.k, ...dz }, end);
        A.sc.w++; m.ps[o.p.id].w++;
        if (hurl && kind === 'goal' && r.chance(0.55)) { log(m, a, 'save', { pid: o.p.id, name: o.p.n, play: pl?.k }); next = r.chance(0.3) ? a : d; }
        else { log(m, a, kind === 'two' ? 'wide2' : 'wide', { pid: o.p.id, name: o.p.n, ...dz }); kickout = true; }
      }
    }
  } else if (!hurlOnly && r.chance(K.sideline)) { const c = { d: r.int(8, 46), s: r.chance(0.5) ? 1 : -1 }; log(m, a, 'sideline', { d: c.d }); return propose(m, 'side', a, c, end); }
  else if (r.chance(0.04)) log(m, a, 'turnover', {});
  end();
}
const fielders = (sd, lines) => { const l = onLine(sd, ...lines); return l.length ? l : sd.on.filter(o => o.line !== 'GK'); };
// The kick-out, if there is one, and who has the ball next.
function after(m, { a, d, TA, TD, next, kickout, hurl }) {
  const r = m.r, A = m.s[a], D = m.s[d];
  if (kickout && !hurl && m.t < m.periodEnd - 240) for (const [i, k] of [[a, 'up'], [d, 'own']]) { // worth a word from the sideline? Each side is asked about each once a half
    const sd = m.s[i], v = D.rv, q = k + m.period, won = v.ko ? v.kw / v.ko : 0, mn = m.t / 60, go = i === a ? A : D, mg = total(go.sc) - total(m.s[1 - i].sc); if (sd.box.dq[q] || v.ko < 6 || (k === 'up' ? won < 0.74 : won > 0.5)) continue;
    sd.box.dq[q] = 1; const again = () => { const x = tacOf(A, mn, total(A.sc) - total(D.sc), m.t), y = tacOf(D, mn, total(D.sc) - total(A.sc), m.t); after(m, { a, d, TA: x, TD: y, next, kickout, hurl }); }; return propose(m, k, i, { ko: v.ko, kw: v.kw }, again);
  }
  if (kickout) {
    // The defending side kicks out. Short kick-outs are usually kept; long ones are a contest in the middle.
    const ko = TD.kickout; const midEdge = (units(m, d).mid - units(m, a).mid) / 10 * (M.qScale ?? 1);
    const keep = ko === 'short' ? 0.8 + midEdge * 0.03 : ko === 'long' ? 0.5 + midEdge * 0.14 : 0.64 + midEdge * 0.08;
    if (hurl) next = r.chance(clamp(keep, 0.25, 0.92)) ? d : a;
    else {
      // Pushing up squeezes the short one and leaves room behind it; dropping off gives the short one away.
      const pr = TA.press, pl = callPlay(m, d, 'kick', TA, 0.4);
      let k = keep + { short: { drop: 0.05, mixed: -0.05, push: -0.2 }, mixed: { drop: 0.03, mixed: 0, push: -0.04 }, long: { drop: -0.02, mixed: 0.04, push: 0.09 } }[ko][pr] + (D.tac.mark === 'mid' ? 0.05 : 0) - (A.tac.mark === 'mid' ? 0.05 : 0) + (pl ? 0.05 + pl.e * 0.25 + (pl.k === 'pod' ? -0.04 : 0) : 0);
      k += BX.called(TD, TA); const won = r.chance(clamp(k, 0.2, 0.95)); next = won ? d : a; D.rv.ko++; if (won) D.rv.kw++; if (pl && won) pl.R[1]++;
      if (won) m.adv = { side: d, shot: { short: -0.06, mixed: 0.01, long: 0.12 }[ko] + (pr === 'push' ? 0.05 : pr === 'drop' ? -0.05 : 0), goal: pr === 'push' ? 1.25 : 1 };
      else m.adv = { side: a, shot: ko === 'short' ? 0.13 : 0.02, goal: ko === 'short' ? 1.5 : 1 };
      if (!won && ko === 'short') log(m, a, 'steal', {});
      else if (ko !== 'short' && r.chance(CONFIG.setp.koMark * (ko === 'long' ? 1.4 : 1))) { // a clean catch beyond the 45
        const o = r.weighted(fielders(m.s[next], ['MF', 'HF', 'HB']).map(x => [x, Math.pow(x.p.a.catch / 60, 3) * (x.line === 'MF' ? 4 : 1)])); book(m.s[next], 'ko', true); log(m, next, 'mark', { pid: o.p.id, name: o.p.n }); if (m.adv) m.adv.shot += 0.03;
      }
    }
  }
  m.ball = next;
  if (m.short !== undefined && m.short !== null) { const i = m.short; m.short = null; return propose(m, 'red', i, {}, () => wrap(m)); }
  wrap(m);
}
function wrap(m) {
  if (m.down !== undefined && m.down !== null) { const i = m.down; m.down = null; return propose(m, 'man', i, {}, () => propose(m, 'extra', 1 - i, {}, () => wrap(m))); }
  if (M.twoTry !== 0 && !m.et && m.t > (m.half * 2 - 22) * 60 && m.t < m.periodEnd) for (const i of [0, 1]) { const sd = m.s[i]; if (sd.box.dq.subs) continue; sd.box.dq.subs = 1; const L = swaps(m, sd); if (L.length > 1) return propose(m, 'subs', i, { swaps: L, left: m.subsMax - sd.subs, legs: energyOf(m, i), legs2: energyOf(m, 1 - i) }, () => wrap(m)); }
  for (const sd of [0, 1]) autoSubs(m, sd);
  if (m.t >= m.periodEnd) endPeriod(m);
}

// A rival manager may use the break to answer one thing you are doing. coach is his ability, 0 for a side that never does this.
function adjust(m, i) {
  const sd = m.s[i], foe = m.s[1 - i].tac; if (!sd.coach || !m.r.chance(sd.coach / 28)) return;
  const c = COUNTER.filter(([t, me]) => foe[t[0]] === t[1] && sd.tac[me[0]] !== me[1]); if (!c.length) return;
  const [, [k, v]] = m.r.pick(c); sd.tac = { ...sd.tac, [k]: v }; log(m, i, 'shift', { k, v });
}

function endPeriod(m) {
  const [h, a] = m.s.map(s => total(s.sc));
  const fullLen = m.half * 60;
  if (m.period === 1) { log(m, -1, 'ht'); for (const sd of m.s) { sd.box.left = CONFIG.bench.shouts; sd.box.plays = CONFIG.bench.plays; if (sd.box.sh) sd.box.sh.until = 0; } m.period = 2; m.t = fullLen; m.periodEnd = fullLen * 2 + 60 * m.r.int(2, 6); m.ball = m.r.chance(0.5) ? 0 : 1; adjust(m, 0); adjust(m, 1); return; }
  if (m.period === 2 && m.ko && h === a) { log(m, -1, 'et'); m.et = true; m.period = 3; m.t = fullLen * 2; m.periodEnd = m.t + M.extra * 60 + 60; return; }
  if (m.period === 3) { m.period = 4; m.t = m.periodEnd; m.periodEnd = m.t + M.extra * 60 + 60; log(m, -1, 'eth'); return; }
  if (m.period === 4 && h === a) {
    // Penalty shoot-out, five each then sudden death. Weighted by finishing against goalkeeping.
    const pk = i => { const sd = m.s[i], kp = units(m, 1 - i).keep; const best = sd.on.map(o => o.p.a.kick).sort((x, y) => y - x).slice(0, 5); return avg(best) - kp * 0.4; };
    const pa = clamp(0.75 + (pk(0) - pk(1)) * 0.004, 0.6, 0.9);
    let x = 0, y = 0;
    for (let k = 0; k < 5; k++) { if (m.r.chance(pa)) x++; if (m.r.chance(1.5 - pa)) y++; }
    while (x === y) { const s1 = m.r.chance(pa), s2 = m.r.chance(1.5 - pa); x += s1; y += s2; }
    m.pens = [x, y]; log(m, x > y ? 0 : 1, 'pens', { pens: [x, y] });
  }
  for (const sd of m.s) for (const o of sd.on) m.ps[o.p.id].min += Math.max(0, m.t - o.from) / 60;
  for (const i of [0, 1]) if (m.s[i].box.sh) BX.worn(m, i); // the report needs the last shout too
  m.done = true; log(m, -1, 'ft');
}

// For a player's own career (promatch.js): puts the result of a decision into the match. The clock moves on, a score is followed by the kick-out,
// and everything goes through the same log as the rest of the game. type: goal, two, point, free, wide, saved, turn (side i has the ball), black, yellow, hurt.
export function act(m, i, type, pid = null, extra = {}) {
  if (m.done || m.ask) return; const A = m.s[i], o = A.on.find(x => x.p.id === pid) || pickShooter(m, A, type === 'goal' ? 'goal' : type === 'two' ? 'two' : 'point'); m.tick++; m.t += m.r.int(20, 45);
  const over = (next, kickout) => { const mg = total(A.sc) - total(m.s[1 - i].sc), mn = m.t / 60; after(m, { a: i, d: 1 - i, TA: tacOf(A, mn, mg, m.t), TD: tacOf(m.s[1 - i], mn, -mg, m.t), next, kickout, hurl: false }); };
  if (type === 'black' || type === 'yellow') { caution(m, i, o, type); return over(m.ball, false); }
  if (type === 'turn') { m.ball = i; return over(i, false); }
  if (type === 'hurt') { const b = m.s[i].bench.filter(p => p.line !== 'GK' || o.line === 'GK')[0]; if (b) { const in_ = { tick: m.tick, side: i, kind: 'sub', out: o.p.id, in: b.id, ai: true }; m.inputs.push(in_); doSub(m, i, in_.out, in_.in); } return; }
  A.sc.sh++; if (type === 'free' || extra.put) A.sc.fr++;
  const pts = { goal: 3, two: 2, point: 1, free: 1 }[type]; if (pts === 2) { A.rv.two[0]++; A.rv.two[1]++; }
  if (pts) score(m, i, o, pts, extra.put && pts === 2 ? 'free2' : extra.put && pts === 1 ? 'free' : type, extra); else miss(m, i, o, type === 'saved' ? 'save' : extra.put ? 'freewide' : 'wide', extra);
  over(1 - i, type !== 'saved');
}

export function runTo(m, tSec = Infinity) { while (!m.done && m.t < tSec) { if (m.ask) answer(m, m.ask.def); step(m); } return m; }

// The record kept on the fixture after the match.
export function summary(m) {
  const [H, A] = m.s;
  const th = total(H.sc), ta = total(A.sc);
  let w = th > ta ? H.id : ta > th ? A.id : null;
  if (!w && m.pens) w = m.pens[0] > m.pens[1] ? H.id : A.id;
  return {
    h: { g: H.sc.g, p: H.sc.p, two: H.sc.two, w: H.sc.w, sh: H.sc.sh, poss: H.sc.poss, sp: H.sc.sp }, a: { g: A.sc.g, p: A.sc.p, two: A.sc.two, w: A.sc.w, sh: A.sc.sh, poss: A.sc.poss, sp: A.sc.sp },
    win: w, et: m.et, pens: m.pens, ps: m.ps, seed: m.seed, inputs: m.inputs.filter(i => !i.ai), box: m.s.map(s => s.box.log), rv: [H.rv, A.rv],
  };
}

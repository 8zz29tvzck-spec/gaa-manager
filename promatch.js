// Be a player: a match, played through the decisions that come to you. The engine plays the game; at your moments it stops, and your choice goes in.
import { CONFIG } from './config.js?v=20261224165913';
import { rng, hash } from './rng.js?v=20261224165913';
import { ratingFor, WEIGHTS } from './gen.js?v=20261224165913';
import { createMatch, step, act, total, summary, doSub } from './engine.js?v=20261224165913';
import { fit } from './club.js?v=20261224165913';
import { teamRating } from './world.js?v=20261224165913';
import { sideFor } from './loop.js?v=20261224165913';
import { matchSeed, subsFor, rulesOf } from './season.js?v=20261224165913';
import * as UNI from './universe.js?v=20261224165913';
import { C, ME, RIV, clamp, r1, me, rating, surname, first, working, times, sum, signatures, bump, nameOf } from './procore.js?v=20261224165913';
import { COMPS, panelOf, side, opponentSide, myTeam, rivalPlayer } from './proteams.js?v=20261224165913';
import { MOMENTS, STEPS, LATE, PRE, HALFTIME } from './data/promatch.js?v=20261224165913';
import { MOMENTS2, STEPS2 } from './data/promatch2.js?v=20261224165913';

export const OPEN = [...MOMENTS, ...MOMENTS2], STEP = Object.fromEntries([...STEPS, ...STEPS2, ...LATE.filter(x => x.step)].map(x => [x.id, x])), LAST = LATE.filter(x => !x.step);
const BIG = { SFC: 1, TC: 1, PROV: 1 };
export const bigGame = g => (g.f ? !!g.f.ko : ['SF', 'F'].includes(g.x.st) || (g.x.ko && g.x.c !== 'school'));

// ---------- being picked ----------
// Your side without you, and where you would fit. { role: start | bench | out, slot, rival (whose place it is), gap, why, sides }
export function selection(w, g) {
  const P = w.pro, p = me(w), senior = !!g.f, away = no => ({ role: 'out', why: no });
  if (p.inj) return away(`Injured, ${p.inj} week${p.inj === 1 ? '' : 's'}`); if (P.miss > 0) return away('Unavailable this week'); if (P.gone) return away('You are abroad'); if (P.ban && senior === (P.ban === 'senior')) return away('Suspended');
  const mine = senior ? sideFor(w, P.cty, g.f) : side('me', myTeam(w, COMPS[g.x.c].team).name, myTeam(w, COMPS[g.x.c].team).short, panelOf(w, COMPS[g.x.c].team));
  const trust = senior ? P.st.mgr : COMPS[g.x.c].team === 'club' ? P.st.club : 50 + (P.st.name - 20) * 0.2;
  const lift = (trust - 50) * C.trust + sum(w, 'sel') + p.form * 0.5 + (P.f.captain && senior ? 2 : 0) + (P.f.chance && senior ? 9 : 0) - Math.max(0, 80 - p.cond) * 0.08, mineAt = l => fit(p, l) + (P.lines.includes(l) && l !== p.line ? 3 : 0) + lift;
  let slot = -1, gain = P.last === 'start' ? -1.5 : 0, who = null, close = null, by = -99;
  mine.xi.forEach((q, i) => { const l = mine.lines[i]; if (!P.lines.includes(l)) return; const d = mineAt(l) - (q ? fit(q, l) : 0); if (d > by) { by = d; close = q; } if (d > gain) { gain = d; slot = i; who = q; } });
  if (slot >= 0) return { role: 'start', slot, rival: who, gap: gain, mine };
  const depth = mine.bench.filter(q => P.lines.includes(q.line)).filter(q => ratingFor(q) > ratingFor(p) + lift).length;
  return depth < (p.line === 'GK' ? 1 : 2) || !senior ? { role: 'bench', slot: -1, rival: close, gap: by, mine } : { role: 'out', slot: -1, rival: close, gap: by, mine, why: 'Not in the match-day panel' };
}

export function startMatch(w, g, sel = selection(w, g)) {
  const P = w.pro, p = me(w), f = g.f; let sides, home, seed, opts;
  const mine = sel.mine; if (sel.role === 'start') { const off = mine.xi[sel.slot]; mine.xi = mine.xi.slice(); mine.xi[sel.slot] = p; mine.bench = [off, ...mine.bench].filter(Boolean).slice(0, 11); } else if (sel.role === 'bench') mine.bench = [...mine.bench.slice(0, 10), p];
  if (f) { home = f.h === P.cty; const other = sideFor(w, home ? f.a : f.h, f); sides = home ? [mine, other] : [other, mine]; seed = matchSeed(w, f); opts = { ko: f.ko, neutral: f.neutral, subsMax: subsFor(f), env: UNI.envFor(w, f), rules: rulesOf(f.comp) }; }
  else { const x = g.x; home = x.home; const other = opponentSide(w, x.opp); sides = home ? [mine, other] : [other, mine]; seed = hash(w.seed, w.year, 'pro', x.c, x.st); const wet = rng(hash(seed, 'sky')).chance(x.wk < 12 || x.wk > 40 ? 0.35 : 0.18); opts = { ko: x.ko, neutral: x.neutral, subsMax: 5, half: 30, rules: rulesOf('SFC'), env: wet ? { wet, conv: 0.94, two: 0.7 } : {} }; }
  const m = createMatch({ seed, home: sides[0], away: sides[1], ...opts }), r = rng(hash(seed, 'moments')), start = sel.role === 'start', full = m.half * 120;
  const n = (start ? C.moments.start + (r.chance(C.moments.extra) ? 1 : 0) + (bigGame(g) ? 1 : 0) : C.moments.bench) + sum(w, 'more'), from = start ? 240 : full * 0.62, at = Array.from({ length: n }, (_, k) => from + (full - 300 - from) / n * (k + 0.2 + r.next() * 0.6));
  return { m, g, side: home ? 0 : 1, role: sel.role, r, at, kinds: at.map(() => kindFor(r, p.line)), big: bigGame(g), used: [], done: [], echo: [], mods: {}, hot: 0, run: 0, sig: signatures(w), armed: 0, on: from - 240, b0: { ...P.st }, mine: { calls: 0, ok: 0, made: 0, saves: 0 }, full };
}
const kindFor = (r, l) => r.weighted({ GK: [['a', 1.6], ['d', 4], ['k', 3.4], ['x', 1]], FB: [['a', 2.2], ['d', 6], ['x', 1.6]], HB: [['a', 3.6], ['d', 3.6], ['k', 1.4], ['x', 1.4]], MF: [['a', 4.2], ['d', 1.8], ['k', 2.6], ['x', 1.4]], HF: [['a', 5.4], ['d', 1.8], ['k', 1.4], ['x', 1.4]], FF: [['a', 7], ['d', 1.4], ['x', 1.6]] }[l]);

// ---------- odds ----------
const theirs = M => M.level ??= (() => { const L = M.m.s[1 - M.side].on.filter(o => o.line !== 'GK').map(o => ratingFor(o.p, o.line)); return L.reduce((a, b) => a + b, 0) / (L.length || 1); })();
const ours = M => M.own ??= (() => { const L = M.m.s[M.side].on.filter(o => o.line !== 'GK').map(o => ratingFor(o.p, o.line)); return L.reduce((a, b) => a + b, 0) / (L.length || 1); })();
const SHOTS = ['point', 'two', 'goal'];
// How much distance and angle add to a shot. pos: [metres from goal, side from -1 to 1]
export function shotCost(kind, pos, put) { const [near, per] = C.dist[kind], d = Math.max(0, pos[0] - near); return C.shot[kind] + d * per + Math.max(0, Math.abs(pos[1]) - 0.25) * C.angle * (kind === 'goal' ? 1.4 : 1) + (put ? C.shot.put : 0); }
export const skillFor = (w, ch) => ch[1].reduce((s, k) => s + w.pro.at[k], 0) / ch[1].length;
export function chance(w, M, mo, ch) {
  const p = me(w), pos = shotFrom(M, ch), hard = ch[2] + (ch[7]?.hard || 0) + (C.kind[ch[3]] || 0) + (SHOTS.includes(ch[3]) && mo.on === 'a' ? shotCost(ch[3], pos, ch[7]?.put) : 0), late = LAST.includes(mo.src) || mo.src?.step;
  const o = M.m.s[M.side].on.find(x => x.p.id === ME), tired = o ? Math.max(0, (M.m.t - o.from) / 60 * (0.0016 - w.pro.at.stamina * 0.000011) * 10) : 0;
  const v = C.base[mo.on] + ((skillFor(w, ch) - theirs(M)) * (C.gain[ch[3]] || 1) - hard) * C.slope + p.form * 0.012 - tired * 0.1 - Math.max(0, 85 - p.cond) * 0.002 - (mo.on === 'a' ? (M.m.ps[ME]?.p || 0) * C.marked * 0.3 : 0), up = boosts(w, M, mo, ch).reduce((t, x) => t + x[1], 0);
  return clamp(v + up, 0.05, 0.95);
}
// Where a shot is struck from: the spot you are at, or the one the choice takes you to first.
export const shotFrom = (M, ch) => (SHOTS.includes(ch[3]) && ch[7]?.to ? ch[7].to : M.pos || [25, 0]);
const facts = (w, M) => { const t = M.m.t; return { first: t < M.full / 4, last: t > M.full * 0.75, big: M.big, away: M.side === 1 && !M.m.neutral, wet: !!M.m.env?.wet, bench: M.role === 'bench', under: theirs(M) > ours(M) + 1 }; };
// What moves the odds of one choice, by name: [[name, change]]. Abilities together never add more than CONFIG.pro.lift.
export function boosts(w, M, mo, ch) {
  const by = {}, add = (n, v) => { if (v) by[n] = (by[n] || 0) + v; }, s = facts(w, M), late = !!mo.late;
  for (const x of working(w)) add(x.n, (x.e.on?.[mo.on] || 0) + (late ? x.e.on?.late || 0 : 0) + (x.e.kind?.[ch[3]] || 0) + (x.e.odds && ch[1].some(a => x.e.odds[0].includes(a)) ? x.e.odds[1] : 0) + (M.run > 0 ? x.e.chain || 0 : 0) + (M.hot < 0 ? x.e.bounce || 0 : 0) + Object.entries(x.e.time || {}).reduce((t, [k, v]) => t + (s[k] ? v : 0), 0));
  const L = Object.entries(by), tot = L.reduce((t, x) => t + x[1], 0); if (tot > C.lift) for (const x of L) x[1] *= C.lift / tot;
  const hot = clamp(M.hot, -C.hot.max, C.hot.max), extra = [mo.see?.[mo.ch.indexOf(ch)] || ['', 0], [M.mods.n, (M.mods[mo.on] || 0) + (late ? M.mods.late || 0 : 0)], hot > 0 ? ['Hot streak', hot * C.hot.up * (1 + Math.min(1, sum(w, 'roll')))] : hot < 0 && !sum(w, 'bounce') ? ['Rattled', hot * C.hot.down] : ['', 0], ['Signature play', M.armed ? C.sig.add : 0]];
  return [...L, ...extra.filter(x => x[1])];
}

// ---------- what a result means ----------
// [words on the button, 1 good | -1 bad | 0 neither]
export const RESULT = {
  goal: ['Goal', 1], two: ['Two points', 1], point: ['One point', 1], gassist: ['Goal for a teammate', 1], passist: ['Point for a teammate', 1], on: ['The play goes on', 1], break: ['A clear run at them', 1], free: ['A kickable free for us', 1], pen: ['Penalty for us', 1],
  keep: ['We keep the ball', 0], wide: ['Wide', -1], saved: ['Saved', -1], lost: ['We lose the ball', -1], won: ['We win the ball', 1], hold: ['They get nothing', 1], pass: ['They play around you', -1], apoint: ['They score a point', -1], atwo: ['They score two', -1], agoal: ['They score a goal', -1],
  foul: ['A free against us', -1], apen: ['Penalty against us', -1], black: ['Black card: ten minutes off', -1], yellow: ['Yellow card', -1], wonko: ['We win the kick-out', 1], lostko: ['They win the kick-out', -1], lift: ['The team lifts', 1], rest: ['You get your breath back', 1], flat: ['It costs you energy', -1], nothing: ['Nothing comes of it', 0], knock: ['A knock', -1], offhurt: ['You come off', 0],
};

// ---------- finding the next moment ----------
const mg = M => total(M.m.s[M.side].sc) - total(M.m.s[1 - M.side].sc);
const scene = (w, M) => ({ m: mg(M), min: M.m.t / 60, big: M.big, wet: !!M.m.env?.wet, bench: M.role === 'bench', debut: !M.g.f ? w.pro.tot.cg + w.pro.tot.ug < 1 : w.pro.tot.g < 1 && M.role === 'start' });
const onField = M => M.m.s[M.side].on.some(o => o.p.id === ME) && !M.m.s[M.side].bin.some(b => b.id === ME);
// Something you have not seen lately: unseen first, then the ones seen longest ago.
function fresh(w, M, L) { const seen = w.pro.recent, at = x => seen.indexOf(x.id), un = L.filter(x => at(x) < 0), pool = un.length ? un : [...L].sort((a, b) => at(b) - at(a)).slice(0, Math.max(1, Math.ceil(L.length / 3))), mo = M.r.weighted(pool.map(x => [x, x.when ? 2 : 1])); w.pro.recent = [mo.id, ...seen.filter(i => i !== mo.id)].slice(0, 120); return mo; }
export function place(r, mo, near) { if (!mo.x) return null; const [a, b] = mo.x, s = mo.w === 'c' ? r.next() * 0.6 - 0.3 : mo.w === 'line' ? (r.chance(0.5) ? 1 : -1) : mo.w === 'w' ? (0.55 + r.next() * 0.3) * (r.chance(0.5) ? 1 : -1) : r.next() * 1.5 - 0.75; return near ? [clamp(near[0], a, b), mo.w === 'w' && Math.abs(near[1]) < 0.5 ? s : mo.w === 'c' ? clamp(near[1], -0.35, 0.35) : near[1]] : [Math.round(a + r.next() * (b - a)), Math.round(s * 100) / 100]; }
// What you see when you look up: one choice is more on than usual, and one is less. It is shown with the odds, so reading it is the skill.
const SEE = { shot: ['Time on the ball', 'You are off balance'], goal: ['A gap beside the keeper', 'Bodies on the line'], pass: ['{mate} is free', 'A hard pass to hit'], run: ['Grass in front of you', 'The cover is across'], keep: ['Help close by', 'They are pressing'], foul: ['They are late to you', 'The referee is far away'], won: ['The ball is showing', 'It is well shielded'], hold: ['{foe} is on the wrong foot', '{foe} is well balanced'], air: ['A clean jump at it', 'Bodies in the way'], kick: ['Slow to mark up', 'Marked on every side'], x: ['A good moment for it', 'A bad moment for it'] };
const SEEN = { put: ['The wind is with you', 'The wind is against you'], gkpen: ['A glance gave it away', 'No clue at all'] };
const seeing = (on, ch) => (on === 'x' && !SHOTS.includes(ch[3]) && !/assist/.test(ch[3]) ? 'x' : ch[3] === 'goal' ? 'goal' : SHOTS.includes(ch[3]) ? 'shot' : ['gassist', 'passist'].includes(ch[3]) || (on === 'a' && /\{mate\}/.test(ch[0])) ? 'pass' : on === 'k' && ch[7]?.to && ch[1].includes('pass') ? 'kick' : ch[1].includes('catch') ? 'air' : ['free', 'pen'].includes(ch[3]) ? 'foul' : ch[3] === 'keep' ? 'keep' : on === 'a' || ['on', 'break'].includes(ch[3]) ? 'run' : ['won', 'wonko'].includes(ch[3]) ? 'won' : 'hold');
function look(r, src) { const say = ch => (ch[7]?.put && SEEN.put) || SEEN[src.id] || SEE[seeing(src.on, ch)], n = src.ch.length, g = r.int(0, n - 1), b = (g + r.int(1, n - 1)) % n; return src.ch.map((ch, i) => (i === g ? [say(ch)[0], C.read.up] : i === b ? [say(ch)[1], -C.read.down] : null)); }
// Two-pointers come from outside the arc and nowhere else, so a kick from hand is worth what the spot says.
const honest = (ch, pos) => { const at = SHOTS.includes(ch[3]) && ch[7]?.to ? ch[7].to : pos; if (!at) return ch; const k = ch[3] === 'point' && at[0] >= 40.5 ? 'two' : ch[3] === 'two' && at[0] < 40.5 ? 'point' : ch[3]; return k === ch[3] ? ch : [...ch.slice(0, 3), k, ...ch.slice(4)]; };
export function show(w, M, src, keep) {
  const m = M.m, foes = m.s[1 - M.side].on.filter(o => o.line !== 'GK').sort((a, b) => ratingFor(b.p) - ratingFor(a.p)), mates = m.s[M.side].on.filter(o => o.p.id !== ME && o.line !== 'GK');
  if (!keep || !M.names) { const f = foes.find(o => o.p.id === RIV) && M.r.chance(0.5) ? foes.find(o => o.p.id === RIV) : foes[M.r.int(0, Math.min(5, foes.length - 1))], q = M.r.weighted(mates.map(o => [o, { FF: 3, HF: 3, MF: 2, HB: 1, FB: 0.6 }[o.line]])); M.mate = q.p.id; M.names = { foe: surname(f.p.n), mate: surname(q.p.n), them: m.s[1 - M.side].name, us: m.s[M.side].name }; }
  if (!mates.some(o => o.p.id === M.mate)) M.mate = mates[0].p.id;
  const t = x => named(w, x, M.names); M.pos = src.on ? place(M.r, src, keep && !M.fromEcho ? M.go : null) : null; M.fromEcho = 0;
  const see = src.plan ? [] : look(M.r, src).map(x => x && [t(x[0]), x[1]]);
  M.now = { see, id: src.id, on: src.on, src, late: LAST.includes(src) || src.step ? 1 : 0, plan: src.plan || 0, t: t(src.t), ch: src.ch.map(c => { const h = src.plan ? c : honest(c, M.pos); return src.plan ? [t(h[0]), h[1], t(h[2])] : [t(h[0]), ...h.slice(1, 5), t(h[5]), t(h[6]), h[7]]; }) }; return M.now;
}
export const named = (w, t, v = {}) => { const P = w.pro, map = { k: P.kn, mum: first(P.mum.name), dad: first(P.dad.name), ...v }; return t.replace(/\{(\w+)\}/g, (_, k) => map[k] ?? k).replace(/(^|[.!?] )([a-zà-ÿ])/g, (_, a, b) => a + b.toUpperCase()); };
// Plays on until you are in the thick of it (returns the moment), or until it is over (returns null).
export function toMoment(w, M) {
  const m = M.m, p = me(w), T = m.s[M.side], C1 = () => scene(w, M), plan = (L, n) => ({ ...fresh(w, M, L.filter(x => (n === 1 && M.big && C1().debut === false ? !x.when || x.when(C1()) : !x.when || x.when(C1())))), plan: n });
  if (M.next) { const s = M.next; M.next = null; if (!m.done && onField(M)) return show(w, M, s, true); }
  M.run = 0;
  if (!M.pre) { M.pre = 1; const c = C1(), must = c.bench ? 'pre_bench' : c.debut ? 'pre_first' : c.big && M.r.chance(0.5) ? 'pre_big' : null; return show(w, M, must ? { ...PRE.find(x => x.id === must), plan: 1 } : plan(PRE, 1)); }
  let guard = 0; while (!m.done && guard++ < 900) {
    if (!M.ht && m.period === 2) { M.ht = 1; if (onField(M)) return show(w, M, plan(HALFTIME, 2)); }
    if (M.role === 'bench' && !M.in && m.t >= M.on && m.period >= 2) { M.in = 1; const L = T.on.filter(o => w.pro.lines.includes(o.line) && !T.bin.some(b => b.id === o.p.id)), off = L.sort((a, b) => ratingFor(a.p) - ratingFor(b.p))[0]; if (off) { m.inputs.push({ tick: m.tick, side: M.side, kind: 'sub', out: off.p.id, in: ME, ai: true }); if (!doSub(m, M.side, off.p.id, ME) && T.subs >= m.subsMax) M.never = 1; } }
    if (onField(M) && m.period <= 2) {
      const e = M.echo.findIndex(x => m.t >= x.at); if (e >= 0) { const [x] = M.echo.splice(e, 1); M.names = x.names; M.mate = x.mate; M.fromEcho = 1; return show(w, M, STEP[x.id], true); }
      const left = M.full - m.t; if (!M.lateDone && left < 420 && left > 0 && Math.abs(mg(M)) <= 5) { M.lateDone = 1; const L = LAST.filter(x => x.who.includes(p.line) && x.when(C1())); if (L.length && M.r.chance(0.72)) return show(w, M, fresh(w, M, L)); }
      if (M.at.length && m.t >= M.at[0]) { M.at.shift(); const k = M.kinds.shift(), ok = x => x.who.includes(p.line) && !M.used.includes(x.id) && (!x.when || x.when(C1())); let L = OPEN.filter(x => x.on === k && ok(x)); if (!L.length) L = OPEN.filter(ok); if (L.length) { const mo = fresh(w, M, L); M.used.push(mo.id); return show(w, M, mo); } }
    }
    const before = m.ev.length; step(m); for (let i = before; i < m.ev.length; i++) if (m.ev[i].type === 'sub' && m.ev[i].out === ME) M.taken = m.ev[i].min;
  }
  return null;
}

// ---------- playing a choice ----------
export function play(w, M, i) {
  if (M.now.plan) return settle(w, M, i);
  const m = M.m, mo = M.now, ch = mo.ch[i], x = ch[7] || {}, us = M.side, th = 1 - us, pct = chance(w, M, mo, ch), ok = M.r.chance(pct), kind = ok ? ch[3] : ch[4], P = w.pro, s0 = m.ps[ME], T = m.s[us], from = SHOTS.includes(ch[3]) && x.to ? x.to : M.pos;
  const put = x.put, shooter = T.on.find(o => o.p.id === ME); let tail = ''; const note = (side, pid, type, e = {}) => act(m, side, type, pid, { me: pid === ME ? 1 : 0, pro: 1, at: from ? { d: from[0], s: from[1] } : undefined, ...e });
  const free = () => { const t = T.on.filter(o => o.line !== 'GK').sort((a, b) => b.p.a.free - a.p.a.free)[0], hit = M.r.chance(0.8); note(us, t.p.id, hit ? 'free' : 'wide', { put: 1 }); const n = t.p.id === ME ? 'You' : surname(t.p.n); tail = hit ? ` ${n === 'You' ? 'You put' : `${n} puts`} the free over.` : ` ${n === 'You' ? 'You miss' : `${n} misses`} the free.`; };
  const foe = (type, e) => note(th, null, type, e);
  if (SHOTS.includes(kind)) note(us, ME, kind, { put }); else if (kind === 'wide') note(us, ME, 'wide', { put }); else if (kind === 'saved') note(us, ME, 'saved');
  else if (kind === 'gassist') { note(us, M.mate, 'goal', { by: ME }); M.mine.made += 3; } else if (kind === 'passist') { note(us, M.mate, 'point', { by: ME }); M.mine.made += 1; }
  else if (kind === 'free') free(); else if (kind === 'pen') { const hit = M.r.chance(0.76); note(us, null, hit ? 'goal' : 'saved'); tail = hit ? ` ${surname(m.ev.findLast(e => e.type === 'goal')?.name || '')} buries the penalty.` : ' The penalty is saved.'; }
  else if (kind === 'keep') { act(m, us, 'turn'); s0 && (T.sc.poss++); } else if (kind === 'break') { act(m, us, 'turn'); const v = M.r.next(); if (v < 0.12) { note(us, null, 'goal'); tail = ' It ends in the net at the other end.'; } else if (v < 0.62) { note(us, null, 'point'); tail = ' It ends with a point.'; } else tail = ' The attack breaks down in the end.'; }
  else if (kind === 'lost' || kind === 'pass' || kind === 'lostko' || kind === 'hurtlost') act(m, th, 'turn'); else if (kind === 'won' || kind === 'hold' || kind === 'wonko') act(m, us, 'turn');
  else if (kind === 'apoint') foe('point'); else if (kind === 'atwo') foe('two'); else if (kind === 'agoal') foe('goal');
  else if (kind === 'foul') { const hit = M.r.chance(0.72); foe(hit ? 'free' : 'wide', { put: 1 }); tail = hit ? ' They put the free over.' : ' They miss the free.'; } else if (kind === 'apen') { const hit = M.r.chance(0.74); foe(hit ? 'goal' : 'saved'); tail = hit ? ' They score it.' : ' It is saved!'; }
  else if (kind === 'black' || kind === 'yellow') { act(m, us, kind, ME); tail = m.ps[ME].r ? ' It is your second card, and you are gone.' : ''; } else if (kind === 'knock' || kind === 'offhurt') { act(m, us, 'hurt', ME); M.taken = Math.floor(m.t / 60); if (kind === 'knock') P.knock = 1; }
  else if (kind === 'lift') T.talk = Math.min(1.03, T.talk + 0.006); else if ((kind === 'rest' || kind === 'flat') && shooter) shooter.from = kind === 'rest' ? Math.min(m.t, shooter.from + 420) : Math.max(0, shooter.from - 240);
  if (M.armed) { M.armed = 0; M.sig--; } if (mo.on === 'd' && ok && me(w).line === 'GK') M.mine.saves++;
  M.hot = ok ? Math.max(0, M.hot) + 1 : Math.min(0, M.hot) - 1; M.mine.calls++; if (ok) M.mine.ok++;
  const later = x[ok ? 'okL' : 'noL']; if (later && !M.echo.some(e => e.id === later[0])) M.echo.push({ id: later[0], at: m.t + later[1] * 60, names: M.names, mate: M.mate });
  const then = STEP[ok ? x.ok || (x.okx && M.r.chance(0.6) ? x.okx : x.okn) : x.no]; if (then && ++M.run < C.follow && !m.done) { M.next = then; M.go = x.to && kind === 'on' ? x.to : [then.x ? (then.x[0] + then.x[1]) / 2 : 25, M.pos?.[1] || 0]; }
  const feel = x.f?.[ok ? 0 : 1] || {}; bump(w, feel); const said = `${ok ? ch[5] : ch[6]}${tail}`, out = { id: mo.id, t: mo.t, pick: ch[0], ok, pct, txt: said, kind, feel, more: !!M.next, min: Math.floor(m.t / 60) + 1, pos: M.pos, step: M.run, hot: M.hot };
  M.done.push(out); M.now = null; P.sea.calls[0]++; if (ok) P.sea.calls[1]++; return out;
}
// A choice before the throw-in or at half-time: no dice, and it holds until the next one.
function settle(w, M, i) {
  const mo = M.now, [pick, e, txt] = mo.ch[i], o = M.m.s[M.side].on.find(x => x.p.id === ME); M.now = null; M.mods = { n: mo.plan === 1 ? 'Your plan' : 'Half-time', a: e.a, d: e.d, k: e.k, x: e.x, late: e.late };
  bump(w, Object.fromEntries(Object.entries(e).filter(([k]) => k in w.pro.st))); if (e.legs && o) o.from = clamp(o.from + e.legs * 90, 0, Math.max(M.m.t, 600));
  if (e.more) { const from = Math.max(M.m.t, M.on), at = from + (M.full - 420 - from) * (0.25 + M.r.next() * 0.6); M.at.push(at); M.at.sort((a, b) => a - b); M.kinds.push('a'); }
  return { plan: 1, more: true, ok: true, pick, txt, feel: {} };
}
// What a sensible player would do: the choice with the best return for its risk.
const WORTH = { goal: 3, two: 2, point: 1, gassist: 3, passist: 1, on: 1.15, break: 0.95, free: 0.8, pen: 2.2, keep: 0.42, wide: 0, saved: 0.1, lost: -0.4, won: 0.5, hold: 0.25, pass: -0.45, apoint: -1, atwo: -2, agoal: -3, foul: -0.75, apen: -2.2, black: -1.2, yellow: -0.4, wonko: 0.45, lostko: -0.45, lift: 0.5, rest: 0.3, flat: -0.3, nothing: 0, knock: -0.8, offhurt: -0.6 };
export const worth = (w, M, ch) => { const p = chance(w, M, M.now, ch); return p * WORTH[ch[3]] + (1 - p) * WORTH[ch[4]]; };
export const auto = (w, M) => (M.now.plan ? (hash(M.m.seed, M.now.id) % M.now.ch.length) : M.now.ch.map((ch, i) => [i, worth(w, M, ch)]).sort((a, b) => b[1] - a[1])[0][0]);
export function runOut(w, M, pick = auto) { let mo = M.now || toMoment(w, M); while (mo) { play(w, M, pick(w, M)); mo = toMoment(w, M); } return M; }
export function simTo(w, M, t) { let mo = M.now; while (mo && M.m.t < t) { play(w, M, auto(w, M)); mo = toMoment(w, M); } return mo; }

// ---------- marks out of ten ----------
// Everyone on the field gets one from what the engine saw; yours adds what you did with your decisions.
export function markOf(m, i, id, extra = null) {
  const s = m.ps[id]; if (!s || s.min < 5) return null; const d = total(m.s[i].sc) - total(m.s[1 - i].sc), o = m.s[i].on.find(x => x.p.id === id), line = o?.line || 'MF', back = ['GK', 'FB', 'HB'].includes(line), against = total(m.s[1 - i].sc);
  let v = 6 + rng(hash(m.seed, 'mark', id)).normal(0, 0.35) + s.g * 0.9 + s.p * (back ? 0.3 : 0.2) - s.w * 0.12 + clamp(d * 0.045, -0.6, 0.6) + (back ? clamp((21 - against) * 0.05, -0.6, 0.6) : 0) - (s.b ? 0.5 : 0) - (s.r ? 1 : 0);
  if (extra) v += extra.made * 0.16 + (extra.ok - extra.calls * 0.55) * 0.45 + extra.saves * 0.15; return clamp(r1(v), 3, 10);
}
export const bestOn = (m, mine, id) => { let b = 0; for (const i of [0, 1]) for (const o of m.s[i].on) if (o.p.id !== ME) b = Math.max(b, markOf(m, i, o.p.id) || 0); return mine >= b; };

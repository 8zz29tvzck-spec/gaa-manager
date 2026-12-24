// Be a player: who you are. Parents, childhood, skills and their ceilings, archetypes, abilities, feelings, and how a choice is shown and applied.
// Rules only, no DOM. Your state is W.pro, and you are also an ordinary player in W.players, so matches treat you like anyone else.
import { CONFIG } from './config.js?v=20261224172930';
import { rng } from './rng.js?v=20261224172930';
import { ATTRS, ATTR_LABEL, WEIGHTS, ratingFor, personName } from './gen.js?v=20261224172930';
import { ARCH, ABIL, COMBOS } from './data/proskills.js?v=20261224172930';
import { PARENTS, HOMES, YOUTH } from './data/prolife.js?v=20261224172930';

export const C = CONFIG.pro, ME = 900001, RIV = 900002; // fixed ids, far above any the world hands out
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), r1 = v => Math.round(v * 10) / 10;
export const LINES = { GK: 'Goalkeeper', FB: 'Full-back line', HB: 'Half-back line', MF: 'Midfield', HF: 'Half-forward line', FF: 'Full-forward line' };
export const LINE1 = { GK: 'goalkeeper', FB: 'full-back', HB: 'half-back', MF: 'midfielder', HF: 'half-forward', FF: 'full-forward' };
export const me = w => w.players[ME];
export const attrName = a => ATTR_LABEL[a] || a;
export const surname = n => n.split(' ').slice(1).join(' ') || n, first = n => n.split(' ')[0];
export const dice = (w, tag) => rng(`${w.seed}|pro|${tag}|${w.year}|${w.wk}|${++w.pro.n}`);
export const ratingAt = (a, line) => Object.entries(WEIGHTS[line]).reduce((s, [k, v]) => s + v * a[k], 0);
export const rating = (w, line = me(w).line) => ratingAt(w.pro.at, line);

// ---------- parents and childhood ----------
const LASTS = ['Murphy', 'Kelly', 'Walsh', 'Byrne', 'Ryan', 'Doyle', 'Gallagher', 'Doherty', 'Lynch', 'Murray', 'Quinn', 'Moore', 'Carroll', 'Daly', 'Brennan', 'Burke', 'Collins', 'Duffy', 'Hughes', 'Flynn', 'Nolan', 'Keane', 'Moran', 'Boyle', 'Foley', 'Hayes', 'Brady', 'Morgan'];
const FIRSTS = ['Cian', 'Oisín', 'Darragh', 'Conor', 'Tadhg', 'Fionn', 'Cathal', 'Eoin', 'Rory', 'Senan', 'Shane', 'Lorcan', 'Dara', 'Killian', 'Odhrán', 'Peadar'];
export const anyName = r => [r.pick(FIRSTS), r.pick(LASTS)];
// Four people to choose from for each parent. hall: your own retired players, who can turn up as a father.
export function rollParents(seed, side, last, hall = []) {
  const r = rng(`${seed}|${side}`), keys = Object.keys(PARENTS).filter(k => (side === 'mum' ? !['corner', 'medal', 'midfield', 'free', 'keeper'].includes(k) : !['ladies', 'camogie'].includes(k))), out = [];
  while (out.length < 4) { const k = r.pick(keys); if (out.some(p => p.k === k)) continue; const n = personName(r, side === 'mum' ? 'F' : 'M'); out.push({ k, name: `${first(n)} ${last || surname(n)}` }); }
  if (side === 'dad' && hall.length) { const h = r.pick(hall); out[0] = { k: 'own', name: h.name, own: { line: h.line, up: h.up, body: h.body || [0, 0] } }; }
  return out;
}
export const parentInfo = p => (p.own ? { job: 'Your own retired player', line: p.own.line, up: p.own.up, body: p.own.body, home: 'famous' } : { job: PARENTS[p.k][0], line: PARENTS[p.k][1], up: PARENTS[p.k][2], body: PARENTS[p.k][3], home: PARENTS[p.k][4] });
export const homeText = p => HOMES[parentInfo(p).home];
const tier = (a, line) => { const v = WEIGHTS[line][a] || 0; return v >= 0.15 ? 'key' : v > 0 ? 'near' : 'far'; };
const only = (a, line) => a === 'keep' && line !== 'GK'; // an outfield player never keeps goal
export function ceiling(line, parents, rep = 72, r = null) {
  const cap = {};
  for (const a of ATTRS) {
    cap[a] = C.ceil[tier(a, line)] + (rep - 72) * C.home; for (const p of parents.filter(Boolean)) cap[a] += (parentInfo(p).up[a] || 0) * C.gene;
    if (r) cap[a] += r.normal(0, C.luck); if (only(a, line)) cap[a] = 20; cap[a] = clamp(cap[a], 5, 99);
  }
  return cap;
}
// What two parents are worth to you in one line of the field, in rating points on your ceiling.
export const geneFit = (parents, line) => ratingAt(ceiling(line, parents), line) - ratingAt(ceiling(line, []), line);
export const yearsOf = seed => { const r = rng(seed + '|youth'); return YOUTH.map(v => r.pick(v)); };
export const potential = w => ratingAt(w.pro.cap, me(w).line);

// d: { first, last, line, dad, mum, youth: [choice at each age], arch }. Returns your ceilings, your skills at 16 and what childhood left behind.
export function born(seed, d, rep) {
  const r = rng(`${seed}|me|${d.first}${d.last}`), cap = ceiling(d.line, [d.dad, d.mum], rep, r), at = {}, st = { mgr: 50, club: 55, fam: 65, work: 55, body: 92, name: 12 }, build = [180 + (d.line === 'MF' ? 6 : d.line === 'GK' ? 5 : 0) + r.int(-4, 5), 72 + r.int(-3, 5)];
  for (const a of ATTRS) at[a] = only(a, d.line) ? cap[a] : cap[a] - C.gap[tier(a, d.line)] + (rep - 72) * C.homeAt + r.normal(0, 1.5);
  for (const p of [d.dad, d.mum]) if (p) { const b = parentInfo(p).body; build[0] += Math.round(b[0] * 0.6); build[1] += Math.round(b[1] * 0.6); }
  yearsOf(seed).forEach((y, i) => {
    const e = y[3][d.youth?.[i] ?? 0][1]; for (const [a, v] of Object.entries(e.cap || {})) if (!only(a, d.line)) cap[a] = clamp(cap[a] + v, 1, 99); for (const [a, v] of Object.entries(e.att || {})) if (!only(a, d.line)) at[a] += v;
    for (const [k, v] of Object.entries(e.st || {})) st[k] = clamp(st[k] + v, 0, 100); if (e.body) { build[0] += e.body[0]; build[1] += e.body[1]; }
  });
  const A = ARCH[d.line].find(x => x[0] === d.arch); if (A) for (const [k, v] of Object.entries(A[3])) { cap[k] = clamp(cap[k] + v, 1, 99); at[k] += v / 2; }
  for (const a of ATTRS) at[a] = clamp(Math.min(at[a], cap[a]), 1, 99);
  return { cap, at, st, build };
}

// ---------- skills ----------
// Your exact skills live in w.pro.at; the match engine reads whole numbers.
export function sync(w) { const p = me(w), P = w.pro; for (const a of ATTRS) p.a[a] = Math.round(clamp(P.at[a], 1, 99)); p.pot = Math.round(Math.max(ratingFor(p), ratingAt(P.cap, p.line))); }
// What changed since 'season' or 'career' began: { d: { skill: change }, from, rt }
export function gains(w, span) { const P = w.pro, from = span === 'career' ? P.at0 : P.sea.at, d = {}; for (const a of ATTRS) if (!only(a, me(w).line)) d[a] = r1(P.at[a] - from[a]); return { d, from, rt: r1(rating(w) - ratingAt(from, me(w).line)) }; }

// ---------- archetypes and abilities ----------
export const archetypes = line => ARCH[line].map(([id, n, x, up, sig]) => ({ id, n, x, up, sig }));
export const archOf = w => archetypes(w.pro.line0).find(a => a.id === w.pro.arch) || null;
const ALL = ABIL.map(([id, n, g, cost, x, need, e]) => ({ id, n, g, cost, x, need, e })), abil = id => ALL.find(a => a.id === id);
const MIXES = COMBOS.map(([id, n, a, b, x, e]) => ({ id, n, a: abil(a), b: abil(b), x, e })), combo = id => MIXES.find(c => c.id === id);
export const abilities = w => ALL.filter(a => a.id !== 'reflex' || !w || me(w).line === 'GK'), combos = w => MIXES.filter(c => c.id !== 'cat' || !w || me(w).line === 'GK');
export const comboWith = (w, id) => MIXES.find(c => w.pro.ab.mix.includes(c.id) && (c.a.id === id || c.b.id === id)) || null;
export const games = w => w.pro.tot.g + w.pro.tot.cg + w.pro.tot.ug;
export const careerGames = games;
export const slots = w => 2 + C.slots.filter(n => games(w) >= n).length, nextSlot = w => C.slots.find(n => games(w) < n) || 0;
export const points = w => Math.floor(w.pro.xp / 100) - w.pro.ab.own.reduce((s, id) => s + abil(id).cost, 0) - w.pro.ab.mix.length * C.combo;
export function buyBlock(w, id) { const a = abil(id); for (const [k, v] of Object.entries(a.need)) if (w.pro.at[k] < v) return `Needs ${attrName(k).toLowerCase()} ${v}. You have ${Math.floor(w.pro.at[k])}`; return points(w) < a.cost ? `Costs ${a.cost} point${a.cost > 1 ? 's' : ''}` : ''; }
export function buy(w, id) { const A = w.pro.ab; if (A.own.includes(id) || buyBlock(w, id)) return false; A.own.push(id); if (A.on.length < slots(w)) A.on.push(id); return true; }
export function equip(w, id) { const A = w.pro.ab; if (A.on.includes(id)) A.on = A.on.filter(x => x !== id); else if ((A.mix.includes(id) || (A.own.includes(id) && !comboWith(w, id))) && A.on.length < slots(w)) A.on.push(id); else return false; return true; }
export function mixBlock(w, id) { const A = w.pro.ab, c = combo(id), gone = [c.a, c.b].filter(x => !A.own.includes(x.id)); if (gone.length) return gone.length === 2 ? 'You need both' : `You still need ${gone[0].n}`; if ([c.a, c.b].some(x => comboWith(w, x.id))) return `${[c.a, c.b].find(x => comboWith(w, x.id)).n} is already in a combination`; return points(w) < C.combo ? `Costs ${C.combo} points` : ''; }
// Two become one, and free a slot. Taking them apart gives the points back.
export function mix(w, id) { const A = w.pro.ab, c = combo(id); if (!c || A.mix.includes(id) || mixBlock(w, id)) return false; A.mix.push(id); A.on = A.on.filter(x => x !== c.a.id && x !== c.b.id); if (A.on.length < slots(w)) A.on.push(id); return true; }
export function unmix(w, id) { const A = w.pro.ab, c = combo(id); if (!A.mix.includes(id)) return false; const was = A.on.includes(id); A.mix = A.mix.filter(x => x !== id); A.on = A.on.filter(x => x !== id); if (was) for (const x of [c.a.id, c.b.id]) if (A.on.length < slots(w)) A.on.push(x); return true; }
export const nameOf = id => (abil(id) || combo(id))?.n || '';
// Everything working for you now, by name.
export const working = w => { const a = archOf(w); return [...(a ? [a.sig] : []), ...w.pro.ab.on.flatMap(id => { const c = combo(id); return c ? [c.a.e, c.b.e, c.e].map(e => ({ n: c.n, e })) : abil(id) || []; })]; };
export const times = (w, k) => working(w).reduce((m, s) => m * (s.e[k] ?? 1), 1), sum = (w, k) => working(w).reduce((m, s) => m + (s.e[k] || 0), 0);
export const signatures = w => Math.min(C.sig.max, sum(w, 'sig') + w.pro.ab.on.filter(combo).length);
export function addXp(w, n) { n = Math.round(n * times(w, 'xp')); const P = w.pro, was = Math.floor(P.xp / 100); P.xp += n; if (Math.floor(P.xp / 100) > was) say(w, 'You have earned an ability point.'); return n; }

// ---------- feelings, news and effects ----------
export const FEEL = { mgr: 'Manager', club: 'Club', fam: 'Family', work: 'Work', body: 'Body', name: 'Name' };
export const feelName = (w, k) => (k === 'work' ? { school: 'School', college: 'College' }[w?.pro?.life?.k] || 'Work' : FEEL[k]);
// The nearer a feeling is to its limit, the less one more week moves it. The body is plain arithmetic.
export function bump(w, d) { const P = w.pro; for (const [k, v] of Object.entries(d)) if (k in P.st) { const x = P.st[k], far = v > 0 ? x - 50 : 50 - x; P.st[k] = clamp(x + v * (k === 'body' ? 1 : clamp(1 - far / 55, 0.1, 1)), 0, 100); } }
export function say(w, t, k = '') { const P = w.pro; P.news.unshift({ y: w.year, wk: w.wk, t, k }); P.news.length = Math.min(P.news.length, 60); }
export function log(w, t) { w.pro.log.unshift({ y: w.year, a: me(w).age, t }); if (w.pro.log.length > 140) w.pro.log.length = 140; }
// What a list of effects does, as [text, 1 good | -1 bad | 0 neither], in the numbers it uses. w is only needed for the name of your work.
export function chipsOf(e, w = null) {
  const out = [], put = (n, v, sfx = '', good = 1) => { if (v) out.push([`${n} ${v > 0 ? '+' : '−'}${Math.abs(v)}${sfx}`, Math.sign(v) * good]); };
  for (const k of ['mgr', 'club', 'fam', 'work', 'body', 'name']) if (typeof e[k] === 'number') put(feelName(w, k), e[k]); put('Fitness', e.cond, '%'); put('Form', e.form);
  for (const [a, d] of Object.entries(e.att || {})) put(attrName(a), d); for (const [a, d] of Object.entries(e.cap || {})) put(`${attrName(a)} ceiling`, d);
  if (e.miss) out.push([`Miss ${e.miss} week${e.miss > 1 ? 's' : ''} of football`, -1]); if (e.inj) out.push([`Out for ${e.inj[1]} weeks`, -1]);
  if (e.flag === 'captain') out.push(['You are county captain', 1]); if (e.flag === 'clubcap') out.push(['You are club captain', 1]);
  const d = e.do; if (d) { const t = { callup: ['You make the county panel', 1], leaving: d[1] > 0 ? ['Better results', 1] : d[1] < 0 ? ['Worse results', -1] : null, exam: d[1] > 0 ? ['Better chance of passing', 1] : d[1] < 0 ? ['Worse chance of passing', -1] : null, summer: ['Away until August', 0], abroad: ['Away for a year', 0], aussie: ['Away for two years', 0], quit: ['Club football only', 0], retire: ['Career over', 0], chance: ['You start the next game', 1], leave: ['You leave college', 0] }[d[0]]; if (t) out.push(t); }
  if (e.next || e.later) out.push([e.next ? 'Leads to another choice' : 'Comes back later', 0]); return out;
}
export const lost = e => ({ ...(e.later && { later: e.later }), ...(e.inj && { inj: e.inj }), ...e.bad }); // what still happens when a gamble fails
export const oddsOf = (w, e) => (e.need ? clamp(0.55 + (w.pro.at[e.need[0]] - e.need[1]) * 0.02, 0.08, 0.95) : e.p ?? 1);
// What a choice will do, before you make it: { pct (null when certain), ok, no: chips, note, skill }. The same numbers the choice then uses.
export function preview(w, e) { const g = !!e.bad && oddsOf(w, e) < 1; return { pct: g ? Math.round(oddsOf(w, e) * 100) : null, ok: chipsOf(e, w), no: g ? chipsOf(lost(e), w) : [], note: e.h || '', skill: e.need ? attrName(e.need[0]) : '', none: !!e.none }; }
export function effect(w, e) {
  const P = w.pro, p = me(w), out = [], add = (k, d, s = '') => { if (Math.abs(d) >= 0.05) out.push([k, d, s]); };
  for (const k of ['mgr', 'club', 'fam', 'work', 'body', 'name']) if (typeof e[k] === 'number') { bump(w, { [k]: e[k] }); add(feelName(w, k), e[k]); }
  if (e.cond) { p.cond = clamp(p.cond + e.cond, 40, 100); add('Fitness', e.cond, '%'); }
  if (e.form) { p.form = r1(clamp(p.form + e.form, -5, 5)); add('Form', e.form); }
  for (const [a, d] of Object.entries(e.cap || {})) if (!only(a, p.line)) { P.cap[a] = clamp(P.cap[a] + d, 1, 99); P.at[a] = Math.min(P.at[a], P.cap[a]); add(`${attrName(a)} ceiling`, d); }
  for (const [a, d] of Object.entries(e.att || {})) if (!only(a, p.line)) { P.at[a] = clamp(P.at[a] + d, 1, 99); if (P.at[a] > P.cap[a]) P.cap[a] = P.at[a]; add(attrName(a), d); }
  if (e.flag) P.f[e.flag] = w.year; if (e.unflag) delete P.f[e.unflag];
  if (e.miss) { P.miss += e.miss; out.push(['Weeks missed', e.miss, 'n']); }
  if (e.inj) { p.inj = Math.max(p.inj || 0, e.inj[1]); P.hurt = e.inj[0]; out.push(['Weeks out injured', e.inj[1], 'n']); }
  sync(w); return out;
}

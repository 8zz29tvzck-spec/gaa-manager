// Be a player: the teams you play for besides the county seniors, and the year they share. School, county minors, under-20s, club and college.
// Every team here is built from the seed when it is needed, so nothing is saved but results. The same names come up through the grades with you.
import { rng, hash } from './rng.js?v=20261224173726';
import { CONFIG } from './config.js?v=20261224173726';
import { makePlayer, ratingFor, getNextId, resetIds } from './gen.js?v=20261224173726';
import { C, ME, RIV, clamp, me, rating } from './procore.js?v=20261224173726';
import { CLUBS, COLLEGES } from './data/clubs.js?v=20261224173726';

// Stages by week (week 1 is the last weekend of January). 2027 dates: Munster GAA for the provincial under-20 (final 29 April) and minor (10 May)
// championships; the GAA master fixtures booklet for the All-Ireland under-20 (8-9 and 15-16 May) and club dates (January finals); Cork's 2027 draw for a
// county club championship (late July to late October). The Sigerson follows the 2026 draw (January to early February). Rounds in between are game estimates.
export const COMPS = {
  school: { n: 'Schools championship', team: 'school', st: [['QF', 3], ['SF', 5], ['F', 8]] },
  sig: { n: 'Sigerson Cup', team: 'college', st: [['R1', 0], ['QF', 1], ['SF', 2], ['F', 3]] },
  minor: { n: 'Provincial minor championship', team: 'minor', st: [['G1', 9], ['G2', 12], ['SF', 14], ['F', 16]], next: 'aiminor' },
  aiminor: { n: 'All-Ireland minor championship', team: 'minor', st: [['QF', 20], ['SF', 22], ['F', 24]] },
  u20: { n: 'Provincial under-20 championship', team: 'u20', st: [['G1', 8], ['G2', 9], ['SF', 12], ['F', 14]], next: 'aiu20' },
  aiu20: { n: 'All-Ireland under-20 championship', team: 'u20', st: [['SF', 16], ['F', 17]] },
  clubminor: { n: 'Club minor championship', team: 'clubminor', st: [['QF', 30], ['SF', 34], ['F', 37]] },
  club: { n: 'County championship', team: 'club', st: [['G1', 28], ['G2', 31], ['G3', 34], ['QF', 36], ['SF', 38], ['F', 40]], next: 'pclub' },
  pclub: { n: 'Provincial club championship', team: 'club', st: [['QF', 42], ['SF', 44], ['F', 46]], next: 'aiclub' },
  aiclub: { n: 'All-Ireland club championship', team: 'club', st: [['SF', 50], ['F', 52]] },
};
export const STAGES = { G1: 'Group game 1', G2: 'Group game 2', G3: 'Group game 3', R1: 'Round 1', QF: 'Quarter-final', SF: 'Semi-final', F: 'Final' };
export const compName = (w, c) => { const cty = w.teams[w.pro.cty]; return { minor: `${cty.prov} minor championship`, u20: `${cty.prov} under-20 championship`, club: `${cty.name} senior championship`, clubminor: `${cty.name} club minor championship`, pclub: `${cty.prov} club championship` }[c] || COMPS[c]?.n || c; };

// ---------- how strong ----------
export const clubsOf = cty => CLUBS[cty] || CLUBS.LDN;
export const clubRating = (w, cty, i) => 52 + (w.teams[cty].rep - 70) * 0.45 + (5.5 - i) * 0.8;
const YOUTH_GAP = { 16: 25, 17: 20, 18: 15.5, 19: 12 }; // an underage county player against the county's senior level
const college = i => COLLEGES[i];
export const collegeRating = i => 62 + college(i)[2] * 1.7;

// ---------- players who are not in the world ----------
const LINEUP = ['GK', 'FB', 'HB', 'MF', 'HF', 'FF', 'FB', 'HB', 'HF', 'FF', 'MF', 'FB', 'HB', 'HF', 'FF', 'HB', 'HF', 'FF', 'FB', 'GK', 'MF', 'HF', 'FF', 'HB'];
const ageGap = a => (a <= 19 ? [9, 6.5, 4.5, 3][clamp(a, 16, 19) - 16] : a <= 21 ? 1.2 : a <= 30 ? 0 : (a - 30) * 1.3);
const build = (r, cty, line, target, age, id) => { const keep = getNextId(); resetIds(id); const p = makePlayer(r, cty, line, clamp(target, 25, 92), age); resetIds(keep); return p; };
let memo = new Map(), memoOf = '';
const once = (w, k, fn) => { if (memoOf !== w.seed || memo.size > 60) { memo = new Map(); memoOf = w.seed; } if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
// Everyone born in one year who plays for a team: the same people each season, a year older.
function cohort(w, key, cty, bornIn, n, level, base) {
  return Array.from({ length: n }, (_, i) => { const r = rng(hash(w.seed, 'cohort', key, bornIn, i)), line = LINEUP[(i + (n < 5 ? hash(key, bornIn) % 24 : 0)) % 24], tal = r.normal(0, 4.2); return build(r, cty, line, level(w.year - bornIn - 1) + tal, w.year - bornIn - 1, base + (hash(key, bornIn) % 9000) * 24 + i); });
}
export const panelOf = (w, team, cty = w.pro.cty) => once(w, `${team}|${cty}|${team === 'club' || team === 'clubminor' ? w.pro.club : w.pro.life.coll}|${w.year}`, () => {
  const y = w.year, rep = w.teams[cty].rep;
  if (team === 'minor') return cohort(w, 'cty' + cty, cty, y - 17, 24, () => rep - YOUTH_GAP[16], 1000000);
  if (team === 'u20') return [18, 19, 20].flatMap(k => cohort(w, 'cty' + cty, cty, y - k, 24, a => rep - YOUTH_GAP[a], 1000000));
  if (team === 'school') return cohort(w, 'school', cty, y - 18, 24, () => 50 + (rep - 72) * 0.3, 1300000);
  if (team === 'college') { const c = w.pro.life.coll ?? 0; return [19, 20, 21, 22].flatMap(k => cohort(w, 'coll' + c, cty, y - k, 8, () => collegeRating(c), 1600000)); }
  const lv = clubRating(w, cty, w.pro.club);
  if (team === 'clubminor') return cohort(w, 'clubm' + w.pro.club, cty, y - 17, 24, () => lv - 15, 1900000);
  return Array.from({ length: 20 }, (_, k) => k + 18).flatMap(k => cohort(w, 'club' + w.pro.club, cty, y - k, 2, a => lv + 1.5 - ageGap(a), 2200000));
});
const EMPTY = () => new Array(15).fill(null);
const suit = (p, line) => ratingFor(p, line) - (p.line === line ? 0 : line === 'GK' || p.line === 'GK' ? 30 : 5);
function pickBest(pool) {
  const xi = EMPTY(), used = new Set(), S = CONFIG.slots, order = S.map((_, i) => i).sort((a, b) => ['GK', 'MF', 'FF', 'FB', 'HB', 'HF'].indexOf(S[a]) - ['GK', 'MF', 'FF', 'FB', 'HB', 'HF'].indexOf(S[b]));
  for (const i of order) { let b = null, bv = -99; for (const p of pool) if (!used.has(p.id)) { const v = suit(p, S[i]); if (v > bv) { bv = v; b = p; } } if (b) { xi[i] = b; used.add(b.id); } }
  const rest = pool.filter(p => !used.has(p.id)).sort((a, b) => ratingFor(b) - ratingFor(a)), gk = rest.find(p => p.line === 'GK'); return { xi, bench: (gk ? [gk, ...rest.filter(p => p !== gk)] : rest).slice(0, 11) };
}
// A side for the match engine, without you in it.
export const side = (id, name, short, pool, extra = {}) => ({ id, name, short, ...pickBest(pool), lines: CONFIG.slots.slice(), tactics: {}, auto: true, coach: 0, ...extra });
const strangers = (w, key, cty, level, age) => once(w, `x|${key}|${w.year}`, () => { const r = rng(hash(w.seed, 'foe', key, w.year)); return Array.from({ length: 24 }, (_, i) => build(r.fork(i), cty, LINEUP[i], level + r.normal(i < 15 ? 0.5 : -3, 3.6), age ? age : r.int(19, 33), 2600000 + (hash(key) % 9000) * 24 + i)); });
export function opponentSide(w, o) {
  const pool = strangers(w, o.key, o.cty || w.pro.cty, o.rt, o.age); let L = pool;
  if (w.pro.riv && o.riv) { const v = w.pro.riv, p = rivalPlayer(w, v); L = [...pool.filter(q => q !== pool.find(z => z.line === p.line)), p]; }
  return side(o.id, o.name, o.short, L);
}
export const rivalPlayer = (w, v) => w.players[RIV] || { ...build(rng(hash(w.seed, 'riv', w.year)), v.cty, v.line, v.rt, me(w).age, RIV), n: v.name, id: RIV };

// ---------- the year ----------
export const COLOURS = [['#7a1e2e', '#fff'], ['#1e4fa0', '#fff'], ['#00703c', '#fff'], ['#111', '#f5c400'], ['#d0202e', '#fff'], ['#5b2a86', '#fff'], ['#f47b20', '#111'], ['#0b7f8a', '#fff'], ['#fff', '#111'], ['#6cace4', '#002855']];
const colour = k => COLOURS[hash(k) % COLOURS.length];
const SCHOOLS = ['St Fintan\'s CBS', 'Coláiste Bhríde', 'St Ronan\'s College', 'Mercy Community School', 'St Declan\'s College', 'Gaelcholáiste an Chláir', 'St Attracta\'s', 'Holy Trinity College', 'St Kieran\'s Academy', 'Abbey Community College', 'St Manchan\'s', 'Lakeview College'];
export const mySchool = w => SCHOOLS[hash(w.seed, 'school') % SCHOOLS.length];
const short = n => n.replace(/^(St|Na|An|The) /, '').replace(/[^A-Za-zÀ-ÿ]/g, '').slice(0, 3).toUpperCase();
export function myTeam(w, team) {
  const t = w.teams[w.pro.cty], P = w.pro;
  if (team === 'senior') return { name: t.name, short: t.short, col: t.colours };
  if (team === 'minor') return { name: `${t.name} minors`, short: t.short, col: t.colours }; if (team === 'u20') return { name: `${t.name} under-20s`, short: t.short, col: t.colours };
  if (team === 'school') return { name: mySchool(w), short: short(mySchool(w)), col: colour(mySchool(w)) };
  if (team === 'college') { const c = college(P.life.coll ?? 0); return { name: c[0], short: c[1], col: colour(c[0]) }; }
  const n = clubsOf(P.cty)[P.club]; return { name: n + (team === 'clubminor' ? ' minors' : ''), short: short(n), col: colour(n) };
}
export const clubName = w => clubsOf(w.pro.cty)[w.pro.club];
// Who is in the way at each stage. Finals are harder than quarter-finals, and nobody is met twice.
function opponent(w, c, st) {
  const P = w.pro, r = rng(hash(w.seed, 'draw', w.year, c, st)), cty = P.cty, T = w.teams, used = P.cal.filter(x => COMPS[x.c].team === COMPS[c].team).map(x => x.opp.key), k = COMPS[c].team;
  const hard = { G1: 0, G2: 0.5, G3: 0, R1: 0, QF: 1, SF: 2.2, F: 3.2 }[st], [lo, hi] = { SF: [1, 5], F: [0, 3] }[st] || [2, 9];
  const choose = (L, score) => { const o = L.filter(x => !used.includes(x.key)), S = (o.length ? o : L).map(x => [x, score(x)]).sort((a, b) => b[1] - a[1]), cut = S.slice(lo, hi); return r.pick(cut.length ? cut : S)[0]; };
  if (k === 'minor' || k === 'u20') {
    const prov = c === 'minor' || c === 'u20', L = Object.values(T).filter(t => t.id !== cty && !['NY', 'LDN'].includes(t.id) && (prov ? t.prov === T[cty].prov || (cty === 'LDN' && t.prov === 'Connacht') : t.prov !== T[cty].prov)).map(t => ({ key: k + t.id, t })), x = choose(L, z => z.t.rep + r.normal(0, 5)), t = x.t;
    const lv = t.rep - (k === 'minor' ? 25 : 12) + rng(hash(w.seed, 'crop', k, t.id, w.year)).normal(0, 2.5) + (prov ? 0 : 1);
    return { key: x.key, id: t.id, cty: t.id, name: t.name, short: t.short, col: t.colours, rt: lv, age: k === 'minor' ? 16 : 18, riv: P.riv?.cty === t.id };
  }
  if (k === 'school') { const x = choose(SCHOOLS.filter(n => n !== mySchool(w)).map(n => ({ key: 's' + n, n })), () => r.next()); return { key: x.key, id: 'OPP', name: x.n, short: short(x.n), col: colour(x.n), rt: 50 + (T[cty].rep - 72) * 0.3 + hard * 1.3, age: 17 }; }
  if (k === 'college') { const x = choose(COLLEGES.map((q, i) => ({ key: 'c' + i, i })).filter(z => z.i !== P.life.coll), z => collegeRating(z.i) + r.normal(0, 3)), q = college(x.i); return { key: x.key, id: 'OPP', name: q[0], short: q[1], col: colour(q[0]), rt: collegeRating(x.i) + 0.5, age: 20, riv: !!P.riv && P.riv.coll === x.i && me(w).age <= 21 }; }
  const away = c === 'pclub' || c === 'aiclub', ctys = c === 'pclub' ? Object.values(T).filter(t => t.prov === T[cty].prov && t.id !== cty && t.id !== 'NY') : c === 'aiclub' ? Object.values(T).filter(t => t.prov !== T[cty].prov && !['NY', 'LDN'].includes(t.id)) : [T[cty]];
  const L = away ? ctys.map(t => { const i = Math.min(clubsOf(t.id).length - 1, Math.floor(rng(hash(w.seed, 'champ', t.id, w.year)).next() ** 2 * 7)); return { key: `k${t.id}${i}`, t, i }; }) : clubsOf(cty).map((_, i) => ({ key: `k${cty}${i}`, t: T[cty], i })).filter(z => z.i !== P.club);
  const x = choose(L, z => clubRating(w, z.t.id, z.i) + r.normal(0, 3)), n = clubsOf(x.t.id)[x.i];
  return { key: x.key, id: 'OPP', cty: x.t.id, name: n, short: short(n), col: colour(n), rt: clubRating(w, x.t.id, x.i) - (c === 'clubminor' ? 14 : 0) + (c === 'clubminor' ? 0 : 3.5) + hard * 1.4 + (away ? 3 : 0), age: c === 'clubminor' ? 16 : 0, note: away ? x.t.name : '', riv: !!P.riv && P.riv.cty === x.t.id && P.riv.club === x.i && c !== 'clubminor' };
}
export function addGame(w, c, st) {
  const wk = COMPS[c].st.find(x => x[0] === st)[1], P = w.pro, big = st === 'SF' || st === 'F';
  P.cal.push({ wk, c, st, opp: opponent(w, c, st), home: rng(hash(w.seed, 'venue', w.year, c, st)).chance(0.5), neutral: big, ko: !st.startsWith('G'), res: null });
}
export const inYear = (w, team) => { const a = me(w).age, P = w.pro, gone = !!P.gone; return !gone && { school: P.life.k === 'school', college: P.life.k === 'college' && P.life.coll != null, minor: a === 16, u20: a >= 17 && a <= 19, clubminor: a === 16, club: a >= 17 }[team]; };
export function newCalendar(w) { w.pro.cal = []; w.pro.grp = {}; for (const [c, k] of [['sig', 'college'], ['school', 'school'], ['minor', 'minor'], ['u20', 'u20'], ['clubminor', 'clubminor'], ['club', 'club']]) if (inYear(w, k)) addGame(w, c, COMPS[c].st[0][0]); }
// After a result: the next game in that competition, a cup, or the end of the road. Returns { won: title } | { out: stage } | {}.
export function moveOn(w, x) {
  const K = COMPS[x.c], i = K.st.findIndex(s => s[0] === x.st), next = K.st[i + 1], win = x.res.win === 'me', G = w.pro.grp;
  if (x.st.startsWith('G')) {
    const g = G[x.c] || (G[x.c] = [0, 0]); g[0] += win ? 2 : x.res.win ? 0 : 1; g[1]++;
    if (next[0].startsWith('G')) { addGame(w, x.c, next[0]); return {}; }
    const need = x.c === 'club' ? 3 : 2; if (g[0] >= need || (g[0] === need - 1 && rng(hash(w.seed, 'through', w.year, x.c)).chance(0.5))) { addGame(w, x.c, next[0]); return { through: 1 }; } return { out: 'the group' };
  }
  if (!win) { if (x.c === 'minor' && x.st === 'F') { addGame(w, 'aiminor', 'QF'); return { out: 'F', still: 1 }; } return { out: x.st }; }
  if (next) { addGame(w, x.c, next[0]); return {}; }
  if (K.next) addGame(w, K.next, COMPS[K.next].st[0][0]); return { won: x.c };
}

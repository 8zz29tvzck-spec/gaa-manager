// Be a player: the one they compare you with. Same age, same position, the county next door, from minor until one of you stops.
// State: w.pro.riv = { name, cty, club, coll, line, rt (his level now), cap, games: [won, lost], years: [won, lost], last }.
import { rng, hash } from './rng.js?v=20261224173726';
import { ratingFor, makePlayer, getNextId, resetIds } from './gen.js?v=20261224173726';
import { C, ME, RIV, clamp, r1, me, rating, anyName, say, bump } from './procore.js?v=20261224173726';
import { clubsOf } from './proteams.js?v=20261224173726';
import { markOf } from './promatch.js?v=20261224173726';
import { COLLEGES } from './data/clubs.js?v=20261224173726';

export function begin(w) {
  const P = w.pro, r = rng(w.seed + '|rival'), T = w.teams, my = T[P.cty], L = Object.values(T).filter(t => t.id !== P.cty && !['NY', 'LDN'].includes(t.id) && t.prov === (P.cty === 'LDN' ? 'Connacht' : my.prov)).sort((a, b) => b.rep - a.rep).slice(0, 5), t = r.pick(L); let n; do n = anyName(r).join(' '); while (n.split(' ')[1] === P.last);
  P.riv = { name: n, cty: t.id, club: r.int(0, Math.min(5, clubsOf(t.id).length - 1)), coll: r.int(0, COLLEGES.length - 1), line: me(w).line, rt: r1(rating(w) + r.next() * 5), cap: r1(clamp(80 + (t.rep - 72) * 0.12 + r.normal(4, 3), 78, 93)), games: [0, 0], years: [0, 0], since: w.year };
}
const alive = w => w.pro.riv && !w.pro.riv.gone;
// He is a real player in the world once he is good enough for his county.
function put(w) { const V = w.pro.riv, t = w.teams[V.cty]; w.players[RIV].cty = V.cty; if (!t.players.includes(RIV)) t.players.push(RIV); }
export function back(w) {
  const V = w.pro.riv; if (!alive(w)) return; const keep = getNextId(); resetIds(RIV); const p = { ...makePlayer(rng(hash(w.seed, 'riv', V.line)), V.cty, V.line, V.rt, me(w).age), n: V.name, id: RIV }; resetIds(keep);
  const line = w.teams[V.cty].players.map(id => w.players[id]).filter(q => q && q.line === V.line).map(q => ratingFor(q)).sort((a, b) => b - a); if (me(w).age >= 18 && V.rt >= (line[3] ?? 0) - 1) { w.players[RIV] = p; put(w); if (!V.seen) { V.seen = w.year; say(w, `${V.name} is on the ${w.teams[V.cty].name} senior panel.`, 'rival'); } }
}
export function hold(w) { if (w.players[RIV]) put(w); } // transfers and rows in the world never move him
export function out(w) { const V = w.pro.riv; if (w.players[RIV]) { V.lastSc = { ...w.players[RIV].sc }; w.teams[w.players[RIV].cty].players = w.teams[w.players[RIV].cty].players.filter(id => id !== RIV); delete w.players[RIV]; } for (const t of Object.values(w.teams)) t.players = t.players.filter(id => id !== RIV); }
export function grow(w) {
  const V = w.pro.riv, a = me(w).age, r = rng(hash(w.seed, 'rivgrow', w.year)); if (!alive(w)) return;
  V.rt = r1(a <= 29 ? V.rt + (V.cap - V.rt) * (a <= 22 ? 0.18 : 0.14) + r.normal(0, 0.8) : V.rt - (a - 28) * 0.55 + r.normal(0, 0.8));
  if (a >= 33 && r.chance(0.3 + (a - 33) * 0.2)) { V.gone = w.year; say(w, `${V.name} has retired. He rings you before he tells the papers.`, 'rival'); bump(w, { name: 1 }); }
}
// This season, side by side.
export function compare(w) {
  const V = w.pro.riv; if (!V) return null; const S = w.pro.sea, p = w.players[RIV], sc = p?.sc || { g: 0, p: 0, apps: 0 }, avg = theirs(w);
  return { V, name: V.name, cty: V.cty, gone: V.gone, rows: [['Rating', Math.round(rating(w)), Math.round(V.rt), 0], ['County senior games', S.g, sc.apps, 0], ...(p || S.g ? [['Scored for the county', `${me(w).sc.g}-${String(me(w).sc.p).padStart(2, '0')}`, `${sc.g}-${String(sc.p).padStart(2, '0')}`, 0, me(w).sc.g * 3 + me(w).sc.p, sc.g * 3 + sc.p]] : []), ['Average mark', S.n ? r1(S.marks / S.n) : '–', S.n ? avg : '–', 1]] };
}
const theirs = w => { const V = w.pro.riv, a = me(w).age, par = a <= 19 ? w.teams[V.cty].rep - 14 : w.teams[V.cty].rep - 3; return r1(clamp(6.6 + (V.rt - par) * 0.035 + rng(hash(w.seed, 'rivavg', w.year)).normal(0, 0.25), 5.2, 8)); };
// The two of you on the same field. Returns { ok, them, me } or null.
export function met(w, m, side, mine) { if (mine == null || !m.ps[RIV] || m.s[side].on.some(o => o.p.id === RIV)) return null; const them = markOf(m, 1 - side, RIV); if (them == null) return null; const ok = mine > them ? 1 : mine < them ? 0 : null; if (ok !== null) w.pro.riv.games[ok ? 0 : 1]++; return { ok, name: w.pro.riv.name, them, me: mine }; }
// Who had the better year, on average marks.
export function season(w) { const V = w.pro.riv, S = w.pro.sea; if (!alive(w)) return null; const t = theirs(w); if (S.n < C.rival.least) return { name: V.name, ok: null, them: t, me: S.n ? r1(S.marks / S.n) : null, years: [...V.years] }; const a = r1(S.marks / S.n), ok = a >= t; V.years[ok ? 0 : 1]++; return { name: V.name, ok, them: t, me: a, years: [...V.years] }; }

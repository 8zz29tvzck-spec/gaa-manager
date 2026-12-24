// The record book: marks set in this career, the people who set them, and the players who reached a milestone for you. No DOM here.
// State: W.bk = { c: { county: { p: { id: [name, games, goals, points, year] }, best, day, high, win } }, l: { sum, day }, hit }. Kept apart from the players, so a record outlives the career that set it.
import { CONFIG } from './config.js?v=20261224170757';
import { squadOf } from './world.js?v=20261224170757';
import { own } from './universe.js?v=20261224170757';

const R = CONFIG.records;
// Real championship marks to chase from day one: [total, score, who, county, year]. Wikipedia, 24 December 2026: the 2025 and 2026 championship pages and the championship records page.
// sum is the best of the last two championships, not a claim about all time. day is the record for one championship game.
export const REAL = { sum: [86, '8-62', 'David Clifford', 'KER', 2025], day: [21, '4-9', "Cillian O'Connor", 'MAY', 2020] };
const book = W => W.bk || (W.bk = { c: {}, l: {}, hit: {} });
export const page = (W, id = W.user) => book(W).c[id] || (book(W).c[id] = { p: {} });
export const marks = W => ({ sum: book(W).l.sum || REAL.sum, day: book(W).l.day || REAL.day });
const pts = x => x.g * 3 + x.p, say = v => `${v} point${v === 1 ? '' : 's'}`;
// Games and scores for you, this year included.
export function forYou(W, p) { const x = page(W).p[p.id] || [p.n, 0, 0, 0], now = book(W).y === W.year ? { apps: 0, g: 0, p: 0 } : p.sc; return { g: x[1] + now.apps, gl: x[2] + now.g, pt: x[3] + now.p, t: x[2] * 3 + x[3] + pts(now) }; }
export function allTime(W, key, n = 5) {
  const L = squadOf(W, W.user).map(p => ({ id: p.id, n: p.n, here: true, ...forYou(W, p) })), seen = new Set(L.map(x => String(x.id)));
  for (const [id, [name, g, gl, pt, y]] of Object.entries(page(W).p)) if (!seen.has(id)) L.push({ id, n: name, g, gl, pt, t: gl * 3 + pt, y });
  return L.filter(x => x[key] > 0).sort((a, b) => b[key] - a[key]).slice(0, n);
}
// After your game: milestones, and records of one afternoon.
export function game(W, f) {
  const us = f.h === W.user ? 'h' : 'a', them = us === 'h' ? 'a' : 'h', S = f.res, opp = W.teams[f[them]].name, P = page(W), out = [];
  for (const [id, s] of Object.entries(S.ps || {})) {
    const p = W.players[id]; if (p?.cty !== W.user || s.min <= 0.5) continue; const x = forYou(W, p), v = pts(s);
    if (R.caps.includes(x.g)) out.push(`${p.n} has played ${x.g} games for you.`);
    const m = R.tally.find(t => x.t >= t && x.t - v < t); if (m) out.push(`${p.n} has passed ${m} points for you.`);
    if (v > (P.day?.[0] || 0)) { if (P.day && v >= 8) out.push(`${p.n} kicked ${s.g}-${s.p} against ${opp}, the most any man has scored in a game for you.`); P.day = [v, `${s.g}-${s.p}`, p.n, opp, W.year]; }
  }
  const F = pts(S[us]), A = pts(S[them]), sc = x => `${x.g}-${String(x.p).padStart(2, '0')}`;
  if (F > (P.high?.[0] || 0)) P.high = [F, sc(S[us]), opp, W.year]; if (F - A > (P.win?.[0] || 0)) P.win = [F - A, `${sc(S[us])} to ${sc(S[them])}`, opp, W.year];
  return out;
}
const champ = W => Object.values(W.players).filter(p => p.cty && p.sc?.cp);
const best = (L, f) => L.reduce((b, p) => (f(p) > (b ? f(b) : 0) ? p : b), null);
// Championship records falling anywhere in the country. Each is news once a year.
export function week(W) {
  const B = book(W), out = [], L = champ(W), M = marks(W); if (B.hit.y !== W.year) B.hit = { y: W.year };
  const first = k => (B.hit[k] ? false : (B.hit[k] = 1)), s = best(L, p => p.sc.cp), d = best(L, p => p.sc.cb || 0);
  if (s && s.sc.cp > M.sum[0] && first('sum')) out.push(`${s.n} of ${W.teams[s.cty].name} has scored ${say(s.sc.cp)} this championship, past ${own(M.sum[2])} ${M.sum[0]} in ${M.sum[4]}.`);
  if (d && d.sc.cb > M.day[0]) { out.push(`${d.n} of ${W.teams[d.cty].name} scores ${say(d.sc.cb)} in one championship game. Nobody has ever scored more.`); B.l.day = [d.sc.cb, '', d.n, d.cty, W.year]; }
  return out;
}
// Season over: write the marks in. Only once a year.
export function bank(W) {
  const B = book(W); if (B.y === W.year) return; B.y = W.year;
  const s = best(champ(W), p => p.sc.cp); if (s && s.sc.cp > marks(W).sum[0]) B.l.sum = [s.sc.cp, '', s.n, s.cty, W.year];
  const P = page(W), sq = squadOf(W, W.user).filter(p => p.sc.apps), top = best(sq, p => pts(p.sc)); if (top && pts(top.sc) > (P.best?.[0] || 0)) P.best = [pts(top.sc), `${top.sc.g}-${top.sc.p}`, top.n, W.year];
  for (const p of sq) { const x = P.p[p.id] || [p.n, 0, 0, 0]; P.p[p.id] = [p.n, x[1] + p.sc.apps, x[2] + p.sc.g, x[3] + p.sc.p, W.year]; }
  const L = Object.entries(P.p); if (L.length > R.keep) P.p = Object.fromEntries(L.sort((a, b) => b[1][1] - a[1][1]).slice(0, R.keep));
}
// What is within reach of the next game: milestones first, then records.
export function chases(W) {
  const sq = squadOf(W, W.user).filter(p => !p.inj && !p.ban), out = [], M = marks(W), P = page(W);
  const xi = new Set(W.teams[W.user].sheet?.xi || []);
  for (const p of sq) { if (!xi.has(p.id)) continue; const x = forYou(W, p); if (R.caps.includes(x.g + 1)) out.push(`${p.n} is set for his ${x.g + 1}th game under you.`); const t = R.tally.find(v => v > x.t && v - x.t <= 6); if (t) out.push(`${p.n} is ${say(t - x.t)} short of ${t} for you.`); }
  const c = best(sq, p => p.sc.cp || 0); if (c && M.sum[0] - c.sc.cp <= R.near && c.sc.cp <= M.sum[0]) out.push(`${c.n} needs ${say(M.sum[0] - c.sc.cp + 1)} to pass ${own(M.sum[2])} championship mark of ${M.sum[0]}.`);
  const b = best(sq, p => pts(p.sc)); if (b && P.best && pts(b.sc) <= P.best[0] && P.best[0] - pts(b.sc) <= R.near) out.push(`${b.n} is ${say(P.best[0] - pts(b.sc) + 1)} off the best season anyone has had under you.`);
  return out;
}
// The men who go. Called with the players who were there before the winter and are not now.
export function farewell(W, gone) { return gone.map(p => [p, page(W).p[p.id]]).filter(([, x]) => x && x[1] >= R.great).sort((a, b) => b[1][1] - a[1][1]).slice(0, 3).map(([p, x]) => `${p.n} has played his last game for the county: ${x[1]} for you, and ${x[2]}-${x[3]}.`); }

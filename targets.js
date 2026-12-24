// Targets you pick yourself, safe, solid or bold. One for the next few games, and one for the league or the championship.
// The chance shown comes from the sides you are about to meet and from a few hundred simulated games. State: W.tg = { y, cty, n, opts, run, last, done, big, tally }.
import { CONFIG } from './config.js?v=20261224164239';
import { rng, hash } from './rng.js?v=20261224164239';
import { table, champWins, ord } from './season.js?v=20261224164239';
import { teamRating, squadOf } from './world.js?v=20261224164239';
import { clamp, chairX } from './universe.js?v=20261224164239';
import { countyRank } from './voices.js?v=20261224164239';
import * as CO from './coach.js?v=20261224164239';

const T = CONFIG.targets, M = T.model;
export const TIERS = ['Safe', 'Solid', 'Bold'];
export function ensure(W) { if (!W.tg || W.tg.y !== W.year || W.tg.cty !== W.user) W.tg = { y: W.year, cty: W.user, n: W.tg?.n || 0, tally: [0, 0], met: W.tg?.met || 0 }; return W.tg; }
const cdf = z => 1 / (1 + Math.exp(-1.702 * z)); // close enough to the normal curve
const num = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] || String(n);

// Your next fixed games: how many points better you should be, and whether theirs is the stronger side.
export function ahead(W) {
  const mine = teamRating(W, W.user);
  return W.fx.filter(f => !f.res && f.wk >= W.wk && (f.h === W.user || f.a === W.user)).sort((a, b) => a.wk - b.wk).slice(0, 4).map(f => {
    const home = f.h === W.user, gap = mine - teamRating(W, home ? f.a : f.h); return { mu: gap * M.slope + (f.neutral ? 0 : home ? M.home : -M.home), away: !home && !f.neutral, up: gap < 0 };
  });
}
const atLeast = (ps, need) => { let d = [1]; for (const p of ps) d = Array.from({ length: d.length + 1 }, (_, i) => (d[i] || 0) * (1 - p) + (d[i - 1] || 0) * p); return d.slice(need).reduce((a, b) => a + b, 0); };
const poisson = (l, need) => { let p = Math.exp(-l), s = 0; for (let i = 0; i < need; i++) { s += p; p *= l / (i + 1); } return 1 - s; };
const my = g => M.points + g.mu / 2, their = g => M.points - g.mu / 2, inNext = of => (of === 1 ? 'in your next game' : `in one of the next ${num(of)} games`);
// kind: [chance in one game, wording(need, of), most you can be asked for]
const KINDS = {
  won: [g => cdf((g.mu - 0.5) / M.sd), (n, of) => (n === of ? (n === 1 ? 'Win your next game' : `Win your next ${num(n)} games`) : `Win ${num(n)} of the next ${num(of)} games`), 4],
  big: [g => cdf((g.mu - 6.5) / M.sd), (n, of) => `Win by seven points or more ${inNext(of)}`, 1],
  tight: [g => cdf((17.5 - their(g)) / M.spread), (n, of) => `Hold a side to 17 points or fewer ${inNext(of)}`, 1],
  high: [g => cdf((my(g) - 27.5) / M.spread), (n, of) => `Score 28 points or more ${inNext(of)}`, 1],
  away: [g => (g.away ? cdf((g.mu - 0.5) / M.sd) : 0), (n, of) => (of === 1 ? 'Win away from home' : `Win an away game in the next ${num(of)}`), 1],
  strong: [g => (g.up ? cdf((g.mu - 0.5) / M.sd) : 0), (n, of) => `Beat a side rated above you ${inNext(of)}`, 1],
};
function candidates(W) {
  const G = ahead(W), out = [];
  for (let of = 1; of <= G.length; of++) {
    const L = G.slice(0, of), mine = L.reduce((s, g) => s + my(g), 0), theirs = L.reduce((s, g) => s + their(g), 0), sd = M.spread * Math.sqrt(of);
    for (const [k, [f, text, most]] of Object.entries(KINDS)) for (let need = 1; need <= Math.min(of, most); need++) out.push({ k, need, of, text: text(need, of), p: atLeast(L.map(f), need) });
    if (of === 1) for (let v = 14; v <= 32; v += 2) { out.push({ k: 'high', at: v, need: 1, of, text: `Score ${v} points or more in your next game`, p: cdf((mine - v + 0.5) / sd) }); out.push({ k: 'tight', at: v, need: 1, of, text: `Hold them to ${v} points or fewer`, p: cdf((v + 0.5 - theirs) / sd) }); }
    if (of < 2 || of > 3) continue;
    for (let v = 30; v <= 100; v += 5) { out.push({ k: 'pts', need: v, of, text: `Score ${v} points across the next ${num(of)} games`, p: cdf((mine - v + 0.5) / sd) }); out.push({ k: 'few', need: v, of, text: `Concede ${v} points or fewer across the next ${num(of)} games`, p: cdf((v + 0.5 - theirs) / sd) }); }
    for (const [k, w, l] of [['goals', 'goals', M.goals], ['two', 'two-pointers', M.two]]) for (let v = 2; v <= 12; v++) out.push({ k, need: v, of, text: `Get ${num(v)} ${w} across the next ${num(of)} games`, p: poisson(l * mine / M.points, v) });
  }
  // Giving youth a go is up to you, so there is no chance to show.
  if (G.length >= 3 && squadOf(W, W.user).filter(p => p.age <= 21 && !p.inj).length >= 3) out.push({ k: 'kids', need: 6, of: 3, text: 'Give players of 21 and under six games between them in the next three', p: null });
  return out;
}
function three(r, all, old) {
  const out = [];
  T.band.forEach(([lo, hi], t) => {
    let L = all.filter(o => (o.p === null ? t === 1 : o.p >= lo && o.p <= hi) && o.text !== old && !out.some(x => x.k === o.k)); if (!L.length) return;
    const k = r.pick([...new Set(L.map(o => o.k))]); L = L.filter(o => o.k === k); const o = r.pick(L); // each kind is as likely as the next, however many versions fit
    out.push({ ...o, p: o.p === null ? null : Math.round(o.p * 100) / 100, t });
  });
  return out;
}
export function offer(W) {
  const S = ensure(W); S.opts = null; if (S.run) return;
  const out = three(rng(hash(W.seed, 'target', W.year, S.n)), candidates(W), S.last); if (out.length) { S.opts = out; S.n++; }
}

// ---------- the longer one ----------
// Where the league could leave you: the rest of your division's games, played out a few hundred times from the ratings.
function leagueOdds(W) {
  const d = `D${W.teams[W.user].div}`, ids = W.comps.NFL.divs[W.teams[W.user].div - 1], R = Object.fromEntries(ids.map(id => [id, teamRating(W, id)])), fx = W.fx.filter(f => f.comp === 'NFL' && f.grp === d && f.stage !== 'F'), r = rng(hash(W.seed, 'leagueodds', W.year)), at = Array(ids.length).fill(0), N = 400;
  const base = Object.fromEntries(table(W, d).map(x => [x.id, [x.pts, x.f - x.a]]));
  for (let n = 0; n < N; n++) {
    const P = Object.fromEntries(ids.map(id => [id, base[id].slice()]));
    for (const f of fx) if (!f.res) { const m = Math.round((R[f.h] - R[f.a]) * M.slope + M.home + r.normal(0, M.sd)); P[f.h][0] += m > 0 ? 2 : m ? 0 : 1; P[f.a][0] += m < 0 ? 2 : m ? 0 : 1; P[f.h][1] += m; P[f.a][1] -= m; }
    at[ids.filter(id => id !== W.user && (P[id][0] > P[W.user][0] || (P[id][0] === P[W.user][0] && P[id][1] > P[W.user][1]))).length]++;
  }
  let s = 0; return at.map(v => (s += v) / N); // chance of finishing in the top 1, 2, 3...
}
function bigOnes(W) {
  const div = W.teams[W.user].div;
  if (W.wk <= 1 && div && !W.fx.some(f => f.comp === 'NFL' && f.res)) return leagueOdds(W).slice(0, 7).map((p, i) => ({ k: 'pos', need: i + 1, text: i === 0 ? `Top the Division ${div} table` : i === 1 ? (div > 1 ? 'Win promotion: finish in the top two' : 'Reach the league final: finish in the top two') : i === 5 && div < 4 ? 'Stay up: finish sixth or better' : `Finish in the top ${num(i + 1)} of Division ${div}`, p }));
  if (W.wk > CONFIG.calendar.leagueFinal && !champGame(W)) { const row = T.summer.find(x => countyRank(W, W.user) <= x[0]) || T.summer.at(-1); return row[1].map((p, i) => ({ k: 'cw', need: i + 1, text: `Win ${num(i + 1)} championship game${i ? 's' : ''}`, p })); }
  return [];
}
const champGame = W => W.fx.some(f => f.comp !== 'NFL' && f.res && (f.h === W.user || f.a === W.user));
export function offerBig(W) {
  const S = ensure(W); if (S.big) return; const L = bigOnes(W), out = []; if (!L.length) return;
  T.band.forEach(([lo, hi], t) => { const mid = (lo + hi) / 2, x = L.filter(o => !out.some(y => y.need === o.need) && o.p >= T.wide[t][0] && o.p <= T.wide[t][1]).sort((a, b) => Math.abs(a.p - mid) - Math.abs(b.p - mid))[0]; if (x) out.push({ ...x, p: Math.round(x.p * 100) / 100, t }); });
  if (out.length) S.bigOpts = out;
}
export const running = W => ensure(W).run || null, choices = W => (!ensure(W).run && ensure(W).opts) || null;
export const bigRunning = W => ensure(W).big || null, bigChoices = W => (!ensure(W).big && ensure(W).bigOpts) || null;
export function pick(W, i) { const S = ensure(W), o = S.opts?.[i]; if (!o || S.run) return false; S.run = { ...o, n: 0, got: 0 }; S.last = o.text; S.opts = null; return true; }
export function pickBig(W, i) { const S = ensure(W), o = S.bigOpts?.[i]; if (!o || S.big) return false; S.big = { ...o }; S.bigOpts = null; return true; }

const worth = (o, big) => ({ up: T.up[o.t] * (big ? T.big : 1), down: T.down[o.t] * (big ? T.big : 1), xp: T.xp[o.t] * (big ? T.big : 1) });
function settle(W, o, ok, big, news) {
  const V = worth(o, big), d = ok ? V.up : -V.down, S = ensure(W); W.board.conf = Math.round(clamp(W.board.conf + d, 0, 100) * 10) / 10;
  const xp = ok ? Math.round(V.xp * (1 + CO.has(W, 'goal'))) : 0; CO.earn(W, [['Target met', xp]]);
  news.push(ok ? `Target met: ${o.text}. The board is pleased.` : `Target missed: ${o.text}. The board expected better.`);
  S.done = [...(S.done?.at === W.wk ? S.done.L : []), { ok, text: o.text, d, xp }]; S.done = { at: W.wk, L: S.done }; S.tally[1]++; if (ok) { S.tally[0]++; S.met = (S.met || 0) + 1; }
}
// Before your game counts: if you did not choose, the safe one runs. f is your own fixture, just played, with its player lines.
export function game(W, f) {
  const S = ensure(W), us = f.h === W.user ? 'h' : 'a', them = us === 'h' ? 'a' : 'h', R = f.res, F = R[us].g * 3 + R[us].p, A = R[them].g * 3 + R[them].p, news = [];
  if (!S.run && S.opts) pick(W, 0); if (!S.big && S.bigOpts) pickBig(W, 0);
  const o = S.run;
  if (o) {
    o.n++; o.got += { won: R.win === W.user, big: F - A >= 7, tight: A <= (o.at || 17), high: F >= (o.at || 28), away: R.win === W.user && us === 'a' && !f.neutral, strong: R.win === W.user && teamRating(W, f[them]) > teamRating(W, W.user), pts: F, few: A, goals: R[us].g, two: R[us].two || 0,
      kids: Object.entries(R.ps || {}).filter(([id, s]) => s.min > 0.5 && W.players[id]?.cty === W.user && W.players[id].age <= 21).length }[o.k] * 1;
    const left = o.of - o.n, few = o.k === 'few', ok = few ? !left && o.got <= o.need : o.got >= o.need, dead = few ? o.got > o.need : !left || (o.k === 'won' && o.got + left < o.need);
    if (ok || dead) { settle(W, o, ok, 0, news); S.run = null; }
  }
  return news;
}
// Once a week, after the results: the long one is judged when the league or your summer is over, and new ones are offered.
export function week(W, out) {
  const S = ensure(W), b = S.big, news = [];
  if (b?.k === 'pos' && W.comps.NFL.finals) { const pos = table(W, `D${W.teams[W.user].div}`).findIndex(x => x.id === W.user) + 1; settle(W, { ...b, text: `${b.text}. You came ${ord(pos)}` }, pos <= b.need, 1, news); S.big = null; }
  if (b?.k === 'cw') { const w = champWins(W, W.user); if (w >= b.need || out) { settle(W, b, w >= b.need, 1, news); S.big = null; S.shut = 1; } }
  if (!S.shut) offerBig(W);
  if (!S.run && !out) offer(W); else if (out) { S.opts = null; S.run = null; }
  return news;
}
export const done = W => (ensure(W).done && ensure(W).done.at >= W.wk - 1 ? ensure(W).done.L : []);
export const tally = W => ensure(W).tally;
export const stake = (o, big) => { const V = worth(o, big); return `Board +${V.up}, or −${V.down} if you miss. ${V.xp} experience.`; };
export const odds = o => (o.p === null || o.p === undefined ? 'Up to you' : `${Math.round(o.p * 20) * 5}% chance`);
export function progress(W, o) {
  if (o.k === 'pos') { const i = table(W, `D${W.teams[W.user].div}`), n = i.findIndex(x => x.id === W.user); return i[n]?.p ? `${ord(n + 1)} now` : 'Starts with the league'; }
  if (o.k === 'cw') return `${champWins(W, W.user)} of ${o.need} so far`;
  const left = o.of - o.n; return `${o.k === 'few' ? `${o.got} conceded, limit ${o.need}` : `${o.got} of ${o.need} so far`}, ${left} game${left === 1 ? '' : 's'} to go`;
}
export const bar = (W, o) => clamp((o.k === 'cw' ? champWins(W, W.user) : o.got || 0) / o.need, 0, 1);

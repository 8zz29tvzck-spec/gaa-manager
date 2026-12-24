// The All-Stars and the Footballer of the Year race. Every game gives every player a mark; the summer counts for most.
// As in real life, the papers' All-Stars are named by line and the players vote for the Footballer of the Year from a shortlist of three. The marks are game estimates.
// State: p.sc.mk (sum of marks), p.sc.mn (games marked), p.sc.rp (race points), p.sc.cp (championship points); W.aw = { y, xv, short, foty, young, hist }; p.as, p.fy.
import { CONFIG } from './config.js?v=20261224173726';
import { rng, hash } from './rng.js?v=20261224173726';
import { clamp } from './universe.js?v=20261224173726';

const A = CONFIG.awards;
export const LINES = { GK: 1, FB: 3, HB: 3, MF: 2, HF: 3, FF: 3 };
const pts = x => x.g * 3 + x.p;
const weight = f => (f.comp === 'NFL' ? A.league * A.div[+f.grp.slice(1) - 1] : f.comp === 'TC' ? A.tier2 : f.comp === 'SFC' && ['QF', 'SF', 'F'].includes(f.stage) ? (f.stage === 'F' ? A.final : A.ko) : 1);
// A mark out of ten, from what the engine saw.
export function mark(res, p, s, us, them) {
  const back = ['GK', 'FB', 'HB'].includes(p.line), d = pts(us) - pts(them);
  return clamp(6 + rng(hash(res.seed, 'mark', p.id)).normal(0, 0.35) + s.g * 0.9 + s.p * (back ? 0.3 : 0.2) - s.w * 0.12 + clamp(d * 0.045, -0.6, 0.6) + (back ? clamp((21 - pts(them)) * 0.05, -0.6, 0.6) : 0) - (s.b ? 0.5 : 0) - (s.r ? 1 : 0), 3, 10);
}
export function count(W, f, res) {
  const k = weight(f) || 0;
  for (const [id, s] of Object.entries(res.ps)) {
    const p = W.players[id]; if (!p || s.min < 15) continue; const home = p.cty === f.h, v = mark(res, p, s, home ? res.h : res.a, home ? res.a : res.h);
    p.sc.mn = (p.sc.mn || 0) + 1; p.sc.mk = Math.round(((p.sc.mk || 0) + v) * 100) / 100; p.sc.rp = Math.round(((p.sc.rp || 0) + Math.max(0, v - A.par) * k) * 100) / 100;
    if (f.comp !== 'NFL') { p.sc.cp = (p.sc.cp || 0) + pts(s); if (pts(s) > (p.sc.cb || 0)) p.sc.cb = pts(s); }
  }
}
const inIt = W => Object.values(W.players).filter(p => p.cty && !p.out && p.sc?.rp > 0);
export const race = (W, n = 10) => inIt(W).sort((a, b) => b.sc.rp - a.sc.rp || a.id - b.id).slice(0, n).map(p => [p, p.sc.rp]);
export const avg = p => (p.sc.mn ? p.sc.mk / p.sc.mn : 0);
// The best man you had: at least half your games, by average mark.
export function bestOf(W) { const L = Object.values(W.players).filter(p => p.cty === W.user && p.sc?.mn), most = Math.max(0, ...L.map(p => p.sc.mn)); return L.filter(p => p.sc.mn >= Math.max(3, most / 2)).sort((a, b) => avg(b) - avg(a) || a.id - b.id)[0] || null; }
export const live = W => race(W, 1).length > 0;
// Your own men in the reckoning: his place in his line, for the ones who would be close.
export function hopes(W) {
  const out = []; for (const [l, n] of Object.entries(LINES)) inIt(W).filter(p => p.line === l).sort((a, b) => b.sc.rp - a.sc.rp).slice(0, n * 3).forEach((p, i) => { if (p.cty === W.user) out.push({ p, at: i + 1, in: i < n }); });
  return out.sort((a, b) => b.in - a.in || a.at - b.at);
}
// The night. Worked out once a year from the race, and kept.
export function night(W) {
  if (W.aw?.y === W.year) return W.aw;
  const L = race(W, 9999).map(x => x[0]), xv = Object.entries(LINES).flatMap(([l, n]) => L.filter(p => p.line === l).slice(0, n)); if (xv.length < 15) return null;
  const vote = (S, k) => { const r = rng(hash(W.seed, 'ballot', W.year, k)), v = S.map(p => Math.pow(p.sc.rp, 3) * Math.exp(r.normal(0, 0.3))), t = v.reduce((a, b) => a + b, 0); return S.map((p, i) => [p.id, p.n, p.cty, Math.round(100 * v[i] / t)]).sort((a, b) => b[3] - a[3]); };
  const short = vote(L.slice(0, 3), 'foty'), young = vote(L.filter(p => p.age <= A.young).slice(0, 3), 'young'), row = p => [p.id, p.n, p.cty, p.line, p.as];
  for (const p of xv) p.as = (p.as || 0) + 1; const top = W.players[short[0][0]]; top.fy = (top.fy || 0) + 1;
  W.aw = { y: W.year, xv: xv.map(row), short, young, times: top.fy, hist: [{ y: W.year, n: short[0][1], c: short[0][2], mine: xv.filter(p => p.cty === W.user).length }, ...(W.aw?.hist || [])].slice(0, 30) };
  return W.aw;
}

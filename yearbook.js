// The season in review, picked out of your own results. Also what is worth looking forward to next. Rules only, no DOM.
import { CONFIG, COMP, STAGE } from './config.js?v=20261224170536';
import { squadOf, teamRating } from './world.js?v=20261224170536';
import { teamFixtures, table, ord, nextFixture, champWins } from './season.js?v=20261224170536';
import { isDerby, managerOf } from './universe.js?v=20261224170536';
import { ratingFor } from './gen.js?v=20261224170536';
import { countyRank } from './voices.js?v=20261224170536';
import * as TG from './targets.js?v=20261224170536';
import * as BK from './records.js?v=20261224170536';
import * as CO from './coach.js?v=20261224170536';
import * as AW from './awards.js?v=20261224170536';

const M = CONFIG.targets.model, pts = x => x.g * 3 + x.p, sc = x => `${x.g}-${String(x.p).padStart(2, '0')}`;
const low = s => s[0].toLowerCase() + s.slice(1);
const stage = f => (f.comp === 'NFL' ? (f.stage === 'F' ? 'League final' : `League ${f.stage.replace('R', 'round ')}`) : f.comp === 'PROV' ? `${f.grp} ${low(STAGE[f.stage] || f.stage)}` : `${COMP[f.comp]} ${low(STAGE[f.stage] || f.stage)}`);
// Every game you played this season, in order. mu is the margin the ratings would lead you to expect.
export function games(W) {
  const mine = teamRating(W, W.user);
  return teamFixtures(W, W.user).filter(f => f.res).map(f => { const home = f.h === W.user, opp = home ? f.a : f.h, u = home ? f.res.h : f.res.a, t = home ? f.res.a : f.res.h; return { f, opp, at: stage(f), n: f.wk, us: pts(u), them: pts(t), line: `${sc(u)} to ${sc(t)}`, won: f.res.win === W.user, lost: !!f.res.win && f.res.win !== W.user, mu: (mine - teamRating(W, opp)) * M.slope + (f.neutral ? 0 : home ? M.home : -M.home), final: f.stage === 'F' }; });
}
// Your place in the division after every round.
export function journey(W) {
  const div = W.teams[W.user].div; if (!div) return []; const out = [], L = W.fx.filter(f => f.comp === 'NFL' && f.grp === `D${div}` && f.stage !== 'F'), wks = [...new Set(L.map(f => f.wk))].sort((a, b) => a - b), T = Object.fromEntries(W.comps.NFL.divs[div - 1].map(id => [id, [0, 0]]));
  for (const wk of wks) { const now = L.filter(f => f.wk === wk); if (now.some(f => !f.res)) break; for (const f of now) { const m = pts(f.res.h) - pts(f.res.a); for (const [x, d] of [[f.h, m], [f.a, -m]]) if (T[x]) { T[x][0] += d > 0 ? 2 : d ? 0 : 1; T[x][1] += d; } } const me = T[W.user]; if (!me) return []; out.push(Object.entries(T).filter(([x, v]) => x !== W.user && (v[0] > me[0] || (v[0] === me[0] && v[1] > me[1]))).length + 1); }
  return out;
}
const streak = (G, k) => { let best = [], cur = []; for (const g of [...G, null]) { if (g?.[k]) cur.push(g); else { if (cur.length > best.length) best = cur; cur = []; } } return best; };
// Up to six moments, in the order they happened. Each game is used once.
export function moments(W) {
  const G = games(W), used = new Set(), out = [], nm = id => W.teams[id].name, add = (g, k, t) => { if (!g || used.has(g)) return; used.add(g); out.push({ n: g.n, at: g.at, k, t }); }, odd = g => g.us - g.them - g.mu;
  for (const g of G.filter(g => g.final)) add(g, g.won ? 'top' : 'bad', g.won ? `Champions. ${nm(g.opp)} beaten ${g.line}${g.f.res.pens ? ' after penalties' : ''}.` : `Lost the final to ${nm(g.opp)}, ${g.line.split(' to ').reverse().join(' to ')}.`);
  const end = W.comps.SFC.champ === W.user || W.comps.TC.champ === W.user ? null : G.filter(g => ['SFC', 'TC'].includes(g.f.comp) && g.lost && !g.final).at(-1); add(end, 'bad', end && `The summer ended against ${nm(end.opp)}, ${end.line}.`);
  const best = G.filter(g => g.won && !used.has(g)).sort((a, b) => odd(b) - odd(a))[0]; add(best, 'good', best && (best.mu < -3 ? `Nobody picked you, and you beat ${nm(best.opp)} ${best.line}.` : `The best of you: ${nm(best.opp)} beaten ${best.line}.`));
  const worst = G.filter(g => g.lost && !used.has(g)).sort((a, b) => odd(a) - odd(b))[0]; add(worst, 'bad', worst && (worst.them - worst.us >= 10 ? `The low point: ${worst.line} against ${nm(worst.opp)}.` : `The one that got away: ${nm(worst.opp)}, ${worst.line}.`));
  const derby = G.filter(g => !used.has(g) && (g.won || g.lost) && isDerby(W.user, g.opp)).sort((a, b) => Math.abs(b.us - b.them) - Math.abs(a.us - a.them))[0]; add(derby, derby?.won ? 'good' : 'bad', derby && `${derby.won ? 'Bragging rights' : 'A long winter ahead'}: ${derby.line} against ${nm(derby.opp)}.`);
  const close = G.filter(g => g.won && !used.has(g) && (g.f.res.pens || g.f.res.et || g.us - g.them <= 2)).at(-1); add(close, 'good', close && `Held your nerve against ${nm(close.opp)}, ${close.line}${close.f.res.pens ? ' and penalties' : close.f.res.et ? ' after extra time' : ''}.`);
  const up = streak(G, 'won'), dn = streak(G, 'lost'); if (up.length >= 4) out.push({ n: up.at(-1).n + 0.5, at: 'A run', k: 'good', t: `${up.length} wins in a row.` }); if (dn.length >= 4) out.push({ n: dn.at(-1).n + 0.5, at: 'A run', k: 'bad', t: `${dn.length} defeats in a row.` });
  return out.sort((a, b) => a.n - b.n).slice(0, 7);
}
export function people(W) {
  const sq = squadOf(W, W.user).filter(p => p.sc.apps), out = [], add = (l, p, t) => { if (p) out.push({ l, id: p.id, n: p.n, t }); };
  const best = AW.bestOf(W); add('Player of the year', best, best && `${AW.avg(best).toFixed(1)} average over ${best.sc.mn} games`);
  const top = sq.slice().sort((a, b) => pts(b.sc) - pts(a.sc))[0]; if (top && pts(top.sc)) add('Top scorer', top, `${top.sc.g}-${top.sc.p} (${pts(top.sc)}) in ${top.sc.apps} games`);
  const kid = sq.filter(p => p.age <= 21 && p.sc.apps >= 4 && !BK.page(W).p[p.id] && p !== best && p !== top).sort((a, b) => AW.avg(b) - AW.avg(a))[0]; add('New face', kid, kid && `${kid.age}, with ${kid.sc.apps} games`);
  return out;
}
// The reasons to start the next season.
export function next(W) {
  const out = [], sq = squadOf(W, W.user).sort((a, b) => ratingFor(b) - ratingFor(a)), end = games(W).filter(g => g.lost && ['SFC', 'TC'].includes(g.f.comp)).at(-1), top = W.comps.SFC.champ === W.user || W.comps.TC.champ === W.user, t = W.teams[W.user], pos = t.div ? table(W, `D${t.div}`).findIndex(x => x.id === W.user) + 1 : 0;
  if (pos && pos <= 2 && t.div > 1) out.push(`You will be in Division ${t.div - 1}.`); else if (pos >= 7 && t.div < 4) out.push(`You start again in Division ${t.div + 1}.`); else if (pos === 3 && t.div > 1) out.push('One place short of promotion.');
  if (top) out.push('Everybody will want to beat you now.'); else if (end) out.push(`${W.teams[end.opp].name} ended your summer. You will meet again.`);
  const old = sq.slice(0, 10).find(p => p.age >= 32); if (old) out.push(`${old.n} is ${old.age}. How many more?`);
  const kid = sq.filter(p => p.age <= 20 && p.pot >= 78).sort((a, b) => b.pot - a.pot)[0]; if (kid) out.push(`${kid.n}, ${kid.age}, is on the way up.`);
  if (W.board.conf < 40) out.push('The board wants to see something soon.');
  return out.slice(0, 4);
}
export function book(W) {
  const G = games(W), t = W.teams[W.user], sum = k => G.reduce((s, g) => s + g[k], 0), pos = t.div ? table(W, `D${t.div}`).findIndex(r => r.id === W.user) + 1 : 0;
  return { w: G.filter(g => g.won).length, l: G.filter(g => g.lost).length, d: G.filter(g => !g.won && !g.lost).length, f: sum('us'), a: sum('them'), n: G.length, pos, div: t.div, of: t.div ? W.comps.NFL.divs[t.div - 1].length : 0, path: journey(W), moments: moments(W), people: people(W), next: next(W), tally: TG.tally(W) };
}

// ---------- the week ahead ----------
// A tag for your next game: a derby, a grudge, or a side that beat you this year. Null if none.
export function tag(W, f) {
  if (!f || !W.uni) return null; const opp = f.h === W.user ? f.a : f.h, nm = W.teams[opp].name, rc = managerOf(W, opp);
  if (f.stage === 'F') return { t: 'Final', x: 'Win it and it is yours for good.' };
  const last = games(W).filter(g => g.opp === opp).at(-1); if (last?.lost) return { t: 'Revenge', x: `They beat you ${last.line.split(' to ').reverse().join(' to ')} in the ${last.at.replace(/^League/, 'league')}.` };
  if (isDerby(W.user, opp)) return { t: 'Derby', x: `Nobody in the county likes losing to ${nm}.` };
  if (rc && rc.rel <= -2) return { t: 'Grudge match', x: `There is no love lost with ${rc.n}.` }; return null;
}
// What the next game could do for you.
export function stakes(W, f) {
  const t = W.teams[W.user]; if (!f) return '';
  if (f.comp === 'NFL' && f.stage !== 'F') {
    const T = table(W, `D${t.div}`), i = T.findIndex(x => x.id === W.user), left = 7 - T[i].p; if (left > 3 || left < 1) return ''; const me = T[i].pts, up = T[1].pts, dn = T[6].pts;
    if (i > 1 && up - me <= left * 2 && up - me <= 3) return `${up - me ? `${up - me} point${up - me === 1 ? '' : 's'} off` : 'Level with'} the top two with ${left} to play.`; if (i <= 1) return `In the top two with ${left} to play.`;
    if (t.div < 4 && i >= 6) return `In the bottom two with ${left} to play.`; if (t.div < 4 && me - dn <= 2) return `${me - dn} point${me - dn === 1 ? '' : 's'} clear of the bottom two with ${left} to play.`; return '';
  }
  if (['SFC', 'TC'].includes(f.comp)) return ['R1', 'R2A'].includes(f.stage) ? 'Lose and there is still a second chance.' : 'Lose and the summer is over.'; if (f.comp === 'PROV') return f.stage === 'SF' ? 'Win and you are in a provincial final.' : f.stage === 'F' ? `The ${f.grp} title is on the line.` : ''; return '';
}
export function comingUp(W) {
  const f = nextFixture(W, W.user), out = []; if (!f) return out; const s = stakes(W, f); if (s) out.push(s);
  for (const x of BK.chases(W).slice(0, 3)) out.push(x);
  const h = AW.hopes(W); if (W.wk > CONFIG.calendar.provFinal - 3 && h[0]) out.push(h[0].in ? `${h[0].p.n} would be an All-Star if it ended today.` : `${h[0].p.n} is close to the All-Stars, ${ord(h[0].at)} in his line.`);
  const back = squadOf(W, W.user).filter(p => p.inj === 1).slice(0, 2); if (back.length) out.push(`${back.map(p => p.n).join(' and ')} ${back.length > 1 ? 'are' : 'is'} due back next week.`);
  return out.slice(0, 5);
}
// Closing the year: the All-Stars, the record book and what the season taught you. Once a year, however often it is asked.
export function close(W) {
  if (!W.user || !W.uni || W.uni.shut === W.year) return; W.uni.shut = W.year; const X = CONFIG.coach.xp, c = W.comps, won = k => W.fx.some(f => f.comp === k && f.stage === 'F' && f.res?.win === W.user), N = AW.night(W);
  BK.bank(W); CO.earn(W, [['All-Ireland champions', c.SFC.champ === W.user ? X.title * 2 : 0], ['Provincial champions', won('PROV') ? X.title : 0], ['Tailteann Cup', c.TC.champ === W.user ? X.title : 0], ['League title', won('NFL') ? X.honour : 0]]);
  for (const [id, , cty] of N?.xv || []) if (cty === W.user && W.players[id]) W.players[id].mo = Math.min(100, (W.players[id].mo ?? 60) + 12);
}
// Goals for a whole career, each read from the save.
export function legacy(W) {
  const H = W.hist.filter(h => h.u === W.user), won = k => H.some(h => h[k] === W.user), prov = W.teams[W.user].prov, B = Math.max(0, ...squadOf(W, W.user).map(p => BK.forYou(W, p).g)), stars = (W.aw?.hist || []).reduce((s, h) => s + h.mine, 0);
  const L = [['Win your province', H.some(h => h[prov] === W.user) || W.comps.PROV[prov]?.champ === W.user], ['Win the Sam Maguire', won('SFC') || W.comps.SFC.champ === W.user], ['Put a man on 50 games for you', B >= 50, `${Math.min(B, 50)} of 50`], ['Ten All-Stars from your panels', stars >= 10, `${Math.min(stars, 10)} of 10`], ['Meet 25 targets', (W.tg?.met || 0) >= 25, `${Math.min(W.tg?.met || 0, 25)} of 25`]];
  if (W.teams[W.user].div > 1) L.unshift(['Get to Division 1', false]); return L.map(([t, done, prog]) => ({ t, done, prog: done ? '' : prog || '' }));
}

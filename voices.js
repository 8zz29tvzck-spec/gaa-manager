// The noise around your county: supporters, the press and the chair reacting to results, what you promise the board,
// and the chapter written about each season. No DOM here. State lives in W.uni and W.board.
import { bestOf } from './awards.js?v=20261224165913';
import * as CO from './coach.js?v=20261224165913';
import { CONFIG } from './config.js?v=20261224165913';
import { rng, hash } from './rng.js?v=20261224165913';
import { ratingFor } from './gen.js?v=20261224165913';
import { squadOf, teamRating } from './world.js?v=20261224165913';
import { total } from './engine.js?v=20261224165913';
import { table, ord, teamFixtures, champWins } from './season.js?v=20261224165913';
import * as UNI from './universe.js?v=20261224165913';

const { clamp, surname, chron, chairX, past } = UNI;
export const fanWord = f => (f >= 80 ? 'In love' : f >= 62 ? 'Behind you' : f >= 45 ? 'Watching' : f >= 30 ? 'Grumbling' : 'In revolt');
export const boardWord = c => (c >= 80 ? 'Delighted' : c >= 60 ? 'Happy' : c >= 40 ? 'Watching' : c >= 25 ? 'Worried' : 'Out of patience');
export const mood = (W, p, d) => { if (d < 0 && p?.cty === W.user) d *= 1 - CO.has(W, 'calm'); if (p) p.mo = clamp(Math.round(((p.mo ?? 60) + d) * 10) / 10, 5, 100); };
export const moodWord = m => (m >= 78 ? 'Flying' : m >= 64 ? 'Happy' : m >= 50 ? 'Content' : m >= 36 ? 'Flat' : 'Unhappy');
export function countyRank(W, id) { const mine = teamRating(W, id); return 1 + Object.keys(W.teams).filter(x => x !== id && teamRating(W, x) > mine).length; }

// ---------- what people say after a game ----------
// {o} opponent, {s} score, {b} your best scorer, {w} someone who had a day to forget (generated players only), {c} rival manager, {n} run
const FAN = {
  thrash: ['{s}. I have watched it back twice and I am watching it again.', 'Somebody check on {o}. Actually, don\'t.', '{b} should need a licence for that left boot.', 'My voice is gone. Worth it.', 'Told the boss I am sick tomorrow. I am. With joy.', 'The best I have felt about this county in years and I do not trust it at all.'],
  win: ['We do not do easy, do we.', '{b}. That is the post.', 'Ugly. Beautiful. Ours.', 'Never in doubt. I left the stand four times.', 'Tea from the flask never tasted better.', 'Beat {o}, home for the dinner, no complaints.'],
  loss: ['{o} did not win that. We lost it.', 'Same time next week for more pain?', 'If we go short with one more kick-out I am emigrating.', 'Not angry. Just sitting in the car park.', 'We were in that. We were IN that.', 'Four wides in a row. FOUR.'],
  hiding: ['{s}. I took my nan to that.', 'The man beside me started clapping {o}. I nearly joined in.', 'I want my Sunday back.', 'My young lad asked could we follow somebody else. I had no answer.', 'Even the bus left early.', 'At what point do we ask what the plan is?'],
  streakW: ['{n} in a row. Nobody move. Nobody change seats.', 'Do not mention July. Do NOT mention July.', '{n} straight. The lucky jersey has not been washed and will not be.'],
  streakL: ['{n} on the bounce. I am running out of ways to be let down.', 'If it is {n} losses, is it still a transition year?', 'The bed sheet is half painted. Your move, manager.'],
  derby: ['Beating {o} fixes everything that is wrong with my life.', 'Cannot wait to see the brother-in-law. He is from {o}.'],
  derbyL: ['Of all the counties to lose to. OF ALL THE COUNTIES.', 'I work with three {o} people. Pray for me.'],
  draw: ['A draw. All that way for a draw.', 'Take the point and run.'],
};
const PRESS = {
  friend: { w: ['There is something building here, and {b} is at the heart of it.', 'Credit where it is due: that was a coached performance.'], l: ['The effort was there against {o}. The answers were not.', 'A bad day, not a bad team. Yet.'] },
  cynic: { w: ['They beat {o}. We have been here before and we know how it ends.', 'Enjoy it. The championship is a different animal.'], l: ['The surprise is that anybody was surprised.', 'New season, new gear, same second half.'] },
  hunter: { w: ['A win, but watch the bench: not everyone was celebrating.', '{b} shone. So why did the management walk straight past the cameras?'], l: ['The dressing-room door stayed shut for forty minutes after {o}.', 'Questions will be asked at the county board on Tuesday. I will be asking them.'] },
  stats: { w: ['{s}. The numbers say it was no accident.', 'Shot count, kick-outs, turnovers: all of it leaned one way.'], l: ['{s}. The spreadsheet is not angry, just disappointed.', 'The shot efficiency makes for grim reading. I made a chart.'] },
};
const CHAIR = {
  patient: { w: ['"Good. Same again, please."'], l: ['"It will come. Keep going."'] },
  ruthless: { w: ['"That is the minimum."'], l: ['"I do not want to hear about injuries."', '"The clubs are ringing me."'] },
  showman: { w: ['"Did you SEE it? I was on the television!"'], l: ['"If we must lose, can we not lose entertainingly?"'] },
  proud: { w: ['"They will hear about that one across the border."'], l: ['"I have to drive through {o} on Monday."'] },
  fan: { w: ['"I cried. Do not tell the clubs."'], l: ['"I have not eaten."'] },
};
const MGR = {
  gent: { w: ['"Too good for us. Fair play to them."'], l: ['"We got the bounce of the ball. They will win plenty."'] },
  needle: { w: ['"Good for them. Everyone needs a day out."'], l: ['"I thought they would be harder to beat, to be honest."'] },
  fiery: { w: ['"Ask the referee. ASK the referee."'], l: ['"That is what happens when you run at people."'] },
  dry: { w: ['"We were outstanding in the parade."'], l: ['"We kicked the ball over the bar. It is a good plan."'] },
};
function pickNew(W, r, key, list) { // avoids a line used recently
  const u = W.uni, seen = u.said || (u.said = []), free = list.filter((_, i) => !seen.includes(key + i));
  const i = list.indexOf(r.pick(free.length ? free : list)); seen.push(key + i); if (seen.length > 60) seen.splice(0, seen.length - 60); return list[i];
}

// ---------- after each of your games ----------
export function afterGame(W, f) {
  const u = UNI.ensureUniverse(W); if (!u) return;
  const us = f.h === W.user ? 'h' : 'a', them = us === 'h' ? 'a' : 'h', oid = f[them], opp = W.teams[oid], uc = W.teams[W.user], B = W.board;
  const my = total(f.res[us]), th = total(f.res[them]), m = my - th, won = f.res.win === W.user, lost = !!f.res.win && !won;
  const line = `${f.res[us].g}-${f.res[us].p} to ${f.res[them].g}-${f.res[them].p}`;
  const r = rng(hash(W.seed, 'voices', W.year, f.id)), derby = UNI.isDerby(W.user, oid), rc = UNI.managerOf(W, oid);
  const gap = teamRating(W, W.user) - teamRating(W, oid), cup = f.ko || f.comp !== 'NFL', big = f.stage === 'F';
  const T = u.tot || (u.tot = { g: 0, w: 0, d: 0 }); T.g++; if (won) T.w++; else if (!lost) T.d = (T.d || 0) + 1;
  u.run = won ? Math.max(1, (u.run || 0) + 1) : lost ? Math.min(-1, (u.run || 0) - 1) : 0;
  const n = Math.abs(u.run), up = clamp(-gap / 6, -1, 1.5); // up > 0: you were the underdog
  // Supporters and the board both judge a result against what was expected.
  let d = won ? 2.2 + (m >= 10 ? 1.5 : 0) + Math.max(0, up) * 1.5 : lost ? -(2 + (m <= -10 ? 1.8 : 0) + Math.max(0, -up) * 1.5) : 0;
  if (derby) d *= 1.7; if (big) d *= 1.8; if (lost && past(W, 'legend')) d *= 1.3;
  if (won) d *= 1 + CO.has(W, 'fans');
  u.fans = Math.round(clamp(u.fans + d + (55 - u.fans) * 0.06, 0, 100) * 10) / 10;
  let c = won ? (2.4 + Math.max(0, up) * 1.6) * chairX(W, 'win') * (m >= 10 ? chairX(W, 'big') : 1) : lost ? -(3 - up * 1.5) * chairX(W, 'loss') * (past(W, 'club') ? 0.7 : 1) * (1 - CO.has(W, 'board')) : 0;
  if (cup) c *= 1.35; if (derby) c *= chairX(W, 'derby'); if (big) c *= 1.3;
  B.conf = Math.round(clamp(B.conf + c, 0, 100) * 10) / 10;
  // The panel: men who played feel a result more.
  const md = won ? 3 * (past(W, 'analyst') ? 0.7 : 1) : lost ? -2.6 * (u.run <= -3 && past(W, 'fitness') ? 1.5 : 1) : 0;
  for (const p of squadOf(W, W.user)) mood(W, p, md * (f.res.ps?.[p.id] ? 1 : 0.5));
  if (rc) { if (won) rc.l++; else if (lost) rc.w++; if (won && m >= 12) rc.rel = clamp(rc.rel - 1, -5, 5); if (won && f.ko && rc.tm === 'fiery') rc.rel = clamp(rc.rel - 1, -5, 5); if (lost && rc.tm === 'needle') rc.rel = clamp(rc.rel - 0.5, -5, 5); }
  // voices: a supporter and one other, never the same mix
  const top = Object.entries(f.res.ps || {}).map(([pid, st]) => [W.players[pid], st.g * 3 + st.p]).filter(x => x[0]?.cty === W.user).sort((a, b) => b[1] - a[1]);
  const fill = t => t.replace(/\{o\}/g, opp.name).replace(/\{s\}/g, line).replace(/\{b\}/g, top[0]?.[1] ? surname(top[0][0].n) : 'That full-forward').replace(/\{c\}/g, rc?.n || 'their manager').replace(/\{n\}/g, n);
  const V = [], say = (who, sub, key, list) => V.push([who, sub, fill(pickNew(W, r, key, list))]);
  const k = !m ? 'draw' : derby && won ? 'derby' : derby ? 'derbyL' : n >= 3 && r.chance(0.7) ? (won ? 'streakW' : 'streakL') : m >= 10 ? 'thrash' : won ? 'win' : m <= -10 ? 'hiding' : 'loss';
  say(r.pick(u.cast.fans), 'Supporter', k, FAN[k]);
  if (m) {
    const s = won ? 'w' : 'l', who = r.weighted([['press', 3], ['chair', 1.3], ...(rc ? [['mgr', 2]] : [])]);
    if (who === 'press') say(u.cast.press.n, u.cast.press.at, 'p' + u.cast.press.k + s, PRESS[u.cast.press.k][s]);
    else if (who === 'chair') say(u.cast.chair.n, 'Your chair', 'c' + u.cast.chair.k + s, CHAIR[u.cast.chair.k][s]);
    else say(rc.n, `${opp.name} manager`, 'r' + rc.tm + s, MGR[rc.tm][s]);
  }
  u.voices = V;
  // the history book
  const F = u.firsts || (u.firsts = {}), R = u.rec || (u.rec = {}), at = `${line} v ${opp.name}`;
  if (won && !F.win) { F.win = 1; chron(W, 'first', `First win as ${uc.name} manager: ${line} against ${opp.name}.`); }
  if (won && m >= 8 && m > (R.big?.[0] || 0)) { if (R.big) chron(W, 'record', `Biggest win of your career: ${line} against ${opp.name}.`); R.big = [m, at, W.year]; }
  if (lost && m <= -8 && -m > (R.bad?.[0] || 0)) { if (R.bad) chron(W, 'record', `Your heaviest defeat: ${line} against ${opp.name}.`); R.bad = [-m, at, W.year]; }
  if (u.run > (R.run || 3)) { R.run = u.run; if (u.run === 4 || u.run % 5 === 0) chron(W, 'streak', `${u.run} wins in a row, your best run yet.`); }
  if (u.run === -5) chron(W, 'streak', 'Five straight defeats. The longest month of your life.');
  if (derby && won && cup) chron(W, 'derby', `Beat ${opp.name} in the championship, ${line}.`);
  if (big) chron(W, won ? 'title' : 'final', `${won ? 'Won' : 'Lost'} the ${f.comp === 'PROV' ? `${f.grp} final` : f.comp === 'NFL' ? `Division ${f.grp.slice(1)} final` : f.comp === 'SFC' ? 'All-Ireland final' : 'Tailteann Cup final'}, ${line} against ${opp.name}.`);
}

// ---------- your promise to the board: one goal, one to three seasons ----------
const isKid = p => p.age <= 21;
const kids = W => squadOf(W, W.user).filter(p => isKid(p) && p.sc.apps >= 5).length;
const avgFor = (W, s = 1) => { const l = teamFixtures(W, W.user).filter(f => f.res); return l.length ? l.reduce((t, f) => t + total(f.res[(f.h === W.user) === !!s ? 'h' : 'a']), 0) / l.length : 0; };
const divPos = W => { const d = W.teams[W.user].div; return d ? table(W, `D${d}`).findIndex(x => x.id === W.user) + 1 : 0; };
const reached = (W, k) => (W.comps.SFC.rounds[k] || []).some(id => { const f = W.fx.find(x => x.id === id); return f && (f.h === W.user || f.a === W.user); });
export const DEALS = {
  sam: { t: 'Win the Sam Maguire within three seasons', years: 3, up: 30, down: 14, ok: x => x.rank <= 9, test: W => W.comps.SFC.champ === W.user },
  prov: { t: 'Win the provincial title within two seasons', years: 2, up: 20, down: 10, ok: x => x.prov <= 4 && x.prov > 0, test: W => W.comps.PROV[W.teams[W.user].prov]?.champ === W.user },
  qf: { t: 'Reach the All-Ireland quarter-finals this season', years: 1, up: 15, down: 9, ok: x => x.rank >= 4 && x.rank <= 15, test: W => reached(W, 'QF') },
  tc: { t: 'Win the Tailteann Cup within two seasons', years: 2, up: 20, down: 9, ok: x => x.rank >= 14, test: W => W.comps.TC.champ === W.user },
  promo: { t: 'Win promotion this season', years: 1, up: 16, down: 9, ok: x => x.div > 1 && x.inDiv <= 5, test: W => { const p = divPos(W); return p > 0 && p <= 2; }, prog: W => `Currently ${ord(divPos(W))}` },
  stay: { t: 'Stay up this season', years: 1, up: 10, down: 12, ok: x => x.div < 4 && x.inDiv >= 5, test: W => { const p = divPos(W); return p > 0 && p <= 6; }, prog: W => `Currently ${ord(divPos(W))}` },
  kids: { t: 'Give four players aged 21 or under five games in a season', years: 2, up: 13, down: 6, ok: () => true, test: W => kids(W) >= 4, prog: W => `${kids(W)} of 4 so far` },
  fans: { t: 'Win the public over: supporters at 75 by the end of a season', years: 2, up: 12, down: 6, ok: () => true, test: W => W.uni.fans >= 75, prog: W => `Supporters ${Math.round(W.uni.fans)}` },
  score: { t: 'Average 23 points a game this season', years: 1, up: 11, down: 6, ok: x => x.rank <= 24, test: W => avgFor(W) >= 23, prog: W => (avgFor(W) ? `Averaging ${avgFor(W).toFixed(1)}` : '') },
  wall: { t: 'Concede fewer than 19 points a game this season', years: 1, up: 11, down: 6, ok: x => x.rank <= 24, test: W => avgFor(W, 0) > 0 && avgFor(W, 0) < 19, prog: W => (avgFor(W, 0) ? `Conceding ${avgFor(W, 0).toFixed(1)}` : '') },
};
export function dealOptions(W, id = W.user) {
  const t = W.teams[id], by = ids => ids.filter(x => teamRating(W, x) > teamRating(W, id)).length + 1;
  const x = { rank: countyRank(W, id), div: t.div || 9, inDiv: t.div ? by(W.comps.NFL.divs[t.div - 1]) : 9, prov: by(Object.keys(W.teams).filter(k => W.teams[k].prov === t.prov)) };
  const r = rng(hash(W.seed, 'deal', W.year, id));
  return UNI.shuffled(r, Object.keys(DEALS).filter(k => DEALS[k].ok(x))).slice(0, 3).map(k => ({ k, t: DEALS[k].t, from: W.year, until: W.year + DEALS[k].years - 1 }));
}
const lc = t => t[0].toLowerCase() + t.slice(1);
export const missCost = (W, k) => Math.round(DEALS[k].down * 1.6) + CONFIG.board.broke * (W.uni.broke || 0); // each promise broken in a row makes the next one dearer
export const takeDeal = (W, d) => { W.uni.deal = d; chron(W, 'deal', `Told the board: ${lc(d.t)}.`); };
export function dealLine(W) { const d = W.uni?.deal; if (!d) return null; const p = DEALS[d.k].prog?.(W); return { t: d.t, sub: [d.until === W.year ? 'Due this season' : `Due by the end of ${d.until}`, p].filter(Boolean).join(' · ') }; }

// ---------- the end of a season: the promise, the chapter, and whether you keep the job ----------
export function endSeason(W) {
  const u = UNI.ensureUniverse(W); if (!u || u.closed === W.year) return u?.end || null;
  u.closed = W.year;
  const news = [], B = W.board, t = W.teams[W.user], c = W.comps, r = rng(hash(W.seed, 'chapter', W.year));
  const mine = teamFixtures(W, W.user).filter(f => f.res), w = mine.filter(f => f.res.win === W.user).length, l = mine.filter(f => f.res.win && f.res.win !== W.user).length;
  const prov = c.PROV[t.prov]?.champ === W.user, sam = c.SFC.champ === W.user, tc = c.TC.champ === W.user, rank = u.startRank || countyRank(W, W.user);
  const stage = sam ? 6 : reached(W, 'F') ? 5 : reached(W, 'SF') ? 4 : reached(W, 'QF') ? 3 : c.SFC.teams.includes(W.user) ? 2 : tc ? 2.5 : 1;
  const par = rank <= 2 ? 4.5 : rank <= 4 ? 4 : rank <= 8 ? 3 : rank <= 16 ? 2 : 1, diff = stage - par + (prov ? 0.7 : 0);
  B.conf = clamp(B.conf + diff * (diff > 0 ? 7 : 6), 0, 100);
  const d = u.deal;
  if (d) {
    const x = DEALS[d.k];
    if (x.test(W)) { B.conf = clamp(B.conf + x.up, 0, 100); news.push(`You kept your word to the board: ${lc(d.t)}.`); chron(W, 'deal', `Kept your word to the board: ${lc(d.t)}.`); u.deal = null; u.kept = (u.kept || 0) + 1; u.broke = 0; }
    else if (W.year >= d.until) { B.conf = clamp(B.conf - missCost(W, d.k), 0, 100); u.broke = (u.broke || 0) + 1; news.push(`You told the board you would ${lc(d.t)}. It did not happen.${u.broke > 1 ? ` That is ${u.broke} promises in a row.` : ''}`); chron(W, 'deal', 'Fell short of what you promised the board.'); u.deal = null; }
  }
  const title = r.pick(sam ? (rank > 6 ? ['The Miracle', 'Nobody Saw It Coming'] : ['Champions', 'The Summit', 'Sam Comes Home']) : stage === 5 ? ['Seventy Minutes Short', 'So Close'] : tc ? ['A Cup for the Mantelpiece', 'The Long Road Back'] : prov ? ['Kings of the Province', 'A Day Out to Remember']
    : diff >= 1 ? ['On the Rise', 'Better Than Billed'] : diff <= -1.5 ? ['The Collapse', 'How Did It Come to This?'] : diff <= -0.8 ? ['The Hangover', 'Less Than the Sum'] : ['Holding Pattern', 'The Year Between', 'Nearly Men']);
  const best = bestOf(W);
  const how = sam ? 'won the All-Ireland' : stage === 5 ? 'lost the All-Ireland final' : stage === 4 ? 'reached the All-Ireland semi-final' : stage === 3 ? 'reached the All-Ireland quarter-final' : tc ? 'won the Tailteann Cup' : stage === 2 ? 'played in the Sam Maguire' : 'played in the Tailteann Cup';
  chron(W, 'chapter', `${title}${/[?!]$/.test(title) ? '' : '.'} Rated ${ord(rank)} in the country, you ${how}${prov ? ` and took the ${t.prov} title` : ''}: ${w} win${w === 1 ? '' : 's'}, ${l} loss${l === 1 ? '' : 'es'}.${best ? ` ${best.n} was your player of the year.` : ''}`);
  if (sam) u.fans = clamp(u.fans + 20, 0, 100);
  // If you put your job on it after the league, that comes first.
  const ult = B.ult?.y === W.year ? B.ult : null, won = ult && champWins(W, W.user) >= ult.n; delete B.ult;
  if (won) { B.conf = clamp(B.conf + 16, 45, 100); news.push('You put your job on the championship and you delivered. The board will remember it.'); chron(W, 'deal', 'Put the job on the line, and kept it.'); }
  const sacked = ult ? !won : B.conf <= CONFIG.board.sack;
  if (sacked && ult) news.push(`You said ${ult.n} championship win${ult.n > 1 ? 's' : ''}. You got ${champWins(W, W.user)}.`);
  if (sacked) { news.push(`${u.cast.chair.n} rings on the Monday night. The county board will not be asking you back.`); chron(W, 'job', `Let go by ${t.name}.`); }
  u.end = { y: W.year, title, news, sacked, offers: offers(W, sacked, diff, r) };
  return u.end;
}
// Other counties ring after a good year. If the board lets you go, there is always a county that needs someone.
function offers(W, sacked, diff, r) {
  const mine = countyRank(W, W.user), cands = Object.keys(W.teams).filter(id => id !== W.user && !W.teams[id].noLeague).map(id => [id, countyRank(W, id)]);
  if (sacked) return UNI.shuffled(r, cands.filter(x => x[1] >= Math.max(mine, 12))).slice(0, 3).map(x => x[0]);
  if (diff < 0.9 || r.chance(past(W, 'club') ? 0.55 : 0.3)) return [];
  return UNI.shuffled(r, cands.filter(x => x[1] < mine && x[1] >= mine - 9)).slice(0, 1).map(x => x[0]);
}
export function moveCounty(W, id) {
  const from = W.user, u = W.uni; W.user = id; u.deal = null; u.broke = 0; u.st = null; W.board = { conf: 55 };
  UNI.changedCounty(W, from); chron(W, 'job', `Took over ${W.teams[id].name}.`); begin(W, u.you, true);
}

// ---------- starting out: the situation you walk into and your background ----------
export function begin(W, you, moved = false) {
  const u = UNI.ensureUniverse(W), id = W.user, key = UNI.briefKey(W, id), r = rng(hash(W.seed, 'begin', id, W.year)), B = W.board;
  u.you = { n: you.n || 'The manager', past: UNI.PASTS[you.past] ? you.past : 'club' }; u.brief = key; u.star = null;
  const sq = squadOf(W, id), top = sq.slice().sort((a, b) => ratingFor(b) - ratingFor(a)), all = (ps, d) => ps.forEach(p => mood(W, p, d));
  if (key === 'split') all(UNI.shuffled(r, top.slice(0, 16)).slice(0, 7), -22);
  if (key === 'golden') UNI.shuffled(r, sq.filter(p => p.age <= 22).sort((a, b) => b.pot - a.pot).slice(0, 6)).slice(0, 3).forEach(p => { p.pot = Math.min(95, p.pot + r.int(8, 14)); });
  if (key === 'wantaway') { const p = r.pick(top.slice(0, 3)); mood(W, p, -25); u.star = p.id; }
  if (key === 'trial') B.conf -= 15;
  if (key === 'honeymoon') { all(sq, 12); B.conf += 8; u.fans = 70; }
  if (key === 'knock') { const p = r.pick(top.slice(0, 3)); p.inj = Math.max(p.inj, 5); u.star = p.id; }
  if (key === 'restless') u.fans = 30;
  if (key === 'late') UNI.shuffled(r, top.slice(15, 28)).slice(0, 2).forEach(p => { UNI.shift(p, r.int(5, 9)); p.pot = Math.max(p.pot, ratingFor(p)); });
  if (key === 'heavy') sq.forEach(p => { p.cond = 72; });
  if (u.you.past === 'legend') all(sq, 6);
  if (u.you.past === 'teacher') all(sq.filter(p => p.age >= 28), -8);
  if (u.you.past === 'officer') { all(sq, -5); if (!moved) { u.fans += 10; B.conf += 8; } }
  B.conf = clamp(Math.round(B.conf), 20, 100); u.startRank = countyRank(W, id);
  chron(W, 'job', `${u.you.n} takes over in ${W.teams[id].name}. ${UNI.BRIEFS[key][0]}.`);
}
export const briefText = W => UNI.BRIEFS[W.uni.brief][1].replace('{p}', W.players[W.uni.star]?.n || 'Your best player');

// ---------- before throw-in: one or two lines on what is riding on the game ----------
export function opening(W, f) {
  if (!W.uni) return [];
  const oid = f.h === W.user ? f.a : f.h, O = W.teams[oid], uc = W.teams[W.user], u = W.uni, rc = UNI.managerOf(W, oid), L = [], r = rng(hash(W.seed, 'open', f.id, W.year));
  if (f.stage === 'F') L.push([9, f.comp === 'SFC' ? `All-Ireland final day. ${uc.name} and ${O.name}, seventy minutes, one cup.` : 'Final day. Everything since the first cold night of training comes down to this.']);
  if (UNI.isDerby(W.user, oid)) L.push([7, r.pick([`${uc.name} against ${O.name}. Some families are not sitting together today.`, 'Neighbours. Form goes out the window, and so does common sense.'])]);
  if (rc && rc.rel <= -2) L.push([6, `${rc.n} walked past ${u.you?.n || 'you'} without a handshake. Everyone noticed.`]);
  if (rc && rc.rel >= 3) L.push([5, `A long hug between the managers. ${rc.n} used to be on your sideline.`]);
  if (u.run >= 3) L.push([5, `${uc.name} come in on a run of ${u.run} straight wins.`]);
  if (u.run <= -3) L.push([5, `${uc.name} have lost ${-u.run} in a row. The manager looks like someone who has not slept.`]);
  if (u.fans < 30) L.push([4, `Banners in the ${uc.name} end today, and not the friendly kind.`]); else if (u.fans > 80) L.push([3, `The ${uc.name} crowd have been singing since the minor match.`]);
  if (UNI.envFor(W, f).wet) L.push([3, 'Rain across the pitch. Long-range kicking will be a lottery.']);
  return L.sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]);
}

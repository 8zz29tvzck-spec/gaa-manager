// Player movement for an amateur game. No wages, fees or agents: what you spend is your own evenings, and what you win is commitment.
// Your panel can waver (work, study, travel, family, club, another code), rival counties can court a man with a link to them,
// and you can go after players who have been off a county panel for a season and have a link to yours.
// Real rules behind it: a player owes allegiance to his first club and county (Official Guide 6.1); he may declare for another county
// only through a connection such as residence or a parent (6.3, 6.9); declarations close on the last day of March (6.9, as summarised
// from the 2023 guide by Geaney Solicitors). The season off a panel, panel limit and evenings are game rules. State lives in W.mv.
import * as CO from './coach.js?v=20261224164239';
import { rng, hash } from './rng.js?v=20261224164239';
import { ratingFor, makePlayer, resetIds, getNextId, youth } from './gen.js?v=20261224164239';
import { squadOf } from './world.js?v=20261224164239';
import { repairSheet, autoPick } from './club.js?v=20261224164239';
import * as UNI from './universe.js?v=20261224164239';
import * as STAFF from './staff.js?v=20261224164239';
import * as TR from './training.js?v=20261224164239';
import * as LD from './leaders.js?v=20261224164239';
import { mood, countyRank } from './voices.js?v=20261224164239';

const { clamp, surname, shuffled, chron } = UNI;
export const EVENINGS = 2, CAP = 38, FLOOR = 28, CLOSE = 10, CALLUPS = 4; // week 10 is the last weekend of March; four under-20s a season, unless you are short of bodies
export const ensure = W => W.mv || (W.mv = { talks: [], free: [], id: 0, ev: EVENINGS, word: 0, y: 0, log: [] });
const rel = (p, d) => { p.rel = clamp((p.rel || 0) + d, -5, 5); };
const word = (W, d) => { const M = ensure(W); M.word = clamp(M.word + d, -5, 5); };
export const wordText = v => (v >= 3 ? 'Players say your word is as good as it gets' : v >= 1 ? 'You are known for keeping your word' : v > -1 ? 'Nobody has much to say about you yet' : v > -3 ? 'A few players feel let down' : 'Players do not believe your promises');
export const relWord = p => { const v = p.rel || 0; return v >= 3 ? 'would run through a wall for you' : v >= 1 ? 'likes you' : v > -1 ? 'no strong feelings about you' : v > -3 ? 'has not forgotten' : 'does not trust you'; };

// ---------- what a player cares about: four pulls that add up to 1, fixed for each player ----------
export const WANTS = { role: ['Game time', 'wants to know he will play'], win: ['Winning', 'wants to win something'], time: ['Time', 'needs his life to work around it'], home: ['Belonging', 'cares about the jersey and the people'] };
export function wants(p) {
  const r = rng(hash('wants', p.id, p.n)), v = { role: 0.5 + r.next() + (p.age <= 24 ? 0.4 : 0), win: 0.4 + r.next() + (p.age >= 29 ? 0.4 : 0), time: 0.3 + r.next() + (p.age >= 25 ? 0.4 : 0), home: 0.4 + r.next() };
  const s = v.role + v.win + v.time + v.home; for (const k in v) v[k] /= s; return v;
}
export const topWant = p => Object.entries(wants(p)).sort((a, b) => b[1] - a[1])[0][0];
export const WHY = {
  work: ['Work', p => `${p.n} has a new job with long hours, and something has to give.`, 'time'],
  study: ['Study', p => `${p.n} has exams all spring and a supervisor who does not follow football.`, 'time'],
  family: ['Family', p => `${p.n} has a busy house and has promised to be in it more.`, 'time'],
  club: ['Club', p => `${p.n} is thinking about giving the year to his club, where he plays every minute with his friends.`, 'home'],
  travel: ['Travel', p => `${p.n} has friends in Australia and a tab open on flights.`, 'home'],
  code: ['Another code', p => `A club in another code has asked ${p.n} in for a trial. He is flattered.`, 'win'],
  minutes: ['Game time', p => `${p.n} is tired of watching. He is asking himself what he is training for.`, 'role'],
  county: ['Another county', (p, W, t) => `${W.teams[t.to].name} have been on to ${p.n}. His mother is from there, and he qualifies.`, 'role'],
};
const LINKS = ['his mother is from here', 'his father played for a club here', 'he works and lives here now', 'he was born here before the family moved'];

// ---------- conversations ----------
// { id, pid, kind: 'stay' | 'join', why, to, n: weeks until he decides, me, b: { key: score }, seen, used: [], ask, pr, h: [] }
export const talkOf = (W, pid) => ensure(W).talks.find(t => t.pid === pid) || null;
const say = (t, x) => { t.h.unshift(x); if (t.h.length > 7) t.h.length = 7; };
const base = (W, p) => 50 + STAFF.pull(W) + ((p.mo ?? 60) - 60) * 0.25 + (p.rel || 0) * 3.5 + ensure(W).word * 1.5;
function openStay(W, r, p, why, n) {
  const M = ensure(W); if (talkOf(W, p.id)) return null;
  const t = { id: ++M.id, pid: p.id, kind: 'stay', why, n, me: base(W, p) + LD.pull(W, 'stay'), b: {}, seen: false, used: [], h: [] };
  if (why === 'county') { const ids = Object.keys(W.teams).filter(id => id !== W.user && !W.teams[id].noLeague && Math.abs(W.teams[id].rep - W.teams[W.user].rep) < 14); t.to = r.pick(ids); }
  t.b[why] = 40 + r.next() * 22; M.talks.push(t); say(t, WHY[why][1](p, W, t)); return t;
}
export const canJoin = W => W.wk <= CLOSE;
export function approach(W, pid) {
  const M = ensure(W), p = W.players[pid], f = M.free.find(x => x.pid === pid); if (!f || !canJoin(W) || talkOf(W, pid) || M.ev < 1) return null;
  M.ev--;
  const r = rng(hash(W.seed, 'approach', pid, W.year)), t = { id: ++M.id, pid, kind: 'join', why: null, n: Math.min(r.int(3, 4), CLOSE - W.wk + 1), me: base(W, p) - 11 + LD.pull(W, 'join') + (f.seen ? 4 + f.seen * 2 : 0), b: { club: 41 + r.next() * 9 }, seen: false, used: [], h: [] };
  for (const id of f.also) if (r.chance(0.75)) t.b[id] = 40 + r.next() * 11;
  M.talks.push(t); const rv = Object.keys(t.b).filter(k => W.teams[k]);
  say(t, `You ring ${p.n}. He is polite, and he is listening.${rv.length ? ` ${rv.map(k => W.teams[k].name).join(' and ')} ${rv.length > 1 ? 'have' : 'has'} rung too.` : ''}`);
  return t;
}
export const PITCH = {
  listen: ['Just listen', 'Find out what matters to him.'], role: ['Talk about his place', 'Where he fits and what he would do.'], win: ['Talk about winning', 'What this panel can do this year.'],
  time: ['Talk about his week', 'How it could work around his life.'], home: ['Talk about home', 'The jersey, the people, who he would be doing it for.'],
};
const GOOD = { role: ['He starts talking about where he would play before you finish.', 'He asks which jersey. That is a good sign.'], win: ['His eyes light up at the word July.', 'He wants to know who else is staying.'], time: ['You take out a calendar. So does he.', 'You can see his shoulders drop.'], home: ['He talks about his first jersey for ten minutes.', 'He goes quiet, then smiles.'] };
const MEH = ['He nods along. You have not moved him much.', 'He looks at his phone twice.', 'He says he will think about it, in the way people say it.'];
export function talk(W, tid, k) {
  const M = ensure(W), t = M.talks.find(x => x.id === tid); if (!t || M.ev < 1 || t.ask) return null;
  M.ev--; const p = W.players[t.pid], w = wants(p), r = rng(hash(W.seed, 'talk', t.id, W.year, W.wk, t.used.length)); let line;
  if (k === 'listen') { t.me += t.seen ? 1 : 5; line = t.seen ? 'You go over old ground. He appreciates the call.' : `You mostly listen. He ${WANTS[topWant(p)][1]}.`; t.seen = true; }
  else {
    const again = t.used.filter(x => x === k).length, truth = k === 'win' ? clamp((20 - countyRank(W, W.user)) / 20, -0.2, 0.9) - 0.2 : k === 'role' ? clamp((ratingFor(p) - lineLevel(W, p)) / 14, -0.4, 0.4) : 0.1; // big talk has to be believable
    const gain = (w[k] * 34 + truth * 6 + (WHY[t.why]?.[2] === k ? 3 : 0) + r.normal(0, 1.2)) / (1 + again * 1.3);
    t.me += Math.max(0.5, gain); line = gain >= 8 ? r.pick(GOOD[k]) : gain >= 4 ? 'A decent chat. You leave a bit closer than you arrived.' : r.pick(MEH);
  }
  t.used.push(k); say(t, line);
  // Sometimes he comes back with something of his own.
  if (!t.pr && t.used.length >= 2 && r.chance(0.55)) { const a = topWant(p); t.ask = a === 'role' || a === 'win' ? 'start' : a === 'time' ? 'nights' : r.chance(0.5) ? 'job' : 'nights'; say(t, `"There is one thing," he says. ${ASK[t.ask][1]}`); }
  return line;
}
// What the starters in his line are worth, on average.
const lineLevel = (W, p) => { const l = squadOf(W, W.user).filter(q => q.line === p.line && q.id !== p.id).map(q => ratingFor(q)).sort((a, b) => b - a).slice(0, 3); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 60; };
export const ASK = {
  start: ['Promise him games', 'He wants your word that he will play.', 'He must play in 4 of your next 8 games. Break it and he, and others, will remember.', 12],
  nights: ['One night fewer a week', 'He can only manage two nights a week, not three.', 'He recovers more slowly between games this season.', 11],
  job: ['Ask the chair to find him work', 'He needs a job closer to home.', 'The chair calls in a favour. It costs you a little with the board.', 12],
};
function give(W, t, k, half = false) {
  const p = W.players[t.pid]; t.pr = k; t.me += ASK[k][3] * (half ? 0.45 : 1);
  if (k === 'job') W.board.conf = clamp(W.board.conf - (half ? 1 : 3), 0, 100);
  if (k === 'nights' && !half) p.nights = W.year;
  if (k === 'start') t.need = half ? 2 : 4;
}
export function promise(W, tid, k) { const M = ensure(W), t = M.talks.find(x => x.id === tid); if (!t || t.pr) return null; t.ask = null; give(W, t, k); const l = `You give him your word: ${ASK[k][0].toLowerCase()}.`; say(t, l); return l; }
export function answerAsk(W, tid, i) { // 0 yes, 1 meet halfway, 2 no
  const M = ensure(W), t = M.talks.find(x => x.id === tid); if (!t?.ask) return null; const k = t.ask; t.ask = null; let l;
  if (i === 0) { give(W, t, k); l = 'You shake on it.'; } else if (i === 1) { give(W, t, k, true); l = k === 'start' ? '"Two of the next eight, and earn the rest." He thinks about it, and nods.' : '"I will do what I can." He takes that for what it is.'; } else { t.me -= 4; l = 'You tell him straight that you cannot do it. He respects it more than he likes it.'; t.pr = 'none'; }
  say(t, l); return l;
}
// Let a man go early, with your blessing. He will not forget it.
export function release(W, tid) { const M = ensure(W), t = M.talks.find(x => x.id === tid); if (!t || t.kind !== 'stay') return null; const p = W.players[t.pid], V = LD.views(W, p, 'out'), C = LD.circles(W); rel(p, 2.5); word(W, 0.4); M.talks = M.talks.filter(x => x !== t); goOut(W, p, t); return `You tell ${p.n} to go with your blessing. "I'll be back," he says, and you believe him. ${LD.react(W, p, V, 'out', C)}`.trim(); }

// Where you stand, in words. Until you have listened you only get a feeling.
export function standing(W, t) {
  const top = Math.max(...Object.values(t.b)), g = t.me - top;
  if (!t.seen) return ['?', g > 0 ? 'Hard to read. You think he is leaning your way.' : 'Hard to read. You have a bad feeling.'];
  return g > 9 ? ['lead', 'He is with you, for now.'] : g > 2 ? ['lead', 'You are in front, but it is close.'] : g > -4 ? ['even', 'There is almost nothing in it.'] : g > -12 ? ['behind', 'You are behind, but not out of it.'] : ['behind', 'You are a long way back.'];
}
export const rivalsIn = (W, t) => Object.entries(t.b).sort((a, b) => b[1] - a[1]).map(([k]) => (W.teams[k] ? W.teams[k].name : k === 'county' ? W.teams[t.to].name : t.kind === 'join' ? 'Staying with his club' : WHY[k][0]));

// ---------- leaving and joining ----------
function off(W, p) { const t = W.teams[p.cty]; if (!t) return; const id = p.cty; t.players = t.players.filter(x => x !== p.id); p.cty = ''; if (t.sheet) { t.sheet.xi = t.sheet.xi.map(x => (x === p.id ? null : x)); t.sheet.bench = t.sheet.bench.filter(x => x !== p.id); if (id === W.user) repairSheet(W, id); else autoPick(W, id); } }
function goOut(W, p, t) {
  const from = p.cty; off(W, p);
  if (t?.why === 'county') { p.cty = t.to; W.teams[t.to].players.push(p.id); trim(W, t.to); chron(W, 'move', `${p.n} declared for ${W.teams[t.to].name}.`); return; }
  p.cty = ''; p.out = { from, y: W.year, why: t?.why || 'cut' };
}
function trim(W, id) { const T = W.teams[id]; if (T.players.length <= CAP) return; const w = squadOf(W, id).filter(p => p.gen).sort((a, b) => ratingFor(a) + a.pot * 0.3 - ratingFor(b) - b.pot * 0.3)[0]; if (w) { T.players = T.players.filter(x => x !== w.id); delete W.players[w.id]; autoPick(W, id); } }
function comeIn(W, id, p) { p.cty = id; delete p.out; p.inj = Math.min(p.inj || 0, 2); W.teams[id].players.push(p.id); ensure(W).free = ensure(W).free.filter(x => x.pid !== p.id); if (id !== W.user) trim(W, id); }
export const canCut = W => W.teams[W.user].players.length > FLOOR;
export function cut(W, pid, kind = false) { // kind: you tell him yourself, which costs an evening and is remembered better
  const M = ensure(W), p = W.players[pid]; if (!canCut(W) || p.cty !== W.user || (kind && M.ev < 1)) return false;
  const V = LD.views(W, p, 'out'), C = LD.circles(W);
  if (kind) M.ev--; rel(p, kind ? -1 : -3.5); if (p.pr) { word(W, -1.5); delete p.pr; }
  if (ratingFor(p) >= lineLevel(W, p) - 3) squadOf(W, W.user).forEach(q => mood(W, q, -3));
  M.talks = M.talks.filter(t => t.pid !== pid); goOut(W, p, null); return LD.react(W, p, V, 'out', C) || true;
}
export const callUpsLeft = W => { const M = ensure(W); return W.teams[W.user].players.length < 30 ? 1 : Math.max(0, CALLUPS - (M.cu?.y === W.year ? M.cu.n : 0)); };
export function callUp(W) {
  const M = ensure(W), T = W.teams[W.user]; if (M.ev < 1 || T.players.length >= CAP || !callUpsLeft(W)) return null; M.ev--; M.cu = { y: W.year, n: (M.cu?.y === W.year ? M.cu.n : 0) + 1 };
  resetIds(W.pid); const p = youth(rng(hash(W.seed, 'callup', W.year, W.wk, W.pid)), W.user, T.rep); W.pid = getNextId(); p.mo = 72; W.players[p.id] = p; T.players.push(p.id); return p;
}

// ---------- the calendar ----------
function decide(W, t, out) {
  const M = ensure(W), p = W.players[t.pid], r = rng(hash(W.seed, 'decide', t.id, W.year)), top = Object.entries(t.b).sort((a, b) => b[1] - a[1])[0];
  M.talks = M.talks.filter(x => x !== t);
  if (t.me + r.normal(0, 3) > top[1]) {
    if (t.kind === 'join') { if (W.teams[W.user].players.length >= CAP) { out.push(`${p.n} would have come, but your panel is full at ${CAP}.`); return; } const V = LD.views(W, p, 'in'); comeIn(W, W.user, p); p.mo = 74; out.push(`${p.n} has declared for ${W.teams[W.user].name}. ${LD.react(W, p, V, 'in')}`.trim()); chron(W, 'move', `Talked ${p.n} into declaring for ${W.teams[W.user].name}.`); }
    else { out.push(`${p.n} is staying. ${t.used.length ? '"You put the time in," he says.' : 'He made up his own mind.'}`); mood(W, p, 6); rel(p, t.used.length ? 1 : 0); }
    if (t.pr === 'start') p.pr = { need: t.need, g: W.uni.tot?.g || 0, a: p.sc.apps };
  } else if (t.kind === 'join') {
    if (W.teams[top[0]]) { comeIn(W, top[0], p); out.push(`${p.n} has declared for ${W.teams[top[0]].name} instead of you.`); const c = UNI.managerOf(W, top[0]); if (c) c.rel = clamp(c.rel - 0.5, -5, 5); } else { out.push(`${p.n} is staying with his club. "Maybe next year."`); M.free = M.free.filter(x => x.pid !== p.id); }
  } else {
    const star = ratingFor(p) >= lineLevel(W, p); goOut(W, p, t);
    out.push({ work: `${p.n} has stepped away for the year. Work won.`, study: `${p.n} has stepped away to finish his studies.`, family: `${p.n} has stepped away for the year to be at home more.`, club: `${p.n} is giving the year to his club.`, travel: `${p.n} is on the plane.`, code: `${p.n} has gone on trial with another code.`, minutes: `${p.n} has left the panel. He wants to play football, not watch it.`, county: `${p.n} has declared for ${W.teams[t.to]?.name}.` }[t.why]);
    if (star) { squadOf(W, W.user).forEach(q => mood(W, q, -2)); chron(W, 'move', `Lost ${p.n} from the panel.`); }
  }
}
export function movesWeek(W) {
  if (!W.uni || !W.user) return [];
  const M = ensure(W), out = [], r = rng(hash(W.seed, 'moves', W.year, W.wk)); M.ev = EVENINGS + CO.has(W, 'eve');
  if (M.y !== W.year) winterMoves(W);
  for (const t of M.talks.slice()) {
    const p = W.players[t.pid];
    if (!p || (t.kind === 'stay' && p.cty !== W.user) || (t.kind === 'join' && p.cty)) { M.talks = M.talks.filter(x => x !== t); continue; }
    for (const k in t.b) t.b[k] += r.next() * (t.kind === 'stay' ? 3.7 : 3); // the other side keeps working too
    if (t.kind === 'join' && t.n > 1 && r.chance(0.25)) { const id = Object.keys(t.b).find(k => W.teams[k]); if (id) { t.b[id] += 5; say(t, `${UNI.managerOf(W, id)?.n || 'Their manager'} called to his house this week. ${W.teams[id].name} are serious.`); } }
    if (--t.n <= 0 || (t.kind === 'join' && W.wk > CLOSE)) decide(W, t, out);
  }
  // Promises about game time
  for (const p of squadOf(W, W.user)) if (p.pr) checkPromise(W, p, out);
  // Now and then a man who isn't playing starts to wonder.
  if (W.wk >= 3 && W.wk <= 16 && r.chance(0.13)) {
    const low = squadOf(W, W.user).filter(p => !p.inj && !talkOf(W, p.id) && p.sc.apps < W.wk * 0.25 && (p.mo ?? 60) < 58).sort((a, b) => ratingFor(b) - ratingFor(a)).slice(0, 6);
    if (low.length) { const p = r.pick(low); openStay(W, r, p, 'minutes', 3); out.push(`${p.n} wants a word about his game time.`); }
  }
  if (W.wk === CLOSE + 1) { M.free = []; }
  return out;
}
function checkPromise(W, p, out, end = false) {
  const g = (W.uni.tot?.g || 0) - p.pr.g, a = p.sc.apps - p.pr.a;
  if (a >= p.pr.need) { delete p.pr; rel(p, 1.5); word(W, 0.7); mood(W, p, 6); out.push(`You promised ${p.n} games, and he got them. The panel noticed.`); }
  else if (g >= 8 || (end && g >= 6)) { delete p.pr; rel(p, -4); word(W, -1.5); mood(W, p, -22); out.push(`You promised ${p.n} games and he did not get them. He has told people.`); }
  else if (end) delete p.pr;
}
export function closeYear(W) { const out = []; if (W.uni && W.mv) { for (const p of squadOf(W, W.user)) if (p.pr) checkPromise(W, p, out, true); W.mv.talks = []; } return out; }

// Each winter: who is wavering, who could come in, and who comes home.
export function winterMoves(W) {
  const M = ensure(W), out = [], T = W.teams[W.user]; if (M.y === W.year) return out;
  M.y = W.year; M.ev = EVENINGS + 1 + CO.has(W, 'eve'); M.free = []; M.talks = [];
  const r = rng(hash(W.seed, 'wintermoves', W.year, W.user)), sq = squadOf(W, W.user), top = sq.slice().sort((a, b) => ratingFor(b) - ratingFor(a));
  // Your own: the unhappy and the busy waver first. Another code only ever comes for generated players.
  const pool = sq.filter(p => p.line !== 'GK').map(p => [p, (p.gen ? 1.6 : 1) * (top.indexOf(p) < 5 ? 0.45 : 1) * clamp(1.6 - (p.mo ?? 60) / 80 - (p.rel || 0) * 0.15, 0.15, 3)]);
  for (let i = 0; i < 3 + (r.chance(0.4) ? 1 : 0) && pool.length; i++) {
    const p = r.weighted(pool); pool.splice(pool.findIndex(x => x[0] === p), 1); const bench = top.indexOf(p) > 17;
    const why = r.weighted([['work', 3], ['family', p.age >= 27 ? 2 : 0.2], ['study', p.age <= 23 ? 3 : 0.2], ['club', 2], ['travel', p.gen && p.age <= 28 ? 2 : 0], ['code', p.gen && p.age <= 23 && p.pot >= 74 ? 1.2 : 0], ['county', p.gen && bench ? 0.5 : 0], ['minutes', bench ? 1.5 : 0]]);
    openStay(W, r, p, why, r.int(2, 4));
  }
  // Out for a season: home again, or available to a county they have a link with.
  for (const p of Object.values(W.players)) {
    if (!p.out || p.out.y >= W.year) continue;
    if (p.age >= 34 || W.year - p.out.y > 3 || p.out.why === 'code' && r.chance(0.6)) { delete W.players[p.id]; continue; }
    if (p.out.from === W.user) M.free.push({ pid: p.id, link: (p.rel || 0) >= 1 ? 'was on your panel, and would like to come back' : 'used to be on your panel', also: [], own: 1 });
  }
  // A few men with a link to your county, not on any panel. Rival counties have links to them as well.
  resetIds(W.pid);
  for (const id of Object.keys(W.players)) if (W.players[id].link && !W.players[id].cty && !W.players[id].out) delete W.players[id];
  M.free.push(...TR.takeWatched(W));
  const others = Object.keys(W.teams).filter(id => id !== W.user && !W.teams[id].noLeague);
  for (let i = 0; i < 4; i++) {
    const local = i === 0, line = r.pick(['FB', 'HB', 'MF', 'HF', 'FF', 'FF', 'HF']), age = r.int(21, 30), p = makePlayer(r, '', line, T.rep - 7 + r.normal(0, 4.5) + (r.chance(0.12) ? 5 : 0), age);
    p.link = local ? 'the best club player in the county not on the panel' : r.pick(LINKS); W.players[p.id] = p;
    M.free.push({ pid: p.id, link: p.link, also: local ? [] : shuffled(r, others.filter(id => Math.abs(W.teams[id].rep - T.rep) < 16)).slice(0, r.int(1, 2)), own: 0, from: local ? W.user : r.pick(others) });
  }
  W.pid = getNextId();
  return out;
}
export const urgent = W => (W.mv?.talks || []).filter(t => t.n <= 1 || t.ask).length;

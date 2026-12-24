// Competitions and fixtures on one shared week counter (W.wk).
// League: four divisions of eight, seven rounds, top two meet in each divisional final (Div 1 final decides the title).
// Provincial championships: knockout, drawn at the start of the season.
// All-Ireland SFC and Tailteann Cup: the 2026 format (GAA, "Format for 2026 All-Ireland SFC and Tailteann Cup").
import { CONFIG, PROVINCES, STAGE } from './config.js?v=20261224134132';
import { rng, hash } from './rng.js?v=20261224134132';

const C = CONFIG.calendar;
let fxId = 1;
export const setFxId = n => { fxId = n; };

export function weekDate(W, wk) {
  const [y, mo, d] = C.start;
  const dt = new Date(Date.UTC(y + (W.year - CONFIG.startYear), mo, d + (wk - 1) * 7));
  // keep the weekend on a Saturday in later seasons
  while (dt.getUTCDay() !== 6) dt.setUTCDate(dt.getUTCDate() - 1);
  return dt;
}
export const weekLabel = (W, wk) => wk < 1 ? 'Pre-season' : weekDate(W, wk).toLocaleDateString('en-IE', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function addFx(W, f) { const x = { id: W.nextFx++, res: null, neutral: false, ko: false, ...f }; W.fx.push(x); return x; }
export const fxById = (W, id) => W.fx.find(f => f.id === id);
export const played = f => !!f.res;
export const winner = f => f.res?.win ?? null;
export const loser = f => f.res ? (f.res.win === f.h ? f.a : f.res.win === f.a ? f.h : null) : null;

const shuffle = (r, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pairs = arr => { const out = []; for (let i = 0; i + 1 < arr.length; i += 2) out.push([arr[i], arr[i + 1]]); return out; };

// ---------- league ----------
export function leagueFixtures(W) {
  W.comps.NFL.divs.forEach((div, di) => {
    // An odd-sized division (hurling: seven) gets an empty slot, so each round one team has a bye.
    const arr = div.slice(); if (arr.length % 2) arr.splice(Math.ceil(arr.length / 2), 0, null);
    const n = arr.length;
    for (let rd = 0; rd < n - 1; rd++) {
      for (let i = 0; i < n / 2; i++) {
        let h = arr[i], a = arr[n - 1 - i];
        if (!h || !a) continue;
        // Round 1 keeps the confirmed home sides; later rounds alternate so each side gets three or four home games.
        if (rd % 2 === 1) [h, a] = [a, h];
        addFx(W, { comp: 'NFL', grp: `D${di + 1}`, stage: `R${rd + 1}`, wk: C.league[rd], h, a });
      }
      arr.splice(1, 0, arr.pop()); // circle method: keep the first fixed, rotate the rest
    }
  });
}

export function table(W, grp, comp = 'NFL', ids = null) {
  const rows = {};
  const div = ids || W.comps.NFL.divs[+grp.slice(1) - 1];
  for (const id of div) rows[id] = { id, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0, pts: 0 };
  for (const f of W.fx) {
    if (f.comp !== comp || f.grp !== grp || !f.res || !/^R\d/.test(f.stage)) continue;
    const h = rows[f.h], a = rows[f.a]; const th = f.res.h.g * 3 + f.res.h.p, ta = f.res.a.g * 3 + f.res.a.p;
    h.p++; a.p++; h.f += th; h.a += ta; a.f += ta; a.a += th;
    if (th > ta) { h.w++; a.l++; h.pts += 2; } else if (ta > th) { a.w++; h.l++; a.pts += 2; } else { h.d++; a.d++; h.pts++; a.pts++; }
  }
  // Points, then scoring difference, then total scored.
  return Object.values(rows).sort((x, y) => y.pts - x.pts || (y.f - y.a) - (x.f - x.a) || y.f - x.f || x.id.localeCompare(y.id));
}
export const leagueDone = W => W.fx.every(f => f.comp !== 'NFL' || f.stage === 'F' || f.res);
// One ranking across all 32 league teams: division first, then position.
export function leagueRank(W) { return W.comps.NFL.divs.flatMap((_, i) => table(W, `D${i + 1}`).map(r => r.id)); }

// ---------- knockout helpers ----------
function stageName(remainingAfter) { return remainingAfter === 1 ? 'F' : remainingAfter === 2 ? 'SF' : remainingAfter === 4 ? 'QF' : 'PR'; }

function provRound(W, prov) {
  const P = W.comps.PROV[prov];
  const alive = P.alive; const n = alive.length;
  if (n < 2) return;
  let pow = 1; while (pow * 2 <= n) pow *= 2;
  const games = n === pow ? n / 2 : n - pow;
  const playing = alive.slice(n - games * 2);
  const after = n - games;
  const stage = stageName(after);
  const wk = C.provFinal - ({ F: 0, SF: 1, QF: 2, PR: 3 }[stage]);
  const ids = pairs(playing).map(([h, a]) => addFx(W, { comp: 'PROV', grp: prov, stage, wk, h, a, ko: true, neutral: stage === 'F' }).id);
  P.rounds.push({ stage, fx: ids });
}

// ---------- season set-up ----------
export function setupSeason(W) {
  if (W.sport === 'hurling') return hSetup(W);
  const r = rng(hash(W.seed, 'season', W.year));
  W.fx = []; W.nextFx = W.nextFx || 1;
  leagueFixtures(W);
  W.comps.PROV = {};
  for (const prov of PROVINCES) {
    const teams = Object.values(W.teams).filter(t => t.prov === prov).map(t => t.id);
    W.comps.PROV[prov] = { alive: shuffle(r.fork(prov), teams), rounds: [], champ: null, ru: null };
    provRound(W, prov);
  }
  W.comps.SFC = { teams: [], rounds: {}, champ: null };
  W.comps.TC = { teams: [], rounds: {}, champ: null };
  W.comps.NFL.finals = false; W.comps.NFL.champ = null;
}

// Called after every week: creates the next round of each competition once its previous round is complete.
function leagueFinals(W) {
  const N = W.comps.NFL;
  if (!N.finals && leagueDone(W)) {
    N.finals = true;
    N.divs.forEach((_, i) => { const t = table(W, `D${i + 1}`); addFx(W, { comp: 'NFL', grp: `D${i + 1}`, stage: 'F', wk: C.leagueFinal, h: t[0].id, a: t[1].id, ko: true, neutral: true }); });
  }
}
export function advanceComps(W) {
  if (W.sport === 'hurling') return hAdvance(W);
  const r = rng(hash(W.seed, 'draw', W.year, W.wk));
  const N = W.comps.NFL;
  leagueFinals(W);
  for (const prov of PROVINCES) {
    const P = W.comps.PROV[prov];
    const last = P.rounds[P.rounds.length - 1];
    if (!last || P.champ) continue;
    const fx = last.fx.map(id => fxById(W, id));
    if (!fx.every(played)) continue;
    const losers = new Set(fx.map(loser));
    P.alive = P.alive.filter(id => !losers.has(id));
    if (last.stage === 'F') { P.champ = winner(fx[0]); P.ru = loser(fx[0]); }
    else provRound(W, prov);
  }
  const provDone = PROVINCES.every(p => W.comps.PROV[p].champ);
  if (provDone && N.finals && W.fx.filter(f => f.comp === 'NFL' && f.stage === 'F').every(played)) { sfcStep(W, r.fork('sfc')); tcStep(W, r.fork('tc')); }
}

function qualify(W) {
  const S = W.comps.SFC;
  const finalists = PROVINCES.flatMap(p => [W.comps.PROV[p].champ, W.comps.PROV[p].ru]);
  const rank = leagueRank(W);
  const league = rank.filter(id => !finalists.includes(id)).slice(0, 8);
  const holder = W.tcHolder;
  if (holder && !finalists.includes(holder) && !league.includes(holder)) league[7] = holder;
  S.finalists = finalists; S.league = league; S.teams = [...finalists, ...league];
  const T = W.comps.TC;
  T.teams = rank.filter(id => !S.teams.includes(id));
  T.ny = W.teams.NY ? 'NY' : null;
}

const roundFx = (W, comp, key) => (W.comps[comp].rounds[key] || []).map(id => fxById(W, id));
const done = (W, comp, key) => { const f = roundFx(W, comp, key); return f.length > 0 && f.every(played); };
const has = (W, comp, key) => !!W.comps[comp].rounds[key];
function mkRound(W, comp, key, list, wk, opts = {}) {
  W.comps[comp].rounds[key] = list.map(([h, a]) => addFx(W, { comp, grp: comp, stage: key, wk, h, a, ko: true, ...opts }).id);
}

function sfcStep(W, r) {
  const S = W.comps.SFC, w = C.sfc;
  if (!S.teams.length) qualify(W);
  if (!has(W, 'SFC', 'R1')) { const h = shuffle(r, S.finalists), a = shuffle(r, S.league); mkRound(W, 'SFC', 'R1', h.map((x, i) => [x, a[i]]), w.R1); return; }
  if (done(W, 'SFC', 'R1') && !has(W, 'SFC', 'R2A')) {
    const f = roundFx(W, 'SFC', 'R1');
    mkRound(W, 'SFC', 'R2A', pairs(shuffle(r, f.map(winner))), w.R2);
    mkRound(W, 'SFC', 'R2B', pairs(shuffle(r, f.map(loser))), w.R2);
    return;
  }
  if (done(W, 'SFC', 'R2A') && done(W, 'SFC', 'R2B') && !has(W, 'SFC', 'R3')) {
    const lA = shuffle(r, roundFx(W, 'SFC', 'R2A').map(loser)), wB = shuffle(r, roundFx(W, 'SFC', 'R2B').map(winner));
    mkRound(W, 'SFC', 'R3', lA.map((x, i) => [x, wB[i]]), w.R3); return;
  }
  if (done(W, 'SFC', 'R3') && !has(W, 'SFC', 'QF')) {
    const wA = shuffle(r, roundFx(W, 'SFC', 'R2A').map(winner)), w3 = shuffle(r, roundFx(W, 'SFC', 'R3').map(winner));
    mkRound(W, 'SFC', 'QF', wA.map((x, i) => [x, w3[i]]), w.QF, { neutral: true }); return;
  }
  if (done(W, 'SFC', 'QF') && !has(W, 'SFC', 'SF')) { mkRound(W, 'SFC', 'SF', pairs(shuffle(r, roundFx(W, 'SFC', 'QF').map(winner))), w.SF, { neutral: true }); return; }
  if (done(W, 'SFC', 'SF') && !has(W, 'SFC', 'F')) { mkRound(W, 'SFC', 'F', [roundFx(W, 'SFC', 'SF').map(winner)], w.F, { neutral: true }); return; }
  if (done(W, 'SFC', 'F') && !S.champ) S.champ = winner(roundFx(W, 'SFC', 'F')[0]);
}

function tcStep(W, r) {
  const T = W.comps.TC, w = C.tc;
  if (!T.teams.length) qualify(W);
  if (!has(W, 'TC', 'R1')) { mkRound(W, 'TC', 'R1', pairs(shuffle(r, T.teams)), w.R1); return; }
  if (done(W, 'TC', 'R1') && !has(W, 'TC', 'R2A')) {
    const f = roundFx(W, 'TC', 'R1');
    mkRound(W, 'TC', 'R2A', pairs(shuffle(r, f.map(winner))), w.R2);
    mkRound(W, 'TC', 'R2B', pairs(shuffle(r, f.map(loser))), w.R2);
    return;
  }
  if (done(W, 'TC', 'R2A') && done(W, 'TC', 'R2B') && !has(W, 'TC', 'R3')) {
    const lA = shuffle(r, roundFx(W, 'TC', 'R2A').map(loser)), wB = shuffle(r, roundFx(W, 'TC', 'R2B').map(winner));
    mkRound(W, 'TC', 'R3', lA.map((x, i) => [x, wB[i]]), w.R3);
    // One Round 2A winner hosts New York in the preliminary quarter-final.
    const wA = shuffle(r, roundFx(W, 'TC', 'R2A').map(winner));
    T.order = wA;
    if (T.ny) mkRound(W, 'TC', 'PQ', [[wA[0], T.ny]], w.PQ);
    return;
  }
  if (done(W, 'TC', 'R3') && (!T.ny || done(W, 'TC', 'PQ')) && !has(W, 'TC', 'QF')) {
    const top = T.order.slice(); if (T.ny) top[0] = winner(roundFx(W, 'TC', 'PQ')[0]);
    const w3 = shuffle(r, roundFx(W, 'TC', 'R3').map(winner));
    mkRound(W, 'TC', 'QF', top.map((x, i) => [x, w3[i]]), w.QF); return;
  }
  if (done(W, 'TC', 'QF') && !has(W, 'TC', 'SF')) { mkRound(W, 'TC', 'SF', pairs(shuffle(r, roundFx(W, 'TC', 'QF').map(winner))), w.SF, { neutral: true }); return; }
  if (done(W, 'TC', 'SF') && !has(W, 'TC', 'F')) { mkRound(W, 'TC', 'F', [roundFx(W, 'TC', 'SF').map(winner)], w.F, { neutral: true }); return; }
  if (done(W, 'TC', 'F') && !T.champ) T.champ = winner(roundFx(W, 'TC', 'F')[0]);
}

export const seasonOver = W => !!W.comps.SFC.champ && !!W.comps.TC.champ;

export function teamFixtures(W, id) { return W.fx.filter(f => f.h === id || f.a === id).sort((a, b) => a.wk - b.wk || a.id - b.id); }
export function nextFixture(W, id) { return teamFixtures(W, id).find(f => !f.res); }
export const matchSeed = (W, f) => hash(W.seed, W.year, 'fx', f.id, f.h, f.a);
export { rulesOf } from './rules.js?v=20261224134132';
export const subsFor = f => f.comp === 'NFL' ? CONFIG.subs.league : CONFIG.subs.champ;

// The stage a team went out of the All-Ireland series at, or null while they are still in it. Losing Round 1 or 2A leaves a second chance.
export function outOf(W, id, comp) {
  const f = W.fx.find(x => x.comp === comp && x.res && (x.h === id || x.a === id) && x.res.win !== id && !['R1', 'R2A'].includes(x.stage));
  return f ? f.stage : null;
}
export const champWins = (W, id) => W.fx.filter(f => f.comp !== 'NFL' && f.res?.win === id).length;

// Where a team stands: still in, out, or champions, for each competition.
export function status(W, id) {
  if (W.sport === 'hurling') return hStatus(W, id);
  const out = [], gone = (c, n) => { const s = outOf(W, id, c); return s && (s === 'F' ? `${n}: lost the final` : `${n}: out in ${STAGE[s].toLowerCase().replace(/^(quarter|semi|prelim)/, 'the $1').replace('2b', '2B')}`); };
  const t = W.teams[id];
  if (t.div) { const tb = table(W, `D${t.div}`); const row = tb.findIndex(x => x.id === id) + 1; out.push({ comp: 'NFL', text: tb[0].p ? `Division ${t.div}, ${ord(row)}` : `Division ${t.div}` }); }
  const P = W.comps.PROV[t.prov];
  out.push({ comp: 'PROV', text: P.champ === id ? `${t.prov} champions` : P.alive.includes(id) ? `${t.prov}: still in` : `${t.prov}: out` });
  if (W.comps.SFC.teams.includes(id)) out.push({ comp: 'SFC', text: W.comps.SFC.champ === id ? 'All-Ireland champions' : gone('SFC', 'Sam Maguire') || 'In the Sam Maguire' });
  if (W.comps.TC.teams.includes(id) || W.comps.TC.ny === id) out.push({ comp: 'TC', text: W.comps.TC.champ === id ? 'Tailteann Cup winners' : gone('TC', 'Tailteann Cup') || 'In the Tailteann Cup' });
  return out;
}
export const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');

// ---------- hurling (stage c) ----------
// Munster (five) and Leinster (six) round robins: top two meet in the provincial final, third goes to an All-Ireland
// quarter-final (Munster runners-up v Leinster third, Leinster runners-up v Munster third). Provincial champions meet the
// quarter-final winners in the semi-finals, kept apart from a team of their own province where possible.
// Joe McDonagh Cup: six-team round robin, second v third in a semi-final, first meets the semi-final winner in the final.
function roundRobin(W, comp, grp, ids, weeks) {
  const arr = ids.slice(); if (arr.length % 2) arr.push(null);
  const n = arr.length;
  for (let rd = 0; rd < n - 1; rd++) {
    for (let i = 0; i < n / 2; i++) {
      let h = arr[i], a = arr[n - 1 - i];
      if (!h || !a) continue;
      if ((rd + i) % 2 === 1) [h, a] = [a, h];
      addFx(W, { comp, grp, stage: `R${rd + 1}`, wk: weeks[rd], h, a });
    }
    arr.splice(1, 0, arr.pop());
  }
}
const groupDone = (W, comp, grp) => W.fx.every(f => f.comp !== comp || f.grp !== grp || !/^R\d/.test(f.stage) || f.res);
const ofProv = (W, prov) => Object.keys(W.teams).filter(id => W.hprov[id] === prov);

function hSetup(W) {
  const r = rng(hash(W.seed, 'season', W.year));
  W.fx = []; W.nextFx = W.nextFx || 1;
  leagueFixtures(W);
  W.comps.PROV = {};
  for (const prov of ['Munster', 'Leinster']) {
    const teams = shuffle(r.fork(prov), ofProv(W, prov));
    W.comps.PROV[prov] = { teams, alive: teams.slice(), rounds: [], champ: null, ru: null, third: null, group: true };
    roundRobin(W, 'PROV', prov, teams, C.prov);
  }
  const jmd = shuffle(r.fork('jmd'), ofProv(W, 'JMD'));
  W.comps.TC = { teams: jmd, rounds: {}, champ: null, group: true };
  roundRobin(W, 'TC', 'TC', jmd, C.jmd);
  W.comps.SFC = { teams: [...W.comps.PROV.Munster.teams, ...W.comps.PROV.Leinster.teams], rounds: {}, champ: null };
  W.comps.NFL.finals = false; W.comps.NFL.champ = null;
}

function hAdvance(W) {
  leagueFinals(W);
  for (const prov of ['Munster', 'Leinster']) {
    const P = W.comps.PROV[prov];
    if (P.champ) continue;
    if (!P.rounds.length && groupDone(W, 'PROV', prov)) {
      const tb = table(W, prov, 'PROV', P.teams);
      P.third = tb[2].id; P.alive = [tb[0].id, tb[1].id];
      const f = addFx(W, { comp: 'PROV', grp: prov, stage: 'F', wk: C.provFinal, h: tb[0].id, a: tb[1].id, ko: true, neutral: true });
      P.rounds.push({ stage: 'F', fx: [f.id] });
    } else if (P.rounds.length) {
      const f = fxById(W, P.rounds[0].fx[0]);
      if (played(f)) { P.champ = winner(f); P.ru = loser(f); P.alive = [P.champ]; }
    }
  }
  const T = W.comps.TC;
  if (!T.champ) {
    if (!has(W, 'TC', 'SF') && groupDone(W, 'TC', 'TC')) {
      const tb = table(W, 'TC', 'TC', T.teams); T.top = tb[0].id; T.bottom = tb[tb.length - 1].id;
      mkRound(W, 'TC', 'SF', [[tb[1].id, tb[2].id]], C.jmdSF);
    } else if (done(W, 'TC', 'SF') && !has(W, 'TC', 'F')) mkRound(W, 'TC', 'F', [[T.top, winner(roundFx(W, 'TC', 'SF')[0])]], C.jmdF, { neutral: true });
    else if (done(W, 'TC', 'F')) T.champ = winner(roundFx(W, 'TC', 'F')[0]);
  }
  const S = W.comps.SFC, M = W.comps.PROV.Munster, L = W.comps.PROV.Leinster, w = C.shc;
  if (!M.champ || !L.champ || S.champ) return;
  if (!has(W, 'SFC', 'QF')) { mkRound(W, 'SFC', 'QF', [[M.ru, L.third], [L.ru, M.third]], w.QF, { neutral: true }); return; }
  if (done(W, 'SFC', 'QF') && !has(W, 'SFC', 'SF')) {
    const [q1, q2] = roundFx(W, 'SFC', 'QF').map(winner);
    // Munster champions take a Leinster quarter-final winner where possible, and the other way round.
    const swap = W.hprov[q1] === 'Munster' && W.hprov[q2] !== 'Munster';
    const forM = swap ? q2 : q1, forL = swap ? q1 : q2;
    mkRound(W, 'SFC', 'SF', [[M.champ, forM], [L.champ, forL]], w.SF, { neutral: true }); return;
  }
  if (done(W, 'SFC', 'SF') && !has(W, 'SFC', 'F')) { mkRound(W, 'SFC', 'F', [roundFx(W, 'SFC', 'SF').map(winner)], w.F, { neutral: true }); return; }
  if (done(W, 'SFC', 'F')) S.champ = winner(roundFx(W, 'SFC', 'F')[0]);
}

// End of a hurling season: the Joe McDonagh winners join Leinster and the bottom Leinster side drops to the McDonagh
// (as Laois and Kildare did for 2027). The bottom McDonagh side stays, because the Christy Ring Cup is not modelled.
export function hurlingMoves(W) {
  const L = W.comps.PROV.Leinster, T = W.comps.TC;
  if (!T.champ || !L.teams) return null;
  const bottom = table(W, 'Leinster', 'PROV', L.teams).slice(-1)[0].id;
  W.hprov[T.champ] = 'Leinster'; W.hprov[bottom] = 'JMD';
  W.teams[T.champ].prov = 'Leinster'; W.teams[bottom].prov = 'JMD';
  return { up: T.champ, down: bottom };
}

function hStatus(W, id) {
  const out = [];
  const t = W.teams[id];
  if (t.div) { const tb = table(W, `D${t.div}`); const row = tb.findIndex(x => x.id === id) + 1; out.push({ comp: 'NFL', text: tb[0].p ? `Division ${['1A', '1B', '2', '3'][t.div - 1]}, ${ord(row)}` : `Division ${['1A', '1B', '2', '3'][t.div - 1]}` }); }
  const prov = W.hprov[id];
  if (prov === 'Munster' || prov === 'Leinster') {
    const P = W.comps.PROV[prov];
    const tb = table(W, prov, 'PROV', P.teams); const row = tb.findIndex(x => x.id === id) + 1;
    out.push({ comp: 'PROV', text: P.champ === id ? `${prov} champions` : P.rounds.length ? (P.alive.includes(id) ? `${prov} final` : P.third === id ? `${prov}: 3rd, into the All-Ireland` : `${prov}: out`) : tb[0].p ? `${prov}: ${ord(row)}` : `${prov} round robin` });
    if (W.comps.SFC.champ === id) out.push({ comp: 'SFC', text: 'All-Ireland champions' });
  } else if (prov === 'JMD') {
    out.push({ comp: 'TC', text: W.comps.TC.champ === id ? 'Joe McDonagh Cup winners' : 'In the Joe McDonagh Cup' });
  } else out.push({ comp: 'NFL', text: 'League only in the game' });
  return out;
}

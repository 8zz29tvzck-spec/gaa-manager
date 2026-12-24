// Be a player: one amateur career. Creating a player, the week, life outside football, the season's end and the career's end.
// Rules only, no DOM (proui.js draws it, proapp.js runs it). The world is the manager game's own, with nobody in the manager's chair (W.user is null).
import { CONFIG } from './config.js?v=20261224173726';
import { rng, hash } from './rng.js?v=20261224173726';
import { ATTRS, WEIGHTS, ratingFor } from './gen.js?v=20261224173726';
import { buildWorld, advanceYear, teamRating } from './world.js?v=20261224173726';
import { week, applyMatch, isSeasonOver } from './loop.js?v=20261224173726';
import { weekTick } from './club.js?v=20261224173726';
import { total, summary, runTo, createMatch } from './engine.js?v=20261224173726';
import { champWins, ord, table } from './season.js?v=20261224173726';
import * as UNI from './universe.js?v=20261224173726';
import { MOVES } from './data/proskills.js?v=20261224173726';
import { EVENTS, WORK, JOBS } from './data/prolife.js?v=20261224173726';
import { COLLEGES } from './data/clubs.js?v=20261224173726';
import { AFTER } from './data/promatch.js?v=20261224173726';
import * as K from './procore.js?v=20261224173726';
import * as T from './proteams.js?v=20261224173726';
import * as X from './promatch.js?v=20261224173726';
import * as RV from './prorival.js?v=20261224173726';
const { C, ME, RIV, clamp, r1, me, bump, say, log, sum, times, dice, rating, sync, attrName } = K;
export * from './procore.js?v=20261224173726'; export { COMPS, STAGES, compName, myTeam, clubName, clubsOf, clubRating, mySchool, inYear } from './proteams.js?v=20261224173726'; export * from './promatch.js?v=20261224173726'; export { AFTER, JOBS, RV };

// Driving hours to Dublin, one way, and which counties are near each place to study. Rounded estimates.
const HOURS = { DUB: 0, KIL: 0.7, MEA: 0.8, WIC: 0.8, LOU: 1, WMH: 1.2, CAR: 1.2, OFF: 1.5, LAO: 1.2, LFD: 1.7, CAV: 1.7, MON: 1.7, ARM: 1.7, DOW: 1.7, ANT: 2, WEX: 1.8, TYR: 2.2, FER: 2.2, LEI: 2.2, ROS: 2, TIP: 2, LIM: 2.3, DER: 2.8, SLI: 2.6, GAL: 2.4, CLA: 2.7, WAT: 2.2, COR: 2.8, MAY: 3, DON: 3.2, KER: 3.8, LDN: 2 };
const NEAR = { Dublin: ['DUB', 'KIL', 'MEA', 'WIC'], Maynooth: ['KIL', 'DUB', 'MEA', 'WIC'], Galway: ['GAL', 'ROS', 'CLA', 'MAY'], Sligo: ['SLI', 'LEI', 'ROS', 'MAY', 'DON', 'FER'], Cork: ['COR', 'WAT', 'KER'], Tralee: ['KER', 'LIM'], Limerick: ['LIM', 'CLA', 'TIP', 'KER'], Belfast: ['ANT', 'DOW', 'ARM', 'DER', 'TYR'], Dundalk: ['LOU', 'MON', 'CAV', 'MEA', 'ARM', 'DOW'] };
export const farFrom = (w, place) => (place === 'dublin' ? (HOURS[w.pro.cty] || 0) >= 1.5 : !NEAR[place]?.includes(w.pro.cty));
export const lifeOf = w => {
  const L = w.pro.life, S = WORK[L.k]; if (w.pro.gone) return { n: w.pro.gone.where, x: `Home in ${w.pro.gone.n} week${w.pro.gone.n === 1 ? '' : 's'}.`, st: {}, far: false };
  if (L.k === 'college') { const c = COLLEGES[L.coll], far = farFrom(w, c[3]); return { n: `${c[0]}, year ${L.year}`, x: far ? `${c[3]} all week, and the long road home to train.` : `${c[3]}, close enough to home.`, st: far ? { body: -0.35, fam: -0.35 } : { body: -0.1 }, far }; }
  if (L.k === 'work') { const j = JOBS.find(x => x[0] === L.job) || JOBS[3], far = j[4] === 'dublin' && farFrom(w, 'dublin'); return { n: j[1].replace(' in Dublin', w.pro.cty === 'DUB' ? '' : ' in Dublin'), x: `${j[2]}.`, st: far || j[4] !== 'dublin' ? j[3] : { work: j[3].work }, far, grow: j[5] }; }
  return { n: S.n, x: S.x, st: S.st, far: false, gain: S.gain };
};

// ---------- the start ----------
export const COUNTY_LEVEL = rep => (rep >= 84 ? ['One of the strongest', 'Hard to break into, and they expect to win it all'] : rep >= 77 ? ['Strong', 'A real chance of big days, if you are good enough'] : rep >= 70 ? ['In the middle', 'A quicker road to the county jersey'] : ['A long way back', 'You could be the best they ever had']);
// d: { seed, first, last, cty, club, line, arch, dad, mum, youth }
export function create(d) {
  const w = buildWorld(d.seed); UNI.initUniverse(w, 'open'); UNI.ensureUniverse(w); const rep = w.teams[d.cty].rep, b = K.born(d.seed, d, rep), r = rng(d.seed + '|start');
  const p = { id: ME, n: `${d.first} ${d.last}`, cty: d.cty, line: d.line, age: 16, a: {}, gen: true, pot: 70, cond: 100, inj: 0, form: 0, caps: 0, sc: { g: 0, p: 0, t: 0, apps: 0 }, h: b.build[0], kg: b.build[1] - 8 };
  w.players[ME] = p;
  w.pro = { v: 1, n: 0, first: d.first, last: d.last, cty: d.cty, club: d.club, line0: d.line, lines: [d.line], arch: d.arch, dad: d.dad, mum: d.mum, cap: b.cap, at: b.at, at0: { ...b.at }, st: b.st, build: b.build, life: { k: 'school' }, f: {}, seen: {}, later: [], q: [], recent: [], news: [], log: [], aw: [], rows: [], acts: {}, ab: { own: [], on: [], mix: [] }, xp: 100, plan: { focus: 'shoot', spare: 'rest' }, tot: { g: 0, lg: 0, ch: 0, cg: 0, ug: 0, gl: 0, pt: 0, two: 0, best: 0 }, titles: {}, stars: 0, foty: 0, miss: 0, quiet: 0, panel: false, wks: 0, cal: [], grp: {}, sea: null, stage: 'play', kn: '' };
  const P = w.pro; if (d.line === 'GK') P.plan.focus = 'keep'; if (['FB', 'HB'].includes(d.line)) P.plan.focus = 'defend'; P.kn = mgrName(w);
  sync(w); P.pal = T.panelOf(w, 'clubminor')[1].n; P.boss = K.first(rng(d.seed + '|boss').pick(['Maura', 'Declan', 'Bernie', 'Noel', 'Triona', 'Gerry'])); freshSeason(w); T.newCalendar(w); RV.begin(w);
  say(w, `${T.clubName(w)} and ${w.teams[d.cty].name}. ${K.LINE1[d.line].replace(/^./, c => c.toUpperCase())}, sixteen years old.`); say(w, `The papers already have a comparison ready: ${P.riv.name} of ${w.teams[P.riv.cty].name}. Same age, same position.`);
  return w;
}
export const teamLevel = w => teamRating(w, w.pro.cty);
const mgrName = w => UNI.managerOf(w, w.pro.cty)?.n || 'The manager';
function freshSeason(w) { w.pro.sea = { at: { ...w.pro.at }, g: 0, cg: 0, ug: 0, gl: 0, pt: 0, two: 0, marks: 0, n: 0, lg: 0, ch: 0, calls: [0, 0], runs: {}, st0: { ...w.pro.st } }; }

// ---------- this week ----------
const LG = { NFL: 1 };
// Your games this week that are still to be played, in the order they come: { x: calendar game } or { f: county senior fixture }.
export function games(w, wk = w.wk) {
  const P = w.pro, L = P.cal.filter(x => x.wk === wk && !x.res).map(x => ({ x })); if (P.gone) return L;
  const f = P.panel && w.fx.find(q => q.wk === wk && !q.res && (q.h === P.cty || q.a === P.cty)); if (f) L.splice(L[0]?.x.c === 'sig' ? 1 : 0, 0, { f }); return L;
}
export const nextGame = w => games(w)[0] || null;
// The next few things in the diary, this week's first.
export function ahead(w, n = 4) { const P = w.pro, L = P.cal.filter(x => !x.res).map(x => ({ x, wk: x.wk })); if (P.panel) for (const f of w.fx) if (!f.res && (f.h === P.cty || f.a === P.cty)) L.push({ f, wk: f.wk }); return L.sort((a, b) => a.wk - b.wk).slice(0, n); }
export const stageOf = w => { const a = me(w).age, P = w.pro; return P.gone ? 'Away' : P.panel ? 'County senior panel' : a === 16 ? 'Minor' : a <= 19 ? 'Under-20' : 'Club player'; };
export const oppOf = (w, g) => (g.f ? (t => ({ name: t.name, short: t.short, col: t.colours }))(w.teams[g.f.h === w.pro.cty ? g.f.a : g.f.h]) : g.x.opp);

// Your game is over: store the result and what it did for you.
export function endMatch(w, M) {
  const { m, g } = M, P = w.pro, p = me(w), sm = summary(m), us = M.side ? sm.a : sm.h, them = M.side ? sm.h : sm.a, tu = total(us), tt = total(them), win = sm.win === (g.f ? P.cty : 'me'), draw = !sm.win, s = m.ps[ME], played = !!s && s.min >= 1, opp = oppOf(w, g), hadInj = p.inj;
  const mark = played ? X.markOf(m, M.side, ME, M.mine) : null, best = mark != null && mark >= 7 && X.bestOn(m, mark, ME), team = g.f ? 'senior' : T.COMPS[g.x.c].team, duel = RV.met(w, m, M.side, mark);
  if (g.f) applyMatch(w, g.f, m); else { g.x.res = { us: [us.g, us.p, us.two], them: [them.g, them.p, them.two], win: sm.win, pens: sm.pens, et: sm.et }; if (played) own(w, m, s, win, tu - tt); }
  if (s?.r === 'straight') { P.ban = team === 'senior' ? 'senior' : 'other'; }
  if (P.knock) { p.inj = Math.max(p.inj, 2); P.hurt = 'Ankle'; delete P.knock; } else if (p.inj && !hadInj) P.hurt = rng(hash(m.seed, 'hurt')).pick(['Hamstring', 'Ankle', 'Groin', 'Shoulder', 'Dead leg', 'Knee', 'Finger']);
  if (played && !p.inj && rng(hash(m.seed, 'knee')).chance(0.0022 + Math.max(0, 55 - P.st.body) * 0.00022)) P.q.push({ k: 'event', id: 'cruciate' });
  let xp = 0;
  if (played) {
    const S = P.sea, big = M.big; S.marks += mark || 6; S.n++; P.tot.gl += s.g; P.tot.pt += s.p; P.tot.two += s.two; S.gl += s.g; S.pt += s.p; S.two += s.two;
    if (team === 'senior') { if (!P.tot.g) { log(w, `${w.teams[P.cty].name} senior debut, against ${opp.name}. ${win ? 'A win' : draw ? 'A draw' : 'A defeat'}.`); P.debut = w.year; } P.tot.g++; S.g++; S.sm = (S.sm || 0) + (mark || 6); if (LG[g.f.comp]) { P.tot.lg++; S.lg++; } else { P.tot.ch++; S.ch++; } if ([25, 50, 100, 150].includes(P.tot.g)) log(w, `${P.tot.g} games for ${w.teams[P.cty].name}.`); }
    else if (team === 'club') { if (!P.tot.cg) log(w, `First adult game for ${T.clubName(w)}, at ${p.age}.`); P.tot.cg++; S.cg++; } else { P.tot.ug++; S.ug++; }
    P.tot.best = Math.max(P.tot.best, mark || 0); const v = mark ?? 6;
    bump(w, { [team === 'club' || team === 'clubminor' ? 'club' : 'mgr']: clamp((v - 6.1) * 2.2, -4, 5) + (win ? 0.6 : -0.3), name: clamp((v - 6.1) * (team === 'senior' ? 1.6 : 0.8), -2, 4) + (best ? 1 : 0) + (team === 'senior' ? 0.4 : 0), body: -times(w, 'wear') * C.wear * (s.min / 60) * (1 + Math.max(0, p.age - 28) * 0.08) });
    if (win) for (const q of K.working(w)) if (q.e.won) bump(w, q.e.won);
    xp = K.addXp(w, C.xp.game + Math.max(0, v - 5.5) * C.xp.rate + (best ? C.xp.best : 0) + (big ? C.xp.big : 0)); if (duel?.ok) { xp += K.addXp(w, C.rival.game); bump(w, { name: 1.5 }); }
    if (best || v >= 8.2) P.q.push({ k: 'after', id: press(w, 'star') }); else if (v <= 4.9) P.q.push({ k: 'after', id: press(w, 'bad') });
    if (s.g >= 2 || s.g * 3 + s.p >= 10) log(w, `Scored ${s.g}-${String(s.p).padStart(2, '0')} against ${opp.name}.`);
  }
  const moved = g.f ? null : settleCup(w, g.x);
  M.sum = { win, draw, us, them, tu, tt, opp, mark, best, played, xp, duel, s: s ? { ...s } : null, calls: M.done.map(({ pick, ok, kind, min, step }) => ({ pick, ok, kind, min, step })), inj: p.inj && !hadInj ? [P.hurt, p.inj] : null, ban: s?.r || '', st: Object.fromEntries(Object.keys(M.b0).map(k => [k, r1(P.st[k] - M.b0[k])])), pens: sm.pens, et: sm.et, team, moved, comp: g.f ? g.f.comp : g.x.c, stage: g.f ? g.f.stage : g.x.st, big: M.big };
  say(w, `${win ? 'Beat' : draw ? 'Drew with' : 'Lost to'} ${opp.name}, ${us.g}-${String(us.p).padStart(2, '0')} to ${them.g}-${String(them.p).padStart(2, '0')}. ${played ? `You got ${mark ?? '–'} out of ten${s.g || s.p ? `, and scored ${s.g}-${String(s.p).padStart(2, '0')}` : ''}.` : 'You did not get on.'}`, 'result');
  P.lost = win || draw ? 0 : (P.lost || 0) + 1; if (M.role !== 'bench' || played) P.last = M.role; if (P.f.chance && team === 'senior') delete P.f.chance; return M.sum;
}
// What a game outside the county series does to you: tired legs, form and knocks, by the same rules as the manager game.
function own(w, m, s, win, diff) { const p = me(w), r = rng(hash(w.seed, w.year, 'after', m.seed)); p.cond = Math.max(40, p.cond - s.min * 0.5); p.form = clamp(p.form + s.g * 1.2 + s.p * 0.25 + diff / 9, -5, 5); if (r.chance(CONFIG.injury.perMatch * s.min / 70 * (1 + Math.max(0, 60 - w.pro.st.body) * 0.03))) p.inj = r.int(...CONFIG.injury.weeks); }
const press = (w, k) => { const L = Object.keys(AFTER).filter(x => x.startsWith(k) && x !== w.pro.asked), id = dice(w, 'press').pick(L); w.pro.asked = id; return id; };
const CUPS = { school: 'the schools title', sig: 'the Sigerson Cup', minor: 'the provincial minor title', aiminor: 'the All-Ireland minor title', u20: 'the provincial under-20 title', aiu20: 'the All-Ireland under-20 title', clubminor: 'the club minor title', club: 'the county championship', pclub: 'the provincial club title', aiclub: 'the All-Ireland club title' };
function settleCup(w, x) {
  const r = T.moveOn(w, x), P = w.pro, mine = P.sea.runs[x.c] || (P.sea.runs[x.c] = {}); mine.n = (mine.n || 0) + 1; mine.st = x.st;
  if (r.won) { mine.won = 1; honour(w, r.won, `Won ${CUPS[r.won]} with ${T.myTeam(w, T.COMPS[x.c].team).name}`); } return r;
}
function honour(w, k, t) { const P = w.pro; P.titles[k] = (P.titles[k] || 0) + 1; P.aw.push({ y: w.year, t, k }); log(w, `${t}.`); K.addXp(w, C.xp.title); bump(w, { name: 5, fam: 4, club: k.includes('club') ? 10 : 2 }); }
// Your team plays without you.
function without(w, g) {
  const x = g.x, sel = X.selection(w, g), mine = sel.mine || T.side('me', T.myTeam(w, T.COMPS[x.c].team).name, T.myTeam(w, T.COMPS[x.c].team).short, T.panelOf(w, T.COMPS[x.c].team)), foe = T.opponentSide(w, x.opp);
  const m = runTo(createMatch({ seed: hash(w.seed, w.year, 'pro', x.c, x.st), home: x.home ? mine : foe, away: x.home ? foe : mine, ko: x.ko, neutral: x.neutral, half: 30 })), s = summary(m), us = x.home ? s.h : s.a, them = x.home ? s.a : s.h;
  x.res = { us: [us.g, us.p, us.two], them: [them.g, them.p, them.two], win: s.win, pens: s.pens, et: s.et, off: 1 }; const r = settleCup(w, x);
  say(w, `Without you, ${T.myTeam(w, T.COMPS[x.c].team).name} ${s.win === 'me' ? 'beat' : s.win ? 'lost to' : 'drew with'} ${x.opp.name}.`, 'result'); return r;
}

// ---------- training and spare time ----------
export const FOCUS = { shoot: ['Shooting', ['kick', 'range']], frees: ['Free-taking', ['free', 'range']], ball: ['On the ball', ['pass', 'vision']], air: ['High ball', ['catch', 'strength']], defend: ['Defending', ['tackle', 'mark']], engine: ['Running', ['stamina', 'pace']], keep: ['Goalkeeping', ['keep', 'catch']] };
export const focusList = w => Object.entries(FOCUS).filter(([k]) => k !== 'keep' || me(w).line === 'GK');
export const SPARE = { rest: ['Rest', { body: 1.3, cond: 4 }], extra: ['Extra training', { body: -0.7, cond: -3, mgr: 0.4, grow: 1.28 }], fam: ['Family', { fam: 2.4 }], work: ['Books or work', { work: 2.4 }], club: ['The club', { club: 2.2, fam: 0.2 }] };
function train(w) {
  const P = w.pro, p = me(w), F = FOCUS[P.plan.focus][1], [, S] = SPARE[P.plan.spare], L = lifeOf(w), look = (t, x) => { let v = t[0][1]; for (const [a, y] of t) if (x >= a) v = y; return v; }, away = P.gone?.pro ? 1.25 : P.gone ? 0.4 : 1;
  const k = look(C.grow, p.age) / 46 * (S.grow || 1) * times(w, 'grow') * (L.grow || 1) * (p.inj ? 0.25 : 1) * (P.panel ? 1.12 : 1) * away * (P.st.body < 45 ? 0.75 : 1);
  for (const a of ATTRS) { const gap = P.cap[a] - P.at[a]; if (gap > 0) P.at[a] += gap * k * (F.includes(a) ? C.focus : C.rest) * (L.gain === a ? 1.4 : 1); }
  if (!p.inj) p.cond = clamp(p.cond + (S.cond || 0) * 0.5, 40, 100);
  bump(w, Object.fromEntries(Object.entries(S).filter(([q]) => q in P.st))); if (!P.gone) bump(w, L.st); for (const s of K.working(w)) if (s.e.st) bump(w, s.e.st);
  const busy = P.panel && w.wk < 28; bump(w, { fam: busy ? -0.55 : -0.2, work: busy ? -0.5 : -0.2, club: busy ? -0.5 : (50 - P.st.club) * 0.01, mgr: (50 - P.st.mgr) * 0.015, name: (15 - P.st.name) * 0.006, body: C.mend[0] + (p.age < 24 ? C.mend[1] : p.age > 30 ? -C.mend[1] : 0) + (P.st.body < 45 ? 0.5 : 0) }); sync(w);
}

// ---------- life ----------
export function ctx(w) { const P = w.pro, p = me(w), L = lifeOf(w), hd = K.parentInfo(P.dad).home, hm = K.parentInfo(P.mum).home; return { age: p.age, wk: w.wk, life: P.gone ? 'abroad' : P.life.k, year: P.life.year || 0, job: ['work', 'trade'].includes(P.life.k) && !P.gone, far: L.far, panel: P.panel, sg: P.tot.g, cg: P.tot.cg, lost: P.lost || 0, st: P.st, f: P.f, form: p.form, rt: rating(w), riv: !!P.riv, starts: P.last === 'start', coachp: [hd, hm].includes('coach'), famousp: [hd, hm].includes('famous'), inj: p.inj, learn: !!P.learn, lines: P.lines.length, clubcap: !!P.f.clubcap, abroad: !!P.f.abroad, away: !!P.away }; }
const mateName = (w, r) => { const L = w.pro.panel ? w.teams[w.pro.cty].players.map(id => w.players[id]) : T.panelOf(w, me(w).age === 16 ? 'clubminor' : 'club'); return r.pick(L.filter(q => q && q.id !== ME)).n; };
export function fill(w, t, v = {}) { const P = w.pro, who = k => K.first(K.parentInfo(P.dad).home === k ? P.dad.name : P.mum.name); return X.named(w, t, { k: P.kn, mate: v.mate ? K.first(v.mate) : 'a teammate', pal: K.first(P.pal), riv: P.riv?.name || 'Your rival', c: T.clubName(w), cty: w.teams[P.cty].name, coachp: who('coach'), famousp: who('famous'), boss: P.boss, ...v }); }
export const eventOf = (id, w) => { const e = EVENTS.find(x => x.id === id) || MOVES.find(x => x.id === id); return e?.build && w ? { ...e, ...BUILD[e.build](w) } : e; };
export const ask = (w, id, front = false) => { if (w.pro.q.some(x => x.id === id)) return; const x = { k: 'event', id, v: { mate: mateName(w, dice(w, 'cast')) } }; if (front) w.pro.q.unshift(x); else w.pro.q.push(x); w.pro.seen[id] = w.year; };
function deal(w) {
  const P = w.pro, r = dice(w, 'event'), c = ctx(w); for (const x of P.later) x.n--; const due = P.later.find(x => x.n <= 0); if (due) { P.later = P.later.filter(x => x !== due); ask(w, due.id); return; }
  if (P.gone || P.quiet-- > 0 || !r.chance(C.event)) return;
  const L = EVENTS.filter(e => e.w && !(e.once ? P.seen[e.id] : P.seen[e.id] && w.year - P.seen[e.id] < (e.gap || 3)) && (!e.when || e.when(c))); if (!L.length) return;
  ask(w, r.weighted(L.map(x => [x, x.w * (P.seen[x.id] ? 0.6 : 1)])).id); P.quiet = 1;
}
const LEAVE = ['Leave it for now', { none: 1 }, ''];
const BUILD = {
  session(w) { const P = w.pro, p = me(w), L = ATTRS.filter(a => (a !== 'keep' || p.line === 'GK') && P.cap[a] - P.at[a] > 1.5).map(a => [a, (P.cap[a] - P.at[a]) * (0.05 + (WEIGHTS[p.line][a] || 0))]).sort((a, b) => b[1] - a[1]).slice(0, 4); return { ch: [...L.map(([a]) => [attrName(a), { body: -4, cond: -5, att: { [a]: r1(Math.min(1.5, (P.cap[a] - P.at[a]) * 0.2)) } }, 'Four hundred repeats. By Friday you can do it without thinking.']), LEAVE] }; },
  lines(w) { const P = w.pro, near = { GK: ['FB'], FB: ['HB', 'MF'], HB: ['FB', 'MF', 'HF'], MF: ['HB', 'HF', 'FF'], HF: ['MF', 'FF', 'HB'], FF: ['HF', 'MF'] }[me(w).line].filter(l => !P.lines.includes(l)); return { ch: [...near.map(l => [K.LINES[l], { do: ['learn', l], h: `You would rate ${Math.round(rating(w, l))} there today` }, 'Ten weeks. The first five are humbling.']), LEAVE] }; },
  main(w) { const P = w.pro; return { ch: [...P.lines.filter(l => l !== me(w).line).map(l => [K.LINES[l], { do: ['main', l], h: `You rate ${Math.round(rating(w, l))} there, and ${Math.round(rating(w))} now` }, 'A different number, and a different game.']), LEAVE] }; },
  jobs(w) { const r = rng(hash(w.seed, 'jobs', w.year)), far = farFrom(w, 'dublin'), L = JOBS.filter(j => j[0] !== w.pro.life.job), pool = [...L].sort(() => r.next() - 0.5), city = pool.find(j => j[4] === 'dublin'), home = pool.filter(j => j[4] !== 'dublin').slice(0, 2); return { ch: [...home, city].filter(Boolean).map(j => [w.pro.cty === 'DUB' ? j[1].replace(' in Dublin', '') : j[1], { do: ['job', j[0]], h: `${j[2]}${j[4] === 'dublin' && far ? `. ${HOURS[w.pro.cty]} hours each way to training` : ''}. ${weekly(j[4] === 'dublin' && !far ? { work: j[3].work } : j[3])}` }, 'You start on a Monday. You forget your lunch.']).concat(w.pro.life.k === 'work' ? [['Stay where you are', { none: 1 }, '']] : []) }; },
  after(w) {
    const P = w.pro, g = P.lc ?? 0.5, r = rng(hash(w.seed, 'offers')), word = g >= 0.72 ? 'You did very well. There is a photograph of you holding the page.' : g >= 0.45 ? 'You did well enough. {mum} rings everyone she knows.' : 'It is not what you hoped for. {mum} says that it does not matter, and she nearly means it.';
    const L = COLLEGES.map((c, i) => ({ c, i, far: farFrom(w, c[3]) })), ok = L.filter(x => g >= 0.45 || x.c[2] <= 1), near = ok.filter(x => !x.far).sort((a, b) => b.c[2] - a.c[2])[0], big = ok.filter(x => x !== near).sort((a, b) => b.c[2] + r.next() * 2 - a.c[2] - r.next() * 2)[0];
    const col = x => [`${x.c[0]}`, { do: ['college', x.i], h: `${x.far ? `${x.c[3]}, away from home all week` : `${x.c[3]}, close to home`}. ${x.c[2] >= 3 ? 'Strong in the Sigerson Cup' : x.c[2] >= 1 ? 'A decent Sigerson team' : 'A small college, where you would play every game'}` }, x.far ? 'Your whole life fits in the back of the car, with room for the football.' : 'You can still be home for your dinner.'];
    return { x: `The results are out. ${word}`, ch: [near, big].filter(Boolean).map(col).concat([['An apprenticeship', { do: ['trade'], h: `Strong arms and tired legs. ${weekly(WORK.trade.st)}` }, 'You are given a hard hat, and the worst job on the site.'], ['Stay and work at home', { do: ['farm'], h: `Close to the club, and close to the house. ${weekly(WORK.farm.st)}` }, '{dad} says nothing. He just hands you the keys.']]) };
  },
  trial(w) { const g = standing(w).gap, at = d => r1(clamp(0.55 + g * 0.1 + d, 0.08, 0.8) * 100) / 100, call = { do: ['callup'] }; return { ch: [
    ['Play the way you always play', { ...call, p: at(0.05), bad: { mgr: 3 } }, 'Nothing fancy, and nothing wrong. He finds you at the van afterwards.', 'You did nothing wrong. So did eleven others. "Keep at it," he says, and he means it.'],
    ['Take on every man you meet', { ...call, p: at(-0.08), name: 5, bad: { name: 2, form: -0.6 } }, 'Three of them will not forget you. Neither will he.', 'You lose it four times in the first ten minutes. The fifth time, nobody passes to you.'],
    ['Do the running that nobody else wants', { mgr: 9, body: -5 }, 'No call this time. But he asks somebody your name, and writes it down.']] }; },
  warned(w) { const k = w.pro.life.k; return k === 'school' || k === 'college' ? { t: k === 'school' ? 'A letter home' : 'A letter from the college', x: k === 'school' ? 'The principal has written home. There are two pages, and the word "football" is on both of them.' : 'You have missed most of the term. The letter says "at risk", and it is not talking about your hamstring.', ch: [['A month of nothing but books', { work: 24, miss: 1, mgr: -3 }, 'You find out where the library is.'], ['Get {pal} to explain it all in one night', { p: 0.5, work: 14, bad: { work: 4, fam: -5 } }, 'He is a very good teacher. Nobody is more surprised than he is.', '{pal} does not understand it either.'], ['Put the letter in the fire', { fam: -9, work: 6, form: 0.4 }, 'It burns well. There is a second one on Friday.']] }
    : { t: 'A word from {boss}', x: '"This cannot go on," says {boss}. You have used all of your holidays, and it is only May.', ch: [['Give work your full attention for a while', { work: 24, mgr: -5, body: -3 }, 'You are first in and last out. People ask if you are all right.'], ['Look for something that suits football better', { next: 'graduate', fam: -2 }, 'You hand in your notice, and feel two stone lighter.'], ['Promise to do better', { p: 0.5, work: 14, bad: { work: 4, do: ['job', 'bank'] } }, '{boss} believes you, and you mean it.', '{boss} has heard it before. You have a new job by the end of the month, and a longer CV.']] }; },
};
const weekly = st => { const n = { body: 'Body', work: 'Work', fam: 'Family', club: 'Club', name: 'Name' }; const L = Object.entries(st).filter(([, v]) => v).map(([k, v]) => `${n[k]} ${v > 0 ? '+' : '−'}${Math.abs(v)}`); return L.length ? `Each week: ${L.join(', ')}` : ''; };
export function moves(w) { const P = w.pro, c = ctx(w); return MOVES.map(m => { const off = m.off(c); if (off === null) return null; const wait = P.acts[m.id] != null ? P.acts[m.id] + m.cool - P.wks : 0; return { id: m.id, g: m.g, n: m.n, d: m.d, why: off || (P.gone ? 'You are away' : P.moved === P.wks ? 'You have made your move this week' : wait > 0 ? (m.cool > 100 ? 'Already done' : `Again in ${wait} week${wait === 1 ? '' : 's'}`) : '') }; }).filter(Boolean); }
export function startMove(w, id) { const m = moves(w).find(x => x.id === id); if (!m || m.why) return false; ask(w, id, true); return true; }
const DOES = {
  learn(w, [l]) { w.pro.learn = { l, n: 10 }; return ''; },
  main(w, [l]) { me(w).line = l; const P = w.pro; P.lines = [l, ...P.lines.filter(x => x !== l)]; log(w, `Moved to the ${K.LINES[l].toLowerCase()}.`); sync(w); return ''; },
  advice(w) { const P = w.pro, p = me(w), [a] = Object.entries(WEIGHTS[p.line]).map(([k, v]) => [k, v * (99 - P.at[k])]).sort((x, y) => y[1] - x[1])[0]; P.at[a] = Math.min(P.cap[a], P.at[a] + 0.6); return `"Your ${attrName(a).toLowerCase()}. Get that right and we are talking."`; },
  chance(w) { w.pro.f.chance = w.year; return ''; }, callup(w) { joinPanel(w); return ''; },
  leaving(w, [d]) { const r = dice(w, 'lc'); w.pro.lc = clamp(w.pro.st.work / 100 + d + r.normal(0, 0.1), 0, 1); return 'The results come in August.'; },
  exam(w, [d]) { const P = w.pro, p = clamp(0.3 + P.st.work * 0.009 + d, 0.05, 0.98); if (dice(w, 'exam').chance(p)) { bump(w, { work: 6 }); return 'You pass.'; } P.later.push({ id: 'repeats', n: 5 }); return 'You fail two of them. There are repeats in August.'; },
  college(w, [i]) { w.pro.life = { k: 'college', coll: i, year: 1 }; bump(w, { work: 50 - w.pro.st.work }); log(w, `Started in ${COLLEGES[i][0]}.`); return ''; },
  trade(w) { w.pro.life = { k: 'trade', n: 3 }; log(w, 'Started an apprenticeship.'); return ''; }, farm(w) { w.pro.life = { k: 'farm' }; log(w, 'Stayed at home to work on the farm.'); return ''; },
  job(w, [id]) { const j = JOBS.find(x => x[0] === id); w.pro.life = { k: 'work', job: id }; w.pro.st.work = Math.max(55, w.pro.st.work); log(w, `New job: ${j[1].toLowerCase()}.`); return ''; }, leave(w) { w.pro.life = { k: 'work', job: 'bank' }; log(w, 'Left college early.'); w.pro.q.push({ k: 'event', id: 'graduate', v: {} }); return ''; },
  summer(w) { w.pro.gone = { n: Math.max(4, 28 - w.wk), where: 'Boston for the summer' }; return ''; },
  abroad(w, [where]) { const P = w.pro; P.f.abroad = w.year; P.gone = { n: 47, where }; offPanel(w); log(w, `Spent a year in ${where}.`); return ''; },
  aussie(w) { const P = w.pro; P.f.abroad = w.year; P.gone = { n: 98, where: 'Melbourne', pro: 1 }; offPanel(w); P.life = { k: 'work', job: 'coach' }; return ''; },
  quit(w) { const P = w.pro; P.away = w.year; offPanel(w); return ''; },
  return(w) { const P = w.pro; delete P.away; return invited(w) ? (joinPanel(w), '"Tuesday, half past seven," says the voice. "Do not be late."') : 'He is polite about it. There is no place for you at the moment, but he will keep an eye out.'; },
  retire(w) { w.pro.done = 'You chose the moment yourself.'; return ''; },
};
export function choose(w, i) {
  const P = w.pro, x = P.q[0], e = eventOf(x.id, w), [label, eff, good, badT] = e.ch[i]; if (eff.none) { P.q.shift(); return null; }
  const r = dice(w, 'pick'), ok = r.chance(K.oddsOf(w, eff)), use = ok || !eff.bad ? eff : K.lost(eff); P.q.shift(); P.seen[e.id] = w.year; if (e.g) { P.acts[e.id] = P.wks; P.moved = P.wks; }
  const said = fill(w, ok ? good : badT || good, x.v), ch = K.effect(w, use); if (use.later) P.later.push({ id: use.later[0], n: use.later[1] }); if (use.next) ask(w, use.next, true); if (use.log) log(w, use.log);
  const note = use.do ? DOES[use.do[0]](w, use.do.slice(1)) : ''; sync(w); return { t: fill(w, e.t, x.v), pick: fill(w, label, x.v), txt: note ? `${said} ${note}` : said, ch, ok };
}
export function answerAfter(w, i) { const x = w.pro.q.shift(), a = AFTER[x.id][1][i]; return { pick: a[0], ch: K.effect(w, a[1]) }; }

// ---------- the county panel ----------
const depthOf = w => { const p = me(w), L = w.teams[w.pro.cty].players.map(id => w.players[id]).filter(q => q && q.id !== ME && w.pro.lines.includes(q.line)).map(q => ratingFor(q)).sort((a, b) => b - a), at = Math.min(L.length - 1, { GK: 1, FB: 5, HB: 5, MF: 3, HF: 6, FF: 6 }[p.line] - 1 + (w.pro.lines.length > 1 ? 3 : 0)); return L[at] ?? 40; };
// How near you are to the county panel, or to losing your place on it. The call, the trial, the warning and the card on your week all read this.
export function standing(w) {
  const p = me(w), P = w.pro, r = rating(w), mgr = (P.st.mgr - 50) * 0.06, name = (P.st.name - 15) * 0.05, more = sum(w, 'sel') + (P.panel && P.f.captain ? 3 : 0), need = depthOf(w) + (P.panel ? -C.call.keep : C.call.up + (C.call.young[Math.max(18, p.age)] || 0));
  return { rating: r, mgr, name, more, score: r + mgr + name + more, need, gap: r + mgr + name + more - need, old: p.age >= 18 };
}
export const invited = w => { const p = me(w), P = w.pro; return p.age >= 18 && !P.away && !P.gone && !(p.inj > 12) && standing(w).gap >= 0; };
function joinPanel(w) { const P = w.pro; P.panel = true; me(w).cty = P.cty; P.kn = mgrName(w); say(w, `${P.kn} rings. You are on the ${w.teams[P.cty].name} senior panel.`, 'big'); if (!P.f.first) { P.f.first = w.year; log(w, `Called up to the ${w.teams[P.cty].name} senior panel.`); } bump(w, { fam: 5, name: 4 }); }
function offPanel(w) { w.pro.panel = false; delete w.pro.f.captain; }
function panelTalk(w, final) { const P = w.pro; if (P.gone || P.away) return; if (!P.panel) { if (invited(w)) joinPanel(w); else if (me(w).age >= 18 && !me(w).inj && standing(w).gap >= -C.call.trial && P.f.trial !== w.year) { P.f.trial = w.year; ask(w, 'trial'); } return; } if (final && standing(w).gap < 0) { offPanel(w); say(w, `${P.kn} rings. You are not on the panel for next year.`, 'big'); log(w, 'Dropped from the county panel.'); bump(w, { name: -3 }); } }

// ---------- the week moves on ----------
export function endWeek(w) {
  const P = w.pro, p = me(w); for (const g of games(w)) if (g.x) without(w, g);
  if (P.miss > 0) P.miss--; P.wks++; const champ0 = w.comps.SFC.champ, gone = P.gone;
  if (w.wk <= 30) { const had = p.inj, cond = p.cond; RV.hold(w); week(w); RV.hold(w); p.inj = Math.max(0, had - 1); if (!P.panel) p.cond = Math.min(100, Math.max(cond, p.cond)); if (!champ0 && w.comps.SFC.champ) say(w, `${w.teams[w.comps.SFC.champ].name} are All-Ireland champions.`); } else { w.wk++; weekTick(w); }
  if (P.ban && !games(w, w.wk - 1).length) { if (P.banT) { delete P.ban; delete P.banT; } else P.banT = 1; }
  train(w);
  if (p.inj === 0 && P.hurt) { say(w, `You are fit again after the ${P.hurt.toLowerCase()} injury.`); delete P.hurt; }
  if (P.learn && --P.learn.n <= 0) { P.lines.push(P.learn.l); say(w, `You can now play in the ${K.LINES[P.learn.l].toLowerCase()} as well.`); log(w, `Learned to play in the ${K.LINES[P.learn.l].toLowerCase()}.`); delete P.learn; }
  if (P.gone && --P.gone.n <= 0) { delete P.gone; say(w, `You are home from ${gone.where}.`, 'big'); p.form = 0; if (gone.n > 40 || gone.pro) panelTalk(w); if (P.life.k === 'work' && !gone.pro && !/summer/.test(gone.where)) ask(w, 'graduate'); }
  if (P.kn !== mgrName(w) && P.panel) { P.kn = mgrName(w); P.st.mgr = 48; delete P.f.captain; say(w, `${P.kn} is the new ${w.teams[P.cty].name} manager.`); ask(w, 'newmanager'); }
  dates(w); if (!P.q.length) deal(w); if (P.st.work < 22 && !P.gone && !(P.warn > P.wks)) { P.warn = P.wks + 20; ask(w, 'warned'); }
  if (w.wk > 52) seasonOver(w);
}
// The fixed points of an ordinary year.
function dates(w) {
  const P = w.pro, k = P.life.k, a = me(w).age; if (P.gone) return;
  if (w.wk === 4 && P.goal?.y !== w.year) ask(w, 'goal');
  if (k === 'school' && a === 17 && w.wk === 20) ask(w, 'leaving'); if (k === 'school' && a === 17 && w.wk === 31) ask(w, 'results');
  if (k === 'college') { if (w.wk === 17) ask(w, 'collexam'); if (w.wk === 32) { if (P.life.year >= 4) { ask(w, 'graduate'); log(w, `Finished in ${COLLEGES[P.life.coll][0]}.`); } else P.life.year++; } }
  if (k === 'trade' && w.wk === 32 && --P.life.n <= 0) { P.life = { k: 'work', job: 'trade' }; log(w, 'Finished the apprenticeship, and bought a van.'); say(w, 'You are a qualified tradesman, with your own van.'); }
  if (w.wk === 11) panelTalk(w); if (w.wk === C.call.warn && P.panel && !P.gone && standing(w).gap < 0) ask(w, 'onedge'); if (w.wk === 46) panelTalk(w, true);
  if (w.wk === 44) allStars(w); if (a >= 32 && w.wk === 41 && P.f.playon !== w.year) ask(w, 'hangup');
}

// ---------- honours ----------
// The team of the year: the best of the summer in each line. A game estimate from ability, games, scores and how far a county went; you add your marks.
export function starScores(w) {
  const P = w.pro, run = {}; for (const id in w.teams) run[id] = champWins(w, id) * 1.3 + (w.comps.SFC.champ === id ? 3 : 0) + (w.comps.SFC.teams.includes(id) ? 1 : -3);
  const all = Object.values(w.teams).flatMap(t => t.players.map(id => w.players[id])).filter(p => p && p.sc.apps >= 6).map(p => ({ p, v: ratingFor(p) + run[p.cty] + (p.sc.g * 3 + p.sc.p) * 0.055 + rng(hash(w.seed, 'star', w.year, p.id)).normal(0, 2.5) }));
  const S = P.sea; if (S.g >= 6) all.push({ p: me(w), v: rating(w) + run[P.cty] + (S.sm / S.g - 6.4) * 7 + (me(w).sc.g * 3 + me(w).sc.p) * 0.03 }); return all.sort((a, b) => b.v - a.v);
}
function allStars(w) {
  const P = w.pro, L = starScores(w), out = Object.entries({ GK: 1, FB: 3, HB: 3, MF: 2, HF: 3, FF: 3 }).flatMap(([l, n]) => L.filter(x => x.p.line === l).slice(0, n)), top = L[0]; P.night = { y: w.year, xv: out.map(x => [x.p.id, x.p.n, x.p.cty, x.p.line]), foty: [top.p.id, top.p.n, top.p.cty] };
  if (out.some(x => x.p.id === ME)) { P.stars++; P.aw.push({ y: w.year, t: 'All-Star', k: 'star' }); log(w, P.stars > 1 ? `All-Star number ${P.stars}.` : 'Won an All-Star.'); K.addXp(w, C.xp.star); bump(w, { name: 12, fam: 6, club: 6 }); }
  if (top.p.id === ME) { P.foty++; P.aw.push({ y: w.year, t: 'Footballer of the Year', k: 'foty' }); log(w, 'Footballer of the Year.'); bump(w, { name: 15 }); }
  if (P.sea.g > 0) P.q.push({ k: 'night' }); else say(w, `${top.p.n} of ${w.teams[top.p.cty].name} is Footballer of the Year.`);
}
// A goal for the season, picked in February: safe, solid or bold.
const GOAL = { all: 'games', sg: 'county senior games', sc: 'points scored', mk: 'average mark' };
BUILD.goal = w => {
  const P = w.pro, p = me(w), S = P.rows[0] || {}, all = P.panel ? 16 : p.age <= 19 ? 9 : 5, fw = ['MF', 'HF', 'FF'].includes(p.line), pts = Math.max(6, Math.round((S.n ? (S.gl * 3 + S.pt) / S.n : { FF: 2.6, HF: 2, MF: 1.1 }[p.line] || 0.4) * all * 0.95)), mk = r1(Math.max(6.5, Math.min(7.6, (S.avg || 6.4) + 0.3)));
  const L = [['all', all, `Play ${all} games of any kind`, 0], fw ? ['sc', pts, `Score ${pts} points in all`, 1] : ['mk', mk, `Average ${mk} out of ten`, 1], P.panel ? ['star', 1, 'Win an All-Star', 2] : p.age >= 18 ? ['sg', 1, 'Play for the county seniors', 2] : ['won', 1, 'Win a title of any kind', 2]];
  return { t: 'What do you want from this year?', x: 'You write it on the inside of a wardrobe door, where nobody looks.', ch: L.map(([k, n, t, tier]) => [t, { do: ['goal', { k, n, t, tier }], h: `${C.xp.goal[tier]} experience if you get there. ${['The safe one', 'The solid one', 'The bold one'][tier]}` }, 'You close the wardrobe. Nobody knows except you and the coats.']) };
};
EVENTS.push({ id: 'goal', w: 0, t: '', x: '', build: 'goal', ch: [] });
DOES.goal = (w, [g]) => { w.pro.goal = { ...g, y: w.year }; return ''; };
export function goalNow(w) { const g = w.pro.goal, S = w.pro.sea; if (!g || g.y !== w.year) return null; const got = { all: S.g + S.cg + S.ug, sg: S.g, sc: S.gl * 3 + S.pt, mk: S.n ? r1(S.marks / S.n) : 0, star: w.pro.aw.filter(a => a.y === w.year && a.k === 'star').length, won: w.pro.aw.filter(a => a.y === w.year && !['star', 'foty'].includes(a.k)).length }[g.k]; return { ...g, got, done: got >= g.n && (g.k !== 'mk' || S.n >= 5) }; }

// ---------- the end of a season ----------
function seasonOver(w) {
  const P = w.pro, p = me(w), S = P.sea, name = w.teams[P.cty].name, t = w.teams[P.cty], hon = [];
  const give = (k, txt, need = S.g > 0) => { if (need) { honour(w, k, txt); hon.push(txt); } };
  if (w.comps.SFC.champ === P.cty) give('sfc', `All-Ireland champions with ${name}`, S.ch > 0); if (w.comps.TC.champ === P.cty) give('tc', `Won the Tailteann Cup with ${name}`, S.ch > 0); if (w.comps.PROV[t.prov]?.champ === P.cty) give('prov', `${t.prov} champions with ${name}`, S.ch > 0);
  const lf = w.fx.find(f => f.comp === 'NFL' && f.stage === 'F' && f.res?.win === P.cty); if (lf) give('nfl', `Won Division ${lf.grp.slice(1)} of the league with ${name}`, S.lg > 0);
  const avg = S.n ? r1(S.marks / S.n) : null, G = K.gains(w, 'season'), goal = goalNow(w); let gx = 0; if (goal?.done) { gx = K.addXp(w, C.xp.goal[goal.tier]); say(w, `Season goal met: ${goal.t.toLowerCase()}.`); }
  const duel = RV.season(w); if (duel?.ok) K.addXp(w, C.rival.season);
  const top = Object.entries(G.d).sort((a, b) => b[1] - a[1]).filter(x => x[1] > 0.4).slice(0, 4), row = { y: w.year, a: p.age, g: S.g, cg: S.cg, ug: S.ug, gl: S.gl, pt: S.pt, n: S.n, avg, rt: Math.round(rating(w)), team: P.panel ? 'panel' : '' };
  P.rows.unshift(row); P.review = { ...row, calls: S.calls, top, up: G.rt, hon: P.aw.filter(a => a.y === w.year).map(a => a.t), goal: goal && { t: goal.t, got: goal.got, done: goal.done, xp: gx }, duel, legacy: legacy(w), sfc: w.comps.SFC.champ, runs: S.runs }; P.stage = 'post'; P.q.push({ k: 'review' });
}
export function newSeason(w) {
  const P = w.pro, p = me(w); fade(w); RV.out(w); delete w.players[ME]; advanceYear(w); w.players[ME] = p; p.age++; p.inj = Math.max(0, p.inj - 3); p.cond = 100; p.form = 0; p.sc = { g: 0, p: 0, t: 0, apps: 0 };
  P.st.body = Math.min(100, P.st.body + 18); P.stage = 'play'; delete P.ban; delete P.banT; delete P.review; if (p.age <= 19) { p.kg = Math.min(P.build[1], p.kg + 3); }
  RV.grow(w); RV.back(w); freshSeason(w); T.newCalendar(w); names(w); panelTalk(w); if (p.age === 18) say(w, 'You are old enough for the county senior panel now.'); sync(w); if (mustStop(w)) P.done = mustStop(w);
}
// New faces on your county's panel are people you played under-age with.
function names(w) { const taken = new Set(Object.values(w.players).map(p => p.n)); for (const id of w.teams[w.pro.cty].players) { const p = w.players[id]; if (!p?.gen || p.nm || p.age > 20) continue; p.nm = 1; const L = [18, 19, 20].flatMap(() => T.panelOf(w, 'u20')).filter(q => q.age === p.age && !taken.has(q.n)).sort((a, b) => ratingFor(b) - ratingFor(a)); if (L[0]) { p.n = L[0].n; taken.add(p.n); } } }
function fade(w) { const P = w.pro, a = me(w).age, F = C.fade, n = a - F.from; if (n < 0) return; for (const k of ATTRS) { const d = (F[k] || F.rest) * (0.5 + n * 0.28); P.cap[k] = Math.max(20, P.cap[k] - d); P.at[k] = Math.min(P.at[k], P.cap[k]); } sync(w); }
export const mustStop = w => (me(w).age >= 40 ? 'Forty. The body has made the decision for you.' : '');

// ---------- the whole career ----------
export function legacy(w) {
  const P = w.pro, L = C.legacy, t = P.titles, n = k => t[k] || 0;
  const parts = [['All-Irelands', n('sfc') * L.sfc], ['Provincial titles', n('prov') * L.prov], ['Tailteann and league titles', n('tc') * L.tc + n('nfl') * L.nfl], ['Club titles', n('aiclub') * L.aicl + n('pclub') * L.pclub + n('club') * L.club], ['Under-age and college', n('aiu20') * L.u20 + n('u20') * L.pu20 + n('aiminor') * L.minor + n('minor') * L.pminor + n('sig') * L.sig + n('school') * L.school + n('clubminor') * 3], ['All-Stars', P.stars * L.star + P.foty * L.foty], ['Games', P.tot.ch * L.cap + P.tot.lg * L.league + P.tot.cg * L.clubg], ['Scores', (P.tot.gl * 3 + P.tot.pt) * L.pts], ['Captaincy', P.log.some(x => x.t.includes('captain of the county')) ? L.captain : 0]].map(([a, v]) => [a, Math.round(v)]);
  const v = parts.reduce((s, x) => s + x[1], 0), i = C.tiers.findLastIndex(x => v >= x[0]); return { v, tier: C.tiers[i][1], next: C.tiers[i + 1] || null, parts: parts.filter(x => x[1]) };
}
export function finish(w, why) {
  const P = w.pro, p = me(w), L = legacy(w); P.stage = 'done'; P.q = []; P.end = { why, y: w.year, a: p.age, ...L, peak: Math.max(...P.rows.map(r => r.rt), Math.round(rating(w))) };
  const best = ATTRS.filter(a => a !== 'keep' || p.line === 'GK').map(a => [a, P.cap[a]]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]), low = ATTRS.filter(a => a !== 'keep').map(a => [a, P.cap[a]]).sort((a, b) => a[1] - b[1])[0][0];
  return { id: w.seed, name: p.n, line: `${L.tier}. ${w.teams[P.cty].name}, ${P.tot.g} county games.`, up: { [best[0]]: 8, [best[1]]: 5, [best[2]]: 3, [low]: -3 }, body: [Math.round((P.build[0] - 181) / 2), 2], tier: L.tier, v: L.v };
}

// ---------- jumping ahead ----------
// [id, name, what it means]. Only the ones still ahead of you.
export function simPoints(w) { const P = w.pro, L = [['next', 'To the next life choice', 'Plays your games for you until something is asked']]; if (P.cal.some(x => !x.res && ['SF', 'F'].includes(x.st)) || P.panel) L.push(['big', 'To the next big game', 'A semi-final, a final or a county championship game']); if (!P.panel && me(w).age >= 18) L.push(['call', 'Until the county calls', 'Stops if you make the senior panel']); if (me(w).inj) L.push(['fit', 'Until I am fit', 'Stops the week you can play']); L.push(['club', 'To the club championship', 'Late July']); L.push(['end', 'To the end of the season', 'Stops only for the biggest choices']); return L.filter(x => !(x[0] === 'club' && (w.wk >= 28 || P.gone || me(w).age < 17))); }
const MAJOR = new Set(['leaving', 'results', 'graduate', 'cruciate', 'aussie', 'captaincounty', 'hangup', 'warned', 'goal']);
export const major = id => MAJOR.has(id);
export const simStop = (w, to) => { const P = w.pro, g = nextGame(w); return w.pro.stage !== 'play' || (to === 'big' && !!g && X.bigGame(g) && ['start', 'bench'].includes(X.selection(w, g).role)) || (to === 'call' && P.panel) || (to === 'fit' && !me(w).inj) || (to === 'club' && w.wk >= 28); };
// One step of the calendar without playing anything yourself.
export function autoWeek(w) { for (let g, k = 0; (g = nextGame(w)) && k < 5; k++) { const sel = X.selection(w, g); if (sel.role === 'out') { if (g.x) without(w, g); else break; } else endMatch(w, X.runOut(w, X.startMatch(w, g, sel))); } w.pro.q = w.pro.q.filter(x => x.k !== 'after'); endWeek(w); }

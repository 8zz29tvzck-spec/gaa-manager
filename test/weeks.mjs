// Tired legs, training, club games, the board's review, scouting that can be wrong, rivals who adjust, half-time and the call-up limit.
import { buildWorld, squadOf, advanceYear } from '../world.js'; import { week, isSeasonOver, newMatch, userFixture, halfTimeTalk, TALKS, sideFor } from '../loop.js';
import { runTo, step, summary, total } from '../engine.js'; import { status, outOf, champWins } from '../season.js'; import { pack, unpack } from '../save.js';
import * as UNI from '../universe.js'; import * as VO from '../voices.js'; import * as MV from '../moves.js'; import * as TR from '../training.js'; import * as BD from '../board.js'; import * as LD from '../leaders.js'; import * as PB from '../playbook.js'; import * as DG from '../delegate.js';
const ok = (c, t) => { if (!c) throw new Error(t); }, bad = t => /undefined|NaN|\[object|null/.test(t), DESK = LD.DESK;
const start = (s, id = 'MEA') => { const W = buildWorld(s, id); UNI.initUniverse(W, 'real'); VO.begin(W, { n: 'T', past: 'club' }); MV.winterMoves(W); return W; };
const toEnd = W => { let g = 0; while (!isSeasonOver(W) && g++ < 60) week(W); };

// Tired legs lose matches.
{ let fresh = 0, tired = 0; const W = start('legs'); W.wk = 1; const f = userFixture(W), us = f.h === W.user ? 0 : 1;
  for (let i = 0; i < 300; i++) for (const c of [100, 45]) { squadOf(W, W.user).forEach(p => { p.cond = c; }); W.seed = 'legs' + i; const m = runTo(newMatch(W, f)), d = total(m.s[us].sc) - total(m.s[1 - us].sc); if (c === 100) fresh += d; else tired += d; }
  ok(fresh / 300 > tired / 300 + 1, `legs do not matter: ${fresh / 300} v ${tired / 300}`); console.log('margin fresh', (fresh / 300).toFixed(1), 'tired', (tired / 300).toFixed(1)); }
// Training does what it says, and stays inside the limits.
{ const go = k => { const W = start('train'); TR.setPlan(W, k); squadOf(W, W.user).forEach(p => { p.cond = 60; }); const s0 = squadOf(W, W.user).reduce((s, p) => s + p.a.pass + p.a.pace, 0); for (let i = 0; i < 8; i++) { W.wk = i; TR.trainWeek(W); } return { c: TR.legsOf(W, W.user), b: TR.ensure(W).base, a: squadOf(W, W.user).reduce((s, p) => s + p.a.pass + p.a.pace, 0) - s0, W }; };
  const rest = go('rest'), run = go('run'), kids = go('kids'); ok(rest.c > 95 && run.c <= 60 && run.b > 0.9 && TR.matchLoad(run.W) < 0.8 && kids.a > 0 && rest.a === 0, 'training'); ok(TR.learn(kids.W) < 1, 'learning'); }
// Whole seasons: the label, club games, the notebook, the review and the job on the line.
let reviews = 0, won = 0, lost = 0, joined = 0; const answers = new Set();
for (let i = 0; i < 14; i++) {
  let W = start('yr' + i, ['LEI', 'MEA', 'WIC', 'DUB', 'CLA', 'CAV', 'DOW'][i % 7]); if (i % 2) DG.set(W, 'train', 1); let g = 0, watched = 0;
  while (!isSeasonOver(W) && g++ < 60) {
    if (i < 10 && W.wk === 10) W.board.conf = 30;
    week(W); if (W.wk === 12) W = unpack(pack(W));
    const b = DESK.waiting(W).find(d => d.type === 'board');
    if (b) { reviews++; ok(DG.big(b) && !DG.dutyOf(b) && !bad(b.t + b.x), 'the board is yours to answer'); const c = i % 3, say = DESK.answer(W, b.id, c); ok(!bad(say), say); answers.add(c); if (!c) ok(W.board.ult && BD.ultLine(W), 'ultimatum'); }
    const out = outOf(W, W.user, 'SFC') || outOf(W, W.user, 'TC'); ok(!out || !W.fx.some(f => !f.res && (f.h === W.user || f.a === W.user)), 'out with a game to play'); ok(!out || !status(W, W.user).some(s => s.text.startsWith('In the')), 'label');
    while (TR.canWatch(W)) { const n = TR.ensure(W).watch, k = n.findIndex(w => w.seen < 3), say = TR.watch(W, n.length > 1 && k >= 0 ? k : TR.full(W) ? 0 : null); if (!say) break; watched++; ok(!bad(say), say); }
  }
  const u = W.board.ult, w = champWins(W, W.user), e = VO.endSeason(W); if (u) { ok(e.sacked === w < u.n, 'job on the line'); e.sacked ? lost++ : won++; } ok(!W.board.ult, 'cleared');
  const names = TR.ensure(W).watch.map(x => x.p.id), had = names.map(id => W.players[id]); ok(had.every(p => !p), 'not in the world until winter'); advanceYear(W); MV.winterMoves(W);
  ok(names.every(id => W.players[id] && !W.players[id].cty && W.mv.free.some(f => f.pid === id)) && !TR.ensure(W).watch.length, 'notebook reaches the winter'); if (watched && names.length) { ok(MV.approach(W, names[0]), 'can be rung'); joined++; }
}
ok(reviews >= 8 && answers.size === 3 && joined > 3, `reviews ${reviews} answers ${answers.size} rung ${joined}`);
// Scouting is right as often as it says.
{ const real = { style: 'def', kickout: 'long', press: 'push', range: 'low' }; for (const [full, a] of [[false, 10], [true, 10], [true, 18]]) { let n = 0; for (let i = 0; i < 4000; i++) if (PB.scoutRead('s' + i, real, full, a).kickout === 'long') n++; ok(Math.abs(n / 4000 - PB.sure(full, a)) < 0.03, `scouting ${n / 4000} v ${PB.sure(full, a)}`); } }
// Rivals come ready for a habit, and leave you alone without one.
{ const W = start('habit'); W.wk = 1; const f = userFixture(W), opp = f.h === W.user ? f.a : f.h; let ready = 0, before = 0; W.tactics[W.user].kickout = 'short';
  for (let i = 0; i < 200; i++) { W.seed = 'h' + i; W.pb = null; if (sideFor(W, opp, f).tactics.press === 'push') before++; for (let k = 0; k < 3; k++) PB.rehearse(W, true); if (sideFor(W, opp, f).tactics.press === 'push') ready++; }
  ok(PB.habitText(W).length === 1 && ready > before + 30, `habits ${before} ${ready}`); }
// Half-time: talks land the same way each time, replay exactly, and rivals sometimes change something.
{ let shifts = 0; for (let i = 0; i < 40; i++) { const W = start('ht' + i); W.wk = 1; W.tactics[W.user] = { ...W.tactics[W.user], style: 'def', kickout: 'short', press: 'push' }; const f = userFixture(W), us = f.h === W.user ? 0 : 1, m = newMatch(W, f); while (!m.ev.some(e => e.type === 'ht')) step(m);
    const k = Object.keys(TALKS)[i % 3], t = halfTimeTalk(W, m, us, k); ok(!bad(t.say) && t.v > 0.98 && t.v < 1.03 && t.v === halfTimeTalk(W, m, us, k).v, 'talk'); m.inputs.push({ tick: m.tick, side: us, kind: 'talk', v: t.v }); runTo(m); ok(m.s[us].talk === t.v, 'talk applied'); shifts += m.ev.filter(e => e.type === 'shift').length; ok(!m.ev.some(e => e.type === 'shift' && e.side === us), 'never yours');
    const a = summary(m), b = summary(runTo(newMatch(W, f, a.inputs))); ok(JSON.stringify([a.h, a.a]) === JSON.stringify([b.h, b.a]), 'replay'); } ok(shifts > 5 && shifts < 35, `shifts ${shifts}`); }
// Four under-20s a season.
{ const W = start('cu'); let n = 0; for (let i = 0; i < 12; i++) { W.mv.ev = 2; if (MV.callUp(W)) n++; const l = squadOf(W, W.user).at(-1); if (W.teams[W.user].players.length > 33) MV.cut(W, l.id); } ok(n === MV.CALLUPS, `called up ${n}`); }
console.log(`weeks OK, ${reviews} reviews, job on the line kept ${won} lost ${lost}`);

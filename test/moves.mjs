// Player movement (stage 2): panels stay healthy with and without attention, effort pays, promises bite, and the March deadline holds.
import { buildWorld, advanceYear, squadOf, teamRating } from '../world.js'; import { week, isSeasonOver } from '../loop.js'; import { pack, unpack } from '../save.js';
import * as UNI from '../universe.js'; import * as VO from '../voices.js'; import * as MV from '../moves.js';
const ok = (c, m) => { if (!c) throw new Error(m); }; const S = { idle: [0, 0, 0, 0], busy: [0, 0, 0, 0] }; const rt = { idle: [], busy: [] }; let asks = 0, broke = 0, kept = 0;
for (const mode of ['idle', 'busy']) for (let i = 0; i < 8; i++) {
  let W = buildWorld('mv' + i, ['GAL', 'WIC', 'KER', 'SLI', 'DOW', 'COR', 'LIM', 'LOU'][i]); UNI.initUniverse(W, 'real'); VO.begin(W, { past: 'club' }); MV.winterMoves(W); const r0 = teamRating(W, W.user);
  for (let y = 0; y < 3; y++) {
    let g = 0; while (!isSeasonOver(W) && g++ < 60) {
      if (mode === 'busy') { const M = W.mv; if (MV.canJoin(W)) { const f = M.free.filter(x => W.players[x.pid] && !MV.talkOf(W, x.pid)).sort((a, b) => W.players[b.pid].pot - W.players[a.pid].pot)[0]; if (f && M.talks.length < 4) MV.approach(W, f.pid); }
        for (const t of M.talks.slice().sort((a, b) => a.n - b.n)) { if (!t.used.length) MV.talk(W, t.id, 'listen'); else MV.talk(W, t.id, MV.topWant(W.players[t.pid])); if (t.ask) { asks++; MV.answerAsk(W, t.id, (i + y) % 3); } else if (!t.pr && t.n <= 1) MV.promise(W, t.id, 'nights'); ok(!/undefined|NaN/.test(t.h.join() + MV.rivalsIn(W, t).join()), 'text ' + t.h[0]); } }
      const before = new Map(W.mv.talks.map(t => [t.id, t])); const wk = W.wk; week(W);
      for (const n of W.news.filter(n => n.wk === W.wk && n.kind === 'move' && n.y === W.year)) { if (/did not get them/.test(n.text)) broke++; if (/he got them/.test(n.text)) kept++; }
      for (const [id, t] of before) if (!W.mv.talks.some(x => x.id === id)) { const here = W.players[t.pid]?.cty === W.user, k = t.kind === 'stay' ? 0 : 2; S[mode][k]++; if (here) S[mode][k + 1]++; if (t.kind === 'join' && here) ok(wk <= MV.CLOSE, 'joined after 31 March'); }
      const sq = squadOf(W, W.user); ok(sq.every(Boolean) && sq.length >= 24 && sq.length <= MV.CAP, 'panel size ' + sq.length); if (W.wk === 6) { const n = JSON.stringify(W.mv); W = unpack(pack(W)); ok(JSON.stringify(W.mv) === n, 'talks survive a save'); }
      const seen = new Set(); for (const t of Object.values(W.teams)) for (const id of t.players) { ok(!seen.has(id) && W.players[id]?.cty === t.id, 'player in two places'); seen.add(id); }
    }
    ok(!W.mv.talks.some(t => W.players[t.pid]?.real && ['code', 'travel', 'county'].includes(t.why)), 'real player cast wrongly'); VO.endSeason(W); MV.closeYear(W); advanceYear(W); MV.winterMoves(W);
  }
  rt[mode].push(teamRating(W, W.user) - r0);
}
const W = buildWorld('cut', 'CAV'); UNI.initUniverse(W, 'real'); VO.begin(W, {}); MV.winterMoves(W); const p = squadOf(W, 'CAV')[3]; ok(MV.cut(W, p.id, true) && !p.cty && !W.teams.CAV.sheet.xi.includes(p.id) && W.teams.CAV.sheet.xi.every(Boolean), 'cut'); ok(MV.callUp(W), 'call up');
const pc = (a, b) => `${a}/${b}`; for (const m in S) console.log(m, 'stayed', pc(S[m][1], S[m][0]), 'joined', pc(S[m][3], S[m][2]), 'rating change over 3 years', (rt[m].reduce((a, b) => a + b) / 8).toFixed(1)); console.log('asks', asks, 'promises kept', kept, 'broken', broke);
ok(S.busy[1] / S.busy[0] > S.idle[1] / S.idle[0] + 0.15, 'effort should pay'); console.log('moves OK');

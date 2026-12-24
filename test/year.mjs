// Targets, skills, awards, the record book and the season review: the chances shown are honest, the numbers add up, the year closes once, and old saves still load.
import { buildWorld, advanceYear, squadOf } from '../world.js'; import * as L from '../loop.js'; import * as U from '../universe.js'; import * as VO from '../voices.js'; import * as TG from '../targets.js'; import * as CO from '../coach.js'; import * as AW from '../awards.js'; import * as BK from '../records.js'; import * as YB from '../yearbook.js'; import * as YU from '../yearui.js'; import { pack, unpack } from '../save.js'; import { champWins } from '../season.js';
const ok = (c, t) => { if (!c) throw new Error(t); }, clean = (s, t) => ok(!/NaN|undefined|null|\[object|Infinity/.test(s), `${t}: ${(s.match(/.{60}(NaN|undefined|null|\[object|Infinity).{40}/) || [s])[0]}`);
let shown = 0, got = 0, n = 0, kinds = new Set(), stars = 0, last = null; const tiers = [0, 0, 0];
for (const [i, c] of ['KER', 'WIC', 'MEA', 'LEI'].entries()) {
  const W = buildWorld('year' + i, c); U.initUniverse(W, 'open'); VO.begin(W, { n: 'T', past: 'club' }); let apps = {};
  for (let y = 0; y < 3; y++) {
    if (y === 1) { delete W.tg; delete W.aw; delete W.bk; delete W.uni.co; for (const p of Object.values(W.players)) for (const k of ['mn', 'mk', 'rp', 'cp', 'cb']) delete p.sc[k]; apps = {}; } // a save from before any of this
    TG.offerBig(W); if (!TG.running(W)) TG.offer(W); let g = 0;
    while (!L.isSeasonOver(W) && g++ < 60) {
      const o = TG.choices(W), b = TG.bigChoices(W);
      for (const x of [...(o || []), ...(b || [])]) { clean(x.text + TG.stake(x) + TG.odds(x), 'target'); kinds.add(x.k); if (x.p !== null) ok(x.p > 0.02 && x.p < 0.98, 'a chance worth taking ' + x.text + x.p); }
      if (o) { ok(o.every((x, j) => !j || x.t > o[j - 1].t), 'safe comes first'); if ((W.wk + y) % 4) TG.pick(W, (W.wk + i) % o.length); } if (b) TG.pickBig(W, b.length - 1);
      const run = TG.running(W), had = TG.tally(W).slice(), was = W.board.conf; if (g % 5 === 0) clean(YU.targetCard(W) + YU.ahead(W) + YU.raceSheet(W) + YU.youSheet(W) + YU.bookSheet(W) + YU.skillSheet(W), 'screens');
      L.week(W); if (TG.tally(W)[1] > had[1]) { const d = TG.done(W); ok(d.length, 'says how it went'); const m = run && d.find(x => x.text === run.text); if (m && run.p !== null) { shown += run.p; got += m.ok; n++; tiers[run.t]++; } }
      ok(W.board.conf >= 0 && W.board.conf <= 100 && Number.isFinite(was), 'board');
      if (CO.due(W) > 0) { const L3 = CO.offer(W); ok(L3.length === 3 && new Set(L3).size === 3, 'three skills'); ok(JSON.stringify(CO.offer(W)) === JSON.stringify(L3), 'the same three until you choose'); ok(!CO.learn(W, 'nothing') && CO.learn(W, L3[g % 3]), 'learn one'); } }
    ok(!TG.running(W) && !TG.bigRunning(W), 'targets are settled by the end'); VO.endSeason(W); const before = JSON.stringify(CO.state(W)); YB.close(W); const after = JSON.stringify(CO.state(W)), as = W.aw && JSON.stringify(W.aw); YB.close(W); ok(JSON.stringify(CO.state(W)) === after && JSON.stringify(W.aw) === as, 'the year closes once'); ok(before && W.aw.y === W.year, 'a night every year');
    ok(W.aw.xv.length === 15 && new Set(W.aw.xv.map(x => x[0])).size === 15, 'fifteen different men'); ok(W.aw.short.length === 3 && Math.abs(W.aw.short.reduce((s, x) => s + x[3], 0) - 100) <= 2, 'the vote adds up'); stars += W.aw.xv.filter(x => x[2] === c).length;
    for (let s = 0; s <= 8; s++) clean(YU.nightSheet(W, s), 'night ' + s); clean(YU.review(W) + YU.bookSheet(W) + YU.raceSheet(W) + YU.youSheet(W), 'review');
    const B = YB.book(W), mine = W.fx.filter(f => f.res && (f.h === c || f.a === c)); ok(B.w + B.d + B.l === mine.length && B.moments.length >= 2, 'the review counts every game'); ok(B.path.length === 0 || B.path.length === 7 && B.path[6] === B.pos || B.path[6] !== undefined, 'path');
    for (const p of squadOf(W, c)) { apps[p.id] = (apps[p.id] || 0) + p.sc.apps; ok(BK.forYou(W, p).g === apps[p.id], `games for you ${BK.forYou(W, p).g} ${apps[p.id]}`); }
    const f = W.fx.find(x => x.stage === 'F' && x.res && (x.h === c || x.a === c)); if (f) clean(YU.cupSheet(W, { ...f, res: { ...f.res, ps: f.res.ps || {} } }, 'Cup'), 'cup'); ok(champWins(W, c) >= 0, 'wins');
    last = unpack(pack(W)); ok(JSON.stringify(last.aw) === JSON.stringify(W.aw), 'saved'); const heard = advanceYear(W); ok(heard.every(t => typeof t === 'string'), 'winter news'); }
}
ok(n > 60 && Math.abs(shown - got) < 3 * Math.sqrt(n) * 0.5, `chances: shown ${(shown / n).toFixed(2)}, got ${(got / n).toFixed(2)} of ${n}`); ok(kinds.size >= 9, 'a mix of targets ' + [...kinds]);
// Each skill is read by the thing it changes.
{ const W = buildWorld('skills', 'KER'); U.initUniverse(W, 'real'); VO.begin(W, { n: 'T', past: 'club' }); ok(Object.keys(CO.SKILLS).every(k => CO.has(W, k) === 0), 'none yet'); const p = squadOf(W, 'KER')[0], drop = () => { p.mo = 60; VO.mood(W, p, -10); return p.mo; }, a = drop(); CO.state(W).own = Object.keys(CO.SKILLS); ok(drop() > a, 'steady hand'); ok(L.sideFor(W, 'KER', W.fx.find(f => f.h === 'KER' || f.a === 'KER')).voice === 3, 'voice'); ok(Object.keys(CO.SKILLS).every(k => !/undefined|NaN/.test(CO.text(k))), 'words'); }
console.log(`year OK: ${n} targets, shown ${(100 * shown / n).toFixed(0)}% met ${(100 * got / n).toFixed(0)}% (safe ${tiers[0]}, solid ${tiers[1]}, bold ${tiers[2]}), ${kinds.size} kinds, ${stars} All-Stars`);

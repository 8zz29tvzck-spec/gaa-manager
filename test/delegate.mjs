// Inbox and delegation: only small decisions can be handed over, better staff make better calls, dismissing decides nothing, and a year on autopilot works.
import { buildWorld } from '../world.js'; import { week, isSeasonOver } from '../loop.js'; import * as UNI from '../universe.js'; import * as VO from '../voices.js'; import * as SV from '../save.js';
import * as DG from '../delegate.js'; import * as STAFF from '../staff.js'; import * as LD from '../leaders.js'; import { SCANDALS } from '../scandals.js'; import { ARCS } from '../stories.js';
const DESK = await import('../desk.js'); const ok = (c, t) => { if (!c) throw new Error(t); }, bad = t => /undefined|NaN|\[object|null/.test(t);
const start = s => { const W = buildWorld(s, 'ROS'); UNI.initUniverse(W, 'open'); VO.begin(W, { n: 'Test', past: 'club' }); week(W); return W; };
// Every story that can be handed over must exist, must end with the answer, and must not touch a sacking matter.
const ST = await import('../stories.js'); let n = 0, handled = 0;
const W0 = start('dg0'), all = Object.keys(ARCS), handed = [], news = new Set();
for (const k of all) for (let s = 0; s < 6; s++) { const W = structuredClone(W0); W.seed += s; W.uni.st.act = []; const S = ST.start(W, k); if (!S) continue; if (!ST.pending(W)[0].d.ch) { news.add(k); continue; } const d = DESK.waiting(W).find(x => x.k === k); const duty = DG.dutyOf(d); if (!duty) { ok(DG.decide(W, d.id) === null, `${k} stays with you`); continue; }
  const conf = W.board.conf, r = DG.decide(W, d.id); ok(r && !bad(r.text), `${k}: ${r?.text}`); ok(W.board.conf > conf - 15, `${k} cost too much`); ok(!DESK.waiting(W).some(x => x.id === d.id), 'gone'); if (!handed.includes(k)) handed.push(k); n++; }
ok(handed.length >= 10, `only ${handed.length} kinds can be handed over: ${handed}`);
// Better people pick the best answer more often.
const rate = a => { let g = 0, t = 0; for (const k of handed) for (let s = 0; s < 14; s++) { const W = structuredClone(W0); W.seed = 'r' + s; W.uni.st.act = []; STAFF.ensure(W).list.forEach(x => { x.a = a; }); W.uni.cast.sel.a = a; if (!ST.start(W, k)) continue; const d = DESK.waiting(W).find(x => x.k === k), r = d && DG.decide(W, d.id); if (r) { t++; g += r.best; } } return g / t; };
const lo = rate(5), mid = rate(11), hi = rate(18); ok(hi > mid && mid > lo, `judgement ${lo} ${mid} ${hi}`);
// Dismissing changes nothing but what you see, and it comes back.
{ const W = structuredClone(W0); W.uni.st.act = []; ST.start(W, handed[0]); const d = DESK.waiting(W)[0], q = JSON.stringify([W.uni, W.board, W.players]); DESK.hide(W, [d.id], [d.id]); ok(DESK.isHidden(W, d.id) && DESK.waiting(W).length === 1 && q === JSON.stringify([W.uni, W.board, W.players]), 'hide'); DESK.unhide(W); ok(!DESK.isHidden(W, d.id), 'back'); }
// A year with everything handed over, saved and loaded half way.
for (const s of ['y1', 'y2', 'y3']) { let W = start(s); Object.keys(DG.DUTIES).forEach(k => DG.set(W, k, 1)); const seen = []; let g = 0; while (!isSeasonOver(W) && g++ < 60) { week(W); seen.push(...DG.get(W).log.map(x => x.w + x.t)); if (g === 12) W = await SV.importCode(await SV.exportCode(W)); ok(!DESK.waiting(W).some(d => DG.dutyOf(d)), 'small things never wait'); ok(W.teams.ROS.sheet.xi.filter(Boolean).length === 15 && new Set([...W.teams.ROS.sheet.xi, ...W.teams.ROS.sheet.bench]).size === 15 + W.teams.ROS.sheet.bench.length, 'team sheet'); }
  const u = new Set(seen); ok(u.size > 4 && ![...u].some(bad), `log ${u.size}`); handled += u.size; }
{ const W = structuredClone(W0); W.mv.ev = 2; const c = STAFF.ensure(W).pool.list.find(x => x.role === 'phys'), b = W.board.conf; ok(STAFF.hire(W, c.id) && STAFF.head(W, 'phys').n === c.n && W.mv.ev === 1 && W.board.conf < b, 'hire'); W.mv.ev = 0; ok(!STAFF.hire(W, W.staff.pool.list[0].id), 'needs an evening'); }
console.log(`delegate OK, ${handed.length} story kinds can be handed over (${n} run); best call: ability 5 ${Math.round(lo * 100)}%, 11 ${Math.round(mid * 100)}%, 18 ${Math.round(hi * 100)}%; about ${Math.round(handled / 3)} things handled a year`);

// Highlights only show what the engine decided: they never touch the match, the ball always goes where the score says, and the pitch rules hold.
import { buildWorld } from '../world.js'; import { newMatch } from '../loop.js'; import { runTo, summary, SETP } from '../engine.js';
import * as UNI from '../universe.js'; import * as VO from '../voices.js'; import * as H from '../highlights.js';
const ok = (c, t) => { if (!c) throw new Error(t); }, seen = {}, dur = {}; let won = 0, n = 0, key = 0, sc = 0, games = 0, fast = 0, jump = 0, shape = 0, ms = 0, nul = {}, where = '';
const W = buildWorld('film', 'DUB'); UNI.initUniverse(W, 'open'); VO.begin(W, { n: 'T', past: 'club' }); const COUNT = +(process.argv[2] || 5);
const rare = SETP, usual = { ...rare }, fx = W.fx.filter(x => x.h === 'DUB' || x.a === 'DUB').slice(0, COUNT);
const NEW = ['free 45', 'freewide 45', 'free2 side', 'freewide side', 'free2 breach', 'free breach', 'goal breach', 'save breach', 'goal pen', 'save pen', 'wide pen', 'point pen', 'point mark', 'wide mark', 'goal markon', 'point markon', 'save markon', 'red '];
// The last games are full of set pieces, league and championship, so every new kick is filmed.
for (const f of [...fx, ...['NFL', 'SFC', 'NFL', 'SFC', 'NFL', 'SFC'].map((comp, i) => ({ ...fx[i % fx.length], comp, id: 9000 + i, wild: i > 3 ? i - 1 : i + 1 }))]) {
  Object.assign(rare, usual); if (f.wild) Object.assign(rare, { sideline: 0.4, breachRate: 0.2, penalty: 1, markRate: 0.3, straight: 0.004, ...(f.wild > 2 ? { pen: 0.35, arc: 0.05, blast: 1.5, mark: 0.3 } : {}) });
  const say = [[], ['over', 'blast', 'on'], ['goal', 'tap', 'kick'], ['goal', 'blast', 'on'], ['goal', 'arc', 'kick']][f.wild || 0], over = m => { for (let k = 1; f.wild && k < 200; k++) for (const v of say) for (const side of [0, 1]) m.inputs.push({ tick: 0, side, kind: 'ans', n: k, v }); };
  const plain = newMatch(W, f), m = newMatch(W, f); over(plain); over(m); runTo(plain); m.film = true; runTo(m); games++; ok(JSON.stringify(summary(plain)) === JSON.stringify(summary(m)), 'filming changes nothing');
  const before = JSON.stringify(m.ev.map(e => [e.type, e.t, e.pid, e.sc])); let last = [0, 0];
  for (const e of m.ev) {
    if (e.sc) { const t = e.sc.map(s => s.g * 3 + s.p); ok(t[0] >= last[0] && t[1] >= last[1], 'score only goes up'); last = t; }
    if (H.wanted(e, false)) key++; if (H.wanted(e, true)) sc++; const t0 = performance.now(), c = H.buildClip(m, e, 'x'); ms += performance.now() - t0; if (!c) { if (e.on && !['back', 'sub', 'pens', 'steal', 'turnover', 'yellow', 'breach', 'tip', 'mark', 'penalty', 'sideline', 'lost', 'reshape', 'shift'].includes(e.type)) nul[e.type] = (nul[e.type] || 0) + 1; continue; }
    n++; const id = `${e.type} ${e.src || e.how || ''}`; seen[id] = (seen[id] || 0) + 1; (dur[e.type] ||= []).push(c.dur);
    if (n % 9 === 0) { const d = H.buildClip(m, e, 'x'); ok(d.n === c.n && d.ball.every((v, i) => v === c.ball[i]), 'same clip twice'); }
    ok(c.men.every(Number.isFinite) && c.ball.every(Number.isFinite), 'numbers ' + id);
    const on = e.on.flat().filter(Boolean).length; ok(c.who.filter(Boolean).length === on && c.who.filter(w => w?.gk).length === 2, 'right number of players');
    // follow the ball over the line the attack is going for; undo the change of ends first
    const flip = c.dir < 0, bx = i => (flip ? H.LEN - c.ball[i * 4] : c.ball[i * 4]), by = i => (flip ? H.WIDE - c.ball[i * 4 + 1] : c.ball[i * 4 + 1]); let cross = -1; for (let i = 1; i < c.n && cross < 0; i++) if (bx(i) >= H.LEN && bx(i - 1) < H.LEN) cross = i;
    const y = cross > 0 ? Math.abs(by(cross) - H.MID) : 0, z = cross > 0 ? c.ball[cross * 4 + 2] : 0, strike = c.marks.find(k => k.kind === 'strike'), si = strike ? Math.min(c.n - 1, Math.round(strike.t * H.HZ)) : 0;
    if (e.type === 'goal') ok(cross > 0 && y < 3.25 && z < 2.5, `goal ${id} y ${y} z ${z}`); if (['point', 'two', 'free', 'free2', 'freefar'].includes(e.type)) ok(cross > 0 && y < 3.25 && z > 2.6, `over the bar ${id} y ${y} z ${z}`);
    if (['wide', 'wide2', 'freewide'].includes(e.type)) ok(cross > 0 && y > 3.4, `wide ${id} ${y}`); if (e.type === 'save' && e.out) ok(cross < 0 || y > 3.4, `${id} goes round the post ${y}`); else if (['save', 'steal', 'turnover', 'black', 'red'].includes(e.type)) ok(cross < 0, `${id} never crosses the line`);
    // no clip may stop early: a shot is always struck, always gets to the line, and stays on the screen after it does
    if (H.wanted(e, false) || H.wanted(e, true)) { ok(strike || ['black', 'red'].includes(e.type), `${id} has no shot`); const z = c.marks.find(k => ['score', 'wide', 'save', 'card'].includes(k.kind)); ok(z && c.dur - z.t > 1.2, `${id} ends ${c.dur - z?.t}s after`); if (cross > 0) ok(z.t > cross / H.HZ + 0.25, `${id} called before it was in`); }
    if (e.from !== undefined) { won++; ok(c.marks.some(k => k.kind === 'turn') && strike.t > c.marks.find(k => k.kind === 'turn').t, 'won, then shot'); ok(H.whole(m, m.ev[e.from]) === e, 'linked'); }
    const far = Math.hypot(H.LEN - bx(si), by(si) - H.MID); if (['two', 'free2'].includes(e.type)) ok(far >= 39.8, `two-pointer from ${far}`); if (e.src === '45') ok(Math.abs(H.LEN - bx(si) - 45) < 2, `45 from ${H.LEN - bx(si)}`); else if (e.src === 'pen') ok(far > 9 && far < 12.5, `penalty from ${far}`); else if (['point', 'free'].includes(e.type) && e.src !== 'side') ok(far < 40.5, `point from ${far} ${id} ${e.on.map(x => x.filter(Boolean).length)}`);
    ok(H.isScore(e) === !!c.flag, 'a flag for a score and nothing else'); const show = c.marks.find(k => k.sc); ok(show && show.t > 1 && (!H.isScore(e) || show.t >= (cross - 1.5) / H.HZ), `${id} score held back until ${show?.t} of ${c.dur}`);
    for (let i = 1; i < c.n; i++) { const a = (i - 1) * H.MEN * H.F, b = i * H.MEN * H.F; for (let q = 0; q < 31; q++) { const k = q * H.F; if (c.men[b + k + 4] < 0) continue; const d = Math.hypot(c.men[b + k] - c.men[a + k], c.men[b + k + 1] - c.men[a + k + 1]) * H.HZ; if (d > fast) fast = d; } const bd = Math.hypot(c.ball[i * 4] - c.ball[i * 4 - 4], c.ball[i * 4 + 1] - c.ball[i * 4 - 3]); if (bd > jump) { jump = bd; where = `${id} at ${(i / H.HZ).toFixed(1)}s of ${c.dur.toFixed(1)}, shot from ${far.toFixed(0)}`; } }
    const j = Math.floor(c.n * 0.4); for (const s of [0, 1]) { let L = 0, R = 0; c.who.forEach((w, i) => { if (!w || w.gk || w.side !== s) return; const x = c.men[(j * H.MEN + i) * H.F]; x < 70 ? L++ : R++; }); if (Math.min(L, R) < 3 - (15 - e.on[s].filter(Boolean).length)) shape++; }
  }
  ok(before === JSON.stringify(m.ev.map(e => [e.type, e.t, e.pid, e.sc])), 'clips leave the match alone');
}
Object.assign(rare, usual); ok(NEW.every(k => seen[k]), `never filmed: ${NEW.filter(k => !seen[k])}`); ok(!Object.keys(nul).length, 'no clip for ' + JSON.stringify(nul)); ok(fast < 11.5, 'nobody runs faster than a sprinter ' + fast); ok(jump < 1.6, `the ball never jumps ${jump} ${where}`); ok(shape / n < 0.03, `three in each half, broken in ${shape} of ${n}`);
ok(won > 3, 'moves from a ball won'); console.log(`highlights OK, ${won} from a ball won, ${n} clips in ${games} games, ${(key / games).toFixed(0)} key moments and ${(sc / games).toFixed(0)} scores a game, ${(ms / n).toFixed(0)} ms each, top speed ${fast.toFixed(1)} m/s, shape broken ${shape}`);
console.log(Object.entries(dur).map(([k, v]) => `${k} ${(v.reduce((a, b) => a + b) / v.length).toFixed(1)}s (max ${Math.max(...v).toFixed(0)})`).join(', ')); console.log(Object.entries(seen).map(([k, v]) => `${k} ${v}`).join(', '));

// The view from the pitch: every decision, every way it can go. The players and the ball must do what the result says, and nothing may jump.
import fs from 'node:fs'; import assert from 'node:assert';
const d = new URL('..', import.meta.url).pathname, v = fs.readFileSync(d + 'proui.js', 'utf8').match(/pov\.js(\?v=\d+)/)[1], P = await import(d + 'pro.js' + v), V = await import(d + 'pov.js' + v), H = await import(d + 'highlights.js' + v), { ARCH } = await import(d + 'data/proskills.js' + v);
const MATCH = {}; for (const line of ['GK', 'FB', 'HB', 'MF', 'HF', 'FF']) { const s = 'pv' + line, D = P.rollParents(s, 'dad', 'T'), M = P.rollParents(s, 'mum', 'T'), w = P.create({ seed: s, first: 'A', last: 'B', cty: 'GAL', club: 3, line, arch: ARCH[line][0][0], dad: D[0], mum: M[0], youth: [0, 0, 0, 0] }); let g = P.nextGame(w), n = 0; while (!g && n++ < 20) { P.endWeek(w); w.pro.q = []; P.me(w).inj = 0; g = P.nextGame(w); } MATCH[line] = [w, P.startMatch(w, g, { ...P.selection(w, g), role: 'start', slot: { GK: 0, FB: 2, HB: 5, MF: 7, HF: 10, FF: 13 }[line] })]; }
const all = [...P.OPEN, ...P.LAST, ...Object.values(P.STEP)], own = { on: 1, goal: 1, point: 1, two: 1 }, only = process.argv[2]; let plays = 0, slow = [0, ''], bad = []; const long = {};
for (const m of all) {
  if (only && m.id !== only) continue; assert(V.known(m.id), `${m.id} has no scene`); const line = (m.who || ['HF'])[0], [w, M] = MATCH[line], verbs = V.planOf(m).verbs; if (m.on !== 'x' || m.id === 'ffrun') assert(verbs.length === m.ch.length && verbs.every(Boolean), `${m.id}: a verb for every choice`);
  for (let rep = 0; rep < 3; rep++) { M.go = null; M.m.t += 7; const mo = P.show(w, M, m), snap = JSON.stringify(M.m.s.map(s => s.sc));
    for (let i = 0; i < mo.ch.length; i++) for (const ok of [true, false]) {
      const kind = ok ? mo.ch[i][3] : mo.ch[i][4], S = V.build(M, mo, P.ME), id = `${m.id} "${mo.ch[i][0]}" ${ok ? 'works' : 'fails'} (${kind})`, err = t => { if (!bad.some(b => b.startsWith(id))) bad.push(`${id}: ${t}`); };
      if (mo.on === 'a' && M.pos) { const far = Math.hypot(H.LEN - S.X, H.MID - S.Y); if (Math.abs(far - M.pos[0]) > 0.6) err(`stands ${far.toFixed(1)} m from goal, not ${M.pos[0]}`); }
      for (const p of S.pins) { const [x, y, z] = V.pinAt(S, p); if (![x, y, z].every(Number.isFinite)) err('a choice has no place'); if (x < -3 || x > H.LEN + 3 || y < -3 || y > H.WIDE + 3) err('a choice sits off the pitch'); }
      while (S.t < S.lead) V.tick(S, 1 / 30); V.act(S, i, { ok, kind }); let n = 0, last = null, crossed = null, stolen = 0, cuts = S.cut; const lead = S.t;
      while (!S.over() && n++ < 400) { V.tick(S, 1 / 30); const b = [...S.clip.ball]; if (!b.every(Number.isFinite) || !S.clip.men.every(Number.isFinite) || !Number.isFinite(S.yaw + S.pitch + S.eye)) { err('not a number'); break; }
        if (last) { const j = Math.hypot(b[0] - last[0], b[1] - last[1]), cutNow = S.cut !== cuts; cuts = S.cut; if (j > 1.75 && !cutNow) err(`the ball jumps ${j.toFixed(1)} m at ${(S.t - lead).toFixed(1)} s`); if (last[3] !== b[3] && b[3] >= 0 && last[3] >= 0 && last[3] !== b[3] && !cutNow) stolen++; if (!cutNow) for (const g of [0, H.LEN]) if (crossed === null && last[0] !== g && (last[0] - g) * (b[0] - g) <= 0 && Math.abs(b[1] - H.MID) < 9) { const u = (g - last[0]) / (b[0] - last[0]); crossed = { g, y: Math.abs(last[1] + (b[1] - last[1]) * u - H.MID), z: last[2] + (b[2] - last[2]) * u }; }; }
        last = b; }
      if (stolen) err('the ball changed hands with nobody moving it'); const T = S.t - lead; plays++; (long[kind] ||= []).push(T); if (T > slow[0]) slow = [T, id]; if (T > 10) err(`takes ${T.toFixed(1)} s`); if (T < 0.9) err(`over in ${T.toFixed(1)} s`);
      const want = { goal: [H.LEN, 1], gassist: [H.LEN, 1], agoal: [0, 1], point: [H.LEN, 0], two: [H.LEN, 0], passist: [H.LEN, 0], apoint: [0, 0], atwo: [0, 0] }[kind];
      if (want) { if (!crossed) err('no score is seen'); else if (crossed.g !== want[0] || crossed.y > 3.25 || (want[1] ? crossed.z > 2.5 : crossed.z < 2.5)) err(`score crosses at ${JSON.stringify(crossed)}`); } else if (crossed && crossed.y < 3.25) err(`a ball goes between the posts: ${JSON.stringify(crossed)}`);
      if (kind === 'wide' && !crossed) err('no wide is seen');
      if (['won', 'wonko'].includes(kind) && S.ball.by >= 15) err('they end up with it'); if (['lost', 'lostko'].includes(kind) && S.ball.by >= 0 && S.ball.by < 15) err('we end up with it'); if (kind === 'keep' && !(S.ball.by >= 0 && S.ball.by < 15)) err('we do not have it');
    }
    assert.equal(JSON.stringify(M.m.s.map(s => s.sc)), snap, 'watching changes nothing'); }
}
{ const [w, M] = MATCH.HF, mo = P.show(w, M, all[0]), run = () => { const S = V.build(M, mo, P.ME); while (S.t < 1) V.tick(S, 1 / 30); V.act(S, 0, { ok: true, kind: mo.ch[0][3] }); for (let n = 0; n < 90; n++) V.tick(S, 1 / 30); return JSON.stringify([...S.clip.men]); }; assert.equal(run(), run(), 'the same moment looks the same'); }
if (bad.length) { console.log(bad.slice(0, 60).join('\n')); console.log(bad.length, 'of', plays); process.exit(1); }
console.log(`view from the pitch OK: ${all.length} moments, ${plays} plays, longest ${slow[0].toFixed(1)} s (${slow[1]})`);

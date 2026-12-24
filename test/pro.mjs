// Be a player: the rules, the choices, the save and every screen. Unstamped imports would be a second copy of the game, so everything here comes through pro.js's own version.
import assert from 'node:assert';
import fs from 'node:fs';
const v = (fs.readFileSync(new URL('../proui.js', import.meta.url), 'utf8').match(/\.\/pro\.js(\?v=\w+)?/) || [])[1] || '', get = f => import(`../${f}${v}`);
const P = await get('pro.js'), U = await get('proui.js'), SV = await get('save.js'), T = await get('proteams.js'), { MOVES } = await get('data/proskills.js'), D = await get('data/prolife.js'), PM = await get('data/promatch.js'), { rng } = await get('rng.js');
const make = (seed, line = 'HF', cty = 'GAL', club = 3) => { const dads = P.rollParents(seed, 'dad', 'Test'), mums = P.rollParents(seed, 'mum', 'Test'); return P.create({ seed, first: 'Test', last: 'Player', cty, club, line, arch: P.archetypes(line)[0].id, dad: dads[1], mum: mums[2], youth: [0, 1, 0, 0] }); };
const clean = (s, what) => { assert(!/undefined|NaN|\[object|\{[a-z]+\}/.test(s), `${what}: ${(s.match(/.{60}(undefined|NaN|\[object|\{[a-z]+\}).{40}/s) || [s.slice(0, 200)])[0]}`); return s; };
const ME = P.ME, copy = w => SV.unpack(SV.pack(w));

// ---------- every decision makes sense where it happens ----------
const LINES = ['GK', 'FB', 'HB', 'MF', 'HF', 'FF'], ids = new Set(), steps = P.STEP, r = rng('places');
for (const m of [...P.OPEN, ...P.LAST, ...Object.values(steps)]) {
  assert(!ids.has(m.id), `two called ${m.id}`); ids.add(m.id); assert(m.who?.every(l => LINES.includes(l)) ?? true); assert(m.on === 'x' ? !m.x : m.x[0] > 0 && m.x[1] < 146, `${m.id} is off the pitch`); assert(m.ch.length >= 2);
  for (const c of m.ch) {
    const [n, sk, hard, ok, no, tOk, tNo, x = {}] = c; assert(n && sk.length && Number.isFinite(hard) && tOk && tNo, `${m.id}: ${n}`); assert(P.RESULT[ok] && P.RESULT[no], `${m.id}: ${ok}/${no}`);
    for (const k of ['ok', 'no', 'okx', 'okn']) if (x[k]) assert(steps[x[k]], `${m.id} leads to ${x[k]}`); for (const k of ['okL', 'noL']) if (x[k]) assert(steps[x[k][0]], `${m.id} comes back to ${x[k][0]}`);
    if (m.on === 'a' && ['goal', 'two', 'point'].includes(ok)) for (let i = 0; i < 40; i++) { const d = (x.to || P.place(r, m))[0]; if (ok === 'two') assert(d >= 40.5, `${m.id}: a two from ${d} metres`); if (ok === 'point') assert(d <= 62, `${m.id}: a point from ${d}`); if (ok === 'goal') assert(d <= 30, `${m.id}: a goal from ${d}`); }
    if (m.on === 'd' && ok === 'goal') assert.fail(`${m.id}: scores while defending`);
  }
}
for (const l of LINES) assert(P.OPEN.filter(m => m.who.includes(l)).length >= 20, `${l} sees too few`);
const words = JSON.stringify([D, PM, P.OPEN, MOVES]); assert(!/salary|wages|contract|transfer fee|agent\b/i.test(words), 'football here is not paid');

// ---------- every life choice does what it says ----------
{
  const w = make('events'); let n = 0; for (let i = 0; i < 6; i++) { P.endWeek(w); w.pro.q = []; } w.players[ME].age = 22; w.pro.life = { k: 'college', coll: 2, year: 2 };
  for (const e of [...D.EVENTS, ...MOVES]) {
    const b = copy(w); P.ask(b, e.id, true); const full = P.eventOf(e.id, b); clean(U.event(b, b.pro.q[0]), e.id); assert(full.ch.length >= 2 || full.build, e.id);
    for (let i = 0; i < full.ch.length; i++) { const c = copy(b), eff = full.ch[i][1], pre = P.preview(c, eff), was = c.pro.st.fam; for (const k of [eff.next, eff.later?.[0]]) if (k) assert(P.eventOf(k, c), `${e.id} leads to ${k}`); const o = P.choose(c, i); if (eff.none) assert(!o); else { clean(U.outcome(c, o), `${e.id} ${i}`); if (typeof eff.fam === 'number' && pre.pct == null) assert(Math.sign(c.pro.st.fam - was) === Math.sign(eff.fam) || [0, 100].includes(was), `${e.id}: family`); } n++; }
  }
  assert(n > 150);
}

// ---------- same seed, same career; and a save changes nothing ----------
const live = (w, weeks, seed, each) => { const q = rng(seed); for (let i = 0; i < weeks; i++) { if (w.pro.stage === 'post') P.newSeason(w); for (let g, k = 0; (g = P.nextGame(w)) && k < 5; k++) { const s = P.selection(w, g); if (s.role === 'out') break; const M = P.startMatch(w, g, s); let mo = P.toMoment(w, M); M.badges = [P.oppOf(w, g), P.oppOf(w, g)]; while (mo) { each?.(w, M); const o = P.play(w, M, q.int(0, mo.ch.length - 1)); each?.(w, M, o); mo = P.toMoment(w, M); } const res = P.endMatch(w, M); each?.(w, M, null, res); } w.pro.q = w.pro.q.filter(x => x.k !== 'after'); P.endWeek(w); let k = 0; while (w.pro.q.length && k++ < 20) { each?.(w); if (w.pro.q[0].k === 'event') P.choose(w, 0); else w.pro.q.shift(); } } return w; };
{
  const a = live(make('same'), 30, 'x'), b = live(live(make('same'), 13, 'x0'), 0, ''); assert.equal(SV.pack(a), SV.pack(live(make('same'), 30, 'x')), 'the same choices give the same career');
  const c = copy(b); assert.equal(SV.pack(live(b, 14, 'y')), SV.pack(live(c, 14, 'y')), 'loading a save changes nothing');
}

// ---------- careers, with every screen drawn on the way ----------
for (const [seed, line, cty] of [['one', 'GK', 'LEI'], ['two', 'FF', 'KER'], ['three', 'HB', 'LDN']]) {
  let n = 0; const w = make(seed, line, cty, 2); live(w, 53 * 3 + 20, seed, (w, M, o, res) => {
    n++; if (res) return clean(U.result(w, res, M), 'result'); if (M) { if (n % 5 === 0) clean(U.match(w, { M, last: o && !o.more ? o : null }), 'match'); return; }
    const x = w.pro.q[0]; clean(x.k === 'event' ? U.event(w, x) : x.k === 'after' ? U.after(w, x) : x.k === 'night' ? U.night(w) : x.k === 'review' ? U.review(w) : '', x.k);
    if (n % 7 === 0) for (const s of [U.home(w), U.you(w, 'season'), U.you(w, 'career'), U.season(w), U.career(w), U.moveList(w), U.simMenu(w), U.abilityList(w, 'learn'), U.abilityList(w, 'mix'), U.more('', 'Saved.')]) clean(s, 'page');
    const p = w.players[ME], X = w.pro; assert(!w.teams[cty].players.includes(ME), 'you are never moved by the world'); assert(!X.panel || p.age >= 18, 'county seniors are eighteen');
    for (const g of X.cal) { const t = T.COMPS[g.c].team; assert(t !== 'minor' || p.age === 16); assert(t !== 'u20' || (p.age >= 17 && p.age <= 19)); assert(t !== 'club' || p.age >= 17); }
    for (const v of [...Object.values(X.at), ...Object.values(X.st)]) assert(v >= 0 && v <= 100); assert(Object.values(w.teams).filter(t => t.players.includes(P.RIV)).length <= 1);
  });
  const e = P.finish(w, 'Enough.'); assert(e.tier && Object.keys(e.up).length >= 3); clean(U.ending(w), 'ending'); const kid = P.rollParents('next', 'dad', 'Test', [e]); assert.equal(kid[0].name, 'Test Player'); clean(U.parent({ step: 5, line: 'HF', dads: kid, dad: kid[0] }, 'dad'), 'your own father');
}
// ---------- the county panel is earned, and can be lost ----------
{
  const w = live(make('call', 'HF', 'MAY'), 53, 'call'); while (w.players[ME].age < 19 || w.pro.stage === 'post') { if (w.pro.stage === 'post') P.newSeason(w); else live(w, 1, 'w' + w.wk); } const X = w.pro; X.panel = false; delete X.gone; delete X.away; w.players[ME].inj = 0; X.q = [];
  const set = d => { const s = P.standing(w); for (const a in X.at) X.at[a] = Math.max(1, Math.min(99, X.at[a] + d - s.gap)); return P.standing(w).gap; };
  for (let i = 0; i < 4; i++) set(1); assert(P.standing(w).gap > 0 && P.invited(w), 'good enough is good enough'); for (let i = 0; i < 4; i++) set(-1.5); assert(P.standing(w).gap < 0 && !P.invited(w)); clean(U.home(w), 'how far off you are'); assert(/The county panel/.test(U.home(w)));
  let yes = 0, n = 0; const pct = P.preview(w, P.eventOf('trial', w).ch[0][1]).pct; for (let i = 0; i < 400; i++) { const c = copy(w); c.pro.n = i * 7; P.ask(c, 'trial', true); const was = c.pro.st.mgr; P.choose(c, 0); n++; if (c.pro.panel) yes++; else assert(c.pro.st.mgr > was, 'he remembers you'); } assert(Math.abs(yes / n * 100 - pct) < 8, `trial shows ${pct}%, gives ${yes / n * 100}`);
  const y = copy(w); y.players[ME].age = 17; assert(!P.invited(y)); const t = P.standing(w).need; w.players[ME].age = 24; assert(P.standing(w).need < t, 'the bar is higher when you are young');
  X.panel = true; assert(P.standing(w).need < t - 2, 'keeping a place is easier than winning one'); for (let i = 0; i < 4; i++) set(-3); assert(/Your county place/.test(U.home(w)) && /short/.test(U.home(w)));
}
console.log('pro ok');

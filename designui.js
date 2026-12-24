// The play designer. The whole play is always on the pitch. Three questions under it change it, and each answer is acted out.
// Rules live in design.js, and the chances come from the same functions the match uses.
import * as DZ from './design.js?v=20261224170757';
import * as PB from './playbook.js?v=20261224170757';
import { shotChance } from './engine.js?v=20261224170757';
import { ratingFor } from './gen.js?v=20261224170757';
import { CONFIG } from './config.js?v=20261224170757';
import { hexRgb, contrast } from './theme.js?v=20261224170757';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const man = (W, s) => W.players[W.teams[W.user].sheet.xi[s]], who = (W, s) => { const p = man(W, s); return p ? p.n.slice(p.n.indexOf(' ') + 1) : `Number ${s + 1}`; };
const JOB = { 4: 'Wing-back', 5: 'Centre-back', 6: 'Wing-back', 7: 'Midfield', 8: 'Midfield', 9: 'Wing-forward', 10: 'Centre-forward', 11: 'Wing-forward', 12: 'Corner-forward', 13: 'Full-forward', 14: 'Corner-forward' };

// ---------- the pitch ----------
const SX = 10, TOP = -4.5, LOW = 60, WD = DZ.BOX.y * 2 * SX; let SY = 9, H = (LOW - TOP) * SY;
// As tall as the screen can spare, so the three questions fit under it without scrolling.
function size(small) { const land = innerWidth > innerHeight || innerWidth >= 900, spare = innerHeight - (innerHeight > 860 ? 470 : 400); SY = small || land ? 9 : Math.max(5.6, Math.min(10.4, spare / (LOW - TOP) * WD / innerWidth)); H = (LOW - TOP) * SY; }
const X = y => Math.round((y + DZ.BOX.y) * SX * 10) / 10, Y = d => Math.round((d - TOP) * SY * 10) / 10, P = p => `${X(p[1])} ${Y(p[0])}`;
const SHIRT = 'M-8-15Q0-9 8-15L20-7 14 3 10 0V15H-10V0L-14 3-20-7Z';
const turf = () => { let g = `<rect width="${WD}" height="${H}" fill="#2c6a3d"/>`; for (let d = 0; d < 60; d += 20) g += `<rect y="${Y(d)}" width="${WD}" height="${10 * SY}" fill="#327444"/>`;
  return `${g}<path d="M0 ${Y(0)}H${WD}M0 ${Y(13)}H${WD}M0 ${Y(20)}H${WD}M0 ${Y(45)}H${WD}M${X(-7)} ${Y(0)}V${Y(4.5)}H${X(7)}V${Y(0)}M${X(-9.5)} ${Y(0)}V${Y(13)}M${X(9.5)} ${Y(0)}V${Y(13)}" fill="none" stroke="#ffffff59" stroke-width="2"/><path d="M${X(-DZ.BOX.y)} ${Y(Math.sqrt(DZ.ARC ** 2 - DZ.BOX.y ** 2))}A${DZ.ARC * SX} ${DZ.ARC * SY} 0 0 0 ${X(DZ.BOX.y)} ${Y(Math.sqrt(DZ.ARC ** 2 - DZ.BOX.y ** 2))}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="14 7"/><path d="M${X(-3.25)} ${Y(-4)}V${Y(0)}M${X(3.25)} ${Y(-4)}V${Y(0)}M${X(-3.25)} ${Y(-1.4)}H${X(3.25)}" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>`; };
const line = (a, b, k) => `<path class="${k}" d="M${P(a)}L${P(b)}"/>`;
const tip = (a, b, k, r) => { const ax = X(a[1]), ay = Y(a[0]), bx = X(b[1]), by = Y(b[0]), d = Math.hypot(bx - ax, by - ay) || 1, u = (bx - ax) / d, v = (by - ay) / d; return `<path class="${k}" d="M${bx + u * r} ${by + v * r}L${bx - v * r * 0.8} ${by + u * r * 0.8}L${bx + v * r * 0.8} ${by - u * r * 0.8}Z"/>`; };
function routes(d, small) {
  const [v, z] = d.path, S = DZ.START, e = d.run[z], at = d.run[v];
  return `${DZ.decoys(d).map(s => line(S[s], d.run[s], 'dec') + tip(S[s], d.run[s], 'dech', 9)).join('')}<path class="run" d="M${P(S[z])}L${P(e)}"/>${small ? tip(S[z], e, 'runh', 24) : ''}<path class="pass" d="M${P(S[DZ.FROM])}L${P(at)}L${P(e)}"/><path class="shot" d="M${P(e)}L${P([0, 0])}"/>`;
}
const kit = W => { const c = W.teams[W.user].colours, a = hexRgb(c[0]); return { body: c[0], trim: c[1], ink: contrast(a, [255, 255, 255]) >= contrast(a, [21, 24, 20]) ? '#fff' : '#151814' }; };
const shirtAt = (p, inner, cls = '', more = '') => `<g class="${cls}" ${more} transform="translate(${P(p)})">${inner}</g>`;
export const thumb = (W, d) => { const k = kit(W); size(true); return `<svg class="dzt" viewBox="0 0 ${WD} ${H}" aria-hidden="true">${turf()}${routes(d, true)}${[DZ.FROM, ...Object.keys(d.run).map(Number)].map(s => shirtAt(DZ.START[s], `<path transform="scale(1.7)" d="${SHIRT}" fill="${k.body}" stroke="#fff" stroke-width="2"/>`)).join('')}</svg>`; };
function field(W, d, hint) {
  size(); const k = kit(W), z = d.path[1], dec = DZ.decoys(d), e = d.run[z], In = [...dec, DZ.FROM, ...d.path], idle = Object.keys(DZ.START).map(Number).filter(s => !In.includes(s)), f = DZ.film(d);
  const shirt = s => shirtAt(DZ.START[s], `<path d="${SHIRT}" fill="${k.body}" stroke="${s === z ? '#ffd23f' : '#fff'}" stroke-width="${s === z ? 3.5 : 2}"/><text class="n" y="9" fill="${k.ink}">${s + 1}</text><text class="w" y="30">${esc(who(W, s))}</text>`, `man${s === z ? ' star' : ''}`, `data-man="${s}"`);
  return `<div class="dzb"><svg class="dzf" data-noswipe viewBox="0 0 ${WD} ${H}" role="img" aria-label="${esc(told(W, d))}">${turf()}<g id="dz-routes">${routes(d)}</g>
  ${[...idle, ...In].map(s => shirtAt(f.foe(s, 0), `<path d="${SHIRT}" transform="scale(.6)"/>`, 'foe', `data-foe="${s}"`)).join('')}${shirtAt([1.5, 0], `<path d="${SHIRT}" transform="scale(.7)" />`, 'gk')}
  ${idle.map(s => shirtAt(DZ.START[s], `<circle r="8" fill="${k.body}"/>`, 'idle')).join('')}${In.map(shirt).join('')}
  <g id="dz-aim" transform="translate(${P(e)})"><circle r="19"/><path d="M0-12L5-6H-5ZM0 12L5 6H-5ZM-12 0L-6 5V-5ZM12 0L6 5V-5Z"/></g><circle id="dz-ball" cx="${X(DZ.START[DZ.FROM][1]) + 15}" cy="${Y(DZ.START[DZ.FROM][0])}" r="7"/></svg>
  ${hint ? '<p class="dzhint">Drag the yellow circle to move the shot</p>' : ''}<p class="dzflash" hidden></p><button class="dzplay" data-dz="watch" aria-label="Play it again"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg></button></div>`;
}
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const told = (W, d) => { const D = DZ.decoys(d); return `${[DZ.FROM, ...d.path].map(s => who(W, s)).join(' to ')}, ${DZ.WAYS[d.k][0].toLowerCase()}.${D.length ? ` ${list(D.map(s => who(W, s)))} ${D.length > 1 ? 'run dummies' : 'runs a dummy'}.` : ''}`; };

// ---------- how good it is ----------
const VALUE = { two: CONFIG.score.two || 2, point: 1, goal: CONFIG.score.goal }, avg = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), LEARNED = 0.8;
// foe: { tac, id } as your scouts see them, or null when no game is fixed. A play is judged as it will be once your men know it.
function scene(W, foe) {
  const xi = foe?.id ? W.teams[foe.id].sheet.xi.map(i => W.players[i]).filter(Boolean) : [], out = xi.filter(p => p.line !== 'GK'), gk = xi.find(p => p.line === 'GK');
  return { TA: { style: 'bal', range: 'normal', ...W.tactics[W.user] }, TD: { style: 'bal', press: 'mixed', ...foe?.tac }, them: out.length ? avg(out.map(p => ratingFor(p))) : 72, keep: gk?.a.keep || 70 };
}
const worth = (p, a, P, S, known) => { const own = avg(P.use[1].map(x => a[x])), e = PB.edgeOf(P, { skill: (P.mine ? own * 0.75 + p.feed * 0.25 : own) - S.them + 4, known, used: 1, foe: S.TD }); return { e, c: shotChance(p.kind, a, S.keep, S.TA, S.TD) * (P.mine ? P.base + e * P.per : { goal: 0.74 + e * 0.6, two: 0.95 + e * 0.5, point: 1.05 + e * 0.4 }[p.kind]) }; };
const STD = { square: 'goal', loop: 'two', runner: 'point' };
export function judge(W, d, foe, S = scene(W, foe)) {
  const c = DZ.compile(d), a = (man(W, c.slot) || { a: {} }).a, r = worth({ kind: c.kind, feed: man(W, c.feed)?.a.pass || 60 }, a, c, S, LEARNED), pct = Math.max(0.05, Math.min(0.92, r.c)) * (1 - c.lose), v = pct * VALUE[c.kind];
  S.std ??= avg(Object.entries(STD).map(([k, kind]) => { const L = [9, 10, 11, 12, 13, 14].map(s => man(W, s)?.a).filter(Boolean), m = Object.fromEntries(Object.keys(L[0] || {}).map(x => [x, avg(L.map(q => q[x]))])); return worth({ kind }, m, PB.PLAYS[k], S, LEARNED).c * VALUE[kind]; }));
  const foeFit = S.TD[c.beats[0]] === c.beats[1] ? 1 : S.TD[c.fails[0]] === c.fails[1] ? -1 : 0;
  return { c, pct, v, fit: foeFit, g: v >= S.std * 1.06 ? 2 : v >= S.std * 0.88 ? 1 : 0 };
}
const GRADE = [['Weak', 'g0'], ['Solid', 'g1'], ['Strong', 'g2']], WORTH = { two: 'two points', point: 'a point', goal: 'a goal' };
const SUITS = { two: ['pack their defence', 'come out to play'], point: ['push up on you', 'drop off'], goal: ['come out to play', 'pack their defence'] };
const slotOf = d => d.path[1], rebuilt = (d, o) => DZ.build(o.s ?? slotOf(d), o.k ?? d.k, o.n ?? DZ.decoys(d).length, { id: d.id, n: d.n });
// The chance, then the one thing most worth knowing.
function verdict(W, d, foe) {
  const S = scene(W, foe), j = judge(W, d, foe, S), [t, k] = GRADE[j.g], n = esc(who(W, slotOf(d))), them = foe?.id && esc(W.teams[foe.id].name);
  let say = `Best when they ${SUITS[d.k][0]}.`;
  if (them && j.fit > 0) say = `Your scouts think ${them} ${SUITS[d.k][0]}, so it suits this week.`;
  else if (them && j.fit < 0) say = `Your scouts think ${them} ${SUITS[d.k][1]}, so it is harder this week.`;
  if (j.g < 2) {
    const alt = [...Object.keys(DZ.WAYS).map(x => [rebuilt(d, { k: x }), `${n} would do better going ${DZ.WAYS[x][0].toLowerCase()}.`]), ...[0, 1, 2].map(x => [rebuilt(d, { n: x }), x ? `${x === 1 ? 'One dummy run' : 'Two dummy runs'} would help.` : 'It is safer without the dummy runs.']), ...DZ.RUNNERS.map(x => [rebuilt(d, { s: x }), `${esc(who(W, x))} would finish it better.`])].map(([x, m]) => [judge(W, x, foe, S).v, m]).sort((a, b) => b[0] - a[0])[0];
    if (alt[0] > j.v * 1.06) say = alt[1];
  }
  return `<p class="dzg" role="status"><b class="${k}">${t}</b><span><b>${Math.round(j.pct * 100)}% chance of ${WORTH[d.k]}</b> once learned. ${say}</span></p>`;
}

// ---------- the sheet ----------
const row = (q, opts) => `<div class="dzq${opts.length > 3 ? '' : ' one'}" role="group" aria-label="${q}"><p>${q}</p><div>${opts.map(o => `<button data-dz="${o.a}" data-v="${o.v}" aria-pressed="${o.on}"><b>${esc(o.t)}</b><span>${esc(o.d)}</span>${o.p ? `<i>${o.p}</i>` : ''}</button>`).join('')}</div></div>`;
export function sheet(W, O, foe) {
  const d = O.d;
  const S = scene(W, foe), pc = o => `${Math.round(judge(W, rebuilt(d, o), foe, S).pct * 100)}%`, z = slotOf(d), n = DZ.decoys(d).length;
  return `<div class="dz">${field(W, d, !O.aimed)}${verdict(W, d, foe)}
  ${row('Who finishes it', DZ.RUNNERS.map(s => ({ a: 'who', v: s, on: s === z, t: who(W, s), d: JOB[s], p: pc({ s }) })))}
  ${row('Going for', Object.entries(DZ.WAYS).map(([k, [t, x]]) => ({ a: 'way', v: k, on: d.k === k, t: { two: 'Two', point: 'Point', goal: 'Goal' }[k], d: x, p: pc({ k }) })))}
  ${row('Dummy runs', [['None', 'Nothing to drop'], ['One', 'Takes one marker'], ['Two', 'More room, riskier']].map(([t, x], i) => ({ a: 'fool', v: i, on: n === i, t, d: x, p: pc({ n: i }) })))}</div>
  <div class="cta">${O.sure ? '<button class="btn alt" data-dz="no">Keep it</button><button class="btn grow" data-dz="yes">Delete it</button>' : `${d.id ? '<button class="btn alt" data-dz="delete">Delete</button>' : '<button class="btn alt" data-dz="idea">Another idea</button>'}<button class="btn grow" data-dz="save">Save play</button>`}</div>`;
}
export const nameBox = O => `<label class="dzn"><span>Name</span><input type="text" id="dzname" maxlength="24" value="${esc(O.d.n)}" autocomplete="off" enterkeyhint="done"></label>`;

// The card on the Playbook page.
export function mineCard(W, foe) {
  const L = PB.mine(W), on = W.tactics[W.user]?.plays?.att, S = scene(W, foe);
  return `<section class="card wide"><h3>Your own plays</h3>${L.length ? `<ul class="list mine">${L.map(d => {
    const j = judge(W, d, foe, S), kn = Math.round(PB.known(W, d.id) * 100), tp = PB.tape(W, d.id);
    return `<li><button class="pk" data-play="${d.id}" aria-pressed="${on === d.id}"><b>${on === d.id ? '✓ ' : ''}${esc(d.n)}</b><small>${esc(who(W, slotOf(d)))}, ${DZ.WAYS[d.k][0].toLowerCase()} · ${GRADE[j.g][0].toLowerCase()}${j.fit > 0 ? ', suits this week' : ''}</small><span class="know"><span class="bar"><i style="width:${kn}%"></i></span><small>${kn}% learned${tp >= 0.5 ? ' · <span class="bad">rivals can read it</span>' : tp >= 0.24 ? ' · <span class="warn">rivals are noticing</span>' : ''}</small></span></button><button class="dzedit" data-design="${d.id}" aria-label="Change ${esc(d.n)}">${thumb(W, d)}<span>Change</span></button></li>`; }).join('')}</ul><p class="sub">Tap one to use it from play instead of the ones below.</p>` : '<p class="sub">Pick who finishes it, what he goes for, and who runs the dummies. Your side will use it in matches.</p>'}
  ${L.length < DZ.MAX ? `<button class="btn${L.length ? ' alt' : ''}" data-design="new">Design a play</button>` : `<p class="sub">You have ${DZ.MAX} plays. Delete one to make room.</p>`}</section>`;
}

// ---------- changing it ----------
const same = (a, b) => slotOf(a) === slotOf(b) && a.k === b.k;
// A play to start from: one of the best for this side and this week that you don't have yet.
function suggest(W, foe, not) {
  const S = scene(W, foe); return DZ.RUNNERS.flatMap(s => Object.keys(DZ.WAYS).map(k => DZ.build(s, k, 1))).filter(d => !not.some(x => same(x, d))).map(d => [d, judge(W, d, foe, S).v]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
export function start(W, id, foe) {
  const L = PB.mine(W), d = id !== 'new' && L.find(x => x.id === id);
  const O = { id: id || 'new', d: d ? DZ.copy(d) : { ...suggest(W, foe, L)[0], n: DZ.freshName(L) }, seen: [] }; if (!d) O.seen.push(O.d); return O;
}
// Buttons in the sheet. Returns { watch, done, msg } for app.js to act on.
export function act(W, O, k, v, foe) {
  const d = O.d; stop(); O.sure = false;
  if (k === 'who') O.d = rebuilt(d, { s: +v }); else if (k === 'way') O.d = rebuilt(d, { k: v }); else if (k === 'fool') O.d = rebuilt(d, { n: +v });
  else if (k === 'idea') { const L = PB.mine(W); let S = suggest(W, foe, [...L, ...O.seen, d]); if (O.seen.length >= 7 || !S.length) { O.seen = []; S = suggest(W, foe, [...L, d]); } O.d = { ...S[0], n: d.n }; O.seen.push(O.d); }
  else if (k === 'delete') { O.sure = true; return {}; } else if (k === 'no') return {};
  else if (k === 'yes') { PB.dropDesign(W, d.id); return { done: true, msg: `${d.n} is out of the playbook` }; }
  else if (k === 'save') {
    const id = PB.saveDesign(W, d); if (!id) return { msg: `You can keep ${DZ.MAX} plays. Delete one first.` };
    const T = W.tactics[W.user], n = PB.mine(W).find(x => x.id === id).n; if (!d.id) T.plays = { ...T.plays, att: id }; return { done: true, msg: d.id ? `${n} saved` : `${n} saved. Your side will use it from play.` };
  }
  return { watch: true };
}

// ---------- acting it out ----------
let raf = 0;
export function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
export const watching = () => !!raf;
const put = (g, p) => g.setAttribute('transform', `translate(${P(p)})`);
function rest(svg, d) { // everyone back to where they started, with the drawing on show again
  svg.classList.remove('playing'); const f = DZ.film(d); svg.querySelectorAll('.man').forEach(g => put(g, DZ.START[g.dataset.man])); svg.querySelectorAll('.foe').forEach(g => put(g, f.foe(+g.dataset.foe, 0)));
  const b = svg.querySelector('#dz-ball'), s = DZ.START[DZ.FROM]; b.setAttribute('cx', X(s[1]) + 15); b.setAttribute('cy', Y(s[0])); const w = svg.parentElement.querySelector('.dzflash'); if (w) w.hidden = true;
}
export function watch(O, asked) {
  stop(); const svg = document.querySelector('.dzf'); if (!svg || (calm() && !asked)) return; // with reduced motion on, it only moves when asked
  const f = DZ.film(O.d), men = [...svg.querySelectorAll('.man')].map(g => [+g.dataset.man, g]), foes = [...svg.querySelectorAll('.foe')].map(g => [+g.dataset.foe, g]), ball = svg.querySelector('#dz-ball'), word = svg.parentElement.querySelector('.dzflash');
  svg.classList.add('playing'); word.textContent = { two: 'Two points', point: 'Point', goal: 'Goal' }[O.d.k]; const wait = 0.25, t0 = performance.now(), end = wait + f.dur + 0.6;
  const tick = now => {
    if (!svg.isConnected) { raf = 0; return; }
    let t = (now - t0) / 1000; if (t >= end) { raf = 0; rest(svg, O.d); return; } t = Math.max(0, Math.min(f.dur, t - wait));
    for (const [s, g] of men) put(g, f.at(s, t)); for (const [s, g] of foes) put(g, f.foe(s, t));
    const [b, by] = f.ballAt(t); ball.setAttribute('cx', X(b[1]) + (by == null ? 0 : 15)); ball.setAttribute('cy', Y(b[0])); word.hidden = t < f.end;
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}

// ---------- fingers ----------
// The only thing to drag is where the shot is taken. Anywhere near it picks it up.
export function init(get, paint) {
  let g = null; const live = () => { const O = get(); return O?.kind === 'design' ? O : null; };
  const at = (svg, e) => { const m = svg.getScreenCTM().inverse(); return [(m.d * e.clientY + m.f) / SY + TOP, (m.a * e.clientX + m.e) / SX - DZ.BOX.y]; };
  document.addEventListener('pointerdown', e => {
    const svg = e.target.closest?.('.dzf'), O = svg && live(); if (!O || !e.isPrimary) return; const p = at(svg, e), q = O.d.run[slotOf(O.d)], hit = Math.hypot(p[0] - q[0], p[1] - q[1]) < 8;
    if (watching()) { stop(); rest(svg, O.d); } if (hit) { g = { id: e.pointerId, x: e.clientX, y: e.clientY, off: [q[0] - p[0], q[1] - p[1]], on: false }; try { svg.setPointerCapture(e.pointerId); } catch {} }
  });
  document.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return; const O = live(), svg = document.querySelector('.dzf'); if (!O || !svg) { g = null; return; }
    if (!g.on && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return; const was = O.d.k, p = at(svg, e); g.on = true; O.aimed = true; DZ.aim(O.d, [p[0] + g.off[0], p[1] + g.off[1]]);
    svg.querySelector('#dz-aim').setAttribute('transform', `translate(${P(O.d.run[slotOf(O.d)])})`); svg.querySelector('#dz-routes').innerHTML = routes(O.d); document.querySelector('.dzhint')?.remove();
    if (O.d.k !== was) document.querySelectorAll('.dzq [data-dz=way]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === O.d.k));
  });
  const end = e => { if (!g || e.pointerId !== g.id) return; const on = g.on; g = null; if (on) { const O = live(); paint(); if (O) watch(O); } };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  document.addEventListener('input', e => { const O = live(); if (O && e.target.id === 'dzname') O.d.n = e.target.value; });
}

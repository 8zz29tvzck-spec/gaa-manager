// Be a player: runs the view from the pitch during a match decision. It owns one full-screen element, so the canvas survives
// redraws of the page. pov.js moves the players, pitch3d.js draws them, proapp.js still handles every tap that means something.
import * as SND from './sound.js?v=20261224170536';
import * as V from './pov.js?v=20261224170536';
import * as U from './proui.js?v=20261224170536';
import { ME } from './procore.js?v=20261224170536';
import { kits } from './highlights.js?v=20261224170536';

const KEY = 'gaam.pov', still = matchMedia('(prefers-reduced-motion: reduce)');
let mode = null, broken = false, mod = null, A = null;
export const able = () => !broken;
export function wanted() { if (mode === null) { try { mode = localStorage.getItem(KEY) || 'on'; } catch { mode = 'on'; } } return !broken && mode !== 'off'; }
export function want(on) { mode = on ? 'on' : 'off'; try { localStorage.setItem(KEY, mode); } catch {} }
const get = () => (mod ||= import('./pitch3d.js?v=20261224170536').catch(e => { mod = null; throw e; }));
export const warm = () => { if (wanted()) get().catch(() => {}); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const $ = s => A.el.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Shows the moment on screen now, or the result of the last one. fail: called once if this device cannot draw it.
export function show(W, O, fail) {
  if (!A) mount(fail); const M = O.M, a = A; a.W = W; a.O = O; a.el.hidden = false;
  if (O.last) { dock(); return; }
  if (a.mo !== M.now) {
    a.mo = M.now; a.pick = -1; a.skip = false; a.dy = a.dp = a.ty = a.tp = 0; a.S = V.build(M, M.now, ME, { calm: still.matches }); a.wall = 0; a.big = ''; $('.pv-big').hidden = true;
    const [h, w] = M.badges || M.m.s; a.kit = kits(h.colours || h.col, w.colours || w.col); a.names = [h.name || h.short, w.name || w.short]; a.fresh = true;
    $('.pv-head').innerHTML = `<button class="pv-corner" data-v="skip" aria-expanded="false">Skip</button><div class="pv-score">${U.povHead(M)}</div><button class="pv-corner" data-p="pov:off">List</button>`;
    $('.pv-say').innerHTML = `${O.prev ? `<span class="${O.prev.ok ? 'ok' : 'miss'}">${esc(O.prev.txt)}</span>` : ''}${esc(M.now.t)}`;
    $('.pv-tags').innerHTML = M.now.ch.map((c, i) => { const q = U.povSee(M.now, i); return `<button class="pv-tag" data-v="pick:${i}" aria-pressed="false"><b>${esc(c[0])}</b>${q ? `<small class="${q.up ? 'up' : 'dn'}">${esc(q.t)}</small>` : ''}<span></span></button>`; }).join(''); a.tags = [...a.el.querySelectorAll('.pv-tag')]; a.at = a.tags.map(() => null);
    a.el.classList.remove('playing'); a.el.classList.toggle('talk', a.S.pins.every(p => p.v === 'talk')); $('.pv-say').focus({ preventScroll: true });
  }
  a.tags.forEach((t, i) => { t.lastElementChild.textContent = `${U.povPct(W, M, M.now, M.now.ch[i])}%`; }); dock(); measure(); start();
}
export function hide() { if (!A) return; cancelAnimationFrame(A.raf); A.raf = 0; A.el.hidden = true; }
export function close() { if (!A) return; const a = A; A = null; cancelAnimationFrame(a.raf); a.ro.disconnect(); a.view?.dispose(); a.el.remove(); a.done?.(); }
export const live = () => !!A && !A.el.hidden && !!A.view && !!A.S;

function mount(fail) {
  const el = document.createElement('div'); el.id = 'pov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Match decision'); el.dataset.noswipe = '';
  el.innerHTML = '<div class="pv-pitch"><p>Running out…</p></div><div class="pv-dip"></div><div class="pv-top"><div class="pv-head"></div><p class="pv-say" tabindex="-1"></p></div><div class="pv-big" hidden></div><div class="pv-tags"></div><div class="pv-dock" aria-live="polite"></div>';
  document.body.append(el); A = { el, raf: 0, dy: 0, dp: 0, ty: 0, tp: 0, slow: 0, n: 0, tags: [], at: [] }; const a = A;
  a.ro = new ResizeObserver(() => size()); a.ro.observe(el);
  el.addEventListener('click', tap); drag(el.querySelector('.pv-pitch'));
  const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
  const bad = e => { console.warn('field view', e); broken = true; if (A === a) { close(); fail(); } };
  get().then(m => { if (A !== a) return; el.querySelector('.pv-pitch').replaceChildren(c); a.view = m.create3D(c, { onLost: () => bad('lost') }); size(); start(); }).catch(bad);
}
function size() {
  if (!A) return; const w = A.el.clientWidth, h = A.el.clientHeight; if (!w || !h) return; A.w = w; A.h = h; measure();
  if (A.view) { A.view.resize(w, h, A.low ? 1 : Math.min(devicePixelRatio || 1, 2)); A.dirty = true; }
}
function measure() { if (!A || !A.w) return; A.top = $('.pv-top').offsetHeight + 8; A.foot = $('.pv-dock').offsetHeight + 8; A.box = A.tags.map(t => [t.offsetWidth, t.offsetHeight]); A.dirty = true; }

function dock() {
  const a = A, { W, O } = a, M = O.M, mo = M.now, d = $('.pv-dock');
  if (O.last) { a.el.classList.add('playing'); d.innerHTML = `${U.povDone(O.last)}<button class="pv-go" data-p="playon">Play on</button>`; $('.pv-score').innerHTML = U.povHead(M); d.querySelector('.pv-go').focus({ preventScroll: true }); return; }
  if (!mo) return; const ch = mo.ch[a.pick];
  d.innerHTML = a.skip ? U.povSkip(M.m) : ch ? `${U.povPick(W, M, mo, ch)}${U.povSig(M)}<button class="pv-go" data-p="moment:${a.pick}">${esc(ch[0])} <span>${U.povPct(W, M, mo, ch)}%</span></button>` : `<p class="pv-hint">${a.S.pins.every(p => p.v === 'talk') ? 'What do you do?' : 'Tap a choice on the pitch. Swipe to look around.'}</p>${U.povSig(M)}`;
  a.tags.forEach((t, i) => t.setAttribute('aria-pressed', i === a.pick)); $('[data-v="skip"]')?.setAttribute('aria-expanded', a.skip); measure();
}
function tap(e) {
  const b = e.target.closest('[data-v]'), a = A; if (!b || !a || a.S?.act) return; const [k, v] = b.dataset.v.split(':');
  if (k === 'skip') a.skip = !a.skip; if (k === 'pick') {
    a.skip = false; a.pick = +v; const [x, y] = V.pinAt(a.S, a.S.pins[a.pick]), m = a.S.men[a.S.me], rel = wrap(Math.atan2(y - m.y, x - m.x) - a.S.yaw - a.dy); if (Math.abs(rel) > a.half * 0.8) a.ty = wrap(a.dy + rel * 0.85); else a.ty = a.dy; a.tp = a.dp;
  } dock();
}
function drag(p) {
  let id = null, x = 0, y = 0;
  p.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; x = e.clientX; y = e.clientY; try { p.setPointerCapture(id); } catch {} });
  p.addEventListener('pointermove', e => { if (e.pointerId !== id || !A || A.S?.act) return; const k = 0.0042; A.ty = A.dy = clamp(A.dy - (e.clientX - x) * k, -2.4, 2.4); A.tp = A.dp = clamp(A.dp + (e.clientY - y) * k, -0.6, 0.7); x = e.clientX; y = e.clientY; A.dirty = true; });
  for (const k of ['pointerup', 'pointercancel']) p.addEventListener(k, e => { if (e.pointerId === id) id = null; });
}
document.addEventListener('keydown', e => { if (!live() || !['ArrowLeft', 'ArrowRight'].includes(e.key) || A.S.act) return; A.ty = clamp(A.ty + (e.key === 'ArrowLeft' ? -0.35 : 0.35), -2.4, 2.4); A.dirty = true; });
document.addEventListener('visibilitychange', () => { if (A) { A.last = 0; if (!document.hidden) start(); } });

// Plays out the choice. Resolves when it is over, or when someone taps to move on.
export function play(i, o) {
  const a = A; if (!live()) return Promise.resolve();
  a.el.classList.add('playing'); $('.pv-dock').innerHTML = '<button class="pv-pass" data-x>Tap to move on</button>'; const go = () => { if (a.done) { const f = a.done; a.done = null; f(); } }; $('[data-x]').onclick = go; a.el.querySelector('.pv-pitch').onclick = go;
  if (still.matches) return Promise.resolve();
  while (a.S.t < a.S.lead) V.tick(a.S, 0.05); V.act(a.S, i, o); a.ty = a.tp = 0; a.hold = 0; measure(); start();
  return new Promise(r => { a.done = r; }).then(() => { a.el.querySelector('.pv-pitch').onclick = null; });
}

function start() { if (A?.view && !A.raf && !A.el.hidden) { A.last = 0; A.raf = requestAnimationFrame(frame); } }
function frame(now) {
  const a = A; if (!a) return; a.raf = 0; if (a.el.hidden || document.hidden || !a.S || !a.w) return; a.raf = requestAnimationFrame(frame);
  const real = a.last ? (now - a.last) / 1000 : 0, dt = Math.min(0.05, real); const S = a.S;
  if (a.fresh) { a.view.load(S.clip, a.kit, a.names); a.fresh = false; a.last = now; a.dirty = true; }
  else { if (!S.act && S.t >= S.lead + 0.25 && !a.dirty && ++a.n % 3) return; a.last = now; }
  // struggling: drop the shadows and the extra pixels rather than the frames
  if (S.act || S.t < S.lead) { a.slow = real > 0.034 ? a.slow + 1 : Math.max(0, a.slow - 0.5); if (a.slow > 25 && !a.low) { a.low = true; a.view.calm(1); } }
  a.wall += dt;
  if (S.act) { V.tick(S, dt); if (S.big && S.big !== a.big) flash(S); if (S.over()) { a.hold += dt; if (a.hold > 0.35 && a.done) { const f = a.done; a.done = null; f(); } } }
  else if (S.t < S.lead) V.tick(S, Math.min(dt, S.lead - S.t + 1e-6)); else if (!still.matches) V.tick(S, dt * 0.09 * Math.exp(-(a.wall - S.lead) / 5)); // the world slows right down while you think
  const e = Math.min(1, dt * (S.act ? 7 : 6)); a.dy += wrap(a.ty - a.dy) * e; a.dp += (a.tp - a.dp) * e; if (Math.abs(a.ty - a.dy) > 0.002) a.dirty = true; else a.dirty = false;
  const pv = S.clip.pov; pv.t = S.t; pv.cut = S.cut; const p = V.point(S, a.dy, a.dp + (S.act || still.matches ? 0 : Math.sin(a.wall * 1.7) * 0.004)); pv.look = p; pv.lift = a.h < 560 ? 0 : clamp((a.foot || 0) / a.h - 0.1, 0, 0.3) * 0.32;
  const f = S.fade || 0; if (f !== a.fade) { a.fade = f; $('.pv-dip').style.opacity = f; }
  pv.pins = S.act ? [] : S.pins.map(q => V.pinAt(S, q)); place(a.view.draw(0));
}
function flash(S) { const f = $('.pv-big'), us = S.act && V.GOOD.includes(S.big), home = (us ? A.O.M.side : 1 - A.O.M.side) === 0, k = A.kit[us ? A.O.M.side : 1 - A.O.M.side]; A.big = S.big; SND.bigSound(S.big, us ? true : home); f.hidden = false; f.textContent = S.big; f.style.background = k.body; f.style.color = k.ink; clearTimeout(A.ft); A.ft = setTimeout(() => { f.hidden = true; }, 1700); }
// Keeps every tag on screen and off the others. A choice that is out of view waits at the edge, with an arrow.
function place(at) {
  const a = A, S = a.S; if (S.act || !a.box) return; const m = S.men[S.me], vf = Math.min(74, Math.max(46, 2 * Math.atan(Math.tan(33 * Math.PI / 180) * a.h / a.w) * 180 / Math.PI)) * Math.PI / 180; a.half = Math.atan(Math.tan(vf / 2) * a.w / a.h);
  if (S.pins.every(p => p.v === 'talk')) { // face to face: the choices line up under the face, not over it
    const flat = a.h < 560, x = flat ? a.w * 0.76 : a.w / 2; let y = a.h - (flat ? 12 : a.foot + 6); for (let i = a.tags.length - 1; i >= 0; i--) { a.tags[i].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; a.tags[i].classList.add('loose'); y -= a.box[i][1] + 8; } return;
  }
  const L = at.map((q, i) => {
    const [w, h] = a.box[i], [px, py] = S.clip.pov.pins[i], rel = wrap(Math.atan2(py - m.y, px - m.x) - S.yaw - a.dy), out = !q.on || Math.abs(rel) > a.half * 1.02 ? Math.sign(rel) : 0;
    const x = out ? (out > 0 ? a.w - w / 2 - 8 : w / 2 + 8) : clamp(q.x, w / 2 + 8, a.w - w / 2 - 8), y = out ? a.h * 0.46 : q.y - 8; return { i, w, h, x, y: clamp(y, a.top + h, a.h - a.foot - 4), out, gap: Math.abs(q.x - x) };
  }).sort((p, q) => p.y - q.y);
  const hit = (p, q) => Math.abs(p.x - q.x) < (p.w + q.w) / 2 + 6 && p.y > q.y - q.h - 10 && q.y > p.y - p.h - 10;
  // stack upwards, so a tag never slides down over the player it points at; push the pile down only when it reaches the top
  for (let n = 0; n < 3; n++) { for (let i = L.length - 2; i >= 0; i--) for (let j = L.length - 1; j > i; j--) if (hit(L[i], L[j])) L[i].y = L[j].y - L[j].h - 10; for (let i = 0; i < L.length; i++) { L[i].y = Math.max(L[i].y, a.top + L[i].h); for (let j = 0; j < i; j++) if (hit(L[i], L[j])) L[i].y = L[j].y + L[i].h + 10; } }
  for (const p of L) {
    const t = a.tags[p.i], o = a.at[p.i], q = a.at[p.i] = o ? [o[0] + (p.x - o[0]) * 0.4, o[1] + (p.y - o[1]) * 0.4] : [p.x, p.y]; if (o && Math.hypot(p.x - q[0], p.y - q[1]) > 0.5) a.dirty = true;
    t.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-100%)`; t.classList.toggle('right', p.out > 0); t.classList.toggle('left', p.out < 0); t.classList.toggle('loose', !p.out && p.gap > p.w / 2 - 12);
  }
}

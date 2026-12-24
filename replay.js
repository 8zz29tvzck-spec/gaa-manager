// Plays highlight clips over the match screen: the stage, the clock, the scoreboard that waits for the clip, and the switch between 2D and 3D.
// app.js decides when a clip plays; this file never touches the match itself.
import { buildClip, kits, wanted, whole } from './highlights.js?v=20261224165913';
import { create2D } from './pitch2d.js?v=20261224165913';

const KEY = 'gaam.hl', calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches; let P = null, load3 = null, A = null;
export function prefs() { if (P) return P; let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {} return (P = { mode: ['off', '2d', '3d'].includes(s.mode) ? s.mode : calm() ? 'off' : '3d', scores: !!s.scores, cam: s.cam === 'behind' ? 'behind' : 'tv' }); }
export function setPref(k, v) { prefs()[k] = v; try { localStorage.setItem(KEY, JSON.stringify(P)); } catch {} if (k === 'mode') warm(); }
const get3D = () => (load3 ||= import('./pitch3d.js?v=20261224165913').catch(e => { load3 = null; throw e; })); // about 580 KB before compression, so only fetched by people who use it
export const warm = () => { if (prefs().mode === '3d') get3D().catch(() => {}); };
export const reel = (m, all) => m.ev.filter(e => (all ? wanted(e, false) || wanted(e, true) : wanted(e, prefs().scores)));
export const active = () => !!A;
export { wanted1 as wanted, whole };
function wanted1(e) { return wanted(e, prefs().scores); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), el = id => document.getElementById(id), score = s => `${s.g}-${String(s.p).padStart(2, '0')}`;

// teams: the two counties, home first. before: the score to show until the clip says otherwise. text(e): the commentary line for an event.
export function play({ m, teams, plays, before, text, onSound, onEnd }) {
  stop(); const zero = [{ g: 0, p: 0 }, { g: 0, p: 0 }];
  A = { m, teams, plays, text, onSound, onEnd, i: 0, kit: kits(teams[0].colours, teams[1].colours), shown: before || zero, t: 0, mark: 0, paused: false, clip: null, view: null, last: 0, raf: 0, ready: false, wait: 0 };
  const s = document.createElement('div'); s.className = 'hl'; s.id = 'hl'; s.dataset.noswipe = ''; s.setAttribute('role', 'dialog'); s.setAttribute('aria-label', 'Match highlight');
  s.innerHTML = `<div class="hl-top"><b id="hl-h"></b><span id="hl-tag"></span><b id="hl-a"></b></div><div class="hl-pitch" id="hl-pitch"></div><span class="hl-name" id="hl-name" hidden></span><div class="hl-flash" id="hl-flash" hidden></div>
    <div class="hl-foot"><div class="hl-bar"><i id="hl-bar"></i></div><p class="hl-cap" id="hl-cap" aria-live="polite"></p><div class="hl-ctl" id="hl-ctl"></div></div>`;
  document.body.append(s); A.el = s; s.addEventListener('click', click); A.ro = new ResizeObserver(size); A.ro.observe(el('hl-pitch')); board(); controls(); next(0);
}
function click(e) {
  const b = e.target.closest('button'), d = b?.dataset; if (!A) return; if (!b) { if (e.target.closest('.hl-pitch')) pause(); return; }
  if (d.h === 'pause') pause(); else if (d.h === 'skip') next(A.i + 1); else if (d.h === 'again') show(true); else if (d.h === 'end') end(); else if (d.h === 'cam') { setPref('cam', prefs().cam === 'tv' ? 'behind' : 'tv'); if (A.view) { A.view.view = prefs().cam; if (A.ready) draw(); } controls(); }
  else if (d.mode) { setPref('mode', d.mode); if (d.mode === 'off') return end(); controls(); remount(); }
}
function controls() {
  const p = prefs(), left = A.plays.length - A.i - 1; el('hl-ctl').innerHTML = `<button data-h="pause" aria-label="${A.paused ? 'Play' : 'Pause'}">${A.paused ? '▶' : '❚❚'}</button><button data-h="again" aria-label="Watch again">↺</button><button data-h="skip">Skip</button>${left > 0 ? '<button data-h="end">Skip all</button>' : ''}<span class="grow"></span>${p.mode === '3d' ? `<button data-h="cam">${p.cam === 'tv' ? 'Behind' : 'Side on'}</button>` : ''}<span class="hl-seg" role="group" aria-label="View">${[['off', 'Off'], ['2d', '2D'], ['3d', '3D']].map(([k, l]) => `<button data-mode="${k}" aria-pressed="${p.mode === k}">${l}</button>`).join('')}</span>`;
}
function board() { const [h, a] = A.shown; el('hl-h').innerHTML = `${esc(A.teams[0].short)} <span>${score(h)}</span>`; el('hl-a').innerHTML = `<span>${score(a)}</span> ${esc(A.teams[1].short)}`; }
function size() { if (!A?.view) return; const b = el('hl-pitch').getBoundingClientRect(), w = Math.round(b.width), h = Math.round(b.height); if (w && h) { A.view.resize(w, h, Math.min(devicePixelRatio || 1, 2)); if (A.ready) draw(); } }
async function mount() {
  const a = A, three = prefs().mode === '3d'; a.ready = false; a.view?.dispose(); a.view = null; const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); el('hl-pitch').replaceChildren(c); let v = null;
  if (three) { el('hl-tag').textContent = 'Loading 3D'; try { const mod = await get3D(); if (A !== a || !c.isConnected) return false; v = mod.create3D(c, { onLost: () => { if (A === a && a.view === v) flat(); } }); v.view = prefs().cam; } catch (e) { console.warn('3D is not available here', e); if (A === a && c.isConnected) flat(); return false; } }
  else v = create2D(c);
  a.view = v; return true;
}
function flat() { A.fell = true; setPref('mode', '2d'); controls(); remount(); } // no 3D on this device, or it was taken away: carry on in 2D
async function remount() { const a = A; if ((await mount()) && A === a && a.clip) show(false); }
function show(again) {
  const a = A; if (!a.clip) return; if (again) { a.t = 0; a.mark = 0; a.wait = 0; a.shown = a.pre; a.paused = false; flash(null); board(); controls(); }
  if (!a.view) return; try { a.view.load(a.clip, a.kit, a.teams.map(t => t.short)); } catch (e) { if (prefs().mode === '3d') return flat(); throw e; }
  a.ready = true; size(); const e = a.clip.e; el('hl-tag').textContent = `${e.min}'${a.plays.length > 1 ? ` · ${a.i + 1} of ${a.plays.length}` : ''}${a.fell ? ' · 2D' : ''}`; draw(); a.last = 0; cancelAnimationFrame(a.raf); if (!a.paused) a.raf = requestAnimationFrame(tick);
}
async function next(i) {
  const a = A; let clip = null; if (a.clip?.e.sc) { a.shown = a.clip.e.sc; board(); } // a skipped clip still counts
  for (; i < a.plays.length && !clip; i++) { try { clip = buildClip(a.m, a.plays[i], a.text(a.plays[i])); } catch (e) { console.warn('highlight', e); } if (clip) break; }
  if (!clip) return end();
  // points scored between clips are already known, but never the one this clip is about to show
  const at = a.m.ev.indexOf(a.plays[i]), prev = a.m.ev.slice(0, at).reverse().find(e => e.sc); if (prev) a.shown = prev.sc; a.pre = a.shown;
  Object.assign(a, { i, clip, t: 0, mark: 0, wait: 0 }); flash(null); board(); controls(); if (!a.view && !(await mount())) return; if (A === a) show(false);
}
function tick(now) {
  const a = A; if (!a || a.paused || !a.ready) return; const dt = a.last ? Math.min(0.05, (now - a.last) / 1000) : 0; a.last = now; const s = a.clip.shot; a.t += dt * (s && a.clip.close && a.t > s.t0 && a.t < s.t1 + 0.35 ? 0.5 : 1); // a shot at goal is over in half a second, so it plays at half speed
  if (a.t >= a.clip.dur) { a.t = a.clip.dur; a.wait += dt; if (a.wait > 0.9) return next(a.i + 1); }
  draw(); if (A === a) a.raf = requestAnimationFrame(tick);
}
function draw() {
  const a = A, L = a.clip.marks; while (a.mark < L.length && L[a.mark].t <= a.t + 1e-3) fire(L[a.mark++]);
  const n = a.view.draw(a.t), name = el('hl-name'), top = el('hl-pitch').offsetTop; if (n && n.y > 34 && !a.flashOn) { name.hidden = false; if (name.textContent !== n.name) name.textContent = n.name; name.style.transform = `translate(${n.x.toFixed(1)}px,${(n.y + top).toFixed(1)}px) translate(-50%,-100%)`; } else name.hidden = true;
  el('hl-bar').style.transform = `scaleX(${a.t / a.clip.dur})`;
}
function fire(k) {
  A.onSound?.(k, A.clip.e.side);
  if (k.sc) { A.shown = k.sc; board(); } if (k.txt) el('hl-cap').textContent = k.txt; const side = A.clip.e.side, c = A.kit[side];
  if (k.kind === 'score') flash({ goal: 'GOAL', two: 'TWO POINTS', point: 'POINT' }[k.kind2], c); else if (k.kind === 'wide') flash('WIDE'); else if (k.kind === 'save') flash('SAVED'); else if (k.kind === 'turn') flash(k.steal ? 'KICK-OUT WON' : 'TURNOVER'); else if (k.kind === 'card') flash('BLACK CARD'); else if (k.kind === 'strike' || k.kind === 'say') flash(null);
}
function flash(txt, c) { const f = el('hl-flash'); if (!f) return; A.flashOn = !!txt; f.hidden = !txt; if (!txt) return; f.textContent = txt; f.style.background = c ? c.body : '#17171a'; f.style.color = c ? c.ink : '#fff'; }
export function pause(on = !A?.paused) { if (!A) return; A.paused = on; A.last = 0; cancelAnimationFrame(A.raf); if (!on && A.ready) A.raf = requestAnimationFrame(tick); controls(); }
function end() { const f = A?.onEnd; stop(); f?.(); }
export function stop() { if (!A) return; const a = A; A = null; cancelAnimationFrame(a.raf); a.ro.disconnect(); a.view?.dispose(); a.el.remove(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && A && !A.paused) pause(true); });

// Help that stays out of the way: an optional tour, and one-line hints that point at things you have not used yet.
// What you have used or seen is remembered on this device (localStorage gaam.guide), not in the career.
import * as DG from './delegate.js?v=20261224170757';
import { CONFIG } from './config.js?v=20261224170757';

const KEY = 'gaam.guide', $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let M = null, ctx = null, open = null, tour = -1, timer = 0, session = 0;
function mem() {
  if (!M) { try { M = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { M = {}; } M.used = M.used || {}; M.seen = M.seen || {}; M.n = M.n || 0; M.at = M.at ?? 0; M.skip = M.skip || 0; }
  return M;
}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch {} };
export const hintsOn = () => !mem().off;
export function setHints(on) { if (on) delete mem().off; else mem().off = 1; keep(); if (!on) hide(); }

// ---------- things worth knowing about ----------
// sel: the control a hint points at. used: a tap that counts as using it. has: already used in this career.
// when: only worth saying now. go: where "Show me" takes you, and to: what it points at there (sel if left out).
const go = o => S => Object.assign(S, { more: null, sel: null }, o), tac = w => w.tactics?.[w.user] || {}, page = k => `.tiles [data-page="${k}"]`;
const FEATURES = [
  { k: 'ahead', t: 'Sim ahead', d: 'Play several weeks in one go. It stops when something needs you.', sel: '#main .cta [data-act="ahead"]', used: d => d.simto, go: go({ tab: 'home' }) },
  { k: 'train', t: 'Weekly training', d: 'Pick what the week is for. Hard work now can cost you legs on Sunday.', sel: '.traincard .opts', used: d => d.train, go: go({ tab: 'home' }) },
  { k: 'aim', t: 'Season targets', d: 'Choose a safe, solid or bold target. Bolder ones please the board more, and miss more often.', sel: '[data-aim],[data-aimbig]', used: d => d.aim || d.aimbig, go: go({ tab: 'home' }), to: '.tgts' },
  { k: 'tac', t: 'Tactics', d: 'Set how you attack, defend and treat kick-outs. Each setting has a team it suits.', sel: '[data-sq="tactics"]', used: d => d.tac, go: go({ tab: 'squad', squad: 'tactics', tv: 'base' }), to: '#main .seg' },
  { k: 'plays', t: 'Playbook', d: 'Carry a few set plays. They get better with use, and easier for others to read.', sel: '[data-tv="plays"]', used: d => d.play, has: w => Object.values(tac(w).plays || {}).some(Boolean), go: go({ tab: 'squad', squad: 'tactics', tv: 'plays' }), to: '[data-play]' },
  { k: 'design', t: 'Design a play', d: 'Pick who finishes it, what he goes for and who runs the dummies. Your side will use it.', sel: '[data-design="new"]', used: d => d.design, has: w => w.pb?.mine?.length, go: go({ tab: 'squad', squad: 'tactics', tv: 'plays' }) },
  { k: 'late', t: 'Match plan', d: 'Decide now what your side does when ahead or behind late on, and who follows their best forward.', sel: '[data-tv="late"]', used: d => d.tac && /^(mark|lead|chase):/.test(d.tac), go: go({ tab: 'squad', squad: 'tactics', tv: 'late' }), to: '[data-tac^="mark"]' },
  { k: 'shout', t: 'Shouts and called plays', d: 'Shout from the sideline, or call the next play, while you watch a match.', sel: '[data-box="shout"]', used: d => d.shout || d.callplay, where: 'In a live match, under the score.' },
  { k: 'talks', t: 'Talks', d: 'Players from other counties with a link to yours can declare for you. You have a few evenings a week to ring them.', sel: '[data-sq="talks"]', used: d => d.ring || d.talk, when: w => w.mv?.free?.length && w.wk < 10, go: go({ tab: 'squad', squad: 'talks' }) },
  { k: 'lead', t: 'Leadership group', d: 'Your senior players run the dressing room. Pick a captain and call a meeting when something is wrong.', sel: '[data-sq="lead"]', used: d => d.meet || d.lpick, go: go({ tab: 'squad', squad: 'lead' }) },
  { k: 'staff', t: 'Let your team decide', d: 'Your backroom team can take the small decisions. You choose which ones to hand over.', about: 'Hand small decisions to your backroom team.', sel: '#main [data-act="staff"]', used: d => d.duty, has: w => Object.values(DG.get(w).on).some(Boolean), when: (w, c) => c.todo >= 3, go: go({ tab: 'inbox' }) },
  { k: 'clubs', t: 'Club games', d: 'Your season is over, but next year\'s panel is out there. Go and watch a club game.', sel: '[data-watch="new"]', used: d => d.watch, go: go({ tab: 'home' }) },
  { k: 'saveplan', t: 'Saved game plans', d: 'Save your set-up as a plan, then switch back to it in one tap.', sel: '[data-tv="saved"]', used: d => d.saveplan, when: w => w.wk > 5, go: go({ tab: 'squad', squad: 'tactics', tv: 'saved' }) },
  { k: 'race', t: 'All-Stars race', d: 'See who is in line for Footballer of the Year, and which of your men are in it.', sel: page('race'), used: d => d.page === 'race' || d.act === 'race', when: w => w.wk > 6, go: go({ tab: 'more' }) },
  { k: 'county', t: 'Look at any county', d: 'See any panel in the country, with ratings and results.', sel: page('county'), used: d => d.county || d.page === 'county', go: go({ tab: 'more' }) },
  { k: 'find', t: 'Find anything', d: 'Type a surname, a county or a page. It also lists every page in the game.', sel: '#top [data-act="find"]', used: d => d.act === 'find', go: go({ tab: 'home' }) },
  { k: 'pro', t: 'Be a player', d: 'The other way to play: one career, from school to the county jersey. It has its own save.', sel: '#main [data-act="pro"]', used: d => d.act === 'pro', go: go({ tab: 'more' }) },
  { k: 'swipe', t: 'Swipe between pages', d: 'Swipe left or right to move between pages.', sel: '#tabs', used: () => false, when: (w, c) => c.swipe && matchMedia('(pointer: coarse)').matches, quiet: true },
];
const BY = Object.fromEntries(FEATURES.map(f => [f.k, f]));
const isUsed = (f, w) => !!mem().used[f.k] || !!f.has?.(w);
export const untried = w => FEATURES.filter(f => !f.quiet && !isUsed(f, w));
export const tried = w => FEATURES.filter(f => !f.quiet && isUsed(f, w));

// Called for every tap, before the game acts on it.
export function tapped(d) {
  const m = mem(); let hit = false;
  for (const f of FEATURES) if (!m.used[f.k] && f.used(d)) { m.used[f.k] = 1; hit = true; if (m.seen[f.k]) m.skip = 0; } // hints are landing, so keep the normal pace
  if (hit) keep();
  if (open && d.guide === undefined) hide();
}

// ---------- hints ----------
const C = CONFIG.guide;
// Weeks to leave between hints. It doubles for every few hints in a row that you pass over.
const gap = () => C.gap * 2 ** Math.min(3, Math.floor(mem().skip / C.patience));
const QUIET = ['live', 'story', 'talk', 'winter', 'review', 'night', 'cup', 'skill', 'mini', 'backup', 'find', 'prematch'];
function onScreen(sel) {
  for (const el of document.querySelectorAll(sel)) {
    if (el.disabled || el.closest('[inert]')) continue;
    const r = el.getBoundingClientRect(); if (!r.width || r.top < 60 || r.bottom > innerHeight) continue;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (top && (el.contains(top) || top.contains(el))) return el;
  }
  return null;
}
function look() {
  timer = 0; const c = ctx(), m = mem(), w = c.W;
  if (m.off || open || tour >= 0 || !w?.user || c.busy || document.hidden || !$('#toast').hidden) return;
  if ($('[data-guide="tour"]') || (c.O && QUIET.includes(c.O.kind)) || document.activeElement?.matches?.('input,textarea')) return;
  if (session && m.n === session) return; // one a week at the very most
  if (m.n < C.first || (m.at && m.n - m.at < gap())) return;
  for (const f of FEATURES) {
    if (m.seen[f.k] || isUsed(f, w) || (f.when && !f.when(w, c))) continue;
    const el = onScreen(f.sel); if (!el) continue;
    m.seen[f.k] = 1; m.at = session = m.n; m.skip++; keep(); show(f, el, false); return;
  }
}
const soon = ms => { clearTimeout(timer); timer = setTimeout(look, ms); };
function show(f, el, asked) {
  open = { f, sel: asked ? f.to || f.sel : f.sel };
  $('#guide').innerHTML = `<div class="hint" role="status"><i class="tip" aria-hidden="true"></i><b>${esc(f.t)}</b><p>${esc(asked && f.about ? f.about : f.d)}</p><div class="hintfoot"><button data-guide="ok">Got it</button>${!asked && f.go && f.to ? `<button data-guide="show" data-v="${f.k}">Show me</button>` : ''}${asked ? '' : '<button class="quiet" data-guide="off">Turn hints off</button>'}</div></div>`;
  place(el);
}
function place(el = open && [...document.querySelectorAll(open.sel)].find(x => x.getBoundingClientRect().width)) {
  const box = $('#guide .hint'); if (!box) return;
  const r = el?.getBoundingClientRect(); if (!r || r.bottom < 40 || r.top > innerHeight - 10) return hide();
  const h = box.offsetHeight, wd = box.offsetWidth, below = r.bottom + h + 20 < innerHeight - 70 || r.top < h + 70, mid = r.left + r.width / 2;
  const x = Math.max(12, Math.min(innerWidth - wd - 12, mid - wd / 2)), y = below ? Math.min(r.bottom + 10, innerHeight - h - 12) : r.top - h - 10;
  Object.assign(box.style, { left: `${x}px`, top: `${y}px` }); box.classList.toggle('up', below);
  box.style.setProperty('--tip', `${Math.max(16, Math.min(wd - 16, mid - x))}px`);
}
function hide() { open = null; if (tour < 0 && $('#guide')) $('#guide').innerHTML = ''; }
function reveal(f) {
  hide(); const c = ctx(); f.go(c.S); c.close(); c.render();
  if (f.fold) { const d = $(`details[data-fold="${f.fold}"]`); if (d) d.open = true; }
  const el = $(f.to || f.sel); if (!el) return;
  el.scrollIntoView({ block: 'center' }); requestAnimationFrame(() => show(f, el, true));
}

// ---------- the tour ----------
const STEPS = [
  { t: 'Home is your week', d: 'Your next match sits at the top. Below it are decisions, targets and training.', go: { tab: 'home' }, sel: '#main .hero' },
  { t: 'Your inbox', d: 'Decisions and news land here. Dismiss what you don\'t care about, and the important ones stay.', go: { tab: 'inbox' }, sel: '#main .card' },
  { t: 'Pick your side', d: 'Tap a jersey to change who wears it, or let the game pick the strongest fifteen.', go: { tab: 'squad', squad: 'team' }, sel: '#main [data-act="autopick"]' },
  { t: 'Set your tactics', d: 'Each setting says what it is good and bad for. The one you start with is safe.', go: { tab: 'squad', squad: 'tactics', tv: 'base' }, sel: '#main .card' },
  { t: 'Tables and draws', d: 'The league, your province, Sam Maguire and the Tailteann Cup.', go: { tab: 'tables', tbl: 'league' }, sel: '#main .card' },
  { t: 'Everything else', d: 'Your story, records, other counties, settings and backups.', go: { tab: 'more' }, sel: '#main .tiles' },
  { t: 'Ready to go', d: 'This bar is on every page and always moves you on. Lost something? The magnifying glass at the top finds any player, county or page.', go: { tab: 'home' }, sel: '#main .cta' },
];
export const touring = () => tour >= 0;
function step(i) {
  hide(); tour = i; const s = STEPS[i], c = ctx();
  Object.assign(c.S, { more: null }, s.go); c.close(); scrollTo(0, 0); c.render();
}
function drawStep() {
  const s = STEPS[tour]; let el = $(s.sel); if (s.up) el = el?.closest(s.up);
  if (el && !el.closest('.cta')) { const r = el.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 260) scrollBy(0, r.top - 110); }
  const r = el?.getBoundingClientRect() || { left: 0, top: 0, width: 0, height: 0, bottom: 0 }, n = STEPS.length, p = 6;
  const hL = Math.max(4, r.left - p), hR = Math.min(innerWidth - 4, r.left + r.width + p);
  const hTop = Math.max(0, r.top - p), hBot = Math.min(innerHeight, r.bottom + p), last = tour === n - 1, first = !$('#guide .tour');
  $('#guide').innerHTML = `<div class="scrim"></div><div class="spot" style="left:${hL}px;top:${hTop}px;width:${Math.max(0, hR - hL)}px;height:${Math.max(0, hBot - hTop)}px"></div>
  <div class="tour${first ? ' in' : ''}" role="dialog" aria-modal="true" aria-labelledby="tour-t"><p class="sub">${tour + 1} of ${n}</p><h2 id="tour-t" tabindex="-1">${esc(s.t)}</h2><p>${esc(s.d)}</p><div class="tourfoot">${tour ? '<button class="btn alt" data-guide="back">Back</button>' : '<button class="btn alt" data-guide="end">Skip</button>'}<button class="btn" data-guide="${last ? 'end' : 'next'}">${last ? 'Done' : 'Next'}</button></div>${tour && !last ? '<button class="link" data-guide="end">Skip the rest</button>' : ''}</div>`;
  const box = $('#guide .tour'), h = box.offsetHeight, above = hBot + 20 + h > innerHeight && hTop - 20 - h >= 0;
  const end = above ? hBot : Math.min(hBot, innerHeight - h - 20); // on a small phone, light up as much as fits and never cover it
  $('#guide .spot').style.height = `${Math.max(0, end - hTop)}px`;
  box.style.top = `${above ? hTop - 12 - h : end + 12}px`;
  $('#tour-t').focus({ preventScroll: true });
}
function endTour() { tour = -1; mem().tour = 'done'; keep(); $('#guide').innerHTML = ''; ctx().render(); }

// A brand new career on a device that has not seen the tour gets a card on Home. Nothing opens by itself.
export function freshCareer() { if (!mem().tour) { mem().tour = 'offer'; keep(); } }
export const offer = w => (mem().tour === 'offer' && w.wk < 2 && w.year === CONFIG.startYear && tour < 0 ? `<section class="card guideoffer"><h2>New here?</h2><p>Take a one-minute look around, or work it out as you go.</p><div class="actions"><button class="btn alt" data-guide="tour">Show me around</button><button class="btn alt" data-guide="no">No thanks</button></div></section>` : '');

// Taps on anything of ours.
export function act(k, v) {
  if (k === 'tour') step(0);
  else if (k === 'next') step(tour + 1);
  else if (k === 'back') step(tour - 1);
  else if (k === 'end') endTour();
  else if (k === 'no') { mem().tour = 'no'; keep(); ctx().render(); }
  else if (k === 'ok') hide();
  else if (k === 'off') { setHints(false); ctx().toast('Hints are off. Turn them back on under More, Help and tour.'); }
  else if (k === 'show' && BY[v]) reveal(BY[v]);
}
export function helpPage(w) {
  const a = untried(w), b = tried(w);
  return `<section class="card"><h2>Tour</h2><p>A one-minute look around the main pages.</p><div class="actions"><button class="btn alt" data-guide="tour">Start the tour</button></div></section>
  <section class="card"><h2>Hints</h2>${`<div class="seg" role="group" aria-label="Hints"><button data-hints="1" aria-pressed="${hintsOn()}">On</button><button data-hints="0" aria-pressed="${!hintsOn()}">Off</button></div>`}<p class="sub">Now and then, a short note points at something you haven't used. Each one shows once, never during a match, and they get rarer if you ignore them.</p></section>
  <section class="card"><h2>Not tried yet</h2>${a.length ? `<ul class="list tryout">${a.map(f => `<li><div class="grow"><b>${esc(f.t)}</b><br><span class="sub">${esc(f.about || f.d)}${f.where ? ` ${esc(f.where)}` : ''}</span></div>${f.go ? `<button class="link" data-guide="show" data-v="${f.k}" aria-label="Show me: ${esc(f.t)}">Show me</button>` : ''}</li>`).join('')}</ul>` : '<p class="empty">You have used everything on the list.</p>'}</section>
  ${b.length ? `<section class="card"><h2>Already used</h2><p class="sub">${b.map(f => esc(f.t)).join(', ')}.</p></section>` : ''}`;
}

// ---------- wiring ----------
// get() returns { W, S, O, busy, todo, swipe, render, close, toast, seg }.
export function init(get) {
  ctx = get;
  let t = 0; const move = () => { if (open) { cancelAnimationFrame(t); t = requestAnimationFrame(() => open && place()); } else if (tour < 0) soon(900); };
  addEventListener('scroll', move, true); addEventListener('resize', () => (tour >= 0 ? drawStep() : move()));
  document.addEventListener('click', e => { if (open && !e.target.closest('.hint') && !e.target.closest('button')) hide(); }); // a tap anywhere puts it away
  document.addEventListener('keydown', e => { if (e.key !== 'Escape' || (!open && tour < 0)) return; e.stopImmediatePropagation(); if (tour >= 0) endTour(); else hide(); }, true);
}
// After every redraw: count the weeks as they pass, keep the tour in place, and see if a hint fits.
export function after() {
  const c = ctx(), w = c.W; if (!w?.user) return;
  if (tour >= 0) return drawStep();
  const m = mem(), k = `${w.year}/${w.wk}`;
  if (m.wk !== k) { if (m.wk) m.n++; m.wk = k; keep(); }
  if (open) { if ($(open.sel)) place(); else hide(); } else soon(900);
}

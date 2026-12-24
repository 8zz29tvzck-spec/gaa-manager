// Touch swipes. Everything here is a shortcut for a button that is already on screen: a swipe ends by clicking that button,
// so taps, keyboards and screen readers use the same path, and app.js needs no gesture state.
//   Pages:   swipe sideways to move along the tabs at the top of the page, then on to the next main tab. On a player,
//            a result or your staff, swipe right to go back. In a live match, swipe to change view.
//   Choices: with two choices, swipe towards the one you want. With more, slide a row to the right.
//   Inbox:   slide a message left to dismiss it, if it can wait.
// Choices cannot be undone, so they need a long drag and never react to a quick flick. Dragging back cancels.
const EDGE = 24;       // leave the screen edges to the phone's own back gesture
const LOCK = 10;       // movement before a drag counts as sideways
const PAGE = 72, FLICK = 0.5, FLICK_MIN = 32;
const ROWS = ['choose', 'ans', 'fall', 'pitch', 'word'].map(k => `.sheet .opts button[data-${k}]:not(:disabled)`).join(',');
const IGNORE = '.dz,canvas,input,textarea,select,.seg,.mctl,.sbar,.hl,[data-noswipe]';
const BACK = '.sheet[data-kind=county],.sheet[data-kind=counties],.sheet[data-kind=race],.sheet[data-kind=book],.sheet[data-kind=you],.sheet[data-kind=player],.sheet[data-kind=fx],.sheet[data-kind=career],.sheet[data-kind=staff]';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, r = document) => r.querySelector(s);
export const swipeOn = () => { try { return localStorage.getItem('gaam.swipe') !== 'off'; } catch { return true; } };
export function setSwipe(on) { try { on ? localStorage.removeItem('gaam.swipe') : localStorage.setItem('gaam.swipe', 'off'); } catch {} sync(); }
const sync = () => document.documentElement.toggleAttribute('data-swipe', swipeOn());

let g = null;          // the gesture in progress
let quietUntil = 0;    // swallow the tap a browser may send after a swipe

const label = b => (b.dataset.name || b.title.replace(/ \(\d\)$/, '') || b.textContent).trim();
const viewTabs = root => [...(root?.querySelectorAll('.vtabs button') || [])];
const current = list => list.findIndex(b => b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-current') === 'page');

// Where a page swipe leads. dir 1 = forwards (finger moves left), -1 = backwards. Returns { label, go } or null.
function pageTarget(dir) {
  const sheet = $('.sheet');
  if (sheet?.matches('.match')) { const t = viewTabs(sheet), b = t[current(t) + dir]; return b ? { label: label(b), go: () => b.click() } : null; }
  if (sheet) { const b = $('.sbar button', sheet); return dir < 0 && b ? { label: 'Back', go: () => b.click() } : null; }
  const t = viewTabs($('#main')), b = t[current(t) + dir];
  if (b) return { label: label(b), go: () => b.click() };
  const main = [...document.querySelectorAll('#tabs button')], m = main[current(main) + dir];
  if (!m) return null;
  // land on the near end of the next page's own tabs, so swiping back always retraces your steps
  return { label: label(m), go: () => { m.click(); const n = viewTabs($('#main')), x = dir > 0 ? n[0] : n[n.length - 1]; if (x && x.getAttribute('aria-pressed') !== 'true') x.click(); } };
}

function begin(target, dir) {
  const sheet = target.closest('.sheet');
  if (sheet) {
    const pair = $('.pair', sheet);
    if (pair) { const [l, r] = pair.querySelectorAll('button'); return { kind: 'pair', host: sheet, move: $('.deck', sheet) || pair, left: l, right: r }; }
    const row = target.closest(ROWS);
    if (row) return { kind: 'row', host: row.parentElement, move: row, right: row };
    if (target.closest('.sbody') && (sheet.matches('.match') || sheet.matches(BACK))) return { kind: 'page', host: $('.sbody', sheet) };
    return null;
  }
  const drop = target.closest('#main li[data-drop]');
  if (drop && dir > 0) return { kind: 'row', host: drop, move: $('button', drop), left: $('.drop', drop) };
  return !$('#sheet').firstElementChild && document.body.matches(':not(.onboard)') && target.closest('#main') ? { kind: 'page', host: $('#main') } : null;
}

// The pill at the edge names where the swipe leads, and fills in once letting go will do it.
let pill = null;
function showPill(text, side, armed) {
  if (!pill) { pill = document.createElement('div'); pill.id = 'swipe-pill'; pill.setAttribute('aria-hidden', 'true'); document.body.append(pill); }
  pill.hidden = false; pill.textContent = text; pill.className = side + (armed ? ' armed' : '');
}
const hidePill = () => { if (pill) pill.hidden = true; };

function paint() {
  const { dx, kind } = g, dir = dx < 0 ? 1 : -1, w = innerWidth;
  if (kind === 'page') {
    if (g.dir !== dir) { g.dir = dir; g.to = pageTarget(dir); }
    g.armed = !!g.to && Math.abs(dx) >= PAGE;
    if (!calm.matches) g.host.style.setProperty('--sx', `${(g.to ? 0.4 : 0.12) * dx}px`);
    g.to ? showPill(g.to.label, dir > 0 ? 'right' : 'left', g.armed) : hidePill();
    return;
  }
  const b = dx < 0 ? g.left : g.right, need = Math.min(150, w * (kind === 'pair' ? 0.32 : 0.36));
  g.btn = b; g.armed = !!b && Math.abs(dx) >= need;
  const x = b ? dx : dx * 0.12;
  if (!calm.matches && g.move) g.move.style.transform = kind === 'pair' ? `translateX(${x * 0.6}px) rotate(${x * 0.012}deg)` : `translateX(${x}px)`;
  for (const o of [g.left, g.right]) if (o) { o.classList.toggle('toward', o === b); o.classList.toggle('armed', o === b && g.armed); o.style.setProperty('--p', o === b ? Math.min(1, Math.abs(dx) / need).toFixed(2) : 0); }
  if (kind === 'row') { g.host.classList.toggle('sliding', !!b); g.host.classList.toggle('armed', g.armed); g.host.dataset.hint = g.left ? (g.armed ? 'Let go to dismiss' : 'Dismiss') : g.armed ? 'Let go to pick' : 'Pick'; }
}

function settle(s, animate) {
  hidePill();
  for (const o of [s.left, s.right]) if (o) { o.classList.remove('toward', 'armed'); o.style.removeProperty('--p'); }
  if (s.kind === 'page') {
    const x = parseFloat(s.host.style.getPropertyValue('--sx')) || 0; s.host.classList.remove('swiping'); s.host.style.removeProperty('--sx');
    if (animate && x && !calm.matches) for (const el of moving(s.host)) el.animate([{ transform: `translateX(${x}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
    return;
  }
  const done = () => { s.host.classList.remove('sliding', 'armed'); if (s.kind === 'row') delete s.host.dataset.hint; };
  const from = s.move?.style.transform; if (s.move) s.move.style.transform = '';
  if (animate && from && !calm.matches) s.move.animate([{ transform: from }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }).onfinish = done; else done();
}
const moving = host => [...host.children];

function commit(s) {
  if (s.kind === 'page') {
    settle(s, false); s.to.go();
    const host = s.host.isConnected ? s.host : null;
    if (host && !calm.matches) for (const el of moving(host)) el.animate([{ transform: `translateX(${s.dir * 32}px)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' });
    return;
  }
  const finish = () => { settle(s, false); if (s.btn.isConnected) s.btn.click(); };
  if (calm.matches || !s.move) return finish();
  busy = true;
  const out = s.move.animate([{ transform: s.move.style.transform }, { transform: `translateX(${Math.sign(s.dx) * innerWidth}px)` }], { duration: 150, easing: 'ease-in', fill: 'forwards' });
  setTimeout(() => { busy = false; finish(); out.cancel(); }, 150);
}
let busy = false;      // a choice is on its way out: ignore everything until it lands

function end(ok) {
  const s = g; g = null; if (!s?.on) return;
  quietUntil = performance.now() + 350;
  const flick = s.kind === 'page' && s.to && Math.abs(s.dx) >= FLICK_MIN && Math.abs(s.v) >= FLICK && Math.sign(s.v) === Math.sign(s.dx);
  if (ok && s.host.isConnected && (s.armed || flick)) commit(s); else settle(s, true);
}

export function initSwipe() {
  sync();
  document.addEventListener('pointerdown', e => {
    if (!e.isPrimary) { if (g) end(false); return; }  // a second finger means zoom, not swipe
    g = null;
    if (busy || e.pointerType === 'mouse' || !swipeOn() || e.clientX < EDGE || e.clientX > innerWidth - EDGE) return;
    if (e.target.closest(IGNORE)) return;
    if (e.target.closest('#main,.sheet')) g = { from: e.target, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, v: 0, lx: e.clientX, lt: e.timeStamp };
  });
  document.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.on) {
      if (Math.abs(dy) > LOCK && Math.abs(dy) >= Math.abs(dx)) { g = null; return; }
      if (Math.abs(dx) < LOCK || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      const s = g.from.isConnected && begin(g.from, dx < 0 ? 1 : -1); // which gesture this is depends on where it started and which way it goes
      if (!s) { g = null; return; }
      Object.assign(g, s);
      g.on = true; g.x += Math.sign(dx) * LOCK; g.host.classList.add('swiping');
      try { g.host.setPointerCapture(e.pointerId); } catch {}
    }
    if (!g.host.isConnected) return end(false);
    const dt = e.timeStamp - g.lt; if (dt > 0) { g.v = 0.6 * (e.clientX - g.lx) / dt + 0.4 * g.v; g.lx = e.clientX; g.lt = e.timeStamp; }
    g.dx = e.clientX - g.x; paint();
  });
  document.addEventListener('pointerup', e => { if (g && e.pointerId === g.id) { if (e.timeStamp - g.lt > 90) g.v = 0; end(true); } });
  document.addEventListener('pointercancel', e => { if (g && e.pointerId === g.id) end(false); });
  document.addEventListener('click', e => { if (e.isTrusted && (busy || performance.now() < quietUntil)) { e.preventDefault(); e.stopPropagation(); } }, true);
}

// Two choices side by side: the left one is a swipe left, the right one a swipe right. a and b are [attributes, label, detail].
export const pairButtons = (a, b) => `<div class="pair" role="group" aria-label="Your choice">${[a, b].map(([at, l, d], i) => `<button ${at}><span class="dir" aria-hidden="true">${i ? '→' : '←'}</span><b>${l}</b>${d ? `<span class="sub">${d}</span>` : ''}</button>`).join('')}</div>`;
export const swipeTip = many => `<p class="sub swipetip">${many ? 'Tap a choice, or slide it to the right.' : 'Swipe towards your choice, or tap it.'}</p>`;

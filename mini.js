// Mini games: hurling frees and camogie shots at goal. Each is a quick score to beat, played with one swipe.
// They stand on their own: nothing here touches a football career. strike() and shot() are pure, so they can be tested.
import { rng } from './rng.js?v=20261224140132';

export const GAMES = {
  hurling: { n: 'Hurling: over the bar', d: 'Ten frees, further out each time. Swipe up to strike: direction aims, length is power. Mind the wind.', max: 10, goes: 10 },
  camogie: { n: 'Camogie: shot at goal', d: 'Ten one-on-ones. Swipe towards the corner you want. 3 for a goal, 1 over the bar, and the keeper gets sharper.', max: 30, goes: 10 },
};
const GOAL = 6.5, BAR = 2.5, POST = 7, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- rules ----------
export function frees(seed) { const r = rng(`frees|${seed}`); return Array.from({ length: 10 }, (_, i) => ({ d: Math.round(24 + i * 5 + r.int(-3, 3)), side: r.int(-1, 1) * r.int(6, 16), wind: Math.round(r.normal(0, 1.2 + i * 0.28) * 10) / 10 })); }
// aim: metres left or right of centre at the goal; pow: 0 to 1; wob: -1 to 1, the luck in the strike.
export function strike(k, aim, pow, wob = 0) {
  const range = 18 + pow * 82, over = Math.max(0, pow - 0.86) * 26;
  const x = aim + k.wind * (k.d / 45) ** 2 * 0.9 + wob * (0.6 + k.d * 0.028 + over);
  const h = 0.85 * k.d - 0.85 * k.d * k.d / range; // height as it reaches the posts
  const wide = Math.abs(x) > GOAL / 2 - 0.05, hit = !wide && h > BAR ? 'point' : h <= 0 ? 'short' : wide ? 'wide' : 'saved';
  return { x, h, range, hit, pts: hit === 'point' ? 1 : 0 };
}
// tx: -1 to 1 across the goal, ty: 0 to 1.4 of the bar's height, pow 0 to 1. The keeper reads it, then dives.
export function shot(i, tx, ty, pow, wob = 0, read = 0.5) {
  const spray = Math.max(0, pow - 0.8) * 5 + 0.25, x = tx * GOAL / 2 + wob * spray, y = Math.max(0.1, ty * BAR + wob * spray * 0.35);
  const time = 14 / (14 + pow * 24), react = 0.33 - i * 0.012 - read * 0.05, reach = 0.65 + Math.max(0, time - react) * (6 + i * 0.3);
  const wide = Math.abs(x) > GOAL / 2, over = y > BAR, saved = !wide && !over && Math.hypot(x, (y - 1.1) * 1.25) < reach;
  const hit = wide ? 'wide' : over ? 'point' : saved ? 'saved' : 'goal';
  return { x, y, time, keeper: clamp(x, -reach, reach), hit, pts: hit === 'goal' ? 3 : hit === 'point' ? 1 : 0 };
}
const KEY = k => `gaam.mini.${k}`;
export const best = k => { try { return +localStorage.getItem(KEY(k)) || 0; } catch { return 0; } };
const setBest = (k, v) => { try { localStorage.setItem(KEY(k), v); } catch {} };

// ---------- playing ----------
const SAY = { point: ['Over the black spot.', 'White flag.', 'Between the posts.'], short: ['Dropped short.'], wide: ['Wide.', 'Drifted wide.'], saved: ['Batted down on the line.'], goal: ['Goal! Green flag.', 'Buried.', 'No chance for the keeper.'] };
export const shell = k => `<section class="card" style="padding:0;overflow:hidden"><div class="mg" data-noswipe><canvas aria-label="${GAMES[k].n}. ${GAMES[k].d}"></canvas></div></section>
  <section class="card"><div class="row"><b class="grow" id="mgsay" role="status">${GAMES[k].d}</b></div><div class="row wrap" style="margin-top:8px"><span class="chip on" id="mgsc"></span><span class="chip" id="mgbest"></span><span class="grow"></span><button class="btn alt sm" data-mg="${k}">Start again</button></div></section>`;

export function mount(root, kind) {
  const cv = root.querySelector('.mg canvas'), c = cv.getContext('2d'), $ = s => root.querySelector(s);
  const seed = Date.now() % 1e9, r = rng(seed), list = frees(seed), G = { i: 0, pts: 0, marks: [], fly: null, drag: null, t: 0 };
  let w = 0, h = 0, raf = 0, live = true;
  const size = () => { const dpr = Math.min(3, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const say = t => { $('#mgsay').textContent = t; };
  const score = () => { const g = GAMES[kind]; $('#mgsc').textContent = `Score ${G.pts}/${g.max} · ${Math.min(G.i + 1, g.goes)} of ${g.goes}`; $('#mgbest').textContent = `Best ${best(kind)}`; };
  const shotNow = () => (kind === 'hurling' ? list[Math.min(G.i, 9)] : { d: 14, side: 0, wind: 0 });
  // Camera sits behind the ball. The view narrows with distance so the posts stay easy to see.
  const cam = k => { const f = k.d * w * (kind === 'camogie' ? 0.68 : clamp(0.40 - k.d * 0.0022, 0.2, 0.36)) / GOAL, H = kind === 'camogie' ? 1.9 : 3.6, at = f / k.d, back = H * at * k.d / Math.max(20, h * 0.5 - H * at); const hor = h * (kind === 'camogie' ? 0.36 : 0.4);
    return (x, y, z) => { const s = at * (k.d + back) / (z + back); return [w / 2 + x * s, hor + (H - y) * s, s]; }; };
  function draw() {
    const k = shotNow(), P = cam(k), hor = P(0, 0, 400)[1];
    const sky = c.createLinearGradient(0, 0, 0, hor); sky.addColorStop(0, '#8fbfe0'); sky.addColorStop(1, '#dfeaf0'); c.fillStyle = sky; c.fillRect(0, 0, w, hor + 2);
    // the bank behind the goal
    const top = P(0, 7, k.d + 26)[1], bot = P(0, 0, k.d + 24)[1]; c.fillStyle = '#51606b'; c.fillRect(0, top, w, bot - top);
    const cr = rng('crowd'), cols = kind === 'hurling' ? ['#f2c230', '#1f6f43', '#e8e8e8', '#a32638'] : ['#7b3fa0', '#e8e8e8', '#f08a24', '#2f6fb5']; for (let i = 0; i < 260; i++) { c.fillStyle = cr.pick(cols); c.globalAlpha = 0.85; c.fillRect(cr.next() * w, top + 3 + cr.next() * (bot - top - 8), 3, 4); } c.globalAlpha = 1;
    // striped grass
    for (let z = -4; z < k.d + 24; z += 4) { const a = P(0, 0, z)[1], b = P(0, 0, z + 4)[1]; c.fillStyle = (Math.round(z / 4) & 1) ? '#2f8a4a' : '#2a7f43'; c.fillRect(0, Math.min(b, h), w, Math.max(0, Math.min(a, h + 200) - b) + 1); }
    c.strokeStyle = '#ffffffcc'; c.lineWidth = 2; const line = (x1, y1, z1, x2, y2, z2) => { const a = P(x1, y1, z1), b = P(x2, y2, z2); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
    line(-45, 0, k.d, 45, 0, k.d); line(-7, 0, k.d - 4.5, 7, 0, k.d - 4.5); line(-7, 0, k.d - 4.5, -7, 0, k.d); line(7, 0, k.d - 4.5, 7, 0, k.d); line(-9.5, 0, k.d - 13, 9.5, 0, k.d - 13); line(-9.5, 0, k.d - 13, -9.5, 0, k.d); line(9.5, 0, k.d - 13, 9.5, 0, k.d);
    // net, posts
    c.strokeStyle = '#ffffff55'; c.lineWidth = 1; for (let i = 0; i <= 13; i++) line(-GOAL / 2 + i * 0.5, 0, k.d + 1.5, -GOAL / 2 + i * 0.5, BAR, k.d); for (let y = 0; y <= BAR; y += 0.5) line(-GOAL / 2, y, k.d + 1, GOAL / 2, y, k.d + 1);
    c.strokeStyle = '#fff'; c.lineWidth = Math.max(2.5, P(0, 0, k.d)[2] * 0.12); c.lineCap = 'round'; line(-GOAL / 2, 0, k.d, -GOAL / 2, POST, k.d); line(GOAL / 2, 0, k.d, GOAL / 2, POST, k.d); line(-GOAL / 2, BAR, k.d, GOAL / 2, BAR, k.d);
    const F = G.fly, q = F ? clamp((G.t - F.t0) / F.dur, 0, 1.25) : 0;
    // keeper
    { const kx = F && kind === 'camogie' ? F.res.keeper * clamp((q - 0.3) / 0.6, 0, 1) : Math.sin(G.t / 700) * 0.25, lean = F && kind === 'camogie' ? clamp(kx / 2, -1, 1) : 0; man(P, kx, k.d - 0.3, lean, kind === 'camogie' ? '#f08a24' : '#f2c230'); }
    // ball, with its shadow
    let b = [0, 0.12, 0];
    if (F) { const z = k.d * q; b = kind === 'hurling' ? [F.res.x * q * q * 0.55 + F.aim * q * 0.45, Math.max(0.1, 0.85 * z - 0.85 * z * z / F.res.range), z] : [F.res.x * Math.min(q, 1), Math.max(0.12, F.res.y * Math.min(q, 1) + Math.sin(Math.min(q, 1) * Math.PI) * 0.35), Math.min(z, F.res.hit === 'saved' ? k.d - 0.6 : k.d + 1.2)]; }
    const sh = P(b[0], 0, b[2]), bl = P(...b), rad = Math.max(2.6, bl[2] * (kind === 'hurling' ? 0.11 : 0.1)); c.fillStyle = '#0004'; c.beginPath(); c.ellipse(sh[0], sh[1], Math.max(2, sh[2] * 0.12), Math.max(1, sh[2] * 0.04), 0, 0, 7); c.fill();
    if (F) for (let i = 1; i < 7; i++) { const t = F.trail[F.trail.length - i * 2]; if (t) { c.fillStyle = `rgba(255,255,255,${0.35 - i * 0.045})`; c.beginPath(); c.arc(t[0], t[1], Math.max(1.5, t[2] * (1 - i * 0.1)), 0, 7); c.fill(); } }
    if (F) F.trail.push([bl[0], bl[1], rad]);
    c.fillStyle = kind === 'hurling' ? '#fff' : '#e9f36b'; c.beginPath(); c.arc(bl[0], bl[1], rad, 0, 7); c.fill(); c.strokeStyle = '#0006'; c.lineWidth = 1; c.stroke();
    // aim line while dragging
    if (G.drag && !F) { const a = read(G.drag); c.strokeStyle = '#ffffffd0'; c.lineWidth = 3; c.setLineDash([7, 7]); c.beginPath(); c.moveTo(bl[0], bl[1]); const T = kind === 'hurling' ? P(a.aim, BAR + 1.6, k.d) : P(a.tx * GOAL / 2, a.ty * BAR, k.d); c.lineTo(T[0], T[1]); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(T[0], T[1], 8, 0, 7); c.stroke();
      c.fillStyle = '#0006'; c.fillRect(14, h - 134, 12, 120); c.fillStyle = a.pow > 0.86 ? '#ff6a4d' : '#ffe14d'; c.fillRect(14, h - 14 - 120 * a.pow, 12, 120 * a.pow); if (kind === 'hurling') { const need = clamp((0.85 * k.d * k.d / (0.85 * k.d - BAR - 0.6) - 18) / 82, 0, 1); c.fillStyle = '#fff'; c.fillRect(10, h - 14 - 120 * need, 20, 2); } }
    // readout
    c.font = '700 14px system-ui,sans-serif'; c.textAlign = 'left'; const tag = (t, x) => { const tw = c.measureText(t).width; c.fillStyle = '#0b1f14cc'; c.fillRect(x, 10, tw + 16, 24); c.fillStyle = '#fff'; c.fillText(t, x + 8, 27); return x + tw + 22; };
    if (kind === 'hurling') { const x = tag(`${k.d} m`, 10); tag(Math.abs(k.wind) < 0.3 ? 'No wind' : `Wind ${k.wind > 0 ? '→' : '←'} ${Math.abs(k.wind).toFixed(1)}`, x); } else tag('14 m, one on one', 10);
    G.marks.forEach((m, i) => { c.fillStyle = m === 'goal' ? '#2fbf62' : m === 'point' ? '#fff' : '#ff6a4d'; c.beginPath(); c.arc(w - 14 - (9 - i) * 13, 22, 4.5, 0, 7); c.fill(); });
  }
  function man(P, x, z, lean, col) { const a = P(x, 0, z), s = a[2]; c.save(); c.translate(a[0], a[1]); c.rotate(lean * 0.95); c.fillStyle = '#14202a'; c.fillRect(-0.22 * s, -0.8 * s, 0.17 * s, 0.8 * s); c.fillRect(0.05 * s, -0.8 * s, 0.17 * s, 0.8 * s); c.fillStyle = col; c.fillRect(-0.28 * s, -1.42 * s, 0.56 * s, 0.68 * s); c.fillStyle = '#e8b98f'; c.beginPath(); c.arc(0, -1.62 * s, 0.16 * s, 0, 7); c.fill(); c.fillStyle = '#c33'; c.beginPath(); c.arc(0, -1.67 * s, 0.17 * s, Math.PI, 0); c.fill(); c.strokeStyle = '#d9b27a'; c.lineWidth = Math.max(2, 0.08 * s); c.beginPath(); c.moveTo(0.28 * s, -1.2 * s); c.lineTo(0.62 * s, -1.9 * s); c.stroke(); c.restore(); }
  function read(d) {
    const dx = d.x - d.x0, dy = d.y0 - d.y, pow = clamp(Math.hypot(dx, dy) / (h * 0.62), 0, 1);
    if (kind === 'hurling') return { pow, aim: clamp(dx / Math.max(40, dy) * 13, -14, 14), ok: dy > 24 };
    return { pow: clamp(0.35 + pow * 0.65, 0, 1), tx: clamp(dx / (w * 0.32), -1.25, 1.25), ty: clamp((dy - h * 0.08) / (h * 0.34), 0.05, 1.45), ok: dy > 16 || Math.abs(dx) > 30 };
  }
  const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('pointerdown', e => { if (G.fly || G.i >= 10) return; cv.setPointerCapture(e.pointerId); const [x, y] = pt(e); G.drag = { x0: x, y0: y, x, y }; });
  cv.addEventListener('pointermove', e => { if (G.drag) [G.drag.x, G.drag.y] = pt(e); });
  cv.addEventListener('pointercancel', () => { G.drag = null; });
  cv.addEventListener('pointerup', () => {
    const d = G.drag; G.drag = null; if (!d || G.fly) return; const a = read(d); if (!a.ok) return say('Swipe up from the ball.');
    const wob = r.next() * 2 - 1, k = shotNow(), res = kind === 'hurling' ? strike(k, a.aim, a.pow, wob) : shot(G.i, a.tx, a.ty, a.pow, wob, r.next());
    G.fly = { res, aim: a.aim || 0, t0: G.t, dur: kind === 'hurling' ? 750 + k.d * 13 : 260 + res.time * 420, trail: [] };
  });
  function land() {
    const { res } = G.fly; G.fly = null; G.pts += res.pts; G.marks.push(res.hit); G.i++; let t = r.pick(SAY[res.hit]);
    if (G.i >= 10) { const was = best(kind), top = G.pts > was; if (top) setBest(kind, G.pts); t = `${t} You finish on ${G.pts} of ${GAMES[kind].max}.${top ? ' A new best.' : ''}`; }
    say(t); score();
  }
  let last = 0;
  const loop = ts => { if (!live || !cv.isConnected) return; G.t += Math.min(50, ts - (last || ts)); last = ts; if (cv.clientWidth !== w || cv.clientHeight !== h) size(); draw(); if (G.fly && G.t - G.fly.t0 > G.fly.dur * 1.25) land(); raf = requestAnimationFrame(loop); };
  size(); score(); raf = requestAnimationFrame(loop);
  return () => { live = false; cancelAnimationFrame(raf); };
}

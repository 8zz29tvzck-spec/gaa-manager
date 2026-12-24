// The 2D highlight view: the pitch from above, drawn on a canvas. paintField is shared with the 3D view.
import { LEN, WIDE, MID, MEN, REF, F, ST, sampler } from './highlights.js?v=20261224162615';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), FONT = 'Archivo, Inter, system-ui, sans-serif';
export const APRON = 6; // metres of grass drawn round the outside
export function paintField(s, wet, arcEnd) { // arcEnd: the 2027 league trial, with the arc drawn out to the end line
  // markings from GAA Official Guide Part 2, rule 1; `s` pixels a metre
  const c = document.createElement('canvas'), w = c.width = Math.round((LEN + APRON * 2) * s), h = c.height = Math.round((WIDE + APRON * 2) * s), g = c.getContext('2d'), X = x => (x + APRON) * s, Y = y => (y + APRON) * s;
  g.fillStyle = wet ? '#2a5a31' : '#326f3b'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i += 2) { g.fillStyle = wet ? '#2f6237' : '#387a43'; g.fillRect(X(i * 10), Y(0), 10 * s, WIDE * s); }
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = Math.max(1, s * 0.13); g.strokeRect(X(0), Y(0), LEN * s, WIDE * s);
  const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(X(x0), Y(y0)); g.lineTo(X(x1), Y(y1)); g.stroke(); };
  for (const e of [0, 1]) { const x = v => (e ? LEN - v : v), dir = e ? Math.PI : 0;
    for (const v of [13, 20, 45, 65]) line(x(v), 0, x(v), WIDE);
    g.strokeRect(X(Math.min(x(0), x(4.5))), Y(MID - 7), 4.5 * s, 14 * s); g.strokeRect(X(Math.min(x(0), x(13))), Y(MID - 9.5), 13 * s, 19 * s);
    const A = arcEnd ? Math.PI / 2 : Math.acos(20 / 40); g.beginPath(); g.arc(X(x(0)), Y(MID), 40 * s, dir - A, dir + A); g.stroke(); // the two-point arc, outside the 20 m line
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(X(x(11)), Y(MID), s * 0.13, 0, 7); g.fill(); }
  line(LEN / 2, MID - 5, LEN / 2, MID + 5); for (let y = 10; y + 5 <= MID; y += 10) { line(LEN / 2, MID - y - 5, LEN / 2, MID - y); line(LEN / 2, MID + y, LEN / 2, MID + y + 5); }
  return c;
}

export function create2D(canvas) {
  const g = canvas.getContext('2d'); let clip, at, kit, field, W = 1, H = 1, dpr = 1; const trail = [];
  return {
    kind: '2d', load(c, k) { clip = c; kit = k; at = sampler(c); field = paintField(8, c.wet, c.arcEnd); trail.length = 0; },
    resize(w, h, r) { dpr = r; W = w; H = h; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); },
    draw(t) {
      const o = at(t), s = Math.max(H / (WIDE + APRON * 2), Math.min(W / 74, 7)), hw = W / s / 2, hh = H / s / 2, hold = (v, half, hi) => (hi + APRON * 2 < half * 2 ? hi / 2 : clamp(v, half - APRON, hi + APRON - half)), cx = hold(o.cam[0], hw, LEN), cy = hold(o.cam[1], hh, WIDE);
      const X = x => (x - cx) * s + W / 2, Y = y => (y - cy) * s + H / 2; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#1f4727'; g.fillRect(0, 0, W, H); g.drawImage(field, X(-APRON), Y(-APRON), (LEN + APRON * 2) * s, (WIDE + APRON * 2) * s);
      for (const x of [0, LEN]) { const d = x ? 1.6 : -1.6; g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(Math.min(X(x), X(x + d)), Y(MID - 3.25), 1.6 * s, 6.5 * s); g.fillStyle = '#fff'; g.fillRect(X(x) - 1.5, Y(MID - 3.25), 3, 6.5 * s); for (const y of [MID - 3.25, MID + 3.25]) { g.beginPath(); g.arc(X(x), Y(y), Math.max(2.5, s * 0.32), 0, 7); g.fill(); } }
      const R = clamp(s * 1.25, 6.5, 13), holder = o.ball[3]; g.textAlign = 'center'; g.textBaseline = 'middle'; const order = []; for (let i = 0; i < MEN; i++) if (o.men[i * F + 4] >= 0) order.push(i);
      order.sort((a, b) => (a === holder) - (b === holder) || (o.men[b * F + 4] === ST.DOWN) - (o.men[a * F + 4] === ST.DOWN));
      for (const i of order) {
        const q = i * F, x = X(o.men[q]), y = Y(o.men[q + 1]), st = o.men[q + 4], p = clip.who[i], off = !p, k = p ? kit[p.side] : null, r = i > REF ? R * 0.62 : R, low = [ST.DOWN, ST.TACKLE, ST.DIVE].includes(st), up = st === ST.JOY ? Math.abs(Math.sin(o.men[q + 5] * 7)) * 2 : st === ST.JUMP ? Math.sin(Math.min(1, o.men[q + 5] / 0.7) * Math.PI) * 7 : 0;
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
        g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x + 1.5, y + 2.5, r, r * 0.9, 0, 0, 7); g.fill(); g.save(); g.translate(x, y - up); g.rotate(o.men[q + 2]); if (low) g.scale(1.35, 0.76);
        if (i === holder) { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r * 1.3, 0, 7); g.fill(); }
        const body = off ? (i === REF ? '#101010' : '#f4f4f4') : p.gk ? k.gk : k.body; g.fillStyle = off ? '#444' : p.gk ? '#fff' : k.trim; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); if (!low && i <= REF) { g.beginPath(); g.moveTo(r * 1.38, 0); g.lineTo(r * 0.7, -r * 0.62); g.lineTo(r * 0.7, r * 0.62); g.fill(); }
        g.fillStyle = body; g.beginPath(); g.arc(0, 0, r * 0.82, 0, 7); g.fill(); g.restore();
        if (p) { g.fillStyle = p.gk ? k.gkInk : k.ink; g.font = `800 ${Math.round(r * 1.12)}px ${FONT}`; g.fillText(p.no, x, y - up + 0.5); }
        if (st === ST.FLAG) { const w = Math.sin(o.men[q + 5] * 9) * 3; g.fillStyle = clip.flag; g.strokeStyle = '#111'; g.lineWidth = 1; g.beginPath(); g.rect(x - 9 + w, y - 22, 18, 13); g.fill(); g.stroke(); }
      }
      const bx = X(o.ball[0]), by = Y(o.ball[1]), z = o.ball[2], up = Math.max(0, z - 1), r = R * 0.44 * (1 + up * 0.055); // it grows and its shadow falls away as it climbs
      if (holder < 0) { trail.push([o.ball[0], o.ball[1], z]); if (trail.length > 16) trail.shift(); } else trail.length = 0; trail.forEach(([x, y, q], i) => { g.fillStyle = `rgba(255,255,255,${i / trail.length * 0.3})`; g.beginPath(); g.arc(X(x), Y(y) - Math.max(0, q - 1) * s * 0.4, r * 0.6, 0, 7); g.fill(); });
      g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(bx + up * 0.8, by + up * 0.8, r * 0.9, r * 0.6, 0, 0, 7); g.fill(); const a = holder >= 0 ? o.men[holder * F + 2] : 0, off = holder >= 0 ? R * 0.75 : 0, px = bx + Math.cos(a) * off, py = by + Math.sin(a) * off - up * s * 0.4;
      g.fillStyle = '#fff'; g.strokeStyle = '#1a1a1a'; g.lineWidth = 1.2; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.stroke();
      const p = holder >= 0 && clip.who[holder]; if (!p) return null; const y0 = Y(o.men[holder * F + 1]) - R - 5; return { name: p.name, x: clamp(X(o.men[holder * F]), 60, W - 60), y: y0 < 46 ? y0 + R * 2 + 32 : y0 };
    },
    dispose() {},
  };
}

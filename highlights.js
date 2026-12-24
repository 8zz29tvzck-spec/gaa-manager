// Highlights: turns something the engine recorded (match.ev) into movement on a full Gaelic football pitch. No DOM here.
// The engine decides what happened: who scored, how he got there, who saved it. This file only works out how it looked, so nothing
// here can change a result, and the same event always makes the same clip. pitch2d.js and pitch3d.js both draw from the clip.
// Pitch: GAA Official Guide Part 2, rule 1 (130-145 m by 80-90 m, lines at 13, 20, 45 and 65 m, small rectangle 14 by 4.5, large 19 by 13,
// football's 40 m arc centred on the goal line, posts 6.5 m apart, crossbar 2.5 m). Umpires wave green for a goal, white for a point and
// orange for a two-pointer; at least three outfield players a side stay in each half (gaa.ie rule enhancements explainer).
// In a scene the attack always goes towards x = LEN. Metres and seconds throughout.
import { START } from './design.js?v=20261224172930';
import { rng, hash } from './rng.js?v=20261224172930';

export const HZ = 30, LEN = 140, WIDE = 86, REF = 30, MEN = 35, F = 7, MID = WIDE / 2; // 30 players, a referee, four umpires; F numbers kept per man per frame
export const ST = { RUN: 0, DOWN: 1, TACKLE: 2, DIVE: 3, KICK: 4, JUMP: 5, JOY: 6, UP: 7, SAD: 8, SIGNAL: 9, FLAG: 10, PASS: 11, HELD: 12, GRIP: 13 };
export const FLAGS = { goal: '#1c9a4a', point: '#ffffff', two: '#ff8a1f' };
const DT = 1 / HZ, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- which moments are shown: 2 = a score, 1 = another big moment, 0 = not shown ----------
const SCORE = ['goal', 'point', 'two', 'free', 'free2', 'freefar'], KEY = ['goal', 'two', 'free2', 'save', 'black', 'red']; // a ball won is shown with the shot it led to, so no clip stops before the end of the move
export const wanted = (e, scores) => !!e.on && (scores ? SCORE.includes(e.type) : KEY.includes(e.type) || ['pen', 'breach'].includes(e.src) || (e.type === 'point' && e.how === 'solo') || e.from !== undefined);
// Tapping a turnover or a stolen kick-out shows the whole move. Null when it came to nothing.
export const whole = (m, e) => (['steal', 'turnover'].includes(e.type) ? m.ev.find(x => x.from === e.i) || null : e.on ? e : null);
export const isScore = e => SCORE.includes(e.type);

// ---------- a scene ----------
const FWDS = [12, 13, 14, 9, 10, 11], PAIR = { 14: 1, 13: 2, 12: 3, 11: 4, 10: 5, 9: 6, 8: 7, 7: 8, 6: 9, 5: 10, 4: 11, 3: 12, 2: 13, 1: 14 }; // who picks up whom
const LANE = [0.5, 0.75, 0.5, 0.25, 0.82, 0.5, 0.18, 0.62, 0.38, 0.86, 0.5, 0.14, 0.73, 0.5, 0.27];
class Scene {
  constructor(e, r, out) {
    this.r = r; this.poss = e.side; this.out = out; this.t = 0; this.p = []; this.busy = new Set(); this.press = true; this.tight = 1;
    for (let s = 0; s < 2; s++) for (let i = 0; i < 15; i++) this.p.push(this.man(e.on[s ? 1 - e.side : e.side][i], s, i));
    this.p.push(this.man(1, 2, 0)); for (let i = 0; i < 4; i++) { const u = this.man(1, 3, i); this.p.push(u); this.put(u, i < 2 ? LEN + 0.8 : -0.8, MID + (i % 2 ? 4.6 : -4.6)); u.h = i < 2 ? Math.PI : 0; }
    this.p.forEach((q, i) => { q.i = i; }); this.ball = { x: LEN / 2, y: MID, z: 1, by: null, fl: null, spin: 0 }; this.free = null;
  }
  man(x, side, slot) { // how fast this player really is, how quickly he gets there, how sharply he turns and how soon he reacts
    const a = x?.p?.a || { pace: 62, strength: 60, vision: 60, stamina: 60, catch: 60 }, d = this.r.next();
    return { w: x, on: !!x, side, slot, x: 0, y: 0, vx: 0, vy: 0, h: 0, d: 0, st: 0, ss: 0, tx: 0, ty: 0, gx: 0, gy: 0, max: 6, rush: false, slow: 0, jit: d * 6.28, a, solo: 0,
      top: 6.6 + a.pace * 0.031, burst: 3.6 + a.pace * 0.036, turn: 5.2 + (a.pace + a.vision) * 0.017, lag: 0.34 - a.vision * 0.0022 };
  }
  att(i) { const q = this.p[i]; return q.on ? q : null; }
  def(i) { const q = this.p[15 + i]; return q.on ? q : null; }
  who(id) { return this.p.find(q => q.on && q.w?.p?.id === id) || null; }
  put(q, x, y) { q.x = q.tx = q.gx = x; q.y = q.ty = q.gy = y; }
  go(q, x, y, max = 6, rush = false) { q.tx = clamp(x, -3, LEN + 3); q.ty = clamp(y, -3, WIDE + 3); q.max = max; q.rush = rush; }
  state(q, st) { if (st === ST.KICK || st === ST.PASS) this.gather(q); if (q.st !== st) { q.st = st; q.ss = 0; } }
  give(q) { this.ball.by = q; this.ball.fl = null; q.solo = q.taps = q.tapping = 0; }
  send(to, T, apex, z1, end) { const b = this.ball; b.by = null; b.fl = { x0: b.x, y0: b.y, z0: b.z, to: to.w !== undefined ? to : null, x1: to.x, y1: to.y, z1, T: Math.max(T, 0.15), t: 0, apex, end }; }

  // ---------- shape: where everybody not in the move wants to be ----------
  attSpot(i, bx, by) {
    if (i <= 6 && this.star === this.p[i]) return [Math.min(bx + 8, LEN - 30), MID + (by - MID) * 0.24 + 10];
    const away = [1, 2, 3].filter(k => !this.p[k].on || this.busy.has(this.p[k]) || this.ball.by === this.p[k] || this.star === this.p[k]); // a full-back up the field is covered by a half-back, so three always stay home
    if (i >= 4 && i <= 6) { const k = [5, 4, 6].indexOf(i); if (away[k]) i = away[k]; }
    const y = LANE[i] * WIDE, s = (by - MID) * 0.24, w = Math.sin(this.t * 0.55 + this.p[i].jit) * 2.6;
    if (i === 0) return [clamp(bx - 80, 6, 34), MID + s * 0.4];
    if (i <= 3) return [clamp(bx - 40 + (i === 2 ? -6 : 0), 20, 66), y + s * 0.6 + w * 0.5]; // three stay home
    if (i <= 6) return [Math.min(bx - 13 + (i === 5 ? -4 : 0), LEN - 40), y + s + w];
    if (i <= 8) return [Math.min(bx - 2, LEN - 34), y + s * 1.3 + w];
    if (i <= 11) return [Math.min(bx + 12, LEN - 27) + w, y + s];
    return [clamp(bx + 30, 76, LEN - 13) + w, y + s * 0.7];
  }
  think() { // called every step for everyone the script is not moving
    const b = this.ball, c = b.by && b.by.side === 0 ? b.by : null, fx = b.fl?.to ? b.fl.to.x : b.x, fy = b.fl?.to ? b.fl.to.y : b.y;
    for (let i = 0; i < 15; i++) { const q = this.att(i); if (!q || q === c || this.busy.has(q)) continue; const [x, y] = this.attSpot(i, fx, fy); this.go(q, x, y, hyp(x - q.x, y - q.y) > 9 ? 7.6 : 4.8); }
    if (c && !this.busy.has(c)) this.go(c, c.x + 4, c.y, 6);
    // two men go to help the man in possession: one inside, one outside
    let chaser = null, best = 1e9; const near = [];
    for (let i = 1; i < 15; i++) { const q = this.def(i); if (!q || this.busy.has(q)) continue; const a = this.att(Object.keys(PAIR).find(k => PAIR[k] === i)) || c || b, gx = LEN - a.x, gy = MID - a.y, d = hyp(gx, gy) || 1, off = hyp(a.x - b.x, a.y - b.y), gap = (i >= 9 && i <= 11 ? 4.5 : 1.7) + Math.min(off, 45) * 0.045 * this.tight;
      this.go(q, Math.min(a.x + gx / d * gap, i >= 12 || (i >= 9 && i < 9 + [12, 13, 14].filter(k => !this.def(k) || this.busy.has(this.def(k))).length) ? 67 : LEN - 3), a.y + gy / d * gap + (b.y - a.y) * 0.05, hyp(a.x - q.x, a.y - q.y) > 8 ? 7.8 : 5.6);
      const db = hyp(q.x - b.x, q.y - b.y) + (q.x < b.x - 1 ? 7 : 0); if (i < 12 && db < best) { best = db; chaser = q; } near.push([db, q]); }
    if (c && this.press && chaser) { const d = hyp(LEN - c.x, MID - c.y) || 1, k = clamp(hyp(chaser.x - c.x, chaser.y - c.y) * 0.12, 0, 0.8); this.go(chaser, c.x + c.vx * k + (LEN - c.x) / d * 1.1, c.y + c.vy * k + (MID - c.y) / d * 1.1, 8.5, true);
      if (hyp(chaser.x - c.x, chaser.y - c.y) < 1.25 && this.t > chaser.slow + 1.6) { chaser.slow = this.t + 0.7; c.side2 = (c.y > chaser.y ? 1 : -1); } } // he gets a hand in; the runner rides it
    const gk = this.def(0); if (gk && !this.busy.has(gk)) { const near2 = clamp((b.x - (LEN - 45)) / 45, 0, 1); this.go(gk, LEN - 0.8 - (1 - near2) * 9, MID + clamp((b.y - MID) * 0.12, -2.4, 2.4), 4.5); }
    const ref = this.p[REF]; if (!this.busy.has(ref)) this.go(ref, b.x - 13, b.y + (b.y > MID ? -9 : 9), 6.5);
  }
  tick() {
    const P = this.p, b = this.ball;
    for (const q of P) {
      if (!q.on) continue; q.ss += DT;
      if ((q.st === ST.TACKLE && q.ss > 1) || (q.st === ST.DOWN && q.ss > 1.5 && !q.stay)) { q.st = ST.UP; q.ss = 0; }
      if ((q.st === ST.UP && q.ss > 0.8) || (q.st === ST.JUMP && q.ss > 0.7) || (q.st === ST.KICK && q.ss > 0.8) || (q.st === ST.PASS && q.ss > 0.35)) { q.st = ST.RUN; q.ss = 0; }
      const free = [ST.RUN, ST.JOY, ST.SAD, ST.SIGNAL, ST.PASS].includes(q.st);
      if (free) this.stride(q); else { const k = q.st === ST.DIVE ? 0.95 : q.st === ST.KICK || q.st === ST.JUMP ? 0.965 : q.st === ST.FLAG ? 0 : 0.85; q.vx *= k; q.vy *= k; }
      q.x += q.vx * DT; q.y += q.vy * DT; const sp = hyp(q.vx, q.vy);
      if (q.side === 3) continue;
      if (q.aim !== undefined && (q.st === ST.KICK || q.setting)) q.h += clamp(wrap(q.aim - q.h) * 0.3, -9 * DT, 9 * DT);
      else if (free) { const eyes = Math.atan2(b.y - q.y, b.x - q.x), way = Math.atan2(q.vy, q.vx), off = Math.abs(wrap(way - eyes)), want = sp < 1 || (sp < (q.side === 1 ? 3.6 : 2.2) && off > 0.6 && q !== b.by) ? eyes : way; q.h += clamp(wrap(want - q.h) * 0.3, -8 * DT, 8 * DT); }
      q.d += sp * DT * (Math.cos(wrap(Math.atan2(q.vy, q.vx) - q.h)) < -0.2 ? -1 : 1);
    }
    for (let i = 0; i <= REF; i++) for (let j = i + 1; j <= REF; j++) { // shoulders cannot share the same space
      const q = P[i], o = P[j]; if (!q.on || !o.on || [ST.DOWN, ST.DIVE, ST.JUMP].includes(q.st) || [ST.DOWN, ST.DIVE, ST.JUMP].includes(o.st)) continue;
      const dx = o.x - q.x, dy = o.y - q.y, d = hyp(dx, dy); if (d > 0.9 || d < 1e-4) continue; const k = (0.9 - d) * 0.3 / d, a = b.by === q ? 0.3 : b.by === o ? 1.7 : 1; q.x -= dx * k * a; q.y -= dy * k * a; o.x += dx * k * (2 - a); o.y += dy * k * (2 - a);
    }
    if (b.fl) {
      const f = b.fl; f.t += DT; const u = Math.min(1, f.t / f.T), ex = f.to ? f.to.x + Math.cos(f.to.h) * 0.35 : f.x1, ey = f.to ? f.to.y + Math.sin(f.to.h) * 0.35 : f.y1;
      b.x = f.x0 + (ex - f.x0) * u; b.y = f.y0 + (ey - f.y0) * u; b.z = f.z0 + (f.z1 - f.z0) * u + 4 * f.apex * u * (1 - u);
      if (u >= 1) { b.fl = null; if (f.to) this.give(f.to); f.end?.(); }
    } else if (b.by) { // carried, with a toe tap or a hop every few steps
      const q = b.by, sp = hyp(q.vx, q.vy), low = q.st === ST.DOWN, can = q.st === ST.RUN; q.solo += DT; const c = q.solo % 1.15; if (c < 0.75 || !can) q.tapping = 0; else if (!q.tapping && c < 0.75 + DT * 1.5 && sp > 3) q.tapping = q.taps++ % 2 ? -1 : 1; // on the toe, then off the ground: he may not hop it twice running
      const p = q.tapping ? (c - 0.75) / 0.4 : 0, u = Math.sin(p * Math.PI), drop = q.st === ST.KICK ? Math.min(1, q.ss / 0.22) : 0, reach = 0.32 + u * (q.tapping > 0 ? 0.4 : 0.26) + drop * 0.36; this.tap = p * q.tapping;
      b.x = q.x + Math.cos(q.h) * reach; b.y = q.y + Math.sin(q.h) * reach; b.z = low ? 0.25 : q.st === ST.JUMP ? 2.3 : 1.08 - u * (q.tapping > 0 ? 0.72 : 0.96) - drop * drop * 0.6;
    } else if (b.roll) { b.x += b.roll[0] * DT; b.y += b.roll[1] * DT; b.roll[0] *= 0.97; b.roll[1] *= 0.97; b.z = Math.max(0.14, b.z - 3 * DT); }
    if (!b.by) this.tap = 0; this.frame();
  }
  // Nobody changes speed or direction instantly: legs drive best from slow, braking takes room, and a turn at pace is a curve.
  stride(q) {
    const k = q.rush ? 1 : Math.min(1, DT / Math.max(q.lag, 0.05)); q.gx += (q.tx - q.gx) * k; q.gy += (q.ty - q.gy) * k;
    const dx = q.gx - q.x, dy = q.gy - q.y, d = hyp(dx, dy), cap = Math.min(q.max, q.top) * (this.t < q.slow ? 0.5 : 1) * (this.ball.by === q ? 0.94 : 1), v = q.rush ? Math.min(cap, d * 4) : Math.min(cap, Math.sqrt(6.4 * d), d * 2);
    let wx = d > 0.05 ? dx / d * v : 0, wy = d > 0.05 ? dy / d * v : 0;
    if (q !== this.ball.by) for (const o of this.p) { // see a collision coming and step around it
      if (o === q || !o.on || o.side === 3) continue; const rx = o.x - q.x, ry = o.y - q.y; if (rx * rx + ry * ry > 10) continue;
      const ux = o.vx - q.vx, uy = o.vy - q.vy, uu = ux * ux + uy * uy; if (uu < 0.3) continue; const t = -(rx * ux + ry * uy) / uu; if (t <= 0 || t > 0.8) continue;
      const mx = rx + ux * t, my = ry + uy * t, m = hyp(mx, my); if (m > 1) continue; const f = (1 - m) * 2.4 * (1 - t), n = m > 0.05 ? 1 / m : 0; wx -= mx * n * f; wy -= my * n * f;
    }
    const sp = hyp(q.vx, q.vy), hx = sp > 0.4 ? q.vx / sp : v > 0 ? dx / d : 1, hy = sp > 0.4 ? q.vy / sp : v > 0 ? dy / d : 0, ax = wx - q.vx, ay = wy - q.vy, z = q.rush ? 1.2 : 1;
    let f = (ax * hx + ay * hy) / DT, l = (-ax * hy + ay * hx) / DT; f = clamp(f * 0.35, -6.5 * z, Math.max(0.6, q.burst * z * (1.12 - sp / (q.top + 0.6)))); l = clamp(l * 0.35, -q.turn * z, q.turn * z);
    q.vx += (hx * f - hy * l) * DT; q.vy += (hy * f + hx * l) * DT;
  }
  frame() {
    const o = this.out; o.tap.push(this.tap || 0); for (const q of this.p) { if (!q.on) o.men.push(0, 0, 0, 0, -1, 0, 0); else o.men.push(q.x, q.y, q.h, hyp(q.vx, q.vy), q.st, q.ss, q.d); }
    const b = this.ball; o.ball.push(b.x, b.y, b.z, b.by ? b.by.i : -1); o.n++; this.t += DT;
  }
  mark(kind, x = {}) { this.out.marks.push({ t: this.out.n / HZ, kind, ...x }); }
  run(secs, each) { const n = Math.round(secs * HZ); for (let i = 0; i < n; i++) { this.think(); each?.(i * DT); this.tick(); } }
  until(cond, cap, each) { for (let i = 0; i < cap * HZ && !cond(); i++) { this.think(); each?.(i * DT); this.tick(); } }

  // ---------- moves ----------
  start(bx, by, holder) { // everybody in shape around the ball, then a second of running nobody sees so the picture starts alive
    const b = this.ball; b.x = bx; b.y = by; for (let i = 0; i < 15; i++) { const q = this.att(i); if (q) this.put(q, ...this.attSpot(i, bx, by)); }
    if (holder) { this.put(holder, bx, by); this.give(holder); } for (let i = 0; i < 15; i++) { const q = this.def(i); if (q) this.put(q, LEN - 1, MID); }
    for (let k = 0; k < 2; k++) { this.think(); for (let i = 0; i < 15; i++) { const q = this.def(i); if (q) this.put(q, q.tx, q.ty); } } this.put(this.p[REF], bx - 13, by + (by > MID ? -9 : 9)); for (const q of this.p) if (q.side < 2) q.h = q.side ? Math.PI : 0;
    const o = this.out, keep = [o.n, o.men.length, o.ball.length, o.tap.length]; this.busy.add(holder); this.run(0.7, () => holder && this.go(holder, holder.x + 5, holder.y, 5)); this.busy.delete(holder); [o.n, o.men.length, o.ball.length, o.tap.length] = keep; this.t = 0;
  }
  carry(q, x, y, max = 8, cap = 9) { // run it, bending round whoever steps out
    this.busy.add(q); this.until(() => hyp(q.x - x, q.y - y) < 1.6, cap, () => { let yy = y; for (let i = 1; i < 12; i++) { const o = this.def(i); if (!o) continue; const ax = o.x - q.x, ay = o.y - q.y; if (ax > 0.3 && ax < 5 && Math.abs(ay) < 2.2) yy += (ay > 0 ? -1 : 1) * (5 - ax) * 0.9; } this.go(q, x, yy, max, true); }); this.busy.delete(q);
  }
  pass(from, to, x, y) { // hand-pass when close, kick-pass when far, into the path of a man already moving
    this.busy.add(to); this.busy.add(from); const d0 = hyp(to.x - x, to.y - y), wait = clamp(d0 / 7 - 0.6, 0, 2.2);
    this.run(wait, () => { this.go(to, x, y, 8, true); this.go(from, from.x + 4, from.y, 5); });
    this.gather(from, () => { this.go(to, x, y, 8, true); this.go(from, from.x + 4, from.y, 5); }); const d = hyp(to.x - from.x, to.y - from.y), hand = d < 14; from.aim = Math.atan2(to.y - from.y, to.x - from.x); this.state(from, hand ? ST.PASS : ST.KICK); this.run(hand ? 0.1 : 0.2, () => this.go(to, x, y, 8, true)); if (!hand) this.ball.z = 0.5;
    this.send(to, hand ? d / 13 : 0.4 + d / 21, hand ? 0.35 : 1 + d * 0.11, 1.1); this.busy.delete(from); this.until(() => this.ball.by === to, 4, () => this.go(to, x, y, 7.5, true)); this.busy.delete(to); from.aim = undefined;
  }
  gather(q, each) { this.until(() => !q.tapping || this.ball.by !== q, 0.5, each); } // the ball is back in his hands before he does anything else with it
  // The strike. kind: goal | point | two, res: 'score' | 'wide' | 'save'. Where the ball crosses the line always agrees with the engine.
  shoot(q, kind, res, say, out) { // out: the save goes round the post for a 45
    const r = this.r, b = this.ball, gk = this.def(0), side = r.chance(0.5) ? 1 : -1; this.busy.add(q); this.gather(q, () => this.go(q, q.x, q.y, 3)); const d = hyp(LEN - q.x, MID - q.y); q.aim = Math.atan2(MID - q.y, LEN - q.x); this.state(q, ST.KICK);
    const shot = this.out.shot = { t0: this.out.n / HZ, t1: 0, x: q.x, y: q.y }; const placed = !b.by && !b.fl; this.run(0.22); b.by = null; b.z = 0.5; if (!placed) { b.x = q.x + Math.cos(q.aim) * 0.7; b.y = q.y + Math.sin(q.aim) * 0.7; } this.mark('strike');
    if (kind === 'goal') {
      const y = MID + side * (res === 'wide' ? 4.2 + r.next() * 1.8 : res === 'save' ? 1.4 + r.next() * 1.1 : 1.9 + r.next() * 0.9), z = 0.35 + r.next() * 1.4, T = 0.16 + d / 25; this.busy.add(gk);
      const dive = () => { if (gk && gk.st !== ST.DIVE && b.fl && b.fl.t > T * 0.3) { gk.vy = clamp((y - gk.y) / Math.max(0.2, T * 0.7), -6.5, 6.5) * (res === 'score' ? 0.62 : 1); gk.vx = 0; gk.aim = undefined; this.state(gk, ST.DIVE); } };
      if (res === 'save') { if (gk) this.go(gk, LEN - 1, MID, 3); const at = gk ? LEN - 1.1 : LEN - 0.5; this.send({ x: at, y }, T, 0.2, z, () => { b.roll = out ? [1.1, side * (9 + r.next() * 3)] : [-7 - r.next() * 4, side * (7 + r.next() * 5)]; shot.t1 = this.out.n / HZ; this.mark('save', say); }); this.until(() => !b.fl, 3, dive); this.run(1.7); }
      else { const beyond = 1.6, k = (LEN - b.x) / (LEN + beyond - b.x), y0 = b.y; this.send({ x: LEN + beyond, y: y0 + (y - y0) / k }, T / k, 0.15, z, () => { b.roll = [0.4, 0]; }); this.until(() => b.x >= LEN, 3, dive); this.over('goal', res, say, q); }
    } else {
      const half = res === 'wide' ? 4.4 + r.next() * 4 : r.next() * 2.2, y = MID + side * half, end = LEN + 13, k = (LEN - b.x) / (end - b.x), y0 = b.y, T = (0.55 + d / 21) / k;
      this.send({ x: end, y: y0 + (y - y0) / k }, T, Math.max(7, d * 0.3), 0.2, () => { b.roll = [3, 0]; }); this.until(() => b.x >= LEN, 6, () => this.go(q, q.x, q.y, 2)); this.over(kind, res, say, q);
    }
  }
  over(kind, res, say, q) { // the umpires have the last word, once the ball has been seen to go in
    this.out.shot.t1 = this.out.n / HZ; this.run(kind === 'goal' ? 0.6 : 0.4, () => this.go(q, q.x, q.y, 2));
    if (res === 'score') { const u = this.p[31]; this.out.flag = FLAGS[kind]; u.st = ST.FLAG; u.ss = 0; this.mark('score', { kind2: kind, ...say }); this.party(q, kind); }
    else { for (const u of [this.p[31], this.p[32]]) { u.st = ST.SIGNAL; u.ss = 0; } this.mark('wide', say); this.run(1.3, () => { this.state(q, ST.SAD); this.go(q, q.x - 1, q.y, 1.5); }); }
  }
  party(q, kind) {
    const big = kind === 'goal', pals = this.p.filter(o => o.on && o.side === 0 && o !== q && o.slot > 3).sort((a, b) => hyp(a.x - q.x, a.y - q.y) - hyp(b.x - q.x, b.y - q.y)).slice(0, big ? 4 : 1), side = q.y > MID ? 1 : -1; this.press = false; pals.forEach(o => this.busy.add(o)); this.busy.add(q);
    this.run(big ? 2.6 : 1.5, t => { if (big) { this.state(q, ST.JOY); this.go(q, q.x - 3, q.y + side * 6, 5.5); pals.forEach((o, i) => { this.go(o, q.x + Math.cos(i * 1.7) * 1.3, q.y + Math.sin(i * 1.7) * 1.3, 7); if (hyp(o.x - q.x, o.y - q.y) < 2.4) this.state(o, ST.JOY); }); } else { this.go(q, q.x - 4, q.y, 3.6); pals.forEach(o => this.go(o, o.x - 5, o.y, 4)); } for (const i of [1, 2, 3]) { const o = this.def(i); if (o && t > 0.4) this.state(o, big ? ST.SAD : ST.RUN); } });
  }
}

// ---------- telling the story of one event ----------
const near = (S, x, y, not = [], slots = [7, 8, 9, 10, 11, 5, 4, 6, 12, 13, 14]) => slots.map(i => S.att(i)).filter(q => q && !not.includes(q)).map(q => [hyp(q.x - x, q.y - y), q]).sort((a, b) => a[0] - b[0])[0]?.[1];
const spot = (r, d0, d1, wide = 0.75) => { const d = d0 + r.next() * (d1 - d0), a = (r.next() * 2 - 1) * wide; return [LEN - Math.cos(a) * d, MID + Math.sin(a) * d]; }; // d metres from the middle of the goal
// Winning it back. Both end with the man who won it on the ball and his side attacking the goal at LEN.
function dispossess(S, e) {
  const r = S.r, bx = 66 + r.next() * 14, by = 20 + r.next() * 46, c = [8, 7, 10, 5, 9, 11].map(i => S.def(i)).find(Boolean), b = S.ball; if (!c) return null;
  S.press = false; S.start(bx - 8, by, null); S.put(c, bx, by); c.h = Math.PI; c.vx = -5; S.give(c); S.busy.add(c); S.mark('say', { txt: `${c.w.p.n} runs into traffic.` });
  const pack = [4, 5, 6, 7, 8, 9, 10, 11].map(i => S.att(i)).filter(o => o && o !== S.star).sort((a, o) => hyp(a.x - bx + 9, a.y - by) - hyp(o.x - bx + 9, o.y - by)).slice(0, 3); pack.forEach(q => S.busy.add(q));
  S.until(() => pack.filter(q => hyp(q.x - c.x, q.y - c.y) < 1.7).length >= 2, 4, () => { S.go(c, c.x - 6, c.y, 6.5, true); pack.forEach((q, i) => S.go(q, c.x - 1 + c.vx * 0.2, c.y + (i - 1) * 1.1, 8.5, true)); });
  S.run(0.6, () => { S.go(c, c.x - 0.4, c.y, 1.4); pack.forEach((q, i) => S.go(q, c.x - Math.cos(i * 1.4 - 1.4), c.y + Math.sin(i * 1.4 - 1.4), 4, true)); }); const w = pack[0]; if (!w) return null;
  S.gather(c); b.by = null; S.send(w, 0.25, 0.3, 1); S.until(() => b.by === w, 1); S.mark('turn'); c.slow = S.t + 1.8; [c, ...pack].forEach(q => S.busy.delete(q)); return w;
}
function work(S, c, q, kind, x, y) { // from winning it to the shooter's hands, without a break
  S.press = true; S.carry(c, c.x + 6, c.y + (MID - c.y) * 0.15, 8, 1.3); S.mark('say', { txt: 'And they go straight at them.' });
  for (let i = 0; i < 3 && (c === q || x - c.x > 36); i++) { const px = Math.min(c.x + 24, x - 10), py = c.y + (y - c.y) * 0.5, o = near(S, px, py, [c, q]); if (!o) break; S.pass(c, o, px, py); c = o; S.carry(c, c.x + 3, c.y, 7, 0.6); }
  if (c !== q) S.pass(c, q, x - (kind === 'goal' ? 5 : 3.5), y + (y > MID ? 2 : -2)); S.carry(q, x, y, 8, 1.6);
}
function build(S, e, q, kind, res, say, won) {
  const r = S.r, how = e.how || 'pass', [x, y] = e.src === 'markon' && kind === 'point' ? spot(r, 9, 16, 0.6) : kind === 'goal' ? spot(r, 7, 12, 0.6) : kind === 'two' ? spot(r, 42.5, 47, 0.7) : spot(r, 17, 34, 0.8);
  const w = won && (won.type === 'steal' ? steal(S) : dispossess(S)); if (w) work(S, w, q, kind, x, y);
  else if (how === 'solo') { // a long run, most of the pitch if he has it in him
    const far = 34 + r.next() * 16 + q.a.stamina * 0.12, sx = clamp(x - far, 58, 100), sy = clamp(y + (r.next() * 2 - 1) * 24, 12, WIDE - 12); S.start(sx, sy, q); S.mark('say', { txt: `${q.w.p.n} takes it on himself.` });
    S.carry(q, (sx + x) / 2, (sy + y) / 2 + (r.chance(0.5) ? 5 : -5), 9.5); S.carry(q, x, y, 9.5);
  } else if (how === 'design') { // one of your own plays: the men you picked, on the runs you drew, down either side
    const { path, run } = e.dz, sg = r.chance(0.5) ? 1 : -1, at = ([d, w]) => [LEN - d, clamp(MID + sg * w, 6, WIDE - 6)], c = near({ att: i => S.att(i) }, 0, 0, [q], [8, 7, 5, 6, 4]), v = S.att(path[0]) === q || !S.att(path[0]) ? near({ att: i => S.att(i) }, 0, 0, [q, c], [10, 11, 9, 7]) : S.att(path[0]);
    const [cx, cy] = at(START[8]), [vx, vy] = at(run[path[0]]), [ex, ey] = at(run[path[1]]), [qx, qy] = at(START[path[1]]), D = Object.keys(run).map(Number).filter(i => !path.includes(i)).map(i => [S.att(i), at(run[i]), at(START[i])]).filter(([o]) => o && o !== q && o !== v && o !== c);
    S.start(cx - 5, cy, c); S.put(q, qx, qy); if (v) S.put(v, ...at(START[path[0]])); for (const [o, , p] of D) { S.put(o, ...p); S.busy.add(o); } const go = () => { for (const [o, p] of D) S.go(o, p[0], p[1], 7.5); };
    S.mark('say', { txt: `They go to ${e.call}.` }); S.busy.add(q); S.go(q, qx, qy, 1.5); S.carry(c, cx + 2, cy, 6.5, 1.1); go(); if (v) { S.pass(c, v, vx, vy); go(); S.carry(v, v.x + 1.5, v.y, 4, 0.5); } S.busy.delete(q);
    const n = hyp(qx - ex, qy - ey) || 1, lead = kind === 'goal' ? 5 : 3.5; S.pass(v || c, q, ex + (qx - ex) / n * lead, ey + (qy - ey) / n * lead); for (const [o] of D) S.busy.delete(o); S.carry(q, ex, ey, 8, 1.4);
  } else if (how === 'high') { // long and high to the edge of the square
    const k = near(S, x - 40, y, [q], [7, 8, 5, 10, 9, 11]), sx = LEN - 48 - r.next() * 8, sy = clamp(MID + (r.next() * 2 - 1) * 26, 14, WIDE - 14), tx = LEN - 9 - r.next() * 3, ty = MID + (r.next() * 2 - 1) * 4, mk = S.def(PAIR[q.slot]) || S.def(2);
    S.start(sx - 8, sy, k); arrive(S, q, tx, ty); S.mark('say', { txt: 'Long and high, to the edge of the square.' }); S.carry(k, sx, sy, 7); k.aim = Math.atan2(ty - k.y, tx - k.x); S.state(k, ST.KICK); S.busy.add(q); if (mk) S.busy.add(mk); S.run(0.22); const T = 2.1; S.ball.by = null; S.send(q, T, 11, 2.4); let up = false;
    S.until(() => S.ball.by === q, 4, t => { S.go(q, tx, ty, 7, true); if (mk) S.go(mk, tx + 0.9, ty + 0.4, 7, true); if (!up && t > T - 0.32) { up = true; S.state(q, ST.JUMP); if (mk) S.state(mk, ST.JUMP); } }); k.aim = undefined; S.run(0.35); if (mk) { S.busy.delete(mk); mk.slow = S.t + 1.2; } S.busy.delete(q); S.carry(q, x, y, 6, 1.2);
  } else {
    const loop = e.play === 'loop' || kind === 'two', n = loop ? 2 : 2 + r.int(0, 1), bx = clamp(x - (kind === 'goal' ? 42 : 24) - r.next() * 10, 62, LEN - 46), by = clamp(y + (r.next() * 2 - 1) * 30, 12, WIDE - 12);
    const a = near({ att: i => S.att(i) }, 0, 0, [q], [7, 8, 5, 6, 4, 9, 11]); S.start(bx, by, a); let c = a; S.mark('say', { txt: kind === 'two' ? 'They work it around the arc.' : e.how === 'steal' ? 'They have won it high up the pitch.' : 'They build through the hands.' });
    S.carry(c, bx + 6, by, 7, 1.4);
    for (let i = 1; i < n; i++) { const u = i / n, px = bx + (x - bx) * u + (loop ? 2 : 0), py = by + (y - by) * u + (r.next() * 2 - 1) * 5, o = near(S, px, py, [c, q]); if (!o) break; S.pass(c, o, px, py); c = o; S.carry(c, c.x + 3, c.y + (y - c.y) * 0.15, 6.5, 0.7); }
    const lead = kind === 'goal' ? 5 : 3.5; S.pass(c, q, x - lead, y + (y > MID ? 2 : -2)); S.carry(q, x, y, 8, 1.4);
  }
  if (kind === 'two' && hyp(LEN - q.x, MID - q.y) < 41) { S.carry(q, Math.min(x, q.x) - 2, how === 'design' ? q.y : y, 6, 1.5); } // his standing foot has to be outside the arc
  S.shoot(q, kind, res, say, e.out);
}
// Where a set piece is taken from. A 45 is level with where the ball went out; a broken 4/3 is in front of the posts.
function place(r, e, two) {
  if (e.src === '45') return [LEN - 45, MID + (r.chance(0.5) ? 1 : -1) * (6 + r.next() * 22)];
  if (e.src === 'breach') return e.v === 'arc' ? [LEN - 41.5, MID + (r.next() * 2 - 1) * 3] : [LEN - (e.at13 ? 13 : 20), MID];
  return two ? spot(r, 42, 48, 0.65) : spot(r, 18, 36, 0.85);
}
function clear(S, x0, not) { // everyone out past x0 metres from the end line, and out of the D
  for (let i = 0; i < 30; i++) { const q = S.p[i]; if (!q.on || not.includes(q)) continue; const dy = Math.abs(q.y - MID), lim = LEN - x0 - (dy < 13 ? Math.sqrt(169 - dy * dy) : 0) - 1; if (q.x > lim) { S.put(q, lim - S.r.next() * 2, q.y); q.vx = q.vy = 0; S.busy.add(q); } }
}
function penalty(S, e, q, kind, res, say) { // the ball on the spot, eleven metres out, and only the keeper to beat
  const gk = S.def(0), x = LEN - 11, y = MID; S.press = false; S.start(LEN - 30, MID, null); S.busy.add(q); if (gk) { S.put(gk, LEN - 0.4, MID); gk.vx = gk.vy = 0; gk.h = Math.PI; S.busy.add(gk); } clear(S, 20, [q, gk]);
  const b = S.ball; b.by = null; b.fl = null; b.x = x; b.y = y; b.z = 0.14; S.put(q, x - 6, y - 1.6); q.vx = q.vy = 0; q.setting = true; q.aim = Math.atan2(MID - q.y, LEN - q.x); S.mark('say', { txt: `Penalty. ${q.w.p.n} against the keeper.` });
  S.run(1.6, () => { S.go(q, q.x, q.y, 0.4); if (gk) S.go(gk, LEN - 0.4, MID + Math.sin(S.t * 3) * 0.7, 2); }); q.setting = false; S.until(() => hyp(q.x - x, q.y - y) < 0.75, 3, () => S.go(q, x, y, 6, true)); S.shoot(q, kind, res, say, e.out);
}
function sideline(S, e, q, two, res, say) { // from the hands, off the sideline
  const { d, s } = e.at, x = LEN - d, y = s > 0 ? WIDE + 0.3 : -0.3; S.press = false; S.start(x - 6, MID + s * 34, null); S.busy.add(q); S.put(q, x - 0.5, y); q.vx = q.vy = 0; S.give(q); q.setting = true; q.aim = Math.atan2(MID - y, LEN - x);
  S.mark('say', { txt: `Sideline kick. ${q.w.p.n} fancies it${two ? ', and it is worth two' : ''}.` }); S.run(1.5, () => S.go(q, q.x, q.y, 0.4)); q.setting = false; S.shoot(q, two ? 'two' : 'point', res, say);
}
// A man who has to be under a high ball starts close enough to get there.
function arrive(S, q, x, y) { const d = hyp(q.x - x, q.y - y); if (d > 15) S.put(q, x + (q.x - x) / d * 15, y + (q.y - y) / d * 15); S.busy.add(q); S.go(q, q.x - 1, q.y, 1.5); }
function markKick(S, e, q, res, say) { // caught clean inside the 20, everybody stops, and he kicks it from his hands
  const r = S.r, tx = LEN - 11 - r.next() * 7, ty = MID + (r.next() * 2 - 1) * 15, sx = LEN - 47 - r.next() * 5, sy = clamp(MID + (r.next() * 2 - 1) * 26, 14, WIDE - 14), k = near(S, sx, sy, [q], [7, 8, 5, 10, 9, 11]), mk = S.def(PAIR[q.slot]) || S.def(2);
  S.start(sx - 8, sy, k); arrive(S, q, tx, ty); S.mark('say', { txt: 'Kicked in from beyond the 45.' }); S.carry(k, sx - 0.5, sy, 7); k.aim = Math.atan2(ty - k.y, tx - k.x); S.state(k, ST.KICK); S.busy.add(q); if (mk) S.busy.add(mk); S.run(0.22); const T = 2; S.ball.by = null; S.send(q, T, 9, 2.4); let up = false;
  S.until(() => S.ball.by === q, 4, t => { S.go(q, tx, ty, 7, true); if (mk) S.go(mk, tx + 0.9, ty + 0.4, 7, true); if (!up && t > T - 0.32) { up = true; S.state(q, ST.JUMP); if (mk) S.state(mk, ST.JUMP); } }); k.aim = undefined; S.mark('say', { txt: `Mark! ${q.w.p.n} puts the hand up.` }); S.press = false;
  S.run(1.6, t => { S.go(q, tx - (t > 0.6 ? 3 : 0), ty, 2.5); if (mk) S.go(mk, tx + 2.5, ty, 3); }); S.shoot(q, 'point', res, say);
}
function free(S, e, q, two, res, say, goal) { // a placed ball: the shape holds, the kicker takes his steps
  const r = S.r, [x, y] = place(r, e, two); S.press = false; S.start(x - 6, y, q); S.busy.add(q); S.ball.by = null; S.ball.x = x; S.ball.y = y; S.ball.z = 0.14; q.setting = true; q.aim = Math.atan2(MID - y, LEN - x); S.put(q, x - Math.cos(q.aim) * 4, y - Math.sin(q.aim) * 4 - 1.2); q.vx = q.vy = 0;
  S.mark('say', { txt: `${q.w.p.n} stands over it${e.src === '45' ? ' on the 45' : two ? ', outside the arc' : e.src === 'breach' ? `, ${LEN - x} metres out` : ''}.` }); if (e.src === 'breach' && !two) { S.start(x - 14, y, null); S.busy.add(q); clear(S, LEN - x, [q, S.def(0)]); S.ball.by = null; S.ball.x = x; S.ball.y = y; S.ball.z = 0.14; S.put(q, x - 4, y - 1.2); q.vx = q.vy = 0; } S.run(1.2, () => S.go(q, q.x, q.y, 0.4)); q.setting = false; S.until(() => hyp(q.x - x, q.y - y) < 0.75, 3, () => S.go(q, x, y, 5, true)); S.shoot(q, goal ? 'goal' : two ? 'two' : 'point', res, say, e.out);
}
function quick(S, e, q, res, say) { // up and gone while they are still arguing
  const r = S.r, bx = LEN - 27 - r.next() * 6, by = MID + (r.next() * 2 - 1) * 20, k = near(S, 0, 0, [q], [10, 9, 11, 13, 12, 14]), [x, y] = spot(r, 7, 11, 0.6); S.press = false; S.start(bx, by, k); S.ball.by = k; S.mark('say', { txt: 'Free in, and he goes quickly!' }); S.busy.add(k); S.run(0.5, () => S.go(k, bx, by, 1)); S.busy.delete(k); S.press = true; S.pass(k, q, x - 4, y); S.carry(q, x, y, 8, 1.2); S.shoot(q, 'goal', res, say, e.out);
}
function steal(S) { // a short kick-out read by a forward pushing up; the attacking side here is the one that wins it
  const r = S.r, gk = S.def(0), side = r.chance(0.5) ? 1 : -1, tx = LEN - 44 - r.next() * 5, ty = MID + side * (17 + r.next() * 8), to = S.def(side > 0 ? 1 : 3) || S.def(2), th = near(S, tx - 6, ty - side * 6, [], [12, 13, 14, 9, 10, 11]); if (!gk || !to || !th) return null;
  S.press = false; S.start(LEN - 62, MID, null); S.put(gk, LEN - 8, MID); S.put(to, tx + 4, ty); S.put(th, tx - 4, ty - side * 9); const b = S.ball; b.x = LEN - 11; b.y = MID; b.z = 0.14; [gk, to, th].forEach(q => S.busy.add(q)); S.busy.add(S.p[REF]); S.mark('say', { txt: 'Short kick-out, and it has to go beyond the arc.' });
  gk.aim = Math.atan2(ty - MID, tx - LEN + 11); gk.setting = true; S.run(0.8, () => { S.go(gk, LEN - 8, MID, 1); S.go(to, tx + 1, ty, 3); }); gk.setting = false; S.until(() => hyp(gk.x - b.x, gk.y - b.y) < 0.8, 2, () => { S.go(gk, b.x, b.y, 5, true); S.go(to, tx, ty, 4); }); S.state(gk, ST.KICK); S.run(0.2);
  const d = hyp(tx - b.x, ty - b.y); S.send(th, 0.5 + d / 22, 2.4, 1.2); S.until(() => b.by === th, 4, () => { S.go(to, tx, ty, 5); S.go(th, tx - 0.4, ty - side * 1.2, 9, true); }); S.mark('turn', { steal: 1 }); [gk, to, th, S.p[REF]].forEach(q => S.busy.delete(q)); gk.aim = undefined; to.slow = S.t + 1; return th;
}
function black(S, e, say) { // a runner through, hauled down. The man who did it walks. The attacking side here is the one fouled
  const r = S.r, d = S.p.find(q => q.side === 1 && q.on && q.w.p.id === e.pid); if (!d) return; const bx = 84 + r.next() * 16, by = 20 + r.next() * 46, c = near(S, bx, by, [], [9, 10, 11, 7, 8]); S.start(bx, by, c); S.put(d, bx + 7, by + 3); S.busy.add(c); S.busy.add(d); S.press = false; S.mark('say', { txt: `${c.w.p.n} is through a gap.` });
  S.until(() => hyp(d.x - c.x, d.y - c.y) < 1.2, 4, () => { S.go(c, c.x + 8, c.y, 8.5, true); S.go(d, c.x + c.vx * 0.35, c.y + c.vy * 0.35, 9, true); }); S.gather(c); S.state(d, ST.TACKLE); d.vx = c.vx * 0.6; d.vy = c.vy; S.state(c, ST.DOWN); S.ball.by = null; S.ball.roll = [c.vx * 0.7, 1.5]; const ref = S.p[REF]; S.busy.add(ref);
  S.until(() => hyp(ref.x - d.x, ref.y - d.y) < 3, 3.2, () => { S.go(ref, d.x - 2, d.y - 1.6, 8); }); S.state(ref, ST.SIGNAL); S.mark('card', say); S.run(2.6, t => { S.go(ref, ref.x, ref.y, 0.5); if (t > 0.9) { S.state(d, ST.SAD); S.go(d, d.x, d.y > MID ? WIDE + 3 : -3, 3.4); } S.go(c, c.x, c.y, 0.5); });
}

export function buildClip(m, e, text = '') {
  if (!e?.on) return null;
  const r = rng(hash(m.seed, 'clip', e.i)), out = { n: 0, men: [], ball: [], tap: [], marks: [], flag: null }, foul = ['black', 'red'].includes(e.type) ? { ...e, side: 1 - e.side } : e, S = new Scene(foul, r, out), q = S.who(e.pid), say = { txt: text, sc: e.sc }; S.star = foul === e ? q : null;
  const won = e.from === undefined ? null : m.ev[e.from];
  const good = !['wide', 'wide2', 'freewide', 'save'].includes(e.type), net = ['goal', 'save'].includes(e.type), res0 = net ? (good ? 'score' : 'save') : good ? 'score' : 'wide';
  if (e.src === 'pen' && q) penalty(S, e, q, e.v === 'goal' ? 'goal' : 'point', res0, say);
  else if (e.src === 'mark' && q) markKick(S, e, q, res0, say);
  else if (e.src === 'side' && q) sideline(S, e, q, e.type === 'free2' || !!e.far, res0, say);
  else if (e.src === 'breach' && q) free(S, e, q, e.v === 'arc', res0, say, net);
  else if (['goal', 'save'].includes(e.type) && q) { const res = e.type === 'goal' ? 'score' : 'save'; if (e.play === 'quick' && !won) quick(S, e, q, res, say); else build(S, e, q, 'goal', res, say, won); }
  else if (e.type === 'point' && q) build(S, e, q, 'point', 'score', say, won); else if (e.type === 'two' && q) build(S, e, q, 'two', 'score', say, won);
  else if (['wide', 'wide2'].includes(e.type) && q) build(S, e, q, e.type === 'wide2' ? 'two' : 'point', 'wide', say, won);
  else if (['free', 'free2', 'freefar'].includes(e.type) && q) free(S, e, q, e.type === 'free2', 'score', say); else if (e.type === 'freewide' && q) free(S, e, q, !!e.far, 'wide', say);
  else if (['black', 'red'].includes(e.type)) black(S, e, say);
  if (out.n < 10) return null;
  return finish(e, S, out, m, (foul.side === 1) !== (e.per % 2 === 0)); // the home side plays left to right in the first half, and they change ends
}
function finish(e, S, out, m, flip) {
  const n = out.n, men = Float32Array.from(out.men), ball = Float32Array.from(out.ball), cam = new Float32Array(n * 2), win = 24;
  if (flip) { for (let i = 0; i < n * MEN * F; i += F) if (men[i + 4] >= 0) { men[i] = LEN - men[i]; men[i + 1] = WIDE - men[i + 1]; men[i + 2] += Math.PI; } for (let i = 0; i < n * 4; i += 4) { ball[i] = LEN - ball[i]; ball[i + 1] = WIDE - ball[i + 1]; } }
  const hit = out.shot ? Math.round(out.shot.t0 * HZ) : n + 99, goalX = flip ? 0 : LEN; if (out.shot && flip) { out.shot.x = LEN - out.shot.x; out.shot.y = WIDE - out.shot.y; }
  const gl = out.marks.find(k => k.kind2 === 'goal'), cut = gl ? Math.round((gl.t + 0.6) * HZ) : n + 99, hero = S.p.findIndex(q => q.on && q.st === ST.JOY && q.w.p.id === e.pid), at = (i, o) => { i = clamp(i, 0, n - 1); return i > cut && hero >= 0 ? men[(i * MEN + hero) * F + o] : i >= hit ? (o ? (ball[i * 4 + 1] + MID) / 2 : (clamp(ball[i * 4], 0, LEN) + goalX) / 2) : ball[i * 4 + o]; }; // from the strike, keep the goal in the picture too // after a goal, look at the man who got it
  let sx = 0, sy = 0; const X = i => at(i, 0), Y = i => at(i, 1); for (let k = -win; k <= win; k++) { sx += X(k); sy += Y(k); } // the camera leads the ball a little and never jerks
  for (let i = 0; i < n; i++) { cam[i * 2] = sx / (2 * win + 1); cam[i * 2 + 1] = sy / (2 * win + 1); sx += X(i + win + 1) - X(i - win); sy += Y(i + win + 1) - Y(i - win); }
  const who = S.p.map(q => (q.side < 2 && q.on ? { side: q.side ? 1 - S.poss : S.poss, no: q.w.no, name: q.w.p.n, gk: q.slot === 0, big: q.a.strength > 72 } : null));
  return { n, dur: (n - 1) / HZ, men, ball, tap: Float32Array.from(out.tap), cam, marks: out.marks, flag: out.flag, shot: out.shot || null, close: ['goal', 'save'].includes(e.type), who, e, wet: !!m.env?.wet, arcEnd: !!m.R?.arcEnd, dir: flip ? -1 : 1 };
}
export function sampler(clip) {
  const o = { men: new Float32Array(MEN * F), ball: [0, 0, 0, -1], cam: [0, 0], tap: 0 }; // tap: how far through a solo (above 0) or a hop (below 0) he is
  return t => {
    const f = clamp(t * HZ, 0, clip.n - 1), i = Math.floor(f), j = Math.min(i + 1, clip.n - 1), u = f - i, A = i * MEN * F, B = j * MEN * F, M = clip.men;
    for (let q = 0; q < MEN * F; q += F) {
      const a = A + q, b = B + q; o.men[q] = M[a] + (M[b] - M[a]) * u; o.men[q + 1] = M[a + 1] + (M[b + 1] - M[a + 1]) * u; o.men[q + 2] = M[a + 2] + wrap(M[b + 2] - M[a + 2]) * u;
      o.men[q + 3] = M[a + 3] + (M[b + 3] - M[a + 3]) * u; o.men[q + 4] = M[a + 4]; o.men[q + 5] = M[a + 5] + (M[a + 4] === M[b + 4] ? u / HZ : 0); o.men[q + 6] = M[a + 6] + (M[b + 6] - M[a + 6]) * u;
    }
    for (let q = 0; q < 3; q++) o.ball[q] = clip.ball[i * 4 + q] + (clip.ball[j * 4 + q] - clip.ball[i * 4 + q]) * u;
    { const a = clip.tap?.[i] || 0, b = clip.tap?.[j] || 0; o.tap = a * b > 0 && Math.abs(b) > Math.abs(a) ? a + (b - a) * u : a; } o.ball[3] = clip.ball[i * 4 + 3]; o.cam[0] = clip.cam[i * 2] + (clip.cam[j * 2] - clip.cam[i * 2]) * u; o.cam[1] = clip.cam[i * 2 + 1] + (clip.cam[j * 2 + 1] - clip.cam[i * 2 + 1]) * u; return o;
  };
}

// ---------- colours ----------
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), apart = (a, b) => { const x = rgb(a), y = rgb(b); return hyp((x[0] - y[0]) * 0.9, (x[1] - y[1]) * 1.2, (x[2] - y[2]) * 0.7); }, light = h => { const c = rgb(h); return (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255; };
export function kits(H, A) { // the away side changes if the two would be hard to tell apart; goalkeepers wear their own colour
  const mk = (a, b, gk) => ({ body: a, trim: b, ink: light(a) > 0.55 ? '#111111' : '#ffffff', gk, gkInk: light(gk) > 0.55 ? '#111111' : '#ffffff' }), [body, trim] = [[A[0], A[1]], [A[1], A[0]], ['#f4f4f0', A[0]], ['#20242c', A[0]]].find(([b]) => apart(b, H[0]) > 120) || ['#f4f4f0', A[0]];
  const pick = not => ['#f2d21f', '#8e44ad', '#19b5c9', '#e8590c', '#222831'].find(c => not.every(x => apart(c, x) > 105)) || '#8e44ad', g1 = pick([H[0], body]); return [mk(H[0], H[1], g1), mk(body, trim, pick([H[0], body, g1]))];
}

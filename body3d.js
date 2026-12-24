// The players in the 3D views: what each man is doing, and how he is drawn. pitch3d.js owns the scene, the camera and the ball;
// motion.js has the recordings, the skeleton and the reaching.
// A man's pose is made in layers: the recorded movement for what he is doing, his balance, where he looks, his hands (on the ball,
// on a man, on his hips), then his feet, which stay where they were put down. When he changes what he is doing the difference
// from the old pose fades out, so nothing snaps.
import * as T from './vendor/three-2.mjs';
import { LEN, WIDE, MEN, REF, F, HZ, ST } from './highlights.js?v=20261224170536';
import { MOVES, LEVELS, EYES, B, N, REST, newPose, newSpace, copy, sample, blend, mixq, mulq, axisq, rot, work, spin, reach, place, fingers, pack, PALM } from './motion.js?v=20261224170536';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sat = v => clamp(v, 0, 1), mix = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), frac = x => x - Math.floor(x);
export const SKIN = '#b98260', HAIR = '#2b211c';
const LOW = [ST.DOWN, ST.UP, ST.TACKLE, ST.DIVE], GAITS = [MOVES.walk, MOVES.jog, MOVES.run, MOVES.sprint], strideOf = m => m.speed * m.time;
// how each way of going down pairs with the way he gets up again: [move, lying at, on hands and knees at, standing at]
const FALLS = [['up1', 0.1, 0.52, 0.86], ['up2', 0.06, 0.62, 0.9], ['up4', 0.05, 0.62, 0.9]];

// ---------- movement ----------
const P = newPose(), A = newPose(), C = newPose(), W = newSpace(), t0 = new Float32Array(4), t1 = new Float32Array(4), a3 = [0, 0, 0], b3 = [0, 0, 0];

function stride(v) { let i = 0; while (i < GAITS.length - 2 && v > GAITS[i + 1].speed) i++; const u = sat((v - GAITS[i].speed) / (GAITS[i + 1].speed - GAITS[i].speed)); return [i, u, mix(strideOf(GAITS[i]), strideOf(GAITS[i + 1]), u) * (v < 1.3 ? 0.5 + 0.5 * v / 1.3 : v > 7.1 ? 1 + (v - 7.1) * 0.05 : 1)]; }
const strideLen = (v, back) => (back ? strideOf(MOVES.back) * (0.45 + 0.55 * sat(v / 1.7)) : stride(v)[2]);

// running, walking, backing off and standing, blended by speed, all in step with each other
function gait(m, v, set) {
  const on = sat(v / 1.15), idle = set > 0 ? frac(m.now / MOVES.ready.time + m.i * 0.37) : 0;
  sample(P, MOVES.stand, frac(m.now / MOVES.stand.time * (0.8 + m.i % 5 * 0.08) + m.i * 0.37), m.i % 2 > 0); if (set > 0) blend(P, sample(A, MOVES.ready, idle, m.i % 2 > 0), set);
  if (on <= 0) return;
  if (m.back) sample(A, MOVES.back, m.ph); else { const [i, u] = stride(v); sample(A, GAITS[i], m.ph); if (u > 0) blend(A, sample(C, GAITS[i + 1], m.ph), u); }
  blend(P, A, ease(on));
}
const turnRoot = (x, y, z, a) => { axisq(t0, x, y, z, a); mulq(t1, 0, t0, 0, P.q, 0); P.q.set(t1, 0); }, lean = (b, x, y, z, a) => { axisq(t0, x, y, z, a); mulq(t1, 0, t0, 0, P.q, B[b] * 4); P.q.set(t1, B[b] * 4); };
const hand = (g, x, y, z, f, n, close, pole, w = 1) => { g.x = x; g.y = y; g.z = z; g.f = f; g.n = n; g.close = close; g.pole = pole; g.w = w; };
const L_ = { w: 0 }, R_ = { w: 0 }, FWD = [0, 0, 1], UPW = [0, 1, 0], DOWNW = [0, -1, 0];

// What he is doing this frame: fills P with the recorded pose, and says where his hands should go (chest = moves with his chest).
function act(m, c) {
  const { st, ss, v, i } = m, side = i % 2 ? 1 : -1; let chest = true, feet = 1; L_.w = R_.w = 0; m.curl = 0.42 + 0.3 * sat(v / 5);
  if (st === ST.RUN || st === ST.SIGNAL || st === ST.FLAG || st === ST.PASS || st === ST.JOY || st === ST.SAD) {
    const still = 1 - sat(v / 1.1), jumpy = st === ST.JOY && v < (m.jumpy ? 1.6 : 0.9) && i % 3 !== 1; m.jumpy = jumpy; m.bow = st === ST.SAD && i % 3 === 2 && v < (m.bow ? 1.4 : 0.8);
    gait(m, v, !c.calm && i !== REF && st === ST.RUN ? still : 0);
    if (jumpy) { sample(A, MOVES.jump, 0.06 + 0.86 * frac((ss + i * 0.23) / 1.5)); m.beat = Math.floor((ss + i * 0.23) / 1.5) % 2; A.p[0] = A.p[2] = 0; blend(P, A, sat(ss / 0.2)); }
    // legs point the way he is going; his chest turns back the way he is facing
    const w = clamp(m.back ? wrap(m.way - PI) : m.way, -1.25, 1.25) * sat(v / 1); if (Math.abs(w) > 0.02) { turnRoot(0, 1, 0, w); lean('spine', 0, 1, 0, -w * 0.45); lean('chest', 0, 1, 0, -w * 0.4); }
    turnRoot(1, 0, 0, clamp(m.acc * 0.024, -0.24, 0.26) * Math.cos(m.way)); turnRoot(0, 0, 1, clamp(m.turn * v * 0.017, -0.38, 0.38)); // into the acceleration, and into the turn
    const tip = clamp(m.acc * 0.024, -0.24, 0.26); P.p[2] += tip * 0.55; P.p[0] -= clamp(m.turn * v * 0.017, -0.38, 0.38) * 0.75;
    if (st === ST.JOY) { const k = i % 3, b = Math.sin(ss * 8 + i); m.curl = 0.95; if (k === 0) { hand(L_, 0.3, 1.98 + b * 0.04, 0.16, UPW, [0, 0, 1], 0.95, [1, 0, 0.2]); hand(R_, -0.3, 1.98 + b * 0.04, 0.16, UPW, [0, 0, 1], 0.95, [-1, 0, 0.2]); } else if (k === 1) hand(R_, -0.27, 1.72 + b * 0.12, 0.3, UPW, [0.4, 0, 1], 1, [-1, -0.3, 0]); else { hand(L_, 0.72, 1.6 + b * 0.05, 0.22, [0.8, 0.5, 0.3], [0, 0.4, 1], 0.1, [0, -1, -0.3]); hand(R_, -0.72, 1.6 + b * 0.05, 0.22, [-0.8, 0.5, 0.3], [0, 0.4, 1], 0.1, [0, -1, -0.3]); } }
    else if (st === ST.SAD) { const k = i % 3; if (k === 1) { hand(L_, 0.09, 1.86, 0.0, [-0.8, 0.3, -0.4], DOWNW, 0.3, [1, 0.3, 0.2]); hand(R_, -0.09, 1.86, 0.0, [0.8, 0.3, -0.4], DOWNW, 0.3, [-1, 0.3, 0.2]); } else if (m.bow) { const u = 1; lean('spine', 1, 0, 0, 0.5 * u); lean('chest', 1, 0, 0, 0.42 * u); lean('hips', 1, 0, 0, 0.35 * u); m.bend = u; chest = false; hand(L_, 0.17, 0.58, 0.27, DOWNW, [-0.2, 0, -1], 0.4, [1, 0, -0.4], u); hand(R_, -0.17, 0.58, 0.27, DOWNW, [0.2, 0, -1], 0.4, [-1, 0, -0.4], u); } else { hand(L_, 0.19, 1.07, 0.05, [-0.3, -0.6, 0.75], [-1, 0, 0], 0.35, [1, 0, -0.5]); hand(R_, -0.19, 1.07, 0.05, [0.3, -0.6, 0.75], [1, 0, 0], 0.35, [-1, 0, -0.5]); lean('neck', 1, 0, 0, 0.3); } }
    else if (st === ST.SIGNAL) hand(R_, -0.27, 2.1, 0.06, UPW, [0, 0, 1], 0.05, [-1, 0, 0.2]);
    else if (st === ST.FLAG) hand(R_, -0.3 + Math.sin(ss * 8) * 0.14, 2.02, 0.14, UPW, [0, 0, 1], 1, [-1, 0, 0.2]);
    else if (st === ST.PASS) { const u = sat(ss / 0.32), hit = ease(sat(u / 0.4)), k = 1 - ease(sat((u - 0.55) / 0.45)); m.curl = 0.9; hand(L_, 0.02, 1.08, 0.42, [-0.3, 0.1, 0.9], UPW, 0.25, [1, -0.6, -0.2], k); hand(R_, mix(-0.32, 0.02, hit), mix(0.92, 1.16, hit), mix(-0.02, 0.5, hit), [0.1, 0.3, 1], [0.9, 0, 0.1], 1, [-1, -0.4, -0.5], k); } // the ball on one palm, struck with the other fist
    if (c.holds) m.tuck = v > 2.6 ? 1 : 0;
  } else if (st === ST.HELD) { // crowded: bent over the ball, turning one way and the other to shield it
    gait(m, 0, 1); const u = ease(sat(ss / 0.3)); lean('spine', 1, 0, 0, 0.3 * u); lean('chest', 0, 0, 1, Math.sin(ss * 5 + i) * 0.07 * u); turnRoot(0, 1, 0, Math.sin(ss * 2.6 + i) * 0.42 * u); m.tuck = 0;
  } else if (st === ST.GRIP) { // touch-tight: a forearm on his back, the near hand going for the ball
    gait(m, 0, 1); lean('spine', 1, 0, 0, 0.14); const g = c.man || [0.6, 0], z = clamp(g[0] - 0.02, 0.26, 0.6), x = clamp(g[1], -0.3, 0.3), jab = Math.max(0, Math.sin(ss * 5.5 + i)); chest = false; m.curl = 0.4;
    const arm = (h, s, u) => (u ? hand(h, x + s * (0.34 - jab * 0.1), 1.02, z + 0.08 + jab * 0.22, [-s * 0.35, 0, 1], [-s, 0.3, 0.2], 0.12, [s, -0.6, -0.4]) : hand(h, x + s * 0.12, 1.16, z, [-s * 0.6, 0.5, 0.5], [0, 0, 1], 0.25, [s, -0.7, 0])); arm(L_, 1, side > 0); arm(R_, -1, side < 0);
  } else if (st === ST.TACKLE) { // the same, then down with him
    sample(P, MOVES.push, frac(ss * 0.8 + i * 0.41), side > 0); P.p[0] *= 0.4; P.p[2] = P.p[2] * 0.3 - 0.1; const go = sat((ss - 0.12) / 0.5), [key, lie, , top] = FALLS[i % 2]; if (go > 0) { sample(A, MOVES[key], mix(top - 0.12, lie, go * go * (1.6 - 0.6 * go)), side > 0); A.p[2] *= 0.6; if (c.manLow || c.man) A.p[1] += 0.15 * go; blend(P, A, sat(go * 2.4)); } hug(m, c, ss < 0.6 ? 1 : 0, false); chest = false; feet = 1 - sat(go * 3);
  } else if (st === ST.DOWN) { const [key, lie, , top] = FALLS[i % 3], u = sat(ss / 0.55); sample(P, MOVES[key], mix(top - 0.1, lie, u * u * (1.7 - 0.7 * u)) + Math.sin(m.now * 1.4 + i) * 0.004 * u, side > 0); P.p[2] *= 0.65; m.tuck = 0; feet = 1 - sat(u * 3);
  } else if (st === ST.DIVE && m.across) { // a goalkeeper's save: along the ground or through the air to one side, chest to the play, hands to the ball
    const s = m.across, u = ease(sat(ss / 0.24)); sample(P, MOVES.dive, (11 + ss * 34) / 45, s > 0); turnRoot(0, 0, 1, -s * 1.15 * u); turnRoot(0, 1, 0, s * PI / 2 * u); P.p[0] = s * mix(0, 0.3, sat(ss / 0.4)); P.p[2] = 0; feet = 0; for (const b of ['thighL', 'thighR', 'shinL', 'shinR']) { IDENT.fill(0); IDENT[3] = 1; mixq(P.q, B[b] * 4, IDENT, 0, 0.6 * u); } chest = false; const b = c.ball, far = b && Math.hypot(b[0], b[2]) < 3.2, y = c.holds ? mix(0.7, 0.2, sat((ss - 0.35) / 0.3)) : far ? clamp(b[1] / m.k, 0.1, 2) : Math.max(0.18, 1.1 - ss * 1.6), x = s * mix(0.5, 1.42, u);
    hand(L_, x, y + (s > 0 ? -0.1 : 0.1), 0.2, [s, 0.05, 0.1], [0, s > 0 ? 0.5 : -0.5, 1], 0.06, [0, 1, 0.3], u); hand(R_, x, y + (s > 0 ? 0.1 : -0.1), 0.2, [s, 0.05, 0.1], [0, s > 0 ? -0.5 : 0.5, 1], 0.06, [0, 1, 0.3], u);
  } else if (st === ST.DIVE) { sample(P, MOVES.dive, (11 + ss * 34) / 45, side > 0); P.p[0] = 0; P.p[2] = mix(0, 0.25, sat(ss / 0.4)); feet = 0; const u = ease(sat(ss / 0.26)); chest = false; const y = c.ball && Math.hypot(c.ball[0], c.ball[2]) < 2.4 ? clamp(c.ball[1] / m.k, 0.1, 1.1) : Math.max(0.1, 0.95 - ss * 2.5), z = mix(0.5, 1.38, u); // hands down on the boot for a block hand(L_, 0.11, y, z, [0, -0.15, 1], [-1, -0.1, 0], 0.2, [1, 0.3, 0], u); hand(R_, -0.11, y, z, [0, -0.15, 1], [1, -0.1, 0], 0.2, [-1, 0.3, 0], u);
  } else if (st === ST.KICK) { sample(P, MOVES.kick, (11.4 + ss * 30) / 54); P.p[2] = clamp(P.p[2] * 0.7, -0.3, 0.12); P.p[0] *= 0.5; feet = 0.6; if (c.holds && ss < 0.14) { const u = 1 - sat(ss / 0.14); hand(R_, -0.1, 1.0, 0.4, [0.1, -0.1, 1], [0.4, 0.8, 0], 0.15, [-1, -0.6, -0.4], u); } // out of the hand and onto the boot
  } else if (st === ST.JUMP) { sample(P, MOVES.jump, (13 + ss * 32) / 56); P.p[0] = P.p[2] = 0; feet = 0; if (!c.reach && !c.holds) { const u = ease(sat(ss / 0.3)); hand(L_, 0.15, 2.0, 0.24, [0, 1, 0.15], [-0.4, 0, 1], 0.12, [1, 0, 0.3], u); hand(R_, -0.15, 2.0, 0.24, [0, 1, 0.15], [0.4, 0, 1], 0.12, [-1, 0, 0.3], u); } }
  return [chest, feet];
}
function hug(m, c, u, high) { const g = c.man || [0.62, 0]; m.curl = 0.5; const y = (c.manLow ? 0.35 : high ? 1.2 : 0.86), z = clamp(g[0] + 0.05, 0.3, 0.75), x = clamp(g[1], -0.3, 0.3); hand(L_, x - 0.02, y, z + 0.1, [-0.95, 0, 0.1], [0, 0, -1], 0.35, [1, -0.1, 0.2], u); hand(R_, x + 0.02, y - 0.09, z + 0.09, [0.95, 0, 0.1], [0, 0, -1], 0.35, [-1, -0.1, 0.2], u); }

// Where the ball sits when he has it, from his chest: in both hands in front, or tucked under his right arm on the run.
// On the ground he curls up over it.
const TWO = [-0.02, 1.16, 0.33], ONEARM = [-0.215, 1.2, 0.16], UNDER = [-0.03, 1.4, 0.25], HIGH = [0, 2.14, 0.2], seat = (m, j) => mix(mix(mix(TWO[j], ONEARM[j], m.carry), UNDER[j], m.lie), HIGH[j], m.high);

function pose(m, c) {
  const { st, i } = m; m.now = c.now; m.bend = 0; let [chest, feet] = act(m, c);
  const rising = m.rise > 0 && m.rise < 1; if (rising) { const [key, , knees, top] = FALLS[m.fall], u = m.rise; sample(A, MOVES[key], mix(m.riseFrom, top, u), (i % 2 ? 1 : -1) > 0); A.p[2] *= 0.65; const k = 1 - ease(sat((u - 0.62) / 0.38)); blend(P, A, k); feet = u < 0.5 ? 0 : feet; L_.w *= 1 - k; R_.w *= 1 - k; }
  const key = `${st}${c.holds ? 'b' : ''}${rising ? 'r' : ''}${m.back ? 'k' : ''}${m.jumpy ? 'j' + m.beat : ''}${m.bow ? 'b' : ''}`; // carry the old pose over, and let it fade
  if (m.fresh) { m.off.p.fill(0); for (let j = 0; j < N; j++) { m.off.q.fill(0, j * 4, j * 4 + 3); m.off.q[j * 4 + 3] = 1; } }
  else if (key !== m.key) { for (let k = 0; k < 3; k++) m.off.p[k] = m.out.p[k] - P.p[k]; for (let j = 0; j < N * 4; j += 4) { const q = P.q; t0[0] = -q[j]; t0[1] = -q[j + 1]; t0[2] = -q[j + 2]; t0[3] = q[j + 3]; mulq(m.off.q, j, m.out.q, j, t0, 0); if (m.off.q[j + 3] < 0) for (let k = 0; k < 4; k++) m.off.q[j + k] *= -1; } }
  if (key !== m.key) m.since = 0; m.since += c.dt; m.key = key; const k = 1 - Math.exp(-c.dt * mix(0.25, 1.15, sat(m.since / 0.13)) * (st === ST.DOWN || st === ST.DIVE || st === ST.KICK ? 12 : 8.5)); IDENT.fill(0); IDENT[3] = 1; for (let j = 0; j < 3; j++) { m.off.p[j] *= 1 - k; P.p[j] += m.off.p[j]; } for (let j = 0; j < N * 4; j += 4) { mixq(m.off.q, j, IDENT, 0, k); mulq(t1, 0, m.off.q, j, P.q, j); P.q.set(t1, j); } copy(m.out, P);
  // where he looks
  const ly = m.look += (clamp(c.look, -1.2, 1.2) - m.look) * Math.min(1, c.dt * 6), lp = m.up += (clamp(c.lookUp, -0.6, 0.45) - m.up) * Math.min(1, c.dt * 6), up = LOW.includes(st) || rising ? 0.25 : 1; lean('neck', 0, 1, 0, ly * 0.45 * up); lean('head', 0, 1, 0, ly * 0.5 * up); lean('neck', 1, 0, 0, -lp * 0.4 * up); lean('head', 1, 0, 0, -lp * 0.5 * up);
  m.low += ((st === ST.RUN ? c.low : 0) - m.low) * (m.fresh ? 1 : 1 - Math.exp(-c.dt * 8)); if (m.low > 0.01) { P.p[1] -= 0.3 * m.low; lean('hips', 1, 0, 0, 0.5 * m.low); lean('spine', 1, 0, 0, 0.35 * m.low); }
  const tap = st === ST.RUN && c.holds ? c.tap : 0, tp = Math.abs(tap), out = tap ? Math.sin(PI * sat((tp - 0.06) / 0.88)) : 0; if (out) { lean('spine', 1, 0, 0, 0.12 * out); lean('neck', 1, 0, 0, 0.22 * out); lean('head', 1, 0, 0, 0.2 * out); }
  if (c.thrown !== null && st === ST.RUN) { const u = c.thrown / 0.45, q = Math.sin(PI * sat(u * 0.8 + 0.2)); lean('spine', 0, 1, 0, -c.side * 0.3 * q); lean('chest', 0, 1, 0, -c.side * 0.4 * q); }
  work(W, P);
  if (LOW.includes(st) || rising || st === ST.DIVE) { let lift = m.across && st === ST.DIVE ? -0.6 * sat((m.ss - 0.28) / 0.22) : 0; for (const [b, r] of m.across && st === ST.DIVE ? TRUNK : FLOOR) lift = Math.max(lift, r - W.P[b * 3 + 1]); if (lift) { P.p[1] += lift; work(W, P); } }
  // hands
  if (c.holds && (st === ST.RUN || st === ST.HELD || st === ST.DOWN || st === ST.UP || st === ST.JUMP || st === ST.SIGNAL)) {
    m.carry += ((m.tuck && st === ST.RUN && !rising ? 1 : 0) - m.carry) * (m.fresh ? 1 : Math.min(1, c.dt * 7)); m.high += ((st === ST.JUMP && m.ss < 0.5 ? 1 : 0) - m.high) * (m.fresh ? 1 : 1 - Math.exp(-c.dt * (st === ST.JUMP && m.ss < 0.5 ? 40 : 9))); m.lie += ((st === ST.DOWN || (rising && m.rise < 0.5) ? 1 : 0) - m.lie) * (m.fresh ? 1 : Math.min(1, c.dt * 7)); const b = [0, 1, 2].map(j => seat(m, j)), one = m.carry > 0.5 && !tap; chest = true;
    if (tap > 0) { const g = 0.12 + 0.03 * out, y = 1.1 - 0.14 * out, z = 0.34 + 0.12 * out; hand(L_, g, y, z, [-0.25, -0.1, 1], [-0.7, 0.7, 0], 0.12, [0.9, -0.8, -0.4]); hand(R_, -g, y, z, [0.25, -0.1, 1], [0.7, 0.7, 0], 0.12, [-0.9, -0.8, -0.4]); } // a solo: dropped on the toe, and both hands there for it coming back
    else if (tap < 0) { const y = 1.12 - 0.2 * out; hand(L_, 0.2, 1.06, 0.36, [-0.25, 0, 1], [-0.8, 0.4, 0], 0.15, [0.9, -0.8, -0.4]); hand(R_, -0.06, y, 0.46, [0.1, -0.35, 1], [0, -1, 0.1], 0.1, [-0.9, -0.5, -0.4]); } // a hop: bounced with one hand
    else if (m.high > 0.3) { const b2 = b; hand(L_, b2[0] + 0.11, b2[1], b2[2], [-0.1, 1, 0.1], [-1, 0, 0.1], 0.18, [0.9, 0, 0.5]); hand(R_, b2[0] - 0.11, b2[1], b2[2], [0.1, 1, 0.1], [1, 0, 0.1], 0.18, [-0.9, 0, 0.5]); } // caught over his head
    else    if (one) { hand(R_, b[0] - 0.035, b[1] - 0.045, b[2] + 0.135, [0.25, 0.35, 1], [0.55, 0.75, -0.55], 0.42, [-0.7, -0.35, -1]); L_.w = 0; }
    else { hand(L_, b[0] + 0.112, b[1] - 0.015, b[2] - 0.01, [-0.35, 0.35, 0.9], [-1, 0.05, -0.1], 0.2, [0.9, -0.8, -0.4]); hand(R_, b[0] - 0.112, b[1] - 0.015, b[2] - 0.01, [0.35, 0.35, 0.9], [1, 0.05, -0.1], 0.2, [-0.9, -0.8, -0.4]); }
  } else if (c.thrown !== null && st === ST.RUN) { const u = c.thrown / 0.45, w = u < 0.4 ? 1 : 1 - ease((u - 0.4) / 0.6), s = -c.side, f = [s * 0.85, 0.1, 0.5]; chest = true; hand(L_, s * 0.42 + 0.1, 1.24, 0.42, f, [-0.8, 0.3, 0.3], 0.08, [1, -0.6, -0.2], w); hand(R_, s * 0.42 - 0.1, 1.24, 0.42, f, [0.8, 0.3, 0.3], 0.08, [-1, -0.6, -0.2], w); }
  else if (c.reach && (st === ST.RUN || st === ST.JUMP)) { const [x, y, z] = c.reach; chest = false; const hi = sat((y - 1.35) / 0.4), f = [0, mix(-0.35, 1, hi), mix(1, 0.25, hi)], w = c.near; hand(L_, x + 0.115, y, z, f, [-0.85, mix(0.5, 0, hi), mix(0.1, 0.5, hi)], 0.12, [1, -0.8, 0], w); hand(R_, x - 0.115, y, z, f, [0.85, mix(0.5, 0, hi), mix(0.1, 0.5, hi)], 0.12, [-1, -0.8, 0], w); }
  else if (c.poke && st === ST.RUN) { const [x, y, z] = c.poke, s = Math.sign(x) || 1, d = Math.hypot(x, z) || 1, r = Math.min(0.78, d), w = sat(Math.sin(c.now * 6 + i * 1.7) * 1.6 + 0.2); chest = false; hand(s > 0 ? L_ : R_, x / d * r, clamp(y, 0.7, 1.25), Math.max(0.15, z / d * r), [x / d, 0, z / d], [-s * 0.6, 0.6, 0.3], 0.1, [s, -0.6, -0.4], w); } // the tackle: the near hand, at the ball and not the man
  for (const [s, g] of [['L', L_], ['R', R_]]) { const o = m['h' + s];
    if (!m.fresh && g.w < 0.05 && o.w > 0.25) { // letting go: the arm eases back from where it was
      for (const b of ['arm', 'fore', 'hand']) { const j = B[b + s] * 4, q = P.q; t0[0] = -q[j]; t0[1] = -q[j + 1]; t0[2] = -q[j + 2]; t0[3] = q[j + 3]; mulq(t1, 0, m.last, j, t0, 0); mulq(t0, 0, t1, 0, m.off.q, j); const k = t0[3] < 0 ? -1 : 1; for (let n = 0; n < 4; n++) { m.off.q[j + n] = t0[n] * k; q[j + n] = m.last[j + n]; } } o.w = 0; m.since = 0; work(W, P); }
    let { x, y, z } = g;
    const K = B.chest, X = REST[K]; if (g.w > 0) { // kept as places on his chest, so the hands ride along with him
      if (chest) { a3[0] = x - X[0]; a3[1] = y - X[1]; a3[2] = z - X[2]; g3.set(g.f); n3.set(g.n); } else { back(a3, x - W.P[K * 3], y - W.P[K * 3 + 1], z - W.P[K * 3 + 2]); back(b3, ...g.f); g3.set(b3); back(b3, ...g.n); n3.set(b3); }
      if (!m.fresh && o.w < 0.03) { // start from where the hand is now, and travel
        const h = B['hand' + s] * 3, t = [a3[0], a3[1], a3[2]]; for (const [d, v] of [[o.f, PALM[s].f], [o.n, PALM[s].n]]) { rot(b3, W.Q, h / 3 * 4, ...v); back(a3, ...b3); d[0] = a3[0]; d[1] = a3[1]; d[2] = a3[2]; } rot(b3, W.Q, h / 3 * 4, ...PALM[s].at); back(a3, W.P[h] + b3[0] - W.P[K * 3], W.P[h + 1] + b3[1] - W.P[K * 3 + 1], W.P[h + 2] + b3[2] - W.P[K * 3 + 2]); o.x = a3[0]; o.y = a3[1]; o.z = a3[2]; const sh = B['arm' + s] * 3, el = B['fore' + s] * 3; for (let j = 0; j < 3; j++) { o.pole[j] = (W.P[el + j] - (W.P[sh + j] + W.P[h + j]) / 2) * 8; a3[j] = t[j]; } o.w = 1; }
      const q = m.fresh ? 1 : 1 - Math.exp(-c.dt * (st === ST.SIGNAL || st === ST.JOY || st === ST.SAD ? 8 : 14)); o.x += (a3[0] - o.x) * q; o.y += (a3[1] - o.y) * q; o.z += (a3[2] - o.z) * q; for (let j = 0; j < 3; j++) { o.f[j] += (g3[j] - o.f[j]) * q; o.n[j] += (n3[j] - o.n[j]) * q; o.pole[j] += (g.pole[j] - o.pole[j]) * q; } }
    o.w += (g.w - o.w) * (m.fresh ? 1 : 1 - Math.exp(-c.dt * (g.w > o.w ? 20 : 7))); o.close += ((g.w > 0.2 ? g.close : m.curl) - o.close) * (m.fresh ? 1 : 1 - Math.exp(-c.dt * 14)); if (o.w > 0.01) { rot(a3, W.Q, K * 4, o.x, o.y, o.z); rot(b3, W.Q, K * 4, ...o.f); const f = [...b3]; rot(b3, W.Q, K * 4, ...o.n); place(W, P, s, W.P[K * 3] + a3[0], Math.max(0.06, W.P[K * 3 + 1] + a3[1]), W.P[K * 3 + 2] + a3[2], f, [...b3], o.w, o.pole); } fingers(P, s, o.close, o.w > 0.3 && o.close < 0.3 ? 0.35 : 0); }
  m.last.set(P.q);
  // feet: a foot that is down stays down
  const cs = Math.cos(m.h), sn = Math.sin(m.h);
  if (tap > 0) reach(W, P, B.thighR, B.shinR, B.footR, -0.06, clamp((c.ball?.[1] ?? 0.4) / m.k - 0.13, 0.12, 0.62), clamp((c.ball?.[2] ?? 0.7) - 0.16, 0.3, 0.72), out);
  for (const [j, s] of [[0, 'L'], [1, 'R']]) { const o = m.feet[j], ft = B['foot' + s] * 3, toe = B['toe' + s] * 3; let x = W.P[ft], y = W.P[ft + 1], z = W.P[ft + 2]; const wx = m.x + (z * cs + x * sn) * m.k, wz = m.z + (z * sn - x * cs) * m.k, low = Math.min(y - 0.075, W.P[toe + 1] - 0.03), sp = c.dt > 0 ? Math.hypot(wx - o.px, wz - o.pz) / c.dt : 0; o.px = wx; o.pz = wz;
    if (m.fresh || feet < 0.05) { o.on = false; o.x = o.z = 0; } else if (!o.on) { if (low < 0.035 && sp < 1.3 + m.v * 0.42) { o.on = true; o.lx = wx + o.x; o.lz = wz + o.z; } } else if (low > 0.055 || Math.hypot(o.lx - wx, o.lz - wz) > 0.24) o.on = false;
    if (o.on) { o.x = o.lx - wx; o.z = o.lz - wz; } else { const q = Math.exp(-c.dt * 13); o.x *= q; o.z *= q; }
    const ox = o.x / m.k * feet, oz = o.z / m.k * feet, rise = Math.max(0, -Math.min(y - 0.07, W.P[toe + 1] - 0.022)); if (Math.abs(ox) + Math.abs(oz) > 0.003 || rise > 0.002 || m.low > 0.01 || m.bend) { x += ox * sn - oz * cs; z += ox * cs + oz * sn; y += rise; reach(W, P, B['thigh' + s], B['shin' + s], B['foot' + s], x, y, z); } }
}
const g3 = new Float32Array(3), n3 = new Float32Array(3), back = (out, x, y, z) => { const q = W.Q, k = B.chest * 4; t0[0] = -q[k]; t0[1] = -q[k + 1]; t0[2] = -q[k + 2]; t0[3] = q[k + 3]; return rot(out, t0, 0, x, y, z); };
const TRUNK = [[B.hips, 0.15], [B.chest, 0.17], [B.head, 0.12], [B.footL, 0.05], [B.footR, 0.05]]; // his arms are placed afterwards
const IDENT = new Float32Array(4), FLOOR = [[B.hips, 0.125], [B.chest, 0.13], [B.head, 0.1], [B.shinL, 0.06], [B.shinR, 0.06], [B.foreL, 0.05], [B.foreR, 0.05], [B.handL, 0.03], [B.handR, 0.03], [B.footL, 0.05], [B.footR, 0.05], [B.armL, 0.09], [B.armR, 0.09]];

// ---------- looks ----------
const COLS = N * 3 + 5; // per man: 3 texels a bone, then shirt, trim, shorts, number colour, and what to hide
const VERT = `attribute float man; attribute float kind; attribute vec4 bones; attribute vec4 weights; attribute vec3 bulk; attribute vec2 shade; uniform highp sampler2D men; varying vec3 vR; varying vec3 vRN; varying vec2 vShade; flat varying float vKind; flat varying vec4 vBody, vTrim, vShorts, vInk;
mat3x4 boneAt(int m, float b) { int c = int(b + 0.5) * 3; return mat3x4(texelFetch(men, ivec2(c, m), 0), texelFetch(men, ivec2(c + 1, m), 0), texelFetch(men, ivec2(c + 2, m), 0)); }`;
const SKINNED = `int mi = int(man + 0.5); mat3x4 bm = boneAt(mi, bones.x) * weights.x + boneAt(mi, bones.y) * weights.y + boneAt(mi, bones.z) * weights.z + boneAt(mi, bones.w) * weights.w; vec4 mBody = texelFetch(men, ivec2(${N * 3}, mi), 0); vec3 rest = position * 3.0 - 1.0; vR = rest; vRN = normal; vShade = shade; rest += bulk * 0.08 * mBody.w; vec3 placed = vec4(rest, 1.0) * bm;
  vKind = kind; vBody = mBody; vTrim = texelFetch(men, ivec2(${N * 3 + 1}, mi), 0); vShorts = texelFetch(men, ivec2(${N * 3 + 2}, mi), 0); vInk = texelFetch(men, ivec2(${N * 3 + 3}, mi), 0); if (vInk.w > 0.5 && (kind > 4.5 || rest.y > 1.5 || bones.x < 4.5 && bones.x > 2.5)) placed = (vec4(${REST[B.chest].map((v, k) => (v + (k === 1 ? 0.1 : 0)).toFixed(3)).join(',')}, 1.0) * boneAt(mi, ${B.chest}.0));`;
const f2 = v => v.toFixed(4), EYE = EYES[0];
const FRAG = `uniform sampler2D digits; varying vec3 vR; varying vec3 vRN; varying vec2 vShade; flat varying float vKind; flat varying vec4 vBody, vTrim, vShorts, vInk; float bump_, rough_, wide_;
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float digit(float d, vec2 p) { return p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 ? 0.0 : texture2D(digits, vec2((d + p.x) / 10.0, p.y)).r; }
vec3 looks() {
  float k = vKind; vec3 r = vR; if (vInk.w > 0.5 && r.y > 1.02) discard; float ax = abs(r.x); bump_ = 0.0; rough_ = 0.8; wide_ = 1.0 - smoothstep(0.004, 0.016, length(fwidth(r))); float fine = 1.0 - smoothstep(0.002, 0.012, length(fwidth(r)));
  if (k < 0.5) { // skin: warmer where blood is near the surface, brows, lips, short stubble
    vec3 c = SKIN; float n = n3(r * 34.0), m = n3(r * 9.0); c *= 0.95 + 0.1 * m; rough_ = 0.52 + 0.1 * n; bump_ = (n3(r * 420.0) * 0.00022 + n * 0.0005) * fine;
    vec2 f = vec2(ax, r.y - ${f2(EYE[1])}); if (r.y > 1.55 && r.z > ${f2(EYE[2] - 0.09)}) {
      float brow = smoothstep(0.0065, 0.0025, abs(f.y - 0.021 - 0.10 * (f.x - 0.014) + 3.6 * pow(max(0.0, f.x - 0.03), 2.0) * 3.0)) * smoothstep(0.010, 0.017, f.x) * smoothstep(0.062, 0.05, f.x) * step(${f2(EYE[2] - 0.05)}, r.z); c = mix(c, HAIR, brow * 0.85);
      float lash = smoothstep(0.0185, 0.0145, length(vec2(f.x - ${f2(EYE[0])}, f.y * 1.9))) ; c = mix(c, c * 0.62, lash * 0.75);
      vec2 q = vec2(r.x / 0.0255, (r.y - ${f2(EYE[1] - 0.0715)}) / 0.0095); float lips = smoothstep(1.15, 0.8, dot(q, q)) * step(${f2(EYE[2] - 0.01)}, r.z); c = mix(c, vec3(0.42, 0.17, 0.13), lips * 0.55); rough_ -= lips * 0.12;
      float jaw = smoothstep(${f2(EYE[1] - 0.03)}, ${f2(EYE[1] - 0.075)}, r.y) * smoothstep(1.575, 1.6, r.y) * smoothstep(${f2(EYE[2] - 0.085)}, ${f2(EYE[2] - 0.05)}, r.z); c = mix(c, HAIR * 1.6 + 0.03, jaw * (1.0 - lips) * (0.16 + 0.1 * n3(r * 300.0)));
      c = mix(c, c * vec3(1.12, 0.86, 0.82), smoothstep(0.03, 0.0, length(vec3(f.x - 0.043, f.y + 0.035, 0.0))) * 0.5); }
    if (r.y > 0.45 && r.y < 0.6) c *= 1.0 - 0.1 * smoothstep(0.05, 0.0, abs(r.y - 0.53)); // knees
    return c; }
  if (k < 1.5) { // jersey: chest band, collar, cuffs, number, and folds that gather at the waist and under the arms
    vec3 c = vBody.rgb; float s = smoothstep(0.0015, -0.0015, abs(r.y - 1.3) - 0.034) * step(ax, 0.24); c = mix(c, vTrim.rgb, s); float arm = dot(vec3(ax, r.y, r.z) - vec3(${REST[B.armL].map(f2).join(',')}), normalize(vec3(${REST[B.foreL].map((v, k) => f2(v - REST[B.armL][k])).join(',')}))); c = mix(c, vTrim.rgb, smoothstep(0.146, 0.148, arm) * step(0.16, ax) * step(1.24, r.y)); c = mix(c, vTrim.rgb, smoothstep(0.0, 0.002, r.y - (${f2(REST[B.neck][1] - 0.012 - 0.016)} + 0.32 * clamp(${f2(REST[B.neck][2])} - r.z, 0.0, 0.12) - 0.55 * clamp(r.z - ${f2(REST[B.neck][2] + 0.01)}, 0.0, 0.12))) * step(ax, 0.13));
    if (vRN.z < -0.1 && vTrim.w > 0.5) { float num = floor(vTrim.w + 0.5), tens = floor(num / 10.0), ones = num - tens * 10.0, w = 0.105, x = -r.x * -1.0, y = (r.y - 1.32) / 0.2, a = tens > 0.5 ? max(digit(tens, vec2((-x + w) / w * -1.0 + 1.0 + 1.0, y) - vec2(1.0, 0.0)), 0.0) : 0.0; float px = -r.x; a = tens > 0.5 ? max(digit(tens, vec2((px + w) / w, y)), digit(ones, vec2(px / w, y))) : digit(ones, vec2((px + w * 0.5) / w, y)); c = mix(c, vInk.rgb, smoothstep(0.35, 0.6, a)); }
    float low = smoothstep(1.35, 1.0, r.y), pit = smoothstep(0.16, 0.05, length(vec2(ax - 0.19, r.y - 1.36))); float w1 = n3(vec3(r.x * 9.0 + r.y * 5.0, r.y * 26.0, r.z * 9.0) + vBody.r * 9.0), w2 = n3(vec3(r.x * 22.0, r.y * 9.0 + ax * 14.0, r.z * 22.0)); bump_ = (abs(w1 - 0.5) * 0.017 * (0.35 + low + pit) + abs(w2 - 0.5) * 0.011 * (0.35 + 0.8 * low)) * wide_ + n3(r * vec3(500.0, 500.0, 500.0)) * 0.0004 * fine; rough_ = 0.74; return c * mix(1.0, 0.9 + 0.2 * w1, 0.7); }
  if (k < 2.5) { vec3 c = vShorts.rgb; c = mix(c, vBody.rgb, smoothstep(0.002, -0.002, abs(r.z + 0.012) - 0.02) * step(0.12, ax)); float w1 = n3(vec3(r.x * 12.0, r.y * 10.0 + ax * 22.0, r.z * 16.0)); bump_ = abs(w1 - 0.5) * 0.02 * wide_ + n3(r * 500.0) * 0.0003 * fine; rough_ = 0.7; return c * (0.94 + 0.12 * w1) * (0.72 + 0.28 * smoothstep(0.0, 0.05, ax + max(0.0, r.y - 0.86) * 0.6)); }
  if (k < 3.5) { vec3 c = vBody.rgb; float y = r.y - 0.36; c = mix(c, vTrim.rgb, max(smoothstep(0.002, 0.0, abs(y - 0.076) - 0.009), smoothstep(0.002, 0.0, abs(y - 0.046) - 0.009))); float rib = sin(atan(r.z - 0.02, ax - 0.18) * 60.0); bump_ = rib * 0.0006 * fine + n3(vec3(r.x * 20.0, r.y * 45.0, r.z * 20.0)) * 0.003 * smoothstep(0.2, 0.09, r.y); rough_ = 0.88; return c; }
  if (k < 4.5) { vec3 c = vec3(0.012, 0.012, 0.014); rough_ = 0.36; if (r.y < 0.011) { c = vec3(0.6); rough_ = 0.6; } float st = abs(r.z - 0.07 - r.y * 0.7); c = mix(c, vec3(0.75), step(st, 0.007) * step(0.02, r.y) * step(r.y, 0.066) * step(0.2, abs(vRN.x))); if (r.z > 0.06 && r.z < 0.15 && vRN.y > 0.45) c = mix(c, vec3(0.6), step(0.55, fract(r.z * 90.0)) * step(abs(ax - 0.205), 0.013)); bump_ = n3(r * 200.0) * 0.0005; return c; }
  if (k < 5.5) { float n = n3(vec3(r.x * 260.0, r.y * 90.0, r.z * 120.0)), m = n3(r * 60.0); bump_ = (n * 0.0022 + m * 0.002) * max(fine, 0.3); rough_ = 0.62; float on = smoothstep(0.02, 0.5, vShade.y + (n - 0.5) * 0.5); bump_ *= on; return mix(SKIN * 0.8, HAIR * (0.7 + 0.55 * n), on); }
  vec3 e = vec3(ax, r.y, r.z) - vec3(${EYE.map(f2).join(',')}); float d = length(e.xy); rough_ = 0.08; return d < 0.0026 ? vec3(0.005) : d < 0.0062 ? vec3(0.07, 0.035, 0.018) : vec3(0.62, 0.58, 0.55) * smoothstep(0.018, 0.009, d + max(0.0, e.y) * 0.8);
}`;
const lin = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const digitTex = () => { const c = document.createElement('canvas'); c.width = 640; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 640, 96); g.fillStyle = '#fff'; g.font = '800 98px Archivo, "Arial Black", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 10; i++) { g.save(); g.translate(i * 64 + 32, 52); g.scale(0.92, 1); g.fillText(i, 0, 0, 62); g.restore(); } const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };

export function makeSkin(tex, digits) {
  const m = new T.MeshStandardMaterial({ roughness: 0.7, metalness: 0, side: T.DoubleSide, shadowSide: T.DoubleSide }), d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), decl = s => { s.uniforms.men = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT); };
  m.onBeforeCompile = s => { decl(s); s.uniforms.digits = { value: digits }; s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', SKINNED + '\nvec3 objectNormal = normalize(vec4(normal, 0.0) * bm);').replace('#include <begin_vertex>', 'vec3 transformed = placed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define SKIN vec3(${lin(SKIN).map(f2)})\n#define HAIR vec3(${lin(HAIR).map(f2)})\n` + FRAG).replace('#include <color_fragment>', 'float open_ = 0.35 + 0.65 * smoothstep(0.15, 0.95, vShade.x); diffuseColor.rgb = looks() * mix(vec3(1.0), vec3(open_), 0.55);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough_;')
      .replace('#include <normal_fragment_maps>', 'vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 gr = sign(det) * (dFdx(bump_) * r1 + dFdy(bump_) * r2); normal = normalize(abs(det) * normal - gr);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= open_; reflectedLight.directSpecular *= open_; if (vKind < 0.5) { float edge = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0); reflectedLight.indirectDiffuse += SKIN * vec3(0.5, 0.2, 0.12) * edge * 0.35; }'); };
  d.onBeforeCompile = s => { decl(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', SKINNED + '\nvec3 transformed = placed;'); }; return { m, d };
}
export function shape(level, count) { // one level of detail, ready to be drawn many times over
  const g = new T.InstancedBufferGeometry(), A = (n, a, k, norm) => g.setAttribute(n, new T.BufferAttribute(a, k, norm)); A('position', level.position, 3, true); A('normal', level.normal, 3, true); A('bulk', level.bulk, 3, true); A('kind', level.kind, 1); A('shade', level.shade, 2, true); A('bones', level.bones, 4); A('weights', level.weights, 4, true); g.setIndex(new T.BufferAttribute(level.index, 1));
  g.setAttribute('man', new T.InstancedBufferAttribute(new Float32Array(count), 1)); g.instanceCount = 0; return g;
}

// ---------- the squad ----------
export function createPlayers(scene) {
  const data = new Float32Array(COLS * 4 * MEN), tex = new T.DataTexture(data, COLS, MEN, T.RGBAFormat, T.FloatType); tex.needsUpdate = true; const { m: mat, d: depth } = makeSkin(tex, digitTex());
  const sets = LEVELS.map((l, i) => { const g = shape(l, MEN), mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.receiveShadow = i < 2; scene.add(mesh); return { g, n: 0 }; });
  // shadows come from the simpler shapes, which are only drawn for the light
  const dark = [1, 2].map(i => { const g = shape(LEVELS[i], MEN), mesh = new T.Mesh(g, mat), k = { g, n: 0, mesh }; mesh.customDepthMaterial = depth; mesh.frustumCulled = false; mesh.castShadow = true; mesh.onBeforeRender = () => { g.instanceCount = 0; }; mesh.onBeforeShadow = () => { g.instanceCount = k.n; }; scene.add(mesh); return k; });
  const grip = () => ({ w: 0, x: 0, y: 0, z: 0.3, f: [0, 0, 1], n: [0, -1, 0], pole: [0, -1, 0], close: 0.3 }), foot = () => ({ on: false, x: 0, z: 0, lx: 0, lz: 0, px: 0, pz: 0 });
  const men = Array.from({ length: MEN }, (_, i) => ({ i, st: -1, key: '', out: newPose(), off: newPose(), last: new Float32Array(N * 4), ph: (i * 0.377) % 1, vx: 0, vz: 0, way: 0, back: false, v: 0, acc: 0, turn: 0, held: -9, fresh: true, look: 0, up: 0, carry: 0, lie: 0, high: 0, across: 0, tuck: 0, flat: false, low: 0, since: 0, beat: 0, jumpy: false, bow: false, curl: 0.3, rise: 0, riseFrom: 0, fall: 0, k: 1, hL: grip(), hR: grip(), feet: [foot(), foot()] }));
  let clock = null, was = null, cut = -1, eye = null, zoom = 1;
  const V = new T.Vector3(), V2 = new T.Vector3();
  return {
    men, skin: { mat, tex },
    // a point (or with `dir`, a direction) that moves with one of the bones of the man being drawn, in the world. x left, y up, z forward, from the bone's joint
    at(m, bone, x, y, z, out, dir = false) { const b = B[bone]; rot(a3, W.Q, b * 4, x, y, z); if (!dir) { a3[0] += W.P[b * 3]; a3[1] += W.P[b * 3 + 1]; a3[2] += W.P[b * 3 + 2]; } const cs = Math.cos(m.h), sn = Math.sin(m.h), k = dir ? 1 : m.k; return out.set(a3[2] * cs + a3[0] * sn, a3[1], a3[2] * sn - a3[0] * cs).multiplyScalar(k).add(dir ? ZERO : V.set(m.x, 0, m.z)); },
    // where the ball sits for him, from the chest's joint
    ballAt(m, out) { if (m.st === ST.DIVE) { this.at(m, 'handL', ...PALM.L.at, out); return out.add(this.at(m, 'handR', ...PALM.R.at, V2)).multiplyScalar(0.5); } const b = [0, 1, 2].map(j => seat(m, j) - REST[B.chest][j]); return this.at(m, 'chest', b[0], b[1], b[2], out); },
    camera(cam, h) { eye = cam.position; zoom = h / (2 * Math.tan(cam.fov * PI / 360)); },
    colours(kitOf) { for (let i = 0; i < MEN; i++) { const c = kitOf(i), o = (i * COLS + N * 3) * 4; data.set([...lin(c.body), 0, ...lin(c.trim), c.no || 0, ...lin(c.shorts), 0, ...lin(c.ink || '#fff'), 0], o); } for (const m of men) { m.fresh = true; m.held = -9; m.rise = 0; } clock = null; },
    // o: the sampler's frame. at: the time it shows. self: the man whose eyes we are using. each(i, m): called with his pose worked out
    draw(o, at, clip, { calm = false, self = -1, legs = false, each } = {}) {
      let dt = clock === null ? 0 : at - clock; const jump = clock === null || dt < 0 || dt > 0.3 || o.cut !== cut; clock = at; cut = o.cut; if (jump) dt = 0;
      const holder = o.ball[3], bx = o.ball[0], by = o.ball[2], bz = o.ball[1]; if (was !== holder) { if (was >= 0 && holder < 0 && !jump) { men[was].held = at; men[was].side = 0; } was = holder; }
      // who gets a loose ball next, when that is known: only he bends or reaches for it
      let next; if (holder < 0 && !clip.pov) { next = -1; const f = Math.floor(at * HZ); for (let j = 1; j < 14 && next < 0; j++) next = clip.ball[(f + j) * 4 + 3] ?? -1; }
      for (const s of sets) s.n = 0; for (const s of dark) s.n = 0;
      for (let i = 0; i < MEN; i++) {
        const m = men[i], f = i * F, st = o.men[f + 4]; if (st < 0) { m.fresh = true; m.st = -1; m.rise = 0; each?.(i, null); continue; }
        const x = o.men[f], y = o.men[f + 1], h = o.men[f + 2], cs = Math.cos(h), sn = Math.sin(h), sp = o.men[f + 3]; let mx = cs * sp, mz = sn * sp;
        if (!jump && !m.fresh && dt > 0) { const ax = (x - m.fx) / dt, az = (y - m.fy) / dt; if (Math.hypot(ax, az) > 14) { m.fresh = true; m.rise = 0; } else { mx = ax; mz = az; } } if (jump) { m.fresh = true; m.rise = 0; }
        const fw = mx * cs + mz * sn, le = mx * sn - mz * cs, e1 = m.fresh ? 1 : 1 - Math.exp(-dt * 14), e2 = 1 - Math.exp(-dt * 7); m.vx += (fw - m.vx) * e1; m.vz += (le - m.vz) * e1; const v = Math.hypot(m.vx, m.vz);
        if (dt > 0 && !m.fresh) { m.acc += (clamp((v - m.v) / dt, -12, 12) - m.acc) * e2; m.turn += (clamp(wrap(h - m.h) / dt, -7, 7) - m.turn) * e2; } else m.acc = m.turn = 0;
        if (v > 0.25) { const to = Math.atan2(m.vz, m.vx); m.way = m.fresh ? to : m.way + wrap(to - m.way) * (1 - Math.exp(-dt * 11)); m.way = wrap(m.way); } if (Math.abs(m.way) > (m.back ? 1.45 : 1.85)) m.back = v < 4.5; else m.back = false; m.v = v;
        m.ph = frac(m.ph + v * dt / Math.max(0.3, strideLen(v, m.back))); m.fx = x; m.fy = y; m.h = h; m.x = x - LEN / 2; m.z = y - WIDE / 2; const was_ = m.st; m.flat = st === ST.DOWN && !m.fresh && (was_ === ST.DIVE || m.flat); m.st = m.flat ? ST.DIVE : st; m.ss = o.men[f + 5] + (m.flat ? 0.6 : 0); // a man who dived is already down
        // getting up takes as long as it takes: it starts when the play says so and carries on into his first steps
        if (st === ST.UP && !(m.rise > 0)) { m.fall = was_ === ST.TACKLE || was_ === ST.DIVE ? i % 2 : i % 3; m.riseFrom = mix(FALLS[m.fall][1], FALLS[m.fall][2], 0.55); m.rise = m.fresh ? sat(m.ss / 1.25) || 0.01 : 0.01; } else if (m.rise > 0) { m.rise += dt / (1.35 - 0.12 * Math.min(4, v)); if (m.rise >= 1 || (st !== ST.UP && st !== ST.RUN && st !== ST.SAD && st !== ST.JOY)) m.rise = st === ST.UP ? 1 : 0; }
        const who = clip.who[i], fwd = who?.big; m.k = (fwd ? 1.02 : 0.99) * (0.985 + (i * 7 % 5) * 0.0075); const rx = bx - x, rz = bz - y, lz = rx * cs + rz * sn, lx = rx * sn - rz * cs, far = Math.hypot(lx, lz), free = holder < 0, close = free && far < 2.6 && by < 3.2 && lz > -0.6;
        const since = at - m.held, thrown = since >= 0 && since < 0.45 && holder !== i ? since : null; if (thrown !== null && !m.side) m.side = Math.sign(-lx) || 1; let reachTo = null, low = 0, near = 0, poke = null, man = null, manLow = false;
        if (close && thrown === null && (next === undefined || next === i || by > 2)) { low = by < 0.7 ? sat((1.5 - far) / 0.8) : 0; near = sat((2.6 - far) / 1.3); reachTo = [clamp(lx, -0.45, 0.45), clamp(by / m.k, 0.12, 2.25), clamp(lz, 0.2, 0.62)]; }
        if (st === ST.GRIP || st === ST.TACKLE) { let best = 1.9; for (let j = 0; j < 30; j++) { if ((j < 15) === (i < 15) || o.men[j * F + 4] < 0) continue; const ax = o.men[j * F] - x, az = o.men[j * F + 1] - y, u = ax * cs + az * sn, w = ax * sn - az * cs, d = Math.hypot(u, w) - (j === holder ? 0.6 : 0); if (d > best || u < -0.1) continue; best = d; man = [u, w]; manLow = LOW.includes(o.men[j * F + 4]) && o.men[j * F + 5] > 0.3; } }
        if (st === ST.RUN && holder >= 0 && holder < 30 && i < 30 && (holder < 15) !== (i < 15) && far < 1.7 && lz > 0.1) poke = [lx, by, lz];
        if (st === ST.DIVE) { if (m.ss < 0.12) m.across = clip.who[i]?.gk && Math.abs(m.vz) > Math.abs(m.vx) * 0.8 && Math.abs(m.vz) > 0.4 ? Math.sign(m.vz) : m.across || 0; } else m.across = 0;
        const c = { now: at, dt, calm, holds: holder === i, thrown, side: m.side || 1, reach: reachTo, near, low, poke, tap: holder === i ? o.tap || 0 : 0, ball: free || holder === i ? [lx, by, lz] : null, man, manLow, look: far > 0.4 && holder !== i ? Math.atan2(lx, Math.max(0.05, lz)) * (lz > -1 ? 1 : 0.6) : 0, lookUp: far > 1 && holder !== i ? Math.atan2(by - 1.7, Math.max(2, far)) : 0 }; if (calm && !free) c.look *= 0.3;
        pose(m, c); if (i === self ? legs : self < 0 || !eye || Math.hypot(eye.x - m.x, eye.z - m.z) > (st === ST.TACKLE || st === ST.GRIP ? 0.45 : 0.72)) {
          const o4 = i * COLS * 4; pack(data, o4, W, m.x, 0, m.z, PI / 2 - h, m.k); data[o4 + N * 12 + 3] = fwd ? 1 : -0.15; data[o4 + N * 12 + 15] = i === self ? 1 : 0;
          const px = eye ? 1.85 * zoom / Math.max(0.5, Math.hypot(eye.x - m.x, eye.y - 1, eye.z - m.z)) : 300, l = px > 330 ? 0 : px > 105 ? 1 : 2, s = sets[l], d = dark[px > 200 ? 0 : 1]; s.g.attributes.man.array[s.n++] = i; d.g.attributes.man.array[d.n++] = i; }
        m.fresh = false; each?.(i, m);
      }
      tex.needsUpdate = true; for (const s of sets) { s.g.instanceCount = s.n; s.g.attributes.man.needsUpdate = true; } for (const s of dark) s.g.attributes.man.needsUpdate = true;
    },
    shadows(on) { for (const s of dark) s.mesh.castShadow = on; },
  };
}
const ZERO = new T.Vector3();

// Your own arms, for looking through a player's eyes: the same body, only from the shoulders to the fingertips, reaching for a
// ball that sits at the middle of `parent` (x right, y up, z towards you). set() poses them.
export function createArms(parent) {
  const l = LEVELS[0], arm = new Set(Object.entries(B).filter(([k]) => /^(arm|fore|twist|hand|fing|tips|thumb)[LR]$/.test(k)).map(([, i]) => i)), mine = v => arm.has(l.bones[v * 4]), ix = []; for (let i = 0; i < l.index.length; i += 3) if (mine(l.index[i]) && mine(l.index[i + 1]) && mine(l.index[i + 2])) ix.push(l.index[i], l.index[i + 1], l.index[i + 2]);
  const data = new Float32Array(COLS * 4), tex = new T.DataTexture(data, COLS, 1, T.RGBAFormat, T.FloatType), { m } = makeSkin(tex, null), g = shape({ ...l, index: new Uint16Array(ix) }, 1); g.instanceCount = 1; m.transparent = true;
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 10; parent.add(mesh); const Q = newPose(), S = newSpace(), O = [0, 1.36, 0.56]; // where the ball is, from his feet
  return { mesh,
    colour(k) { data.set([...lin(k.body), 0, ...lin(k.trim), 0, ...lin(k.shorts || k.trim), 0, 1, 1, 1, 0], N * 12); },
    // each hand: [right, up, towards you, fingers (3), palm (3), how closed], measured from the ball
    set(L, R) { copy(Q, REST_POSE); work(S, Q); for (const [s, h, k] of [['L', L, 1], ['R', R, -1]]) { place(S, Q, s, O[0] - h[0], O[1] + h[1], O[2] - h[2], [-h[3], h[4], -h[5]], [-h[6], h[7], -h[8]], 1, [k * 0.9, -1, -0.1, 1]); fingers(Q, s, h[9], h[10] || 0); } work(S, Q); pack(data, 0, S, O[0], -O[1], O[2], PI, 1); tex.needsUpdate = true; } };
}
const REST_POSE = newPose(); REST_POSE.p.set(REST[0]);

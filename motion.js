// The movement engine: recorded human movement, a skeleton, blending and reach. It knows nothing about football or drawing.
// Body space, as in the recordings: x to his left, y up, z forward, in metres, standing at the origin.
// assets/player.bin = the body (tools/players/body.py, mesh.mjs), assets/moves.bin = the recordings (tools/players/moves.py).
const VERSION = 1, grab = async name => { const r = await fetch(new URL(`./assets/${name}.bin?v=${VERSION}`, import.meta.url)); if (!r.ok) throw new Error(`${name} did not load`); return r.arrayBuffer(); };
const open = b => { const n = new DataView(b).getUint32(0, true); return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), at: 4 + n }; };
const [bodyFile, moveFile] = await Promise.all([grab('player'), grab('moves')]);

// ---------- the body ----------
const body = open(bodyFile);
export const BONES = body.head.bones, PARENT = body.head.parent, REST = body.head.joints, N = BONES.length, B = Object.fromEntries(BONES.map((b, i) => [b, i])), TIPS = body.head.tips, EYES = body.head.eyes;
export const LEVELS = (() => { let at = body.at; const take = (T, n) => { const a = new T(bodyFile, at, n); at += Math.ceil(a.byteLength / 4) * 4; return a; };
  return body.head.levels.map(([n, m]) => ({ n, position: take(Uint16Array, n * 3), normal: take(Int8Array, n * 3), bulk: take(Int8Array, n * 3), kind: take(Uint8Array, n), shade: take(Uint8Array, n * 2), bones: take(Uint8Array, n * 4), weights: take(Uint8Array, n * 4), index: take(Uint16Array, m) })); })();
const OFF = REST.map((p, i) => (PARENT[i] < 0 ? p : p.map((v, k) => v - REST[PARENT[i]][k]))), LEN = i => Math.hypot(...OFF[i]);

// ---------- the recordings ----------
const file = open(moveFile), DATA = new Int16Array(moveFile, file.at), USED = file.head.bones.map(b => B[b]), ROW = 3 + USED.length * 3;
export const MOVES = Object.fromEntries(file.head.moves.map(m => [m.key, m]));
const MIRROR = BONES.map(b => B[b.endsWith('L') ? b.slice(0, -1) + 'R' : b.endsWith('R') ? b.slice(0, -1) + 'L' : b]);

// A pose: where the hips are (3 numbers) and how each bone turns from its parent (4 numbers each).
export const newPose = () => { const p = { p: new Float32Array(3), q: new Float32Array(N * 4) }; for (let i = 0; i < N; i++) p.q[i * 4 + 3] = 1; return p; };
export const copy = (o, a) => { o.p.set(a.p); o.q.set(a.q); };
const sane = (q, i) => { const n = 1 / Math.sqrt(q[i] * q[i] + q[i + 1] * q[i + 1] + q[i + 2] * q[i + 2] + q[i + 3] * q[i + 3]); q[i] *= n; q[i + 1] *= n; q[i + 2] *= n; q[i + 3] *= n; };
// The pose `at` of the way through a move (0 to 1). Loops run on; single moves hold their ends. `flip` swaps left and right.
export function sample(out, m, at, flip = false) {
  const f = m.loop ? (at - Math.floor(at)) * m.n : Math.max(0, Math.min(1, at)) * (m.n - 1), i = Math.min(m.n - 1, Math.floor(f)), j = m.loop ? (i + 1) % m.n : Math.min(m.n - 1, i + 1), u = f - i, a = m.at + i * ROW, b = m.at + j * ROW, s = flip ? -1 : 1, K = 1 / 32767;
  out.p[0] = (DATA[a] + (DATA[b] - DATA[a]) * u) / 8000 * s; out.p[1] = (DATA[a + 1] + (DATA[b + 1] - DATA[a + 1]) * u) / 8000; out.p[2] = (DATA[a + 2] + (DATA[b + 2] - DATA[a + 2]) * u) / 8000;
  for (let k = 0; k < USED.length; k++) {
    const x = a + 3 + k * 3, y = b + 3 + k * 3, ax = DATA[x] * K, ay = DATA[x + 1] * K, az = DATA[x + 2] * K, aw = Math.sqrt(Math.max(0, 1 - ax * ax - ay * ay - az * az)); let bx = DATA[y] * K, by = DATA[y + 1] * K, bz = DATA[y + 2] * K, bw = Math.sqrt(Math.max(0, 1 - bx * bx - by * by - bz * bz));
    if (ax * bx + ay * by + az * bz + aw * bw < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; }
    const o = (flip ? MIRROR[USED[k]] : USED[k]) * 4, q = out.q; q[o] = ax + (bx - ax) * u; q[o + 1] = (ay + (by - ay) * u) * s; q[o + 2] = (az + (bz - az) * u) * s; q[o + 3] = aw + (bw - aw) * u; sane(q, o);
  }
  return out;
}
export function blend(o, a, w, from = 0, to = N) { // o moves w of the way towards a
  if (w <= 0) return; if (from === 0) for (let k = 0; k < 3; k++) o.p[k] += (a.p[k] - o.p[k]) * w;
  for (let i = from * 4; i < to * 4; i += 4) mixq(o.q, i, a.q, i, w);
}
export function mixq(o, i, a, j, w) { const s = o[i] * a[j] + o[i + 1] * a[j + 1] + o[i + 2] * a[j + 2] + o[i + 3] * a[j + 3] < 0 ? -w : w, k = 1 - w; for (let c = 0; c < 4; c++) o[i + c] = o[i + c] * k + a[j + c] * s; sane(o, i); }

// ---------- turning things ----------
export const mulq = (o, k, a, i, b, j) => { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const inv = (o, k, a, i) => { o[k] = -a[i]; o[k + 1] = -a[i + 1]; o[k + 2] = -a[i + 2]; o[k + 3] = a[i + 3]; };
export const rot = (o, q, i, x, y, z) => { const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; return o; };
export const axisq = (o, x, y, z, a) => { const n = Math.hypot(x, y, z) || 1, s = Math.sin(a / 2) / n; o[0] = x * s; o[1] = y * s; o[2] = z * s; o[3] = Math.cos(a / 2); return o; };
const T1 = new Float32Array(4), T2 = new Float32Array(4), T3 = new Float32Array(4), v1 = [0, 0, 0], v2 = [0, 0, 0], v3 = [0, 0, 0];
const arc = (o, a, b) => { const la = Math.hypot(...a) || 1, lb = Math.hypot(...b) || 1, d = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb); if (d < -0.9999) return axisq(o, 1, 0, 0, Math.PI); o[0] = (a[1] * b[2] - a[2] * b[1]) / (la * lb); o[1] = (a[2] * b[0] - a[0] * b[2]) / (la * lb); o[2] = (a[0] * b[1] - a[1] * b[0]) / (la * lb); o[3] = 1 + d; sane(o, 0); return o; };

// ---------- the skeleton in space ----------
// W holds the pose worked out: where each joint is (P) and which way each bone points (Q), in body space.
export const newSpace = () => ({ P: new Float32Array(N * 3), Q: new Float32Array(N * 4) });
export function work(W, pose, from = 0) {
  const { P, Q } = W, q = pose.q; for (let i = from; i < N; i++) { const p = PARENT[i];
    if (p < 0) { P[0] = pose.p[0]; P[1] = pose.p[1]; P[2] = pose.p[2]; for (let k = 0; k < 4; k++) Q[k] = q[k]; continue; }
    mulq(Q, i * 4, Q, p * 4, q, i * 4); rot(v1, Q, p * 4, OFF[i][0], OFF[i][1], OFF[i][2]); P[i * 3] = P[p * 3] + v1[0]; P[i * 3 + 1] = P[p * 3 + 1] + v1[1]; P[i * 3 + 2] = P[p * 3 + 2] + v1[2]; }
}
const setWorld = (W, pose, i, q) => { inv(T3, 0, W.Q, PARENT[i] * 4); mulq(pose.q, i * 4, T3, 0, q, 0); }; // turn bone i to q in body space
export function spin(W, pose, i, x, y, z, a, w = 1) { axisq(T1, x, y, z, a * w); mulq(T2, 0, T1, 0, W.Q, i * 4); setWorld(W, pose, i, T2); work(W, pose, i); } // turn bone i about an axis of the body
// Reach: bend the middle joint and swing the top one so the end lands on t. The bend keeps its own direction, so a recorded elbow or
// knee still points where the person's did; `pole` pulls it round when given. The end bone keeps its direction in space.
const keep = new Float32Array(12), endq = new Float32Array(4);
export function reach(W, pose, top, mid, end, tx, ty, tz, w = 1, pole = null) {
  if (w <= 0.001) return; const { P, Q } = W, q = pose.q, a = top * 3, b = mid * 3, c = end * 3, L1 = LEN(mid), L2 = LEN(end);
  for (let k = 0; k < 4; k++) { keep[k] = q[top * 4 + k]; keep[4 + k] = q[mid * 4 + k]; endq[k] = Q[end * 4 + k]; }
  const d = Math.max(Math.abs(L1 - L2) + 0.02, Math.min((L1 + L2) * 0.997, Math.hypot(tx - P[a], ty - P[a + 1], tz - P[a + 2]))), want = Math.acos(Math.max(-1, Math.min(1, (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2))));
  const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], lx = P[c] - P[b], ly = P[c + 1] - P[b + 1], lz = P[c + 2] - P[b + 2], have = Math.acos(Math.max(-1, Math.min(1, (ux * lx + uy * ly + uz * lz) / (L1 * L2))));
  const hinge = HINGE[mid]; rot(v2, Q, top * 4, hinge[0], hinge[1], hinge[2]); let nx = uy * lz - uz * ly, ny = uz * lx - ux * lz, nz = ux * ly - uy * lx; const n = Math.hypot(nx, ny, nz), h = Math.min(1, n / (L1 * L2) / 0.25); nx = (n > 1e-6 ? nx / n * h : 0) + v2[0] * (1 - h); ny = (n > 1e-6 ? ny / n * h : 0) + v2[1] * (1 - h); nz = (n > 1e-6 ? nz / n * h : 0) + v2[2] * (1 - h);
  axisq(T1, nx, ny, nz, want - have); mulq(T2, 0, T1, 0, Q, mid * 4); setWorld(W, pose, mid, T2); work(W, pose, mid);
  v1[0] = P[c] - P[a]; v1[1] = P[c + 1] - P[a + 1]; v1[2] = P[c + 2] - P[a + 2]; v3[0] = tx - P[a]; v3[1] = ty - P[a + 1]; v3[2] = tz - P[a + 2]; arc(T1, v1, v3); mulq(T2, 0, T1, 0, Q, top * 4); setWorld(W, pose, top, T2); work(W, pose, top);
  if (pole) { const D = Math.hypot(v3[0], v3[1], v3[2]) || 1, x = v3[0] / D, y = v3[1] / D, z = v3[2] / D, ex = P[b] - P[a], ey = P[b + 1] - P[a + 1], ez = P[b + 2] - P[a + 2], e = ex * x + ey * y + ez * z, p = pole[0] * x + pole[1] * y + pole[2] * z, a0 = ex - x * e, a1 = ey - y * e, a2 = ez - z * e, b0 = pole[0] - x * p, b1 = pole[1] - y * p, b2 = pole[2] - z * p;
    const an = Math.atan2(x * (a1 * b2 - a2 * b1) + y * (a2 * b0 - a0 * b2) + z * (a0 * b1 - a1 * b0), a0 * b0 + a1 * b1 + a2 * b2); axisq(T1, x, y, z, an * (pole[3] ?? 1)); mulq(T2, 0, T1, 0, Q, top * 4); setWorld(W, pose, top, T2); }
  if (w < 1) { for (let k = 0; k < 4; k++) { T1[k] = q[top * 4 + k]; T2[k] = q[mid * 4 + k]; q[top * 4 + k] = keep[k]; q[mid * 4 + k] = keep[4 + k]; } mixq(q, top * 4, T1, 0, w); mixq(q, mid * 4, T2, 0, w); }
  work(W, pose, top); setWorld(W, pose, end, endq); work(W, pose, end);
}
// the axis each elbow and knee bends about, in the bone above it
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const n = Math.hypot(...a); return a.map(v => v / n); };
const HINGE = {}; for (const s of 'LR') { HINGE[B['fore' + s]] = unit(cross(OFF[B['fore' + s]], REST[B['hand' + s]].map((v, k) => v - REST[B['fore' + s]][k]))); HINGE[B['shin' + s]] = [1, 0, 0]; }
// each hand's own directions at rest: along the fingers, and out of the palm
export const PALM = {}; for (const s of 'LR') { const f = unit(REST[B['fing' + s]].map((v, k) => v - REST[B['hand' + s]][k])), t = REST[B['thumb' + s]].map((v, k) => v - REST[B['hand' + s]][k]), n = unit(s === 'L' ? cross(f, t) : cross(t, f)); PALM[s] = { f, n, at: REST[B['fing' + s]].map((v, k) => (v - REST[B['hand' + s]][k]) * 0.92 + n[k] * 0.028) }; }
const basis = (o, x, y, z) => { // quaternion from three right-angled directions
  const m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t = m[0] + m[4] + m[8]; if (t > 0) { const s = Math.sqrt(t + 1) * 2; o[3] = s / 4; o[0] = (m[7] - m[5]) / s; o[1] = (m[2] - m[6]) / s; o[2] = (m[3] - m[1]) / s; } else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; o[3] = (m[7] - m[5]) / s; o[0] = s / 4; o[1] = (m[1] + m[3]) / s; o[2] = (m[2] + m[6]) / s; } else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; o[3] = (m[2] - m[6]) / s; o[0] = (m[1] + m[3]) / s; o[1] = s / 4; o[2] = (m[5] + m[7]) / s; } else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; o[3] = (m[3] - m[1]) / s; o[0] = (m[2] + m[6]) / s; o[1] = (m[5] + m[7]) / s; o[2] = s / 4; } return o; };
const RESTQ = {}; for (const s of 'LR') { const { f, n } = PALM[s]; RESTQ[s] = new Float32Array(4); basis(RESTQ[s], f, n, cross(f, n)); }
// Put a palm at a point, fingers along f, palm facing n.
export function place(W, pose, s, x, y, z, f, n, w = 1, pole = null) {
  const F = unit(f), d = F[0] * n[0] + F[1] * n[1] + F[2] * n[2], G = unit([n[0] - F[0] * d, n[1] - F[1] * d, n[2] - F[2] * d]), h = B['hand' + s], P = PALM[s].at; basis(T1, F, G, cross(F, G)); inv(T2, 0, RESTQ[s], 0); const want = new Float32Array(4); mulq(want, 0, T1, 0, T2, 0); rot(v1, want, 0, P[0], P[1], P[2]);
  reach(W, pose, B['arm' + s], B['fore' + s], h, x - v1[0], y - v1[1], z - v1[2], w, pole); inv(T3, 0, W.Q, PARENT[h] * 4); mulq(T1, 0, T3, 0, want, 0); mixq(pose.q, h * 4, T1, 0, w); work(W, pose, h);
}
// How hard the fingers are closed: 0 flat, 1 a fist. Half of the wrist's twist goes into the forearm so the skin doesn't wring.
export function fingers(pose, s, close, spread = 0) {
  const { f, n } = PALM[s], c = cross(f, n); axisq(T1, c[0], c[1], c[2], close * 1.25); pose.q.set(T1, B['fing' + s] * 4); axisq(T1, c[0], c[1], c[2], close * 1.7); pose.q.set(T1, B['tips' + s] * 4); axisq(T1, f[0], f[1], f[2], (s === 'L' ? 1 : -1) * (close * 0.55 - spread)); pose.q.set(T1, B['thumb' + s] * 4);
  const o = OFF[B['twist' + s]], l = Math.hypot(...o), h = B['hand' + s] * 4, q = pose.q, tw = 2 * Math.atan2((q[h] * o[0] + q[h + 1] * o[1] + q[h + 2] * o[2]) / l, q[h + 3]); axisq(T1, o[0], o[1], o[2], Math.atan2(Math.sin(tw), Math.cos(tw)) * 0.55); pose.q.set(T1, B['twist' + s] * 4);
}
// The bones as 3 rows of 4 numbers each, ready for the graphics card. root: x, z, turn, scale.
export function pack(out, at, W, x, y, z, turn, k) {
  const c = Math.cos(turn) * k, s = Math.sin(turn) * k, { P, Q } = W;
  for (let i = 0; i < N; i++) {
    const a = Q[i * 4], b = Q[i * 4 + 1], d = Q[i * 4 + 2], w = Q[i * 4 + 3], r = REST[i];
    const m0 = 1 - 2 * (b * b + d * d), m1 = 2 * (a * b - d * w), m2 = 2 * (a * d + b * w), m3 = 2 * (a * b + d * w), m4 = 1 - 2 * (a * a + d * d), m5 = 2 * (b * d - a * w), m6 = 2 * (a * d - b * w), m7 = 2 * (b * d + a * w), m8 = 1 - 2 * (a * a + b * b);
    const X = P[i * 3] - m0 * r[0] - m1 * r[1] - m2 * r[2], Y = P[i * 3 + 1] - m3 * r[0] - m4 * r[1] - m5 * r[2], Z = P[i * 3 + 2] - m6 * r[0] - m7 * r[1] - m8 * r[2], o = at + i * 12;
    out[o] = c * m0 + s * m6; out[o + 1] = c * m1 + s * m7; out[o + 2] = c * m2 + s * m8; out[o + 3] = c * X + s * Z + x; out[o + 4] = m3 * k; out[o + 5] = m4 * k; out[o + 6] = m5 * k; out[o + 7] = Y * k + y; out[o + 8] = c * m6 - s * m0; out[o + 9] = c * m7 - s * m1; out[o + 10] = c * m8 - s * m2; out[o + 11] = c * Z - s * X + z;
  }
}

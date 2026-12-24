// Attacking plays you make yourself. Pure rules, no DOM: where everyone starts, who gets the ball, and what the play is worth.
// A design is { id, n, k, path, run }. path = who has the ball after the man who starts it, in order; the last one shoots.
// run = where each man involved ends up. Anyone in run but not in path is a dummy runner. compile() turns it into the same
// shape as a play in playbook.js, so matches, training, called plays, rivals and the review treat it like any other.
// Spots are [metres from the end line, metres right of the middle]. Slots are places in the starting fifteen (13 is number 14).
export const MAX = 6, FROM = 8, ARC = 40;
export const START = { 4: [54, 25], 5: [57, 3], 6: [54, -25], 7: [47, 10], 8: [49, -8], 9: [30, 23], 10: [32, 1], 11: [30, -23], 12: [14, 17], 13: [12, 0], 14: [14, -17] };
export const BOX = { y: 36, d: 60 }; // half the width drawn, and how far out it goes
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, dist = (a, b) => hyp(a[0] - b[0], a[1] - b[1]);
const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], r1 = v => Math.round(v * 10) / 10;

// ---------- building one ----------
// Three choices: who finishes it, what he is after, and how many dummy runs. The passes and the runs follow from those.
export const RUNNERS = [13, 12, 10, 9, 7, 4];
export const WAYS = { two: ['For two', 'Around to the arc'], point: ['For a point', 'Into space'], goal: ['For goal', 'In behind them'] };
const END = {
  two: { 13: [42, -7], 12: [41, 14], 10: [42.5, 8], 9: [41, 16], 7: [43.5, 3], 4: [41.5, 19] },
  point: { 13: [23, -8], 12: [21, 13], 10: [25, 6], 9: [24, 13], 7: [28, 3], 4: [27, 15] },
  goal: { 13: [8.5, 5], 12: [8.5, 7], 10: [9.5, 3], 9: [9.5, 8], 7: [10.5, 3], 4: [10.5, 8] },
};
const VIA = { two: { 10: 11, 4: 9, 9: 10 }, point: { 10: 9, 4: 9 }, goal: { 13: 9, 12: 10, 10: 13, 9: 13, 7: 13, 4: 9 } }; // who gives him the ball; number 11 unless it says otherwise
export const spot = ([d, y]) => [r1(clamp(d, 6, 46)), r1(clamp(y, -27, 27))];
// What you are after follows from where the run ends: outside the arc, near the house, or in between.
export const wayAt = ([d, y]) => (hyp(d, y) >= ARC + 0.5 ? 'two' : d <= 14.5 && Math.abs(y) < 14 ? 'goal' : 'point');
export const decoys = d => Object.keys(d.run).map(Number).filter(s => !d.path.includes(s));
export const copy = d => ({ ...d, path: d.path.slice(), run: Object.fromEntries(Object.entries(d.run).map(([k, v]) => [k, v.slice()])) });
export function build(slot, k, n, base = {}, end = END[k][slot]) {
  const via = VIA[k][slot] ?? 10, d = { id: '', n: '', ...base, k, path: [via, slot], run: {} };
  d.run[slot] = spot(end); d.run[via] = via === 13 ? [23, r1(clamp(end[1] * -0.4, -6, 6))] : [r1(START[via][0] - (k === 'two' ? 0 : 3)), r1(START[via][1] * 0.8)];
  addDummies(d, n); return d;
}
// Dummy runners start near where the shot will be and take their markers somewhere else.
function addDummies(d, n) {
  const e = d.run[d.path.at(-1)], free = [13, 12, 14, 9, 11, 10].filter(s => !d.path.includes(s)).sort((a, b) => dist(START[a], e) - dist(START[b], e));
  for (const s of free.slice(0, n)) { const [a, y] = START[s], w = y === 0 ? (e[1] > 0 ? -1 : 1) : Math.sign(y - e[1]) || 1; d.run[s] = [r1(d.k === 'two' ? Math.max(9, a - 15) : Math.min(36, a + 15)), r1(clamp(y + w * 9, -33, 33))]; }
}
// Drag the end of the run. What he is after changes with it, and the passes and dummies move to suit.
export function aim(d, to) { const s = d.path.at(-1), e = spot(to); Object.assign(d, build(s, wayAt(e), decoys(d).length, { id: d.id, n: d.n }, e)); }
export const valid = d => !!d && !!WAYS[d.k] && Array.isArray(d.path) && d.path.length === 2 && d.path[0] !== d.path[1] && !!d.run && d.path.every(s => START[s] && s !== FROM && d.run[s])
  && Object.entries(d.run).every(([s, e]) => START[s] && +s !== FROM && Array.isArray(e) && e.length === 2 && e.every(Number.isFinite)) && d.k === wayAt(d.run[d.path.at(-1)]);

// ---------- what it is worth ----------
// base and per: chance of the shot against the same shot without a play, and how much the play's edge moves it. They match the
// standard plays in engine.js. use: what the finisher needs. beats and fails: what the other side is doing.
const KIND = {
  two: { t: 'Two-pointer', use: ['range', 'vision'], base: 0.95, per: 0.5, beats: ['style', 'def'], fails: ['style', 'att'] },
  point: { t: 'Point', use: ['kick', 'pace'], base: 1.05, per: 0.4, beats: ['press', 'push'], fails: ['press', 'drop'] },
  goal: { t: 'Goal', use: ['kick', 'pace'], base: 0.74, per: 0.6, beats: ['style', 'att'], fails: ['style', 'def'] },
};
// How closely each man is watched. Everyone keeps an eye on the full-forward. Nobody follows a wing-back all day.
const WATCH = { 13: 0.96, 12: 1, 10: 0.98, 9: 1.02, 7: 1.05, 4: 1.08 };
// Dummy runs: better looks, but more moving parts, so more chances to lose it before the shot.
export const DUMMY = [{ k: 0.93, lose: 0 }, { k: 1, lose: 0.03 }, { k: 1.09, lose: 0.11 }];
export function compile(d) {
  const K = KIND[d.k], s = d.path.at(-1), e = d.run[s], n = decoys(d).length, y = Math.abs(e[1]);
  const place = d.k === 'two' ? 1 : (1 - Math.max(0, y - 14) * 0.012) * (y < 3 ? 0.95 : 1) * (d.k === 'point' ? 1 - Math.max(0, e[0] - 28) * 0.02 : 1); // tight angles, long ones, and the crowd in front of goal
  return { f: 'att', mine: true, n: d.n || K.t, d: told(d), kind: d.k, slot: s, feed: d.path[0], use: [['FF', 'HF', 'MF', 'HB'], K.use], beats: K.beats, fails: K.fails, base: r1(K.base * WATCH[s] * place * DUMMY[n].k * 100) / 100, per: K.per, lose: DUMMY[n].lose, dummies: n, path: d.path.slice(), run: d.run };
}
// Two dummies work on men who follow their man, and are wasted on a packed defence that stays at home.
export const drawn = (P, foe) => (!P.mine ? 0 : P.dummies === 2 ? (foe.style === 'def' ? -0.12 : foe.press === 'push' ? 0.08 : 0) : P.dummies === 0 && foe.style === 'def' ? 0.06 : 0);
export const compileAll = L => Object.fromEntries((L || []).filter(valid).map(d => [d.id, compile(d)]));
// Has it become a different play? Then the panel has some relearning to do.
export const sameCall = (a, b) => a.k === b.k && a.path.join() === b.path.join() && decoys(a).sort().join() === decoys(b).sort().join();
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const told = d => { const D = decoys(d); return `${[FROM, ...d.path].map(s => s + 1).join(' to ')}${D.length ? `, with ${list(D.map(s => s + 1))} running dummies` : ''}.`; };

// ---------- names ----------
const CALLS = ['Boreen', 'Skellig', 'Stone wall', 'Last orders', 'Fairy fort', 'Currach', 'Banshee', 'Side road', 'Turf fire', 'Long acre', 'Wild goose', 'Mass path', 'Puck fair', 'High nelly', 'Hay barn', 'Slip road'];
export const freshName = L => CALLS.find(c => !L.some(d => d.n === c)) || `Play ${L.length + 1}`;
export const cleanName = s => String(s || '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);

// ---------- watching it ----------
// The whole play as a function of time, so the picture can be drawn at any moment. Each man's marker goes with him, half a step late.
export function film(d) {
  const [v, z] = d.path, S = START, RUN = 7.5, T = {}, key = (s, t, p) => { (T[s] ||= [[0, S[s]]]).push([t, p]); };
  const e = d.run[z], off = [S[FROM][0] - 5, S[FROM][1] + 2], t1 = 0.8, got = d.run[v], f1 = clamp(dist(off, got) / 20, 0.35, 1.1), a1 = t1 + f1;
  key(FROM, t1, off); key(FROM, t1 + 1.6, [off[0] - 6, off[1] - 3]);
  key(v, Math.max(0.05, a1 - dist(S[v], got) / RUN), S[v]); key(v, a1, got);
  // he takes it on the run, a few strides before the shot; the man who gives it waits until he is there
  const back = d.k === 'goal' ? 5 : 4, ln = dist(S[z], e) || 1, bend = d.k === 'two' ? [e[0] + 2, e[1] - Math.sign(e[1] - got[1] || 1) * 6] : mix(e, S[z], Math.min(0.8, back / ln)), hold = 0.35;
  const need = dist(S[z], bend) / RUN, f2 = clamp(dist(got, bend) / 18, 0.25, 0.9), t2 = Math.max(a1 + hold, need + 0.35 - f2), a2 = t2 + f2, on = mix(S[z], bend, 0.02);
  key(v, t2, mix(got, bend, 0.08)); key(z, a2 - need, on); key(z, a2, bend); const t3 = a2 + Math.max(0.35, dist(bend, e) / RUN); key(z, t3, e); key(z, t3 + 1, mix(e, [e[0] - 2, e[1]], 0.5));
  for (const s of decoys(d)) { const at = Math.max(0.25, a2 - dist(S[s], d.run[s]) / RUN - 0.5); key(s, at, S[s]); key(s, at + dist(S[s], d.run[s]) / RUN, d.run[s]); }
  const fly = d.k === 'goal' ? 0.45 : 0.6 + e[0] / 45, dur = t3 + fly + 0.5, goal = [0, d.k === 'goal' ? -2 : 0.6];
  const at = (s, t) => { const K = T[s]; if (!K) return S[s]; let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const a = K[i], b = K[i + 1]; return b ? mix(a[1], b[1], clamp((t - a[0]) / Math.max(0.01, b[0] - a[0]), 0, 1)) : a[1]; };
  const ballAt = t => (t < t1 ? [at(FROM, t), FROM] : t < a1 ? [mix(off, got, (t - t1) / f1), null] : t < t2 ? [at(v, t), v] : t < a2 ? [mix(at(v, t2), bend, (t - t2) / f2), null] : t < t3 ? [at(z, t), z] : [mix(e, goal, clamp((t - t3) / fly, 0, 1)), null]);
  // goal side of his man, and late to react. A dummy takes one away; the shooter's man is the one left behind.
  const foe = (s, t) => { const lag = s === z ? 0.55 : 0.3, p = at(s, Math.max(0, t - lag)), n = hyp(p[0], p[1]) || 1, g = s === z && t > a2 - 0.6 ? 1.2 : 2.2; return [p[0] - p[0] / n * g, p[1] - p[1] / n * g]; };
  return { dur, at, ballAt, foe, shot: t3, end: t3 + fly, goal };
}

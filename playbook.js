// The playbook: set plays, marking a danger man, plans for the last quarter. Pure rules and wording for the match engine,
// plus how your panel learns a play and how rivals learn to read it. Every number is a game estimate.
import * as DZ from './design.js?v=20261224165913';
import { rng, hash } from './rng.js?v=20261224165913';
export const FAMILY = { kick: ['Kick-outs', 'What your keeper does when the short one is not on.'], set: ['Frees and sidelines', 'What you do with a free in range or a sideline ball.'], att: ['From play', 'The move you go to when an attack slows down.'] };
// use: the line and attributes that make it work. beats / fails: their setting it hurts, or that reads it.
export const PLAYS = {
  pod: { f: 'kick', n: 'Break pod', d: 'Three men contest, two wait for the break.', use: [['MF', 'HF'], ['catch', 'strength']], beats: ['press', 'push'], fails: ['press', 'drop'] },
  wing: { f: 'kick', n: 'Clip to the wing', d: 'Half-backs peel wide and the ball lands in their stride.', use: [['GK', 'HB'], ['pass', 'pace']], beats: ['press', 'drop'], fails: ['press', 'push'] },
  decoy: { f: 'kick', n: 'Decoy run', d: 'Midfield empties one side, the ball goes to the other.', use: [['MF', 'HB'], ['pace', 'vision']], beats: ['kickout', 'long'], fails: ['kickout', 'short'] },
  quick: { f: 'set', n: 'Quick tap for goal', d: 'Go short while they are still arguing, and go for the net.', use: [['FF', 'HF'], ['pace', 'kick']], beats: ['style', 'att'], fails: ['style', 'def'] },
  arc: { f: 'set', n: 'Back to the arc', d: 'Roll it back to your best long-range kicker for two.', use: [['HF', 'MF'], ['range', 'range']], beats: ['style', 'def'], fails: ['style', 'att'] },
  screen: { f: 'set', n: 'Screen and shoot', d: 'A wall of bodies buys the kicker a yard for the simple score.', use: [['HF', 'FF'], ['strength', 'kick']], beats: ['press', 'mixed'], fails: ['range', 'high'] },
  square: { f: 'att', n: 'High ball to the square', d: 'Long, high and early to the edge of the square.', use: [['FF', 'MF'], ['catch', 'strength']], beats: ['style', 'att'], fails: ['style', 'def'] },
  loop: { f: 'att', n: 'Loop to the arc', d: 'Hand-pass, loop around the back and shoot from outside.', use: [['HF', 'MF'], ['range', 'vision']], beats: ['style', 'def'], fails: ['press', 'push'] },
  runner: { f: 'att', n: 'Runner off the shoulder', d: 'A half-back comes at pace through the middle.', use: [['HB', 'HF'], ['pace', 'stamina']], beats: ['range', 'high'], fails: ['range', 'low'] },
};
export const LEARN = { start: 0.35, game: 0.11, week: 0.05, rust: 0.015, tape: 0.12, fresh: 0.06, rival: 0.6 };
// How good a play is right now: around 0 for an average side that half knows it. foe is the tactics in front of it.
export function edgeOf(p, { skill = 0, known = LEARN.rival, tape = 0, used = 0, foe = {} }) {
  if (!p) return 0;
  let v = skill * 0.012 + (known - 0.6) * 0.7 - tape * 0.5 - Math.max(0, used - 2) * 0.07;
  if (foe[p.beats[0]] === p.beats[1]) v += 0.3;
  if (foe[p.fails[0]] === p.fails[1]) v -= 0.3;
  v += DZ.drawn(p, foe);
  return Math.max(-0.7, Math.min(0.7, v));
}
export const MARK = {
  none: ['Nobody', 'Everyone minds his own patch.'],
  star: ['Their best forward', 'Your best marker follows him everywhere. The rest are a little thinner.'],
  frees: ['Their free taker', 'Stay goal-side and keep the hands off. Fewer frees, but more room to shoot.'],
  mid: ['Their midfield', 'Crowd the middle third. Better on kick-outs, one fewer up front.'],
};
export const LEAD = {
  same: ['Same again', 'Keep playing the same way.', null],
  hold: ['Keep the ball', 'Short kick-outs, bodies back, no silly shots.', { style: 'def', kickout: 'short', range: 'low' }],
  kill: ['Go for the throat', 'Push up and finish it.', { style: 'att', press: 'push' }],
};
export const CHASE = {
  same: ['Same again', 'Trust the plan.', null],
  goals: ['Go for goals', 'Get it in early and gamble.', { style: 'att', range: 'low', goals: 1 }],
  twos: ['Shoot from the arc', 'Two at a time.', { style: 'att', range: 'high' }],
  press: ['Press everything', 'Push up on every kick-out and win it back high.', { style: 'att', press: 'push' }],
};
export const LATE = 55, GAP = 2; // from the 55th minute, two or more points in it
// The settings a side is really playing, once a late plan kicks in.
export function tacNow(t, min, margin) { const p = min >= LATE ? (margin >= GAP ? LEAD[t.lead]?.[2] : margin <= -GAP ? CHASE[t.chase]?.[2] : null) : null; return p ? { ...t, ...p, late: margin > 0 ? 'lead' : 'chase' } : t; }
// How each kind of rival manager fills in the same sheet.
export const RIVAL = {
  press: { press: 'push', plays: { kick: 'wing', set: 'quick', att: 'runner' }, mark: 'none', lead: 'kill', chase: 'press' },
  blanket: { press: 'drop', plays: { kick: 'decoy', set: 'arc', att: 'runner' }, mark: 'star', lead: 'hold', chase: 'twos' },
  route: { press: 'mixed', plays: { kick: 'pod', set: 'screen', att: 'square' }, mark: 'mid', lead: 'same', chase: 'goals' },
  sniper: { press: 'drop', plays: { kick: 'wing', set: 'arc', att: 'loop' }, mark: 'frees', lead: 'same', chase: 'twos' },
  fox: { press: 'mixed', plays: { kick: 'decoy', set: 'screen', att: 'loop' }, mark: 'star', lead: 'hold', chase: 'press' },
  cavalier: { press: 'push', plays: { kick: 'pod', set: 'quick', att: 'square' }, mark: 'none', lead: 'kill', chase: 'goals' },
};

// ---------- scouting and the review ----------
// What beats what, in words: [their setting, your setting, why].
export const COUNTER = [
  [['kickout', 'short'], ['press', 'push'], 'They go short on kick-outs. Push up and squeeze them.'],
  [['kickout', 'long'], ['press', 'drop'], 'They kick it long. Drop bodies in under it.'],
  [['press', 'push'], ['kickout', 'long'], 'They push up on your kick-outs. Go long over the top.'],
  [['press', 'drop'], ['kickout', 'short'], 'They drop off your kick-outs. Take the short one all day.'],
  [['style', 'def'], ['range', 'high'], 'They pack the defence. Shoot from the arc over it.'],
  [['style', 'att'], ['range', 'low'], 'They leave gaps at the back. Work it in and look for goals.'],
];
// What your people make of the next opponent. Each thing they report is right with the chance shown, and the rest of the time it is simply wrong.
const SETTINGS = { style: ['def', 'bal', 'att'], kickout: ['short', 'mixed', 'long'], press: ['drop', 'mixed', 'push'] };
export const sure = (full, a = 10) => (full ? 0.74 : 0.48) + a * 0.01; // a: your analyst, 1 to 20
export function scoutRead(seed, their, full, a) {
  const r = rng(hash(seed, 'read')), out = { ...their }, p = sure(full, a);
  for (const k in SETTINGS) { const luck = r.next(), wrong = r.pick(SETTINGS[k].filter(v => v !== their[k])); if (luck > p) out[k] = wrong; }
  return out;
}
// Rivals watch your last three games. Anything you did in all of them is a habit, and a good manager comes ready for it.
export const HABIT = 3;
export function habits(W) { const l = book(W).last || []; return l.length < HABIT ? [] : COUNTER.filter(([t]) => l.every(x => x[t[0]] === t[1])); }
const HABIT_TEXT = { 'kickout:short': 'gone short on kick-outs', 'kickout:long': 'gone long on kick-outs', 'press:push': 'pushed up on their kick-outs', 'press:drop': 'dropped off their kick-outs', 'style:def': 'packed the defence', 'style:att': 'gone all out attack' };
export const habitText = W => habits(W).map(([t]) => HABIT_TEXT[t.join(':')]);
export function answerHabits(W, r, ability, tac) { const out = { ...tac }; for (const [, [k, v]] of habits(W)) if (r.chance(ability / 24)) out[k] = v; return out; }
export const advice = (mine, theirs) => COUNTER.filter(([t]) => theirs[t[0]] === t[1]).map(([, m, text]) => ({ text, done: mine[m[0]] === m[1], set: m }));
export const reads = (plays, foe, all = PLAYS) => Object.values(plays || {}).filter(k => all[k]).map(k => { const p = all[k], g = foe[p.beats[0]] === p.beats[1], b = foe[p.fails[0]] === p.fails[1]; return g || b ? [g ? 1 : -1, `${p.n} ${g ? 'should hurt them' : 'plays into their hands'}.`] : null; }).filter(Boolean);
// What worked. rv is one side's record from the engine.
export function review(us, them, win, all = PLAYS) {
  const out = [], pc = (a, b) => (b ? Math.round(100 * a / b) : 0);
  if (us.ko) { const v = pc(us.kw, us.ko); out.push([v >= 66 ? 1 : v < 50 ? -1 : 0, `Won ${us.kw} of ${us.ko} of your own kick-outs (${v}%).`]); }
  if (them.ko) { const v = pc(them.ko - them.kw, them.ko); out.push([v >= 48 ? 1 : v < 30 ? -1 : 0, `Took ${them.ko - them.kw} of their ${them.ko} kick-outs off them (${v}%).`]); }
  if (us.two[0]) out.push([us.two[1] / us.two[0] >= 0.45 ? 1 : us.two[1] / us.two[0] < 0.28 ? -1 : 0, `Two-pointers: ${us.two[1]} from ${us.two[0]} tries.`]);
  if (them.two[0] && them.two[1] >= 4) out.push([-1, `They landed ${them.two[1]} two-pointers. Bodies further out would help.`]);
  for (const [k, [n, ok, pts]] of Object.entries(us.plays)) out.push([pc(ok, n) >= 60 ? 1 : pc(ok, n) < 35 ? -1 : 0, `${all[k]?.n || 'A play you have since dropped'}: called ${n} time${n > 1 ? 's' : ''}, came off ${ok}${pts ? `, worth ${pts} point${pts > 1 ? 's' : ''}` : ''}.`]);
  if (us.late) out.push([win ? 1 : 0, us.late === 'lead' ? 'Your plan for being in front kicked in.' : 'Your plan for chasing kicked in.']);
  return out;
}

// ---------- your panel and the playbook ----------
const r2 = v => Math.round(v * 100) / 100;
export const book = W => W.pb || (W.pb = { k: {}, tape: {}, plans: [null, null, null], scout: 0 });
export const known = (W, k) => book(W).k[k] ?? LEARN.start;
export const tape = (W, k) => book(W).tape[k] || 0;
export function rehearse(W, game, boost = 1, seen = 1) { // game: your side played this week
  const B = book(W), on = Object.values(W.tactics[W.user]?.plays || {});
  if (game) { const { style, kickout, press, range } = W.tactics[W.user] || {}; B.last = [...(B.last || []), { style, kickout, press, range }].slice(-HABIT); }
  for (const k in allPlays(W)) {
    if (on.includes(k)) { B.k[k] = r2(Math.min(1, known(W, k) + (game ? LEARN.game : LEARN.week) * boost)); if (game) B.tape[k] = r2(Math.min(1, tape(W, k) + LEARN.tape * seen)); }
    else { if (B.k[k]) B.k[k] = r2(Math.max(LEARN.start, B.k[k] - LEARN.rust)); if (B.tape[k]) B.tape[k] = r2(Math.max(0, B.tape[k] - LEARN.fresh)); }
  }
}
export const savePlan = (W, i) => { book(W).plans[i] = JSON.parse(JSON.stringify(W.tactics[W.user])); };
export const loadPlan = (W, i) => { const p = book(W).plans[i]; if (p) { const t = W.tactics[W.user] = JSON.parse(JSON.stringify(p)), all = allPlays(W); for (const f in t.plays || {}) if (!all[t.plays[f]]) t.plays[f] = null; } return !!p; };

// ---------- your own plays ----------
export const mine = W => book(W).mine || [];
export const allPlays = W => ({ ...PLAYS, ...DZ.compileAll(mine(W)) });
// Saves a design and gives it an id. A changed play keeps its name and some of what the panel knew.
export function saveDesign(W, d) {
  const B = book(W), L = B.mine || (B.mine = []), c = DZ.copy(d), old = L.find(x => x.id === d.id); if (!DZ.valid(c) || (!old && L.length >= DZ.MAX)) return null;
  c.n = DZ.cleanName(d.n) || DZ.freshName(L);
  if (old) { if (!DZ.sameCall(old, c)) { if (B.k[c.id]) B.k[c.id] = r2(Math.max(LEARN.start, B.k[c.id] - 0.25)); B.tape[c.id] = 0; } L[L.indexOf(old)] = c; }
  else { B.made = (B.made || 0) + 1; c.id = `my${B.made}`; L.push(c); }
  return c.id;
}
export function dropDesign(W, id) {
  const B = book(W); B.mine = (B.mine || []).filter(d => d.id !== id); delete B.k[id]; delete B.tape[id];
  for (const t of [W.tactics[W.user], ...B.plans]) if (t?.plays?.att === id) t.plays.att = null;
}

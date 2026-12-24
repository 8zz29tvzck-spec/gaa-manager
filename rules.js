// Set-piece rules of Gaelic football and the choices they give a side: 45s, marks, sideline kicks, penalties, frees for a broken 4/3, and cards.
// engine.js decides when one happens; this file says what the choices are, what each is worth and which one a sideline would take left alone.
// The chance on a button is the chance the engine rolls against. Sources are in the README; how often things happen, and every chance, is a game estimate.
import { DECIDE } from './bench.js?v=20261224165913';
import { CONFIG } from './config.js?v=20261224165913';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), pc = p => `${Math.round(p * 100)}%`;
// The rules a competition is played under: the 2027 trials apply to the league and nowhere else.
export const rulesOf = comp => (comp === 'NFL' ? { ...CONFIG.rules.base, ...CONFIG.rules.trial, trial: true } : CONFIG.rules.base);
export const TRIALS = [
  ['The arc runs to the end line', 'A sideline kick from beside the corner flag is worth two.'],
  ['Six subs', 'Championship stays at five.'],
  ['A foot on the line for sideline kicks', 'A better angle, so a few more go over.'],
  ['Broken 4/3: free from the 13', 'It is 20 metres in the championship. Close enough to blast for goal.'],
  ['Denying a goal chance is wider', 'Any aggressive foul, on or off the ball. More penalties and more black cards.'],
];

const out = (sd, o) => sd.bin.some(b => b.id === o.p.id);
export const fit15 = sd => sd.on.filter(o => o.line !== 'GK' && !out(sd, o));
const best = (sd, f) => fit15(sd).reduce((b, o) => (f(o.p.a) > f(b.p.a) ? o : b));
const long = a => a.free * 0.5 + a.range * 0.5;
export const TAKER = {
  45: sd => best(sd, long), side: sd => best(sd, a => a.range * 0.7 + a.kick * 0.3), breach: sd => best(sd, a => a.free),
  arc: sd => best(sd, long), pen: sd => best(sd, a => a.kick * 0.6 + a.free * 0.4), blast: sd => best(sd, a => a.kick * 0.7 + a.strength * 0.3),
};
// c: { sd: the side with the ball, keep: their keeper today, pack: 'def' | 'bal' | 'att' in front of them, R: rules, d: metres from the end line, who }
// Each choice: v, label, note, who takes it, and ways: [chance, points] in the order they are tried. What is left over is a miss.
const S = CONFIG.setp;
const goalUp = (a, keep) => 1 + (a.kick - keep) * 0.006;
const SHORT = c => { const k = S.short, up = clamp((c.att - 62) * 0.004, -0.06, 0.08); return [[k.goal * (c.pack === 'def' ? 0.6 : 1), 3], [k.two + up, 2], [k.one + up, 1]]; };
export const KINDS = {
  45: { t: '45', opts: c => { const o = TAKER[45](c.sd), p = clamp(S.f45 * (0.45 + 0.55 * long(o.p.a) / 75), 0.2, 0.82); return [
    { v: 'kick', label: `${o.p.n} goes for it`, who: o, ways: [[p, 1]] }, { v: 'short', label: 'Play it short and work a shot', ways: SHORT(c) }]; } },
  side: { t: 'Sideline kick', opts: c => { const o = TAKER.side(c.sd), two = c.d >= 20 || c.R.arcEnd, ang = clamp(0.62 + c.d * 0.012, 0.62, 1), p = clamp(S.side * ang * (0.35 + 0.65 * o.p.a.range / 75) + (c.R.lineFoot ? 0.03 : 0), 0.08, 0.6); return [
    { v: 'kick', label: `${o.p.n} has a go from the line`, who: o, two, ways: [[p, two ? 2 : 1]] }, { v: 'short', label: 'Keep the ball', ways: SHORT(c) }]; } },
  breach: { t: '4/3 broken', opts: c => { const o = TAKER.breach(c.sd), f = TAKER.arc(c.sd), b = TAKER.blast(c.sd), near = c.R.breach, L = [
    { v: 'tap', label: `Tap it over from the ${near}`, who: o, ways: [[near === 13 ? 0.985 : 0.965, 1]] },
    { v: 'arc', label: `${f.p.n} takes it back outside the arc`, who: f, ways: [[clamp(S.arc * (0.5 + 0.5 * long(f.p.a) / 75), 0.25, 0.68), 2]] }];
    if (near === 13) L.push({ v: 'blast', label: `${b.p.n} drives it at goal`, who: b, ways: [[clamp(S.blast * goalUp(b.p.a, c.keep), 0.06, 0.36), 3], [S.blastOver, 1]] }); return L; } },
  mark: { t: 'Mark inside the 20', opts: c => { const o = c.who; return [
    { v: 'kick', label: 'Take the free kick', who: o, ways: [[clamp(S.mark * (0.7 + 0.3 * o.p.a.kick / 72), 0.6, 0.96), 1]] },
    { v: 'on', label: 'Play on and go for goal', who: o, ways: [[clamp(S.markOn * goalUp(o.p.a, c.keep) * ({ def: 0.75, att: 1.2 }[c.pack] || 1), 0.08, 0.42), 3], [S.markOver, 1]] }]; } },
  pen: { t: 'Penalty', opts: c => { const o = TAKER.pen(c.sd); return [
    { v: 'goal', label: `${o.p.n} goes for goal`, who: o, ways: [[clamp(S.pen + (o.p.a.kick - c.keep) * 0.004, 0.55, 0.9), 3]] },
    { v: 'over', label: 'Tap it over the bar', who: o, ways: [[0.98, 1]] }]; } },
  red: { t: 'Down to fourteen', opts: () => [
    { v: 'same', label: 'Keep the shape', note: 'Play as you were, with a gap in it.', ways: [] },
    { v: 'def', label: 'Pull a forward back', note: 'Fewer chances for them, and fewer for you.', ways: [], tac: { style: 'def' } },
    { v: 'att', label: 'Go after them', note: 'More chances at both ends.', ways: [], tac: { style: 'att' } }] },
};
// The chance of each way coming off in the end, first way first.
export const odds = o => { let left = 1; return o.ways.map(([p, pts]) => { const x = left * p; left -= x; return [x, pts]; }); };
const WORTH = { 1: 'a point', 2: 'two points', 3: 'a goal' }, BRIEF = { 1: 'point', 2: 'two-pointer', 3: 'goal' };
export const words = o => { if (o.note) return o.note; const w = odds(o).filter(([p]) => p >= 0.005); return w.length > 1 ? w.map(([p, n]) => `${pc(p)} ${BRIEF[n]}`).join(' · ') : `${pc(w[0][0])} for ${WORTH[w[0][1]]}`; };
// What a sideline does left to itself: the best return, but the clock and the scoreboard matter late on.
export function choose(kind, opts, mg, mn, c) {
  if (DECIDE[kind]?.pick) return DECIDE[kind].pick(c, mg, mn); if (kind === 'red') return mg > 0 ? 'def' : mg < -3 && mn > 50 ? 'att' : 'same';
  const late = mn >= 62, need = -mg, val = o => { const w = odds(o), ev = w.reduce((s, [p, n]) => s + p * n, 0);
    if (!late || need > 9) return ev; if (need < 0) return w.reduce((s, [p]) => s + p, 0) + ev * 0.2;
    return w.reduce((s, [p, n]) => s + p * (n > need ? 1 : n === need ? 0.6 : need > 3 ? n / need * 0.5 : 0.15), 0) + ev * 0.05; };
  return opts.reduce((b, o) => (val(o) > val(b) + 1e-9 ? o : b)).v;
}
// Worth stopping the match for? A penalty is only a question near the end, when a point might do.
export const question = (q, mg) => (DECIDE[q.kind] ? DECIDE[q.kind].ask(q.c, mg) : ASK[q.kind](q.c));
export const worthAsking = (kind, mg, mn) => kind !== 'pen' || (mn >= 58 && mg >= -1 && mg <= 2);
export const ASK = {
  45: () => 'They put it over their own end line. A 45 is worth one.',
  side: c => `Your ball on the sideline, ${Math.round(c.d)} metres from their end line. ${c.d >= 20 || c.R.arcEnd ? 'It is outside the arc, so it is worth two.' : 'Inside the 20 it is only worth one in the championship.'}`,
  breach: c => `They did not keep four back and three up. Free ${c.R.breach} metres out, or bring it back outside the arc for two.`,
  mark: c => `${c.who.p.n} catches it clean inside the 20 and puts the hand up.`,
  pen: () => 'Penalty, and not long left. Three points or one?',
  red: () => 'You are a man down for the rest of the day, and he cannot be replaced.',
};
Object.assign(KINDS, DECIDE);

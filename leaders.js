// The leadership group: a captain, a vice-captain and three more. They carry the dressing room, tell you what they think
// of a man coming or going, bring you what the panel wants sorted, and will ring a player for you if they trust you.
// Personality is invented and mild; anything that shows a man in a poor light only ever uses a generated player. State: W.lg.
import * as CO from './coach.js?v=20261224162615';
import { rng, hash } from './rng.js?v=20261224162615';
import { ratingFor } from './gen.js?v=20261224162615';
import { squadOf } from './world.js?v=20261224162615';
import { clamp } from './universe.js?v=20261224162615';
import { mood } from './voices.js?v=20261224162615';
import { PLAYS, book, known } from './playbook.js?v=20261224162615';
import * as DESK from './desk.js?v=20261224162615';

export const MEET_GAP = 4, CALL_TRUST = 58;
const first = p => p.n.split(' ')[0];
export const VOICES = {
  std: ['Sets standards', 'New plays bed in faster.'], calm: ['Peacemaker', 'Softens the mood after a defeat.'], fire: ['Firestarter', 'Gets a lift out of the underdog tag.'],
  club: ['County man', 'Helps you keep your own.'], win: ['Winner', 'Helps talk good men into joining.'],
};
export { DESK }; // tests import modules without the version stamp, so they must share this copy
const TR = {}; // personality comes from the player's id and name, so it never changes
export function traits(p) { const k = p.id + p.n; if (!TR[k]) { const r = rng(hash('traits', p.id, p.n)), g = () => clamp(r.normal(11, 3), 2, 20); TR[k] = { pro: g(), tmp: g(), loy: g(), amb: g(), lead: g() }; } return TR[k]; }
export function voiceOf(p) { const v = traits(p); return [['std', v.pro - 13], ['calm', v.tmp - 12], ['fire', 10 - v.tmp], ['club', v.loy - 12], ['win', v.amb - 12]].sort((a, b) => b[1] - a[1])[0][0]; }
// How much the others listen, 1 to 20.
export const influence = (W, p) => clamp(traits(p).lead * 0.45 + traits(p).pro * 0.12 + clamp((p.age - 20) * 0.4, 0, 4) + (ratingFor(p) - 60) * 0.12 + (p.lx || 0) + 1.5, 1, 20);
export const weightWord = v => (v >= 15.5 ? 'The room stops when he speaks' : v >= 13 ? 'Respected by everyone' : v >= 10.5 ? 'Listened to' : 'Still earning it');
export const trustWord = v => (v >= 75 ? 'They would follow you anywhere' : v >= 58 ? 'They are with you' : v >= 42 ? 'They are giving you a chance' : v >= 25 ? 'They have doubts' : 'You are losing them');

const mine = (W, id) => { const p = id && W.players[id]; return p && p.cty === W.user ? p : null; };
export const eligible = W => squadOf(W, W.user).sort((a, b) => influence(W, b) - influence(W, a));
const games = W => W.uni?.tot?.g || 0;
export function ensure(W) {
  if (!W.lg || W.lg.cty !== W.user) { const top = eligible(W); W.lg = { cty: W.user, cap: top[0]?.id || null, vice: top[1]?.id || null, g: [2, 3, 4].map(i => top[i]?.id || null), trust: 55, call: {}, log: [], next: games(W) + 3 }; }
  const g = W.lg; if (!mine(W, g.cap)) g.cap = null; if (!mine(W, g.vice)) g.vice = null; g.g = g.g.map(id => (mine(W, id) ? id : null)); return g;
}
export const ids = W => { const g = ensure(W); return [g.cap, g.vice, ...g.g].filter(Boolean); };
export const list = W => ids(W).map(id => W.players[id]);
export const roleName = (W, id) => { const g = ensure(W); return g.cap === id ? 'Captain' : g.vice === id ? 'Vice-captain' : g.g.includes(id) ? 'Leadership group' : ''; };
export const gaps = W => { const g = ensure(W); return [g.cap, g.vice, ...g.g].filter(x => !x).length; };
const log = (W, t) => { const g = ensure(W); g.log.unshift({ s: W.year, w: W.wk, t }); g.log.length = Math.min(g.log.length, 12); };
export function trust(W, d) { if (d > 0) d *= 1 + CO.has(W, 'trust'); const g = ensure(W); g.trust = Math.round(clamp(g.trust + d, 0, 100) * 10) / 10; return g.trust; }
const count = (W, k) => list(W).filter(p => voiceOf(p) === k).length;
const all = (W, d) => squadOf(W, W.user).forEach(q => mood(W, q, d));

// Everyone outside the group listens to one of them most: same line, similar age, same club.
export function circles(W) {
  const L = list(W), out = Object.fromEntries(L.map(p => [p.id, []])); if (!L.length) return out;
  const zone = p => (['GK', 'FB', 'HB'].includes(p.line) ? 0 : 1);
  for (const q of squadOf(W, W.user)) { if (out[q.id]) continue; const s = p => (p.club && p.club === q.club ? 4 : 0) + (zone(p) === zone(q) ? 2 : 0) + (p.line === q.line ? 1 : 0) - Math.abs(p.age - q.age) * 0.12 + influence(W, p) * 0.15 - out[p.id].length * 0.25; out[L.slice().sort((a, b) => s(b) - s(a))[0].id].push(q.id); }
  return out;
}

// ---------- choosing them: slot is 'cap', 'vice' or 0-2; someone already in the group swaps places ----------
export function choose(W, slot, id) {
  const g = ensure(W), p = mine(W, id); if (!p) return '';
  const get = s => (s === 'cap' || s === 'vice' ? g[s] : g.g[s]), set = (s, v) => { if (s === 'cap' || s === 'vice') g[s] = v; else g.g[s] = v; };
  const old = get(slot), from = g.cap === id ? 'cap' : g.vice === id ? 'vice' : g.g.includes(id) ? g.g.indexOf(id) : null; if (old === id) return '';
  const wasCap = g.cap, soft = W.wk < 1 ? 0.5 : 1; set(slot, id); if (from !== null) set(from, old || null);
  let t = `${p.n} is ${slot === 'cap' ? 'your captain' : slot === 'vice' ? 'your vice-captain' : 'in the leadership group'}.`;
  mood(W, p, g.cap === id && wasCap !== id ? 8 : from === null ? 5 : 0);
  const o = wasCap && wasCap !== g.cap ? W.players[wasCap] : null;
  if (o) { mood(W, o, -(6 + Math.max(0, traits(o).amb - 10) * 0.6) * soft); trust(W, -(influence(W, o) >= 13 ? 6 : 3) * soft); t += ` ${o.n} hands over the armband and shakes your hand.`; }
  else if (old && from === null) { mood(W, W.players[old], -4 * soft); trust(W, -1.5 * soft); t += ` ${W.players[old].n} steps out of the group.`; }
  if (slot === 'cap') { const best = Math.max(...squadOf(W, W.user).map(q => influence(W, q))), v = influence(W, p); if (best - v > 4) { trust(W, -3 * soft); t += ' Some of the senior men raise an eyebrow.'; } else if (best - v < 1.5) trust(W, 2); }
  log(W, t); return t;
}
export function fillGaps(W) { const g = ensure(W), used = new Set(ids(W)), next = () => { const p = eligible(W).find(q => !used.has(q.id)); if (p) used.add(p.id); return p?.id || null; }; if (!g.cap && g.vice) { g.cap = g.vice; g.vice = null; } g.cap = g.cap || next(); g.vice = g.vice || next(); g.g = g.g.map(x => x || next()); }

// ---------- what they do for you ----------
// Who leads the side out, and what it is worth. An average captain is worth nothing extra.
export function onField(W, under = false) {
  const g = ensure(W), xi = W.teams[W.user].sheet?.xi || [], p = [g.cap, g.vice, ...g.g].map(id => W.players[id]).find(q => q && xi.includes(q.id) && !q.inj);
  if (!p) return { p: null, v: -0.003 };
  return { p, v: clamp((influence(W, p) - 12.5) * 0.0011, -0.003, 0.005) * (p.id === g.cap ? 1 : 0.5) + (under ? Math.min(2, count(W, 'fire')) * 0.0015 : 0) };
}
export const learnBoost = W => 1 + Math.min(2, count(W, 'std')) * 0.1 + ((ensure(W).std || 0) > games(W) ? 0.2 : 0);
export const pull = (W, kind) => Math.min(2, count(W, kind === 'stay' ? 'club' : 'win')) * 1.5 + (ensure(W).trust - 55) * 0.05 + CO.has(W, kind === 'stay' ? 'loyal' : 'draw'); // added to where you start in a talk
// A leader rings a man for you. One call a player, and each leader makes one a season.
export function caller(W, t) {
  const g = ensure(W), p = W.players[t.pid]; if (g.trust < CALL_TRUST || t.rang) return null;
  const busy = g.rang?.y === W.year ? g.rang.l : [], s = q => influence(W, q) + (q.club && q.club === p.club ? 5 : 0) + (q.line === p.line ? 1 : 0) + (voiceOf(q) === (t.kind === 'stay' ? 'club' : 'win') ? 2 : 0);
  return list(W).filter(q => q.id !== p.id && !busy.includes(q.id) && (q.mo ?? 60) >= 50 && !W.mv.talks.some(x => x.pid === q.id)).sort((a, b) => s(b) - s(a))[0] || null;
}
export function call(W, t) {
  const q = caller(W, t), g = ensure(W), p = W.players[t.pid]; if (!q) return ''; if (g.rang?.y !== W.year) g.rang = { y: W.year, l: [] };
  g.rang.l.push(q.id); t.rang = q.id; t.me += 4 + influence(W, q) * 0.25 + (q.club && q.club === p.club ? 2 : 0);
  const x = `${q.n} rings ${p.n}${q.club && q.club === p.club ? ', his own clubman' : ''}. They are an hour on the phone.`; t.h.unshift(x); log(W, x); return x;
}

// ---------- what they think of a man coming or going ----------
function view(W, L, p, dir, circ) {
  const P = traits(p), me = traits(L), r = rng(hash(W.seed, 'view', L.id, p.id, dir, W.year)), say = [], add = (v, t) => say.push([v, t]);
  const same = squadOf(W, W.user).filter(q => q.line === p.line && q.id !== p.id).map(q => ratingFor(q)).sort((a, b) => b - a), need = p.line === 'MF' ? 1 : p.line === 'GK' ? 0 : 2, v0 = ratingFor(p);
  if (dir === 'in') {
    if (v0 > (same[need] || 0) + 2) add(1.3, 'He walks into this team.'); else if (v0 > (same[need] || 0) - 4) add(0.6, 'We could use him. Competition is healthy.'); else add(-0.7, 'Where does he play? There are lads who have done the winter already.');
    if (L.line === p.line && v0 > ratingFor(L) - 2) add(me.amb >= 13 ? -1.2 : -0.5, 'That is my jersey. Is there something you want to tell me?');
    if (p.club && p.club === L.club) add(0.9, 'I play with him. He will settle in fine.');
    if (p.gen && P.pro <= 7) add(-0.6, 'Would he stick the training? I am not sure.'); else if (P.pro >= 14.5) add(0.7, 'Trains like a savage, from what I hear.');
  } else {
    if (L.id === p.id) return { p: L, v: -2, t: 'Do you want me here or not? Say it to my face.' };
    if (roleName(W, p.id)) add(-1.6, 'He is one of us. You do not let leaders walk.');
    if ((p.mo ?? 60) < 40) add(1, 'He has not looked happy. It might be best for everyone.');
    if (v0 >= (same[need - 1] || 0) && need) add(-1.3, 'That is a starter. What does it tell the rest of us?'); else if (same.length > need + 3) add(0.7, 'We have cover. I can live with it.');
    if (circ[L.id]?.includes(p.id)) add(-0.7, 'A lot of us are close to him. It would hurt.');
    if (P.pro >= 14.5) add(-0.6, 'First in, last out. You do not replace that easily.');
  }
  if (!say.length) add(0, r.pick(['Your call. No strong view.', 'Fine by me either way.', 'You pick the panel. I will back it.']));
  const v = clamp(say.reduce((s, x) => s + x[0], 0) + (ensure(W).trust - 55) * 0.008, -2, 2);
  return { p: L, v, t: (say.filter(x => (v >= 0 ? x[0] >= 0 : x[0] <= 0)).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))[0] || say[0])[1] };
}
export function views(W, p, dir) {
  const circ = circles(W), L = list(W).map(l => view(W, l, p, dir, circ)), t = L.reduce((s, x) => s + influence(W, x.p), 0) || 1, avg = L.reduce((s, x) => s + x.v * influence(W, x.p), 0) / t;
  const w = dir === 'in' ? ['The leaders want him in.', 'The leaders lean towards it.', 'The leaders are split.', 'The leaders are not keen.', 'The leaders are dead against it.'] : ['The leaders think it is time.', 'The leaders could live with it.', 'The leaders are split.', 'The leaders do not want him gone.', 'The leaders are dead against it.'];
  return { all: L, avg, word: L.length ? w[avg >= 0.6 ? 0 : avg >= 0.15 ? 1 : avg > -0.25 ? 2 : avg > -0.7 ? 3 : 4] : '' };
}
// Work out the views before the move, then call this once it has happened by your choice.
export function react(W, p, V, dir, circ) {
  let t = '';
  if (V.avg >= 0.4) { trust(W, 2.5); t = 'The leadership group is pleased.'; if (dir === 'in') mood(W, p, 4); }
  else if (V.avg <= -0.35) { trust(W, V.avg <= -0.8 ? -6 : -3.5); t = 'The leadership group would have done it differently.'; for (const x of V.all) if (x.v <= -0.8 && x.p.id !== p.id) mood(W, x.p, x.v * 2.5); }
  if (dir === 'out' && circ?.[p.id]) { for (const id of circ[p.id]) if (mine(W, id)) mood(W, W.players[id], -3.5); t += `${t ? ' ' : ''}The men who looked up to him are quiet at training.`; }
  if (t) log(W, `${p.n}: ${t}`); return t;
}

// ---------- after each game, and each week ----------
export function afterMatch(W, won, drew) {
  const L = list(W); if (!L.length) return; const inf = L.reduce((s, p) => s + influence(W, p), 0) / L.length, mo = L.reduce((s, p) => s + (p.mo ?? 60), 0) / L.length, g = ensure(W);
  trust(W, (won ? 0.8 : drew ? 0 : -0.8) + (55 - g.trust) * 0.03);
  if (mo < 42) all(W, -0.6); else if (!won && !drew) { const v = clamp((inf - 11) * 0.15 + count(W, 'calm') * 0.3 + (g.trust - 55) * 0.01, 0, 1.4); if (v > 0.1) all(W, v); }
  else if (won) { const low = squadOf(W, W.user).sort((a, b) => (a.mo ?? 60) - (b.mo ?? 60))[0]; if (low && (low.mo ?? 60) < 50) mood(W, low, 3); }
}
export function leadersWeek(W) {
  const g = ensure(W); if (gaps(W)) fillGaps(W);
  if (W.wk < 1 || W.wk > 24 || games(W) < (g.next ?? 3)) return []; const r = rng(hash(W.seed, 'leaders', W.year, W.wk));
  if (!r.chance(0.55)) return []; const q = request(W, r); if (!q) return []; g.next = games(W) + r.int(2, 4); DESK.ask(W, 'lead', q); return [];
}

// ---------- meetings you call ----------
export const AGENDA = {
  room: ['How is the room?', 'Hear who is struggling, and get the leaders around them.'], std: ['Set the standards', 'For five games training sticks better. They must trust you first.'], plan: ['Share the game plan', 'Walk them through your set plays so they can teach the rest.'],
};
export function canMeet(W) { const g = ensure(W), left = g.met === undefined ? 0 : MEET_GAP - (games(W) - g.met); return left > 0 ? `You met recently. Give it ${left} more game${left === 1 ? '' : 's'}.` : ids(W).length < 3 ? 'You need at least three leaders for a meeting.' : ''; }
export function meet(W, k) {
  const no = canMeet(W); if (no) return no; const g = ensure(W); g.met = games(W); const cap = W.players[g.cap] || list(W)[0]; let t;
  if (k === 'room') { const low = squadOf(W, W.user).filter(p => (p.mo ?? 60) < 52).sort((a, b) => a.mo - b.mo).slice(0, 3); low.forEach(p => mood(W, p, 7)); trust(W, 1.5); t = low.length ? `${cap.n} is straight with you: ${low.map(p => p.n).join(', ')} could do with a lift. The leaders will see to it.` : `${cap.n}: "Honestly? The room is good. Do not touch anything."`; }
  else if (k === 'std') { if (g.trust < 40) { trust(W, -3); t = `Silence. Then ${cap.n}: "We will talk about standards when we are all keeping them." You have ground to make up first.`; } else { g.std = games(W) + 5; trust(W, 1); t = `${cap.n} writes five rules on the back of a raffle poster and signs it. Everyone else signs under him.`; } }
  else { const on = Object.values(W.tactics[W.user].plays || {}).filter(Boolean); for (const x of on) book(W).k[x] = Math.min(1, Math.round((known(W, x) + 0.12) * 100) / 100); trust(W, 2); t = on.length ? `They ask good questions and take it back to the panel. ${on.map(x => PLAYS[x].n).join(', ')} ${on.length > 1 ? 'are' : 'is'} better understood.` : 'A good hour, though you had no set plays picked to show them.'; }
  log(W, t); return t;
}

// ---------- what they bring to you ----------
export function request(W, r) {
  const g = ensure(W), L = list(W), cap = W.players[g.cap] || L[0]; if (L.length < 3 || !cap) return null;
  const sq = squadOf(W, W.user), xi = W.teams[W.user].sheet?.xi || [], circ = circles(W), o = [], by = p => (L.find(l => circ[l.id]?.includes(p.id)) || cap).id;
  if (xi.map(id => W.players[id]).filter(p => p && p.cond < 76).length >= 5) o.push([3, { sub: 'rest', pid: cap.id }]);
  const slack = sq.filter(p => p.gen && !ids(W).includes(p.id) && traits(p).pro <= 8.5).sort((a, b) => traits(a).pro - traits(b).pro)[0]; if (slack) o.push([2, { sub: 'slack', pid: slack.id, by: cap.id }]);
  const out = sq.filter(p => !xi.includes(p.id) && !p.inj && !p.pr && p.sc.apps < W.wk * 0.35).sort((a, b) => ratingFor(b) - ratingFor(a))[0]; if (out) o.push([2, { sub: 'pick', pid: out.id, by: by(out) }]);
  const t = (W.mv?.talks || []).find(x => x.kind === 'stay' && !x.used.length && x.n > 1); if (t) o.push([3, { sub: 'keep', pid: t.pid, by: by(W.players[t.pid]) }]);
  o.push([1.2, { sub: 'food', pid: cap.id }], [1.2, { sub: 'club', pid: cap.id }], [1, { sub: 'venue', pid: cap.id }]);
  const kid = sq.filter(p => p.age <= 24 && !ids(W).includes(p.id) && traits(p).lead >= 12.5).sort((a, b) => influence(W, b) - influence(W, a))[0], old = g.g.map(id => W.players[id]).filter(Boolean).sort((a, b) => influence(W, a) - influence(W, b))[0];
  if (kid && old && influence(W, kid) > influence(W, old) - 3) o.push([1.5, { sub: 'kid', pid: kid.id, by: old.id }]);
  if (g.trust < 36) o.push([6, { sub: 'air', pid: cap.id }]);
  const left = o.filter(x => !(g.had || []).includes(x[1].sub)), q = r.weighted((left.length ? left : o).map(([v, x]) => [x, v])); g.had = [...(g.had || []), q.sub].slice(-4); return q;
}
const Q = {
  rest: (W, p) => ({ t: 'The players are cooked', x: `${p.n} catches you at the gate. "The boys are cooked. Any chance we could ease off this week?"`, ch: [['Ease off', 'Fresher legs, and they will know you listened. Set plays wait a week.'], ['Not this week', 'They will do it. They will also remember it.']], def: 1 }),
  slack: (W, p, b) => ({ t: `Something about ${p.n}`, x: `${b.n} closes the door. ${p.n} has missed the warm-up twice this month, and the group is tired of covering for him.`, ch: [['Let the leaders handle it', 'They sort it out their own way.'], ['Speak to him yourself', 'The group approves. He is not thrilled.'], ['Tell them to mind themselves', 'The group feels ignored.']], def: 0 }),
  pick: (W, p, b) => ({ t: `A word about ${p.n}`, x: `${b.n} thinks ${p.n} deserves a run. "He has been the best man at training for a month. We can all see it."`, ch: [['Promise him games', 'Three of your next eight.'], ['I pick the team', 'Fair enough, but it cools things.']], def: 1 }),
  keep: (W, p, b) => ({ t: `Do not lose ${p.n}`, x: `${b.n} asks for five minutes. "${first(p)} is wavering. The whole group wants him here. Will you go and see him?"`, ch: [['Give it an evening now', 'Uses one of this week\'s evenings on a talk with him.'], ['No promises', 'Honest. They would rather have heard something else.']], def: 1 }),
  food: (W, p) => ({ t: 'The dinner after training', x: `${p.n} puts a lunchbox on your desk and opens it. You both look at it for a while. "That is what we are getting after training. Would you ask the board?"`, ch: [['Go to the board for them', 'It costs you a little with the board. The panel eats well.'], ['Pay for one good feed yourself', 'A smaller thank-you, but it lands.'], ['Tell them to bring sandwiches', 'You can picture their faces.']], def: 1 }),
  club: (W, p) => ({ t: 'Home to the clubs', x: `${p.n} has a list. The clubs have games this weekend and half the panel would love to play. "It would mean a lot, at home."`, ch: [['Let them play', 'Heavier legs for you. Happier men, clubs and supporters.'], ['Only the lads short of games', 'Most people can live with that.'], ['County comes first', 'The clubs will have something to say.']], def: 1 }),
  venue: (W, p) => ({ t: 'A change of scenery', x: `${p.n} says the lads are sick of the sight of the training ground. They want one session on the beach. "Running up a sand dune. We are asking for it. Think about that."`, ch: [['Beach it is', 'Lifts the mood. Takes a bit out of the legs.'], ['Stick to the plan', 'Nobody is surprised.']], def: 1 }),
  kid: (W, p, b) => ({ t: `Time for ${p.n}?`, x: `The group thinks ${p.n}, ${p.age}, is ready to join them. ${b.n} has offered to step aside for him.`, ch: [[`Bring in ${first(p)}`, 'A young leader grows faster in the room.'], ['Not yet', `${b.n} stays.`]], def: 1 }),
  air: (W, p) => ({ t: 'The leaders want it out in the open', x: `All of them, standing in the referee's room. ${p.n} does the talking. "We are not sure you listen to us. So we are asking. What happens from here?"`, ch: [['Hear them out', 'An hour of hard truths. It clears the air.'], ['Remind them who is in charge', 'It might work. It might be the end of it.']], def: 0 }),
};
DESK.register('lead', {
  view: (W, a) => { const p = mine(W, a.pid), b = a.by ? mine(W, a.by) : p; return p && b ? Q[a.sub](W, p, b) : null; },
  answer(W, a, i, r) {
    const p = W.players[a.pid], b = W.players[a.by] || p, g = ensure(W), sq = squadOf(W, W.user), u = W.uni; let t;
    if (a.sub === 'rest') { if (!i) { trust(W, 4); all(W, 2); sq.forEach(q => { q.cond = Math.min(100, q.cond + 7); }); for (const k of Object.values(W.tactics[W.user].plays || {})) if (k) book(W).k[k] = Math.max(0.35, known(W, k) - 0.05); t = `You cut the session in half. ${p.n} nods. "Appreciate it."`; } else { trust(W, -3); t = 'They train. Nobody says much.'; } }
    else if (a.sub === 'slack') { if (!i) { trust(W, 3); if (r.chance(0.5 + (g.trust - 50) * 0.006 + count(W, 'std') * 0.1)) { mood(W, p, 4); p.form = Math.min(5, p.form + 1.5); t = `Nobody tells you what was said. ${p.n} has been first in the car park every night since.`; } else { mood(W, p, -8); t = `It did not go well. ${p.n} is on time now, and speaking to nobody.`; } } else if (i === 1) { trust(W, 4); mood(W, p, -6); t = `A short chat, and not a fun one. ${p.n} gets the message. The leaders notice you backed them.`; } else { trust(W, -5); t = 'The door closes a little harder than it opened.'; } }
    else if (a.sub === 'pick') { if (!i) { p.pr = { need: 3, g: games(W), a: p.sc.apps }; trust(W, 3); mood(W, p, 7); t = `${p.n} hears about it before you have started the car. Three of your next eight.`; } else { trust(W, r.chance(0.4) ? 0.5 : -2); t = `${b.n} shrugs. "Had to ask."`; } }
    else if (a.sub === 'keep') { const x = W.mv?.talks.find(q => q.pid === p.id); if (!i && x && W.mv.ev > 0) { W.mv.ev--; x.me += 9; x.used.push('listen'); x.seen = true; x.h.unshift(`You call out to him, because ${b.n} asked you to. He is glad you came.`); trust(W, 3); t = `You are in ${p.n}'s kitchen by eight. It is a good chat, and it is not over.`; } else { trust(W, i ? -2 : -1); t = i ? `"At least you said it to our faces," says ${b.n}.` : 'You had no evening left to give. They understand, mostly.'; } }
    else if (a.sub === 'food') { if (!i) { W.board.conf = clamp(W.board.conf - 3, 0, 100); trust(W, 4); all(W, 3); t = 'There is salmon. There are vegetables. A selector is seen going back for thirds.'; } else if (i === 1) { trust(W, 1.5); all(W, 1); t = 'Forty dinners on your own card. The restaurant sends you a Christmas card.'; } else { trust(W, -3); all(W, -1.5); t = 'Thirty-six men eat thirty-six ham sandwiches in complete silence.'; } }
    else if (a.sub === 'club') { if (!i) { trust(W, 3); all(W, 3); u.fans = clamp(u.fans + 3, 0, 100); W.board.conf = clamp(W.board.conf + 2, 0, 100); sq.forEach(q => { q.cond = Math.max(45, q.cond - 9); }); t = 'They come back stiff, muddy and delighted.'; } else if (i === 1) { trust(W, 1); sq.filter(q => q.sc.apps < 3).forEach(q => mood(W, q, 3)); t = 'The men on the edge of the panel get their game. Everyone else watches with a flask.'; } else { trust(W, -2); u.fans = clamp(u.fans - 3, 0, 100); t = 'Four club secretaries ring you before breakfast.'; } }
    else if (a.sub === 'venue') { if (!i) { trust(W, 2); all(W, 3); sq.forEach(q => { q.cond = Math.max(45, q.cond - 4); }); t = 'By the third dune nobody can remember whose idea it was. Best session of the year.'; } else { trust(W, -0.5); t = 'Same pitch, same puddle, same time.'; } }
    else if (a.sub === 'kid') { const k = g.g.indexOf(a.by); if (!i && k >= 0) { g.g[k] = p.id; p.lx = Math.min(2, (p.lx || 0) + 1); mood(W, p, 6); trust(W, 2); t = `${p.n} sits through his first meeting without a word, then stays back and asks four questions.`; } else { trust(W, 0.5); t = 'Next year, everyone agrees.'; } }
    else if (!i) { trust(W, 14); all(W, 2); t = 'It is not a pleasant hour. At the end of it they all shake your hand.'; }
    else if (r.chance(0.3)) { trust(W, 12); t = `${p.n} looks at you for a long time. "Good. That is what we wanted to know."`; } else { trust(W, -8); list(W).forEach(q => mood(W, q, -6)); u.fans = clamp(u.fans - 4, 0, 100); t = 'They leave quietly. By Thursday it is in the papers.'; }
    log(W, `${Q[a.sub](W, p, b).t}. ${t}`); return t;
  },
});

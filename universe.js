// The universe: everything that makes one career different from the next. No DOM here.
// Rolled from the career's seed: hidden potential, how each county drifts, the season's theme, rival managers, the job
// you walk into and the people around your county. State lives in W.uni. Football only: old hurling saves have no W.uni.
// Rival managers, chairs, journalists and supporters are invented people, never the real ones.
import { CONFIG, COMP } from './config.js?v=20261222035454';
import { rng, hash } from './rng.js?v=20261222035454';
import { ATTRS, ratingFor, personName } from './gen.js?v=20261222035454';

const U = CONFIG.universe;
export const MODES = U.modes;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const own = n => n + (/s$/.test(n) ? "'" : "'s");
export const surname = n => n.split(' ').slice(1).join(' ') || n;
export const he = x => (x.g === 'F' ? 'she' : 'he'), his = x => (x.g === 'F' ? 'her' : 'his'), him = x => (x.g === 'F' ? 'her' : 'him');
const squad = (W, id) => W.teams[id].players.map(pid => W.players[pid]);

// ---------- the world at throw-in ----------
// Moves a player's ability by d rating points without changing his shape.
export function shift(p, d) { for (const k of ATTRS) if (k !== 'keep' || p.line === 'GK') p.a[k] = clamp(Math.round(p.a[k] + d), 1, 99); }

function rollWorld(W, mode) {
  const m = MODES[mode], r = rng(hash(W.seed, 'universe'));
  for (const id of Object.keys(W.teams)) {
    const cr = r.fork(id), tide = cr.normal(0, m.team);
    for (const p of squad(W, id)) {
      const d = clamp(tide + cr.normal(0, m.player), -2 * (m.team + m.player), 2 * (m.team + m.player));
      if (d) shift(p, d);
      // Nobody knows who makes it: most young players land near their billing, a few boom or bust.
      const swing = p.age <= 24 ? cr.normal(0, m.pot) + (cr.chance(0.06) ? cr.int(5, 10) : 0) - (cr.chance(0.08) ? cr.int(3, 8) : 0) : 0;
      p.pot = clamp(Math.round(p.pot + d + swing), ratingFor(p), 97);
    }
  }
}

// ---------- season themes: one a year ----------
export const THEMES = {
  none: ['A normal year', 'No big changes to how the game is refereed.', {}, 3],
  wet: ['A wet spring', 'Heavy pitches are forecast. More wides, and long-range kicking gets harder.', { wet: 2 }, 2],
  dry: ['A dry, fast year', 'Hard ground and light air. Shooters will enjoy it.', { wet: 0.3, conv: 1.03 }, 2],
  arc: ['Everyone is shooting from the arc', 'Two-pointers are the talk of every coaching course. Expect more of them.', { two: 1.35 }, 2],
  goals: ['Goals are back', 'Teams have stopped tapping over and started going for it.', { goal: 1.35 }, 2],
  whistle: ['Referees tighten up', 'The word has gone out on fouling. More frees and more black cards.', { free: 1.2, black: 1.8 }, 2],
  flow: ['Let it flow', 'Referees will hold the whistle. Fewer frees and fewer cards.', { free: 0.8, black: 0.5 }, 2],
};
export const themeOf = W => THEMES[W.uni?.sea?.theme] || THEMES.none;
// Match conditions: the theme plus the weather on the day. The same fixture always gets the same day.
export function envFor(W, f) {
  if (!W.uni) return {};
  const t = themeOf(W)[2], r = rng(hash(W.seed, W.year, 'sky', f.id));
  const early = f.wk <= 10 ? 0.34 : 0.16, wet = r.chance(clamp(early * (t.wet ?? 1), 0, 0.8));
  return { ...t, wet, conv: (t.conv || 1) * (wet ? 0.94 : 1), two: (t.two || 1) * (wet ? 0.7 : 1) };
}

// ---------- rival managers ----------
export const STYLES = {
  press: ['High press', 'Pushes up on every kick-out and goes after you', { style: 'att', kickout: 'short', range: 'normal' }],
  blanket: ['Blanket', 'Fourteen men behind the ball, then a sprint', { style: 'def', kickout: 'short', range: 'low' }],
  route: ['Route one', 'Big men in the middle and a long kick-out', { style: 'bal', kickout: 'long', range: 'normal' }],
  sniper: ['Sharpshooter', 'Works everything back to the arc for two', { style: 'bal', kickout: 'mixed', range: 'high' }],
  fox: ['Old fox', 'Has seen every trick and invented some', { style: 'bal', kickout: 'mixed', range: 'low' }],
  cavalier: ['Cavalier', 'Would sooner lose 4-18 to 5-16 than win a dour one', { style: 'att', kickout: 'long', range: 'high' }],
};
export const TEMPERS = { gent: 'Gracious', needle: 'Loves to needle', fiery: 'Short fuse', dry: 'Dry wit' };
function makeManager(W, r, t, lo = 8, hi = 17) {
  const g = r.chance(0.04) ? 'F' : 'M';
  return { n: personName(r, g), g, st: r.pick(Object.keys(STYLES)), tm: r.pick(Object.keys(TEMPERS)), a: clamp(r.int(lo, hi) + Math.round((t.rep - 76) / 6), 5, 19), since: W.year - r.weighted([[0, 3], [1, 3], [2, 3], [4, 2], [6, 1]]), heat: 0, rel: 0, w: 0, l: 0 };
}
export const managerOf = (W, id) => W.uni?.mgr?.[id] || null;
export const managerTactics = (W, id) => { const c = managerOf(W, id); return c ? STYLES[c.st][2] : null; };

// ---------- what is going on in other counties ----------
export const SITS = {
  centre: ['New training centre', t => `${t.name} have opened a new training centre and the players are not going home`, { mod: 0.007 }],
  row: ['Board row', t => `A row between clubs and the county board is rumbling on in ${t.name}`, { mod: -0.012 }],
  golden: ['Golden crop', t => `The under-20s coming through in ${t.name} are said to be the best in a generation`, { crop: 7 }],
  siege: ['Siege mentality', t => `Nobody rates us, say ${t.name}, and they seem to enjoy it`, { mod: 0.011 }],
  split: ['Split camp', t => `Whispers that half the ${t.name} dressing room is not talking to the other half`, { mod: -0.011 }],
  camp: ['Warm-weather camp', t => `${t.name} are back from a training camp in Portugal looking very lean`, { mod: 0.009 }],
};
function rollSituations(W, r) {
  const out = {}, ids = Object.keys(W.teams).filter(id => id !== W.user && !W.teams[id].noLeague);
  for (const id of shuffled(r, ids).slice(0, 7)) {
    const k = out[id] = r.pick(Object.keys(SITS)), fx = SITS[k][2];
    if (fx.crop) squad(W, id).filter(p => p.age <= 21).sort((a, b) => b.pot - a.pot).slice(0, 4).forEach(p => { p.pot = Math.min(96, p.pot + fx.crop); });
  }
  return out;
}
export const shuffled = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Hidden season-long lift or drag for a rival: some sides click, others never get going.
function rollSeason(W, prev) {
  const r = rng(hash(W.seed, 'seasonroll', W.year)), m = MODES[W.uni.mode], mods = {};
  for (const id of Object.keys(W.teams)) mods[id] = Math.round(clamp(r.normal(0, m.season), -m.season * 2.2, m.season * 2.2) * 1000) / 1000;
  return { y: W.year, theme: r.weighted(Object.entries(THEMES).filter(([k]) => k !== prev).map(([k, t]) => [k, t[3]])), mods };
}
// What a county carries into a match on top of its players. Yours only ever comes from things you chose or can see.
export function countyMod(W, id, opp, under = false) {
  const u = W.uni; if (!u?.sea) return 0;
  if (id === W.user) return (u.you?.past === 'analyst' && under ? 0.01 : 0);
  const c = u.mgr[id], s = SITS[u.sits?.[id]]?.[2];
  const grudge = c && opp === W.user && c.rel <= -2 ? 0.008 : 0;
  return clamp((u.sea.mods?.[id] || 0) + (c ? (c.a - 12.5) * 0.001 + (c.bounce > 0 ? 0.01 : 0) : 0) + (s?.mod || 0) + grudge, -0.045, 0.045);
}

// ---------- the job you walk into: every county has one waiting, rolled per career ----------
export const BRIEFS = {
  split: ['A divided dressing room', 'Two groups who barely speak. Several senior players start the year low.'],
  golden: ['Something in the under-20s', 'The young lads here are special. Three of them could go all the way.'],
  wantaway: ['The star is wavering', '{p} was close to the last manager and has not said he is coming back with a full heart.'],
  trial: ['On trial', 'The clubs could not agree on you. You start with less backing than most.'],
  honeymoon: ['Everyone is on board', 'The players asked for you by name. Spirits and expectations are high.'],
  knock: ['A slow recovery', '{p} is not over the knock he picked up last summer and will miss the opening weeks.'],
  restless: ['The crowd have had enough', 'Attendances are falling and the phone-ins are brutal. Win them back.'],
  late: ['Late bloomers', 'The fitness staff swear two of your fringe players came back transformed this winter.'],
  heavy: ['A long winter', 'The panel enjoyed the off-season. You start behind on fitness.'],
  calm: ['A steady ship', 'No dramas, no excuses. The county is in decent order.'],
};
export const briefKey = (W, id) => rng(hash(W.seed, 'brief', id, W.year)).weighted(Object.keys(BRIEFS).map(k => [k, k === 'calm' ? 0.6 : 1]));

// ---------- who you are ----------
export const PASTS = {
  legend: ['All-Ireland winner', 'The panel starts the year in better spirits.', 'Defeats cost you more with the public.'],
  teacher: ['Schoolteacher', 'Players 23 and under improve faster.', 'Senior men take convincing: they start a little flat.'],
  analyst: ['Performance analyst', 'A small lift against stronger opponents.', 'Players warm to you slowly: wins lift morale less.'],
  fitness: ['Strength coach', 'Fewer injuries and quicker recovery.', 'You ask a lot: long losing runs hurt morale more.'],
  club: ['Club man', 'The board forgives defeats more easily.', 'Bigger counties are slower to ring.'],
  officer: ['County secretary', 'You know every clubhouse: the public and the board start warmer.', 'Training ground cred is thin: morale starts lower.'],
};
export const past = (W, k) => W.uni?.you?.past === k;

// ---------- the people around your county ----------
export const CHAIRS = {
  patient: ['Patient builder', 'Bad days cost you less. Good ones earn a little less too.', { loss: 0.7, win: 0.85 }],
  ruthless: ['Ruthless', 'Every defeat is noted. So is every win.', { loss: 1.3, win: 1.25 }],
  showman: ['Showman', 'Loves big wins and big crowds. Hates a dour one.', { loss: 1.05, win: 1, big: 1.5 }],
  proud: ['Local pride', 'Beating the neighbours matters more than anything.', { loss: 1, win: 1, derby: 2 }],
  fan: ['Lifelong supporter', 'Rides every result like the rest of the terrace.', { loss: 1.2, win: 1.2 }],
};
export const PRESS = { friend: 'Fair, and likes a good story', cynic: 'Has seen too many false dawns', hunter: 'Lives for a row', stats: 'Never knowingly without a number' };
const PAPERS = ['The Sideline', 'Thirty-Fives', 'The Parish Notes', 'Throw-In', 'The Terrace', 'Injury Time'];
const FANS = ['TerraceTom', 'Row Z Rita', 'KickoutKev', 'Nan on the Bank', 'TheFlaskAndSandwich', 'Umpire In Exile', 'FortyMetreFrank', 'Bridie from the Bus', 'WhiteFlagWill', 'MaorUisceMick', 'HoganStandHelen', 'DivisionOneDes', 'BlackCardBernie', 'SquareBallSean', 'TicketTout No More', 'LongPuckLena'];
function rollCast(W, r) {
  const mk = p => { const g = r.chance(p) ? 'F' : 'M'; return { n: personName(r, g), g }; };
  return { cty: W.user, chair: { ...mk(0.35), k: r.pick(Object.keys(CHAIRS)) }, press: { ...mk(0.4), k: r.pick(Object.keys(PRESS)), at: r.pick(PAPERS), rel: 0 }, sel: { ...mk(0.1), a: r.int(8, 16) }, fans: shuffled(r, FANS).slice(0, 3) };
}
export const chairX = (W, k) => CHAIRS[W.uni?.cast?.chair?.k]?.[2]?.[k] ?? 1;

// Counties that really do not like losing to each other. A game choice, not an official list.
const DERBY = 'KER-COR KER-DUB DUB-MEA DUB-KIL MAY-GAL MAY-ROS ROS-GAL ARM-TYR ARM-DOW DER-TYR TYR-DON DON-DER MON-CAV MON-ARM CAV-MEA LAO-OFF LAO-KIL LOU-MEA LOU-MON WEX-WIC SLI-LEI SLI-MAY CLA-LIM TIP-COR LFD-WMH WMH-MEA ROS-LEI FER-MON ANT-DOW CAR-WIC LIM-TIP WAT-TIP OFF-WMH CAV-FER'.split(' ').map(x => x.split('-'));
export const isDerby = (a, b) => DERBY.some(d => d.includes(a) && d.includes(b));

// ---------- set-up ----------
export function initUniverse(W, mode = 'open') {
  W.uni = { mode: MODES[mode] ? mode : 'open', mgr: {}, sits: {}, sea: null, log: [], fans: 55, st: null };
  W.board = { conf: CONFIG.board.start };
  rollWorld(W, W.uni.mode);
  addPeople(W);
  W.uni.sea = rollSeason(W);
  W.uni.sits = rollSituations(W, rng(hash(W.seed, 'sits', W.year)));
}
function addPeople(W) { const r = rng(hash(W.seed, 'managers')); for (const t of Object.values(W.teams)) W.uni.mgr[t.id] = makeManager(W, r.fork(t.id), t); }
// Careers from before this update get managers and a cast. Their players and this season's conditions are left alone.
export function ensureUniverse(W) {
  if (W.sport === 'hurling') return null;
  if (!W.uni) {
    W.uni = { mode: 'real', mgr: {}, sits: {}, sea: { y: W.year, theme: 'none', mods: {} }, log: [], fans: 55, st: null, late: 1 };
    addPeople(W);
  }
  if (!W.board) W.board = { conf: CONFIG.board.start };
  if (W.user) { delete W.uni.mgr[W.user]; if (W.uni.cast?.cty !== W.user) W.uni.cast = rollCast(W, rng(hash(W.seed, 'cast', W.user, W.year))); }
  return W.uni;
}

// ---------- your story, written as it happens ----------
export const when = W => { if (W.wk < 1) return 'Pre-season'; const f = W.fx.find(x => x.wk === W.wk && (x.h === W.user || x.a === W.user)); return f ? (f.comp === 'PROV' ? f.grp : COMP[f.comp]) : `Week ${W.wk}`; };
export function chron(W, k, t) {
  const u = W.uni; if (!u) return;
  u.log.unshift({ s: W.year, r: when(W), k, t });
  if (u.log.length > 140) { const i = u.log.findLastIndex(x => !['title', 'job', 'chapter'].includes(x.k)); u.log.splice(i < 0 ? u.log.length - 1 : i, 1); }
}

// ---------- each week around the country ----------
// strength: (W, id) => rating. Returns headlines, and changes the odd manager.
export function worldWeek(W, fixtures, strength) {
  const u = ensureUniverse(W), out = []; if (!u) return out;
  const r = rng(hash(W.seed, 'world', W.year, W.wk));
  for (const c of Object.values(u.mgr)) if (c.bounce > 0) c.bounce--;
  for (const [id, until] of Object.entries(u.vac || {})) if (W.wk >= until) { delete u.vac[id]; if (id !== W.user && !u.mgr[id]) appoint(W, id, r, out); }
  for (const f of fixtures) {
    if (!f.res || f.h === W.user || f.a === W.user) continue;
    for (const [me, it] of [[f.h, f.a], [f.a, f.h]]) {
      const c = u.mgr[me]; if (!c) continue;
      const gap = strength(W, me) - strength(W, it);
      if (f.res.win === me) { c.w++; c.heat = clamp(c.heat - 2, 0, 30); } else if (f.res.win) { c.l++; c.heat = clamp(c.heat + 2.2 + clamp(gap, -4, 6) * 0.35, 0, 30); }
    }
  }
  const hot = Object.entries(u.mgr).filter(([, c]) => c.heat > 12).sort((a, b) => b[1].heat - a[1].heat)[0];
  if (hot) {
    const [id, c] = hot, t = W.teams[id];
    // Mid-season exits are rare in the county game; most changes come in the autumn.
    if (c.heat > 15 && W.wk < 20 && r.chance(0.22) && (u.gone?.y !== W.year || u.gone.n < 3)) {
      u.gone = { y: W.year, n: (u.gone?.y === W.year ? u.gone.n : 0) + 1 };
      leave(W, id); out.push(`${c.n} steps down as ${t.name} manager after ${c.l} defeats.`);
    } else if (r.chance(0.2)) out.push(r.pick([`Clubs in ${t.name} are asking questions about ${c.n}.`, `${c.n} says ${he(c)} is "going nowhere" as pressure builds in ${t.name}.`, `Former players question the ${t.name} game plan.`]));
  }
  return out;
}
function leave(W, id) {
  const u = W.uni, c = u.mgr[id];
  (u.pool || (u.pool = [])).unshift({ ...c, from: id, heat: 0, bounce: 0 }); u.pool.length = Math.min(u.pool.length, 10);
  delete u.mgr[id]; (u.vac || (u.vac = {}))[id] = W.wk + 2;
}
function appoint(W, id, r, out = []) {
  const u = W.uni, t = W.teams[id], i = (u.pool || []).findIndex(p => p.from !== id && r.chance(0.35));
  let c; if (i >= 0) { c = u.pool.splice(i, 1)[0]; delete c.from; } else c = makeManager(W, r, t, 7, 17);
  Object.assign(c, { since: W.year, heat: 0, bounce: 5 }); u.mgr[id] = c;
  out.push(`${t.name} turn to ${c.n}${i >= 0 ? `, back in the inter-county game` : ''}. ${STYLES[c.st][1]}.`);
  return c;
}
// Someone from your own story takes over a rival county.
export function installManager(W, id, c) { const u = W.uni; if (u.vac) delete u.vac[id]; u.mgr[id] = { st: 'fox', tm: 'needle', a: 13, g: 'M', since: W.year, heat: 0, rel: 0, w: 0, l: 0, bounce: 5, ...c }; }
export function changedCounty(W, from) { const u = ensureUniverse(W); if (from && from !== W.user) { const c = appoint(W, from, rng(hash(W.seed, 'moved', W.year, from))); c.bounce = 0; } u.fans = 52; u.run = 0; }

// ---------- a new season ----------
const LOOKS = {
  up: [n => `${n} has come back a different player. The staff can't stop talking about him.`, n => `Something has clicked for ${n} over the winter.`, n => `${n} has beaten every personal best in the gym.`],
  down: [n => `${n} looks a yard slower than last year. The staff have noticed.`, n => `${n} is finding the running harder than he used to.`, n => `The old spark is missing from ${n} this winter.`],
};
export function newSeason(W) {
  const u = ensureUniverse(W), out = []; if (!u) return out;
  u.sea = rollSeason(W, u.sea?.theme); u.sits = rollSituations(W, rng(hash(W.seed, 'sits', W.year)));
  const r = rng(hash(W.seed, 'winter', W.year));
  for (const id of Object.keys(u.vac || {})) { delete u.vac[id]; if (id !== W.user && !u.mgr[id]) appoint(W, id, r); }
  const big = [];
  for (const [id, c] of Object.entries(u.mgr)) {
    const go = r.chance(clamp(0.05 + c.heat * 0.03 + (W.year - c.since >= 5 ? 0.12 : 0), 0, 0.75)); c.heat = Math.max(0, c.heat - 8);
    if (go) { const old = c.n; delete u.mgr[id]; const nw = appoint(W, id, r); if (W.teams[id].div === 1 || isDerby(id, W.user)) big.push(`${old} is gone and ${nw.n} takes over in ${W.teams[id].name}. ${STYLES[nw.st][1]}.`); }
  }
  const B = U.breakout; let n = 0;
  for (const p of Object.values(W.players)) {
    const c = p.age <= 27 ? B.up : p.age >= 30 ? B.down : 0; if (!c || !r.chance(c)) continue;
    const d = B.size[0] + r.next() * (B.size[1] - B.size[0]);
    shift(p, p.age <= 27 ? d : -d); p.pot = Math.max(p.pot, ratingFor(p));
    if (p.cty === W.user) out.push(LOOKS[p.age <= 27 ? 'up' : 'down'][n++ % 3](p.n));
  }
  out.push(...big.slice(0, 3), ...preseason(W));
  return out;
}
export const preseason = W => { const t = themeOf(W); return [...Object.entries(W.uni.sits).filter(([, k], i, l) => l.findIndex(x => x[1] === k) === i).slice(0, 3).map(([id, k]) => SITS[k][1](W.teams[id]) + '.'), ...(W.uni.sea.theme === 'none' ? [] : [`${W.year}: ${t[0]}. ${t[1]}`])]; };

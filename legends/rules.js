// Positions, slots, seasons and the season simulation for both codes.
import { rng } from './rng.js';

// The 15 slots, in jersey order. g = the position group a player must have to play there.
export const SLOTS = [
  { k: 'GK', n: 1, label: 'Goalkeeper', g: 'GK', line: 'GK' },
  { k: 'RCB', n: 2, label: 'Right corner-back', g: 'CB', line: 'FBL' },
  { k: 'FB', n: 3, label: 'Full-back', g: 'FB', line: 'FBL' },
  { k: 'LCB', n: 4, label: 'Left corner-back', g: 'CB', line: 'FBL' },
  { k: 'RWB', n: 5, label: 'Right wing-back', g: 'WB', line: 'HBL' },
  { k: 'CHB', n: 6, label: 'Centre-back', g: 'HB', line: 'HBL' },
  { k: 'LWB', n: 7, label: 'Left wing-back', g: 'WB', line: 'HBL' },
  { k: 'MF1', n: 8, label: 'Midfield', g: 'M', line: 'MID' },
  { k: 'MF2', n: 9, label: 'Midfield', g: 'M', line: 'MID' },
  { k: 'RWF', n: 10, label: 'Right wing-forward', g: 'WF', line: 'HFL' },
  { k: 'CHF', n: 11, label: 'Centre-forward', g: 'CF', line: 'HFL' },
  { k: 'LWF', n: 12, label: 'Left wing-forward', g: 'WF', line: 'HFL' },
  { k: 'RCF', n: 13, label: 'Right corner-forward', g: 'CO', line: 'FFL' },
  { k: 'FF', n: 14, label: 'Full-forward', g: 'FF', line: 'FFL' },
  { k: 'LCF', n: 15, label: 'Left corner-forward', g: 'CO', line: 'FFL' },
];
export const GROUP_NAME = { GK: 'Goalkeeper', CB: 'Corner-back', FB: 'Full-back', WB: 'Wing-back', HB: 'Centre-back', M: 'Midfield', WF: 'Wing-forward', CF: 'Centre-forward', CO: 'Corner-forward', FF: 'Full-forward' };
export const GROUP_SHORT = { GK: 'GK', CB: 'CB', FB: 'FB', WB: 'WB', HB: 'CHB', M: 'MF', WF: 'WF', CF: 'CHF', CO: 'CF', FF: 'FF' };
// Neighbouring positions a player can cover, at a cost.
export const ADJ = { GK: [], CB: ['FB'], FB: ['CB'], WB: ['HB'], HB: ['WB', 'M'], M: ['HB', 'CF'], WF: ['CF', 'M'], CF: ['WF', 'FF'], CO: ['FF'], FF: ['CO', 'CF'] };
export const OUT_OF_POS = 4;

export const LINES = {
  GK: { name: 'Goalkeeper', w: 1.0 }, FBL: { name: 'Full-back line', w: 1.0 }, HBL: { name: 'Half-back line', w: 1.1 },
  MID: { name: 'Midfield', w: 1.2 }, HFL: { name: 'Half-forward line', w: 1.15 }, FFL: { name: 'Full-forward line', w: 1.2 },
};

// A season for each code. ko = a loss ends the season.
export const SEASONS = {
  football: {
    target: 17, trophy: 'Sam Maguire', tune: -5,
    games: [
      ...[1, 2, 3, 4, 5, 6, 7].map(r => ({ stage: `League round ${r}`, opp: 70 })),
      { stage: 'League final', opp: 75 },
      { stage: 'Provincial quarter-final', opp: 67 },
      { stage: 'Provincial semi-final', opp: 71 },
      { stage: 'Provincial final', opp: 75 },
      { stage: 'All-Ireland group, game 1', opp: 72 },
      { stage: 'All-Ireland group, game 2', opp: 73 },
      { stage: 'All-Ireland group, game 3', opp: 74 },
      { stage: 'All-Ireland quarter-final', opp: 76, ko: true },
      { stage: 'All-Ireland semi-final', opp: 78, ko: true },
      { stage: 'All-Ireland final', opp: 80, ko: true, final: true },
    ],
    opponents: ['Kerry', 'Dublin', 'Mayo', 'Galway', 'Tyrone', 'Donegal', 'Armagh', 'Derry', 'Kildare', 'Monaghan', 'Roscommon', 'Meath', 'Cork', 'Cavan', 'Down', 'Louth'],
  },
  camogie: {
    target: 17, trophy: 'Camogie All-Ireland', tune: -5,
    games: null, opponents: null,
  },
  hurling: {
    target: 13, trophy: 'Liam MacCarthy', tune: -5,
    games: [
      ...[1, 2, 3, 4, 5].map(r => ({ stage: `League round ${r}`, opp: 73 })),
      { stage: 'League final', opp: 78 },
      { stage: 'Provincial round robin 1', opp: 75 },
      { stage: 'Provincial round robin 2', opp: 76 },
      { stage: 'Provincial round robin 3', opp: 77 },
      { stage: 'Provincial round robin 4', opp: 78 },
      { stage: 'Provincial final', opp: 80 },
      { stage: 'All-Ireland semi-final', opp: 81, ko: true },
      { stage: 'All-Ireland final', opp: 83, ko: true, final: true },
    ],
    opponents: ['Kilkenny', 'Limerick', 'Cork', 'Tipperary', 'Galway', 'Clare', 'Waterford', 'Wexford', 'Dublin', 'Offaly'],
  },
};

// Rating a player gives in a slot (out of position costs OUT_OF_POS).
export function fit(player, slot) {
  if (player.groups.includes(slot.g)) return { ok: true, pen: 0 };
  if (player.groups.some(g => ADJ[g].includes(slot.g))) return { ok: true, pen: OUT_OF_POS };
  return { ok: false, pen: 0 };
}

// Team strength: weighted lines, a team-mates bonus, and a cap from the weakest line.
export function teamStrength(team) {
  const lines = {};
  for (const s of SLOTS) {
    const t = team[s.k]; if (!t) continue;
    (lines[s.line] ||= []).push(t.player.rating - t.pen);
  }
  let tot = 0, wsum = 0; const lineAvg = {};
  for (const [k, v] of Object.entries(lines)) {
    const avg = v.reduce((a, b) => a + b, 0) / v.length;
    lineAvg[k] = avg; tot += avg * LINES[k].w * v.length; wsum += LINES[k].w * v.length;
  }
  const base = wsum ? tot / wsum : 0;
  // Team-mates: players drafted from the same county and decade played together.
  const spins = {};
  for (const s of SLOTS) { const t = team[s.k]; if (t) spins[t.spin] = (spins[t.spin] || 0) + 1; }
  const mates = Object.values(spins).reduce((a, n) => a + (n - 1), 0);
  const chem = Math.min(3, mates * 0.75);
  const weakest = Math.min(...Object.values(lineAvg));
  const gap = Math.max(0, base - weakest - 12);
  const overall = base + chem - gap * 0.5;
  return { base, chem, mates, weakest, gap, overall, lineAvg };
}

function scoreline(r, str, code) {
  // Goals and points for a team of a given strength (very rough, for show).
  const g = Math.max(0, Math.round((code === 'hurling' ? 1.9 : 1.3) + r.normal() * 1.0 + (str - 75) / 12));
  const p = Math.max(5, Math.round((code === 'hurling' ? 22 : 15) + r.normal() * 3 + (str - 75) / 3));
  return { g, p, tot: g * 3 + p };
}

export function simulateSeason(team, code, seed) {
  const r = rng(seed);
  const S = teamStrength(team).overall;
  const season = SEASONS[code];
  const opps = [...season.opponents].sort(() => r() - 0.5);
  const out = []; let w = 0, l = 0, over = false, cups = [];
  season.games.forEach((g, i) => {
    if (over) { out.push({ ...g, skipped: true }); return; }
    const opp = opps[i % opps.length];
    const oppStr = g.opp + (season.tune || 0) + r.normal() * 2;
    const p = 1 / (1 + Math.exp(-(S - oppStr) / 3.2));
    const win = r() < p;
    let a = scoreline(r, S, code), b = scoreline(r, oppStr, code);
    // Make the score agree with the result: trim the loser first, then lift the winner.
    const fix = (wn, ls) => {
      const m = 1 + r.int(5);
      if (wn.tot - ls.tot >= 1) return;
      const cut = Math.min(ls.p - 6, ls.tot - wn.tot + m);
      if (cut > 0) { ls.p -= cut; ls.tot -= cut; }
      if (wn.tot <= ls.tot) { wn.p += ls.tot - wn.tot + 1; wn.tot = wn.g * 3 + wn.p; }
    };
    if (win) fix(a, b); else fix(b, a);
    a.tot = a.g * 3 + a.p; b.tot = b.g * 3 + b.p;
    if (win) w++; else l++;
    if (win && /League final/.test(g.stage)) cups.push('League title');
    if (win && /Provincial final/.test(g.stage)) cups.push('Provincial title');
    if (win && g.final) cups.push(`All-Ireland title (${season.trophy})`);
    if (!win && g.ko) over = true;
    out.push({ ...g, opp, win, us: a, them: b, p });
  });
  const exit = out.find(x => x.ko && x.win === false);
  return { games: out, w, l, cups, exit: exit ? exit.stage : null, strength: S };
}

SEASONS.camogie.games = SEASONS.football.games;
SEASONS.camogie.opponents = SEASONS.football.opponents;

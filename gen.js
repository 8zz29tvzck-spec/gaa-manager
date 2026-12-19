// Player generation. Stage a uses generated (fictional) players for every county.
// Real panels will replace them county by county once each squad is verified online.
import { CONFIG } from './config.js?v=20261219100838';

export const ATTRS = ['kick', 'free', 'range', 'pass', 'catch', 'tackle', 'mark', 'pace', 'stamina', 'strength', 'vision', 'keep'];
export const ATTR_LABEL = {
  kick: 'Finishing', free: 'Free taking', range: 'Long range', pass: 'Kick-passing', catch: 'High fielding', tackle: 'Tackling',
  mark: 'Marking', pace: 'Pace', stamina: 'Stamina', strength: 'Strength', vision: 'Vision', keep: 'Goalkeeping',
};
// How much each attribute counts towards a player's rating in each line.
export const WEIGHTS = {
  GK: { keep: 0.6, pass: 0.15, catch: 0.1, vision: 0.15 },
  FB: { tackle: 0.3, mark: 0.3, pace: 0.15, strength: 0.15, catch: 0.1 },
  HB: { tackle: 0.2, mark: 0.2, pace: 0.2, stamina: 0.15, pass: 0.15, kick: 0.1 },
  MF: { catch: 0.3, stamina: 0.2, pass: 0.15, strength: 0.15, tackle: 0.1, kick: 0.1 },
  HF: { pass: 0.25, kick: 0.2, range: 0.15, stamina: 0.15, vision: 0.15, pace: 0.1 },
  FF: { kick: 0.35, pace: 0.15, vision: 0.15, free: 0.15, range: 0.1, strength: 0.1 },
};

const FIRST = ['Seán', 'Conor', 'Ciarán', 'Darragh', 'Oisín', 'Cian', 'Eoin', 'Shane', 'Niall', 'Pádraig', 'Ryan', 'Jack', 'Diarmuid', 'Paul',
  'Mark', 'Michael', 'Kevin', 'Brian', 'Ronan', 'Aidan', 'Dylan', 'Tadhg', 'Odhrán', 'Fionn', 'Cathal', 'Colm', 'Rory', 'Liam', 'Peadar', 'Tomás',
  'Eanna', 'Daithí', 'Killian', 'Barry', 'David', 'James', 'Ruairí', 'Ultan', 'Caolan', 'Mícheál', 'Gavin', 'Stephen', 'Donal', 'Kieran', 'Eoghan',
  'Brendan', 'Matthew', 'Aaron', 'Evan', 'Conall', 'Lorcan', 'Senan', 'Dara', 'Hugh', 'Paddy', 'Declan', 'Emmet', 'Fergal', 'Joe', 'Gearóid'];
const LAST = ['Murphy', 'Kelly', "O'Sullivan", 'Walsh', "O'Brien", 'Byrne', 'Ryan', "O'Connor", "O'Neill", "O'Reilly", 'Doyle', 'McCarthy',
  'Gallagher', 'Doherty', 'Kennedy', 'Lynch', 'Murray', 'Quinn', 'Moore', 'McLoughlin', 'Carroll', 'Connolly', 'Daly', 'Connell', 'Brennan',
  'Burke', 'Collins', 'Clarke', 'Kavanagh', 'Casey', 'Duffy', 'McGrath', 'Hughes', 'Flynn', 'Fitzgerald', 'Nolan', 'Keane', 'Maguire', 'Donnelly',
  'Moran', 'McMahon', 'Boyle', 'Cassidy', 'Costello', 'Cullen', 'Foley', 'Hayes', 'Brady', 'McGuinness', 'Gormley', 'Devlin', 'McKenna',
  'Hennessy', 'Mulligan', 'Heneghan', 'Geraghty', 'Mannion', 'Corcoran', 'Kearney', 'Morgan', 'McCann', 'Mullen', 'Sheehy', 'Spillane',
  'Clifford', 'Fenton', 'Conroy', 'Comer', 'Óg Murphy', 'McManus', 'Rooney', 'Ward', 'Treacy', 'Dunne', 'Fogarty', 'Kirwan', 'Tierney'];

let nextId = 1;
export const resetIds = (n = 1) => { nextId = n; };
export const getNextId = () => nextId;

const clamp = (v, lo = 1, hi = 99) => Math.max(lo, Math.min(hi, Math.round(v)));

export function ratingFor(p, line = p.line) {
  const w = WEIGHTS[line]; let s = 0;
  for (const k in w) s += w[k] * p.a[k];
  return Math.round(s);
}

// target is the rating the player should land near in his own line.
export function makePlayer(r, cty, line, target, age) {
  const a = {};
  const w = WEIGHTS[line];
  for (const k of ATTRS) {
    const key = w[k] || 0;
    // Attributes that matter in his line sit near the target; the rest sit lower.
    const base = key ? target + r.normal(2, 6) : target - 18 + r.normal(0, 10);
    a[k] = clamp(k === 'keep' && line !== 'GK' ? r.int(5, 25) : base);
  }
  if (line === 'GK') { a.kick = clamp(a.kick - 15); a.range = clamp(a.range - 10); }
  if (line === 'FF' || line === 'HF') a.free = clamp(a.free + r.normal(0, 10));
  const p = { id: nextId++, n: `${r.pick(FIRST)} ${r.pick(LAST)}`, cty, line, age, a, pot: 0, cond: 100, inj: 0, form: 0, caps: 0, sc: { g: 0, p: 0, t: 0, apps: 0 } };
  // Youngsters carry room to grow; potential is hidden behind the rating shown.
  p.pot = clamp(ratingFor(p) + (age < 24 ? r.int(2, 14) - (age - 18) : r.int(0, 3)), 30, 97);
  return p;
}

// Builds a full panel for a county from its estimated strength.
export function makeSquad(r, cty, rep) {
  const out = [];
  const mix = { ...CONFIG.lineMix };
  const lines = [];
  for (const l of CONFIG.lines) for (let i = 0; i < mix[l]; i++) lines.push(l);
  while (lines.length < CONFIG.squad.size) lines.push(r.pick(['HB', 'HF', 'MF', 'FB', 'FF']));
  const seen = {};
  lines.forEach(l => {
    // The first choice in each line is near the county's level; the rest of the panel sits a few points below.
    const depth = seen[l] = (seen[l] ?? -1) + 1;
    const target = rep - 4 + r.normal(0, 4) - depth * 2.5;
    const age = clamp(r.normal(26, 3.8), 18, 35);
    out.push(makePlayer(r, cty, l, target, age));
  });
  return out;
}

export function youth(r, cty, rep) {
  const line = r.pick(['GK', 'FB', 'HB', 'MF', 'HF', 'FF', 'HF', 'FF', 'HB']);
  return makePlayer(r, cty, line, rep - 16 + r.normal(0, 5), r.int(...CONFIG.dev.youthAge));
}

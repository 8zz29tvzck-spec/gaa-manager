// Player generation. Stage a uses generated (fictional) players for every county.
// Real panels will replace them county by county once each squad is verified online.
import { BORN } from './data/ages.js?v=20261224173726';
import { starLift } from './data/stars.js?v=20261224173726';
import { CONFIG } from './config.js?v=20261224173726';

export const ATTRS = ['kick', 'free', 'range', 'pass', 'catch', 'tackle', 'mark', 'pace', 'stamina', 'strength', 'vision', 'keep'];
export const HURLING_LABEL = {
  kick: 'Striking', free: 'Free taking', range: 'Long range', pass: 'Distribution', catch: 'Catching', tackle: 'Hooking and blocking',
  mark: 'Marking', pace: 'Pace', stamina: 'Stamina', strength: 'Strength', vision: 'Vision', keep: 'Goalkeeping',
};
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

// Invented people around the game: managers, chairs, reporters, selectors.
const FIRST_F = ['Aoife', 'Ciara', 'Niamh', 'Sinéad', 'Gráinne', 'Orla', 'Maeve', 'Róisín', 'Deirdre', 'Bríd', 'Siobhán', 'Emer', 'Clodagh', 'Nuala'];
const FIRST_M = ['Malachy', 'Fintan', 'Donncha', 'Eugene', 'Christy', 'Benny', 'Noel', 'Gerry', 'Mattie', 'Cormac', 'Fergus', 'Seamus', 'Dermot', 'Finbarr', 'Oliver', 'Pascal', 'Enda', 'Tom Joe', 'Vincent', 'Lorcan'];
const LAST_P = ['Tuohy', 'Garvey', 'Scanlon', 'McEntaggart', 'Loughnane-Reid', 'Prunty', 'Hanratty', 'Cawley', 'Mac Suibhne', 'Durkan', 'Rafter', 'Halpin', 'Lavelle', 'Cunnane', 'Tiernan', 'Mulqueen', 'Bannon', 'Shortall', 'Gilsenan', 'Coyne', 'Heffron', 'Tansey', 'McGoldrick', 'Rushe', 'Whelehan', 'Devaney', 'Nestor', 'Kinsella', 'Sweetman', 'Breen'];
export const personName = (r, g = 'M') => `${r.pick(g === 'F' ? FIRST_F : FIRST_M)} ${r.pick(LAST_P)}`;

let nextId = 1;
export const resetIds = (n = 1) => { nextId = n; };
export const getNextId = () => nextId;

const clamp = (v, lo = 1, hi = 99) => Math.max(lo, Math.min(hi, Math.round(v)));

// Tired legs: what a player's condition (40 to 100) does to everything he does. Fresh from 90 up; at 50 he is about 6% down.
export const legs = p => 1 - 0.0014 * Math.max(0, 90 - (p.cond ?? 100));

export function ratingFor(p, line = p.line) {
  const w = WEIGHTS[line]; let s = 0;
  for (const k in w) s += w[k] * p.a[k];
  return Math.round(s);
}

// target is the rating the player should land near in his own line.
export function makePlayer(r, cty, line, target, age) {
  const a = {};
  if (target > 84) target = 84 + (target - 84) * 0.5; // keep the very top of the scale for the very best
  const w = WEIGHTS[line];
  for (const k of ATTRS) {
    const key = w[k] || 0;
    // Attributes that matter in his line sit near the target; the rest sit lower.
    const base = key ? target + r.normal(2, 6) : target - 18 + r.normal(0, 10);
    a[k] = clamp(k === 'keep' && line !== 'GK' ? r.int(5, 25) : base);
  }
  if (line === 'GK') { a.kick = clamp(a.kick - 15); a.range = clamp(a.range - 10); }
  if (line === 'FF' || line === 'HF') a.free = clamp(a.free + r.normal(0, 10));
  // Nudge the key attributes so the rating lands on the target: the attribute mix varies, the overall level does not.
  for (let i = 0; i < 3; i++) {
    let s = 0; for (const k in w) s += w[k] * a[k];
    const d = target - s; if (Math.abs(d) < 0.5) break;
    for (const k in w) a[k] = clamp(a[k] + d);
  }
  const p = { id: nextId++, n: `${r.pick(FIRST)} ${r.pick(LAST)}`, cty, line, age, a, gen: true, pot: 0, cond: 100, inj: 0, form: 0, caps: 0, sc: { g: 0, p: 0, t: 0, apps: 0 } };
  // Youngsters carry room to grow; potential is hidden behind the rating shown.
  p.pot = clamp(ratingFor(p) + (age < 24 ? r.int(2, 14) - (age - 18) : r.int(0, 3)), 30, 97);
  return p;
}

// Builds a full panel for a county. Real players from the 2026 team lists come first (starters in their
// named positions, then the substitutes); the panel is topped up with generated players.
export function makeSquad(r, cty, rep, panel = null) {
  const out = [];
  const clampAge = a => clamp(a, 18, 35);
  const need = { ...CONFIG.lineMix };
  // pk records where a real player's position came from: n = named jersey, s = source description, e = game estimate.
  const add = (line, target, name, real, pk) => {
    const guess = clampAge(r.normal(26, 3.8)), born = real && CONFIG.sport !== 'hurling' && BORN[cty]?.[name], p = makePlayer(r, cty, line, target, born ? CONFIG.startYear - born : guess); // the age he turns this season
    if (name) p.n = name;
    if (name && panel && panel.clubs && panel.clubs[name]) p.club = panel.clubs[name];
    if (real) { p.real = true; p.pk = pk; delete p.gen; }
    need[line] = (need[line] || 0) - 1;
    out.push(p);
  };
  if (panel) {
    // A panel given without positions (xv empty) puts every player in a line by need; all are game estimates.
    panel.xv.forEach((n, i) => add(CONFIG.slots[i], rep - 3 + r.normal(0, 1.5) + starLift(cty, n, CONFIG.sport) + pressLift(panel, n), n, true, 'n'));
    // A full matchday list names the reserve keeper first (No. 16); a list of subs used does not.
    panel.subs.forEach((n, i) => {
      let line, pk = 'e';
      if (panel.pos && panel.pos[n]) { line = panel.pos[n]; pk = 's'; }
      else if (i === 0 && !panel.nogk && panel.subs.length >= 8 && panel.xv.length) { line = 'GK'; pk = 'n'; }
      else line = r.weighted(CONFIG.lines.filter(l => l !== 'GK').map(l => [l, Math.max(0.2, need[l])]));
      add(line, rep - (panel.xv.length ? 6 : 4) + r.normal(0, 2) + starLift(cty, n, CONFIG.sport) + pressLift(panel, n), n, true, pk);
    });
  }
  // A panel given without positions names no keeper, so two generated keepers are added.
  if (panel && !panel.xv.length) while (need.GK > 0) add('GK', rep - 8 + r.normal(0, 3), null, false);
  // Top up with generated players, filling the lines that are short first.
  while (out.length < CONFIG.squad.size) {
    const short = CONFIG.lines.filter(l => need[l] > 0);
    const line = short.length ? short[0] : r.pick(['HB', 'HF', 'MF', 'FB', 'FF']);
    const depth = out.filter(p => p.line === line).length;
    add(line, rep - (panel ? 10 : 4) + r.normal(0, 4) - depth * (panel ? 1 : 2.5), null, false);
  }
  return out;
}

// Press marks (out of 10, from match reports) nudge a real player's target by up to +4 or -3, and count for less with few games.
export function pressLift(panel, n) {
  const v = panel && panel.press && panel.press[n];
  if (!v) return 0;
  const [avg, k] = v; // k is games rated, with a 2025 mark counting half
  return Math.max(-3, Math.min(4, (avg - 6) * 1.5)) * Math.min(k, 3) / 3;
}

export function youth(r, cty, rep) {
  const line = r.pick(['GK', 'FB', 'HB', 'MF', 'HF', 'FF', 'HF', 'FF', 'HB']);
  return makePlayer(r, cty, line, rep - 16 + r.normal(0, 5), r.int(...CONFIG.dev.youthAge));
}

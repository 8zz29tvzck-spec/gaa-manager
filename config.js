// Every tunable number lives here.
// Real-world facts used below were checked online in December 2026; sources are listed in the README.

export const CONFIG = {
  version: 4,           // save format version (W.e); 2 = real panels, 3 = clubs, position source and a sport field, 4 = the universe (W.uni) and morale
  startYear: 2027,
  sport: 'football',    // set per save by applySport(): 'football' or 'hurling'

  squad: { size: 34, min: 30, starters: 15 },
  // 2027 league trials six substitutes (Central Council, Nov 2026); championship stays at five.
  subs: { league: 6, champ: 5 },

  // Lines of the field. The 15 run 1 (keeper) to 15 (full-forward line).
  lines: ['GK', 'FB', 'HB', 'MF', 'HF', 'FF'],
  slots: ['GK', 'FB', 'FB', 'FB', 'HB', 'HB', 'HB', 'MF', 'MF', 'HF', 'HF', 'HF', 'FF', 'FF', 'FF'],
  slotNames: ['Goalkeeper', 'Right corner-back', 'Full-back', 'Left corner-back', 'Right half-back', 'Centre half-back', 'Left half-back',
    'Midfield', 'Midfield', 'Right half-forward', 'Centre half-forward', 'Left half-forward', 'Right corner-forward', 'Full-forward', 'Left corner-forward'],
  lineMix: { GK: 2, FB: 6, HB: 6, MF: 4, HF: 7, FF: 7 }, // how many of each line a squad carries (adds to 32 + 2 utility)

  // Scoring (Gaelic football, permanent from 1 Jan 2026 after Special Congress, Oct 2025):
  // goal 3, point 1, two-pointer for a point scored from outside the 40m arc. The four-point goal is not trialled in 2027.
  score: { goal: 3, point: 1, two: 2 },

  match: {
    half: 35,          // minutes per half at senior inter-county level
    extra: 10,         // each half of extra time in knockout games
    secs: [30, 76],    // seconds a possession takes
    shotRate: 0.59,    // base chance a possession ends in a shot or a free
    freeShare: 0.27,   // share of scoring chances that come from frees
    goalTry: 0.089,     // share of shots from play that go for goal
    twoTry: 0.182,     // share of shots from play taken from outside the arc
    conv: { point: 0.66, two: 0.40, goal: 0.36, free: 0.80, freeTwo: 0.50 },
    farFree: 0.24,     // share of frees taken from outside the arc
    farPts: 2,         // what a far free is worth (two points in football)
    blackCard: 0.012,  // per possession; a black card is ten minutes in the sin bin
    qScale: 0.3,       // how much the rating gap counts (1 made favourites win 99% of games at a six-point gap)
  },

  // Rules by competition (rules.js). breach: metres out for a broken 4/3. pen / cards: how much likelier than the base rate. The trials are for the
  // 2027 league only (Ard Chomhairle, 21 Nov 2026). If Congress adopts one for the championship, move it from trial to base.
  rules: { base: { breach: 20, arcEnd: false, lineFoot: false, denial: 1, reds: 0.7 }, trial: { breach: 13, arcEnd: true, lineFoot: true, denial: 1.35, reds: 1.4 } },
  // Set pieces. The first group is how often, the second is the chance of scoring for a kicker of about 75. Game estimates, except as noted:
  // stops: the most times a match waits for you. Broken 4/3 frees: about 0.55 a game in 2026 (GAA Games Intelligence Unit); sendings-off 17 in the 2025 league and 4 in 99 championship games (Irish Examiner).
  setp: { stops: 6, tip: 0.17, tip2: 0.11, saveOut: 0.3, sideline: 0.026, breachRate: 0.0062, penalty: 0.05, denyBlack: 0.4, markRate: 0.05, koMark: 0.09, yellow: 0.034, straight: 0.0006, careful: 0.1,
    f45: 0.62, side: 0.36, arc: 0.51, blast: 0.2, blastOver: 0.3, mark: 0.9, markOn: 0.22, markOver: 0.28, pen: 0.76, short: { goal: 0.03, two: 0.1, one: 0.29 } },

  // Shared calendar. Week 1 is the weekend of Saturday 23 January 2027 (league round 1, confirmed fixtures).
  // Weeks match the GAA 2027 master fixtures schedule (Hogan Stand, Dec 2026): league finals 27-28 Mar, SFC R1 22-23 May,
  // R2 12-13 Jun, R3 19-20 Jun, QF 26-27 Jun, SF 10-11 Jul, final 25 Jul, Tailteann final 10 Jul.
  calendar: {
    start: [2027, 0, 23],
    league: [1, 2, 3, 5, 6, 8, 9],   // seven rounds
    leagueFinal: 10,
    provFinal: 16,                    // provincial rounds count back from the final week
    sfc: { R1: 18, R2: 21, R3: 22, QF: 23, SF: 25, F: 27 },
    tc: { R1: 17, R2: 18, R3: 20, PQ: 20, QF: 21, SF: 22, F: 25 },
    seasonEnd: 30,
  },

  // What makes careers differ. team/player: how far ratings move at the start. pot: spread of hidden potential.
  // season: hidden season-long lift or drag for each rival county, as a share of ability.
  universe: {
    modes: {
      real: { label: 'True to life', text: 'Ratings as listed. Hidden potential and what happens next are not.', team: 0, player: 0, pot: 3, season: 0.008 },
      open: { label: 'Unpredictable', text: 'Everyone drifts a little. Some good sides stall and some outsiders click.', team: 1.3, player: 1.5, pot: 5, season: 0.016 },
      wild: { label: 'Anything goes', text: 'Real names, shuffled form. Nobody knows who is good this year.', team: 4.5, player: 3.5, pot: 8, season: 0.022 },
    },
    breakout: { up: 0.035, down: 0.06, size: [2, 6] }, // yearly chance a player comes back much better (27 and under) or worse (30 and over)
    storyChance: 0.42, maxStories: 2, storyDue: 2,      // weekly chance of a new storyline, how many run at once, weeks to answer
  },
  // sack: confidence at which the board lets you go at the end of a season. review: the talk after the league. place: what each
  // place above or below expectations is worth. worry: below this you have to answer them. broke: extra cost for each promise broken in a row.
  board: { start: 55, sack: 30, review: { place: 3, max: 12, worry: 52, patience: 6 }, broke: 5 },

  dev: { peak: [25, 30], youthAge: [18, 20], retire: 34 },
  injury: { perMatch: 0.035, weeks: [1, 6] },
};

export const COMP = {
  NFL: 'Allianz League', PROV: 'Provincial', SFC: 'All-Ireland SFC', TC: 'Tailteann Cup',
};
export const PROVINCES = ['Munster', 'Leinster', 'Ulster', 'Connacht'];

// Hurling replaces these parts of CONFIG, COMP and PROVINCES when a hurling save is loaded.
// Scoring: goal 3, point 1; no two-pointer in hurling (the hurling advisory group recommended no experimental rules for 2027,
// Irish Times, 16 Nov 2026). Subs: five. Calendar from the GAA 2027 master fixtures (Hogan Stand, Dec 2026):
// league rounds 24 Jan to 7 Mar, 1A/1B finals 3-4 Apr; Joe McDonagh R1 10-11 Apr to final 6 Jun with a semi-final on 22-23 May;
// Munster and Leinster round robins 17-18 Apr to 22-23 May, finals 5-6 Jun; All-Ireland QF 19-20 Jun, SF 3-4 Jul, final 18 Jul.
const SPORTS = {
  football: { comp: { ...COMP }, provinces: PROVINCES.slice() },
  hurling: {
    subs: { league: 5, champ: 5 },
    score: { goal: 3, point: 1, two: 1 },
    match: { secs: [22, 52], qScale: 0.4, shotRate: 0.66, freeShare: 0.30, goalTry: 0.105, twoTry: 0, farFree: 0.3, farPts: 1,
      conv: { point: 0.6, two: 0.6, goal: 0.40, free: 0.88, freeTwo: 0.62 }, blackCard: 0.003 },
    calendar: { league: [1, 2, 3, 4, 5, 6, 7], leagueFinal: 11, prov: [13, 14, 16, 17, 18], provFinal: 20,
      jmd: [12, 13, 14, 16, 17], jmdSF: 18, jmdF: 20, shc: { QF: 22, SF: 24, F: 26 } },
    comp: { NFL: 'Allianz Hurling League', PROV: 'Provincial', SFC: 'All-Ireland SHC', TC: 'Joe McDonagh Cup' },
    provinces: ['Munster', 'Leinster'],
  },
};
const BASE = JSON.parse(JSON.stringify({ subs: CONFIG.subs, score: CONFIG.score, match: CONFIG.match, calendar: CONFIG.calendar }));
export function applySport(sport = 'football') {
  const S = SPORTS[sport] || SPORTS.football;
  CONFIG.sport = SPORTS[sport] ? sport : 'football';
  for (const k of ['subs', 'score', 'match', 'calendar']) {
    const merged = { ...JSON.parse(JSON.stringify(BASE[k])), ...(S[k] || {}) };
    for (const key of Object.keys(CONFIG[k])) delete CONFIG[k][key];
    Object.assign(CONFIG[k], merged);
  }
  for (const key of Object.keys(COMP)) delete COMP[key];
  Object.assign(COMP, SPORTS.football.comp, S.comp || {});
  PROVINCES.length = 0; PROVINCES.push(...(S.provinces || SPORTS.football.provinces));
}

export const STAGE = {
  R1: 'Round 1', R2: 'Round 2', R3: 'Round 3', R4: 'Round 4', R5: 'Round 5', R6: 'Round 6', R7: 'Round 7', R2A: 'Round 2A', R2B: 'Round 2B', PQ: 'Preliminary quarter-final',
  QF: 'Quarter-final', SF: 'Semi-final', F: 'Final', PR: 'Preliminary round',
};

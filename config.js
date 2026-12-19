// Every tunable number lives here.
// Real-world facts used below were checked online in December 2026; sources are listed in the README.

export const CONFIG = {
  version: 2,           // save format version (W.e); 2 = real panels (players carry real or gen)
  startYear: 2027,
  sport: 'football',    // stage a covers Gaelic football; hurling follows in a later stage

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
    shotRate: 0.62,    // base chance a possession ends in a shot or a free
    freeShare: 0.27,   // share of scoring chances that come from frees
    goalTry: 0.125,     // share of shots from play that go for goal
    twoTry: 0.2,      // share of shots from play taken from outside the arc
    conv: { point: 0.66, two: 0.40, goal: 0.36, free: 0.80, freeTwo: 0.50 },
    blackCard: 0.012,  // per possession; a black card is ten minutes in the sin bin
    repSwing: 0.0,
  },

  // Shared calendar. Week 1 is the weekend of Saturday 23 January 2027 (league round 1, confirmed fixtures).
  // Later weeks follow the 2026 master fixture pattern moved to 2027; they are estimates until the GAA publishes 2027 dates.
  calendar: {
    start: [2027, 0, 23],
    league: [1, 2, 3, 5, 6, 8, 9],   // seven rounds
    leagueFinal: 10,
    provFinal: 16,                    // provincial rounds count back from the final week
    sfc: { R1: 18, R2: 21, R3: 22, QF: 23, SF: 25, F: 27 },
    tc: { R1: 17, R2: 18, R3: 20, PQ: 20, QF: 21, SF: 22, F: 25 },
    seasonEnd: 30,
  },

  dev: { peak: [25, 30], youthAge: [18, 20], retire: 34 },
  injury: { perMatch: 0.035, weeks: [1, 6] },
};

export const COMP = {
  NFL: 'Allianz League', PROV: 'Provincial', SFC: 'All-Ireland SFC', TC: 'Tailteann Cup',
};
export const PROVINCES = ['Munster', 'Leinster', 'Ulster', 'Connacht'];

export const STAGE = {
  R1: 'Round 1', R2: 'Round 2', R3: 'Round 3', R2A: 'Round 2A', R2B: 'Round 2B', PQ: 'Preliminary quarter-final',
  QF: 'Quarter-final', SF: 'Semi-final', F: 'Final', PR: 'Preliminary round',
};

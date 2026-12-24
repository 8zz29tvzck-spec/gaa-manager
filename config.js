// Every tunable number lives here.
// Real-world facts used below were checked online in December 2026; sources are listed in the README.

export const CONFIG = {
  guide: { first: 1, gap: 3, patience: 3 }, // weeks before the first hint, weeks between hints, and how many you can pass over before they get rarer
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
    other: 0.38,       // share of frees that suit the second man's foot (keeps the top scorer near a third of his side's total, as in 2025)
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

  // The sideline (bench.js). shouts and plays are per half; mins: how long a shout lasts; again: what a repeat is worth; tire: extra minutes in the legs.
  // rival: chance per possession that a side with no manager watching gives one. fx: good grows with how well it suits the moment, cost never changes;
  // shot, conv and pick are yours, the ones ending in E are theirs. early: set pieces may use this many of a match's stops before the 50th minute.
  bench: {
    shouts: 2, plays: 2, mins: 9, again: [1, 0.6, 0.35], tire: 2.5, rival: 0.03, early: 2, sets: 4,
    fx: { settle: { good: { conv: 1.13 }, cost: { shot: 0.95 } }, fast: { good: { shot: 1.15 }, cost: { conv: 0.95 } }, feed: { good: {}, cost: {} },
      tight: { good: { shotE: 0.86 }, cost: { freeE: 1.12, black: 1.6 } }, mind: { good: { goalE: 0.5, shotE: 0.95 }, cost: { convE: 1.04 } }, lift: { good: { shot: 1.07, shotE: 0.94 }, cost: {} } },
    feed: { pick: 3.2, edge: [1.12, 3], read: 0.9 }, // how much more ball he sees, his first few shots, and after they have worked it out
    late: { one: 0.72, two: 0.42, goal: 0.21, over: 0.22, keep: 0.86, secs: 110 },
  },

  // Targets (targets.js), by tier: safe, solid, bold. band: how likely each should be; wide: what the longer ones may be; big: how much more those count.
  // model: points a rating point is worth, home advantage, and the spread, fitted to 4,800 simulated games. summer: chance of at least 1, 2, 3... championship wins by rating rank (24 worlds).
  targets: { up: [1, 2, 4], down: [3, 2, 1], xp: [12, 25, 60], band: [[0.68, 0.9], [0.4, 0.62], [0.12, 0.34]], wide: [[0.64, 0.97], [0.36, 0.7], [0.04, 0.38]], big: 2,
    model: { slope: 0.93, home: 1.2, sd: 8.5, points: 22.4, spread: 6.2, goals: 1.47, two: 2.6 },
    summer: [[2, [1, 0.98, 0.98, 0.94, 0.79, 0.57, 0.28]], [4, [0.97, 0.9, 0.76, 0.6, 0.39, 0.27, 0.16]], [8, [0.96, 0.79, 0.58, 0.43, 0.22, 0.1, 0.02]], [12, [0.93, 0.78, 0.61, 0.41, 0.26, 0.14, 0.03]], [16, [0.95, 0.75, 0.53, 0.35, 0.17, 0.04, 0.02]],
      [20, [0.89, 0.67, 0.41, 0.18, 0.09]], [24, [0.85, 0.61, 0.23, 0.09]], [28, [0.79, 0.48, 0.2, 0.09]], [33, [0.43, 0.15, 0.04]]] },
  // Your own growth (coach.js). level: experience for the first level, and how much more each one takes after it. credit: most a career from before this gets.
  coach: { level: [100, 35], credit: 300, xp: { win: 18, draw: 10, loss: 6, upset: 14, ko: 12, title: 60, honour: 30 },
    skill: { quick: 0.25, speech: 0.5, voice: 3, fresh: 2, heal: 0.12, youth: 0.25, late: 0.25, calm: 0.3, loyal: 3, trust: 0.3, draw: 4, board: 0.2, fans: 0.3, eve: 1, goal: 0.25 } },
  // All-Stars (awards.js). par: the mark that earns nothing in the race; the rest is how much a game counts next to a provincial or group game.
  awards: { par: 6.3, league: 0.35, div: [1, 0.75, 0.5, 0.35], tier2: 0.4, ko: 1.5, final: 2, young: 21 },
  // The record book (records.js). near: how close a mark must be to get a mention; caps and tally: milestones under you; great: games for a send-off; keep: past players remembered.
  records: { near: 12, caps: [25, 50, 75, 100, 150], tally: [50, 100, 200, 300, 400], great: 40, keep: 80 },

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

  // A player's own career (pro*.js). Attributes run 1 to 99. All game estimates.
  pro: {
    ceil: { key: 77, near: 68, far: 56 }, gene: 0.62, luck: 2.2, home: 0.13, // natural ceilings before parents: skills your line lives on, uses, and hardly needs; home: how much a strong football county lifts them
    gap: { key: 25, near: 21, far: 15 }, homeAt: 0.3, // how far below them a 16-year-old starts, and how much of that a strong county makes up
    grow: [[16, 0.17], [20, 0.18], [23, 0.15], [26, 0.09], [30, 0.03]], focus: 1.9, rest: 0.72, // share of the gap closed in a year, for what you work on and for the rest
    fade: { from: 30, pace: 1.5, stamina: 1.2, rest: 0.55 }, // points a year lost from the ceiling, growing each year
    base: { a: 0.6, d: 0.6, k: 0.55, x: 0.62 }, slope: 0.0115, gain: { goal: 0.45, gassist: 0.45, pen: 0.6, two: 0.7 }, shot: { point: 0, two: 14, goal: 19, put: -9 }, kind: { goal: 9, gassist: 18, break: 6, pen: 5, passist: 4 }, // gain: a big score depends less on skill, or the best players would only ever go for goal; chance of a decision for a player level with the opposition, what each point is worth, and how hard each kind of shot is
    dist: { point: [20, 0.95], two: [41, 1.7], goal: [8, 0.9] }, angle: 9, // metres where a shot starts to get harder, and how much a metre costs; the same for a tight angle
    follow: 4, moments: { start: 3, extra: 0.5, bench: 2 }, // longest run of decisions, and how many come up in a game
    // read: how much better and worse the look of a moment makes two of its choices
    // call: how far past the last man on the county panel you must be to be called up, and more when you are very young; how far below him you can slip; how close earns a trial; the week you are warned
    call: { up: 0.5, young: { 18: 6, 19: 4, 20: 2 }, keep: 1.5, trial: 3, warn: 34 },
    hot: { up: 0.02, down: 0.015, max: 3 }, read: { up: 0.15, down: 0.13 }, lift: 0.24, sig: { add: 0.2, max: 2 }, combo: 2, slots: [25, 70, 140],
    marked: 0.03, trust: 0.07, wear: 3.4, mend: [0.45, 0.2], event: 0.36, // marked: each score you have had; trust: selection points per point of the manager's trust; event: chance of a life choice each week; kind: extra difficulty of results that are worth a lot; mend: what the body gets back in a week, and more for the young
    xp: { game: 11, rate: 5, best: 9, big: 7, title: 40, star: 60, goal: [20, 45, 80] }, rival: { game: 20, season: 50, least: 6 },
    legacy: { sfc: 70, prov: 18, tc: 20, nfl: 12, aicl: 36, pclub: 14, club: 11, u20: 12, minor: 9, sig: 12, school: 4, pu20: 5, pminor: 4, star: 32, foty: 60, cap: 1.2, league: 0.5, clubg: 0.25, pts: 0.05, captain: 15 },
    tiers: [[0, 'Junior B legend'], [40, 'Club stalwart'], [110, 'County footballer'], [200, 'County regular'], [300, 'County great'], [430, 'Star of your generation'], [600, 'Hall of fame'], [850, 'Team of the century']],
  },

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

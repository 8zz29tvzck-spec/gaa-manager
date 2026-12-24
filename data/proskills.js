// Be a player: archetypes, abilities that combine, and the moves you can make. Words and numbers only; the rules are in pro.js.
// What an ability can do (all optional). Odds are shares: 0.05 is five in a hundred.
// odds: [[skills], bonus] when a choice tests one of them. on: { a, d, k, x, late } bonus by kind of moment (attack, defence, kick-out, off the ball).
// kind: bonus by what success brings. time: { first, last, big, away, wet, under, bench } bonus by kind of game. chain: when one choice leads to another.
// bounce: after a mistake. roll: a run of good choices counts more. sig: signature plays a game. more: extra moments.
// grow: training speed. wear: match wear on the body. sel: rating points when a side is picked. st: feelings a week. won: feelings after a win. xp: experience.

// Three for each line of the field: [id, name, line, ceilings moved, signature { n, x, e }]
export const ARCH = {
  GK: [
    ['stopper', 'The shot-stopper', 'Forwards start aiming for the corners, and then for the stand.', { keep: 5, catch: 2, pass: -3 }, { n: 'Big hand', x: 'Better odds in every defending moment', e: { on: { d: 0.06 } } }],
    ['launcher', 'The kick-out king', 'Can land it on a beer mat from sixty metres.', { pass: 6, vision: 3, keep: -2 }, { n: 'On a beer mat', x: 'Better odds on every kick-out', e: { on: { k: 0.08 } } }],
    ['fly', 'The fly-goalkeeper', 'Spends half the game in the wrong half of the pitch.', { range: 8, free: 5, pace: 4, keep: -3 }, { n: 'Sixteenth man', x: 'Better odds going forward, and with long kicks', e: { on: { a: 0.04 }, odds: [['range', 'free'], 0.06] } }]],
  FB: [
    ['shadow', 'The shadow', 'Their best forward sees more of you than of the ball.', { mark: 5, pace: 3, kick: -4 }, { n: 'Second skin', x: 'Better odds in every defending moment', e: { on: { d: 0.06 } } }],
    ['rock', 'The rock', 'High ball, low ball, elbow. All dealt with.', { strength: 4, catch: 5, pace: -3 }, { n: 'Edge of the square', x: 'Better odds with catching and strength', e: { odds: [['catch', 'strength'], 0.07] } }],
    ['raider', 'The raiding corner-back', 'Your marker has to mark you, and hates it.', { pace: 4, pass: 3, kick: 5, mark: -3 }, { n: 'Overlap', x: 'Better odds going forward', e: { on: { a: 0.06 } } }]],
  HB: [
    ['engine', 'The engine', 'Still running when the lights go off.', { stamina: 5, pace: 3, range: -3 }, { n: 'Second wind', x: 'A third less wear on the body, and better odds in the last quarter', e: { wear: 0.67, time: { last: 0.04 } } }],
    ['sweeper', 'The sweeper', 'Reads the play like a bus timetable.', { vision: 5, tackle: 3, pace: -2 }, { n: 'Already there', x: 'Better odds of winning the ball back', e: { kind: { won: 0.07 } } }],
    ['bomber', 'The half-back who scores', 'Comes from deep and arrives on time.', { kick: 6, range: 5, mark: -3 }, { n: 'Late arrival', x: 'Better odds on points and two-pointers', e: { kind: { point: 0.05, two: 0.05 } } }]],
  MF: [
    ['fielder', 'The fielder', 'Goes up. Comes down with the ball. Repeat.', { catch: 6, strength: 2, pace: -3 }, { n: 'Clean catch', x: 'Better odds on kick-outs and in the air', e: { on: { k: 0.05 }, odds: [['catch'], 0.05] } }],
    ['boxer', 'The box-to-box midfielder', 'Turns up in both squares in the same minute.', { stamina: 5, tackle: 3, range: -2 }, { n: 'Everywhere', x: 'One more big moment in every game', e: { more: 1 } }],
    ['conductor', 'The conductor', 'Everything goes through you, and comes out better.', { pass: 5, vision: 4, tackle: -3 }, { n: 'Tempo', x: 'Better odds of setting up scores', e: { kind: { gassist: 0.07, passist: 0.07 } } }]],
  HF: [
    ['arc', 'The arc sniper', 'Forty metres out is a nice range to be at.', { range: 7, kick: 2, stamina: -3 }, { n: 'Outside the arc', x: 'Better odds on two-pointers', e: { kind: { two: 0.08 } } }],
    ['worker', 'The hard-working half-forward', 'Wins eleven dirty balls and nobody mentions it but the manager.', { stamina: 4, tackle: 6, kick: -2 }, { n: 'Dirty ball', x: 'Better odds on breaking ball and tackles, and the manager notices', e: { odds: [['tackle', 'stamina'], 0.05], sel: 0.8 } }],
    ['playmaker', 'The playmaker', 'Sees the run before the runner does.', { vision: 6, pass: 4, tackle: -4 }, { n: 'Third eye', x: 'Better odds of setting up scores', e: { kind: { gassist: 0.08, passist: 0.06 } } }]],
  FF: [
    ['poacher', 'The poacher', 'Seven quiet minutes, then the net is shaking.', { kick: 4, pace: 4, free: -4 }, { n: 'Far corner', x: 'Better odds on goals', e: { kind: { goal: 0.07 } } }],
    ['target', 'The target man', 'Kick it in and see what happens. You happen.', { catch: 8, strength: 5, pace: -3 }, { n: 'Under it', x: 'Better odds with catching and strength', e: { odds: [['catch', 'strength'], 0.07] } }],
    ['freetaker', 'The free-taker', 'Three steps back, two to the side, and over it goes.', { free: 7, range: 3, strength: -3 }, { n: 'Same routine', x: 'Much better odds on placed balls', e: { odds: [['free'], 0.09] } }]],
};

// [id, name, group, cost, what it does, skills needed, effects]
export const ABIL = [
  ['ice', 'Ice in the veins', 'Shooting', 3, 'Better odds late in tight games', {}, { on: { late: 0.07 } }],
  ['net', 'Eye for goal', 'Shooting', 3, 'Better odds on goals', { kick: 62 }, { kind: { goal: 0.06 } }],
  ['boot', 'Long boot', 'Shooting', 3, 'Better odds on two-pointers', { range: 62 }, { kind: { two: 0.06 } }],
  ['routine', 'The routine', 'Shooting', 2, 'Better odds on placed balls', { free: 58 }, { odds: [['free'], 0.06] }],
  ['offside', 'Both feet', 'Shooting', 2, 'Better odds on points from play', { kick: 58 }, { kind: { point: 0.05 } }],
  ['eyes', 'Head up', 'On the ball', 2, 'Better odds of setting up a score', { vision: 58 }, { kind: { passist: 0.05, gassist: 0.05 } }],
  ['dummy', 'The dummy solo', 'On the ball', 2, 'Better odds using pace', { pace: 60 }, { odds: [['pace'], 0.05] }],
  ['pass', 'Kick-pass off either foot', 'On the ball', 2, 'Better odds using kick-passing', { pass: 60 }, { odds: [['pass'], 0.05] }],
  ['chain', 'Support runner', 'On the ball', 2, 'Better odds when one choice leads to another', {}, { chain: 0.06 }],
  ['tap', 'Quick thinking', 'On the ball', 1, 'Better odds off the ball: talking, resting, deciding', {}, { on: { x: 0.07 } }],
  ['spring', 'Spring in the legs', 'In the air', 3, 'Better odds using high fielding', { catch: 60 }, { odds: [['catch'], 0.06] }],
  ['break', 'Breaking ball', 'In the air', 2, 'Better odds on kick-outs', {}, { on: { k: 0.05 } }],
  ['frame', 'Low centre of gravity', 'In the air', 2, 'Better odds using strength', { strength: 60 }, { odds: [['strength'], 0.05] }],
  ['hand', 'The near hand', 'Defending', 3, 'Better odds of winning the ball back', { tackle: 60 }, { kind: { won: 0.06 } }],
  ['glue', 'Tight marker', 'Defending', 2, 'Better odds using marking', { mark: 60 }, { odds: [['mark'], 0.05] }],
  ['block', 'The full-length block', 'Defending', 3, 'Better odds in every defending moment', { tackle: 64 }, { on: { d: 0.05 } }],
  ['reflex', 'Quick hands', 'Defending', 2, 'Better odds using goalkeeping', { keep: 60 }, { odds: [['keep'], 0.05] }],
  ['mudlark', 'Mudlark', 'Big days', 1, 'Better odds on a wet day', {}, { time: { wet: 0.08 } }],
  ['fast', 'Fast starter', 'Big days', 2, 'Better odds in the first quarter', {}, { time: { first: 0.06 } }],
  ['finish', 'Finishing strong', 'Big days', 2, 'Better odds in the last quarter', { stamina: 60 }, { time: { last: 0.06 } }],
  ['croker', 'Made for Croke Park', 'Big days', 3, 'Better odds in knockout games', {}, { time: { big: 0.05 } }],
  ['road', 'Hostile territory', 'Big days', 1, 'Better odds away from home', {}, { time: { away: 0.05 } }],
  ['dog', 'Underdog', 'Big days', 2, 'Better odds against stronger teams', {}, { time: { under: 0.05 } }],
  ['impact', 'Impact sub', 'Big days', 1, 'Much better odds when you come off the bench', {}, { time: { bench: 0.09 } }],
  ['short', 'Short memory', 'Head', 2, 'No penalty after a mistake, and a small lift', {}, { bounce: 0.03 }],
  ['roll', 'On a roll', 'Head', 3, 'A run of good choices counts half as much again', {}, { roll: 0.5 }],
  ['sig', 'Party piece', 'Head', 3, 'One signature play a game: a big lift on one choice', {}, { sig: 1 }],
  ['voice', 'The voice', 'Head', 2, 'The dressing room likes you more every week', {}, { st: { club: 0.4, mgr: 0.3 } }],
  ['sponge', 'Student of the game', 'Life', 3, 'Improve a fifth faster', {}, { grow: 1.2 }],
  ['tough', 'Hard to hurt', 'Life', 3, 'A third less wear on the body', {}, { wear: 0.67 }],
  ['juggle', 'The juggler', 'Life', 2, 'Work and home both suffer less in the season', {}, { st: { work: 0.5, fam: 0.5 } }],
  ['xp', 'Notebook', 'Life', 2, 'A quarter more experience from every game', {}, { xp: 1.25 }],
];

// Two abilities become one, in one slot. [id, name, a, b, what it adds, extra effects]
export const COMBOS = [
  ['matchwinner', 'Matchwinner', 'ice', 'boot', 'And better odds on two-pointers late on', { on: { late: 0.05 } }],
  ['assassin', 'The assassin', 'net', 'dummy', 'And goals become a little likelier again', { kind: { goal: 0.04 } }],
  ['metronome', 'The metronome', 'routine', 'ice', 'And one signature play a game', { sig: 1 }],
  ['ambi', 'Impossible to show', 'offside', 'dummy', 'And better odds on points', { kind: { point: 0.04 } }],
  ['quarter', 'Quarterback', 'eyes', 'pass', 'And better odds of setting up goals', { kind: { gassist: 0.05 } }],
  ['relay', 'Give and go', 'chain', 'eyes', 'And longer plays go better still', { chain: 0.04 }],
  ['skyscraper', 'Skyscraper', 'spring', 'break', 'And better odds on kick-outs', { on: { k: 0.05 } }],
  ['minder', 'The minder', 'glue', 'hand', 'And better odds of winning it back', { kind: { won: 0.04 } }],
  ['wall', 'The wall', 'block', 'frame', 'And less wear on the body', { wear: 0.8 }],
  ['cat', 'The cat', 'reflex', 'ice', 'And better odds in every defending moment', { on: { d: 0.04 } }],
  ['september', 'Big-game player', 'croker', 'ice', 'And better odds in knockout games', { time: { big: 0.04 } }],
  ['giantkiller', 'Giant-killer', 'dog', 'road', 'And better odds against stronger teams', { time: { under: 0.04 } }],
  ['allweather', 'All-weather', 'mudlark', 'tough', 'And a little faster in training', { grow: 1.08 }],
  ['snowball', 'Snowball', 'roll', 'fast', 'And one more big moment in every game', { more: 1 }],
  ['rebound', 'The rebound', 'short', 'finish', 'And a bigger lift after a mistake', { bounce: 0.05 }],
  ['showman', 'Showman', 'sig', 'offside', 'And a second signature play', { sig: 1 }],
  ['leader', 'Born leader', 'voice', 'tap', 'And selectors rate you higher', { sel: 1 }],
  ['professor', 'The professor', 'sponge', 'xp', 'And a little faster again', { grow: 1.1 }],
  ['balance', 'The balancing act', 'juggle', 'tough', 'And home stays happier', { st: { fam: 0.4 } }],
];

// Moves you make yourself, one a week. off(c): null leaves it out, a string says what stops you, '' means go. cool: weeks before the next time.
export const MOVES = [
  { id: 'm_ask', g: 'Football', n: 'Ask the manager where you stand', d: 'An honest answer, whatever it is', cool: 10, off: c => (c.panel ? '' : null), t: 'A word with the manager', x: 'You catch {k} by the ball bag after training. There are about forty seconds in it.', ch: [
    ['Ask what you need to work on', { mgr: 3, do: ['advice'] }, '{k} likes the question.'],
    ['Ask for a start', { p: 0.5, mgr: 2, do: ['chance'], bad: { mgr: -4 } }, '"All right. You will get your chance. Do not make a fool of me."', '"I pick the team." The conversation is over.'],
    ['Say you are happy to wait', { mgr: 2, club: 1 }, 'It is noticed. It always is.']] },
  { id: 'm_extra', g: 'Football', n: 'A week on one skill', d: 'Pick one thing and hammer it', cool: 6, off: c => (c.inj ? 'Not while you are injured' : ''), t: 'One thing at a time', x: 'A bag of balls, an empty pitch, and somebody\'s dog. What do you work on?', build: 'session', ch: [] },
  { id: 'm_line', g: 'Football', n: 'Learn another line', d: 'Ten weeks of being bad at something', cool: 40, off: c => (c.learn ? 'You are learning one already' : ''), t: 'A new position', x: '{k} would try you somewhere else, if you put in the work first.', build: 'lines', ch: [] },
  { id: 'm_main', g: 'Football', n: 'Change your main position', d: 'Play a line you have already learned', cool: 26, off: c => (c.lines > 1 ? '' : null), t: 'A change of number', x: 'You could wear a different number on your back from now on.', build: 'main', ch: [] },
  { id: 'm_club', g: 'Club', n: 'Train with the club', d: 'Give up a free night for the parish', cool: 5, off: c => (c.panel ? '' : null), t: 'A Tuesday with the club', x: 'You have not been to club training in weeks. Somebody has put a different man on your peg.', ch: [
    ['Go down and do the whole session', { club: 7, cond: -8, mgr: -1 }, 'The young lads could not believe it. Neither could your legs.'],
    ['Go down and stand on the line', { club: 3 }, 'You hold cones. It still counts.'],
    ['Take the under-12s instead', { club: 5, fam: 1, name: 1 }, 'Thirty children, one ball, no plan. The best hour of your month.']] },
  { id: 'm_captain', g: 'Club', n: 'Put your name forward as club captain', d: 'First in, last out, and all the phone calls', cool: 52, off: c => (c.clubcap ? null : c.cg < 12 ? 'Play 12 club games first' : c.st.club < 60 ? 'The club has to be closer to you first' : ''), t: 'Club captain', x: 'The job is going. Nobody has said they want it, which is how everybody wants it.', ch: [
    ['Say you would do it', { p: 0.65, club: 5, flag: 'clubcap', log: 'Named club captain.', bad: { club: 1 } }, 'A show of hands. You are captain.', 'They go for someone older. You get a nod and a "next year".'],
    ['Leave it', { none: 1 }, '']] },
  { id: 'm_day', g: 'Life', n: 'Take a full day off', d: 'No football, no phone', cool: 4, off: () => '', t: 'A day off', x: 'One whole day with nothing in it. What do you do with it?', ch: [
    ['Bring {mum} out for lunch', { fam: 7 }, 'You eat well, and hear who is dead and who is getting married.'],
    ['Catch up on work', { work: 7 }, 'It is not much of a day off, but Monday will be kinder.'],
    ['Sleep until noon and then some', { body: 6, cond: 6 }, 'You had forgotten what mornings were for.']] },
  { id: 'm_job', g: 'Life', n: 'Look for a different job', d: 'Hours, travel and football rarely agree', cool: 26, off: c => (c.life === 'work' || c.life === 'trade' ? '' : null), t: 'A change of job', x: 'You have an evening, a laptop and a CV that is half about football.', build: 'jobs', ch: [] },
  { id: 'm_boss', g: 'Life', n: 'Ask for time off in the summer', d: 'Championship weeks are hard to explain to some people', cool: 30, off: c => (c.life === 'work' || c.life === 'trade' ? '' : null), t: 'A word with the boss', x: 'You have the fixtures printed out. That was probably a mistake.', ch: [
    ['Offer to make up the hours', { p: 0.75, work: 5, body: 3, bad: { work: -2 } }, 'A deal is done, and you both keep to it.', 'It is a no, and now they know when you are busy.'],
    ['Offer match tickets', { p: 0.6, work: 7, fam: -1, bad: { work: -5 } }, 'It turns out the boss\'s mother is a savage supporter.', 'The boss follows rugby.']] },
  { id: 'm_abroad', g: 'Life', n: 'Go abroad for a year', d: 'Miss a season and see something else', cool: 200, off: c => (c.age < 19 ? null : c.wk > 3 && c.wk < 40 ? 'Between seasons only' : c.abroad ? 'You have done it once' : ''), t: 'A year away', x: 'There is a room going in a house with four people from home. The flight is one click away.', ch: [
    ['Sydney', { do: ['abroad', 'Sydney'], fam: -10, body: 25, mgr: -12 }, 'You tell {k} by phone. There is a long silence, and then "mind yourself".'],
    ['Boston', { do: ['abroad', 'Boston'], fam: -8, body: 18, mgr: -10 }, 'There is football there every Sunday, and heat you were not told about.'],
    ['Stay at home', { none: 1 }, '']] },
  { id: 'm_quit', g: 'County', n: 'Step away from the county panel', d: 'Club football only, until you ask back in', cool: 20, off: c => (c.panel && c.sg > 0 ? '' : null), t: 'Stepping away', x: 'Four nights a week for years. It would be a relief, and it would be very quiet.', ch: [
    ['Tell {k} you are finished for now', { do: ['quit'], fam: 12, work: 10, body: 15, club: 8 }, 'It takes three minutes. You sit in the car for twenty.'],
    ['Not yet', { none: 1 }, '']] },
  { id: 'm_back', g: 'County', n: 'Ask back on to the county panel', d: 'If you still have it, and if they still want it', cool: 10, off: c => (c.away ? '' : null), t: 'Ringing the manager', x: 'You have the number on the screen. You have had it on the screen for ten minutes.', ch: [
    ['Ring', { do: ['return'], fam: -4 }, 'You say it badly, but you say it.'],
    ['Put the phone away', { none: 1 }, '']] },
];

// Be a player: parents, childhood, and the choices that come with an amateur's life. Words and numbers only; the rules are in pro.js.

// ---------- parents ----------
// [job, line, what the child's ceiling gains (attribute points, before CONFIG.pro.gene), [cm, kg] against the usual build, what they are like at home]
export const PARENTS = {
  corner: ['Former county corner-back', 'Eleven seasons, one point, and the point is brought up every Christmas.', { mark: 8, tackle: 6, kick: -4 }, [0, 2], 'famous'],
  medal: ['All-Ireland medal winner', 'The medal is in a drawer. Everybody knows which drawer.', { kick: 5, vision: 5, catch: 4, stamina: -3 }, [2, 1], 'famous'],
  midfield: ['Club midfielder for twenty years', 'Caught everything, and played in the same boots.', { catch: 9, strength: 4, pace: -4 }, [6, 4], 'coach'],
  free: ['The parish free-taker', 'Kicked them in the field until the cows moved out of the way.', { free: 10, range: 4, tackle: -4 }, [0, 0], 'coach'],
  sprinter: ['Community Games sprint champion', 'Mosney, 1989. Still has the T-shirt.', { pace: 10, stamina: -4 }, [1, -2], 'pushy'],
  runner: ['Mountain runner', 'Goes up Croagh Patrick for the good of it.', { stamina: 10, strength: -4 }, [0, -6], 'pushy'],
  camogie: ['Camogie player', 'Never pulled out of a ball, or an argument.', { tackle: 8, catch: 4, range: -3 }, [0, 0], 'coach'],
  ladies: ['Ladies\' football All-Star', 'Better than your father ever was, as she often mentions.', { kick: 7, pass: 5, strength: -3 }, [2, 0], 'famous'],
  basketball: ['Basketball international', 'Ducks under every door in the house.', { catch: 8, vision: 4, tackle: -4 }, [8, 4], 'steady'],
  soccer: ['League of Ireland winger', 'Thirty-one games, four goals, one very long bus journey.', { pace: 5, kick: 5, catch: -4 }, [0, -1], 'away'],
  keeper: ['Soccer goalkeeper', 'Hands like shovels, and a voice to match.', { keep: 9, catch: 5, stamina: -3 }, [5, 3], 'steady'],
  boxer: ['National boxing champion', 'Quiet at home. Not in the ring.', { strength: 7, tackle: 5, pass: -3 }, [-1, 3], 'steady'],
  dancer: ['Irish dancing teacher', 'You had quick feet before you had shoes.', { pace: 6, stamina: 4, strength: -4 }, [-2, -4], 'pushy'],
  farmer: ['Dairy farmer', 'Up at six. Every day. Including Christmas.', { strength: 8, stamina: 4, pace: -3 }, [2, 6], 'busy'],
  builder: ['Block-layer', 'Carried the house up the ladder, one block at a time.', { strength: 10, vision: -3 }, [2, 8], 'busy'],
  lorry: ['Lorry driver', 'Rang from every ferry port in Europe.', { strength: 4, vision: 4, stamina: -2 }, [1, 5], 'away'],
  garda: ['Garda sergeant', 'Always knew where you had been.', { tackle: 5, vision: 5, range: -3 }, [4, 5], 'steady'],
  nurse: ['Night nurse', 'Nothing you ever did shocked her.', { stamina: 6, vision: 4, free: -2 }, [0, 0], 'busy'],
  physio: ['Physiotherapist', 'Stretching was not optional.', { stamina: 5, pace: 4, strength: -2 }, [0, 0], 'steady'],
  teacher: ['Primary school principal', 'Taught half the team, and is still correcting them.', { vision: 7, pass: 4, strength: -3 }, [0, -1], 'coach'],
  maths: ['Maths teacher', 'Saw the angles in everything.', { free: 6, vision: 5, pace: -3 }, [0, -2], 'steady'],
  postman: ['Postman', 'Walked every road in the parish twice a day.', { stamina: 8, pace: 3, catch: -3 }, [0, -3], 'steady'],
  publican: ['Publican', 'Knew everyone by name and by pint.', { strength: 3, vision: 6, stamina: -4 }, [1, 6], 'busy'],
  music: ['Traditional musician', 'A crowd never bothered anyone in your house.', { vision: 5, free: 5, strength: -3 }, [0, -2], 'away'],
  ref: ['Referee', 'Knew every rule, and every way around it.', { vision: 6, tackle: 4, kick: -3 }, [0, 0], 'coach'],
  fisher: ['Fisherman', 'Out before dawn, home with the wind.', { strength: 7, catch: 4, pace: -3 }, [1, 4], 'away'],
};
export const HOMES = {
  famous: ['A name people know', 'You will always be compared with them.'], coach: ['Knows the game', 'Has a view on every match you play.'],
  pushy: ['Demanding', 'Pushes you hard, and expects plenty back.'], steady: ['Steady', 'Backs you, whatever happens.'],
  away: ['Often away', 'Proud from a distance.'], busy: ['Never stops working', 'Went without so that you could play.'],
};

// ---------- growing up ----------
// Four ages, three versions of each, one dealt per career: [age, title, text, [[choice, effects]]]
export const YOUTH = [
  [[8, 'The under-8 blitz', 'Eleven teams, one field, and a jersey down to your knees. What do you do all day?', [
    ['Run after every ball', { cap: { stamina: 3, tackle: 2 }, att: { stamina: 2 } }], ['Stay up near the goal', { cap: { kick: 4, pace: 1 }, att: { kick: 2 } }], ['Go in goal, because nobody else will', { cap: { catch: 3, keep: 4 }, att: { catch: 2, keep: 2 } }]]],
  [8, 'The gable end', 'There is a white square painted on the gable of the house. Your mother has given up on the window.', [
    ['A hundred kicks before dinner', { cap: { free: 4, range: 1 }, att: { free: 2 } }], ['Left foot only', { cap: { kick: 3, pass: 2 }, att: { kick: 2 } }], ['Catch it before it hits the ground', { cap: { catch: 4, pace: 1 }, att: { catch: 2 } }]]],
  [8, 'Older cousins', 'Every Sunday there is a game in your uncle\'s field, and you are the smallest by a foot.', [
    ['Get stuck in anyway', { cap: { strength: 3, tackle: 2 }, att: { strength: 2 } }], ['Learn to get rid of it fast', { cap: { pass: 3, vision: 2 }, att: { pass: 2 } }], ['Run away from all of them', { cap: { pace: 4, stamina: 1 }, att: { pace: 2 } }]]]],
  [[12, 'Cumann na mBunscol', 'The school final, in the county ground. Your teacher has asked who wants which job.', [
    ['Mark their best player', { cap: { mark: 4, tackle: 1 }, att: { mark: 2 } }], ['Take the frees', { cap: { free: 3, range: 2 }, att: { free: 2 } }], ['Captain. Somebody has to talk', { cap: { vision: 3, stamina: 2 }, att: { vision: 2 } }]]],
  [12, 'Another sport', 'You are good at everything, and there are only seven evenings in a week. What do you do as well?', [
    ['Hurling', { cap: { tackle: 3, catch: 2 }, att: { tackle: 2 } }], ['Soccer', { cap: { pace: 2, kick: 3 }, att: { kick: 2 } }], ['Basketball', { cap: { catch: 2, vision: 3 }, att: { vision: 2 } }]]],
  [12, 'The growth spurt', 'You grow a hand taller in a year, and fall over your own feet for most of it.', [
    ['Eat everything, and help on the farm', { cap: { strength: 4, stamina: 1 }, body: [2, 5] }], ['Skipping rope, until it feels right again', { cap: { pace: 3, stamina: 2 }, att: { pace: 1 }, body: [1, 1] }], ['Learn to play smarter for a while', { cap: { vision: 4, pass: 1 }, att: { vision: 2 }, body: [2, 0] }]]]],
  [[14, 'Féile', 'The under-15s are away for the weekend, staying with a host family who own a trampoline and four dogs.', [
    ['Early to bed. You are here to win', { cap: { stamina: 3 }, att: { mark: 1, kick: 1 }, st: { mgr: 3 } }], ['Stay up with the lads', { cap: { vision: 2 }, st: { club: 8, fam: -2 } }], ['Play every minute of every game', { cap: { stamina: 3, strength: 2 }, st: { club: 4, body: -5 } }]]],
  [14, 'Dropped', 'The team goes up on the clubhouse window. You read it three times. You are not on it.', [
    ['Go to the coach, and ask why', { cap: { vision: 2, tackle: 2 }, att: { tackle: 1 }, st: { mgr: 3 } }], ['Say nothing, and train on your own', { cap: { stamina: 2, range: 3 }, att: { range: 2 } }], ['Bring the water, and shout for everyone', { cap: { vision: 2 }, st: { club: 9 } }]]],
  [14, 'The big school', 'Your new school wins things. There are photographs up and down the corridor to prove it.', [
    ['Join the gym at seven in the morning', { cap: { strength: 4 }, att: { strength: 2 }, st: { work: -3 } }], ['Join the team, and do the homework too', { cap: { pass: 2, catch: 1 }, st: { work: 6 } }], ['Follow the kicking coach around', { cap: { kick: 3, range: 2 }, att: { kick: 1 }, st: { work: -2 } }]]]],
  [[15, 'Development squad', 'Eighty boys, one pitch, and numbers on your back in marker. How do you get noticed?', [
    ['Win every ball you can reach', { cap: { tackle: 3, catch: 2 }, att: { tackle: 2 }, st: { body: -4 } }], ['Do the simple thing, every time', { cap: { pass: 3, vision: 2 }, att: { pass: 2 } }], ['Take on three men, and score', { cap: { pace: 2, kick: 3 }, att: { kick: 1, pace: 1 }, st: { name: 5 } }]]],
  [15, 'A summer job', 'You could earn a few pounds, or you could be in the field by three o\'clock.', [
    ['Bales and silage', { cap: { strength: 5 }, att: { strength: 2 }, st: { fam: 4 } }], ['Lifeguard at the pool', { cap: { stamina: 4 }, att: { stamina: 2 } }], ['No job. Football, every day', { cap: { kick: 2, range: 2, free: 1 }, att: { kick: 2 }, st: { fam: -4 } }]]],
  [15, 'Junior Cert', 'The exams are in June. So is everything else that you care about.', [
    ['Study first, for once', { cap: { vision: 3 }, st: { work: 12, fam: 4 } }], ['Football first', { cap: { pace: 2, mark: 2 }, att: { mark: 1, pace: 1 }, st: { work: -8 } }], ['Both, badly', { cap: { stamina: 3, vision: 1 }, st: { work: 2, body: -4 } }]]]],
];

// ---------- what you do all day ----------
// Effects a week. grow: how fast you improve. hours: how long from home. Times and hours are game estimates.
export const WORK = {
  school: { n: 'Secondary school', x: 'Home every evening. The Leaving Cert is coming.', st: { fam: 0.2 } },
  trade: { n: 'Apprentice', x: 'On site at eight. Strong arms, tired legs.', st: { body: -0.35, work: 0.3 }, gain: 'strength' },
  farm: { n: 'The family farm', x: 'Home, and never finished.', st: { body: -0.2, fam: 0.5 }, gain: 'strength' },
};
export const JOBS = [
  ['teacher', 'Teacher', 'Long summers, and home by five', { fam: 0.2, work: 0.1 }, 'home', 1.05],
  ['garda', 'Garda', 'Shifts that change every month', { body: -0.25, work: 0.2 }, 'home', 1],
  ['nurse', 'Nurse', 'Long shifts, and good hands to be in', { body: -0.3, fam: 0.1, work: 0.3 }, 'home', 1],
  ['bank', 'Bank official', 'Nine to five, and a boss who follows the county', { work: 0.3 }, 'home', 1],
  ['engineer', 'Engineer in Dublin', 'A big job, and a long road home for training', { work: 0.6, body: -0.4, fam: -0.4 }, 'dublin', 0.95],
  ['civil', 'Civil servant in Dublin', 'Flexible hours, and a car full of teammates', { work: 0.4, body: -0.25, fam: -0.2 }, 'dublin', 1],
  ['trade', 'Your own van', 'You are the boss, so you can blame yourself', { body: -0.3, work: 0.1, fam: 0.1 }, 'home', 1],
  ['rep', 'Sales rep', 'Everybody buys from a footballer. You live in the car', { body: -0.2, work: 0.5, name: 0.1 }, 'home', 1],
  ['coach', 'Games promotion officer', 'Coaching children all day, football all evening', { body: -0.25, club: 0.4 }, 'home', 1.08],
];

// ---------- life ----------
// Event: { id, w: how likely (none: only when something leads to it), once, gap: years, when(c), t, x, ch: [[choice, effects, words, words if it fails]] }
// Effects: mgr, club, fam, work, body, name (feelings, out of 100), cond (fitness), form, att, cap, flag, unflag, miss (games), inj: [what, weeks], next, later: [id, weeks], log, do.
// p: chance it works, or need: [skill, level]. bad: what happens instead. none: walk away.
// {pal} your oldest friend, {riv} your rival, {mate} a teammate, {k} the manager, {boss}, {mum}, {dad}, {c} your club, {cty} your county.
export const EVENTS = [
  // ----- school, 16 and 17
  { id: 'mocks', w: 2, gap: 1, when: c => c.life === 'school' && c.wk >= 3 && c.wk <= 8, t: 'The mocks', x: 'Mock exams all week, and there is training on Tuesday, Thursday and Saturday.', ch: [
    ['Skip Tuesday, and study', { work: 9, mgr: -2 }, 'You learn more geography in one night than in the whole of last year.'],
    ['Go to everything, and wing it', { work: -7, form: 0.8 }, 'You write four pages about a river. You are not sure which one.'],
    ['Study in the back of the car', { work: 4, body: -3 }, '{dad} drives, and asks you questions. You get sick near the roundabout.']] },
  { id: 'debs', w: 2, once: 1, when: c => c.life === 'school' && c.age === 17 && c.wk > 20, t: 'The debs', x: 'The debs is on Friday. The match is on Saturday. The bus home is at six in the morning.', ch: [
    ['Go, and be home by one', { p: 0.55, fam: 2, form: 0.4, bad: { cond: -14, mgr: -5 } }, 'You are the only sober person in the photographs. You look smug.', 'You were not home by one.'],
    ['Go for the dinner only', { club: 1, name: 1 }, 'You leave after the beef or salmon.'],
    ['Do the whole night', { cond: -18, club: 5, fam: 3, mgr: -4 }, 'Best night of your life. You will pay for it by two o\'clock.']] },
  { id: 'growing', w: 2, once: 1, when: c => c.age <= 17, t: 'Bigger than last year', x: 'You have shot up again. Your knees ache, and your mother has bought trousers three times.', ch: [
    ['Get into the gym now', { cap: { strength: 2 }, att: { strength: 1.5 }, body: -4 }, 'The bar bends. Slightly.'],
    ['Let it settle first', { body: 8, cap: { stamina: 1.5 } }, 'A quiet month. Your knees write you a thank-you note.'],
    ['Work on your balance', { cap: { pace: 1.5 }, att: { pace: 1 } }, 'You stand on one leg while brushing your teeth. For weeks.']] },
  { id: 'teacherman', w: 2, once: 1, when: c => c.life === 'school', t: 'The teacher who runs the team', x: 'He has trained this school for thirty years. He keeps you back after class, and it is not about homework.', ch: [
    ['Ask him to teach you to read a game', { cap: { vision: 3 }, att: { vision: 1.5 } }, 'He draws on the back of your copybook until the caretaker turns off the lights.'],
    ['Ask him about free-taking', { cap: { free: 3 }, att: { free: 1.5 } }, '"Same steps. Every time. If your house is on fire, same steps."'],
    ['Ask him what you are doing wrong', { cap: { tackle: 1.5, mark: 1.5 }, mgr: 2 }, 'How long do you have, he says.']] },
  { id: 'phone', w: 1.5, once: 1, when: c => c.age <= 19, t: 'Late-night phone', x: 'It is half past one in the morning, and you are watching a video about a man who builds swimming pools in the jungle.', ch: [
    ['Leave the phone downstairs from now on', { body: 6, work: 4 }, 'You sleep like a dog in front of a fire.'],
    ['One more', { cond: -6, work: -3, form: -0.3 }, 'It was not one more.']] },
  // ----- the exam itself and what comes after (these are dealt by the calendar)
  { id: 'leaving', t: 'The Leaving Cert', x: 'English Paper One is on Wednesday morning. There is a match at the weekend, and the whole country is telling you that the weather is good for it.', ch: [
    ['Books only, until it is over', { miss: 2, do: ['leaving', 0.2], mgr: -2 }, 'You walk out of the last one into the sun.'],
    ['Study, and play', { do: ['leaving', 0], body: -5 }, 'You go from the exam hall to the pitch with ink on your hands.'],
    ['Football is the exam', { do: ['leaving', -0.25], form: 1, mgr: 3 }, 'You leave after the first half hour, twice.']] },
  { id: 'results', t: 'After school', x: '', build: 'after', ch: [] },
  { id: 'collexam', t: 'Summer exams', x: 'The exams are in the same fortnight as the football. They always are.', ch: [
    ['Study first', { do: ['exam', 0.22], mgr: -3, cond: 4 }, 'The library closes at ten. You know, because you are asked to leave.'],
    ['Split it down the middle', { do: ['exam', 0], body: -4 }, 'Notes in the gear bag. Gear in the book bag.'],
    ['Football first', { do: ['exam', -0.25], form: 0.8, mgr: 2 }, 'The lecturer does not recognise you. That is fair.']] },
  { id: 'repeats', t: 'Repeats', x: 'You have failed two of them. The repeats are in August, in the week of the club championship.', ch: [
    ['Do them properly', { work: 14, club: -5, fam: 2 }, 'You pass both, and miss the best training session of the year. You are told about it often.'],
    ['Do them on two nights\' study', { p: 0.55, work: 8, bad: { work: -14, fam: -5 } }, 'Forty per cent. Forty per cent is a pass.', 'Thirty-nine.'],
    ['Leave it, and get a job', { do: ['leave'], fam: -4 }, 'You hand back the student card. The discount on burgers was good while it lasted.']] },
  { id: 'graduate', t: 'Your first real job', x: 'Four years, and a hat you had to give back. Now what?', build: 'jobs', ch: [] },
  { id: 'warned', t: 'A letter home', x: '', build: 'warned', ch: [] },
  // ----- college
  { id: 'freshers', w: 3, once: 1, when: c => c.life === 'college' && c.year === 1, t: 'Living away', x: 'Five lads, one house, one saucepan. Training is an hour away, and the pub is across the road.', ch: [
    ['Cook properly, and go to bed', { body: 8, work: 3, club: -1 }, 'The others start calling you "Mammy". They eat the dinners all the same.'],
    ['Enjoy yourself. You are only young once', { fam: -2, body: -6, club: 5, form: -0.5 }, 'There are photographs. There are a lot of photographs.'],
    ['Go home every weekend', { fam: 7, club: 3, body: -3 }, 'Your mother does the washing. You both pretend to mind.']] },
  { id: 'sigtrial', w: 2, gap: 2, when: c => c.life === 'college' && c.wk > 34, t: 'The college manager', x: 'The Sigerson squad trains at half past six in the morning. In November. Outside.', ch: [
    ['Every session, no excuses', { cap: { stamina: 1.5 }, att: { stamina: 1.5 }, body: -5, work: -2 }, 'You can see your breath, and not much else.'],
    ['Two mornings a week', { att: { stamina: 0.5 }, work: 1 }, 'A deal is a deal.'],
    ['Tell him the county comes first', { mgr: 4, body: 3 }, 'He has heard that before. He writes your name in pencil.']] },
  { id: 'j1', w: 4, once: 1, when: c => c.life === 'college' && c.wk > 12 && c.wk < 22 && !c.panel, t: 'The J1 summer', x: 'Everyone in the house is going to America until September. There is football there on Sundays, and a floor to sleep on.', ch: [
    ['Go', { do: ['summer'], club: -8, fam: -3, body: 10, form: 1 }, 'You come home with a tan, a baseball hat and a slight accent. The accent goes first.'],
    ['Stay, and play', { club: 6, form: 0.5 }, 'You get postcards. Well, videos.']] },
  { id: 'coursemate', w: 1.5, once: 1, when: c => c.life === 'college' && c.year >= 2, t: 'The group project', x: 'It is due on Monday, it is a third of the marks, and you have a match on Sunday. There are four of you in the group.', ch: [
    ['Do your part on Friday night', { work: 8, body: -2 }, 'Your slide is the only one with sentences on it.'],
    ['Trade them match tickets for it', { p: 0.6, work: 4, name: 1, bad: { work: -8 } }, 'Three new supporters, and a B.', 'They would rather you had done it.'],
    ['Do all of it yourself on Sunday night', { work: 10, body: -7, form: -0.4 }, 'You fall asleep on the keyboard. The font is now very large.']] },
  // ----- work
  { id: 'overtime', w: 2, gap: 2, when: c => c.job, t: 'Overtime', x: '{boss} needs somebody to stay late all week. There is training on Tuesday and Thursday.', ch: [
    ['Stay late', { work: 10, mgr: -4, cond: -5 }, '{boss} says that it will not be forgotten. You will see.'],
    ['Swap with somebody', { p: 0.65, work: 3, bad: { work: -5 } }, 'You now owe Declan from accounts a Saturday.', 'Nobody wants to swap. Nobody ever wants to swap.'],
    ['Say no', { work: -7, mgr: 2, form: 0.4 }, 'The word "commitment" is used, by both sides.']] },
  { id: 'promotion', w: 1.6, gap: 4, when: c => c.job && c.st.work > 62, t: 'Promotion', x: '{boss} closes the door, and smiles. There is a better job going. It has a title, and longer hours.', ch: [
    ['Take it', { work: 14, body: -6, fam: 3, flag: 'promoted', log: 'Promoted at work.' }, 'You have a door of your own now, and less reason to be on the right side of it by six.'],
    ['Ask for it in a year\'s time', { p: 0.6, work: 5, bad: { work: -6 } }, '{boss} respects that. It goes in a drawer with your name on it.', 'It goes to somebody else, who sits beside you.'],
    ['Say no', { mgr: 3, club: 2, work: -4 }, 'You tell nobody except {k}, who does not know what to say.']] },
  { id: 'monday', w: 2, gap: 1, when: c => c.job && c.lost >= 1, t: 'Monday morning', x: 'You lost at the weekend. Everyone at work has seen it, and one man has seen it twice.', ch: [
    ['Take the slagging', { work: 4, name: 1 }, 'By eleven o\'clock they are bringing you tea.'],
    ['Go and sit in the van', { work: -2, body: 2 }, 'Just you, a sausage roll, and the referee\'s face.'],
    ['Explain what really happened', { work: -1, form: 0.4 }, 'You draw it on the whiteboard. It takes forty minutes.']] },
  { id: 'sponsor', w: 1.4, gap: 3, when: c => c.st.name > 45, t: 'A favour for a sponsor', x: 'The county sponsor wants two players to open a shop on Saturday morning. There is a sandwich in it.', ch: [
    ['Go, and stay for the photographs', { name: 5, body: -2 }, 'You hold one end of a ribbon. You are good at it.'],
    ['Send {mate}', { club: -1, mgr: 1 }, '{mate} cuts his thumb on the ribbon.'],
    ['Bring the under-12s with you', { name: 3, club: 5, fam: -1 }, 'The shop runs out of sandwiches in four minutes.']] },
  // ----- travel
  { id: 'carpool', w: 2.4, gap: 2, when: c => c.far && c.panel, t: 'The long road', x: 'Two hours and more each way, twice a week. Four of you share a car, and one of them eats eggs.', ch: [
    ['Offer to do the driving', { club: 2, mgr: 3, body: -5 }, 'You know every pothole by name.'],
    ['Sleep in the back', { body: 4 }, 'You wake up at the pitch with the seat-belt printed on your face.'],
    ['Ask to train in the city on Tuesdays', { p: 0.6, body: 7, mgr: -1, bad: { mgr: -5 } }, '{k} says yes, once a week, and no more.', '{k} says that everyone has a road.']] },
  { id: 'snow', w: 1.3, gap: 3, when: c => c.wk <= 8 && c.panel, t: 'Ice on the road', x: 'There is a weather warning for tonight. The message from {k} says "Training goes ahead. Use your judgement."', ch: [
    ['Go. It is a test', { p: 0.8, mgr: 6, bad: { body: -8, fam: -6 } }, 'Six of you turn up. {k} remembers all six names.', 'You end up in a ditch. You are fine. The ditch is fine. {mum} is not fine.'],
    ['Stay at home, and do the session in the shed', { fam: 3, body: 1 }, 'You send a video. The dog is in it.'],
    ['Ring around, and get it called off', { p: 0.5, club: 3, name: 1, bad: { mgr: -5 } }, 'At six o\'clock the message changes. Nobody says why.', '"Whose idea was this?" asks {k}. It takes about four seconds.']] },
  // ----- club against county
  { id: 'tugofwar', w: 3, gap: 1, when: c => c.panel && c.wk >= 2 && c.wk <= 26, t: 'Club or county', x: 'The club has a league game on Friday night, and is short four players. The county trains on Saturday morning. {k} would like you fresh.', ch: [
    ['Play for the club', { club: 10, mgr: -6, cond: -12 }, 'You win by a point, on a field with a slope. Then you try to walk down the stairs.'],
    ['Play one half', { club: 4, mgr: -2, cond: -5 }, 'Everybody is half happy, which is the best you can hope for.'],
    ['Rest', { mgr: 5, club: -7 }, 'The club WhatsApp goes quiet when you join the chat.'],
    ['Go and do the water', { club: 1, fam: 1 }, 'You are asked eleven times whether you are injured.']] },
  { id: 'clubmeeting', w: 1.6, gap: 3, when: c => c.panel && c.st.club < 50, t: 'A word outside the shop', x: 'A man who has lined the club pitch for forty years stops you at the shop. "We do not see much of you now," he says.', ch: [
    ['Say sorry, and mean it', { club: 7 }, 'He nods. You help him to carry the bag of lime to the car.'],
    ['Tell him what a county week looks like', { club: 3, name: 1 }, 'He listens. "And who does your washing?" he asks.'],
    ['Say you are in a hurry', { club: -7, mgr: 1 }, 'You were not in a hurry. He knew that.']] },
  { id: 'clubpitch', w: 1.3, gap: 4, t: 'The new pitch', x: 'The club is fundraising for a new pitch. They want you to be auctioned.', ch: [
    ['Be auctioned', { club: 8, name: 3, fam: -1 }, 'You are bought by two sisters who need a wall painted.'],
    ['Do a sponsored run instead', { club: 5, body: -4, att: { stamina: 0.6 } }, 'Forty kilometres, in the club jersey, in the rain.'],
    ['Buy a line', { club: 1 }, 'You win a hamper. It is mostly crackers.']] },
  { id: 'under12s', w: 1.4, gap: 3, t: 'The under-12s need a trainer', x: 'It is Saturday mornings at ten. There are thirty-four of them, and the last man has moved to Portugal.', ch: [
    ['Take them on', { club: 9, body: -3, cap: { vision: 1.5 }, flag: 'trainer' }, 'One of them asks if you are famous. Another one says no.'],
    ['Help out once a month', { club: 4 }, 'You are in charge of the cones.'],
    ['Not this year', { body: 2, club: -2 }, 'You drive past on Saturday. They are using coats for goals.']] },
  { id: 'reunion', w: 1.2, once: 1, when: c => c.cg > 25, t: 'The men in the photograph', x: 'The team that won the county final forty years ago are having a dinner. They want a current player to speak.', ch: [
    ['Speak from the heart', { p: 0.7, club: 8, name: 3, bad: { club: 3 } }, 'You talk for four minutes. A very large man cries into a very small napkin.', 'You thank the wrong man for the wrong goal. They love it.'],
    ['Let {pal} do it', { club: 3 }, '{pal} speaks for thirty-five minutes.']] },
  // ----- the county set-up
  { id: 'diet', w: 1.6, once: 1, when: c => c.panel, t: 'The food diary', x: 'The county nutritionist wants a photograph of everything you eat, for a month.', ch: [
    ['Do it honestly', { body: 9, cap: { stamina: 1.5 }, mgr: 2 }, 'You had no idea how much toast was involved in being you.'],
    ['Photograph the same salad twenty times', { p: 0.4, fam: 1, bad: { mgr: -6 } }, 'Nobody notices. The salad is very photogenic.', 'She notices the same tomato.'],
    ['Ask {mum} to do it', { fam: 4, body: 4 }, '{mum} and the nutritionist now ring one another.']] },
  { id: 'gps', w: 1.4, gap: 4, when: c => c.panel, t: 'The numbers', x: 'The GPS says that you ran less than anyone else last night. It is up on the screen, with your name beside it.', ch: [
    ['Take it on the chin', { mgr: 4, att: { stamina: 0.8 }, body: -4 }, 'Next week you are second. Nobody puts that up on the screen.'],
    ['Say that you were in the right place', { need: ['vision', 66], mgr: 5, bad: { mgr: -4 } }, '{k} plays the video. You were in the right place.', '{k} plays the video. You were not.'],
    ['Put the GPS on the dog', { p: 0.3, club: 5, name: 1, bad: { mgr: -8 } }, 'Thirty-one kilometres. They are ringing a university.', 'It sleeps for sixteen hours. So, it seems, do you.']] },
  { id: 'dropped', w: 0, t: 'Dropped', x: 'The team is read out, and your name is not in it. {riv} would not be dropped, you think. That does not help.', ch: [
    ['Ask why, in private', { mgr: 5 }, 'You get two reasons. One of them is fair.'],
    ['Train like a madman', { mgr: 3, body: -6, form: 0.8 }, 'You flatten {mate} in the first drill. {mate} has done nothing to you.'],
    ['Say it to a journalist', { name: 3, mgr: -10, form: 0.3 }, 'It reads a lot stronger than it sounded.']] },
  { id: 'teambond', w: 1.5, gap: 3, when: c => c.panel && c.wk <= 14, t: 'The training camp', x: 'Three days in the Curragh. No phones. There is a man with a whistle and a rope.', ch: [
    ['Lead from the front', { mgr: 5, body: -7, att: { strength: 0.8 } }, 'You are first over the wall. You are also first to the physio.'],
    ['Look after the ones at the back', { club: 1, mgr: 4, name: 1 }, 'You carry {mate}\'s bag. Then {mate}. '],
    ['Smuggle in biscuits', { p: 0.55, form: 0.8, fam: 1, bad: { mgr: -6 } }, 'A custard cream has never meant so much to so many.', 'The man with the whistle has a very good nose.']] },
  { id: 'captaincounty', w: 5, once: 1, when: c => c.panel && c.sg >= 25 && c.st.mgr > 68 && c.starts, t: 'The armband', x: '{k} asks you to stay back. "I want you to captain the county. Take a night to think about it."', ch: [
    ['Say yes before the end of the sentence', { flag: 'captain', name: 8, fam: 5, mgr: 4, body: -4, log: 'Named captain of the county.' }, '{k} laughs. "Take the night anyway."'],
    ['Ask that {mate} gets it', { mgr: 3, club: 2 }, '{mate} never finds out that you were asked first.']] },
  { id: 'trial', w: 0, t: 'The trial game', x: 'Forty lads on a wet pitch in the dark, in two colours of bib. {k} is on the bank with a clipboard. There are places for three or four of you.', build: 'trial', ch: [] },
  { id: 'onedge', w: 0, t: 'The last name on the list', x: '{k} asks you to sit in the car for a minute. "I pick the panel again in November," he says. "Right now you would not be on it."', ch: [
    ['Ask what he needs to see', { mgr: 10, form: -0.3 }, 'He tells you. It takes twenty minutes. The windows fog up.'],
    ['Train twice a day until November', { att: { stamina: 1.5, strength: 1, pass: 1 }, body: -10, fam: -4 }, 'You see more of the gym than of your own kitchen.'],
    ['Win him over with the club', { club: 8, mgr: 4, form: 0.6, work: -3 }, 'You play every Sunday like he is on the bank. Some Sundays he is.']] },
  { id: 'newmanager', w: 0, t: 'A new manager', x: '{k} is the new county manager. There is a clean sheet, he says. You have heard about clean sheets.', ch: [
    ['Ring him first', { mgr: 6 }, 'He is surprised. He says that nobody else has rung.'],
    ['Turn up fit', { mgr: 4, body: -4, att: { stamina: 0.8 } }, 'You are top of the first run. He writes something down.'],
    ['Wait and see', { form: 0.3 }, 'You wait. You see.']] },
  // ----- home
  { id: 'wedding', w: 1.8, gap: 3, when: c => c.age >= 19 && c.wk >= 12, t: 'A cousin\'s wedding', x: 'The wedding is on Friday. The match is on Sunday. You have been put at the table with the band.', ch: [
    ['Go, and drink water', { fam: 6, body: -2 }, 'You are the best dancer there by eleven o\'clock, on merit.'],
    ['Go for the church, and leave after the soup', { fam: 1, mgr: 1 }, 'Your aunt has a face on her in every photograph.'],
    ['Send a card', { fam: -8, cond: 4 }, 'It is mentioned at Christmas. And at the next Christmas.'],
    ['Stay to the end', { fam: 8, cond: -15, mgr: -3 }, 'You sing. Nobody asked you to, and nobody could stop you.']] },
  { id: 'silage', w: 1.5, gap: 2, when: c => c.wk > 14 && c.wk < 28 && c.life !== 'abroad', t: 'The weather is good', x: 'The forecast gives three dry days. {dad} does not ask. He just looks at you, and then at the field.', ch: [
    ['Do the three days', { fam: 9, body: -7, att: { strength: 0.6 } }, 'You smell of diesel at training. Four others do too.'],
    ['Do one, and find a neighbour for the rest', { fam: 4, body: -2 }, 'Everything in Ireland is owed to somebody.'],
    ['Explain about recovery', { fam: -7, cond: 5 }, '"Recovery," says {dad}, to the dog.']] },
  { id: 'granny', w: 1.6, once: 1, t: 'Your grandmother', x: 'She has never missed a game on the radio. She is ninety-one, and has asked you to visit on the night of training.', ch: [
    ['Visit her', { fam: 9, mgr: -2, form: 0.6 }, 'She tells you what you are doing wrong. She is right.'],
    ['Go after training', { fam: 5, body: -2 }, 'She is asleep. You sit there for a while anyway.'],
    ['Bring her to the next match', { p: 0.8, fam: 12, name: 2, bad: { fam: 4 } }, 'She sits on the bench beside {k}, and does not stop talking for seventy minutes.', 'It rains. She listens in the car, with the window down.']] },
  { id: 'romance', w: 3, once: 1, when: c => c.age >= 18 && !c.f.partner, t: 'Somebody at the bar', x: 'You are home for one weekend, and you get talking to somebody who does not know that you play. It is wonderful.', ch: [
    ['Say nothing about it', { p: 0.6, fam: 5, form: 0.8, flag: 'partner', bad: { fam: 1 } }, 'It takes three weeks for it to come up. "Oh," they say. "Is that why you are always tired?"', 'Then {pal} comes over, and tells them everything.'],
    ['Invite them to a match', { p: 0.55, name: 1, fam: 4, flag: 'partner', bad: { fam: -1 } }, 'They wear the wrong colours. You do not mind.', 'It rains, you lose, and they had left at half-time.'],
    ['You have training in the morning', { mgr: 2, cond: 3 }, 'You do. You think about it the whole way through.']] },
  { id: 'holiday', w: 2, gap: 2, when: c => c.f.partner && c.wk > 12 && c.wk < 30, t: 'A week in the sun', x: 'There is a holiday booked for the first week of July. It was booked in January, when you did not expect still to be playing.', ch: [
    ['Go', { fam: 12, miss: 1, mgr: -12, body: 8 }, 'You watch the match on a phone, propped against a bottle of sun cream.'],
    ['Move it to August', { p: 0.6, fam: 2, club: -2, bad: { fam: -10 } }, 'You lose the deposit. You keep the rest.', '"August," they say. "You said that last year."'],
    ['Send them with a friend', { fam: -7, form: 0.4 }, 'You get one photograph. It is of a prawn.']] },
  { id: 'proposal', w: 2.5, once: 1, when: c => c.f.partner && c.age >= 25, t: 'A question', x: 'You have been together for a good while now. You have the ring in a football sock.', ch: [
    ['Ask on the beach at home', { fam: 15, flag: 'married', log: 'Got married. The date was picked around the championship.', body: 2 }, 'Yes. Then a discussion about dates, which takes longer.'],
    ['Ask on the pitch after a match', { p: 0.8, fam: 13, name: 5, flag: 'married', log: 'Got engaged on the pitch, and married in the winter.', bad: { fam: 2, name: 3, flag: 'married', log: 'Got married, after a second try at asking.' } }, 'Yes, says everybody. The whole stand says it.', '"Not here," they say. It is a yes, a week later. You just feel foolish until then.'],
    ['Wait until you have retired', { fam: -10 }, 'It is not the answer that anyone was hoping for.']] },
  { id: 'baby', w: 3, once: 1, when: c => c.f.married && c.age >= 27, t: 'Two in the morning', x: 'You are a parent. You have not slept for more than three hours since Sunday, and there is a match this Sunday.', ch: [
    ['Do the nights', { fam: 12, body: -9, flag: 'child', log: 'Became a parent.' }, 'You learn that you can sleep standing up.'],
    ['Do the nights except before games', { fam: 5, body: -4, flag: 'child', log: 'Became a parent.' }, 'It is a fair deal. It is written on the fridge.'],
    ['Take a month away from football', { fam: 16, miss: 2, mgr: -3, flag: 'child', log: 'Became a parent.' }, 'It is the best month of your life. You do not remember any of it.']] },
  { id: 'dadword', w: 1.6, gap: 3, when: c => c.coachp, t: 'Notes from home', x: '{coachp} has watched your last match again, and has notes. There are headings.', ch: [
    ['Sit down and go through it', { need: ['vision', 58], fam: 5, att: { vision: 0.8 }, bad: { fam: 2, form: -0.3 } }, 'Point four is very good. You use it on Sunday.', 'Point four is about your haircut.'],
    ['Say that you already have a manager', { fam: -6, mgr: 2 }, 'The notes go into a drawer. The drawer is slammed.'],
    ['Watch it together, with the sound off', { fam: 7 }, 'You both talk the whole way through.']] },
  { id: 'comparison', w: 1.5, gap: 4, when: c => c.famousp, t: 'Your parent\'s name', x: 'A man at the petrol station tells you that you are good, but that you are no {famousp}.', ch: [
    ['Agree with him', { fam: 5, name: 1 }, '"That is what {famousp} would have said," he says.'],
    ['Say that you are only starting', { form: 0.6, name: 2 }, 'He gives you a free air freshener.'],
    ['Bring {famousp} to training', { fam: 6, att: { kick: 0.6 }, mgr: 1 }, 'Two hours of stories, and one very good tip.']] },
  // ----- body and head
  { id: 'niggle', w: 2.4, gap: 1, when: c => c.st.body < 70, t: 'The hamstring', x: 'It is not sore. It is just there, all the time, like a man looking over your shoulder.', ch: [
    ['Rest it for a fortnight', { miss: 1, body: 14, mgr: -2 }, 'It goes away. You miss one game, and nobody dies.'],
    ['Play through it', { p: 0.5, mgr: 4, bad: { inj: ['Hamstring tear', 4], body: -8 } }, 'It holds. This time.', 'You hear it go. So does the man in the third row.'],
    ['Go to a woman in the next county who fixes backs', { p: 0.6, body: 10, bad: { body: -3 } }, 'She has very strong thumbs, and a donkey. It works.', 'She has very strong thumbs.']] },
  { id: 'cruciate', w: 0, t: 'The knee', x: 'You turn, and your foot stays where it is. You know before you hit the ground. The scan only tells you the name of it: cruciate. Eight months.', ch: [
    ['Do every minute of the rehab', { inj: ['Cruciate', 30], cap: { strength: 2 }, mgr: 2, log: 'Tore a cruciate ligament.' }, 'A gym, a clock, and one leg thinner than the other. You do every single minute.'],
    ['Use the time for everything else', { inj: ['Cruciate', 32], work: 15, fam: 10, log: 'Tore a cruciate ligament.' }, 'You find out that there are other things. Some of them are quite good.'],
    ['Try to come back early', { p: 0.4, inj: ['Cruciate', 22], bad: { inj: ['Cruciate, and then again', 42], cap: { pace: -5 }, log: 'Tore a cruciate ligament twice.' }, log: 'Tore a cruciate ligament.' }, 'Five months. The surgeon wants to write about you.', 'It goes again in the first session. {k} looks away.']] },
  { id: 'slump', w: 2, gap: 2, when: c => c.form < -1.2, t: 'Nothing is going over', x: 'You have not played well for a month. You are thinking about every touch, which is the problem.', ch: [
    ['Go back to basics', { form: 1.6, body: -2 }, 'One ball, one post, one hour. Something clicks.'],
    ['Talk to somebody about it', { form: 1.4, fam: 3 }, 'You talk for an hour. You did not know that you had an hour in you.'],
    ['Change your boots', { p: 0.4, form: 2.2, bad: { form: -0.3 } }, 'They are white. You score with the first kick.', 'They are white, and now you are easier to see.']] },
  { id: 'burnout', w: 4, gap: 2, when: c => c.st.body < 45 && c.age >= 18, t: 'Four teams', x: 'You counted it up. You have trained or played on nineteen of the last twenty-one days, for four different teams.', ch: [
    ['Tell all of them that you need two weeks', { miss: 2, body: 22, mgr: -4, club: -3 }, 'You sleep for eleven hours. You dream about nothing.'],
    ['Drop the one that matters least', { body: 10, club: -5 }, 'They all think that they are the one that matters most.'],
    ['Keep going', { p: 0.4, mgr: 4, club: 4, bad: { inj: ['Stress fracture', 7], body: -5 } }, 'You get away with it. You are twenty-something, and made of string.', 'Your foot decides for you.']] },
  { id: 'social', w: 1.3, gap: 3, when: c => c.st.name > 35, t: 'Somebody on the internet', x: 'An account with a sunset for a picture says that you are "a passenger". It has forty-one likes.', ch: [
    ['Put it on the fridge', { form: 0.8 }, 'You look at it every morning, over the milk.'],
    ['Reply', { p: 0.35, name: 5, bad: { name: -4, mgr: -3 } }, 'You are funny. It gets four thousand likes.', 'You are not funny. It gets four thousand likes.'],
    ['Delete the app', { body: 4, fam: 2, name: -1 }, 'It is suddenly very quiet. You like it.']] },
  { id: 'podcast', w: 1.2, gap: 3, when: c => c.sg > 8, t: 'The podcast', x: 'Two men with beards want you on their show for an hour, and they want stories.', ch: [
    ['Tell the good ones', { p: 0.6, name: 7, club: 2, bad: { name: 4, mgr: -7 } }, 'The one about the bus gets half a million listens.', '{k} did not know about the bus.'],
    ['Tell the safe ones', { name: 2 }, 'You use the word "process" nine times.'],
    ['Say no', { mgr: 2 }, 'They get {riv} instead.']] },
  { id: 'gear', w: 1.1, once: 1, t: 'The lucky jersey', x: 'You have trained in the same jersey since you were fifteen. It has one sleeve now. {mum} has thrown it out.', ch: [
    ['Go through the bin', { p: 0.7, form: 1, fam: -1, bad: { form: -0.5 } }, 'You find it under the potatoes. It has been in worse places.', 'The lorry is turning the corner.'],
    ['Let it go', { fam: 2, body: 1 }, 'You wear a new one. It is very stiff, and nothing terrible happens.']] },
  { id: 'referee', w: 1.1, gap: 4, when: c => c.age >= 18, t: 'They need a referee', x: 'The under-14 game is about to start, and the referee has not turned up. Everybody looks at you.', ch: [
    ['Take the whistle', { club: 4, att: { vision: 0.8 }, fam: -1 }, 'You are called things by a woman you have known all your life.'],
    ['Say that you do not know the rules', { club: -1, name: 1 }, 'They laugh, and then they realise that you might mean it.']] },
  { id: 'gaeltacht', w: 1.1, once: 1, when: c => c.age <= 19 && c.wk > 18 && c.wk < 30, t: 'Three weeks in the Gaeltacht', x: 'You are offered a job minding students at a summer college. There is a céilí every night, and a pitch beside the sea.', ch: [
    ['Take it', { fam: 3, form: 1, cap: { stamina: 1 }, miss: 1, club: -2 }, 'You train on the beach. You come back brown, fit, and good at the Siege of Ennis.'],
    ['Stay at home', { club: 3 }, 'You play three matches in ten days, and dance in none of them.']] },
  { id: 'lotto', w: 1, once: 1, when: c => c.age >= 18, t: 'Door to door', x: 'You are selling club lotto tickets. At the fourth house there is a man who has a view about you, and he is not in a hurry.', ch: [
    ['Hear him out', { club: 4, name: 2 }, 'It takes fifty minutes. He buys two lines.'],
    ['Leave the ticket in the letter box', { club: 1 }, 'You hear him opening the door as you reach the gate. You keep walking.']] },
  { id: 'psych', w: 1.3, once: 1, when: c => c.panel || c.age >= 20, t: 'The breathing man', x: 'The team has a sports psychologist. He asks you to close your eyes, and to be a mountain.', ch: [
    ['Be a mountain', { cap: { vision: 2, free: 1.5 }, form: 0.6 }, 'You are surprised to find that you are quite a good mountain.'],
    ['Open one eye, and look at {mate}', { club: 3 }, '{mate} is doing the same. That is the end of the mountain.']] },
  { id: 'rivalnight', w: 1.6, gap: 4, when: c => c.riv && c.age >= 18, t: 'You, and {riv}', x: 'You run into {riv} at a function. There are two seats left, and they are beside one another.', ch: [
    ['Sit down', { form: 0.6, name: 2 }, 'You talk for three hours, and football comes up once. You like him. It is very annoying.'],
    ['Stand all night', { body: -2, form: 0.3 }, 'Your feet hurt. It was worth it.'],
    ['Ask how he trains', { att: { stamina: 0.6, kick: 0.6 } }, 'He tells you. You are not sure that you would have.']] },
  { id: 'aussie', w: 2, once: 1, when: c => c.age >= 18 && c.age <= 20 && c.rt >= 66, t: 'A call from Melbourne', x: 'A scout from an Australian football club has seen you on video. They want you for two years. You would leave in October, and you would live as a full-time athlete.', ch: [
    ['Go', { do: ['aussie'], fam: -12, club: -8, cap: { pace: 3, stamina: 4, strength: 3, free: -2 }, log: 'Went to Australia for two years.' }, 'At the airport {dad} shakes your hand. Then he does not let go of it.'],
    ['Stay', { club: 9, name: 5, fam: 6 }, 'You are at the shop on Monday morning, and everybody already knows. Your money is no good there.']] },
  { id: 'fairday', w: 1, gap: 5, t: 'The fun day', x: 'There is a "beat the goalie" stall, and you have been told that you are the goalie.', ch: [
    ['Let the small ones score', { club: 4, name: 1 }, 'One of them does a knee slide.'],
    ['Let nobody score', { form: 0.6, club: -2 }, 'There are tears. Some of them are from a grown man.']] },
  { id: 'hangup', w: 0, t: 'How much longer?', x: 'Everything takes a day longer to stop hurting. The young lads call you "sir", and only half of them are joking.', ch: [
    ['One more year', { flag: 'playon', form: 0.4 }, 'You say it to the mirror. The mirror says nothing.'],
    ['Finish with the county, and give the club what is left', { do: ['quit'], fam: 10, club: 10, name: 3, log: 'Retired from county football.' }, 'You write three lines, and send them. Your phone does not stop for two days.'],
    ['Finish altogether', { do: ['retire'] }, 'You leave your boots on the hook, and turn off the light.']] },
];

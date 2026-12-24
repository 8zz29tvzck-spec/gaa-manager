// More storylines, in the same shape as the ones in stories.js: { w, cast, a, b... }. Real players only get harmless parts here;
// anything about somebody's work, family or temper goes to generated players and invented people.
import { ratingFor } from './gen.js?v=20261224173726';
import * as UNI from './universe.js?v=20261224173726';

const { surname } = UNI, best = ps => ps.slice().sort((a, b) => ratingFor(b) - ratingFor(a)), fit = p => p && !p.inj, on = (x, p) => x.t.sheet?.xi.includes(p.id);
const pickP = (x, f, n = 6) => { const c = best(x.sq.filter(p => fit(p) && f(p))).slice(0, n); return c.length ? { pid: x.r.pick(c).id } : null; };
const near = x => { const ids = Object.keys(x.W.teams).filter(id => id !== x.W.user && UNI.managerOf(x.W, id) && UNI.isDerby(id, x.W.user)); return ids.length ? { cty: x.r.pick(ids) } : null; };
const tired = (p, d) => { p.cond = Math.max(40, Math.min(100, p.cond + d)); };

export const TALES = {
  mural: { w: 2, cast: x => pickP(x, p => on(x, p), 5),
    a: x => ({ t: 'A gable end in the town', x: `An artist wants to paint ${x.p.n} on the side of the hardware shop, three storeys high. The council wants a letter from you by Friday. ${x.p.n} wants to know if they could do somebody else.`, def: 1,
      ch: [['Sign the letter', 'The town will love it. He will not enjoy the drive to work.', () => { x.fans(6); x.mo(x.p, -3); return { say: 'It takes nine days and forty litres of paint. The ears are very accurate.', go: ['b', 5] }; }],
        ['Ask for the whole panel instead', 'Nobody is above the team.', () => { x.all(3); x.fans(3); return { say: 'Thirty-four heads on a gable. The substitutes are around the drainpipe.', note: 'The whole panel went up on the gable end of the hardware shop.' }; }],
        ['Tell them to wait until you win something', 'It sounds good. People may agree with it.', () => { x.fans(-2); x.conf(1.5); return { say: `${x.chair.n} says it is the most sense anyone has spoken all year.` }; }]] }),
    b: x => { if (x.r.chance(0.5)) { x.mo(x.p, 8); return { say: `A bus tour has started stopping at the mural. ${x.p.n} has been asked to stand beside it, twice, by his own mother.`, note: `${x.p.n} went up three storeys high in the town.` }; } return { say: `Somebody has painted a moustache on ${x.p.n}. The panel swears that it was nobody on the panel.` }; } },

  thecup: { w: 2, cast: x => ({ n: x.r.pick(['Nedser', 'Auld Tim Joe', 'Frances from the hotel', 'the Sergeant']) }),
    a: x => ({ t: 'The old cup is missing', x: `The county museum wants to show the first cup the county ever won. Nobody has seen it since a Tuesday in 1961. ${x.v.n[0].toUpperCase() + x.v.n.slice(1)} has heard of a woman outside the town with a very fancy umbrella stand.`, def: 1,
      ch: [['Drive out and ask her', 'An evening gone. A good story, if it is true.', () => { x.v.go = 1; return { say: 'You bring a sponge cake. You are there until midnight.', go: ['b', 2] }; }],
        ['Send the captain and two of the lads', 'A trip out. They will be useless at training tomorrow.', () => { x.fit(-2); x.all(3); x.v.lads = 1; return { say: 'They are gone for five hours. One of them comes home with a hen.', go: ['b', 2] }; }],
        ['Leave the dead to bury their cups', 'You have a match on Sunday.', () => { x.conf(-0.5); return { say: 'The museum puts out an empty glass case, with a small light on it. It is quite moving.' }; }]] }),
    b: x => { if (x.r.chance(0.6)) { x.fans(6); x.all(2); return { say: 'It is the cup. There is a dent in it, and three generations of umbrellas. The county cries for a day.', note: 'Found the county\'s first cup in an umbrella stand.' }; } x.fans(1); return { say: 'It is an umbrella stand. It is a very fancy one, all the same.' }; } },

  groundsman: { w: 2, cast: x => ({ n: x.r.pick(['Tommy the Grass', 'Mick Joe Lavelle', 'Bridie Quill', 'Seamie the Roller']) }),
    a: x => ({ t: `${x.v.n} has locked the gate`, x: `You want one session on the county pitch before the next game. ${x.v.n}, who minds it, says the grass is resting. The key is on a string around the only neck in the county that does not care who you are.`, def: 0,
      ch: [['Ask about the grass, and listen', 'It will take most of an evening.', () => { x.v.nice = 1; return { say: 'You learn about drainage. You learn about crows. You are handed the key at a quarter to ten.', go: ['b', 4] }; }],
        ['Get the board to order it', 'You will get on the pitch. It will not be free.', () => { x.fit(2); x.conf(-2); return { say: `You train on the county pitch. The goalposts have been "taken away for painting".` }; }],
        ['Climb the fence', 'The panel will talk about nothing else.', () => { x.all(5); const c = x.r.chance(0.5); if (c) x.conf(-3); return { say: c ? 'Thirty-one men over a fence in the dark. The sprinklers come on at five past eight. All of them.' : 'Thirty-one men over a fence in the dark. The best session you ever took, and nobody saw it.', note: 'Took the panel over the fence for a session in the dark.' }; }]] }),
    b: x => { x.attr(best(x.sq.filter(p => p.line !== 'GK'))[0], 'free', 2); x.all(2); return { say: `${x.v.n} has cut the grass a centimetre shorter on the side your free-taker likes. Nobody was asked to. Nobody says a word.`, note: `Won over ${x.v.n}, which no other manager has done.` }; } },

  dog: { w: 2, cast: x => ({ n: x.r.pick(['Biscuit', 'Sam Maguire', 'Two-Pointer', 'Rua']) }),
    a: x => ({ t: 'A dog has joined the panel', x: `A brown dog has turned up at the last five sessions. He chases every kick-out, and wins about half of them. The lads call him ${x.v.n}. ${x.sel.n} says that he reads the break better than your half-forwards.`, def: 1,
      ch: [['He is on the bus', 'Good for morale. Not for the seats.', () => { x.all(4); x.fans(3); x.v.bus = 1; return { say: `${x.v.n} sits up at the front, beside the driver, and has views on the route.`, go: ['b', 4] }; }],
        ['Training only', 'Everybody needs boundaries.', () => { x.all(2); return { say: 'He waits at the gate on match days. It is the hardest thing you have ever done.', go: ['b', 5] }; }],
        ['Find out who owns him', 'The right thing to do.', () => { x.all(-1); x.conf(1); return { say: 'He belongs to a woman two miles away, who thought that he was at home. She brings him to every home game from now on.' }; }]] }),
    b: x => { if (x.v.bus && x.r.chance(0.35)) { x.conf(-1); return { say: `${x.v.n} has eaten the referee's sandwich. The county has been written to.`, note: `${x.v.n} the dog ate a referee's sandwich.` }; } x.fans(3); return { say: `${x.v.n} is in the team photograph. He is the only one looking at the camera.`, note: `${x.v.n} the dog got into the team photograph.` }; } },

  numbers: { w: 3, cast: x => ({ n: x.r.pick(['Aoife', 'Caolán', 'Sorcha', 'Jude']), age: x.r.int(15, 17) }),
    a: x => ({ t: 'A spreadsheet from a teenager', x: `${x.v.n}, aged ${x.v.age}, has sent you forty pages about your kick-outs. There are colours. There is a section called "Things you keep doing". ${x.sel.n} has read it twice, and has gone quiet.`, def: 1,
      ch: [['Bring the author in for a night', 'It could be useful. It could be a long night.', () => { x.v.go = 1; return { say: `${x.v.n} arrives with a laptop, a parent, and no fear at all.`, go: ['b', 3] }; }],
        ['Send a jersey and a thank-you', 'Kind, and safe.', () => { x.fans(2); return { say: 'You get a reply in four minutes. It has a graph in it.' }; }],
        ['Read out page nine to the defenders', 'Page nine is about the defenders.', () => { const ok = x.r.chance(0.55); x.all(ok ? 1 : -3); for (const p of x.sq.filter(p => ['FB', 'HB'].includes(p.line))) if (ok) x.attr(p, 'tackle', 1); return { say: ok ? 'They hate it. Then they fix it.' : 'They hate it. "Who is picking the team now?" asks the full-back.' }; }]] }),
    b: x => { if (x.r.chance(0.65)) { for (const p of x.sq.filter(p => p.line === 'MF' || p.line === 'GK')) { x.attr(p, 'vision', 2); x.attr(p, 'pass', 2); } return { say: `Your kick-outs have three new calls, and all of them are named after ${x.v.n}'s teachers.`, note: `${x.v.n}, ${x.v.age}, redesigned the kick-outs with a spreadsheet.` }; } x.all(-1); return { say: `It works on paper. On grass the keeper kicks two balls to a man in the other colours. ${x.v.n} has already found the mistake, and it was not in the spreadsheet.` }; } },

  hotel: { w: 2, cast: () => ({}),
    a: x => ({ t: 'There is a wedding in the hotel', x: 'The team hotel for the next away trip has a wedding for three hundred on the same night. The band starts at ten. The best man has already asked if any of your lads can play the spoons.', def: 0,
      ch: [['Find somewhere else', 'The board pays twice. Everybody sleeps.', () => { x.conf(-2); x.fit(4); return { say: 'A guest house, with one bathroom and a rooster. Even so, it is quieter.' }; }],
        ['Stay, and be asleep by ten', 'It will be fine. It will probably be fine.', () => { const ok = x.r.chance(0.5); x.fit(ok ? 2 : -5); return { say: ok ? 'The band is terrible, and packs up at eleven.' : 'The band is excellent. "Rock the Boat" goes on for twenty-five minutes.' }; }],
        ['Bring the panel in for the first dance', 'One hour, no drink, best behaviour.', () => { x.fans(6); x.all(4); x.fit(-3); return { say: 'Thirty-four men in tracksuits around a dance floor. The bride\'s granny will not let go of the goalkeeper.', note: 'Brought the whole panel to a stranger\'s wedding for one dance.' }; }]] }) },

  lake: { w: 2, cast: x => (x.W.wk <= 10 ? { n: x.r.pick(['Dr. Oonagh Pell', 'Fiachra from the university', 'a man called Storm']) } : null),
    a: x => ({ t: 'Six minutes in the lake', x: `${x.v.n[0].toUpperCase() + x.v.n.slice(1)} says that cold water will bring the legs back twice as quickly. The lake is four degrees. The physio says that it might help. The goalkeeper says that he cannot swim.`, def: 2,
      ch: [['Everyone in, and you first', 'It helps the legs. You will not feel your own.', () => { x.fit(8); x.all(3); const s = x.r.chance(0.3); if (s) x.away(x.r.pick(x.sq.filter(p => p.gen && fit(p) && !on(x, p))) , 1); return { say: s ? 'You make a sound that nobody will ever let you forget. One of the lads has a cold for a week.' : 'You make a sound that nobody will ever let you forget.', note: 'Led the panel into a lake in winter.' }; }],
        ['Anyone who wants to', 'Half of them will. The other half will hold the towels.', () => { x.fit(4); x.all(1); return { say: 'Eleven go in. Twenty-three give advice.' }; }],
        ['A warm bath, like normal people', 'No harm done.', () => { x.fit(2); return { say: 'There is one bath. There is a rota for the bath.' }; }]] }) },

  cousins: { w: 2, cast: x => { const c = near(x), p = pickP(x, q => q.gen, 12); return c && p ? { ...c, ...p } : null; },
    a: x => ({ t: 'Cousins on both sides', x: `${x.p.n}'s first cousin is on the ${x.rc.name} panel. They share a car to work every day. ${x.rv?.n || 'Their manager'} has made a joke about it on the radio, and it was a good one.`, def: 1,
      ch: [['Ask him what the cousin says', 'He may tell you something. He may not like it.', () => { x.mo(x.p, -8); const ok = x.r.chance(0.5); if (ok) x.sq.forEach(p => { if (x.r.chance(0.3)) x.attr(p, 'vision', 1); }); return { say: ok ? 'He looks at his shoes, and tells you about their kick-outs.' : '"He says that you ask a lot of questions," says ' + surname(x.p.n) + '.', go: ['b', 4] }; }],
        ['Say nothing. Trust him', 'It costs you nothing.', () => { x.mo(x.p, 8); return { say: 'He had been waiting for you to ask. You see him notice that you have not.', go: ['b', 4] }; }],
        ['Answer the joke with a better one', 'You need a better one.', () => { const ok = x.r.chance(0.5); x.fans(ok ? 5 : -2); x.rel(ok ? 1 : -1); return { say: ok ? '"He says that the car is quieter on Mondays." It is played on every station in the province.' : 'You explain the joke halfway through. There is a pause on the line.' }; }]] }),
    b: x => { x.mo(x.p, 4); return { say: `${x.p.n} and the cousin have stopped talking about football in the car. They have started on politics, and the car is now much worse.` }; } },

  reunion: { w: 2, cast: x => ({ yrs: x.r.pick([25, 30, 40, 50]) }),
    a: x => ({ t: 'The old team is coming back', x: `It is ${x.v.yrs} years since the county won that provincial title, and the old team will be on the pitch at half-time in your next home game. Their captain would like five minutes in your dressing room beforehand. He says five minutes.`, def: 1,
      ch: [['Give him the floor', 'It might be the best speech they ever hear.', () => { const ok = x.r.chance(0.6); x.all(ok ? 6 : -2); x.fans(3); return { say: ok ? 'He talks for ninety seconds, about one tackle, by a man who is not there any more. Nobody moves.' : 'He talks for thirty-five minutes. There are slides.', note: ok ? 'An old captain gave the best speech your dressing room ever heard.' : null }; }],
        ['Let him hand out the jerseys', 'Quick, and it means something.', () => { x.all(3); return { say: 'He has a word for each of them. For the corner-back it is a very short word.' }; }],
        ['Shake hands in the tunnel', 'You have a routine.', () => { x.fans(-3); x.fit(1); return { say: 'He says that he understands. In his day they had no routine, and a bucket.' }; }]] }) },

  hospice: { w: 2, cast: x => pickP(x, p => on(x, p), 8),
    a: x => ({ t: 'Shave or dye', x: `The hospice is raising money, and ${x.p.n} has told them that the whole panel will shave their heads if the county gives fifty thousand. He has told them before telling you. The county has given forty-eight.`, def: 0,
      ch: [['Put in the last two thousand yourself', 'You have made a lot of friends, and thirty-four enemies.', () => { x.fans(8); x.all(2); return { say: 'The clippers come out in the clubhouse. Several of them have very strange heads.', go: ['b', 3] }; }],
        ['Wait and see', 'It will get there without you.', () => { x.fans(4); x.all(2); return { say: 'It passes fifty at teatime. The goalkeeper cries, and says that it is the light.', go: ['b', 3] }; }],
        ['Offer your own head instead', 'Leave the players out of it.', () => { x.fans(5); x.mo(x.p, 4); return { say: 'It raises more than anyone expected. You did not know about the bump, either.', note: 'Shaved your head for the hospice.' }; }]] }),
    b: x => { x.all(2); return { say: 'You can no longer tell your half-backs apart from the line. Neither can the other side, who mark the wrong man for twenty minutes.', note: 'The whole panel shaved their heads for the hospice.' }; } },

  mass: { w: 2, cast: x => ({ n: x.r.pick(['Fr. Malachy', 'Canon Tully', 'Fr. Emeka']) }),
    a: x => ({ t: 'The car park on Sunday', x: `Your Sunday session has filled the church car park for a month. ${x.v.n} mentioned it from the altar, and he used your name. Then he mentioned your full-forward line, which was not needed.`, def: 0,
      ch: [['Move the session back an hour', 'An hour in bed for some. An hour less at home for others.', () => { x.fans(2); x.fit(1); return { say: `${x.v.n} thanks you from the altar. The full-forward line is still in his prayers.` }; }],
        ['Ask him to say a few words to the lads', 'He was a fair corner-back, they say.', () => { const ok = x.r.chance(0.6); x.all(ok ? 4 : 1); return { say: ok ? `${x.v.n} does not mention God once. He mentions tracking your man eleven times.` : `${x.v.n} asks the panel to reflect. Six of them fall asleep.`, note: ok ? `${x.v.n} gave the panel a sermon on tracking back.` : null }; }],
        ['Say that football is a religion too', 'It will be quoted.', () => { x.fans(x.r.chance(0.5) ? 5 : -5); x.conf(-1.5); return { say: 'It is on the front of the paper, over a photograph of you looking up at the sky. You were looking at a kick-out.' }; }]] }) },

  newyork: { w: 2, cast: x => (x.W.wk <= 12 ? {} : null),
    a: x => ({ t: 'An invitation from New York', x: `The county association in New York has offered to fly six of the panel over for a dinner. It will pay for a gym floor. It is on a Thursday, and you train on a Friday.`, def: 2,
      ch: [['Send six of them', 'The board will be thrilled. Six pairs of legs will not.', () => { x.conf(5); best(x.sq.filter(fit)).slice(0, 6).forEach(p => { tired(p, -14); x.mo(p, 6); }); return { say: 'They sleep on the plane, on the bus, and in the video session.', go: ['b', 6] }; }],
        ['Go yourself', 'You miss a week. You can sing.', () => { x.conf(3); x.fit(-2); return { say: 'You sing. They pay for the gym floor on condition that you do not do it again.', go: ['b', 6] }; }],
        ['Send a video of the panel saying hello', 'It is nearly the same. It is not the same.', () => { x.conf(-1); return { say: 'It is played twice, because the sound does not work the first time.' }; }]] }),
    b: x => { x.sq.forEach(p => { if (x.r.chance(0.5)) x.attr(p, 'strength', 1); }); return { say: 'The new gym floor is down. There is a plaque on it with forty names, and eleven of them are Pat.', note: 'New York paid for a new gym floor.' }; } },

  kicking: { w: 3, cast: x => { const c = x.sq.filter(p => fit(p) && p.line !== 'GK').sort((a, b) => b.a.range - a.a.range); return c.length > 3 && { pid: c[0].id, qid: c[x.r.int(1, 3)].id }; },
    a: x => ({ t: 'Twenty balls from the arc', x: `${x.p.n} and ${x.q.n} have been arguing about who is the better kicker since January. They want to settle it: twenty balls each from outside the arc, in front of everybody. The loser washes the bibs until summer.`, def: 0,
      ch: [['Hold it on Friday, and sell tickets', 'The public gets a night out, and the club gets a new roof.', () => { x.fans(6); x.v.p = 1; return { say: 'Two thousand people turn up to watch two men kick a ball. There is a burger van.', go: ['b', 1] }; }],
        ['After training, with the gate closed', 'Just football.', () => { x.all(3); return { say: 'Nobody goes home. Somebody has brought a deckchair.', go: ['b', 1] }; }],
        ['Tell them to do it in a match', 'You are not running a circus.', () => { x.mo(x.p, -2); x.mo(x.q, -2); x.attr(x.p, 'range', 1); x.attr(x.q, 'range', 1); return { say: 'They stay behind anyway, when you have gone home. You see the lights from the road.' }; }]] }),
    b: x => { const a = x.r.int(11, 18), b = x.r.int(10, 18), w = a >= b ? x.p : x.q, l = a >= b ? x.q : x.p; x.attr(w, 'range', 3); x.attr(l, 'range', 2); x.mo(w, 6); return { say: `${w.n} wins it, ${Math.max(a, b) + (a === b ? 1 : 0)} to ${Math.min(a, b)}. ${l.n} has already been seen with the bibs.`, note: `${w.n} beat ${l.n} in the great kicking contest.` }; } },

  quiet: { w: 3, cast: x => pickP(x, p => p.gen && p.age <= 21, 8),
    a: x => ({ t: `${x.p.n} does not speak`, x: `${x.p.n}, ${x.p.age}, has been on the panel for two months. Nobody has heard him say anything. He is always first in and last out. ${x.sel.n} thinks that he is shy. The physio thinks that he may be a spy.`, def: 0,
      ch: [['Drive him home, and say nothing either', 'Forty minutes of road.', () => { x.mo(x.p, 14); return { say: 'At his gate he says, "Thanks." It is the best conversation you have had all week.', go: ['b', 4] }; }],
        ['Put him in a room with the loudest man on the panel', 'It works, or it does not.', () => { const ok = x.r.chance(0.5); x.mo(x.p, ok ? 10 : -10); x.all(ok ? 2 : 0); return { say: ok ? 'By Sunday they are finishing each other\'s sentences. One of them is, anyway.' : 'He asks, in writing, for another room.', go: ['b', 5] }; }],
        ['Leave him be. He is here to play football', 'He does not seem to mind.', () => { x.better(x.p, 1); return { say: 'He nods at you on Thursday. It is a good nod.' }; }]] }),
    b: x => { if ((x.p.mo ?? 60) > 45 && x.r.chance(0.7)) { x.all(4); x.better(x.p, 2); return { say: `Four down at half-time in a practice game, ${x.p.n} stands up and talks for a minute. Nobody can believe it. They win by six.`, note: `${x.p.n} finally spoke, and the whole dressing room listened.` }; } return { say: `${x.p.n} still has not said much. His marker says that it is very unsettling.` }; } },

  exams: { w: 2, cast: x => (x.W.wk >= 12 && x.W.wk <= 20 ? pickP(x, p => p.gen && p.age <= 22, 8) : null),
    a: x => ({ t: `${x.p.n} has an exam`, x: `${x.p.n} has a final exam at nine o'clock on Monday, and a match on Sunday. He has the notes in his gear bag. He has not opened them, and neither has the bag.`, def: 1,
      ch: [['Leave him at home to study', 'He misses a week. He may thank you when he is forty.', () => { x.away(x.p, 1); x.mo(x.p, -2); return { say: 'He listens to the match with a highlighter in his hand.', go: ['b', 3] }; }],
        ['Get the panel to teach him on the bus', 'There are two teachers, a vet and an engineer on it.', () => { x.all(2); x.v.bus = 1; return { say: 'By the third roundabout the full-back line is arguing about Keynes.', go: ['b', 3] }; }],
        ['It is only an exam', 'His mother has your number.', () => { x.mo(x.p, 3); x.conf(-1); x.v.no = 1; return { say: 'His mother does have your number.', go: ['b', 3] }; }]] }),
    b: x => { const ok = x.r.chance(x.v.no ? 0.35 : x.v.bus ? 0.6 : 0.85); x.mo(x.p, ok ? 10 : -6); if (ok) x.better(x.p, 1); return { say: ok ? `${x.p.n} has passed. He got sixty-one per cent, and he has told everyone, including the referee.` : `${x.p.n} has to repeat it in August. He is looking at you as if you had set the paper.`, note: ok && x.v.bus ? `The panel got ${x.p.n} through his exams on the bus.` : null }; } },

  behind: { w: 3, cast: near,
    a: x => ({ t: 'A game that never happened', x: `${x.rv?.n || 'Their manager'} has rung. ${x.rc.name} would like a challenge match on Wednesday. No crowd, no press, no score kept. "And if anybody asks," says the voice, "we were never there."`, def: 1,
      ch: [['Play your strongest team', 'A real test, and a real risk.', () => { best(x.sq.filter(fit)).slice(0, 15).forEach(p => { tired(p, -8); x.better(p, 0.6); }); const h = x.r.chance(0.2), p = h && x.r.pick(best(x.sq.filter(q => fit(q) && q.gen)).slice(0, 10)); if (p) x.away(p, 2); x.rel(1); return { say: p ? `Nobody keeps the score. You lose by two. ${p.n} goes home with a bag of ice.` : 'Nobody keeps the score. You win by three.', go: ['b', 4] }; }],
        ['Play the subs, and watch theirs', 'They will notice. They are probably doing the same.', () => { x.sq.filter(p => fit(p) && !on(x, p)).forEach(p => { x.better(p, 0.8); x.mo(p, 4); }); return { say: 'They are doing the same. Thirty substitutes play the game of their lives in front of nobody.', go: ['b', 4] }; }],
        ['Say that you are washing your hair', 'You do not want them to see anything.', () => { x.rel(-1); x.fit(3); return { say: 'There is a silence. "All of you?" asks the voice.' }; }]] }),
    b: x => { if (x.r.chance(0.5)) { x.conf(-1); return { say: `The game that never happened is in ${x.press.at}, with the score, both teams and a photograph of you eating a sandwich.` }; } return { say: `Nobody has said a word about the game with ${x.rc.name}. It is the best kept secret in the history of the county, which is not saying much.`, note: `Played ${x.rc.name} in a game that never happened.` }; } },

  kitman: { w: 2, cast: x => ({ n: x.r.pick(['Podge', 'Dessie Bibs', 'Concepta', 'Wee Hugh']) }),
    a: x => ({ t: `${x.v.n} has resigned`, x: `${x.v.n} has done the gear for nineteen years, and has put a letter under your door. Somebody left thirty-four wet jerseys inside out. "Inside out," says the letter, and it is underlined three times.`, def: 0,
      ch: [['The whole panel washes the gear for a week', 'They will learn. The gear will suffer.', () => { x.all(-1); x.v.ok = 1; return { say: 'Everything is pink. All of it. Even the balls are a little pink.', go: ['b', 1] }; }],
        ['Call to the house with a bottle of something', 'It may take a while.', () => { x.v.ok = x.r.chance(0.75) ? 1 : 0; return { say: 'You are shown a photograph of every jersey since 2008. You ask good questions.', go: ['b', 1] }; }],
        ['Accept it', 'Nobody is bigger than the county.', () => { x.all(-4); x.fans(-2); return { say: 'The next match is played in odd socks. The panel does not blame the socks.' }; }]] }),
    b: x => { if (x.v.ok) { x.all(5); return { say: `${x.v.n} is back. The jerseys are hanging in order of number, the right way out, and nobody dares to touch them.`, note: `Talked ${x.v.n} out of resigning over inside-out jerseys.` }; } x.all(-2); return { say: `${x.v.n} is thinking about it. The washing is not thinking about it. The washing has begun to smell.` }; } },

  awayshirt: { w: 2, cast: x => ({ col: x.r.pick(['salmon', 'mustard', 'a very bright lilac', 'camouflage']) }),
    a: x => ({ t: 'The new away jersey', x: `The sponsor has sent over the design for the away jersey. It is ${x.v.col}. ${x.chair.n} says that the money is very good, and that you do not have to look at it from the front.`, def: 1,
      ch: [['Wear it with pride', 'The board will be happy. The lads will be cold on you.', () => { x.conf(4); x.all(-2); return { say: 'Your corner-back asks if he could play in a coat.', go: ['b', 6] }; }],
        ['Let the players pick from three', 'Fair, and slower.', () => { x.all(3); x.conf(1); return { say: 'The vote goes to a third count. There are allegations.' }; }],
        ['Say no in public', 'The county colours are the county colours.', () => { x.fans(6); x.conf(-4); return { say: `"Over my dead body" is on a banner by Sunday. The sponsor would like a word with ${x.chair.n}.`, note: `Refused to let the county play in ${x.v.col}.` }; }]] }),
    b: x => { if (x.r.chance(0.55)) { x.fans(5); x.conf(2); return { say: `The ${x.v.col.replace('a very bright ', '')} jersey has sold out. People are wearing it to weddings.`, note: `Made ${x.v.col.replace('a very bright ', '')} fashionable.` }; } x.fans(-2); return { say: 'A sheep farmer has bought forty of them for the lambs. He has sent photographs.' }; } },

  captainsbook: { w: 2, cast: x => pickP(x, p => on(x, p) && p.age >= 27, 4),
    a: x => ({ t: 'The black notebook', x: `${x.p.n} keeps a black notebook, and writes in it after every session. The whole panel is dying to know what is in it. He left it on the treatment table tonight. You are alone with it.`, def: 0,
      ch: [['Hand it back, closed', 'He will know.', () => { x.mo(x.p, 12); return { say: 'He looks at the notebook, and at you. "Page forty," he says. "You can read page forty."', go: ['b', 2] }; }],
        ['Read one page', 'Only one.', () => { x.v.peek = 1; return { say: 'It is a drawing of the kick-out you have been trying to explain for a year. It is much better than yours.', go: ['b', 2] }; }],
        ['Leave it where it is', 'You saw nothing.', () => { x.all(1); return { say: 'By Thursday the notebook has a small padlock on it.' }; }]] }),
    b: x => { for (const p of x.sq) if (x.r.chance(0.4)) x.attr(p, 'vision', 1); if (x.v.peek) { x.mo(x.p, x.r.chance(0.5) ? 5 : -6); return { say: `You use the drawing on Tuesday. ${x.p.n} says nothing, and puts up one eyebrow.` }; } x.all(2); return { say: `You ask ${x.p.n} to teach page forty to the rest of them. He brings a pointer.`, note: `${x.p.n}'s black notebook changed how the team kicks out.` }; } },
};

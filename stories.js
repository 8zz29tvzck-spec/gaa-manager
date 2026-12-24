// Storylines: branching arcs that run over several weeks, cast with the people in your own save. No DOM here.
// Each career shuffles its own deck, and endings depend on your choices, on who is involved and on luck.
// Real players only ever get harmless parts. Anything that puts a player in a bad light, or takes one away, is cast
// with generated players and invented people.
import { SCANDALS } from './scandals.js?v=20261224173726';
import { TALES } from './tales.js?v=20261224173726';
import { CONFIG } from './config.js?v=20261224173726';
import { rng, hash } from './rng.js?v=20261224173726';
import { ratingFor } from './gen.js?v=20261224173726';
import { squadOf } from './world.js?v=20261224173726';
import * as UNI from './universe.js?v=20261224173726';
import { mood } from './voices.js?v=20261224173726';

const { clamp, he, his, surname } = UNI;
const cap = s => s[0].toUpperCase() + s.slice(1);
const state = W => W.uni.st || (W.uni.st = { n: 0, act: [], used: [], past: [], last: -9 });

// Everything a storyline can read or change.
function ctx(W, s, tag) {
  const u = W.uni, v = s.v, sq = squadOf(W, W.user), t = W.teams[W.user];
  return {
    W, v, t, sq, r: rng(hash(W.seed, 'story', s.id, s.y, s.at, tag)), chair: u.cast.chair, press: u.cast.press, sel: u.cast.sel,
    p: W.players[v.pid], q: W.players[v.qid], rv: UNI.managerOf(W, v.cty), rc: W.teams[v.cty],
    conf: d => { W.board.conf = clamp(W.board.conf + d, 0, 100); }, fans: d => { u.fans = clamp(u.fans + d, 0, 100); },
    mo: (p, d) => mood(W, p, d), all: d => sq.forEach(p => mood(W, p, d)),
    away: (p, wk) => { if (p) p.inj = Math.max(p.inj, wk); }, better: (p, d) => { UNI.shift(p, d); p.pot = Math.max(p.pot, ratingFor(p)); },
    attr: (p, k, d) => { p.a[k] = clamp(p.a[k] + d, 1, 99); }, fit: d => sq.forEach(p => { p.cond = clamp(p.cond + d, 40, 100); }),
    rel: d => { const c = UNI.managerOf(W, v.cty); if (c) c.rel = clamp(c.rel + d, -5, 5); },
    note: x => UNI.chron(W, 'story', x), mark: () => { v.g0 = u.tot?.g || 0; v.w0 = u.tot?.w || 0; },
    since: () => ({ g: (u.tot?.g || 0) - (v.g0 || 0), w: (u.tot?.w || 0) - (v.w0 || 0) }),
  };
}
const best = ps => ps.slice().sort((a, b) => ratingFor(b) - ratingFor(a));
const fit = p => p && !p.inj;
const starter = (W, p) => W.teams[W.user].sheet?.xi.includes(p.id);
const rival = x => { const div = x.t.div, ids = Object.keys(x.W.teams).filter(id => id !== x.W.user && UNI.managerOf(x.W, id) && (UNI.isDerby(id, x.W.user) || (div && x.W.teams[id].div === div))); return ids.length ? { cty: x.r.pick(ids) } : null; };

// Each arc: w = how likely it is to be dealt, cast(x) picks the people (null = can't run now), then named steps from 'a'.
// A step returns { t, x, ch } for a decision, or { say } when something simply happens. ch rows: [label, what it means, fn].
// A choice returns { say, go: [next step, weeks until it], note }. The first choice listed in def is what your selector picks if you don't.
export const ARCS = {
  lastyear: { w: 3, cast: x => { const c = best(x.sq.filter(p => p.age >= 32 && fit(p))).slice(0, 3); return c.length && { pid: x.r.pick(c).id }; },
    a: x => ({ t: `${x.p.n} makes up his mind`, x: `${x.p.n}, ${x.p.age}, waits until the car park is empty. "This is my last year. I wanted you to hear it before the lads." He asks how you want to handle it.`, def: 1,
      ch: [['Give him a proper send-off', 'A lift for the panel and the public. Every week is a little bit about him.', () => { x.all(3); x.fans(5); x.mo(x.p, 12); return { say: `The announcement goes out with an old photo of ${x.p.n} in a jersey two sizes too big. The phones do not stop.`, go: ['big', 5] }; }],
        ['Keep it between the two of you', 'No fuss. They will find out in time.', () => { x.mo(x.p, 6); return { say: 'You shake on it. Nobody else needs to know yet.', go: ['leak', 4] }; }],
        ['Talk him into one more year', 'He may agree. He may resent being asked.', () => { if (x.r.chance(0.45)) { x.mo(x.p, 8); x.v.stay = 1; return { say: 'A long silence, then a grin. "One more. But you owe me."', go: ['big', 6] }; } x.mo(x.p, -8); return { say: 'He shakes his head. "I told you because I trusted you to hear it."', go: ['big', 6] }; }]] }),
    leak: x => { x.all(-1); return { say: `${x.press.n} has the story in ${x.press.at} before breakfast: ${x.p.n} is finishing up. The panel read it on their phones.`, go: ['big', 3] }; },
    big: x => ({ t: `One last thing from ${x.p.n}`, x: `${x.p.n} has asked for a word. The under-12s from his club are coming to training on Thursday, and he wants to run the session himself.`, def: 0,
      ch: [['Hand him the whistle', 'You lose a session. Nobody will ever forget it.', () => { x.all(4); x.fit(-3); x.fans(3); return { say: 'Forty children, one full-back in goals, and the best evening of the year.', note: `${x.p.n} ran one last session with the under-12s from home.` }; }],
        ['Half an hour, then back to work', 'A bit of both.', () => { x.all(1.5); return { say: 'Half an hour becomes fifty minutes. You let it go.', note: `${x.p.n} played out his last season under you.` }; }]] }) },

  bolter: { w: 4, cast: x => { const c = best(x.sq.filter(p => p.age <= 22 && fit(p) && !starter(x.W, p) && p.line !== 'GK')).slice(0, 5); return c.length && { pid: x.r.pick(c).id }; },
    a: x => ({ t: `${x.p.n} is roasting the first team`, x: `Third session running, ${x.p.n}, ${x.p.age}, has been the best player in the A v B game. ${x.r.pick(['The backs have stopped laughing.', 'Two of the senior men have asked who the young lad is.', `${x.sel.n} wants him in on Sunday.`])}`, def: 1,
      ch: [['Tell him he will get his chance', 'Get him into the next three games and see. Break the promise and he will remember.', () => { x.mo(x.p, 10); x.v.g = x.p.sc.apps; return { say: `You tell him to ring home. Put ${x.p.n} on the pitch in the next few weeks.`, go: ['b', 4] }; }],
        ['Not yet. A winter of gym work first', 'Slower and safer.', () => { x.better(x.p, 1); x.attr(x.p, 'strength', 3); return { say: 'He nods, and is in the gym at six the next morning.' }; }],
        ['Use him to sting the seniors', 'It might lift them. It might not.', () => { x.r.chance(0.5) ? x.all(3) : x.all(-3); return { say: `You read out the A v B stats in front of everyone. Nobody makes eye contact with ${surname(x.p.n)}.` }; }]] }),
    b: x => { const n = x.p.sc.apps - x.v.g; if (!n) { x.mo(x.p, -16); return { say: `${x.p.n} has not seen a minute. He has stopped staying behind after training.`, note: `Promised ${x.p.n} a chance and did not give it.` }; } const good = x.r.chance(0.45 + Math.min(n, 3) * 0.12); x.better(x.p, good ? 4 : 1); x.mo(x.p, 6); return { say: good ? `${x.p.n} looks like he has been at this level for years.` : `${x.p.n} is finding it quick at this level, but he is learning.`, note: good ? `Gave ${x.p.n} his chance at ${x.p.age}, and he took it.` : null }; } },

  shifts: { w: 3, cast: x => { const c = x.sq.filter(p => fit(p) && p.age >= 22 && p.gen); return c.length && { pid: x.r.pick(best(c).slice(0, 6)).id, job: x.r.pick(['nurse', 'garda', 'chef', 'dairy farmer', 'paramedic']) }; },
    a: x => ({ t: `${x.p.n} is running on empty`, x: `${x.p.n} is a ${x.v.job}, and he has come straight from nights to training for a fortnight. He fell asleep during the video session. Nobody woke him.`, def: 1,
      ch: [['Give him two weeks off', 'He misses the next couple of games.', () => { x.away(x.p, 2); x.mo(x.p, 14); return { say: 'He looks at you as if you had handed him a cup.', go: ['b', 4] }; }],
        ['Build his training around his roster', 'More work for you and your selector.', () => { x.mo(x.p, 8); x.conf(-0.5); x.v.ok = 1; return { say: `${x.sel.n} draws up a new plan on the back of a roster sheet.`, go: ['b', 5] }; }],
        ['Tell him everyone is tired', 'Costs nothing today.', () => { x.mo(x.p, -10); x.v.bad = 1; return { say: 'He nods and ties his laces.', go: ['b', 3] }; }]] }),
    b: x => { if (x.v.bad && x.r.chance(0.6)) { x.away(x.p, 3); x.all(-2); return { say: `${x.p.n} has done a hamstring. The physio does not say "I told you so". The physio does not have to.` }; } x.better(x.p, 1.5); return { say: `${x.p.n} is training better than ever, and has told the whole panel why.`, note: `Worked training around ${x.p.n}'s job, and he never forgot it.` }; } },

  clubgame: { w: 3, cast: x => { const c = best(x.sq.filter(p => fit(p) && p.club)).slice(0, 10); return c.length && { pid: x.r.pick(c).id }; },
    a: x => ({ t: `${x.p.club} want their man`, x: `${x.p.club} have a league game this week and they are short. The chairman has rung you, the board and the parish priest. ${x.p.n} says he will do whatever you decide.`, def: 0,
      ch: [['Let him play', 'The clubs will love you for it. His legs will be heavy.', () => { x.p.cond = clamp(x.p.cond - 22, 40, 100); x.conf(3); x.mo(x.p, 7); const h = x.r.chance(0.14); if (h) x.away(x.p, 2); return { say: h ? `He kicks five points, tweaks a groin and apologises for a week.` : `He kicks five points and is back at county training the next night.` }; }],
        ['Half an hour, no more', 'A compromise nobody really likes.', () => { x.p.cond = clamp(x.p.cond - 10, 40, 100); x.conf(0.5); return { say: 'He comes on at half-time. It becomes thirty-eight minutes.' }; }],
        ['No. He is yours this month', 'Fresh legs. The clubs will remember.', () => { x.conf(-3.5); x.mo(x.p, -5); return { say: `${x.p.club} lose by a point. You hear about it at the next county board meeting. At length.`, go: ['b', 5] }; }]] }),
    b: x => { if (x.r.chance(0.5)) { x.conf(-2); return { say: `Three club delegates raise "access to county players" under any other business. ${x.chair.n} sighs for a full minute.` }; } return { say: `${x.p.club} have won three on the trot without him. The chairman is suddenly very friendly.` }; } },

  jersey: { w: 3, cast: x => { const c = x.sq.filter(p => fit(p)); for (const l of x.r.chance(0.5) ? ['FF', 'HB'] : ['MF', 'HF']) { const b = best(c.filter(p => p.line === l)); if (b.length > 3) return { pid: b[x.r.int(0, 1)].id, qid: b[2].id }; } return null; },
    a: x => ({ t: 'Two men, one jersey', x: `${x.p.n} and ${x.q.n} want the same jersey, and training has become a two-man contest with twenty-eight witnesses. ${x.sel.n} thinks it is the best thing to happen all year. The physio does not.`, def: 0,
      ch: [['Let them at it', 'Both should improve. One might get hurt.', () => { x.better(x.p, 1.5); x.better(x.q, 2); const h = x.r.chance(0.2); if (h) x.away(x.q, 2); return { say: h ? `The standard goes through the roof until ${x.q.n} pulls up holding his thigh.` : 'The standard goes through the roof. They have started staying behind to practise together.' }; }],
        [`Tell them ${x.p.n} is the man`, 'Clear, but hard on the other lad.', () => { x.mo(x.p, 8); x.mo(x.q, -10); return { say: `${surname(x.q.n)} says he understands. He does not look like he understands.`, go: ['b', 4] }; }],
        ['Find a place for both', 'Ask one of them to learn a new role.', () => { x.attr(x.q, 'pass', 4); x.attr(x.q, 'tackle', 4); x.mo(x.q, 4); return { say: `${x.q.n} spends a fortnight learning a new job and starts to enjoy it.` }; }]] }),
    b: x => { if (x.r.chance(0.5)) { x.mo(x.q, 14); x.better(x.q, 3); return { say: `${x.q.n} knocks on your door. "You were right. I was coasting." He has been the best player at training since.`, note: `${x.q.n} turned being dropped into the making of him.` }; } return { say: `${x.q.n} keeps his head down. The rest of them have noticed how quiet he is.` }; } },

  boots: { w: 2, cast: x => { const c = x.sq.filter(p => fit(p) && ['FF', 'HF'].includes(p.line)); return c.length && { pid: x.r.pick(best(c).slice(0, 5)).id, n: x.r.pick(['Batty Moynagh', 'Old Hughie', 'Packie Joe Tormey', 'the Master Creegan']) }; },
    a: x => ({ t: 'A man at the gate', x: `A man in his seventies has watched four sessions from the gate. Tonight he comes in, hands ${x.p.n} a ball and says, "You're leaning back, son." ${cap(x.v.n)} says he could fix the whole forward line in a month. Nobody knows who he is.`, def: 1,
      ch: [['Give him the forwards on Tuesdays', 'He could be a genius. He could be a man at a gate.', () => { x.v.go = 1; return { say: 'He arrives with one bag of footballs and no whistle.', go: ['b', 4] }; }],
        ['Thank him, and get on with it', 'You have a coach for that.', () => ({ say: 'He nods, picks up his flask and wishes you luck. You feel you have been marked down for something.' })]] }),
    b: x => { if (x.r.chance(0.62)) { x.sq.filter(p => ['FF', 'HF'].includes(p.line)).forEach(p => { x.attr(p, 'range', 4); x.attr(p, 'free', 2); }); x.all(2); return { say: `It turns out ${x.v.n} has been right about everything. The forwards are kicking from the arc as if it were the small square.`, note: `A stranger called ${x.v.n} walked in off the road and taught your forwards to kick.` }; } x.mo(x.p, -5); return { say: `${cap(x.v.n)} has the forwards kicking off the wrong foot "for balance". Your selector quietly takes the bag of balls back.` }; } },

  spy: { w: 3, cast: rival,
    a: x => ({ t: 'A drone over training', x: `There was a drone above the pitch last night. A young lad in the ditch says he was "testing it for his cousin", and his cousin lives in ${x.rc.name}. ${x.rv?.n || 'Their manager'} has not rung back.`, def: 2,
      ch: [['Say it in public', 'Your panel will love it. You make an enemy.', () => { x.all(4); x.rel(-3); x.fans(3); return { say: `"I'd say they got a grand view of our cones." ${x.rc.name} call it "disappointing".`, go: ['b', 4] }; }],
        ['Stage a fake session', 'Train nonsense for one night and hope they film it.', () => { x.v.fake = 1; x.fit(4); return { say: 'Fourteen men in the full-forward line and a goalkeeper taking sideline balls. The drone stays for an hour.', go: ['b', 4] }; }],
        ['Forget about it', 'You have a match to prepare for.', () => { x.rel(1); return { say: 'You buy the young lad a bag of chips and send him home.' }; }]] }),
    b: x => { if (x.v.fake) { const ok = x.r.chance(0.6); if (ok) { x.all(5); x.fans(3); } return { say: ok ? `${x.rc.name} have been seen practising how to defend fourteen full-forwards. Your players cannot breathe for laughing.` : `${x.rc.name} never mention it. You will never know.`, note: ok ? `Fooled a ${x.rc.name} drone with fourteen full-forwards.` : null }; } x.rel(-1); return { say: `${x.rv?.n || 'The manager'} brings it up in every interview now. "We didn't need a drone, to be honest."` }; } },

  selector: { w: 2, cast: x => { const v = rival(x); return x.W.year > CONFIG.startYear || x.W.wk > 8 ? v : null; },
    a: x => ({ t: `${x.sel.n} has been offered a job`, x: `${x.sel.n}, your selector and the only one who tells you the truth, has been sounded out by ${x.rc.name} for the top job next year. ${cap(he(x.sel))} has not said yes. ${cap(he(x.sel))} wants to know what you think.`, def: 1,
      ch: [['Beg', 'You need this voice beside you.', () => { const ok = x.r.chance(0.6); if (ok) { x.sel.a = Math.min(19, x.sel.a + 2); x.all(2); return { say: `"I only wanted to be asked," says ${x.sel.n}, and stays.`, note: `${x.sel.n} turned down ${x.rc.name} to stay on your sideline.` }; } return { say: '"I appreciate that. I do." The silence tells you the rest.', go: ['b', 3] }; }],
        ['Tell ' + (x.sel.g === 'F' ? 'her' : 'him') + ' to take it', 'You lose a selector and gain a friend in another county.', () => { x.v.warm = 1; return { say: 'You shake hands for longer than either of you expected.', go: ['b', 2] }; }]] }),
    b: x => { const old = x.sel.n; UNI.installManager(x.W, x.v.cty, { n: old, g: x.sel.g, a: x.sel.a, tm: x.v.warm ? 'gent' : 'needle', rel: x.v.warm ? 4 : -2 }); x.W.uni.cast.sel = { n: x.r.pick(['Mossie Tarpey', 'Gabriel Conaty', 'Dinny Roughan', 'Pius McElvaney']), g: 'M', a: x.r.int(7, 15) }; return { say: `${old} is the new ${x.rc.name} manager. ${x.W.uni.cast.sel.n} comes in as your selector.`, note: `${old} left your sideline to manage ${x.rc.name}${x.v.warm ? ', with your blessing' : ''}.` }; } },

  podcast: { w: 3, cast: x => ({ n: x.r.pick(['Jackser Moylan', 'Big Con Treanor', 'Fr. Pat Lafferty', 'Sonny Cusker']) }),
    a: x => ({ t: 'An old manager has a podcast', x: `${x.v.n}, who managed this county many years ago, has started a podcast. Episode one is called "Where It Went Wrong", and it is mostly about you. Your players have all listened to it. They are pretending they have not.`, def: 1,
      ch: [['Go on it', 'Brave. It could go very well or very badly.', () => { const ok = x.r.chance(0.55); x.fans(ok ? 8 : -5); x.all(ok ? 3 : -2); return { say: ok ? 'You are funny, honest and gone in forty minutes. It is the most listened-to episode they will ever make.' : 'You say the word "process" eleven times. Somebody has counted.', note: ok ? `Went on ${x.v.n}'s podcast and won the room.` : `Went on ${x.v.n}'s podcast. Said "process" eleven times.` }; }],
        ['Say nothing', 'It will blow over, probably.', () => { x.fans(-1.5); return { say: 'Episode two is about your kick-outs.', go: ['b', 4] }; }],
        ['Play it in the dressing room', 'Us against the world.', () => { x.all(5); x.conf(-1); return { say: 'You play four minutes of it before training. Nobody says a word. It is the best session of the year.' }; }]] }),
    b: x => { x.mark(); const run = x.W.uni.run || 0; if (run > 0) { x.fans(3); return { say: `${x.v.n} has moved on to complaining about parking at the county ground.` }; } x.conf(-2); return { say: `The board chair has started listening. "He makes some good points," says ${x.chair.n}, and then looks at the floor.` }; } },

  profile: { w: 2, cast: () => ({}),
    a: x => ({ t: `${x.press.n} wants a week inside the camp`, x: `${x.press.n} of ${x.press.at} wants full access for a week: training, team talk, the lot. "People should see what goes into it." ${UNI.PRESS[x.press.k]}.`, def: 1,
      ch: [['Open the doors', 'The public would love it. So might your next opponents.', () => { const risk = { friend: 0.1, stats: 0.2, cynic: 0.45, hunter: 0.65 }[x.press.k], bad = x.r.chance(risk); x.press.rel += bad ? -1 : 2; x.fans(bad ? -4 : 9); x.all(bad ? -3 : 2); return { say: bad ? 'The piece is headlined "Chaos". There is a photo of you looking for your keys.' : 'The piece makes a wet Tuesday sound like a pilgrimage. Tickets sell out by lunch.', note: bad ? null : `Let ${x.press.n} into the camp, and the county fell for the team.` }; }],
        ['One night only', 'Safe enough.', () => { x.fans(3); x.press.rel += 1; return { say: 'A warm half page and a nice photograph of the kitman.' }; }],
        ['Closed doors', 'What happens at training stays there.', () => { x.press.rel -= 1; x.all(1); return { say: `"Understood," writes ${x.press.n}, which is never a good sign.` }; }]] }) },

  dual: { w: 2, cast: x => { const c = best(x.sq.filter(p => p.gen && fit(p) && p.age <= 25)).slice(0, 6); return c.length && { pid: x.r.pick(c).id }; },
    a: x => ({ t: `The hurlers want ${x.p.n}`, x: `The county hurling manager has watched ${x.p.n} and wants a loan of him "for a few nights". ${x.p.n} grew up with a hurl in his hand. He is trying to look as if he does not mind either way.`, def: 1,
      ch: [['Let him do both', 'He will be happy, and tired.', () => { x.mo(x.p, 15); x.p.cond = clamp(x.p.cond - 20, 40, 100); x.conf(2); return { say: 'He trains five nights a week and has never looked happier.', go: ['b', 5] }; }],
        ['Ask him to pick one', 'Fair, and final.', () => { if (x.r.chance(0.7)) { x.better(x.p, 1); return { say: '"Football," he says, a little too quickly.' }; } x.away(x.p, 6); x.mo(x.p, -4); return { say: 'He picks the hurl, for a while anyway. "I might be back in the summer."' }; }]] }),
    b: x => { if (x.r.chance(0.5)) { x.attr(x.p, 'catch', 6); x.attr(x.p, 'vision', 4); x.mo(x.p, 5); return { say: `Hurling has done something for ${x.p.n}. He is seeing passes nobody else sees, and catching everything.`, note: `${x.p.n} played both codes for the county, and was better for it.` }; } x.away(x.p, 2); return { say: `${x.p.n} has a black thumb from a hurl and cannot catch a football for a fortnight.` }; } },

  oz: { w: 3, cast: x => { const c = best(x.sq.filter(p => p.gen && fit(p) && p.age >= 21 && p.age <= 27)).slice(0, 7); return c.length && x.W.wk < 14 && { pid: x.r.pick(c).id, city: x.r.pick(['Sydney', 'Melbourne', 'Perth', 'Vancouver']) }; },
    a: x => ({ t: `${x.p.n} has a flight booked`, x: `Half of ${x.p.n}'s friends are in ${x.v.city}, and he has a visa in his pocket. He has not told his mother. He has told you.`, def: 2,
      ch: [['Ask him for one more summer', 'It depends how much he enjoys it here.', () => { const ok = x.r.chance(0.35 + (x.p.mo ?? 60) * 0.005); x.mo(x.p, ok ? 6 : -4); return ok ? { say: 'He moves the flight. "September. After we win it."', note: `Talked ${x.p.n} into one more summer.` } : { say: 'He is sorry. He really is. He is also packed.', go: ['b', 2] }; }],
        ['Get him a job at home', 'The chair knows a man with a business.', () => { x.conf(-2); const ok = x.r.chance(0.65); if (ok) { x.mo(x.p, 12); return { say: `${x.chair.n} makes one phone call. He starts on Monday.`, note: `Found ${x.p.n} a job and kept him off the plane.` }; } return { say: 'It is a good job. It is not on a beach.', go: ['b', 2] }; }],
        ['Tell him to go and enjoy it', 'You lose him for the year. He will not forget it.', () => { x.v.warm = 1; return { say: 'He hugs you, which neither of you was ready for.', go: ['b', 1] }; }]] }),
    b: x => { x.away(x.p, 40); x.mo(x.p, x.v.warm ? 20 : 0); return { say: `${x.p.n} sends the panel a photo from a beach in ${x.v.city}. He is gone for the season.`, note: `${x.p.n} left for ${x.v.city}${x.v.warm ? ' with your blessing. He says he will be back' : ''}.` }; } },

  song: { w: 2, cast: x => { const c = best(x.sq.filter(p => starter(x.W, p) && ['FF', 'HF', 'MF'].includes(p.line))).slice(0, 4); return c.length && { pid: x.r.pick(c).id }; },
    a: x => { x.v.k = 1; x.mo(x.p, 6); x.fans(4); return { say: `Somebody has written a song about ${x.p.n}. It rhymes his name with something it should not, and it is number one on local radio.`, go: ['b', 5] }; },
    b: x => ({ t: 'The song has a second verse', x: `The band wants to play the song about ${x.p.n} at the ground before the next game, with the panel on stage. ${x.p.n} would rather take a penalty blindfolded.`, def: 1,
      ch: [['Get up there, all of you', 'The county will talk about it for years.', () => { x.fans(7); x.all(3); x.fit(-2); return { say: 'The goalkeeper turns out to be able to sing. Nobody knows what to do with this information.', note: `The whole panel sang the song about ${x.p.n}.` }; }],
        ['Spare him', 'He owes you one.', () => { x.mo(x.p, 10); x.fans(-1); return { say: 'He mouths "thank you" across the car park.' }; }]] }) },

  bus: { w: 2, cast: x => (x.W.uni.run >= 2 ? { n: x.r.pick(['Tossy', 'Bernard', 'Mackey', 'Big Vera']) } : null),
    a: x => ({ t: 'The lucky bus', x: `You are winning, and the panel has decided it is because ${x.v.n} the bus driver takes the old road. The old road adds fifty minutes. ${x.v.n} is off sick this week.`, def: 0,
      ch: [['Take the old road anyway', 'Stiff legs. Happy heads.', () => { x.all(3); x.fit(-4); return { say: `The replacement driver gets lost twice. ${x.v.n} gives directions from ${x.v.n === 'Big Vera' ? 'her' : 'his'} bed over speakerphone.`, go: ['b', 3] }; }],
        ['Take the motorway like adults', 'Fresh legs. You had better win.', () => { x.v.m = 1; x.mark(); x.fit(3); return { say: 'You arrive an hour early. Everyone looks at you.', go: ['b', 3] }; }]] }),
    b: x => { const s = x.since(); if (x.v.m && s.g && !s.w) { x.all(-4); return { say: 'You have not won since the motorway. A small shrine to the old road has appeared in the dressing room.' }; } x.all(2); return { say: `${x.v.n} is back at the wheel with a new air freshener. Order is restored.` }; } },

  flood: { w: 2, cast: x => (x.W.wk <= 9 ? {} : null),
    a: x => ({ t: 'The pitch is under water', x: 'The training pitch is a lake. There is a swan on the forty. You have three options and none of them are good.', def: 2,
      ch: [['Train on the beach', 'Hard on the legs, good for the soul.', () => { x.fit(-9); x.sq.forEach(p => x.attr(p, 'stamina', 1)); x.all(4); return { say: 'Two hours in the dunes in horizontal rain. They will tell their grandchildren it was four.', note: 'Ran the panel through the dunes when the pitch flooded.' }; }],
        ['Borrow a pitch from the neighbours', 'Swallow your pride.', () => { x.all(-1); x.conf(-1); return { say: 'They charge you for the lights. They leave the scoreboard on with their last win over you.' }; }],
        ['Gym and video', 'Dry, sensible, dull.', () => { x.fit(5); x.sq.forEach(p => { if (x.r.chance(0.3)) x.attr(p, 'vision', 1); }); return { say: 'Nobody enjoys it. Everybody learns something.' }; }]] }) },

  keeper: { w: 2, cast: x => { const c = best(x.sq.filter(p => p.line === 'GK' && fit(p))); return c.length && { pid: c[0].id }; },
    a: x => ({ t: `${x.p.n} wants to go forward`, x: `Your goalkeeper has drawn it on a napkin. ${x.p.n} wants to come out as the extra man in attack and shoot from the arc. ${x.sel.n} has gone very pale.`, def: 1,
      ch: [['Go on so', 'More threat from distance. More empty nets.', () => { x.attr(x.p, 'range', 18); x.attr(x.p, 'pass', 6); x.attr(x.p, 'keep', -3); x.mo(x.p, 14); x.fans(3); return { say: 'He spends the next session forty metres from his goal and has never been happier.', go: ['b', 4] }; }],
        ['Kick-outs first, adventures second', 'Channel it into something useful.', () => { x.attr(x.p, 'pass', 5); x.mo(x.p, 2); return { say: 'He pins the napkin inside his locker and gets to work on his kick-outs.' }; }],
        ['Stay in your square', 'Traditional.', () => { x.attr(x.p, 'keep', 2); x.mo(x.p, -7); return { say: 'He stays in his square. He is not talking to you, but he is in his square.' }; }]] }),
    b: x => { if (x.r.chance(0.6)) { x.fans(4); return { say: `A clip of ${x.p.n} soloing past midfield has two million views. Half of them are his mother.`, note: `Let ${x.p.n} off the leash, and the whole country watched.` }; } x.conf(-1.5); return { say: `${x.p.n} was caught on the wrong forty in a challenge match and lobbed from midfield. He says he would do it again.` }; } },
};

// ---------- running them ----------
const run = (W, s) => ARCS[s.k][s.step](ctx(W, s, s.step));
Object.assign(ARCS, SCANDALS, TALES);
export const pending = W => (W.uni?.st?.act || []).filter(s => s.wait).map(s => ({ s, d: run(W, s) }));
export const storyById = (W, id) => (W.uni?.st?.act || []).find(s => s.id === id);

function settle(W, s, res, out) {
  if (res.note) UNI.chron(W, 'story', res.note);
  if (res.say) { out.push(res.say); s.last = res.say; }
  s.wait = false;
  if (res.go) { s.step = res.go[0]; s.at = clock(W) + res.go[1]; } else { const st = state(W); st.act = st.act.filter(x => x !== s); }
}
const clock = W => W.year * 60 + W.wk;
export function choose(W, id, i) {
  const s = storyById(W, id); if (!s?.wait) return null;
  const d = run(W, s), out = []; const c = d.ch[i]; if (!c) return null;
  settle(W, s, c[2](), out);
  return out[0] || '';
}
// Once a week: move running stories on, then perhaps deal a new one. Returns lines of news.
// Start one storyline now, if there is anybody to cast in it. Used by the tests to reach every branch.
export function start(W, k) {
  const st = state(W), now = clock(W), s = { id: ++st.n, k, step: 'a', y: W.year, at: now, v: {}, wait: true, until: now + 3 }, v = ARCS[k].cast(ctx(W, s, 'cast'));
  if (!v) return null; s.v = v; st.act.push(s); return s;
}
// A storyline comes round again only after three quarters of the others have had their turn.
export function storyWeek(W) {
  if (!W.uni || !W.user) return [];
  const st = state(W), out = [], now = clock(W), U = CONFIG.universe, r = rng(hash(W.seed, 'deck', now));
  for (const s of st.act.slice()) {
    const a = ARCS[s.k];
    if (!a || (s.v.pid && W.players[s.v.pid]?.cty !== W.user) || (s.v.qid && W.players[s.v.qid]?.cty !== W.user)) { st.act = st.act.filter(x => x !== s); continue; } // someone has left the panel
    if (s.wait) { if (now >= s.until) { const d = run(W, s), i = d.def || 0; out.push(`You did not answer "${d.t}", so your selector did: ${d.ch[i][0].toLowerCase()}.`); settle(W, s, d.ch[i][2](), out); } continue; }
    if (now < s.at) continue;
    const d = run(W, s);
    if (d.ch) { s.wait = true; s.until = now + U.storyDue + 1; } else settle(W, s, d, out);
  }
  if (st.act.length < U.maxStories && now - st.last >= 2 && W.wk < 25 && r.chance(U.storyChance)) {
    const deck = Object.keys(ARCS).filter(k => !st.used.slice(-Math.floor(Object.keys(ARCS).length * 0.75)).includes(k) && !st.act.some(s => s.k === k));
    for (let i = 0; i < 12 && deck.length; i++) {
      const k = r.weighted(deck.map(k => [k, ARCS[k].w])); deck.splice(deck.indexOf(k), 1);
      const s = { id: ++st.n, k, step: 'a', y: W.year, at: now, v: {}, wait: false }, v = ARCS[k].cast(ctx(W, s, 'cast'));
      if (!v) continue;
      s.v = v; st.used.push(k); st.last = now; st.act.push(s);
      const d = run(W, s); if (d.ch) { s.wait = true; s.until = now + U.storyDue + 1; } else settle(W, s, d, out);
      break;
    }
  }
  return out;
}
// Over the winter, unanswered decisions lapse and long arcs pick up where they left off.
export function winter(W) { const st = W.uni?.st; if (!st) return; st.act = []; st.last = -9; }

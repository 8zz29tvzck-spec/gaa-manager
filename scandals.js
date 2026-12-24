// Trouble, in the spirit of things that happen around county teams, and the Monday after the season ends.
// House rule: real players only ever get harmless mischief. Anything that would be a real accusation lands on invented people
// (generated players, selectors, chairs, supporters). Assaults, abuse and the like are left out altogether.
import * as LD from './leaders.js?v=20261224125525';
import * as UNI from './universe.js?v=20261224125525';
import { rng, hash } from './rng.js?v=20261224125525';
import { ratingFor } from './gen.js?v=20261224125525';
import { squadOf } from './world.js?v=20261224125525';
import { mood } from './voices.js?v=20261224125525';
import { book } from './playbook.js?v=20261224125525';

const { clamp, surname, shuffled } = UNI;
const gen = x => x.sq.filter(p => p.gen && p.age >= 19 && !p.inj);
const rivals = x => Object.keys(x.W.teams).filter(id => id !== x.W.user && UNI.managerOf(x.W, id));
const tr = (x, d) => LD.trust(x.W, d);

// Same shape as the storylines in stories.js: w weight, cast, then steps.
export const SCANDALS = {
  groupchat: { w: 2.5, cast: x => ({ n: x.r.int(40, 90) }),
    a: x => ({ t: 'The group chat has leaked', x: `${x.v.n} screenshots of the panel's group chat are online. Most of it is about dinners. Some of it is about your training, and there is a drawing of ${x.chair.n} as a turnip.`, def: 1, ch: [
      ['Laugh about it', 'Read the best ones out at the team meeting.', () => { x.all(4); tr(x, 4); x.conf(-2); x.fans(4); return { say: `You read out eleven in order. The room is crying by the fourth. ${x.chair.n} has asked for a copy of the drawing.` }; }],
      ['Let the leaders find the leak', 'They say they know how to do this.', () => { const ok = x.r.chance(0.65); tr(x, ok ? 3 : -1); if (!ok) x.all(-1.5); return { say: ok ? 'It was a young cousin with a borrowed tablet. Phones now go in a bucket during meetings.' : 'Three days of interviews. Everyone suspects everyone, and the leak is never found.' }; }],
      ['Ban the chat', 'They will start another one without telling you.', () => { x.all(-3); tr(x, -3); return { say: 'There is a new chat by lunchtime. It is called "Parish Newsletter".' }; }]] }) },
  goat: { w: 2.5, cast: x => { const id = x.r.pick(rivals(x)); return id && { cty: id }; },
    a: x => ({ t: 'There is a goat in the showers', x: `It is wearing a ${x.rc.name} scarf. It is, it turns out, their supporters' club mascot, and nobody on your panel can explain how it got into your dressing room. Several of them are trying very hard not to laugh.`, def: 0, ch: [
      ['Send it home in style', 'Washed, brushed and in your colours.', () => { x.fans(6); x.rel(-0.5); return { say: `It arrives back in ${x.rc.name} wearing your jersey. They say it now refuses to take the scarf.` }; }],
      ['Ring their manager and apologise', `${x.rv.n} will enjoy this.`, () => { x.rel(1.5); x.conf(1); return { say: `${x.rv.n} lets you apologise for a full five minutes before admitting they have your kit van.` }; }],
      ['Make whoever did it mind the goat', 'Until somebody owns up.', () => { x.all(2.5); tr(x, 1); return { say: 'Nobody owns up. There is now a rota. The goat has never been fitter.' }; }]] }) },
  karaoke: { w: 2.5, cast(x) { const c = shuffled(x.r, gen(x).filter(p => p.age <= 29)); return c.length > 3 && { pid: c[0].id, qid: c[1].id }; },
    a: x => ({ t: 'Lights out was at eleven', x: `${x.p.n}, ${x.q.n} and two others got back to the hotel at twenty to three with a karaoke trophy. They say they were in by eleven. The trophy has the date and time engraved on it.`, def: 0, ch: [
      ['Keep the trophy', 'It goes in your office, facing the door.', () => { x.mo(x.p, -2); x.mo(x.q, -2); tr(x, 1.5); return { say: 'They have to look at it every time they come in for a chat. It is quite a good trophy.' }; }],
      ['Extra runs for all four', 'Standards are standards.', () => { x.mo(x.p, -6); x.mo(x.q, -6); tr(x, 3); x.conf(2); return { say: 'The rest of the panel is in bed by nine all week.' }; }],
      ['Demand an encore', 'In front of everyone, before training.', () => { x.all(2); tr(x, -1); return { say: 'It is a power ballad. It is genuinely moving. One of the older men mutters about standards.' }; }]] }) },
  hedge: { w: 2.5, cast: x => { const id = x.r.pick(rivals(x)); return id && { cty: id }; },
    a: x => ({ t: 'There is a man in the hedge', x: `He says he is a birdwatcher. He has a very long lens, a notebook with your kick-outs drawn in it, and a ${x.rc.name} half-zip under his coat.`, def: 1, ch: [
      ['Report it', `${x.rv.n} will deny everything.`, () => { const ok = x.r.chance(0.5); x.rel(-1.5); x.fans(ok ? 4 : 1); x.conf(ok ? 2 : 0); return { say: ok ? `${x.rc.name} say he was acting alone. ${x.rv.n} says he likes birds too.` : 'Not enough evidence. The man has produced a membership card from a birdwatching society.' }; }],
      ['Run nonsense for an hour', 'Let him film that.', () => { book(x.W).tape = {}; x.all(2.5); return { say: 'Your keeper plays full-forward. Everyone lines up facing the wrong way. He films all of it. Whatever they knew about your set plays is worthless now.' }; }],
      ['Bring him out a cup of tea', 'It is cold in a hedge.', () => { x.rel(2); x.fans(3); return { say: `He drinks it, says thanks and goes home. ${x.rv.n} rings that night, laughing.` }; }]] }) },
  jersey: { w: 2, cast: x => ({ n: x.r.int(2, 5) * 1000 }),
    a: x => ({ t: 'The new jerseys are here', x: `All ${x.v.n} of them. They are lovely. The county's name is spelled wrong. ${x.chair.n} signed off on the proof, and says it is "a heritage spelling".`, def: 0, ch: [
      ['Wear them with pride', 'Lean into it.', () => { x.fans(8); x.conf(-1); return { say: 'They sell out in a day. People are getting it tattooed.' }; }],
      ['Send them back', 'It will take weeks, and the chair will be sore.', () => { x.conf(-3); x.fans(-1); return { say: 'You play in last year\'s set, which still has last year on it.' }; }],
      ['Get the markers out', 'Forty men, one letter each.', () => { x.all(3); x.fans(3); return { say: 'It takes an evening. No two are alike. The panel has never been closer.' }; }]] }) },
  twin: { w: 2, cast(x) { const c = gen(x); return c.length && { pid: x.r.pick(c).id }; },
    a: x => ({ t: `How many ${surname(x.p.n)}s are there?`, x: `It seems ${x.p.n} has a twin brother. It also seems that in a club game last weekend, one of them played the first half and the other played the second. The other club noticed when both of them came out for the photo.`, def: 1, ch: [
      ['Make him own up', 'He misses a couple of weeks and learns a lesson.', () => { x.away(x.p, 2); x.mo(x.p, -4); x.conf(3); tr(x, 2); return { say: 'He writes a very good apology. It is possible the brother wrote it.' }; }],
      ['Leave it to his club', 'It is not a county matter. Probably.', () => { x.conf(-1); return { say: 'The club has a meeting, and both of them turn up, and nobody can tell which one is sorry.' }; }],
      ['Ask for the brother\'s number', 'Is he any good?', () => { x.fans(4); x.conf(-2); x.all(2); return { say: 'He is not. But he is very willing.' }; }]] }) },
  raffle: { w: 2, cast: x => ({ who: x.r.pick(['a brother-in-law', 'a first cousin', 'a next-door neighbour']) }),
    a: x => ({ t: 'The car draw', x: `The county board's big fundraiser, a new car, has been won by ${x.v.who} of ${x.chair.n}. It is the third year running. ${x.chair.n} says some families are just lucky.`, def: 0, ch: [
      ['Insist on a new draw', 'In public, with a child pulling the ticket.', () => { x.conf(-5); x.fans(7); tr(x, 2); return { say: `It is won by a woman who bought one ticket to be polite. ${x.chair.n} does not speak to you for a week.`, note: 'Made the county board draw the car again.' }; }],
      ['A quiet word with the chair', 'Give a chance to fix it.', () => ({ say: `${x.chair.n} says it will be looked into.`, go: ['b', 4] })],
      ['Not your department', 'You pick teams.', () => { x.conf(3); x.v.deep = 1; return { say: `"That is what I like about you," says ${x.chair.n}. You do not enjoy the compliment.`, go: ['b', 5] }; }]] }),
    b: x => { if (x.r.chance(x.v.deep ? 0.55 : 0.25)) { x.fans(-9); x.conf(-4); x.all(-2); return { say: `${x.press.n} has the story, with a family tree. ${x.v.deep ? 'You are quoted as knowing nothing, which does not help.' : 'You come out of it better than most.'}`, note: 'The car draw made the front page.' }; } return { say: 'The car is quietly handed back and drawn again. Nobody asks why.' }; } },
  envelope: { w: 2, cast: x => ({ who: x.r.pick(['a builder', 'a publican', 'a man with four filling stations']) }),
    a: x => ({ t: 'An envelope on your windscreen', x: `It is thick, and there is no name on it. Inside is a note from ${x.v.who} who loves the county: "For your mileage." It would cover the mileage to New Zealand.`, def: 0, ch: [
      ['Send it back', 'With a receipt.', () => { x.conf(1); tr(x, 3); return { say: 'He is hurt, then impressed, then hurt again. The players hear about it. You did not tell them.' }; }],
      ['Put it into the panel\'s dinners', 'Everything on the books, and he can come and watch training.', () => { x.all(3.5); x.fans(1); x.conf(1); return { say: 'The treasurer writes it down twice. There is steak.' }; }],
      ['Put it in the glovebox and think', 'You are only thinking.', () => ({ say: 'It sits there. The car seems to pull slightly to the left.', go: ['b', 4] })]] }),
    b: x => { if (x.r.chance(0.5)) { x.conf(-7); x.fans(-5); tr(x, -5); return { say: 'Somebody saw the envelope. You hand it to the treasurer with a straight face and a bad story.', note: 'There was an envelope, and there were questions.' }; } x.conf(-1); return { say: 'You give it to the treasurer in the end. It has cost you a month of sleep.' }; } },
  challenge: { w: 2, cast: x => { const id = x.r.pick(rivals(x)); return id && x.W.wk < 10 && { cty: id }; },
    a: x => ({ t: 'The game that never happened', x: `You did not play a challenge match against ${x.rc.name} on Tuesday, on a dark pitch with no crowd. Unfortunately there is a photo, and a team sheet that lists Santa Claus at corner-back.`, def: 0, ch: [
      ['Own up', 'A telling-off and a red face.', () => { x.conf(-2); x.fans(4); tr(x, 1); return { say: 'You get a stern letter. Santa Claus gets a bigger one.' }; }],
      ['Deny it', 'What photo?', () => { const ok = x.r.chance(0.5); x.conf(ok ? 1 : -6); x.fans(ok ? 3 : -4); return { say: ok ? 'The photo is judged to be "inconclusive, and mostly a hedge".' : 'There is a second photo. You are waving in it.' }; }],
      ['Blame the other crowd', `${x.rv.n} will love that.`, () => { x.rel(-2.5); x.conf(-1); return { say: `${x.rv.n} blames you at exactly the same time. The two statements have the same typing error.` }; }]] }) },
  slip: { w: 2, cast: x => ({ amt: x.r.pick([20, 35, 50]) }),
    a: x => ({ t: 'A betting slip in the kit bag', x: `It belongs to your selector, ${x.sel.n}, who should not be betting on these games at all. It is for €${x.v.amt}, and it is on you to win.`, def: 0, ch: [
      ['Report it', 'The rules are the rules.', () => { x.conf(3); tr(x, 1); return { say: `${x.sel.n} gets a warning and a very long online course. The board notes that you came to them first.` }; }],
      ['Handle it yourself', 'A quiet word, and hope.', () => ({ say: `${x.sel.n} cannot look at you, and promises. You throw the slip in the bin, take it out again and burn it.`, go: ['b', 5] })]] }),
    b: x => { if (x.r.chance(0.4)) { x.conf(-7); x.fans(-4); return { say: 'It came out anyway. It always comes out. The trouble is not the bet. It is that you knew.' }; } return { say: `Nothing more is heard about the slip. ${x.sel.n} has taken up fishing.` }; } },
  streaker: { w: 2, cast: () => ({}),
    a: x => ({ t: 'About the man on the pitch', x: `He wore a flat cap and nothing else, and he held up play for four minutes. He sidestepped three stewards. He has now been identified as the nephew of ${x.chair.n}.`, def: 1, ch: [
      ['Offer him a trial', 'Clothed. That sidestep was real.', () => { x.fans(7); x.conf(-3); return { say: 'He lasts one lap. The crowd that came to watch raises enough for a new scoreboard.' }; }],
      ['Ban him from the ground', `${x.chair.n} will have to sign it.`, () => { x.conf(-1); tr(x, 1); return { say: `${x.chair.n} signs it without reading it, or possibly after reading it twice.` }; }],
      ['Auction the cap', 'For the under-age teams.', () => { x.fans(5); return { say: 'It is bought by his mother, on the condition that nobody ever mentions it again.' }; }]] }) },
  pond: { w: 2, cast(x) { const c = gen(x); return c.length && { pid: x.r.pick(c).id }; },
    a: x => ({ t: 'A quad bike in a pond', x: `The pond is in ${x.chair.n}'s garden. The quad is the groundsman's. ${x.p.n} says it was like that when he got there, and he is soaked to the neck.`, def: 0, ch: [
      ['Six in the morning, with a rope', 'He can fish it out himself.', () => { x.mo(x.p, -2); x.conf(2); x.fans(4); tr(x, 1); return { say: 'Somebody films it. It has more views than your last three games put together.' }; }],
      ['Drop him for a fortnight', 'The board will be pleased.', () => { x.away(x.p, 2); x.mo(x.p, -10); x.conf(4); return { say: `${x.chair.n} is satisfied. The ducks have moved in to the quad.` }; }],
      ['Say it was a training exercise', 'With a straight face.', () => { x.mo(x.p, 10); x.all(2); x.conf(-4); return { say: `"In a pond," says ${x.chair.n}. "Cold water recovery," you say. There is a very long silence.` }; }]] }) },
};

// ---------- the Monday after ----------
export const PARTY = {
  where: ['Where', { hall: ['The clubhouse', 'Sandwiches, a raffle, home by ten.', 0.05, 2], pub: ['One pub, back room', 'The usual.', 0.18, 4], farm: ['Somebody\'s farm', 'No neighbours. Several tractors.', 0.26, 5.5], street: ['Fancy dress, main street', 'The public will love it. So will the photographers.', 0.3, 6] }],
  rule: ['House rule', { phones: ['Phones in a bucket', 'Nothing happened if nobody filmed it.', -0.1, -1], ten: ['Home by midnight', 'You can say it, anyway.', -0.06, -1.5], none: ['Look after each other', 'The only rule.', 0.06, 1.5] }],
  boss: ['Who is in charge', { cap: ['The captain', 'Depends on your captain.', 0, 1], sel: ['Your selector', 'Sensible shoes. No fun at all.', -0.09, -1.5], you: ['You are going too', 'It might be wonderful. You will be in the photos.', 0.02, 2] }],
};
const DRESS = ['as a corner flag, all day, without breaking character', 'as you, with the exact notebook', 'as a referee, booking people for talking', 'in a suit of armour made of crisp boxes', 'as a sideline seat', 'as a nun, for the ninth year running', 'as a hawk, with an eye drawn on a paper plate', 'as a round bale. It rained', 'as a teammate, and nobody noticed until four o\'clock', 'as the Sam Maguire, with handles', 'as an umpire, and waved a flag at everything'];
const MILD = ['There was a court, with a wig, and everybody was guilty.', 'The bus driver was voted player of the year and made a speech.', 'They sang at a christening. The christening asked for one more.', 'Every garden gnome in the estate was moved. All have been returned, mostly to the right houses.', 'Two of them got on the wrong bus and have sent a postcard.', 'A sheep in county colours was reported on the main street. It is fine.', 'The money ran out at three and somebody auctioned a boot.'];
const MESS = ['a public fountain, a great deal of washing-up liquid and most of your forwards', 'a horse, a drive-through and a long argument about whether a horse is a vehicle', 'the sponsor\'s inflatable sheep, last seen heading out over the bay', 'a borrowed parade float that turned out not to be borrowed', 'the county board\'s good curtains, now worn as capes by six half-backs'];
export const FALLOUT = [['Everyone pays, everyone paints', 'The whole panel puts it right. Nobody loves it.'], ['Take the blame yourself', 'Your rules, your responsibility.'], ['Blame the leaders', 'They were supposed to be in charge.']];
export const party = W => (W.uni?.party?.y === W.year ? W.uni.party : null);
export function hold(W, pick) { // pick: { where, rule, boss } or null to call it off
  if (!W.uni || party(W)) return party(W);
  const u = W.uni, r = rng(hash(W.seed, 'party', W.year, JSON.stringify(pick))), sq = squadOf(W, W.user), all = d => sq.forEach(p => mood(W, p, d)), L = LD.list(W), cap = L[0], won = W.comps.SFC.champ === W.user || W.comps.TC.champ === W.user;
  const P = u.party = { y: W.year, pick };
  if (!pick) { all(-4); LD.trust(W, -7); W.board.conf = clamp(W.board.conf + 3, 0, 100); P.t = r.chance(0.5) ? 'They have it anyway, on somebody\'s uncle\'s farm. The invitation says "Definitely Not A Session". You were not sent one.' : 'They go home. The clubhouse has never been so quiet, and there is half a corner flag costume in the bin.'; return P; }
  let risk = 0.05 + (won ? 0.08 : 0), joy = won ? 2 : 0; for (const k in PARTY) { const o = PARTY[k][1][pick[k]]; risk += o[2]; joy += o[3]; }
  if (pick.boss === 'cap' && cap) risk -= clamp((LD.influence(W, cap) - 12) * 0.025, -0.08, 0.14);
  all(joy); LD.trust(W, 1 + joy * 0.35); if (pick.where === 'street') u.fans = clamp(u.fans + 4, 0, 100);
  const [a, b] = shuffled(r, sq.slice().sort((x, y) => ratingFor(y) - ratingFor(x)).slice(0, 18)), [i, j] = shuffled(r, DRESS.map((_, k) => k));
  const dress = `${a.n} came ${DRESS[i]}. ${b.n} came ${DRESS[j]}.`;
  if (r.chance(clamp(risk, 0.03, 0.6))) { P.mess = r.pick(MESS); P.t = `It started well. ${dress} Then there was ${P.mess}. The board wants to see you, and nobody will say whose idea it was.`; }
  else { P.t = `${dress} ${r.pick(MILD)}${pick.boss === 'cap' && cap ? ` ${cap.n} counted everyone home.` : pick.boss === 'you' ? ' You were asked to sing, and did.' : ''}`; UNI.chron(W, 'story', `The Monday after. ${dress}`); }
  return P;
}
export function fallout(W, i) {
  const P = party(W); if (!P?.mess || P.fall) return null; const all = d => squadOf(W, W.user).forEach(p => mood(W, p, d)), conf = d => { W.board.conf = clamp(W.board.conf + d, 0, 100); };
  if (i === 0) { all(-2.5); conf(1); LD.trust(W, 1); P.fall = 'They turn up with buckets, in silence, and by lunchtime they are laughing. The board calls it closed.'; }
  else if (i === 1) { conf(-6); all(4); LD.trust(W, 8); UNI.chron(W, 'story', 'Took the blame for the Monday after.'); P.fall = 'The board is cold with you for a month. The players know exactly what you did.'; }
  else { conf(2); LD.trust(W, -10); LD.list(W).forEach(p => mood(W, p, -7)); P.fall = 'The leaders take it without a word. It will be an interesting winter.'; }
  return P.fall;
}
// If you walk past it all, it still happens, and the easy answer is given for you.
export function partyOver(W) { if (!W.uni || W.uni.end?.sacked) return ''; if (!party(W)) hold(W, { where: 'pub', rule: 'none', boss: 'cap' }); const P = party(W); if (P.mess && !P.fall) fallout(W, 0); return P.t; }

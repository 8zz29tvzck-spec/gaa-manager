// Be a player: the decisions in a match. Words and numbers only; the rules are in pro.js.
// Moment: { id, who: lines, on, x: [from, to], w, t, ch, when }. on: a = we have it, d = they have it, k = a kick-out, x = off the ball.
// x is metres: from their goal for a, from your own goal for d and k. w: 'c' in front of goal, 'w' out by a sideline, 'line' on it, or either.
// The exact spot is rolled inside x, and every choice has to make sense anywhere in that range (test/pro.mjs checks it).
// Choice: [label, skills it uses, how hard, result if it works, result if not, words, words, more].
// Shots (point, two, goal) also get harder with distance and angle, worked out in pro.js, so "how hard" is only the pressure.
// more: { ok, no: the next moment straight away; okL, noL: [id, minutes] later in the same game; to: [metres, side] where it takes you;
//   put: 1 a placed ball; f: [feelings if it works, feelings if it does not]; go: where the choice points on the pitch (left, right, up, back, goal) }
// {mate} a teammate, {foe} their player nearest you, {them}, {us}, {k} your manager.
const BK = ['FB', 'HB'], FW = ['HF', 'FF'], MID = ['HB', 'MF', 'HF'], OUT = ['FB', 'HB', 'MF', 'HF', 'FF'], ALL = ['GK', ...OUT];

export const MOMENTS = [
  // ---------- forwards and midfielders with the ball ----------
  { id: 'arcedge', who: ['MF', 'HF', 'FF'], on: 'a', x: [35, 39], w: 'c', t: 'You have the ball a few steps inside the arc, and {foe} is standing off you.', ch: [
    ['Tap it over from here', ['kick'], -3, 'point', 'wide', 'Over the black spot. No fuss.', 'You hurry it, and it drifts past the post.'],
    ['Step back outside the arc and shoot', ['range', 'kick'], 17, 'two', 'wide', 'Back, back, and over. The umpire reaches for the orange flag.', 'It never had the legs.', { to: [42, 0], go: 'back' }],
    ['Take {foe} on', ['pace', 'strength'], -4, 'on', 'lost', 'A dip of the shoulder, and {foe} is behind you.', '{foe} gets a hand in, and the ball is gone.', { ok: 's_through', to: [20, 0] }]] },
  { id: 'arcwide', who: ['MF', 'HF', 'HB'], on: 'a', x: [41, 47], t: 'You take a pass outside the arc with your head up. There is time for one good look.', ch: [
    ['Go for the two', ['range', 'kick'], 13, 'two', 'wide', 'It starts outside the post and comes back in. Two.', 'Good length. Wrong side.'],
    ['Kick it in to {mate}', ['pass', 'vision'], -14, 'on', 'lost', 'Into the space in front, and {mate} is on it.', 'The full-back reads it, and is gone the other way.', { ok: 's_mateback', to: [18, 0.3] }],
    ['Hold it and go again', ['pass'], -25, 'keep', 'lost', 'Over and back. They cannot get near it.', 'One pass too many.', { go: 'back' }]] },
  { id: 'cornerff', who: ['FF'], on: 'a', x: [16, 28], w: 'w', t: 'You win it in the corner with your back to goal. {foe} is touch-tight.', ch: [
    ['Turn and shoot off the outside of the boot', ['kick', 'strength'], 12, 'point', 'wide', 'You see the post once, and that is enough.', 'You are turning, falling and hoping. It goes wide.'],
    ['Turn inside and go at goal', ['pace', 'strength'], 4, 'on', 'lost', '{foe} buys the first step. You are along the end line.', '{foe} buys nothing.', { ok: 's_endline', to: [9, 0.6] }],
    ['Lay it back to {mate}', ['pass', 'vision'], -5, 'passist', 'lost', '{mate} takes it on the run and strokes it over.', 'The pass is behind {mate}, and they break.', { go: 'back' }]] },
  { id: 'highball', who: ['FF', 'HF', 'MF'], on: 'a', x: [10, 19], w: 'c', t: 'A high one is dropping on the edge of the square. {foe} is leaning on you, and you are leaning back.', ch: [
    ['Go up and catch it', ['catch', 'strength'], -10, 'on', 'lost', 'You come down with it, and the goal is behind you.', '{foe} gets a fist to it.', { ok: 's_square', to: [11, 0] }],
    ['Flick it on towards goal', ['catch', 'kick'], 7, 'goal', 'saved', 'The slightest touch. The goalkeeper is still looking at the sky.', 'A touch, and the goalkeeper holds it.'],
    ['Break it down to {mate}', ['catch', 'vision'], -14, 'passist', 'lost', 'Knocked into the path of {mate}, who does the rest.', 'You break it down to a crowd of them.']] },
  { id: 'loopround', who: ['HF', 'MF', 'HB'], on: 'a', x: [34, 39], t: '{mate} is carrying it across, and the whole defence is following. You could come around on the outside.', ch: [
    ['Loop around outside the arc', ['range', 'stamina'], 18, 'two', 'wide', 'The hand-pass is perfect, and so is the strike. Two.', 'You get the pass and the space. Not the points.', { to: [43, 0.2], go: 'back' }],
    ['Cut inside off the shoulder', ['pace', 'vision'], 0, 'on', 'lost', 'You take it at full speed, and there is only one between you and goal.', 'It is behind you, and the ball is on the ground.', { ok: 's_through', to: [21, 0] }],
    ['Hold your run, and stay back', ['vision', 'stamina'], -25, 'keep', 'lost', '{mate} turns out of trouble and finds you. You start again.', '{mate} is swallowed up, with nobody near.', { go: 'back' }]] },
  { id: 'fouled', who: FW, on: 'a', x: [18, 34], t: 'The whistle goes. {foe} has pulled you down. The ball is at your feet, and they are all looking at the referee.', ch: [
    ['Solo and go', ['pace', 'vision'], -5, 'on', 'lost', 'Four steps before anybody moves. They are backing away.', 'You run into the only one of them who was watching.', { ok: 's_through', to: [16, 0] }],
    ['Take the free yourself', ['free'], -3, 'point', 'wide', 'Three steps back, two to the side, over.', 'You pull it.', { put: 1 }],
    ['Leave it to the usual free-taker', ['vision'], -1, 'free', 'keep', 'You hand it over. That is what he is there for.', 'You hand it over.', { go: 'back' }]] },
  { id: 'longfree', who: ['HF', 'FF', 'MF', 'GK'], on: 'a', x: [43, 50], t: 'A free, outside the arc. {k} is making a shape with both arms that could mean anything.', ch: [
    ['Have a go for two', ['free', 'range'], 1, 'two', 'wide', 'It hangs, and it holds. Two.', 'Straight, and short.', { put: 1 }],
    ['Work it short to {mate}', ['pass', 'vision'], -3, 'passist', 'keep', 'Two quick passes, and {mate} is in front of the posts. Over.', 'It comes to nothing, but you still have it.'],
    ['Drop it in on the square', ['pass', 'vision'], 6, 'gassist', 'lost', 'It drops on the goalkeeper\'s head, and {mate} is first to it. Goal.', 'Their full-back has been waiting all day for one of those.', { go: 'goal' }]] },
  { id: 'overlap', who: ['HB', 'FB', 'MF'], on: 'a', x: [30, 46], w: 'w', t: 'You have carried it from your own half, and there is still nobody on you.', ch: [
    ['Keep going until somebody stops you', ['stamina', 'pace'], 5, 'on', 'lost', 'They keep backing off, so you keep going.', 'Somebody stops you, with interest.', { ok: 's_through', to: [22, 0.2] }],
    ['Kick it across to {mate}', ['pass', 'vision'], 2, 'passist', 'lost', 'A long diagonal ball. {mate} has time to pick a side.', 'It hangs, and {foe} is under it.', { to: [26, -0.4] }],
    ['Give it, and get back into position', ['pass'], -24, 'keep', 'lost', 'Nobody will remember it, but {k} will.', 'A lazy hand-pass, and it is picked off.', { go: 'back', f: [{ mgr: 1 }, {}] }]] },
  { id: 'counter', who: MID, on: 'a', x: [55, 78], t: 'You win a breaking ball, and look up. They have only four back, and all four are running towards their own goal.', ch: [
    ['Kick it early, over the top', ['pass', 'vision'], -8, 'on', 'lost', 'It bounces once. {mate} has the ball, and is looking for you.', 'It runs away from everyone, and over the end line.', { ok: 's_mateback', to: [19, 0] }],
    ['Run it yourself', ['pace', 'stamina'], -1, 'on', 'lost', 'Forty metres on, you still have it.', 'You are caught from behind.', { ok: 's_twoonone', to: [24, 0] }],
    ['Slow it down', ['vision'], -20, 'keep', 'keep', 'Your legs needed that. So did everyone else\'s.', 'You turn back. Half the crowd groans.', { go: 'back' }]] },
  { id: 'crossfield', who: ['MF', 'HF', 'HB'], on: 'a', x: [41, 52], w: 'w', t: 'Everyone is on your side of the pitch. {mate} is alone on the far side, with one arm up.', ch: [
    ['Switch it with one kick', ['pass', 'range'], 1, 'passist', 'lost', 'Fifty metres, on the chest. {mate} takes a hop and puts it over.', 'Cut out. That is a long run back.', { to: [30, -0.7] }],
    ['Work it over by hand', ['vision', 'pass'], -27, 'keep', 'lost', 'By the time it gets there {mate} is marked, but you still have it.', 'They press, and somebody panics.', { go: 'back' }],
    ['Go for it yourself from here', ['range'], 6, 'two', 'wide', 'From out there? Yes, from out there.', 'From out there? No.', { needTwo: 1 }]] },
  { id: 'insidemark', who: ['FF', 'HF'], on: 'a', x: [12, 19], t: 'You catch a kicked pass clean over your head. The referee\'s arm goes up for the mark.', ch: [
    ['Take the mark', ['free', 'kick'], 5, 'point', 'wide', 'You take your time, and then you take your point.', 'All that time, and you still hurry it.', { put: 1 }],
    ['Play on, and go at goal', ['pace', 'strength'], -10, 'on', 'lost', '{foe} stops for the whistle. You do not.', '{foe} was waiting for you to try it.', { ok: 's_square', to: [9, 0] }],
    ['Slip it to {mate} on the run', ['pass', 'vision'], 9, 'gassist', 'lost', '{mate} comes off your shoulder and buries it.', '{mate} had stopped running.']] },
  { id: 'brokenplay', who: ['FF', 'HF', 'MF'], on: 'a', x: [5, 11], w: 'c', t: 'It is bouncing around the small square like a loose hen. Everybody has kicked at it, and nobody has hit it.', ch: [
    ['Pull on it', ['kick', 'pace'], 11, 'goal', 'saved', 'In off somebody\'s knee. You are claiming it.', 'It hits the goalkeeper, who knows nothing about it.'],
    ['Pick it up and get a shot away', ['tackle', 'kick'], -17, 'point', 'lost', 'You dig it out and fist it over the bar.', 'You are buried under four of them.'],
    ['Draw the foul', ['strength', 'vision'], 12, 'pen', 'lost', 'You get your body in front, and down you go. Penalty.', 'The referee tells you to get up.']] },
  { id: 'gkup', who: ['GK'], on: 'a', x: [44, 56], t: 'You have come over halfway as the spare man, and {mate} throws you the ball. Your own goal is a long way behind you, with nobody in it.', ch: [
    ['Shoot', ['range', 'free'], 1, 'two', 'wide', 'It sails over. You run back with both arms in the air.', 'Wide. You run back a lot faster than you came up.'],
    ['Give it, and stay up as cover', ['pass', 'vision'], -20, 'keep', 'lost', 'They have to mark you now, and that leaves somebody free.', 'It is cut out, and the race is on.', { no: 's_gkrace', go: 'left' }],
    ['Thread it inside to {mate}', ['pass', 'vision'], -8, 'passist', 'lost', 'A goalkeeper with an assist. They will hate that.', 'Picked off, with you on the wrong side of the pitch.', { no: 's_gkrace', to: [22, 0.2] }]] },
  { id: 'gkfree', who: ['GK'], on: 'a', x: [44, 52], w: 'c', t: 'A free from distance. {mate} looks at it, and then looks at you.', ch: [
    ['Jog up and take it', ['range', 'free'], -3, 'two', 'wide', 'Your kick. Your two points.', 'It is a long jog home.', { put: 1 }],
    ['Wave {mate} on to take it', ['vision'], -19, 'free', 'keep', 'You stay where you are paid to be. Well, not paid.', '{mate} plays it short.', { go: 'back' }]] },
  { id: 'fbup', who: ['FB'], on: 'a', x: [24, 40], t: 'You followed your man all the way up the field, and now the ball is in your hands. This is not your half.', ch: [
    ['Shoot. When will you be here again?', ['kick'], 5, 'point', 'wide', 'The whole full-back line is screaming at you, in a good way.', 'Now you remember why you are a back.'],
    ['Give it to somebody who does this for a living', ['pass', 'vision'], -5, 'passist', 'lost', '{mate} takes it off you and puts it over.', 'It is cut out, and you have a very long way to run.'],
    ['Turn around and run home', ['stamina', 'pace'], -28, 'keep', 'lost', 'You are back before anybody notices.', 'They win it and go straight to the hole you left.', { go: 'back' }]] },
  { id: 'sidelineball', who: ['HF', 'MF', 'HB'], on: 'a', x: [48, 53], w: 'line', t: 'A sideline ball, right in front of the bench. You have it in your hands.', ch: [
    ['Curl it in off the outside', ['free', 'range'], -6, 'two', 'wide', 'The bench is on the pitch. The linesman wants them off it.', 'It bends beautifully, and keeps bending.', { put: 1 }],
    ['Kick it short to {mate}', ['pass'], -24, 'keep', 'lost', '{mate} has it. Go again.', '{mate} is robbed on the line.'],
    ['Hang it up on the far post', ['pass', 'vision'], 17, 'gassist', 'lost', '{mate} arrives at the back post like a late bus. Goal.', 'The goalkeeper comes and takes it off everybody\'s head.', { to: [8, -0.3] }]] },
  { id: 'recycled', who: ['MF', 'HF', 'HB'], on: 'a', x: [41, 50], w: 'c', t: 'Two minutes of hand-passing, and the crowd have started to hum. Someone has to do something.', ch: [
    ['Shoot from out here', ['range'], 11, 'two', 'wide', 'Two points. The humming stops.', 'The humming gets louder.'],
    ['Burst through the middle', ['pace', 'strength'], -1, 'on', 'lost', 'Nobody expected that, including {mate}.', 'There are eleven of them in there.', { ok: 's_through', to: [23, 0] }],
    ['Keep it going, and wait', ['pass', 'vision'], -27, 'keep', 'lost', 'Somebody will blink, and it will not be you.', 'You blink.', { go: 'back' }]] },
  // ---------- defending ----------
  { id: 'oneonone', who: BK, on: 'd', x: [18, 32], t: '{foe} has the ball and is squaring you up. It is just the two of you.', ch: [
    ['Stay on your feet and show the sideline', ['mark', 'pace'], -10, 'hold', 'apoint', '{foe} runs out of grass, and has to turn back.', '{foe} gets half a metre, and it is over the bar.'],
    ['Go for the ball with the near hand', ['tackle', 'pace'], 16, 'won', 'foul', 'One touch. It pops up, and it is yours.', 'You get the wrist. Free in.', { okx: 's_clear' }],
    ['Meet the shoulder', ['strength', 'tackle'], -2, 'hold', 'foul', 'Hard, fair, and heard in the back row.', 'Hard, and not fair.', { f: [{ name: 1 }, {}] }]] },
  { id: 'block', who: [...BK, 'MF'], on: 'd', x: [20, 38], w: 'c', t: '{foe} is winding up to shoot, and you are two metres away.', ch: [
    ['Dive full length with both hands', ['tackle', 'pace'], 3, 'won', 'apoint', 'Smack. It hits your hands, and drops in front of {mate}.', 'It goes through where you were a moment ago.'],
    ['Stay up and get in the way', ['mark', 'strength'], -6, 'hold', 'apoint', 'You make it awkward, and it drops short.', 'It was never awkward enough.'],
    ['Get your body in front of {foe} and slow the kick', ['strength', 'mark'], 1, 'hold', 'foul', 'There is nowhere to swing the leg. {foe} turns back.', 'You arrive half a second after the ball. Free in.']] },
  { id: 'crossover', who: BK, on: 'd', x: [6, 16], w: 'c', t: 'A high ball drops on your square. {foe} has a run on you, and the goalkeeper is shouting something.', ch: [
    ['Fist it as far as you can', ['catch', 'strength'], 32, 'hold', 'apoint', 'Away, over the sideline and into a woman\'s handbag.', 'It goes straight up, and comes straight down to them.'],
    ['Catch it', ['catch'], -3, 'won', 'agoal', 'Two hands, over everybody. The place goes up.', 'It slips through your fingers and into the net.', { okx: 's_clear' }],
    ['Leave it to the goalkeeper', ['vision'], -9, 'won', 'agoal', 'The goalkeeper comes and takes it. Good call.', 'The goalkeeper was shouting "yours".']] },
  { id: 'goalthreat', who: BK, on: 'd', x: [8, 16], t: '{foe} is through on goal, half a step in front of you.', ch: [
    ['Chase, and get a hand in at the last second', ['pace', 'tackle'], -5, 'won', 'agoal', 'The very tips of your fingers. The ball rolls away from goal.', 'You get there as the net is moving.'],
    ['Force {foe} wide and leave it to the goalkeeper', ['mark', 'pace'], 23, 'hold', 'apoint', 'The angle closes, and the shot goes into the side netting.', '{foe} settles for the point.'],
    ['Throw yourself at the shot', ['strength', 'stamina'], 2, 'won', 'apen', 'It hits you somewhere you will feel tomorrow, and stays out.', 'You get all of {foe} and none of the ball. Penalty.', { f: [{ name: 2, body: -2 }, {}] }]] },
  { id: 'kickpassin', who: BK, on: 'd', x: [20, 34], t: 'You see the kick pass before it is kicked. {foe} is behind you, and the ball is going to come across you both.', ch: [
    ['Get out in front', ['pace', 'vision'], -20, 'on', 'agoal', 'You are out in front, and gone with it.', 'You miss it by a fingernail, and there is nobody behind you.', { ok: 's_clear' }],
    ['Stay goal side', ['mark'], 10, 'hold', 'apoint', '{foe} wins it and has nowhere to go with it.', '{foe} turns, and it is over.'],
    ['Get a fist to it', ['catch', 'tackle'], 17, 'won', 'apoint', 'You break it out to {mate}.', 'You break it to one of them.']] },
  { id: 'arcdef', who: ['HB', 'MF', 'HF'], on: 'd', x: [40, 47], w: 'c', t: '{foe} has it outside the arc, and is looking at the posts.', ch: [
    ['Get right up on top of {foe}', ['pace', 'mark'], -1, 'hold', 'apoint', '{foe} has to turn around and go back.', '{foe} goes past you and scores the one.'],
    ['Stay off and guard the run', ['vision', 'mark'], -17, 'hold', 'atwo', 'The run was the plan. It is gone now.', 'You gave {foe} the shot, and {foe} took it. Two.'],
    ['Strip the ball on the solo', ['tackle'], 25, 'won', 'foul', 'It is on its way back up off the boot when you take it.', 'All boot. Free out there, and a long one.', { okx: 's_clear' }]] },
  { id: 'trackback', who: ['HF', 'FF', 'MF'], on: 'd', x: [30, 55], t: 'You lose the ball up the field, and {foe} takes off. It is sixty metres to your goal, and it is your runner.', ch: [
    ['Chase all the way', ['stamina', 'pace'], 2, 'won', 'apoint', 'You catch {foe} on the 20 and flick it away from behind.', 'You catch {foe} as the ball goes over the bar.', { f: [{ mgr: 2 }, { mgr: 1 }] }],
    ['Point, and shout for somebody to pick {foe} up', ['vision'], -4, 'hold', 'apoint', '{mate} steps across. Nicely organised.', 'Everybody points at everybody else.', { f: [{}, { mgr: -2 }] }],
    ['Slow {foe} down until help comes', ['strength', 'mark'], -2, 'hold', 'foul', 'Two more jerseys arrive, and {foe} has nowhere to go.', 'You slow {foe} down with your arm. Free in.']] },
  { id: 'fwtackle', who: ['HF', 'FF'], on: 'd', x: [70, 95], t: 'Their corner-back has it, and is looking for somebody to give it to. You are the first one there.', ch: [
    ['Press hard', ['tackle', 'stamina'], -1, 'won', 'pass', 'It spills, and you have it in front of their goal.', 'One step, and the corner-back is around you.', { okn: 's_steal', to: [100, 0] }],
    ['Cut off the easy pass', ['vision'], -8, 'hold', 'pass', 'The only pass left is a bad one. They kick it away.', 'There was an easier pass than the easy one.'],
    ['Keep your energy', ['stamina'], -13, 'rest', 'pass', 'You get your breath back. Nobody minds, this time.', 'You stand and watch.']] },
  { id: 'gkone', who: ['GK'], on: 'd', x: [2, 6], w: 'c', t: '{foe} is through, and there is nobody left but you.', ch: [
    ['Rush out and make yourself big', ['keep', 'pace'], 4, 'won', 'agoal', 'It hits your chest and bounces out to {mate}.', 'Around you, and in.'],
    ['Stay on the line and wait', ['keep'], 5, 'hold', 'agoal', 'Down low to your left. A fingertip, and away for a 45.', 'Into the bottom corner. No chance.', { f: [{ name: 1 }, {}] }],
    ['Leave the point open, and guard the goal', ['keep', 'vision'], -21, 'apoint', 'agoal', '{foe} takes the point. You would have taken that a second ago.', '{foe} was never going to take the point.']] },
  { id: 'gkhigh', who: ['GK'], on: 'd', x: [2, 8], w: 'c', t: 'A long one is dropping under your crossbar, and there is a crowd in your square.', ch: [
    ['Come and catch it', ['catch', 'strength'], -1, 'won', 'apoint', 'Yours. You land on two of theirs and one of your own.', 'You get a hand to it, and so does {foe}. Fisted over.'],
    ['Punch it', ['catch', 'keep'], -7, 'hold', 'apoint', 'It clears the square, and the danger.', 'It goes as far as their half-forward, who says thank you.'],
    ['Tap it out over the end line', ['keep'], -5, 'hold', 'apoint', 'Behind for a 45. Everyone gets back, and it comes to nothing.', 'You tap it on to the bar, and {foe} fists the rebound over.']] },
  { id: 'gkshort', who: ['GK'], on: 'd', x: [2, 6], w: 'c', t: 'The shot takes a touch off {mate} and changes direction.', ch: [
    ['Throw out a leg', ['keep', 'pace'], 0, 'hold', 'agoal', 'Off the shin, and around the post. You meant it.', 'The wrong leg.'],
    ['Go with both hands', ['keep', 'catch'], 6, 'won', 'agoal', 'You hold it. You are not sure how.', 'It goes underneath you.']] },
  // ---------- kick-outs ----------
  { id: 'ko_gk', who: ['GK'], on: 'k', x: [18, 20], w: 'c', t: 'Your kick-out. They are pushing up on everything, and the clock has started.', ch: [
    ['Drill it long down the middle', ['pass', 'strength'], 18, 'wonko', 'lostko', '{mate} goes up in a crowd and comes down with it.', 'Broken, and they are on to it first.', { to: [72, 0] }],
    ['Find {mate} short in the corner', ['pass', 'vision'], -18, 'keep', 'agoal', 'On the chest, with a yard to spare. Out you go.', 'Too short. {foe} takes it and does not miss.', { to: [42, 0.8] }],
    ['Into the pocket, over the first line', ['pass'], 28, 'break', 'lostko', 'It drops into the only space on the field, and {mate} is away.', 'It drops into the only space with nobody in it.', { to: [58, -0.6] }]] },
  { id: 'ko_gk2', who: ['GK'], on: 'k', x: [18, 20], w: 'c', t: 'Another kick-out. {mate} has a hand down by the hip. That is the signal.', ch: [
    ['Trust the signal', ['pass', 'vision'], 10, 'break', 'lostko', '{mate} goes one way, the ball goes the other, and they meet.', 'It was the signal for something else.', { to: [56, 0.6] }],
    ['Ignore it, and go long', ['pass', 'range'], -10, 'wonko', 'lostko', 'Sixty-five metres, and won.', 'Sixty-five metres, and lost.', { to: [82, 0] }],
    ['Take the safe one', ['pass'], -9, 'keep', 'lostko', 'Three metres outside the arc. Boring, and yours.', 'It does not travel past the arc. Their ball.', { to: [44, -0.7] }]] },
  { id: 'ko_ours', who: ['MF', 'HB', 'HF'], on: 'k', x: [58, 74], w: 'c', t: 'Our kick-out is coming long, right on top of you. {foe} has a knee in your back.', ch: [
    ['Catch it', ['catch', 'strength'], 1, 'on', 'lostko', 'Clean, over two of them. The referee offers you the mark.', '{foe} gets up on your shoulder and takes it.', { ok: 's_mark', to: [70, 0], f: [{ name: 1 }, {}] }],
    ['Break it to {mate}', ['catch', 'vision'], 0, 'wonko', 'lostko', 'Down to {mate}, who is already running.', 'Down to nobody. They get there first.', { go: 'left' }],
    ['Hold {foe} off, and let it bounce', ['strength', 'mark'], -1, 'wonko', 'lostko', 'It bounces your way. You were owed one.', 'It bounces their way.', { go: 'right' }]] },
  { id: 'ko_theirs', who: ['MF', 'HF', 'HB'], on: 'k', x: [74, 96], t: 'Their kick-out. The goalkeeper is taking an age over it.', ch: [
    ['Push up on the short one', ['pace', 'vision'], 3, 'won', 'pass', 'The goalkeeper kicks it to where your marker was. You are there instead.', 'It goes over your head, and there is a lot of room behind you.', { okn: 's_steal', go: 'up' }],
    ['Drop back under the long one', ['catch', 'strength'], 4, 'won', 'pass', 'It hangs for ever, and you take it.', '{foe} takes it off your fingertips.', { go: 'back' }],
    ['Pretend to go, and then sit', ['vision', 'stamina'], -9, 'hold', 'pass', 'The goalkeeper changes his mind, and then the kick. Over the sideline.', 'Nobody was fooled.', { go: 'left' }]] },
  { id: 'ko_breaking', who: ['HB', 'HF', 'MF'], on: 'k', x: [56, 80], t: 'A kick-out breaks loose between four of you. It is there for anybody.', ch: [
    ['Dive on it', ['tackle', 'strength'], -11, 'wonko', 'foul', 'You come up with it, and most of the grass.', 'You are on the ground on top of it. Free against you.'],
    ['Toe it on and run', ['pace', 'kick'], 8, 'on', 'lostko', 'One touch past the first, one past the second. You are away.', 'You toe it to them.', { ok: 's_twoonone', to: [28, 0] }],
    ['Let {mate} go for it, and cover', ['vision'], -3, 'wonko', 'lostko', '{mate} has it, and you are free for the pass.', '{mate} is second to it.', { go: 'back' }]] },
  // ---------- off the ball ----------
  { id: 'x_legs', who: OUT, on: 'x', when: c => c.min > 45, t: 'Your calves are twitching. There is a break in play while somebody ties a lace very slowly.', ch: [
    ['Stretch, drink, breathe', ['stamina'], -14, 'rest', 'nothing', 'You feel it come back into your legs.', 'The ball is thrown in before you are finished.'],
    ['Gather them in for ten seconds', ['vision', 'strength'], -1, 'lift', 'flat', 'It is not a speech. It is four words, and it works.', 'Nobody has the breath to listen.', { f: [{ mgr: 1 }, {}] }],
    ['Tell the bench you are fine', ['stamina', 'strength'], -1, 'lift', 'flat', 'You win the next two balls, just to prove it.', 'You are not fine.']] },
  { id: 'x_row', who: ALL, on: 'x', t: 'There is a bit of a gathering on the 45. Jerseys are being held, and nobody is really hitting anybody.', ch: [
    ['Pull {mate} out of it', ['strength', 'vision'], 12, 'lift', 'nothing', 'You get {mate} out before the linesman gets a number.', 'You arrive when it is over.', { f: [{ mgr: 1 }, {}] }],
    ['Get in there', ['strength'], -8, 'lift', 'yellow', 'Fourteen of them behind you. The place is hopping.', 'The linesman got one number, and it was yours.', { f: [{ club: 1 }, {}] }],
    ['Stay out, and get your breath', ['stamina'], -20, 'rest', 'nothing', 'Thirty free seconds.', 'It ends as you sit down.']] },
  { id: 'x_talk', who: ALL, on: 'x', t: '{foe} has been talking in your ear since the throw-in. Now it is about your last game.', ch: [
    ['Say nothing', ['strength', 'vision'], -11, 'rest', 'flat', '{foe} runs out of material before half-time.', 'You say nothing. It still gets in.'],
    ['Say something back', ['vision'], 5, 'lift', 'flat', '{mate} laughs so hard that even {foe} smiles.', 'It sounded better in your head.', { okL: ['s_grudge', 12] }],
    ['Win the next ball and say it then', ['tackle', 'catch'], 3, 'lift', 'flat', 'You win it, and then you say it.', '{foe} wins it, and says it again.', { okL: ['s_grudge', 10], noL: ['s_grudge', 10] }]] },
  { id: 'x_injury', who: ALL, on: 'x', t: 'You land awkwardly on your ankle. The physio is already running.', ch: [
    ['Run it off', ['stamina', 'strength'], -3, 'nothing', 'knock', 'It loosens out. You were lucky.', 'It gets worse with every step.', { f: [{}, { body: -5 }] }],
    ['Sit down and get it strapped', ['vision'], -4, 'rest', 'flat', 'Two minutes and half a roll of tape. Grand.', 'You go stiff sitting there.'],
    ['Tell them the truth', ['vision'], -40, 'offhurt', 'offhurt', 'You come off. The ankle thanks you on Monday.', 'You come off.', { f: [{ body: 5 }, { body: 5 }] }]] },
  { id: 'x_signal', who: ['MF', 'HF', 'HB', 'FB'], on: 'x', t: 'You notice that their number six goes with the ball every single time.', ch: [
    ['Tell {mate} to run into the space', ['vision', 'pass'], 9, 'gassist', 'nothing', 'Next attack, he goes with the ball. {mate} goes into the hole, and it ends in the net.', 'He reads it. Maybe he heard you.', { hard: 14 }],
    ['Tell the sideline', ['vision'], -6, 'lift', 'nothing', '{k} changes one thing, and it works at once.', 'The message arrives as something else.', { f: [{ mgr: 3 }, {}] }],
    ['Keep it for the last ten minutes', ['vision'], -4, 'nothing', 'nothing', 'You put it in your pocket.', 'You put it in your pocket, and somebody else tells him.', { okL: ['s_six', 14] }]] },
];

// ---------- moments that only happen when something else has happened ----------
export const STEPS = [
  { id: 's_through', on: 'a', x: [13, 24], w: 'c', t: 'You are through the first line. One defender is coming across, and the goalkeeper is on his toes.', ch: [
    ['Go for goal', ['kick', 'pace'], -2, 'goal', 'saved', 'Low, hard, into the corner. The net tells you first.', 'The goalkeeper gets a leg to it.'],
    ['Take the point', ['kick'], -20, 'point', 'wide', 'Over the bar, and you are already running back.', 'You lift your head too early.'],
    ['Slip it to {mate}', ['pass', 'vision'], 4, 'gassist', 'lost', 'The defender comes to you, the ball goes to {mate}, and {mate} has an empty goal.', 'The defender stays with {mate}, and the pass goes straight to him.', { to: [9, 0.4] }]] },
  { id: 's_twoonone', on: 'a', x: [20, 30], w: 'c', t: 'Two of you against one of them. {mate} is on your left, and the defender does not know who to take.', ch: [
    ['Draw the defender, and give it', ['pass', 'vision'], 10, 'gassist', 'lost', 'Perfect timing. {mate} rolls it into the net.', 'You wait half a second too long.', { to: [11, -0.4] }],
    ['Sell the pass, and go yourself', ['pace', 'vision'], -8, 'on', 'lost', 'The defender goes for it, along with half the crowd.', 'He does not go for it.', { ok: 's_square', to: [11, 0] }],
    ['Put it over', ['kick'], -4, 'point', 'wide', 'A point. You will both wonder about it later.', 'You get neither.']] },
  { id: 's_square', on: 'a', x: [6, 13], w: 'c', t: 'You have the ball in front of goal, and your heart is in your ears.', ch: [
    ['Bury it', ['kick', 'strength'], 3, 'goal', 'saved', 'Roof of the net. You do not remember hitting it.', 'Straight at the goalkeeper.'],
    ['Fist it over', ['kick'], -28, 'point', 'wide', 'The sure point.', 'How did you miss that?'],
    ['Square it to {mate}', ['pass', 'vision'], 1, 'gassist', 'lost', '{mate} only has to fall over the line with it.', 'It is behind {mate}, and it is gone.', { to: [6, -0.5] }]] },
  { id: 's_endline', on: 'a', x: [6, 12], w: 'w', t: 'You are along the end line, with no angle and two of them closing.', ch: [
    ['Cut it back to {mate}', ['pass', 'vision'], 5, 'gassist', 'lost', '{mate} meets it on the edge of the small square. Goal.', 'It hits a boot and goes away from goal.', { to: [12, 0] }],
    ['Fist it over from there', ['kick'], -20, 'point', 'wide', 'The angle was a rumour. Point.', 'The angle was real.'],
    ['Roll your marker and go for goal', ['strength', 'kick'], 2, 'goal', 'saved', 'Around him, and in at the near post. Nobody does that.', 'The near post was closed.']] },
  { id: 's_mateback', on: 'a', x: [16, 28], w: 'c', t: '{mate} wins it with his back to goal, and you are arriving at full pace.', ch: [
    ['Take it off the shoulder and go', ['pace', 'stamina'], -1, 'on', 'lost', 'The pop pass is perfect. You do not break stride.', 'It is at your ankles.', { ok: 's_square', to: [10, 0] }],
    ['Stop, take it, and pick your spot', ['kick', 'vision'], 3, 'point', 'wide', 'All the time in the world. Over.', 'All the time in the world, and a bad kick.'],
    ['Run past as a decoy', ['vision', 'stamina'], -9, 'passist', 'lost', 'They all follow you. {mate} turns and scores.', 'Nobody follows you, and {mate} is swamped.', { go: 'left' }]] },
  { id: 's_mark', on: 'a', x: [64, 82], w: 'c', t: 'You have the mark in the middle of the field. They are backing off.', ch: [
    ['Play on at once', ['pace', 'vision'], -3, 'on', 'lost', 'They had stopped. You are thirty metres on before they start again.', 'They had not stopped.', { ok: 's_twoonone', to: [27, 0] }],
    ['Take the free kick, and find {mate}', ['pass'], -12, 'on', 'lost', 'A lovely kick into the corner. {mate} has it, and looks up for you.', 'A bit too much on it.', { ok: 's_mateback', to: [24, 0.4] }],
    ['Settle it', ['vision'], -24, 'keep', 'keep', 'Good. Ours. Breathe.', 'You take too long, but it is still ours.', { go: 'back' }]] },
  { id: 's_steal', on: 'a', x: [18, 29], t: 'You have won it high up the field, and their whole team is on the wrong side of you.', ch: [
    ['Straight for goal', ['pace', 'kick'], -5, 'goal', 'saved', 'They never got back. Low past the goalkeeper.', 'The goalkeeper is out quickly, and smothers it.'],
    ['Take the point while it is on', ['kick'], -11, 'point', 'wide', 'A turnover, and a point. That one hurts them.', 'You rush it.'],
    ['Wait for {mate}', ['vision', 'pass'], 8, 'gassist', 'lost', 'You hold it, hold it, give it. Goal.', 'You hold it for too long.', { to: [12, 0.3] }]] },
  { id: 's_clear', on: 'a', x: [98, 126], t: 'You have it, deep in your own half, with two of them coming at you and the crowd on its feet.', ch: [
    ['Put the head down and run', ['pace', 'stamina'], 5, 'on', 'lost', 'Past the first. Past the second. You are over halfway.', 'You run into the second.', { ok: 's_twoonone', to: [28, 0] }],
    ['Kick it long', ['pass', 'range'], -3, 'on', 'lost', 'Seventy metres, into {mate}\'s chest.', 'Seventy metres, to nobody.', { ok: 's_mateback', to: [22, 0] }],
    ['Give it to {mate}, and get back in', ['pass'], -13, 'keep', 'lost', 'The simple thing, done well.', 'The simple thing, done badly.', { go: 'left', f: [{ mgr: 1 }, {}] }]] },
  { id: 's_gkrace', on: 'd', x: [30, 60], w: 'c', t: '{foe} has it, and your goal is empty. It is between you and {foe}, and {foe} knows it.', ch: [
    ['Sprint for the line', ['pace', 'stamina'], -4, 'hold', 'agoal', 'You get back just in time to look calm.', 'You watch it bounce over the line from twenty metres away.', { go: 'back' }],
    ['Go for the ball', ['tackle', 'pace'], -1, 'won', 'agoal', 'You hit it, and him, and the ball. In that order, but the referee waves on.', 'He goes around you as if you were a cone.'],
    ['Take the foul out here', ['strength'], 28, 'foul', 'black', 'A free in, a long way out. You would take it every time.', 'Black card. The sub goalkeeper is looking for his gloves.']] },
  { id: 's_grudge', on: 'x', t: '{foe} is back, and does not look like someone who wants to talk any more.', ch: [
    ['Offer a hand', ['vision'], -21, 'rest', 'flat', '{foe} takes it. That is the end of that.', '{foe} looks at it.'],
    ['Give {foe} a shoulder on the next ball', ['strength', 'tackle'], -7, 'lift', 'yellow', 'Fair, square, and into the hoarding.', 'Square, but not fair. Yellow card.'],
    ['Let the football do it', ['kick', 'pace'], 33, 'point', 'nothing', 'You take {foe} on the outside and put it over. You say nothing. You do not need to.', '{foe} is ready for you.', { hard: 1 }]] },
  { id: 's_six', on: 'x', t: 'Their number six is still chasing the ball. You have been waiting for this.', ch: [
    ['Send {mate} into the hole', ['vision', 'pass'], 11, 'gassist', 'nothing', 'He goes. {mate} goes the other way. Goal.', 'He has been told.'],
    ['Go into the hole yourself', ['pace', 'kick'], -26, 'point', 'nothing', 'Nobody within fifteen metres of you. Over the bar.', 'The pass never comes.']] },
];

// The last ten minutes of a tight game.
export const LATE = [
  { id: 'l_level', who: ['MF', 'HF', 'FF', 'HB'], on: 'a', x: [30, 39], when: c => c.m === 0, t: 'Level. The board says three minutes. The ball comes to you, and thirteen people are screaming different things.', ch: [
    ['Take it on now', ['kick'], 9, 'point', 'wide', 'You do not hear it go over. You hear everything else.', 'It shaves the post on the wrong side.', { f: [{ name: 4 }, {}] }],
    ['Work it closer', ['pass', 'vision'], -3, 'on', 'lost', 'Four passes, and you have it back in front of the posts.', 'The fourth pass is the wrong one.', { ok: 'l_frontof', to: [24, 0] }],
    ['Draw the free', ['strength', 'pace'], 0, 'free', 'lost', '{foe} pulls you down. You were hoping for that.', 'The whistle does not come.']] },
  { id: 'l_frontof', on: 'a', x: [18, 28], w: 'c', step: 1, t: 'This is the one. In front of the posts, with everyone standing up.', ch: [
    ['Put it over', ['kick'], -13, 'point', 'wide', 'Over. You are swallowed up by people you have never met.', 'You will see that one for years.', { f: [{ name: 4 }, { name: -1 }] }],
    ['Go for the kill', ['kick', 'pace'], -3, 'goal', 'saved', 'Goal. It is over, and so are you, under eleven people.', 'Saved. The noise goes out of the place.', { f: [{ name: 6 }, { mgr: -2 }] }]] },
  { id: 'l_down', who: ['MF', 'HF', 'FF', 'HB'], on: 'a', x: [41, 46], when: c => c.m === -2 || c.m === -1, t: 'Behind, with a minute on the clock. You have the ball outside the arc.', ch: [
    ['Go for the two', ['range', 'kick'], 5, 'two', 'wide', 'Two. Two! {k} is on the pitch, and has to be carried off it.', 'It drops short, into the goalkeeper\'s arms.', { f: [{ name: 6 }, {}] }],
    ['Kick it in on top of them', ['pass', 'vision'], 9, 'gassist', 'lost', 'It bounces, breaks, and {mate} pulls. Goal.', 'It is fisted out, and the whistle is coming.', { to: [9, 0] }],
    ['Run at them and draw a free', ['pace', 'strength'], -23, 'free', 'lost', 'They have to foul you, and they do.', 'They know what you want, and stand back.', { to: [30, 0] }]] },
  { id: 'l_three', who: ['MF', 'HF', 'FF', 'HB'], on: 'a', x: [22, 36], when: c => c.m <= -3 && c.m >= -5, t: 'You need a goal. You have time for one more attack, and you have the ball.', ch: [
    ['Drop it on the square', ['pass', 'vision'], 11, 'gassist', 'lost', 'A tangle of bodies, a roar, and the net moves.', 'The full-back catches it, and falls on it.', { to: [7, 0] }],
    ['Run at the middle of them', ['pace', 'strength'], -6, 'on', 'lost', 'You find a gap that was not there.', 'You find a wall.', { ok: 's_square', to: [10, 0] }],
    ['Take the point, and go after the kick-out', ['kick'], -5, 'point', 'wide', 'Over. Now press everything.', 'Wide, and so is your last chance.']] },
  { id: 'l_up', who: OUT, on: 'a', x: [44, 72], when: c => c.m >= 1 && c.m <= 3, t: 'In front, with two minutes left, and the ball is in your hands.', ch: [
    ['Keep it. Just keep it', ['pass', 'stamina'], -8, 'keep', 'lost', 'Fourteen passes. They are chasing shadows.', 'They force one bad pass, and it is on again.', { go: 'back', f: [{ mgr: 1 }, {}] }],
    ['Go and finish it', ['pace', 'kick'], 9, 'on', 'lost', 'They have nobody left at the back.', 'You are turned over, with everybody up the field.', { ok: 's_twoonone', to: [26, 0] }],
    ['Win a free, and stand over it', ['strength', 'vision'], -5, 'keep', 'lost', '{foe} hauls you down. You tie one lace, and then the other.', 'The referee has seen that one before.', { go: 'left' }]] },
  { id: 'l_hold', who: OUT, on: 'd', x: [18, 36], when: c => c.m >= 1 && c.m <= 2, t: 'They have it for the last attack. {foe} is coming at you, and {foe} is not going to pass.', ch: [
    ['Do not foul. Do not foul', ['mark', 'pace'], 0, 'hold', 'apoint', 'You keep your hands to yourself, and {foe} runs out of room.', '{foe} gets the shot away, and it is over.'],
    ['Win it', ['tackle'], 20, 'won', 'foul', 'You strip it clean. The whistle goes with the ball in your arms.', 'Free in, and it is a scoreable one.', { f: [{ name: 3 }, {}] }],
    ['Make {foe} shoot from there', ['vision', 'strength'], -13, 'hold', 'atwo', 'It is a bad shot, and it is what you wanted.', 'It was a good shot.']] },
  { id: 'l_gk', who: ['GK'], on: 'k', x: [18, 20], w: 'c', when: c => Math.abs(c.m) <= 3, t: 'The last kick-out. Win it and you have the last attack. Lose it and they do.', ch: [
    ['Go long to {mate}', ['pass', 'strength'], 17, 'wonko', 'lostko', 'Up, and up, and down in the right hands.', 'Up, and up, and down in the wrong hands.', { to: [74, 0] }],
    ['The short one you have been saving', ['pass', 'vision'], -14, 'break', 'agoal', 'Nobody is within ten metres of {mate}. Go.', '{foe} has been waiting for it all day.', { to: [42, 0.8] }],
    ['Put it out over the sideline, far down', ['pass', 'range'], 10, 'hold', 'lostko', 'Not pretty. Everybody gets their shape back.', 'It stays in.', { to: [80, 0.95] }]] },
  { id: 'l_save', who: ['GK'], on: 'd', x: [2, 6], w: 'c', when: c => c.m >= 0 && c.m <= 3, t: 'Last play. The ball breaks to {foe}, seven metres out.', ch: [
    ['Dive at the boot', ['keep', 'strength'], -1, 'won', 'agoal', 'It hits you in the face. Best thing that ever happened to you.', 'You are a second late.', { f: [{ name: 5 }, {}] }],
    ['Stay up as long as you can', ['keep', 'vision'], 2, 'hold', 'agoal', 'You wait, and wait, and get a strong hand to it.', 'You wait, and {foe} waits longer.', { f: [{ name: 4 }, {}] }]] },
  { id: 'l_free', who: ['HF', 'FF', 'MF'], on: 'a', x: [28, 39], when: c => c.m <= 0 && c.m >= -1, t: 'A free, with the hooter about to go. {mate} usually takes them, and is looking at the ground.', ch: [
    ['Pick up the ball', ['free'], -9, 'point', 'wide', 'You knew when it left your boot.', 'You knew when it left your boot.', { put: 1, f: [{ name: 5 }, { name: -2 }] }],
    ['Hand it to {mate}, and say something kind', ['vision'], -11, 'free', 'nothing', '{mate} breathes out, steps up, and gives it everything.', '{mate} shakes his head. Somebody else takes it, and misses.', { f: [{ club: 1 }, {}] }]] },
];

// Before the throw-in and at half-time: no dice. a, d, k, x, late move your odds until the next one. legs: energy. more: one more moment.
export const PRE = [
  { id: 'pre_job', t: '{k} reads out the team, and stops at your name. "What are you giving me today?"', ch: [
    ['"I will be on the end of everything"', { a: 0.05, d: -0.03, more: 1 }, 'You mean it, and you will be tired.'],
    ['"My man will not get a kick"', { d: 0.06, a: -0.03 }, '{k} likes that answer.'],
    ['"I will empty the tank"', { legs: 5, k: 0.03, x: 0.03 }, 'A nod. That is all you were ever going to get.']] },
  { id: 'pre_warm', t: 'The warm-up. Your touch is off, and you have ten minutes to find it.', ch: [
    ['Kick points until it feels right', { a: 0.04, legs: -3 }, 'The last six go over.'],
    ['Hands. Only hands', { k: 0.05, d: 0.02 }, 'Thirty high balls. You drop one.'],
    ['Jog, stretch, and look at the stand', { legs: 4, late: 0.03 }, 'You find your family. Third row, under the good umbrella.']] },
  { id: 'pre_video', t: 'You have watched {foe} on video all week. What did you learn?', ch: [
    ['Always turns to the right', { d: 0.07, a: -0.02 }, 'You will be there first.'],
    ['Does not like tracking back', { a: 0.05 }, 'You are going to make {foe} run.'],
    ['Nothing. You fell asleep', { legs: 6 }, 'At least you slept.']] },
  { id: 'pre_big', when: c => c.big, t: 'The dressing room is so quiet that you can hear the studs. This is what all the wet Tuesdays were for.', ch: [
    ['Say a few words', { x: 0.06, a: 0.02, mgr: 2 }, 'You talk about the wet Tuesdays. Nobody looks at the floor.'],
    ['Sit still, and see the first ball in your head', { late: 0.05, a: 0.02 }, 'You win it every time.'],
    ['Get sick in the toilet, wash your face, go', { legs: 4, d: 0.03 }, 'It is a system, and it works for you.']] },
  { id: 'pre_first', when: c => c.debut, t: 'Your first start. The jersey was folded on the bench with the number up. It is a size too big.', ch: [
    ['Play it simple', { d: 0.04, a: 0.02 }, 'First ball: win it, give it, move.'],
    ['Go and leave a mark', { a: 0.07, d: -0.03, more: 1 }, 'You are not here to make up the numbers.'],
    ['Ring home', { x: 0.05, legs: 4, fam: 2 }, '"Just enjoy it," says {mum}. She has never enjoyed one in her life.']] },
  { id: 'pre_bench', when: c => c.bench, t: 'You are on the bench. Bib on, boots tied, nothing to do for a while.', ch: [
    ['Watch your man, and learn', { d: 0.05, a: 0.03 }, 'By half-time you know him better than his mother does.'],
    ['Keep warm the whole time', { legs: 6, k: 0.03 }, 'You jog the line forty times.'],
    ['Stay close to {k}', { x: 0.03, late: 0.05, mgr: 1 }, 'You are the first face {k} sees on turning around.']] },
];
export const HALFTIME = [
  { id: 'ht_ahead', when: c => c.m > 2, t: 'Half-time, and in front. Oranges, and too many people talking.', ch: [
    ['"Again. Same again"', { a: 0.03, d: 0.03 }, 'Nobody argues.'],
    ['"They will come at us"', { d: 0.06, a: -0.02 }, 'They do. You are ready.'],
    ['Lie on the floor', { legs: 9 }, 'You look at the ceiling. There is a football stuck in it.']] },
  { id: 'ht_behind', when: c => c.m < -2, t: 'Half-time, and behind. {k} says nothing for a full minute.', ch: [
    ['Ask for the ball', { a: 0.06, d: -0.03, more: 1 }, '"Then give it to him," says {k}, to everyone.'],
    ['Stop the bleeding first', { d: 0.05, k: 0.03 }, 'One stop, then one score. That is the whole plan.'],
    ['Tell a joke', { x: 0.07, legs: 3 }, 'It is a terrible joke. They needed it.']] },
  { id: 'ht_level', when: c => Math.abs(c.m) <= 2, t: 'Half-time. Nothing in it. You can hear them through the wall.', ch: [
    ['Win the first kick-out', { k: 0.07 }, 'You walk back out ten seconds early.'],
    ['Save it for the last ten minutes', { late: 0.06, legs: 3 }, 'You have been here before.'],
    ['Go at them straight away', { a: 0.05, legs: -4 }, 'You are running before the whistle has finished.']] },
  { id: 'ht_wet', when: c => c.wet, t: 'Half-time. It is raining sideways, and there is a river running through the dressing room.', ch: [
    ['Change everything: socks, gloves, jersey', { a: 0.04, k: 0.04 }, 'Dry gloves. You feel like a new man for four minutes.'],
    ['Keep the ball low and close', { d: 0.03, a: 0.03 }, 'Nobody ever dropped a ball that was in his arms.'],
    ['Tea', { legs: 7, x: 0.03 }, 'Who made tea? It does not matter. Tea.']] },
];
// Said after a game, when you were very good or very bad.
export const AFTER = {
  star1: ['"Man of the match. Talk us through it."', [['Talk about the team', { mgr: 2, club: 1 }], ['Enjoy it', { name: 3, mgr: -1 }], ['Thank {mum} and {dad}', { fam: 4 }]]],
  star2: ['A small boy wants your jersey. He has been waiting an hour, and it is raining.', [['Give it to him', { name: 3, club: 1 }], ['Sign his, and take a photo', { name: 2 }], ['Give him the gloves, and stay talking', { name: 2, fam: -1, form: 0.3 }]]],
  star3: ['"They are saying you are the best around in your position."', [['Laugh at it', { mgr: 2 }], ['Say that you work for it', { name: 2, form: 0.3 }], ['Say your old teacher deserves the credit', { club: 3 }]]],
  bad1: ['"A tough day out there for you."', [['Own it', { mgr: 3, name: -1 }], ['Say the team will bounce back', { club: 1 }], ['Say nothing, and go for a swim', { body: 3 }]]],
  bad2: ['It goes quiet when you walk into the shop on Monday.', [['Laugh first', { name: 2 }], ['Buy the milk and go', { fam: 1 }], ['Go straight to the pitch with a bag of balls', { form: 0.6, body: -2 }]]],
  bad3: ['{dad} drives you home. It is forty minutes, and nobody has said anything yet.', [['Turn on the radio', { fam: 1 }], ['Ask what he thought', { fam: 2, form: 0.4 }], ['Say it was the worst you ever played', { fam: 3 }]]],
};

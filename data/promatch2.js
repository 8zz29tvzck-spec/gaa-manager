// Be a player: more decisions in a match, in the same format as data/promatch.js. Goalkeepers and backs first, since they see less of the ball.
const BK = ['FB', 'HB'], MIDS = ['HB', 'MF', 'HF'];

export const MOMENTS2 = [
  // ---------- goalkeepers ----------
  { id: 'gkbreak', who: ['GK'], on: 'd', x: [8, 16], w: 'c', t: 'A long ball breaks in front of your square. {foe} and you see it at the same time.', ch: [
    ['Go and meet it', ['pace', 'keep'], -18, 'won', 'agoal', 'You slide out and smother it. {mate} jumps over you.', 'You are a yard short, and the goal is behind you.'],
    ['Stay, and narrow the angle', ['keep', 'vision'], 7, 'hold', 'apoint', '{foe} looks up and sees nothing but goalkeeper.', '{foe} takes the point, with thanks.'],
    ['Roar at {mate} to deal with it', ['vision'], 18, 'won', 'apoint', 'They heard you in the next parish. {mate} hoofs it clear.', '{mate} thought it was yours.']] },
  { id: 'gkpen', who: ['GK'], on: 'd', x: [2, 4], w: 'c', t: 'Penalty. {foe} puts the ball down and does not look at you.', ch: [
    ['Go early to your right', ['keep', 'pace'], 7, 'hold', 'agoal', 'Right way, right height. You push it on to the post and away.', 'You go right. It goes left.', { f: [{ name: 3 }, {}] }],
    ['Wait for the hips', ['keep', 'vision'], 17, 'won', 'agoal', 'You read it, and you hold it. You actually hold it.', 'You read it. You just cannot reach it.', { f: [{ name: 3 }, {}] }],
    ['Point to one side and grin', ['vision', 'strength'], 10, 'hold', 'agoal', '{foe} thinks about it for one second too long, and hits the crossbar.', '{foe} grins back.']] },
  { id: 'gkcross', who: ['GK'], on: 'd', x: [3, 8], w: 'c', t: 'They work it along the end line, and the pass is coming across the front of your goal.', ch: [
    ['Dive on the pass', ['pace', 'catch'], -6, 'won', 'agoal', 'You are on it before the forward has moved.', 'It goes under your hand, and somebody taps it in.'],
    ['Stay with the far post', ['keep', 'mark'], -8, 'hold', 'agoal', 'It arrives at the far post at the same time as you do.', 'It never got as far as the far post.'],
    ['Send {mate} to the far post, and hold the near one', ['vision'], 40, 'hold', 'apoint', 'Every gap is full. They have to go back out.', 'They fist it over the bar instead.']] },
  { id: 'gkrange', who: ['GK'], on: 'd', x: [2, 5], w: 'c', t: 'A shot from outside the arc is dropping short, right under the bar. There are forwards coming in after it.', ch: [
    ['Catch it over your head', ['catch', 'keep'], 2, 'won', 'apoint', 'Clean, with two of them hanging out of you.', 'It slips through, and the first hand to it fists it over.'],
    ['Bat it down and away', ['keep', 'strength'], -10, 'hold', 'apoint', 'It bounces out past the 20, and everybody breathes.', 'It falls to {foe}, who puts it back over.'],
    ['Roar at the full-back to attack it', ['vision'], -1, 'hold', 'apoint', '{mate} meets it like a man meeting a train. Gone.', '{mate} looks at you. You look at {mate}. It drops.']] },
  { id: 'ko_press', who: ['GK'], on: 'k', x: [18, 20], w: 'c', t: 'They have a man on every one of ours, and theirs is the loudest crowd you have ever heard.', ch: [
    ['Go over the top of all of them', ['pass', 'range'], 9, 'break', 'lostko', 'It bounces once in the space behind, and {mate} is on it.', 'It hangs too long. They are under it.', { to: [84, 0.2] }],
    ['Wait for {mate} to lose the marker', ['vision', 'pass'], -1, 'keep', 'lostko', 'Three seconds. Four. There. Straight to the chest.', 'The referee is looking at his watch, and you kick it to nobody.', { to: [44, -0.7] }],
    ['Aim for the biggest man you have', ['pass', 'strength'], -6, 'wonko', 'lostko', 'He does not even jump. He just takes it.', 'Two of them hang out of him, and it breaks their way.', { to: [70, 0] }]] },
  { id: 'ko_quick', who: ['GK'], on: 'k', x: [18, 20], w: 'c', t: 'They have just scored and are still congratulating each other. The ball is already in your hand.', ch: [
    ['Go now', ['pass', 'pace'], 5, 'break', 'lostko', 'It is over halfway before they have turned around.', '{mate} was congratulating nobody, but was not looking either.', { to: [62, -0.7] }],
    ['Take the easy one while they are not looking', ['pass'], -5, 'keep', 'lostko', 'Out to the corner, and off you go again.', 'It does not clear the arc. Throw-ball, and theirs.', { to: [43, 0.8] }],
    ['Slow it all down', ['vision'], -6, 'rest', 'flat', 'You move the tee. You move it back. Everyone gets their breath.', 'The referee tells you to get on with it, and your own crowd agrees.']] },
  { id: 'ko_wind', who: ['GK'], on: 'k', x: [18, 20], w: 'c', t: 'The wind is straight in your face, and nothing you kick is going past midfield.', ch: [
    ['Low and hard, under it', ['pass', 'strength'], 24, 'wonko', 'lostko', 'It never goes higher than a man, and {mate} takes it on the chest.', 'Too low. It hits one of theirs.', { to: [56, 0.1] }],
    ['Kick short and take the return', ['pass', 'pace'], -20, 'break', 'agoal', 'You get it back outside the arc, with the whole field in front of you.', 'The return never comes. {foe} does.', { to: [42, 0.6] }],
    ['Aim for the sideline', ['vision', 'pass'], 24, 'hold', 'lostko', 'Out it goes, and everyone is back in their place.', 'The wind brings it back in, and to them.', { to: [60, 0.95] }]] },
  { id: 'gkjoin', who: ['GK'], on: 'a', x: [41, 52], t: 'You are the extra man in attack. Everybody is marked except you, and everybody has noticed.', ch: [
    ['Step up and hit it', ['range'], 8, 'two', 'wide', 'It is a goalkeeper\'s kick, and it goes a goalkeeper\'s distance. Two.', 'You will hear about that one.'],
    ['Draw one of them, and slip it to {mate}', ['pass', 'vision'], -10, 'passist', 'lost', 'They finally come to you, and {mate} is free.', 'They were waiting for exactly that.', { no: 's_gkrace' }],
    ['Give it back, and go home', ['pass'], -22, 'keep', 'lost', 'Sensible. A little disappointing for everybody.', 'It is cut out behind you.', { go: 'back' }]] },
  // ---------- backs ----------
  { id: 'bk_screen', who: BK, on: 'd', x: [16, 30], w: 'c', t: '{foe} runs you into a second forward, and suddenly there are two men and one of you.', ch: [
    ['Go through the gap after {foe}', ['pace', 'strength'], 6, 'won', 'apoint', 'You squeeze through and get there with the ball.', 'You run into him. He does not move.'],
    ['Call the switch', ['vision', 'mark'], -9, 'hold', 'apoint', '"Mine!" {mate} takes yours, you take his, and nothing is on.', 'You both go to the same man.'],
    ['Drop back and guard the goal', ['mark'], -5, 'hold', 'apoint', 'They pass it around you, and it never gets any closer.', '{foe} takes the point you left there.']] },
  { id: 'bk_ground', who: BK, on: 'd', x: [10, 24], t: 'The ball is on the ground in front of you, wet as a fish, and {foe} is coming the other way.', ch: [
    ['Get down on it', ['strength', 'tackle'], 20, 'won', 'foul', 'You are at the bottom of four people, and the ball is under your chin.', 'You are lying on it. The referee does not like that.'],
    ['Kick it out to the wing', ['kick', 'pace'], -4, 'hold', 'apoint', 'Not pretty. Gone.', 'It skids off your boot to one of theirs.'],
    ['Flick it up and go', ['pace', 'catch'], -4, 'on', 'apoint', 'One touch, up, and away from the lot of them.', 'It does not come up. It rarely does.', { ok: 's_clear' }]] },
  { id: 'bk_double', who: BK, on: 'd', x: [22, 38], t: 'Their best forward has it, and {mate} is already on him. You could make it two.', ch: [
    ['Double up', ['tackle', 'pace'], -10, 'won', 'agoal', 'He looks for a way out, and there is a man in it.', 'He slips it to the one you left, and that one is in on goal.'],
    ['Hold your own man', ['mark'], 10, 'hold', 'apoint', 'You trust {mate}, and {mate} does the job.', 'He turns {mate}, and it is over.'],
    ['Stand in the pass', ['vision', 'mark'], 5, 'on', 'apoint', 'He throws it straight to you.', 'He does not throw it. He just kicks it over.', { ok: 's_clear' }]] },
  { id: 'bk_run', who: BK, on: 'd', x: [30, 44], t: '{foe} gives a hand-pass and goes. They want the return, and you have half a second.', ch: [
    ['Go with the run', ['pace', 'stamina'], 7, 'hold', 'apoint', 'Shoulder to shoulder, all the way. The pass never comes.', 'One step behind is one step too many.'],
    ['Step in and block the run', ['strength'], 21, 'hold', 'foul', 'They run into you, and you were there first.', 'You were not there first. Free.'],
    ['Gamble on the return pass', ['vision', 'tackle'], -13, 'won', 'agoal', 'You knew. You take it at full speed.', 'It goes over your head, and so does the chance to fix it.']] },
  { id: 'bk_out', who: BK, on: 'a', x: [92, 122], t: 'You come out of defence with it, and there is green grass as far as halfway.', ch: [
    ['Keep going', ['pace', 'stamina'], 5, 'break', 'lost', 'Nobody comes. So you keep going, and nobody comes.', 'You meet all of them at once.', { go: 'goal' }],
    ['Kick it long to {mate}', ['pass', 'vision'], 4, 'passist', 'lost', 'Fifty metres, on the button. {mate} turns and scores.', 'Fifty metres, and straight to their sweeper.'],
    ['Give it to the nearest man', ['pass'], -20, 'keep', 'lost', 'That is the job. Do it again in a minute.', 'He was looking at the crowd.', { go: 'left' }]] },
  { id: 'bk_free', who: BK, on: 'a', x: [60, 90], t: 'Our free, a long way out. Everybody is walking. Their goal is not looking at you.', ch: [
    ['Solo and go', ['pace', 'vision'], 3, 'break', 'lost', 'You are twenty metres on before anyone shouts.', 'Somebody was watching after all.', { go: 'goal' }],
    ['Wait, and find a runner', ['pass', 'vision'], 1, 'free', 'lost', '{mate} comes on to it, and is dragged down in front of the posts.', 'You wait too long. The pass is read.'],
    ['Take a breather', ['stamina'], -28, 'rest', 'flat', 'You stand over it, and look as if you are thinking.', 'The referee moves the clock on, and the crowd moves on to you.']] },
  { id: 'fb_overlap', who: ['FB'], on: 'a', x: [22, 34], t: 'You have run the length of the field, and nobody ran with you. {mate} sees you.', ch: [
    ['Take it on and go for goal', ['pace', 'kick'], -7, 'on', 'lost', 'You are inside the 20, and you have never been here before.', 'Your legs remember where they are supposed to be.', { ok: 's_through', to: [18, 0] }],
    ['Fist it over', ['kick', 'pass'], -7, 'point', 'wide', 'The corner-back scores. Drinks are on somebody.', 'It hits the post. You start the long run home.'],
    ['Drag your man wide, and leave the gap', ['vision', 'pace'], 29, 'passist', 'keep', 'He follows you, and {mate} walks through the hole.', 'Nobody follows you. You are a back.']] },
  // ---------- the middle and the front ----------
  { id: 'midturn', who: MIDS, on: 'd', x: [60, 84], t: '{foe} has just won it in the middle, and has not looked up yet.', ch: [
    ['Hit them now', ['tackle', 'strength'], 16, 'won', 'foul', 'Ball, then man. In that order.', 'Man, then ball. In that order.', { okx: 's_steal' }],
    ['Hold the middle, and make them go wide', ['mark', 'vision'], -18, 'hold', 'pass', 'They go wide, and then they go back.', 'They go through the space you were not in.'],
    ['Sprint back to your own 45', ['stamina', 'pace'], -10, 'hold', 'flat', 'By the time they arrive, there are eleven of you.', 'You get back. You will not be going forward for a while.']] },
  { id: 'fwkickout', who: ['HF', 'FF'], on: 'd', x: [118, 126], t: 'Their goalkeeper is waiting to go short. Your man is the short one.', ch: [
    ['Stand on his toes', ['pace', 'mark'], 18, 'won', 'pass', 'The goalkeeper goes to him anyway. Thank you very much.', 'He drops his shoulder, and is gone.', { okx: 's_steal' }],
    ['Give him three metres, and spring the trap', ['vision', 'pace'], 14, 'on', 'pass', 'The kick leaves the tee, and so do you.', 'Three metres was one too many.', { ok: 's_steal' }],
    ['Drop off, and make him kick long', ['mark', 'stamina'], -33, 'hold', 'pass', 'It goes long, and we have the numbers there.', 'He goes short, and walks it out.']] },
  { id: 'fwdummy', who: ['FF', 'HF'], on: 'a', x: [24, 34], w: 'c', t: '{foe} is expecting you to go on your good side. {foe} has read the report.', ch: [
    ['Go on your bad side', ['kick', 'pace'], -5, 'point', 'wide', 'Off the wrong boot, over the right bar.', 'That is why it is the bad side.'],
    ['Sell the dummy, and go anyway', ['pace', 'vision'], 0, 'on', 'lost', '{foe} buys it, wraps it, and takes it home.', '{foe} is not for turning.', { ok: 's_through', to: [18, 0] }],
    ['Wait for the runner', ['vision', 'pass'], 27, 'passist', 'keep', '{mate} comes around the back at full tilt. Over.', 'No runner. You recycle it.', { go: 'back' }]] },
  { id: 'fwturn', who: ['FF'], on: 'a', x: [14, 22], w: 'c', t: 'You have your back to goal on the edge of the large rectangle, and {foe} is leaning on you.', ch: [
    ['Roll off the shoulder and shoot low', ['strength', 'kick'], 2, 'goal', 'saved', 'One turn, one shot, one corner.', 'The goalkeeper gets a boot to it.'],
    ['Pop it over with the fist', ['strength', 'kick'], -19, 'point', 'wide', 'No swing, no time, one point.', 'It loops up, and down, on the wrong side.'],
    ['Let him lean, and go down', ['strength'], 5, 'pen', 'lost', 'The whistle goes. {foe} cannot believe it. You can.', 'The referee tells you to get up.']] },
  { id: 'twotrap', who: MIDS, on: 'a', x: [42, 50], w: 'c', t: 'You are outside the arc, and they are all standing inside it with their arms up.', ch: [
    ['Shoot over them', ['range', 'kick'], 10, 'two', 'wide', 'Fifteen people turn around and watch it go over.', 'Fifteen people turn around and watch it go wide.'],
    ['Go sideways, fast, until one of them breaks', ['pass', 'stamina'], -5, 'free', 'lost', 'Over and back, over and back, and somebody dives in.', 'Over and back, and straight to them.'],
    ['Go through the middle', ['strength', 'pace'], -5, 'on', 'lost', 'The first tackle bounces off you, and the second is late.', 'You disappear into them. The ball does too.', { ok: 's_through', to: [20, 0] }]] },
  { id: 'fffree', who: ['FF', 'HF'], on: 'a', x: [22, 38], t: 'A free, right in your range, and {foe} is standing two metres closer than allowed.', ch: [
    ['Kick it anyway', ['free'], 0, 'point', 'wide', 'Up over {foe}, and over the bar.', 'You were thinking about {foe}, and so was the ball.', { put: 1 }],
    ['Ask for the fifty metres', ['vision'], 16, 'on', 'nothing', 'The referee waves it all the way up. Tap it over.', 'The referee tells {foe} to move back, and that is all.', { ok: 's_square', to: [13, 0] }],
    ['Tap it quickly to {mate}', ['pass', 'vision'], -11, 'passist', 'lost', 'Nobody was ready except {mate}.', '{mate} was not ready either.']] },
  { id: 'ffrebound', who: ['FF', 'HF', 'MF'], on: 'a', x: [5, 12], w: 'c', t: 'The shot drops short, off the post, and it is bouncing in the square.', ch: [
    ['Flick it before it lands', ['catch', 'kick'], 7, 'goal', 'saved', 'A hand, a deflection, a goal. It counts the same.', 'Straight up in the air, and into the goalkeeper\'s arms.'],
    ['Win it, and pop it over', ['strength', 'catch'], -27, 'point', 'lost', 'You take the hit and the point.', 'You take the hit.'],
    ['Punch it back to the runner', ['vision', 'pass'], 4, 'gassist', 'lost', '{mate} meets it at full speed. The net does the rest.', 'The runner is still running. The ball is gone.']] },
  { id: 'ffisolate', who: ['FF'], on: 'a', x: [18, 30], w: 'w', t: 'Everybody has cleared out. It is you, {foe} and thirty metres of grass.', ch: [
    ['Take {foe} on the outside', ['pace', 'kick'], 7, 'point', 'wide', 'Around the outside, and over off the running foot.', 'You run out of pitch before you run out of {foe}.'],
    ['Take {foe} on the inside', ['strength', 'pace'], 4, 'on', 'lost', 'Shoulder, spin, and the goal opens up.', '{foe} has been waiting all day for that.', { ok: 's_through', to: [16, 0] }],
    ['Stop dead, and draw the arm', ['vision', 'strength'], -9, 'free', 'lost', '{foe} runs into you. Free.', '{foe} stops as well, and takes it off you.']] },
  { id: 'ffpress', who: ['FF', 'HF'], on: 'd', x: [96, 116], t: 'Their goalkeeper has come out with the ball, solo after solo, and is looking very pleased with himself.', ch: [
    ['Go straight at him', ['pace', 'tackle'], 16, 'on', 'pass', 'He panics. The ball does not.', 'He slips it past you, and there is an extra man coming.', { ok: 's_steal' }],
    ['Stand between him and home', ['vision', 'mark'], -20, 'hold', 'pass', 'He has to go sideways, and then he has to go back.', 'He goes past, and you jog after him.'],
    ['Pick up the man he is looking at', ['mark', 'vision'], -2, 'won', 'pass', 'He throws it to you. He actually throws it to you.', 'He was looking at the other one.']] },
  { id: 'ffrun', who: ['FF', 'HF'], on: 'x', t: '{mate} has the ball on the wing, and has not seen you yet. {foe} has.', ch: [
    ['Run to the far post', ['pace', 'vision'], 27, 'goal', 'nothing', 'The ball arrives as you do. One touch. Goal.', 'The ball goes to the near post.'],
    ['Show for the short one', ['pass', 'pace'], -23, 'point', 'nothing', 'Give, go, get it back, and over.', '{mate} takes the shot himself.'],
    ['Drag {foe} out of the way', ['vision', 'stamina'], -26, 'passist', 'nothing', 'You take two of them with you, and {mate} walks in and points.', 'Nobody follows you. That is a little hurtful.']] },
  // ---------- off the ball ----------
  { id: 'x_shape', who: ['GK', ...BK], on: 'x', t: 'Nobody is picking up their number eleven. You can see it. Nobody else can.', ch: [
    ['Sort it out yourself, loudly', ['vision'], 16, 'lift', 'nothing', 'Fingers pointing, arms waving. By the next ball he is marked.', 'Everybody hears you. Nobody listens.'],
    ['Tell the sideline', ['vision'], 16, 'lift', 'nothing', '{k} makes one hand signal, and it is fixed.', '{k} waves back at you.'],
    ['Say nothing, and gamble on the pass to him', ['pace', 'vision'], -17, 'won', 'apoint', 'It comes, as you knew it would, and you are in front of it.', 'It comes, and you are not.']] },
  { id: 'x_legs2', who: ['MF', 'HF', 'HB', 'FF', 'FB'], on: 'x', t: 'There is a break for an injury. You can feel both calves.', ch: [
    ['Stretch against the post', ['stamina'], -28, 'rest', 'flat', 'Two minutes, a drink of water, and a new pair of legs.', 'You sit down, and that is a mistake.'],
    ['Gather the lads', ['vision', 'strength'], 12, 'lift', 'nothing', 'Short, loud, and nobody will repeat it at home.', 'Halfway through, the referee blows the whistle.', { f: [{ mgr: 1 }, {}] }]] },
];
export const STEPS2 = [];

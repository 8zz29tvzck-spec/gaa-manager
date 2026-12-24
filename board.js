// The board's review after the league. If they are worried you have to answer them, and one of the answers puts your job on the line.
// State: W.board.ult = { y, n }: championship wins you have staked your job on this year.
import { CONFIG } from './config.js?v=20261224134132';
import * as DESK from './desk.js?v=20261224134132';
import { champWins, table, ord } from './season.js?v=20261224134132';
import { teamRating } from './world.js?v=20261224134132';
import { clamp, chairX, chron } from './universe.js?v=20261224134132';
import { countyRank, boardWord } from './voices.js?v=20261224134132';

const B = CONFIG.board;
const target = W => { const k = countyRank(W, W.user); return k <= 5 ? 5 : k <= 12 ? 3 : 2; };
const games = n => `${n} championship game${n === 1 ? '' : 's'}`;
const add = (W, d) => { W.board.conf = Math.round(clamp(W.board.conf + d, 0, 100) * 10) / 10; };

export function boardWeek(W) {
  const t = W.teams[W.user]; if (W.wk !== CONFIG.calendar.leagueFinal + 1 || !t.div || W.board.rev === W.year) return [];
  W.board.rev = W.year;
  const div = W.comps.NFL.divs[t.div - 1], mine = teamRating(W, W.user);
  const pos = table(W, `D${t.div}`).findIndex(x => x.id === W.user) + 1, par = 1 + div.filter(id => id !== W.user && teamRating(W, id) > mine).length;
  const d = clamp((par - pos) * B.review.place, -B.review.max, B.review.max * 0.6);
  add(W, d < 0 ? d * chairX(W, 'loss') : d);
  if (W.board.conf < B.review.worry) { DESK.ask(W, 'board', { pos, par, n: target(W) }); return []; }
  return [`The board went through the league with you. ${ord(pos)} in the division, and they had you down for ${ord(par)}. The mood is ${boardWord(W.board.conf).toLowerCase()}.`];
}
DESK.register('board', {
  view: (W, a) => ({
    t: 'The board want answers', x: `${W.uni.cast.chair.n} has the league table printed out. "${ord(a.pos)}. ${a.pos > a.par ? `We thought ${ord(a.par)}.` : 'That much is fine. The rest of it is not.'} The clubs are asking me, so I am asking you."`, def: 1,
    ch: [['Put your job on it', `Win ${games(a.n)} this year and they will back you. Fall short and you are gone.`], ['Ask for patience', 'They will give it, but it costs you.'], ['Say the panel is not good enough', 'They might agree. The players will hear about it either way.']],
  }),
  answer(W, a, i, r) {
    const c = W.uni.cast.chair.n;
    if (i === 0) { W.board.ult = { y: W.year, n: a.n }; chron(W, 'deal', `Staked the job on winning ${games(a.n)}.`); return `${c} writes it down in front of you: ${games(a.n)}. "I hope you know what you are doing."`; }
    if (i === 1) { add(W, -B.review.patience); return `"Patience," says ${c}, and closes the folder. "There is not a lot of that left."`; }
    for (const pid of W.teams[W.user].players) { const p = W.players[pid]; p.mo = clamp((p.mo ?? 60) - 5, 5, 100); }
    if (r.chance(0.4)) { add(W, 9); return `${c} looks at the table again. "You may have a point." By Thursday the whole panel knows what you said.`; }
    add(W, -10); return `"You picked them," says ${c}. By Thursday the whole panel knows what you said.`;
  },
});
export function ultLine(W) { const u = W.board?.ult; return u?.y === W.year ? `Your job is on the line: win ${games(u.n)}. ${champWins(W, W.user)} so far.` : ''; }

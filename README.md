# GAA Manager

A Gaelic football and hurling management game in the spirit of Football Manager, built the same way as RL Manager: plain ES modules, one world object, seeded randomness, phone first.

Gaelic football is the full career. Hurling and camogie are mini games (`mini.js`): ten long-range frees, and ten one-on-ones with the keeper. They are on the start screen and under More, and never affect a career. The full hurling career from stage c is no longer offered for new games, but saves that use it still load and play on.

## Every career is different

Each career rolls its own seed: hidden potential, how counties drift, the season's theme, rival managers and their styles, the job you walk into, and which storylines you meet. The start screen has three settings: True to life, Unpredictable and Anything goes. You pick a background and make the board a promise.

- `universe.js` worlds, themes, weather, rival managers, situations, backgrounds, your written history
- `voices.js` supporters, press and chair reacting to results; board promises; the end-of-season chapter, losing the job, offers from other counties
- `stories.js` 16 branching storylines cast from your own save

Managers, chairs, reporters and supporters are invented. Real players only get harmless parts; storylines that take a player away or show him in a bad light use generated players.

**Player movement** (`moves.js`, Squad > Talks). No wages, fees or agents. You have two evenings a week to talk players round. Your own men waver over work, study, family, club, travel, game time, another code or another county; players with a link to your county who have been off a panel for a season can be won, against rival counties and their clubs. Promises are remembered. Rules used, and where they come from:

- A player owes allegiance to his first club and county (GAA Official Guide Part 1, April 2026, rule 6.1, read on meathgaa.b-cdn.net). A connection to another county can come from residence or a parent (rule 6.3, 2021 guide).
- Declarations are lodged by the last day of March (rule 6.9, from Geaney Solicitors' summary of the 2023 guide; the 2026 wording of this rule could not be read). In the game that is week 10.
- Game rules, not GAA rules: the season off a panel, a panel limit of 38, two evenings a week, and every number in `moves.js`.
- Players who go abroad, to another code or to another county are always generated ones.

**The playbook** (`playbook.js`, Squad > Tactics). Nine set plays: three for kick-outs, three for frees and sidelines, three from play. You carry one from each group. Playing one teaches it to the panel and puts it on tape for rivals; resting it makes it fresh again. You can mark their best forward, their free taker or their midfield, set what happens when you are two or more points up or down after the 55th minute, save three game plans, scout the next opponent and read what worked afterwards. Rival managers fill in the same sheet, by style. All its numbers are game estimates. `node tools/tactics.mjs [games]` plays every shape against a mixed field: December 2026, the best shape won about 60% between equal sides, and lost 59% of 500 games to its counter.

**Leadership group** (`leaders.js`, Squad > Leaders). A captain, a vice-captain and three more. They say what they think of anyone coming or going, bring you requests, and trust you more or less depending on what you do. From 58 trust each of them will ring one player a season for you. Personalities are invented; a storyline that shows a player in a poor light only ever uses a generated one.

**Trouble, and the Monday after** (`scandals.js`). Twelve comic incidents join the storyline deck, and at the end of each season you set the rules for the panel's day out and deal with whatever comes of it. Real players only ever get harmless parts; anything worse uses invented people. No assaults, no abuse.

**Inbox and swipes** (`desk.js`, `swipe.js`). Everything that wants an answer sits in the Inbox. Dismissing only hides it: nothing is decided, and it can be brought back until it lapses. Things that could cost you a player, a leader or the job cannot be dismissed. A swipe always ends by pressing a button that is on screen, so tapping works everywhere. Choices need a long drag, dragging back cancels, the outer 24 px are left to the phone, and More has an off switch.

**Backroom team** (`staff.js`, `delegate.js`). Five people, ability 1 to 20, where 10 changes nothing. Six kinds of decision can be handed over for good, or any one of them once. The helper tries each answer on a copy of the world and picks the best with a chance that depends on ability (55% at 5, 70% at 11, 88% at 18 in `test/delegate.mjs`). All of these numbers are game estimates. Over 40 seeded seasons a county, handing over the team changes gave 77.6% wins against 80.0% for Kerry and 71.1% against 71.1% for Dublin, which is within the noise of about 2.4 points.

**Match highlights** (`highlights.js` works out the movement, `pitch2d.js` and `pitch3d.js` draw it, `replay.js` plays it). The engine decides what happened and records who was on the field; a clip only shows it, and `test/highlights.mjs` checks that every ball goes where the score says, that two-pointers come from outside the arc, and that filming changes no result. The score and commentary wait for the clip. A turnover or an intercepted kick-out is shown with the shot it led to, and every clip runs until the ball is over the line or saved. In 3D the camera goes behind the kicker for the strike, and shots at goal play at half speed. Pitch: GAA Official Guide Part 2, rule 1 (lines at 13, 20, 45 and 65 m, rectangles 14 by 4.5 and 19 by 13, 40 m arc, posts 6.5 m apart, bar at 2.5 m), drawn at 140 by 86 m. Green, white and orange umpire flags and three outfield players a side in each half follow the [GAA's rule explainer](https://www.gaa.ie/article/football-review-committee-rule-enhancements-explainer). The players are one realistic body (`body3d.js`, `assets/player.bin`, built by `tools/players` from MakeHuman's CC0 base mesh) moved by motion capture (`motion.js`, `assets/moves.bin`, from the CMU database); the files used are listed in `tools/players/SOURCES.md`. A man running with the ball hops it and solos it turn about, hand-passes with the fist, kicks from the hands, catches over his head and tackles with the near hand at the ball; goalkeepers dive across the goal and a blocker's hands go to the boot. `vendor/three-2.mjs` is three.js (MIT) and loads only when 3D is used; without 3D the clip carries on in 2D.

**The desk** (`desk.js`). Everything that needs an answer from you, from any module, waits in one queue and lapses in one way.

**Be a player** (`pro.js`, `procore.js`, `proteams.js`, `promatch.js`, `prorival.js`, `proui.js`, `proapp.js`). A second career with its own save (`gaam.pro`; `main.js` opens whichever game you were last in). You pick parents, make four childhood choices and an archetype, then go from school, club and county minor to under-20, college, club senior and the county panel. It runs on the same world and match engine as the manager game, with nobody in the manager's chair. At your moments the match stops (`promatch.js`), your choice is rolled against the chance on the button, and the result goes into the match through `act()` in `engine.js`. Previews and results read the same effect lists (`procore.js`), so a button cannot promise something else. Words and numbers are in `data/pro*.js`; tuning is `CONFIG.pro`. Nobody is paid: there are no wages, contracts or transfers. Your rival, teammates below county level and managers are invented, and serious storylines only happen to you or to them.

- Body: made from the [MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh, targets and weights, released as CC0.
- Movement: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." Free for commercial use; read from [the BVH conversion](https://github.com/una-dinosauria/cmu-mocap) by Bruce Hahne.

**Through your eyes** (`pov.js`, `povui.js`). In Be a player, a match decision fills the screen from where you are standing, and each choice is a tag on the player, space or posts it is about. `pov.js` sets the scene from the moment and the place, then acts out the result that `promatch.js` has already rolled; it never changes it. `node test/pov.mjs [moment]` plays every choice with every result and checks that you are where the words say, that the ball only changes hands when somebody reaches it, and that scores cross the right goal. List on the match screen goes back to buttons, and it falls back by itself where 3D will not run. Each moment also has a look: one choice is better than usual and one worse (`CONFIG.pro.read`), and the tag says why. Before that, choosing well hardly mattered. Over 24 careers of eight seasons, good match choices now average 131 legacy points and 5.2 titles, always the safest one 122 and 4.4, and random ones 112 and 4.1 (about 10 either way).

- Age grades and dates: [GAA Master Fixtures Booklet 2027](https://www.gaa.ie/api/images/image/upload/t_q-best/prd/umdqsbqqaz0qjnnh48yo.pdf) (senior county players must be 18 before 1 January; under-20 needs a 17th birthday before 1 January). [Minor stays under-17 for 2027](https://clarechampion.ie/minor-remains-at-u-17-for-2027/); Congress in February 2027 may [vote on under-18](https://www.irishexaminer.com/sport/gaa/arid-41895586.html), so check again then.
- Underage dates follow [Munster's 2027 plan](https://munster.gaa.ie/2026/12/munster-gaa-2027-under-20-and-minor-hurling-and-football-fixtures-confirmed); club dates follow [Cork's 2027 draw](https://www.irishexaminer.com/sport/gaa/arid-41953795.html); the Sigerson Cup follows the [2026 draw](https://hoganstand.com/Article/Index/338699). Rounds in between, the schools cup and every club and college strength are game estimates.
- Club names: each county's Senior Football Championship page and the list of Gaelic games clubs on Wikipedia, read 24 December 2026. London has 8 clubs here, and New York is not playable.

**Set pieces, cards and the league trials** (`rules.js`). 45s, marks, sideline kicks, penalties, frees for a broken 4/3, yellow and red cards. `rules.js` holds the choices each one gives you and what they are worth; the chance on the button is the one the engine rolls against. A live match stops for your answer (six times at most, off switch under Tactics); anything you leave goes to your selectors, and rivals decide the same way. An answer is an input (`ans`), so a match replays exactly. Rules used, and where they come from:

- 45: free off the ground on the 45 m line, always one point (rule 2.8, 2.13). Sideline kick from the hands (2.9). Kick-out mark beyond the 45, advanced mark inside the 20 from a kick from the 45 or further (2.12). Penalty 11 m out (2.4). At least four back, goalkeeper included, and three outfield players up (2.14); the free is from the centre of the 20 m line or from outside the arc (4.36). Any two cautions, yellow or black, send a player off, and he is not replaced. [GAA Official Guide Part 2, April 2026](https://learning.gaa.ie/sites/default/files/2026-04/GAA%20Rule%20Book%20April%202026.pdf), and [gaelicfootballguide.com](https://gaelicfootballguide.com/rules/) for the parts of it that could not be read directly.
- 2027 league trials, in `CONFIG.rules.trial`, league only: arc to the end line, a foot on the line for sideline kicks, any aggressive foul counts as denying a goal chance, the fouled player need not have the ball, six subs, 13 m free for a broken 4/3 ([GAA bulletin, Nov 2026](https://www.gaa.ie/article/an-coiste-bainistiochta-ard-chomhairle-bulletin-x6822)). Congress votes in February 2027. If it adopts one for the championship, move that line from `trial` to `base`. After 2027 the game keeps the same split, which is a guess.
- How often: scoring is tuned to the [GAA Games Intelligence Unit's 2026 report](https://www.gaa.ie/api/images/image/upload/t_q-best/prd/iorl25do96olus5pa2wh.pdf) (42.3 points and 2.4 goals a league game, 0.55 frees a game for structure) and sendings-off to the [Irish Examiner's 2025 count](https://www.irishexaminer.com/sport/gaa/arid-41680058.html). No published count was found for 45s, marks, sideline shots, yellow cards or penalties, so those rates, and every scoring chance, are estimates.
- A straight red costs the next match, two cautions do not. That is a simplification of the GAA's disciplinary rules.

`node tools/setpieces.mjs [games]` plays a side that always gives the same answer against one that leaves it to the selectors. December 2026: every answer won between 49% and 51% over 800 games.

**Tired legs and training** (`training.js`). A match takes about 35 points of condition off a man who plays it all, and below 90 it takes the edge off everything he does (`legs` in `gen.js`, about 6% at 50), for you and for every rival. Each week you pick one thing to work on: a bit of everything, rest, hard running, set plays or the young lads. When your season is over you can spend evenings at club games; the invented players in your notebook can be rung in the winter.

**The board** (`board.js`). After the league the board compares your table position with what they expected. If they are worried you have to answer, and one of the answers stakes your job on a number of championship wins. Broken promises cost more each time in a row, and at 30 confidence or less you are let go at the end of the season.

**The sideline** (`bench.js`, `boxui.js`). In a live match you have two shouts and two called plays a half, under the score. A shout lasts nine minutes, works best when it suits the moment and loses its punch when repeated; the figures on its button are the ones the engine reads. The match also stops for the big calls: pushing up on their kick-out, where ours goes, a man down or a man extra, the bench, and a late two-pointer. Set pieces and sideline calls together stop a match six times at most, and "Let my selectors make these calls" switches them off. Rival managers shout too. Over 2,500 even games a setting, shouts that suit the moment won 55%, none at all 48%, and no single shout above 53%. Answering every call badly cost about a point a game. Those effects are game estimates, not measured from real matches.

**Reasons to play one more week** (`targets.js`, `coach.js`, `awards.js`, `records.js`, `yearbook.js`, `yearui.js`). Pick a target for the league, for the championship and for the next few games: safe, solid or bold. The chance shown comes from the sides you are about to meet, using spreads fitted to 4,800 simulated games, and `test/year.mjs` checks that it is about how often targets are met. Every game earns you experience and each level a skill; all fifteen together were worth about three wins in a hundred. Every game also marks every player, which feeds the Footballer of the Year race, the All-Stars and the season review. As in real life the players vote on a shortlist of three ([PwC, 2026](https://www.pwc.ie/media-centre/press-releases/2026/pwc-all-star-football-winners-2026.html)). Marks are game estimates. The championship marks to beat are real: David Clifford's 8-62 in [2025](https://en.wikipedia.org/wiki/2025_All-Ireland_Senior_Football_Championship), the best of the last two championships, and Cillian O'Connor's 4-9 in one game in 2020 ([records page](https://en.wikipedia.org/wiki/All-Ireland_Senior_Football_Championship_records_and_statistics)). Some frees now go to a second kicker, which brought the leading scorer of a championship from about 88 points to about 73 (71 and 86 in real life in 2026 and 2025).

**Storylines that last** (`stories.js`, `tales.js`, `scandals.js`). There are 46 storylines, and one comes round again only when three quarters of the rest have had a turn. In ten six-season careers, choices already seen fell from 6.8 to 0.6 in season five, and from 6.5 to 2.7 in season six, out of about eight.

**Getting on the county panel** (`pro.js`, `CONFIG.pro.call`). The call comes when your rating, the manager's trust and your name together pass the last man on the panel in your line, by more when you are under 21. If you are close there is a trial game, and if you slip the manager warns you before he drops you. The card on your week shows the same sum. `tools/careers.mjs`, 24 careers of six seasons: before, 14 of 16 well-played careers were on the senior panel at 18; now 12 of 24, and all 24 by 21. With random choices, 7 of 24 make it at 18 and one had not by 21. Legacy after 18 seasons did not move (483 before, 482 after). In these runs nobody who reached the panel was dropped, so the warning is rare. The marks are game estimates.

**Finding things and keeping your career safe** (`find.js`, `nav.js`, `guide.js`, `sound.js`, `save.js`). The magnifying glass finds any player, county or page. Back, or the phone's back gesture, returns to the same page at the same place, and the button at the bottom always holds the next step. A tour is offered once, and hints appear rarely and can be switched off. Every save is written twice, to local storage and to the browser's database; the game says so if neither works, opens the second copy if the first is damaged, puts an old career aside when you start a new one, and reminds you to keep a backup file. Sounds are made in the browser, with an off button.

**Your own plays** (`design.js`, `designui.js`). The designer opens on a finished play that acts itself out. Three choices change it: who shoots, what he goes for, and how many dummy runs. You can also drag the shot. The chance shown is worked out with the same numbers as the match: over 500 games a play the two were within 3 points in every case tried. `tools/designs.mjs` prices every combination: from 0.53 to 0.91 points a go against 0.75 to 0.85 for the standard plays. Two-pointers pay against sides that sit deep, goals against sides that come out, and rivals learn a play you use too often. What a play is worth is a game estimate, not measured from real matches.

**Scouting and rivals who adjust** (`playbook.js`, `engine.js`). The free tip and the full report both show how often they are right (about 58% and 84% with an average analyst). Do the same thing three games running and rival managers may come ready for it. They may also change one thing at half-time. At half-time in a live match you get one team talk and one suggestion.

**Balance.** `node tools/balance.mjs [worlds] [seasons] [real|open|wild]` prints how closely results follow strength. December 2026: the engine used to be far too predictable (the stronger side won 99% of games at a 6 to 9 point rating gap, and only three counties ever won the Sam Maguire in 60 simulated seasons). `CONFIG.match.qScale` 0.3 brings that to about 80%, with eight different winners in 40 seasons.

## How it was built

**Stage a:** pick any of the 32 league counties, set your fifteen, bench and tactics, and play the 2027 season week by week: the Allianz League (four divisions, finals, promotion and relegation), your provincial championship, then the Sam Maguire or the Tailteann Cup. Play matches live with commentary, tactics changes and substitutions, or quick-sim them. Seasons roll over with ageing, development and retirements.

**Stage c:** hurling. Choose Football or Hurling on the start screen. Hurling covers the 2027 Allianz Hurling League (Divisions 1A to 3), the Munster and Leinster round robins, the All-Ireland quarter-finals, semi-finals and final, and the Joe McDonagh Cup. Stage c also cross-checked the football panels against second sources and added clubs.

Club championships, finance, scouting, staff and media come in later stages.

## Data is estimated

Real-world structure was checked online in December 2026:

- 2027 Allianz Football League divisions and round-1 fixtures: Irish News, "Five fixtures to look out for on the opening weekend of the 2027 National Football League". League starts Saturday 23 January 2027.
- Scoring: goal 3, point 1, two points for a score from outside the 40m arc, made permanent at GAA Special Congress, October 2025 (gaa.ie, "All 62 motions passed"). Central Council chose not to trial a four-point goal in 2027, and approved trials of six substitutes in the 2027 league (Irish Times, 21 Nov 2026).
- All-Ireland SFC and Tailteann Cup format: gaa.ie, "Format for 2026 All-Ireland SFC and Tailteann Cup" (provincial finalists plus next eight league teams; Round 1, 2A/2B, 3, quarter-finals). Wicklow won the 2026 Tailteann Cup, so they are in the 2027 Sam Maguire.
- Provinces and 2026 honours: Wikipedia, 2026 All-Ireland SFC and 2026 National Football League.

**Panels (stage b):** each county starts with the real players named in its most recent 2026 championship team list (starting fifteen in their named positions, then the named or used substitutes). Sources are recorded per county in `tools/panels_raw.txt`, which `tools/build_panels.py` turns into `data/panels.js`. Players who retired after the 2026 season are listed there and left out. Some sources print initials only, so those players appear as, for example, "D. Clifford". Panels are topped up to 34 with generated players, marked "gen" in the game. 2026 All-Star winners and nominees (pwc.ie) get a rating lift (`data/stars.js`). County strengths, player ratings and attributes are game estimates, not official figures. Fixture weeks follow the GAA 2027 master fixtures schedule. Provincial draws, venues and knockout draws are made by the game. Level knockout games go to extra time and then penalties (no replays).

**Ages and retirements (checked 24 December 2026):** 99 players start a new career at their real age, from the birth year in their English Wikipedia article once its county team matched (`data/ages.js`; Darren McCurry's comes from the Irish News, 15 July 2026). Everyone else's age is an estimate. Players on [Balls.ie's list of 2026 retirements](https://www.balls.ie/gaa/gaa-inter-county-retirements-2026-669294) are left out, among them [Aidan O'Shea](https://www.irishexaminer.com/sport/gaa/arid-41953966.html) and Cillian O'Connor. Careers already under way keep the players they started with.

**Player check (stage c):** football panels were compared with at least one more team list for 13 counties (all of Division 1 plus Dublin, Louth, Derry, Monaghan and Tyrone; Kerry and Mayo against three). `CHECK` lines in `tools/panels_raw.txt` record what was compared, and the game shows it on each player. Clubs come from county board and newspaper team lists (`tools/clubs_raw.txt`); 112 football players have one so far. Positions: starters play where they were named; substitutes' positions come from a source where one was found (`POS` lines), otherwise they are game estimates, and the player sheet says which. Ratings: each real player's rating now lands on a target built from his county's 2026 strength, with lifts for 2026 All-Stars, nominees and Footballer of the Year (Ryan O'Donoghue). There are no official player ratings, so these stay estimates.

**Hurling (stage c):** sources are in the header of `data/hurling.js` and in `tools/hpanels_raw.txt`.

- 2027 league divisions follow from the 2026 National Hurling League results (Wikipedia; Waterford and Offaly relegated from 1A, Clare and Dublin promoted). Kilkenny's 2027 fixture order is confirmed (Kilkenny GAA, Nov 2026) and the game reproduces it; other pairings are estimates.
- Calendar: GAA 2027 master fixtures schedule (Hogan Stand, Dec 2026).
- Format: 2026 All-Ireland SHC (Wikipedia): Munster five and Leinster six in round robins, top two to the provincial final, third to a quarter-final against the other province's runners-up. Laois (2026 Joe McDonagh winners) replace Kildare in Leinster. Derry (2026 Christy Ring winners) replace London in the Joe McDonagh Cup, which adds a second-v-third semi-final from 2027.
- Scoring: goal 3, point 1, no two-pointer. The hurling advisory group recommended no experimental rules for 2027 (Irish Times, 16 Nov 2026).
- 2026 honours: Limerick won the All-Ireland (1-29 to 1-18 v Galway), the league and Munster; Galway won Leinster; Laois won the Joe McDonagh Cup.
- Panels: 18 counties from 2026 team lists (All-Ireland final, semi-final and quarter-final teams, provincial games, Joe McDonagh and Christy Ring finals); 9 are checked against a second list. Westmeath's list has no positions, so their lines are estimates. Counties in the Christy Ring Cup and below are generated and play the league only. 2026 hurling All-Stars, Hurler of the Year (Gearóid Hegarty) and Young Hurler of the Year (Jason Rabbitte) get a rating lift.

## Running it

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

Opening `index.html` from disk will not work: browsers block ES modules on `file://`.

## Tests

```sh
npm test   # every file in test/, a few at a time; also runs on GitHub for each push to main and each pull request
```

## Deploying

Run `python3 tools/stamp.py` before each commit so browsers fetch the new modules instead of cached ones.

## Files

- `config.js` every tunable number, scoring, calendar
- `data/counties.js` counties, provinces, 2027 divisions, estimated strengths
- `data/panels.js` real players from 2026 team lists (generated by `tools/build_panels.py`); `data/hpanels.js` the hurling equivalent (`python3 tools/build_panels.py hurling`)
- `data/hurling.js` hurling teams, 2027 divisions and championships; `data/stars.js` All-Star lifts for both codes
- `gen.js` player generation and position ratings; `dev.js` yearly development
- `world.js` builds the world from a seed; `advanceYear()` rolls the season over
- `engine.js` possession-by-possession match engine (seeded, replayable from stored inputs)
- `main.js` opens the manager game or the player career
- `pro*.js`, `data/pro*.js`, `data/clubs.js` the player career
- `pov.js`, `povui.js` match decisions through your eyes; `body3d.js`, `motion.js`, `assets/`, `tools/players/` the 3D players
- `tools/careers.mjs` whole careers simulated (`POL=auto|safe|rand|worst` sets how matches are played), `tools/choices.mjs` match decisions where one choice is too good
- `rules.js` set pieces, cards, league trial rules and the choices they give you
- `targets.js`, `coach.js`, `awards.js`, `records.js`, `yearbook.js` targets, your skills, All-Stars, record book, season review; `yearui.js` their markup
- `bench.js` shouts, called plays and sideline decisions; `boxui.js` their markup
- `design.js` plays you make yourself; `designui.js` the designer
- `stories.js`, `tales.js` storylines
- `find.js` search, `nav.js` Back, `guide.js` tour and hints, `sound.js` sounds, `icons/` and `manifest.webmanifest` the Home Screen icon
- `data/ages.js` real birth years
- `playbook.js` set plays, marking, late-game plans, scouting and match review
- `training.js` the week's work and club games; `board.js` the review after the league
- `leaders.js` leadership group; `desk.js` decisions waiting for you; `scandals.js` incidents and the end-of-season day
- `season.js` league fixtures and tables, provincial brackets, Sam Maguire and Tailteann Cup draws
- `loop.js` the weekly loop; `club.js` team sheet and fitness
- `save.js` two local copies, backup files and export codes; `app.js`, `index.html` the UI

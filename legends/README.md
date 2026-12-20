# Legends XV

A GAA draft game in the style of 82-0. Each spin lands on a county and a decade. You pick one real player from that county's team of that era for an open position, fill all fifteen jerseys, then play a season.

- Football: can you go **17-0**? (7 league games, league final, 3 provincial games, 3 All-Ireland group games, then quarter-final, semi-final and final.)
- Hurling: can you go **13-0**? (5 league games, league final, 4 provincial round-robin games, provincial final, All-Ireland semi-final and final.)

Three codes: Football (17-0), Hurling (13-0) and Camogie (17-0, All Stars from 2004 only). Ladies' football is not included.

Plain ES modules, no build step, phone first. Open `index.html` from any static host.

## Rules (kept close to 82-0 and the NRL 27-0 game)

- A spin picks a county and decade that has at least 4 players and at least one who fits an open position.
- Classic mode: ratings shown, one county re-spin and one decade re-spin per draft.
- Team picker counts: each county shows how many decades are still playable.
- Share card: after a season, Make share card draws a square image you can press and hold to save on a phone.
- Choose a team: on any pick you can open the team picker, choose a county, then a decade with a valid pool. It doesn't use up a re-spin.
- Blind mode: ratings hidden until the season ends; you judge on positions, years and honours.
- Daily mode: everyone gets the same spins for the same picks that day, no re-spins, one scored run.
- Players fit the positions they actually played. Some can cover a neighbouring position (corner-back and full-back, wing-back and centre-back, wing-forward and centre-forward, corner-forward and full-forward, and so on) for a cost of 4 rating points.
- Players drafted from the same county and decade played together: each team-mate link adds 0.75 (up to +3).
- Team rating is a weighted average of the six lines (midfield and the full-forward line count most). If the weakest line is more than 12 points below the team average, half the gap comes off.
- League and provincial defeats don't end the season. Lose an All-Ireland knockout game and the season stops there.

## Assumptions

- 82-0's per-pick "team and decade" spin maps to GAA as county and decade.
- Ratings are estimates, not official. Each player gets a career score from honours: 4 per All Star or Cú Chulainn award, 2.5 per All-Ireland medal, 0.7 per provincial medal, 0.4 per league medal, 6 per Footballer/Hurler of the Year award, 10 per Team of the Century or Millennium place, 0.8 per All-Ireland final start. Players whose careers began before 1965 (when no All Stars existed) get an extra 1.5 per All-Ireland and 0.4 per provincial medal. The score maps to a 52 to 99 rating.
- A player belongs to every decade in which he played at least two inter-county seasons, or won an honour.
- Opponents are generic county teams with a set strength per round. The season is tuned so a strong greedy draft averages about 13 wins in football and 9 in hurling, and goes unbeaten under 10% of the time (`node tools/balance.mjs`).

## UX review

The layout was checked against the usability heuristics (visibility of status, match between the game and the GAA vocabulary, error prevention through disabled out-of-position slots, recognition over recall through the pitch and pool, and reversible picks through the re-spins), and against WCAG 2.1 contrast and target size (44px minimum). Next UX work to consider: a persuasive-UX pass on the Daily streak, and a short user test with three GAA fans before launch.

## Camogie

- Source: [Camogie All Stars Awards](https://en.wikipedia.org/wiki/Camogie_All_Stars_Awards), 2004 to 2026, 345 awards and 139 players.
- Positions use the same fifteen slots as football (the camogie line-up is the same shape).
- Only All Star winners are included, so pools are thin: 14 county-decade teams with at least 4 players. Finals line-ups and older players are not in yet.
- Season: the football schedule, tuned slightly easier.

## Sources

All data comes from English Wikipedia, read in December 2026, and is rebuilt by the scripts in `tools/`:

- [List of All Stars Awards winners (football)](https://en.wikipedia.org/wiki/List_of_All_Stars_Awards_winners_(football)) and [(hurling)](https://en.wikipedia.org/wiki/List_of_All_Stars_Awards_winners_(hurling)): every All Star XV from 1971 to 2025, plus the Cú Chulainn awards of 1963 to 1967.
- Each "*year* All-Ireland Senior Football/Hurling Championship final" article that lists the starting fifteens (football back to 1903, hurling mostly from 1970).
- The "*County* inter-county Gaelic footballers" and "*County* inter-county hurlers" categories, and each player's infobox: county, position, inter-county years, and All-Ireland, provincial and league medals.
- [GAA Football Team of the Century](https://en.wikipedia.org/wiki/GAA_Football_Team_of_the_Century), [GAA Football Team of the Millennium](https://en.wikipedia.org/wiki/GAA_Football_Team_of_the_Millennium), [Hurling Team of the Century](https://en.wikipedia.org/wiki/Hurling_Team_of_the_Century), [Hurling Team of the Millennium](https://en.wikipedia.org/wiki/Hurling_Team_of_the_Millennium).
- [Texaco Footballer of the Year](https://en.wikipedia.org/wiki/Texaco_Footballer_of_the_Year), [Texaco Hurler of the Year](https://en.wikipedia.org/wiki/Texaco_Hurler_of_the_Year), [All Stars Footballer of the Year](https://en.wikipedia.org/wiki/All_Stars_Footballer_of_the_Year), [All Stars Hurler of the Year](https://en.wikipedia.org/wiki/All_Stars_Hurler_of_the_Year).

Known gaps: Wikipedia has few line-ups for hurling finals before 1970 and football finals before 1903, so those eras lean on player infoboxes. Players with no Wikipedia article are not in the game.

## Rebuilding the data

```
python3 tools/parse_allstars.py <football list wikitext> fb.json   # and hurling
python3 tools/parse_finals.py Football ffin.json                     # and Hurling
python3 tools/cat_members.py "Category:Kerry inter-county hurlers" ... > cats.tsv
python3 tools/fetch_players.py players < titles.txt
python3 tools/build_data.py data
```
The scripts read and write under `/tmp/wk`.

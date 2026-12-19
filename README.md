# GAA Manager

A Gaelic football management game in the spirit of Football Manager, built the same way as RL Manager: plain ES modules, one world object, seeded randomness, phone first.

**Stage a (this build):** pick any of the 32 league counties, set your fifteen, bench and tactics, and play the 2027 season week by week: the Allianz League (four divisions, finals, promotion and relegation), your provincial championship, then the Sam Maguire or the Tailteann Cup. Play matches live with commentary, tactics changes and substitutions, or quick-sim them. Seasons roll over with ageing, development and retirements.

Hurling, club championships, real panels, finance, scouting, staff and media come in later stages.

## Data is estimated

Real-world structure was checked online in December 2026:

- 2027 Allianz Football League divisions and round-1 fixtures: Irish News, "Five fixtures to look out for on the opening weekend of the 2027 National Football League". League starts Saturday 23 January 2027.
- Scoring: goal 3, point 1, two points for a score from outside the 40m arc, made permanent at GAA Special Congress, October 2025 (gaa.ie, "All 62 motions passed"). Central Council chose not to trial a four-point goal in 2027, and approved trials of six substitutes in the 2027 league (Irish Times, 21 Nov 2026).
- All-Ireland SFC and Tailteann Cup format: gaa.ie, "Format for 2026 All-Ireland SFC and Tailteann Cup" (provincial finalists plus next eight league teams; Round 1, 2A/2B, 3, quarter-finals). Wicklow won the 2026 Tailteann Cup, so they are in the 2027 Sam Maguire.
- Provinces and 2026 honours: Wikipedia, 2026 All-Ireland SFC and 2026 National Football League.

**Players are generated (fictional) in this stage.** County strengths, player ratings and attributes are game estimates, not official figures. Fixture dates after league round 1 are estimates based on the 2026 calendar. Provincial draws, venues and knockout draws are made by the game. Level knockout games go to extra time and then penalties (no replays).

## Running it

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

Opening `index.html` from disk will not work: browsers block ES modules on `file://`.

## Tests

```sh
npm test   # two full seasons from a fixed seed, plus an exact replay of a live match with changes
```

## Deploying

Run `python3 tools/stamp.py` before each commit so browsers fetch the new modules instead of cached ones.

## Files

- `config.js` every tunable number, scoring, calendar
- `data/counties.js` counties, provinces, 2027 divisions, estimated strengths
- `gen.js` player generation and position ratings; `dev.js` yearly development
- `world.js` builds the world from a seed; `advanceYear()` rolls the season over
- `engine.js` possession-by-possession match engine (seeded, replayable from stored inputs)
- `season.js` league fixtures and tables, provincial brackets, Sam Maguire and Tailteann Cup draws
- `loop.js` the weekly loop; `club.js` team sheet and fitness
- `save.js` local saves and export codes; `app.js`, `index.html` the UI

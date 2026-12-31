# Data files

The site reads plain JSON in the browser. See [Runtime distribution](#runtime-distribution) for the
public data location. The names below describe the individual views of each snapshot.
For a local example, set `NEXT_PUBLIC_WEBSITE_DATA=` and use uncommitted `public/data/football/nfl`
files written by `python -m webdata --season 2026 --week 16 --out <this repo>/public/data/football/nfl`
from `nfl-model-store`.
The site does no projecting. A missing value is `null` (never 0).
Example: run `python scripts/example_data.py <saved week file>`.

## week.json
The site groups games by the date of `kickoff`; `week` is extra and may be absent.
The saved week file (`data/matchup_projections/2026_16.json`) as `matchup/project.py`
writes it (`season, week, made, games[]`), with these changes per game:
- `status`: `"upcoming" | "in_progress" | "final"`
- `score`: `{"home": int, "away": int}` for a final or in-progress game with a known score, else `null`
- `made`: time of the saved prediction, or `null` when none was saved before kickoff. Then
  `home/away.own_points, points, own_win, win` are `null`, `stats`, `why`, `players` are `{}`, `faces` is `[]`.
`kickoff` is US Eastern, no zone. Show `own_points` and `own_win`; never `points`/`win`.
The line is `spread_home` (positive: home favoured, as in nflverse) and `total`.

Upcoming game, team, and player entries may include `range: {stat: [low, high]}`.
Player entries may also include `any: {stat: probability}` (the chance of at least one)
and `swing: {level, boom, bust}` (level is `steady`, `typical`, or `volatile`,
with boom and bust probabilities). Probabilities are on a 0–1 scale. Missing
uncertainty fields and incomplete ranges are hidden.

## teams/{CODE}.json (32 files, nflverse codes)
```json
{"code":"PHI","name":"Philadelphia Eagles","nick":"Eagles","color":"#004C54","color2":"#A5ACAF",
 "coach":"Nick Sirianni","season":2026,"week":16,"made":"ISO time",
 "record":{"w":0,"l":0,"t":0},
 "results":[{"week":1,"opp":"DAL","home":true,"points_for":24,"points_against":20,"result":"W"}],
 "next":{"game_id":"2026_16_HOU_PHI","week":16,"opp":"HOU","home":true,"kickoff":"2026-12-24T20:15:00"},
 "units":{"QB":30,"RB":19},
 "form":{"<metric key>": 0.12},
 "players":[Player],
 "injuries":[{"id":"00-..","name":"","pos":"CB","status":"Out|Doubtful|Questionable|Inactive","why":"Ankle","rating":82}],
 "reserve":[{"id":"00-..","name":"","pos":"WR","status":"Injured reserve|Reserve list","rating":90}]}
```
`next` is `null` on a bye or when the season is over. `results` is `[]` if none. The next game's score
is read from `week.json` by `game_id`, so every page shows the same number.

### Optional team fields for the lineup and matchup views
Each is optional. Without a published source formation, the UI labels its alignment as an example.
- `lineup_players`: roster players without a projected role, using the existing player shape. Empty projections and missing ratings or snaps stay missing.
- `lineup_sources`: by data kind (`depth` or `practice`), with `source` and `observed_at`.
- `depth.special`: optional special-teams slots, such as K, P and LS, using the same starter-first lists.
- `num`: optional jersey number on a player card.
- `depth`: `{"front":"3-4|4-3","offense":{"QB":["id",..],"RB":[..],"TE":[..],"WR1":[..],"WR2":[..],"WR3":[..],"LT":[..],"LG":[..],"C":[..],"RG":[..],"RT":[..]},"defense":{"LDE":[..],"LDT":[..],"NT":[..],"RDT":[..],"RDE":[..],"WLB":[..],"MLB":[..],"SLB":[..],"LILB":[..],"RILB":[..],"LCB":[..],"RCB":[..],"NB":[..],"FS":[..],"SS":[..]}}`,
  each slot's players starter first (for example from nflverse depth charts). Without it, slots are filled by `snap`.
- `practice`: `{"<player id>":"DNP|LP|FP"}` from the week's practice report. DNP and LP enter the lineup what-if switch. Absence leaves the status unknown.
- On a player's `season.averages`, `last3[].stats` and `projection`: `tgt_allowed`, `yds_allowed` (targets and yards
  allowed in coverage, a game) and `pressures`. Coverage rows and receiver faces use them when present.
- On a player, `box.{tgt_allowed,yds_allowed,pressures}` may carry source-backed historical averages as
  `{a,l3,p:null,range:null,games,last3_games}`. These are PFR observations.

## Player
```json
{"id":"00-0036900","name":"DeVonta Smith","pos":"WR",
 "rating":87,"path":[85,85.6,86.9],
 "madden":{"rating":88,"estimated":false,"skills":{"Speed":91}},
 "snap":0.89,"status":"","starter":"listed|predicted|null",
 "projection":{"targets":7.1},
 "season":{"games":14,"averages":{"targets":7.0}},
 "last3":[{"week":15,"opp":"LV","stats":{"targets":9}}],
 "form":{"<metric key>":1.3}}
```
`pos`: QB RB WR TE OL ED DI LB CB S K. `rating` is null for kickers; `madden` may be null.
`season.games` counts games played; `last3` is the last three played, oldest first.
`players` are the expected players (the ones in the week file). Linemen have `projection: {}`.
Defenders' `tackles` is total tackles in projection and history alike. Player cards live in team files.

## metrics.json
```json
[{"key":"targets","name":"Targets","unit":"","kind":"projected|form|context","source":"model","better":"higher|lower","positions":["WR","TE","RB"]}]
```
`positions` may hold `"TEAM"` for team metrics (`week.json` `home.stats`, team `form`).
The site draws stats from this list, in list order, so a new metric needs no page change.
`passing_interceptions` for quarterbacks, `sacks_suffered`, `turnovers`, `penalty_yards` are `better: "lower"`.
FTN charting metrics set `source: "FTN"`; the Sources page carries their credit.

Learn pages also read optional `method` (plain text) and `code_url` (a site path or public URL).
These override the built-in method or code for the five starter lessons, which live in
`src/lib/metric-lessons.js`. An optional `backtest` array holds saved results as
`{"label":"label including the statistic and evaluation window","value":null}` entries.
Values can be numbers, display strings or `null` for unavailable results. Keep zero and
negative results as exported. Add a source entry in `src/lib/metric-sources.js` when a
metric uses a new source.

## season.json
Written by the season simulation, read as written. Shape defined there.

## props.json
The game's own lines and every player line beside our numbers, written by `python -m props.publish` in `nfl-model-store`. Optional: without
it, or without rows for a game, the game page has no line section.
```
{"season":2026,"week":16,"made":"...","judged":[2025,2026,5],"checked":null,"tried":114,
 "record":{"tackles":{"lines":3636,"right":0.566,"lean_profit":0.028,"picks":1000,"won":0.62,"profit":0.12,"profit_range":[0.08,0.17],
   "luck":0.0,"check":null,"passed":true,"edge":false}},
 "games":{"2026_16_CIN_IND":[{"id":"00-0040128","name":"...","team":"IND","stat":"receiving_yards","line":46.0,
   "over":-114,"under":-108,"ours":60.5,"gap":0.74,"updated":"...","rule":"over","pick":null}]}}
```
- `record` is how each stat did against the final line. `right`: how often the side our number leans to won; `lean_profit`: what betting it every time returned. `won`, `profit`: how its picks did, per unit bet. `luck`: how often the same games redrawn at random show no profit.
- `judged` is the first season, then the last season and week. `check` is the same for weeks the test had never seen, `checked` which ones.
- `passed` is true for a stat that won the test, `edge` only for one that also won the check. `rule` is the side a stat's rule would bet; `pick` is the same side, only when the stat has an `edge`. Never call another row an edge.
- `spread`, `total` and `winner` rows have no player. For the spread and the winner `over` is the home side; `line` and `ours` are home points minus away points, or for the winner `ours` is the home side's chance.
- The game page adds the player rows up by team or position. `line` and `ours` cover only players with a line, so it also shows our total for everyone, from week.json.
- `gap` is `ours` minus `line` in units of the stat's usual miss.
- A game that has kicked off keeps the lines published before it did. `updated` is when the lines were collected (UTC).

## bets.json
A paper bet of $100 on every `rule` in props.json, written with it. Optional.
```
{"season":2026,"stake":100,"edge":{"open":0,"bets":25,"won":15,"lost":10,"profit":363.64,"back":0.1455,"luck":0.21},"all":{...},"stats":{"tackles":{...}},
 "bets":[{"game":"2026_16_CIN_IND","week":16,"kickoff":"...","id":"...","name":"...","team":"IND","stat":"tackles","side":"under","line":6.5,
   "over":-110,"under":105,"ours":5.1,"updated":"...","edge":false,"result":null,"profit":null}]}
```
- `edge` adds up the bets on stats that had an edge when the game kicked off, `all` every bet, `stats` each stat.
- A bet can change until kickoff, then it is locked. It is graded again on every run, so a corrected stat corrects it.
- `result` is null until known and `"out"` for a player who sat, whose bet is refunded and not counted. `back` is profit per dollar bet; `luck` needs 20 finished bets.

## game_reviews/

`index.json` lists season summaries, their review weeks, and cause definitions.
Each `<season>_<week>.json` (week without a leading zero) holds that week's game
reviews. Review IDs use the same season, week, and team codes as the matchup
links. A review can be opened even when the game is absent from `week.json`.
The season summary covers all reviews. The live winner record uses games with
`source: "saved"` and a non-null winner result. Rebuilt projections carry a label.

## Runtime distribution

NFL pages read `data/website/index.json` in the public NFL feature store. It lists the current
`season` and `week`, and the complete weeks available to select. Use `NEXT_PUBLIC_WEBSITE_DATA`
to point a local preview at a different origin that permits cross-origin reads.

- `games/{season}/{week}.json` carries the week shape above, `teams/{season}/{week}.json` groups
  team files under `teams` by team code, and `edge/{season}/{week}.json` carries `props`, `bets`,
  `metrics`, and `season`.
- `live/{season}/{week}.json` is optional for the current week. Recent observations attach
  market and weather fields to upcoming games and availability changes to teams. They preserve
  the projections, stored scoring lines and absent report entries.
- `reviews/index.json` and `reviews/{season}/{week}.json` provide review records independently
  of the selected week.

Static builds use the checked-in list of legacy route IDs. The site links to `game/?id=…` and
`player/?id=…` so a new ID can open as soon as a snapshot includes it.

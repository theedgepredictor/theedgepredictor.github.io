# Overview

## What it does

Every page sits under `/{sport}/{league}`, today `/football/nfl`. `/` redirects to the metrics page.

| Route (after the league) | Shows |
|---|---|
| `/edge` | Home page: the next day's edge picks, games with none, and what $100 a pick has returned by stat |
| `/metrics` | Pick a metric and rank every team and player that has it |
| (none) | The week's games: projected score, win chance and line |
| `/game/{id}` | One matchup with its player props, or its game review once one exists |
| `/teams` | All teams by division |
| `/team/{code}` | Results, next game, expected players, season chances, unit ranks, form, injuries |
| `/team/{code}/player/{playerId}` | The team page with that player's card |
| `/season` | Each team's season chances by conference, with the backtest result |
| `/results` | Season totals, miss causes, live winner record and reviewed games |
| `/learn`, `/learn/{metric}` | Where each metric comes from and how to calculate it |
| `/sources` | Data sources and credits |

The site only reads files and does no projecting.

## Data

```
nfl-model-store (python -m webdata, props.publish) --> public/data/{sport}/{league}/*.json
                                        --> /data/... --> pages
```

| File | Holds |
|---|---|
| `week.json` | The week's games |
| `metrics.json` | The metric list |
| `teams/{CODE}.json` | One team and its players (nflverse codes) |
| `season.json` | Season chances |
| `props.json` | Game and player prop lines, our numbers and each stat's past record |
| `bets.json` | $100 on paper on every pick, graded, with totals by stat |
| `game_reviews/index.json`, `game_reviews/{season}_{week}.json` | Game reviews |

Fields and the command that writes them: [data-shape.md](data-shape.md).

No data is committed, so a fresh clone needs data before pages show anything.

## Run it

```
npm ci
npm run dev
```

| Command | Does |
|---|---|
| `npm run build` | Builds the site |
| `npm start` | Serves the build |
| `npm test` | Runs the tests |
| `npm run lint` | Lints |

Running it needs no environment variables. For a static export, see the README.

To make example data from a saved week file (this writes into `public/data/football/nfl/`):

```
python scripts/example_data.py <week.json> [outdir]
```

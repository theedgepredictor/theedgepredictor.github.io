const load = `import os
from pathlib import Path

import pandas as pd

RELEASES = "https://github.com/nflverse/nflverse-data/releases/download"
CACHE = os.getenv("NFLVERSE_DIR")


def load(tag, filename, columns):
    location = Path(CACHE) / filename if CACHE else f"{RELEASES}/{tag}/{filename}"
    return pd.read_parquet(location, columns=columns)
`

const schedule = `
GAME = "2023_02_NYJ_DAL"
TEAM_CODES = {"OAK": "LV", "SD": "LAC", "STL": "LA", "SL": "LA",
              "ARZ": "ARI", "BLT": "BAL", "CLV": "CLE", "HST": "HOU"}
games = load("schedules", "games.parquet", [
    "game_id", "season", "gameday", "gametime", "home_team",
    "away_team", "result", "location",
])
games = games[games.season.between(2012, 2023)].copy()
for col in ("home_team", "away_team"):
    games[col] = games[col].replace(TEAM_CODES)
games["kickoff"] = pd.to_datetime(games.gameday + " " + games.gametime.fillna("13:00"))
games = games.sort_values(["kickoff", "game_id"])
`

// Only these five lessons have built-in content. The league export can add or override entries.
const STARTERS = {
  epa_per_dropback: {
    name: 'Points added per dropback (EPA)',
    source: 'nflverse',
    meaning: 'Expected points added (EPA) measures how much a play changes the offense’s expected points. EPA per dropback expresses that change per passing opportunity.',
    method: 'Add the quarterback’s passing EPA across the last six games played and divide by their pass attempts plus sacks taken. The sample uses one game to show the calculation.',
    example: 'Dallas starting quarterback against the Jets, 2023 Week 2.',
    value: '0.1491 points per dropback',
    python: load + `
GAME = "2023_02_NYJ_DAL"
schedule = load("schedules", "games.parquet", ["game_id", "home_qb_id"])
qb = schedule.loc[schedule.game_id.eq(GAME), "home_qb_id"].item()
stats = load("stats_player", "stats_player_week_2023.parquet", [
    "game_id", "player_id", "attempts", "sacks_suffered", "passing_epa",
])
row = stats[stats.game_id.eq(GAME) & stats.player_id.eq(qb)].iloc[0]
dropbacks = row.attempts + row.sacks_suffered
print(f"{row.passing_epa / dropbacks:.4f}" if dropbacks else "Not available")
`,
  },
  target_share: {
    name: 'Share of targets',
    source: 'model',
    meaning: 'Target share is the fraction of a team’s recorded targets that went to a given player.',
    method: 'Divide the player’s targets by all recorded targets for their team in that game. When there are no recorded targets, the share is unavailable. The model can use past target shares as a usage feature.',
    example: 'Dallas’s most-targeted player against the Jets, 2023 Week 2.',
    value: '35.14%',
    python: load + `
stats = load("stats_player", "stats_player_week_2023.parquet", [
    "game_id", "team", "targets",
])
targets = stats.loc[
    stats.game_id.eq("2023_02_NYJ_DAL") & stats.team.eq("DAL"), "targets"
]
total = targets.sum(min_count=1)
print(f"{targets.max() / total:.2%}" if pd.notna(total) and total else "Not available")
`,
  },
  adjusted_pass_offense: {
    name: 'Opponent-adjusted passing offense',
    source: 'model',
    meaning: 'Opponent-adjusted efficiency estimates an offense’s EPA per play relative to league average after accounting for the defenses it faced. The passing example uses dropbacks.',
    method: 'Compare each team’s game-level EPA per dropback to the league baseline plus its pregame offense and its opponent’s pregame defense. Update both ratings by 9% of that difference after the game. Keep 55% of each rating across the offseason. This gives recent games more influence.',
    example: 'Dallas entering its 2023 Week 2 game against the Jets, using seasons from 2012.',
    value: '0.0247 points per dropback above average',
    python: load + schedule + `
from collections import defaultdict
from math import isfinite

columns = ["game_id", "posteam", "play_type", "qb_dropback", "epa"]
parts = []
for season in range(2012, 2024):
    plays = load("pbp", f"play_by_play_{season}.parquet", columns)
    valid = plays.play_type.isin(["pass", "run"]) & plays.qb_dropback.eq(1)
    dropbacks = plays.loc[valid & plays.epa.notna()].copy()
    dropbacks["posteam"] = dropbacks.posteam.replace(TEAM_CODES)
    parts.append(dropbacks.groupby(["game_id", "posteam"]).epa.mean())
epa = pd.concat(parts)

offense, defense = defaultdict(float), defaultdict(float)
# Seed the baseline with the first 500 team-game rows in game order.
keys = [(g.game_id, team) for g in games.itertuples() for team in (g.away_team, g.home_team)]
baseline = epa.reindex(keys[:500]).mean()

previous_season = 2012
for game in games.itertuples():
    if game.season != previous_season:
        for ratings in (offense, defense):
            for team in ratings:
                ratings[team] *= 0.55
        previous_season = game.season

    home, away = game.home_team, game.away_team
    if game.game_id == GAME:
        print(f"{offense[home]:.4f}")
        break

    # Both errors use the ratings and baseline from before this game.
    errors = [
        (team, opp, epa.get((game.game_id, team), float("nan"))
         - baseline - offense[team] - defense[opp])
        for team, opp in ((away, home), (home, away))
    ]
    for team, opp, error in errors:
        if isfinite(error):
            offense[team] += 0.09 * error
            defense[opp] += 0.09 * error
            baseline += 0.002 * error
`,
  },
  elo: {
    name: 'Elo',
    source: 'model',
    meaning: 'Elo rates team strength before kickoff using past scores. An unexpected result moves ratings more.',
    method: 'Start teams at 1500. Use the rating difference and a 40-point home-field adjustment unless the venue is neutral. After each game, move the two ratings in opposite directions using the result, expected result and margin of victory. Carry two-thirds of each team’s difference from 1500 into the next season.',
    example: 'Dallas’s pregame rating against the Jets, 2023 Week 2, using seasons from 2012.',
    value: '1607.15',
    python: load + schedule + `
from collections import defaultdict
from math import log1p

ratings = defaultdict(lambda: 1500.0)
previous_season = 2012
for game in games.itertuples():
    if game.season != previous_season:
        for team in ratings:
            ratings[team] = 1500 + (ratings[team] - 1500) * 2 / 3
        previous_season = game.season

    home, away = game.home_team, game.away_team
    if game.game_id == GAME:
        print(f"{ratings[home]:.2f}")
        break
    if pd.isna(game.result):
        continue

    diff = ratings[home] - ratings[away] + (0 if game.location == "Neutral" else 40)
    expected = 1 / (1 + 10 ** (-diff / 400))
    margin = game.result
    actual = 1 if margin > 0 else 0.5 if margin == 0 else 0
    lead = diff if margin > 0 else -diff
    change = 20 * log1p(abs(margin)) * 2.2 / (0.001 * lead + 2.2) * (actual - expected)
    ratings[home] += change
    ratings[away] -= change
`,
  },
  own_win: {
    name: 'Win chance',
    source: 'model',
    meaning: 'Win chance is the model’s pregame probability that a team wins.',
    method: 'Subtract the opponent’s projected points from the team’s projected points. Feed that margin into a normal distribution with mean zero and a standard deviation of 13 points. The sample uses the site’s saved projections, which are rounded before export.',
    example: 'Chicago at home against Green Bay, 2026 Week 16. Pass the saved week JSON as the first argument when running the sample.',
    value: '60.3%',
    python: load + `
import json
import sys
from math import erf, sqrt

games = load("schedules", "games.parquet", ["game_id"])
game_id = games.loc[games.game_id.eq("2026_16_GB_CHI"), "game_id"].item()
with open(sys.argv[1], encoding="utf-8") as file:
    game = next(game for game in json.load(file)["games"] if game["id"] == game_id)
home, away = game["home"]["own_points"], game["away"]["own_points"]
if home is None or away is None:
    print("Not available")
else:
    chance = (1 + erf((home - away) / (13 * sqrt(2)))) / 2
    print(f"{chance:.1%}")
`,
  },
}

export function lessonsFor(league, metrics) {
  const starters = league === 'football/nfl' ? STARTERS : {}
  const lessons = new Map(Object.entries(starters).map(([key, lesson]) => [key, { key, ...lesson }]))
  for (const metric of metrics) {
    const starter = lessons.get(metric.key)
    const codeOverride = metric.code_url != null
    lessons.set(metric.key, {
      ...starter,
      ...metric,
      method: metric.method ?? starter?.method,
      python: codeOverride ? undefined : starter?.python,
      example: codeOverride ? undefined : starter?.example,
      value: codeOverride ? undefined : starter?.value,
      starterMethod: starter?.method,
    })
  }
  return lessons
}

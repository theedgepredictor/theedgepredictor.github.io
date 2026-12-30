"""Refresh the site's data from nfl-model-store: python scripts/update_data.py <model-store clone> <data branch checkout>

Run by .github/workflows/refresh-data.yml. Writes `changed`, `season` and `week` to $GITHUB_OUTPUT.
"""
import json
import os
import shutil
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

NFL = Path("football/nfl")


def in_season(day):
    """September 1 to February 16: the Super Bowl is played by February 14."""
    return day.month >= 9 or day.month == 1 or (day.month == 2 and day.day <= 16)


def current_week(games, now):
    """The week of the next game. A week stays up for a day after its last kickoff, so its final score shows."""
    left = games[games.kickoff > now - timedelta(hours=24)]
    return int(left.sort_values("kickoff").week.iloc[0] if len(left) else games.week.max())


def review_due(games, reviewed, counted):
    """A week is over (every game has a score and snap counts, which come last) and one of its games has no review."""
    done = (g for _, g in games.groupby("week") if g.home_score.notna().all() and g.game_id.isin(counted).all())
    # shortcut: a game the model could never review would rebuild every hour; skip it here if one shows up
    return any(not g.game_id.isin(reviewed).all() for g in done)


def _bare(x):
    """Without the `made` and `updated` times, which change on every run."""
    if isinstance(x, dict):
        return {k: _bare(v) for k, v in x.items() if k not in ("made", "updated")}
    return [_bare(v) for v in x] if isinstance(x, list) else x


def differs(new, old):
    """Whether any new JSON file says something the old one does not."""
    for f in new.rglob("*.json"):
        was = old / f.relative_to(new)
        if not was.exists() or _bare(json.loads(f.read_text("utf8"))) != _bare(json.loads(was.read_text("utf8"))):
            return True
    return False


def copy(source, pattern, target):
    target.mkdir(parents=True, exist_ok=True)
    for f in source.glob(pattern):
        shutil.copy(f, target / f.name)


def output(**values):
    lines = "".join(f"{k}={v}\n" for k, v in values.items())
    print(lines, end="")
    if "GITHUB_OUTPUT" in os.environ:
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.write(lines)


def main(model, state):
    now = datetime.now(ZoneInfo("America/New_York")).replace(tzinfo=None)  # the schedule's kickoffs are US Eastern
    if not in_season(now):
        return output(changed="false")
    season = now.year if now.month >= 9 else now.year - 1

    def run(*args):
        subprocess.run([sys.executable, "-m", *map(str, args)], cwd=model, check=True)

    sys.path.insert(0, str(model))
    from matchup import data

    data.DATA.mkdir(parents=True, exist_ok=True)
    data._get(f"{data.NFLVERSE}/schedules/games.parquet", data.DATA / "games.parquet", True)
    games = data.games([season])
    week = current_week(games, now)

    saved, reviews = model / "data" / "matchup_projections", model / "data" / "game_reviews"
    new = model / "data" / "site"
    shutil.rmtree(new, ignore_errors=True)
    # what earlier runs saved: a game that kicked off keeps the prediction made before it
    copy(state / "saved", "*.json", saved)
    copy(state / NFL, "season.json", new / NFL)
    for name in ("props.json", "bets.json"):  # a game that kicked off keeps the lines and bets from before it
        copy(state / NFL, name, new / NFL)

    run("webdata", "--season", season, "--week", week, "--out", new / NFL, "--refresh")
    try:
        run("props.publish", "--site", new / NFL)
    except subprocess.CalledProcessError:
        # the prop lines come from another repository; without them the rest of the site still updates and the last file stays
        print("::warning::the player props were not updated")
    run("season.project", "--season", season, "--out", (new / NFL / "season.json").resolve())

    published = state / NFL / "game_reviews"
    reviewed = {g["id"] for f in published.glob(f"{season}_*.json") for g in json.loads(f.read_text("utf8"))["games"]}
    if review_due(games, reviewed, set(data.snaps([season]).game_id)):
        copy(published, "*.json", reviews)
        run("review.tables", "--season", season)  # about 20 minutes, once a week
        run("review.run", "--season", season)
        copy(reviews, f"{season}_*.json", new / NFL / "game_reviews")
        copy(reviews, "index.json", new / NFL / "game_reviews")

    changed = differs(new, state)
    if changed:
        shutil.copytree(new, state, dirs_exist_ok=True)
        copy(saved, f"{season}_*.json", state / "saved")
    output(changed=str(changed).lower(), season=season, week=week)


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve())

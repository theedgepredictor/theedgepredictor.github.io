"""Turn a saved week file into example site data: python scripts/example_data.py <week.json> [outdir]
History fields are left empty on purpose; real ones come from `python -m webdata`."""
import json, sys
from pathlib import Path

src = json.loads(Path(sys.argv[1]).read_text())
out = Path(sys.argv[2] if len(sys.argv) > 2 else "public/data/football/nfl")
(out / "teams").mkdir(parents=True, exist_ok=True)
TEAM_LOWER = {"passing_interceptions", "sacks_suffered", "turnovers", "penalty_yards"}
metrics = {}


def metric(key, pos):
    m = metrics.setdefault(key, dict(key=key, name=key.removeprefix("def_").replace("_", " ").capitalize(), unit="", kind="projected", source="model",
                                     better="lower" if key in TEAM_LOWER else "higher", positions=[]))
    if pos not in m["positions"]:
        m["positions"].append(pos)


for g in src["games"]:
    g["status"], g["score"] = "final" if g["started"] else "upcoming", None
    for side, other in (("home", "away"), ("away", "home")):
        t, players = g[side], []
        for k in t["stats"]:
            metric(k, "TEAM")
        for pos, rows in t["players"].items():
            for p in rows:
                proj = {k: v for k, v in p.items() if k not in ("id", "name", "pos", "rating", "path", "snap", "status")}
                for k in proj:
                    metric(k, pos)
                players.append(dict({k: p.get(k) for k in ("id", "name", "pos", "rating", "path", "snap", "status")}, madden=None, starter=None,
                                    projection=proj, season=dict(games=0, averages={}), last3=[], form={}))
        hurt = t.get("out", []) + t.get("in_doubt", [])
        team = dict({k: t[k] for k in ("code", "name", "nick", "color", "color2", "coach", "units")}, season=src["season"], week=src["week"], made=g["made"],
                    record=None, results=[], next=dict(game_id=g["id"], week=src["week"], opp=g[other]["code"], home=side == "home", kickoff=g["kickoff"]),
                    form={}, players=players, injuries=hurt, reserve=[])
        (out / "teams" / f"{t['code']}.json").write_text(json.dumps(team))
(out / "week.json").write_text(json.dumps(src))
(out / "metrics.json").write_text(json.dumps(list(metrics.values()), indent=1))

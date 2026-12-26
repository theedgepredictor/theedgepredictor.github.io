"""python scripts/test_update_data.py"""
import json
import tempfile
from datetime import date, datetime
from pathlib import Path

import pandas as pd

from update_data import current_week, differs, in_season, review_due

assert [in_season(date(*d)) for d in ((2026, 9, 1), (2027, 2, 14), (2027, 2, 17), (2027, 8, 31))] == [True, True, False, False]

games = pd.DataFrame(dict(game_id=["a", "b", "c"], week=[1, 1, 2], kickoff=pd.to_datetime(["2026-09-10 20:15", "2026-09-14 20:15", "2026-09-17 20:15"]), home_score=[20.0, 17.0, None]))
assert current_week(games, datetime(2026, 9, 15, 12)) == 1  # the morning after Monday night
assert current_week(games, datetime(2026, 9, 16, 12)) == 2
assert current_week(games, datetime(2027, 1, 1)) == 2
assert review_due(games, 2026, {}, {"a", "b"})
assert not review_due(games, 2026, {}, {"a"})  # snap counts still to come
assert not review_due(games, 2026, {"seasons": [{"season": 2026, "weeks": [1]}]}, {"a", "b"})

with tempfile.TemporaryDirectory() as d:
    new, old = Path(d, "new"), Path(d, "old")
    new.mkdir(), old.mkdir()
    for folder, made, score in ((new, "b", 1), (old, "a", 1)):
        (folder / "week.json").write_text(json.dumps({"made": made, "games": [{"made": made, "score": score}]}))
    assert not differs(new, old)
    (new / "week.json").write_text(json.dumps({"made": "c", "games": [{"made": "c", "score": 2}]}))
    assert differs(new, old)
print("ok")

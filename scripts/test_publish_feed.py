"""python scripts/test_publish_feed.py"""
import json
import tempfile
from datetime import datetime, timezone
from pathlib import Path

from publish_feed import publish


with tempfile.TemporaryDirectory() as directory:
    state = Path(directory)
    league = state / "football/nfl"
    week = league / "week.json"
    (league / "game_reviews").mkdir(parents=True)
    (league / "teams").mkdir()
    (state / "saved").mkdir()
    (league / "metrics.json").write_text("[]")
    (league / "teams/PHI.json").write_text('{"code":"PHI"}')
    (league / "game_reviews/2026_17.json").write_text('{"games":[]}')
    (league / "game_reviews/ideas.json").write_text('{"internal":true}')
    (state / "saved/2026_17.json").write_text('{"pregame":true}')

    manifest_path = state / "feed/manifest.json"

    def refresh(hour):
        publish(state, datetime(2026, 12, 30, hour, tzinfo=timezone.utc))
        return json.loads(manifest_path.read_text())

    week.write_text('{"games":[{"id":"first"}]}')
    first = refresh(1)
    assert set(first["files"]) == {
        "football/nfl/week.json", "football/nfl/metrics.json",
        "football/nfl/teams/PHI.json", "football/nfl/game_reviews/2026_17.json",
    }

    week_path = "football/nfl/week.json"
    first_file = state / "feed/files" / f"{first['files'][week_path]}.json"
    week.write_text('{"games":[{"id":"second"}]}')
    second = refresh(2)
    assert second["files"][week_path] != first["files"][week_path]
    assert json.loads(first_file.read_text())["games"][0]["id"] == "first"

    unchanged = refresh(3)
    assert unchanged["files"] == second["files"]
    assert unchanged["checkedAt"] != second["checkedAt"]
    assert first_file.exists()

    week.write_text('{"games":[{"id":"third"}]}')
    refresh(4)
    assert not first_file.exists()

print("ok")
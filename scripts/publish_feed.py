"""Publish only the JSON files the site reads, addressed by their content."""
import json
import re
import sys
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path


def publish(state, now):
    feed = state / "feed"
    files_dir = feed / "files"
    files_dir.mkdir(parents=True, exist_ok=True)
    manifest = feed / "manifest.json"
    previous = feed / "previous.json"
    old = json.loads(manifest.read_text("utf-8"))["files"] if manifest.exists() else {}

    league = state / "football/nfl"
    paths = [league / name for name in ("week.json", "metrics.json", "season.json", "props.json", "bets.json", "game_reviews/index.json")]
    paths += [p for p in (league / "teams").glob("*.json") if re.fullmatch(r"[A-Z0-9]+\.json", p.name)]
    paths += [p for p in (league / "game_reviews").glob("*.json") if re.fullmatch(r"\d{4}_\d+\.json", p.name)]
    files = {}
    for path in paths:
        if path.is_file():
            content = path.read_bytes()
            json.loads(content)
            digest = sha256(content).hexdigest()
            (files_dir / f"{digest}.json").write_bytes(content)
            files[path.relative_to(state).as_posix()] = digest
    if not {"football/nfl/week.json", "football/nfl/metrics.json"} <= files.keys():
        raise ValueError("NFL data snapshot is missing its week or metrics file")

    # Keep files for the last changed manifest while cached clients catch up.
    if files != old:
        previous.write_text(json.dumps(sorted(set(old.values()))), encoding="utf-8")
    keep = set(files.values())
    if previous.exists():
        keep.update(json.loads(previous.read_text("utf-8")))
    for path in files_dir.glob("*.json"):
        if path.stem not in keep:
            path.unlink()
    manifest.write_text(json.dumps({"version": 1, "checkedAt": now.isoformat(), "files": files}, sort_keys=True), encoding="utf-8")


if __name__ == "__main__":
    publish(Path(sys.argv[1]), datetime.now(timezone.utc))
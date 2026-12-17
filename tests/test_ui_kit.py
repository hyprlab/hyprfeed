"""The UI kit is the same in every app: changed only in Hyprapp
(hyprlab/hyprapp), and copied from there by tools/ui-kit.py sync. This file
is part of the kit, so the same check runs in Hyprapp and in each app."""

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEST = "tests/test_ui_kit.py"


def kit_json() -> Path:
    found = sorted(ROOT.glob("static/ui/kit.json")) + sorted(ROOT.glob("*/static/ui/kit.json"))
    assert found, "static/ui/kit.json is missing"
    return found[0]


def test_the_kit_matches_its_manifest():
    path = kit_json()
    base = path.parent.parent.parent
    kit = json.loads(path.read_text())
    found = {
        p.relative_to(base).as_posix(): p
        for folder in ("static/ui", "templates/ui")
        for p in (base / folder).rglob("*")
        if p.is_file() and p != path and "__pycache__" not in p.parts
    }
    found[TEST] = ROOT / TEST
    changed = sorted(
        name
        for name in set(kit["files"]) | set(found)
        if name not in found or kit["files"].get(name) != hashlib.sha256(found[name].read_bytes()).hexdigest()
    )
    if kit.get("commit") is None:
        fix = "this is the kit's source: run tools/ui-kit.py stamp"
    else:
        fix = "the kit is synced from Hyprapp: change it there, then run tools/ui-kit.py sync"
    assert not changed, f"UI kit files changed: {', '.join(changed)} ({fix})"

"""Releases on GitHub: the links in Settings > About, and whether one is newer.

GitHub is asked only when an admin presses Check for updates, never in the
background.
"""
import re

import requests

REPO = "hyprlab/hyprfeed"
SOURCE_URL = f"https://github.com/{REPO}"
# The list rather than one version's page: a superseded patch release is
# deleted once the next one is out.
RELEASES_URL = f"{SOURCE_URL}/releases"

_VERSION = re.compile(r"v?(\d+)\.(\d+)\.(\d+)")


def _rank(version: str) -> tuple[int, ...] | None:
    """A sort key, or None for a tag that isn't a stable version."""
    match = _VERSION.fullmatch(version)
    return tuple(map(int, match.groups())) if match else None


def newer_than(current: str, tags: list[str]) -> str | None:
    """The newest of the tags, if it is newer than the current version."""
    newest = max((rank for tag in tags if (rank := _rank(tag))), default=None)
    if newest is None or newest <= _rank(current):
        return None
    return ".".join(map(str, newest))


def release_tags() -> list[str]:
    """Raises requests.RequestException when GitHub doesn't answer properly."""
    resp = requests.get(f"https://api.github.com/repos/{REPO}/releases", timeout=10)
    resp.raise_for_status()
    return [release["tag_name"] for release in resp.json()]

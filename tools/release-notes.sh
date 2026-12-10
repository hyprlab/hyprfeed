#!/usr/bin/env bash
# Print the GitHub release body for one version.
#
#   tools/release-notes.sh 1.3.0 > /tmp/notes.md
#
# The body is the CHANGELOG sections of that version and of every earlier patch
# on its X.Y line, newest first, merged under one set of headings (Added
# becomes "New features:", Changed "Changes:", Fixed "Fixes:"). Earlier ones are
# carried over because a patch replaces the line's previous release page.
# It is a draft: shorten each line to a few words and its issue, as in
# docs/RELEASING.md ("Release notes"), before `gh release create`. Never hand
# CHANGELOG.md itself to `gh release create`: every release page would carry
# the whole history.
#
# Once the version is tagged, it appends a "Full changelog" compare link against
# the last release of the previous line, whose tag stays. No commit list: the
# compare link has it.
#
# GitHub keeps every line break in a release body, so paragraphs and list items
# are unwrapped to one line each. An @handle keeps its @ only if the person is
# in data/CONTRIBUTORS: an @ notifies someone and reads as authorship, so it is
# for people whose work is in the release, not for whoever reported the bug.
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="${1:?usage: tools/release-notes.sh X.Y.Z}"
TAG="v$VERSION"

{
python3 - "$VERSION" <<'PY'
import re, sys, pathlib
version = sys.argv[1]
text = pathlib.Path("CHANGELOG.md").read_text(encoding="utf-8")
def rank(v):
    return tuple(map(int, v.split(".")))
found = re.findall(r"^##\s+\[?(\d+\.\d+\.\d+)\]?[^\n]*\n(.*?)(?=^## |\Z)", text, re.M | re.S)
if version not in dict(found):
    sys.exit(f"CHANGELOG.md has no section for {version}.")
line = [body for v, body in found if rank(v)[:2] == rank(version)[:2] and rank(v) <= rank(version)]
names = {"added": "New features", "changed": "Changes", "fixed": "Fixes",
         "translated": "Translations", "translations": "Translations"}
groups = {name: [] for name in ("", *names.values())}
for body in line:
    items, buf = groups[""], []
    def flush():
        if buf:
            items.append(" ".join(buf)); buf.clear()
    for row in body.splitlines():
        s = row.strip()
        if h := re.match(r"^###\s+(.+?):?$", s):
            flush()
            items = groups.setdefault(names.get(h.group(1).lower(), h.group(1)), [])
        elif not s:
            flush()
        else:
            if re.match(r"^([-*]|\d+\.|#+)\s", s):
                flush()
            buf.append(s)
    flush()
print("\n\n".join((f"### {name}:\n\n" if name else "") + "\n".join(items)
                  for name, items in groups.items() if items))
PY

if git rev-parse -q --verify "refs/tags/$TAG" >/dev/null; then
    # The newest stable tag below this X.Y line.
    prev=$({ git tag -l 'v*' | grep -vE -- '-'; echo "v${VERSION%.*}.0"; } | sort -Vu |
        sed "/^v${VERSION%.*}\.0$/,\$d" | tail -1)
    if [ -n "$prev" ]; then
        repo=$(git remote get-url origin 2>/dev/null | sed -E 's#^(git@[^:]+:|ssh://git@[^/]+/|https://github\.com/)##; s#\.git$##' || true)
        if [ -n "$repo" ]; then
            echo
            echo "---"
            echo
            echo "**Full changelog:** [$prev...$TAG](https://github.com/$repo/compare/$prev...$TAG)"
        fi
    fi
fi
} | python3 -c '
import re, sys, pathlib
p = pathlib.Path("data/CONTRIBUTORS")
known = set()
if p.exists():
    for line in p.read_text(encoding="utf-8").splitlines():
        m = re.search(r"@([A-Za-z0-9-]+)", line)
        if m and not line.lstrip().startswith("#"):
            known.add(m.group(1).lower())
text = sys.stdin.read()
text = re.sub(r"(?<![\w/])@([A-Za-z0-9-]+)",
              lambda m: m.group(0) if m.group(1).lower() in known else m.group(1), text)
sys.stdout.write(text)
'

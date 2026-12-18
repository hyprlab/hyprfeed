#!/usr/bin/env bash
# Find release pages whose "Full changelog" link compares from a tag GitHub no
# longer has. The link keeps working only as long as that tag does, and it
# 404s without anything saying so. Run this after dropping any tag.
#
#   tools/check-release-links.sh         list them; exits 1 if there are any
#   tools/check-release-links.sh --fix   point them at the tag the rule picks
#
# The rule: a beta compares from the last stable before it; a stable from the
# last tag of the series before its own. If tools/release-notes.sh knows
# `--base VERSION`, it decides instead.
set -euo pipefail
cd "$(dirname "$0")/.."

repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
fix=
[ "${1:-}" = "--fix" ] && fix=1

tags=$(git ls-remote --tags --refs origin 'v*' | sed 's#.*refs/tags/##')
notes=$(mktemp)
trap 'rm -f "$notes"' EXIT
dead=0

base_for() { # vX.Y.Z[-pre] -> the tag its compare link should start from
  local head=$1 v=${1#v} major minor
  if [ -x tools/release-notes.sh ] && tools/release-notes.sh --base "$v" >/dev/null 2>&1; then
    tools/release-notes.sh --base "$v"
    return
  fi
  major=${v%%.*}; minor=${v#*.}; minor=${minor%%.*}
  if [[ "$v" == *-* ]]; then
    # A beta: the newest stable tag below it.
    printf '%s\n' "$tags" | grep -v -e '-' | { cat; echo "$head"; } | sort -V \
      | awk -v h="$head" '$0 == h { print prev; exit } { prev = $0 }'
  else
    # A stable: the newest tag of an earlier X.Y series.
    printf '%s\n' "$tags" | grep -v -e '-' | sort -V \
      | awk -F'[v.]' -v M="$major" -v m="$minor" '($2 < M) || ($2 == M && $3 < m) { last = $0 } END { print last }'
  fi
}

# On its own descriptor, as gh and git read standard input and would eat the list.
while read -r head <&3; do
  body=$(gh release view "$head" -R "$repo" --json body --jq .body)
  base=$(printf '%s\n' "$body" | sed -nE "s#.*/compare/([^ )]+)\.\.\.${head}([ )].*)?\$#\1#p" | sed -n 1p)
  [ -n "$base" ] || continue
  grep -qxF -- "$base" <<<"$tags" && continue

  new=$(base_for "$head")
  if [ -n "$fix" ] && [ -n "$new" ]; then
    printf '%s\n' "${body//"$base...$head"/"$new...$head"}" >"$notes"
    gh release edit "$head" -R "$repo" --notes-file "$notes" >/dev/null
    echo "$head: $base is gone, now compares from $new"
  else
    echo "$head: $base is gone, should compare from ${new:-nothing}"
    dead=1
  fi
done 3< <(gh release list -R "$repo" --limit 1000 --json tagName --jq '.[].tagName')

[ "$dead" -eq 0 ] && echo "Every compare link resolves."
exit "$dead"

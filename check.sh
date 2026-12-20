#!/bin/sh
# check.sh : everything that must stay true. Run by release.sh (full) and the pre-commit hook (fast).
#   fast: version sync.  full (--full): + build, encoder round trips, CLI<->app parity (needs playwright-core + Chrome, see test/parity.mjs).
set -e; cd "$(dirname "$0")"
V=$(cat VERSION)
grep -q "<title>robo-filter $V</title>" docs/index.html || { echo "check: docs/index.html title is not robo-filter $V (run ./release.sh)"; exit 1; }
grep -q "<small>$V</small>" docs/index.html || { echo "check: docs/index.html header is not $V"; exit 1; }
grep -q "^## \[$V\]" CHANGELOG.md || { echo "check: CHANGELOG.md has no entry for $V"; exit 1; }
[ "$(grep -m1 '^## \[' CHANGELOG.md | sed -E 's/^## \[([^]]+)\].*/\1/')" = "$V" ] || { echo "check: newest CHANGELOG entry is not $V"; exit 1; }
echo "ok   version $V in sync (VERSION, app title+header, CHANGELOG)"
node scripts/build.mjs --check || { echo "check: generated pages are stale: run node scripts/build.mjs and commit them"; exit 1; }
[ "$1" = "--full" ] || exit 0
if [ -f .release/env ]; then . ./.release/env; export PLAYWRIGHT CHROME; fi   # local, untracked: where playwright-core / Chrome live on this machine
./build.sh && echo "ok   swift build"
node test/encoders.mjs
node test/parity.mjs
node test/pages.mjs
node test/app.mjs

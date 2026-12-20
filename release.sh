#!/bin/sh
# release.sh X.Y.Z : bump VERSION and rebuild the pages, require a CHANGELOG entry, commit and tag. Does NOT push (pushing needs Esti's OK).
set -e; cd "$(dirname "$0")"; V="$1"
echo "$V" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$' || { echo "usage: release.sh X.Y.Z"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "working tree not clean"; exit 1; }
grep -q "^## \[$V\]" CHANGELOG.md || { echo "add a '## [$V] - date' entry to CHANGELOG.md first"; exit 1; }
git rev-parse "v$V" >/dev/null 2>&1 && { echo "v$V exists"; exit 1; }
echo "$V" > VERSION
node scripts/build.mjs >/dev/null   # regenerates every page with the new version (title, header, source link)
./check.sh --full || { echo "release aborted: checks failed (the working tree has the version bump; git checkout . to undo)"; exit 1; }
SKIP_CHANGELOG=1 git commit -qam "release $V"   # the version bump itself needs no CHANGELOG entry
git tag -a "v$V" -m "robo-filter $V"   # annotated, so `git push --follow-tags` really pushes it
echo "tagged v$V; push with: git push --follow-tags"
if [ -x .release/post ]; then .release/post "$V"; fi

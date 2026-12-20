#!/bin/sh
# release.sh X.Y.Z : bump VERSION + app, require a CHANGELOG entry, commit and tag. Does NOT push (pushing needs Esti's OK).
set -e; cd "$(dirname "$0")"; V="$1"
echo "$V" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$' || { echo "usage: release.sh X.Y.Z"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "working tree not clean"; exit 1; }
grep -q "^## \[$V\]" CHANGELOG.md || { echo "add a '## [$V] - date' entry to CHANGELOG.md first"; exit 1; }
git rev-parse "v$V" >/dev/null 2>&1 && { echo "v$V exists"; exit 1; }
echo "$V" > VERSION
sed -i '' -E "s#<title>robo-filter [0-9.]+</title>#<title>robo-filter $V</title>#; s#(<h1>robo-filter <small>)[0-9.]+(</small>)#\1$V\2#" docs/index.html
./check.sh --full || { echo "release aborted: checks failed (the working tree has the version bump; git checkout . to undo)"; exit 1; }
SKIP_CHANGELOG=1 git commit -qam "release $V"   # the version bump itself needs no CHANGELOG entry
git tag "v$V"
echo "tagged v$V; push with: git push --follow-tags"
if [ -x .release/post ]; then .release/post "$V"; fi

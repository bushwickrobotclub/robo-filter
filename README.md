# robo-filter

A small, local, Instagram-free way to get the Bushwick Robot Club's "moiré" look (RGB-phased stripes, a beat grating, ripple, red/cyan fringe), plus an infinite-mirror recursion effect.

- **App (the main thing):** https://bushwickrobotclub.github.io/robo-filter/ or open `docs/index.html`. One offline file, nothing is uploaded.
- **CLI:** `./build.sh`, then `bin/moire in.jpg out.png [flags]` (file or folder). `bin/moire` with no arguments lists every flag. The app's "copy settings" button gives you the exact command for what's on screen. `bin/slide` makes a clean dark text slide. Swift only, no installs.
- **Pages are generated:** edit `src/template.html` and `src/i18n/{en,es}.json`, then `node scripts/build.mjs` (writes `dist/` for the club site and `docs/` for the GitHub Pages mirror; never edit those by hand, `check.sh` fails if they are stale).
- **What it does / what changed:** see [CHANGELOG.md](CHANGELOG.md). Features are deliberately not duplicated here, so this file can't go stale.

## Staying honest
- `./check.sh` (fast: version sync) runs in the pre-commit hook; `./check.sh --full` adds the Swift build, encoder round trips and a CLI-vs-app pixel parity test (`test/parity.mjs`) and app behavior checks (`test/app.mjs`), both dev-only, needing playwright-core (`PLAYWRIGHT`, e.g. in an untracked `.release/env`) and a Chrome. The parity test builds the CLI command from the app's own "copy settings" and compares pixels for a handful of cases, so drift in those cases fails the check (other dial combinations are not covered).
- Changing `docs/index.html` or `src/*.swift` requires a CHANGELOG entry in the same commit (pre-commit hook; enable with `git config core.hooksPath .githooks`).
- Semver: `VERSION`, `CHANGELOG.md`, tags `vX.Y.Z`. Release: write the CHANGELOG entry, then `./release.sh X.Y.Z` (bump, full checks, commit, tag; you push).

## License
GNU AGPL-3.0-or-later (see [LICENSE](LICENSE)): a commons that stays a commons, including when it's run as a hosted service.

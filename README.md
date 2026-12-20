# robo-filter
Local replica of the Bushwick Robot Club's Instagram "moiré" look. Swift only, no installs.
- `./build.sh` → `bin/moire`, `bin/slide`
- `bin/moire in.jpg out.png --preset ig-moire` (file or whole dir; presets: ig-moire, ig-subtle, ig-strong, ig-diag, + halftone `--mode screen` presets). `bin/moire` with no args lists every knob.
- `bin/slide "line|line" out.png [size] [left|center]` makes a clean dark text slide.
- `sheet.sh ig clean mine out.png [x y]` comparison sheet; `cmp.sh` quick crop compare.
- `data/` (gitignored) holds the IG export media.

## App (the main thing)
Live: https://bushwickrobotclub.github.io/robo-filter/ (or `open docs/index.html`; one offline file, nothing is uploaded).
Drag an image in. Dials set the look; **Intensity** is a dry/wet mix between the original and the filtered picture. Presets, save-as-template (kept in your browser; export/import as JSON), hold to compare, save full-size PNG (⌘S), copy settings as CLI flags. Same maths as the Swift CLI.

## Versioning
Semver, version in `VERSION`, `CHANGELOG.md`, tags `vX.Y.Z`. Release: edit CHANGELOG, then `./release.sh X.Y.Z` (bumps app title, commits, tags; push separately).

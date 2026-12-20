# brc-moire
Local replica of the Bushwick Robot Club's Instagram "moiré" look. Swift only, no installs.
- `./build.sh` → `bin/moire`, `bin/slide`
- `bin/moire in.jpg out.png --preset ig-moire` (file or whole dir; presets: ig-moire, ig-subtle, ig-strong, ig-diag, + halftone `--mode screen` presets). `bin/moire` with no args lists every knob.
- `bin/slide "line|line" out.png [size] [left|center]` makes a clean dark text slide.
- `sheet.sh ig clean mine out.png [x y]` comparison sheet; `cmp.sh` quick crop compare.
- `data/` (gitignored) holds the IG export media.

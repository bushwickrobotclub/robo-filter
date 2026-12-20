# brc-moire
Local replica of the Bushwick Robot Club's Instagram "moiré" look. Swift only, no installs.
- `./build.sh` → `bin/moire`, `bin/slide`
- `bin/moire in.jpg out.png --preset ig-moire` (file or whole dir; presets: ig-moire, ig-subtle, ig-strong, ig-diag, + halftone `--mode screen` presets). `bin/moire` with no args lists every knob.
- `bin/slide "line|line" out.png [size] [left|center]` makes a clean dark text slide.
- `sheet.sh ig clean mine out.png [x y]` comparison sheet; `cmp.sh` quick crop compare.
- `data/` (gitignored) holds the IG export media.

## App
`open docs/index.html` : drag an image in, Intensity slider (master, 40 = the IG look, 100 = as far as it goes) + per-knob sliders, hold-to-compare, save full-size PNG, copy settings as CLI flags. Same maths as the Swift CLI; runs offline in the browser.

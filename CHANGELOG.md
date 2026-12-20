# Changelog
[Semantic Versioning](https://semver.org): MAJOR = breaks saved templates / CLI flags, MINOR = new features, PATCH = fixes. Bump only for real changes. 0.x = still settling.

## [0.8.3] - 2026-12-20
- Saving no longer fails silently: errors show in the status line, and pictures over 16.7 megapixels (the smallest browser canvas limit, iOS Safari) are saved scaled down to fit, with a note saying so.
- Works when the browser blocks storage (private mode, full disk): templates and the format choice just aren't remembered, and the app says so instead of breaking.
- Imported templates are checked: only known dials with numbers are kept, clamped to their ranges; anything else is skipped and counted.
- "Hold to see original" works with touch, pen and keyboard (hold Space or Enter), not only a mouse.
- Keyboard focus stays inside the save dialog while it's open; the status line is announced to screen readers.
- "Copy settings" includes `--width` (the picture's width), so the CLI writes the same size the app saves; if the clipboard is blocked, the command is shown to copy by hand.
- CLI: a bad or missing flag value now stops with a clear message (exit 2) instead of being silently ignored; `--mode`/`--color` values and `--mirror-scale` are checked.
- Less memory: the QOI encoder writes into one preallocated buffer; image and download URLs are released when no longer needed.
- Dev: the parity test no longer has a private default path (set `PLAYWRIGHT`, e.g. in `.release/env`); README states what the parity test does and doesn't cover.

## [0.8.2] - 2026-12-20
- The infinite mirror and fine dials sections start closed.

## [0.8.1] - 2026-12-20
- Licensed under AGPL-3.0-or-later (LICENSE, SPDX headers, README).

## [0.8.0] - 2026-12-20
- CLI caught up with the app: dry/wet `--intensity`, the infinite mirror (`--recursion N|inf`, `--mirror-scale/-angle/-curve/-curve-dir/-fade/-frame`), `logo-max` preset, soft focus on by default like the app.
- "Copy settings" now copies a complete `bin/moire` command (intensity and mirror included).
- Output height rounds like the app's, so sizes match.
- Staleness guards: `check.sh`, CLI-vs-app pixel parity test (mean difference about 1/255), encoder tests, a pre-commit hook requiring a CHANGELOG entry, and release.sh runs the full checks.

## [0.7.0] - 2026-12-20
- New: "scramble dials" randomizes every dial and slider (moiré and mirror) except Intensity, which stays put. Shift-click = gentle nudge instead. Undo button restores the last state. Ranges are limited to sane values.
- Save location: in browsers that support it (Chrome, Edge) Save opens a real save-as picker so you choose the folder and name. Firefox and Safari can't do that from a web page, so the save dialog explains where the file goes and how to make Firefox ask each time.

## [0.6.0] - 2026-12-20
- Dial values are editable: a text box under each continuous knob (type a number, Enter; decimals round to the knob's precision, comma decimals work, junk is ignored, Esc reverts) and a dropdown under each graduated knob (stripe angle, soft focus, recursion: off, 1, 2, 3, 5, 10, 20, 50, ∞).

## [0.5.0] - 2026-12-20
- Save is a huge button on the left that opens a dialog: file name (default `<original>-moire`) plus a format dropdown of five open-source-witch formats: PNG, WebP, QOI, farbfeld, PPM (netpbm). Remembers the last format. WebP falls back to PNG in browsers that can't write it.
- QOI, farbfeld and PPM are written by hand in the app (checked byte-for-byte against an independent decode).

## [0.4.1] - 2026-12-20
- Removed the bottom-right drop box: there are now exactly two ways in, the upload button and dropping anywhere on the page (both ask first).

## [0.4.0] - 2026-12-20
- Dropping an image anywhere, or using the upload button, now asks first: a confirmation dialog with a preview, filename and size (Enter = use it, Esc = cancel). A "drop to load an image" hint shows while dragging. Non-image files are refused.

## [0.3.0] - 2026-12-20
- New: infinite mirror (recursion) stage, applied before the moiré filter. Dials: recursion (off, then 1 to 100 on a log curve, top of the dial = ∞ until the nested copy is sub-pixel), scale per level, angle per level, curve (drift amount) and curve direction, fade per level, mirror frame. Off by default. App-only (not in the CLI yet).

## [0.2.0] - 2026-12-20
- Layout: right column holds save PNG and upload (big buttons), preset/template controls, Intensity, dials and sliders, and the drop zone at the bottom; left column keeps compare, copy settings, app-filter toggle, reset.
- New: upload image button.

## [0.1.0] - 2026-12-20
First release.
- Swift CLI (`moire`, `slide`): `crt` mode fitted to the club's Instagram posts (RGB stripes, beat grating, ripple, red/cyan fringe, grain) plus halftone `screen` mode; presets, batch.
- Browser app (`docs/index.html`, GitHub Pages): rotary knobs and sliders, Intensity as dry/wet mix, presets, save-as-template (+ export/import), hold-to-compare, save full-size PNG, app chrome wears 75% of the filter.

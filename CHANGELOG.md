# Changelog
[Semantic Versioning](https://semver.org): MAJOR = breaks saved templates / CLI flags, MINOR = new features, PATCH = fixes. Bump only for real changes. 0.x = still settling.

## [0.11.6] - 2026-12-26
- Club pages: "bunny time" is its own item in the top nav, no longer in the apps menu. On phones the language toggle sits above the nav.

## [0.11.5] - 2026-12-23
- Club pages: "bunny time" in the apps menu.

## [0.11.4] - 2026-12-20
- Save dialog (rebbe): no aria-busy (it can hold back the spoken explanation); the busy state only clears for the current format; Enter in the name field waits while Save is disabled.

## [0.11.3] - 2026-12-20
- The disabled Save button is dimmed while preparing, so it reads as not ready yet.

## [0.11.2] - 2026-12-20
- Save dialog: while the picture is being prepared (it can take a few seconds for a big one, and the page may pause) Save is disabled and reads "preparing…", and a bold line says why and that typing will appear right after. Fixed: it looked broken (Esti).

## [0.11.1] - 2026-12-20
- The unlocked padlock is a little stronger (opacity .65) so it stays easy to see on a working control (rebbe should).

## [0.11.0] - 2026-12-20
- Semver note: 0.9.8 to 0.10.1 added features under patch and minor numbers; from here on a new feature bumps MINOR. 0.11.0 is the release that carries all of them (empty state, upload cap, brightness, crop & zoom, locks, Photos saving, smooth dials).
- Locks, rebbe shoulds: sliders are named by their own label only (the lock button no longer leaks into the accessible name); an unlocked padlock is dimmed and a locked one has a filled background, so the state is readable at a glance.

## [0.10.1] - 2026-12-20
- Locks (Esti: "you should be able to lock dials and sliders... lock and then shuffle the unlocked"): every dial and slider, Intensity and Brightness included, has a small 🔓/🔒 toggle. A locked control is frozen at its value: scramble (full and gentle), undo-scramble, presets, templates and reset skip it, and it can't be dragged, typed over or moved by keyboard; it looks dimmed, is announced (`aria-pressed` on the toggle, `aria-disabled` on the dial) and its slider is disabled. Locks last for the session and are not saved in templates.
- Crop & zoom fixes from the 0.10.0 rebbe (musts): a picture dropped while the "crop & zoom" edit dialog was open, then Cancel, no longer releases the live picture (it left a 0x0 canvas and an error); Tab can reach the crop canvas, so arrow-key panning works from the keyboard. Shoulds: a decode failure landing after the dialog was closed no longer closes another dialog; the canvas is `role="application"` and the window size is announced (`aria-live`); the backing store follows the screen's pixel ratio (sharp on phones) and drags are exact.
- Tests: locks (six scrambles, keyboard, a preset, reset, unlock), a drop during an edit then Cancel, Tab reaching the canvas.

## [0.10.0] - 2026-12-20
- Crop & zoom (Esti: "when you upload, you should be able to crop and zoom before inserting it into the filter", and after upload too). Uploading now opens a "Crop & zoom" dialog on the decoded picture: pick a shape (original, 1:1, 4:5, 9:16, 16:9), zoom with the slider, the mouse wheel or a two-finger pinch, and drag to move; the shaded part is left out; arrow keys move and plus/minus zoom. "Use this image" sends the cropped picture to the filter. The new "crop & zoom" button (shown once a picture is loaded) reopens the same dialog on the picture already loaded, with the current window, so the crop can be redone later without re-uploading. Cancelling keeps what you had. The working copy (long side at most 2400 px) is kept for re-cropping, and the replaced copies' memory is handed back.
- The dialog's buttons stay on screen when the card scrolls on a short (landscape) phone.
- Tests: a 1:1 crop at zoom 2 of a 400x200 picture is 100x100, dragging moves the window, "crop & zoom" reopens with the current window, re-cropping back to original restores the full picture, cancel keeps the picture.

## [0.9.10] - 2026-12-20
- Fix (rebbe, must): a JS-style `//` comment in the stylesheet made the browser drop the whole `#empty` rule, so the empty state lost its dashed, centered box. Now a real CSS comment; tests assert the box is styled and that no `//` comment appears in any stylesheet.
- A stale upload can no longer overwrite a newer one in the small-image path either (the generation check is also at the top of `onload`; a stale `onerror` no longer overwrites the status line); a test covers two quick small loads.
- Spanish brightness hint reworded ("no cambian").

## [0.9.9] - 2026-12-20
- Brightness dial (Esti: "let's add a brightness dial"), beside Intensity: -100 to +100, 0 = unchanged. A gamma curve on the picture before the filter, so blacks and whites stay put and the midtones move; it also applies at Intensity 0 (it adjusts the picture, not the effect). Presets leave it alone; scramble nudges it only within -30..30; reset, templates and "copy settings" include it. The CLI has `--brightness -100..100` and matches the app (mean difference under 1/255, tested at +45, -60 with the mirror, and +80 at Intensity 0).
- From the 0.9.8 rebbe: a slower older upload can no longer overwrite a newer one (load generation counter); the replaced picture's canvas is zeroed; `imageOrientation: 'from-image'` is explicit in the reduced-size decode; the "or drop one anywhere" line is hidden on touch screens.
- Tests: the real upload flow end to end (file input, "use this image?" dialog, tools appear), the load race (a deliberately slow decode), and brightness parity cases.

## [0.9.8] - 2026-12-20
- Empty state (Esti: "the save button and whatever shouldn't display unless an image has been uploaded"): until a picture is loaded the page shows only the upload button and "upload an image to start / or drop one anywhere on the page"; save, show original, copy settings, reset, presets, templates, scramble, Intensity, the dials and the picture frame appear once a picture is loaded.
- Upload size cap (Esti: "the compression is not working"; it did not exist yet, it had only been planned): a photo whose long side is over 2400 px is scaled down when it is loaded, decoded small straight away where the browser supports `createImageBitmap` resizing, so a 12 MP phone photo is never kept or redrawn at full size. The status line says what it was resized to; saves are at that size (Instagram uses at most 1440 px). Smaller photos are untouched.
- From the 0.9.7 rebbe: the Android hint says where files land (Gallery, or Library › Download in Google Photos); the iPhone hint says "iPhone or iPad"; canvases are handed back right after a save and after the mirror recursion (iOS keeps canvas memory until garbage collection); `aria-live` on the save dialog's status line.
- Tests: the empty state, a 4000x3000 upload becoming 2400x1800 with the status line saying so, a small upload untouched. (They caught a real bug while writing: clearing the old image's `src` fired its error handler and showed "couldn't open" after a successful resize.)

## [0.9.7] - 2026-12-20
- Correction to 0.9.6: Android Chrome's share sheet has no "Save to device" entry (it offers Photos upload, Drive, Files…), so the hint named a button people would not find, and cancelling saved nothing. The share sheet is now used only on iPhone/iPad (its Save Image puts the picture in Photos) and in in-app browsers (Instagram's and similar, whose downloads lose the name). Android Chrome gets the normal download: it keeps the file name, the file goes to Downloads, and it shows up in Gallery/Photos. The save dialog's hint is split by platform in English and Spanish. (rebbe 0.9.6, must)
- Opening the save dialog on a phone no longer focuses the name field, so the keyboard does not open while the full-size picture is being prepared (that render runs on the main thread); the size line says "preparing…" until the picture is ready, then shows the size again.
- If Save is tapped before the picture is ready, the share sheet can refuse (the tap's permission has expired); the touch-and-hold dialog now has a Share button, a fresh tap that opens the share sheet again. It is hidden where sharing is unavailable.
- Tab inside dialogs now reaches the download link (it skipped links), and that link is a plain link again (no `role="button"`).
- Small fixes: after the share sheet closes the status says "sent to the share sheet" (not advice about a sheet that is gone); a transparent picture saved as JPEG is white where it was transparent, not black; pressing Escape right after opening the save dialog no longer leaves a stale prepared picture.
- Tests: phone saves emulate an iPhone (share sheet, named file), Android Chrome (a download named `my pic.png`, no share sheet), and Instagram's in-app browser (touch-and-hold dialog, no Share button, Tab reaches the link); plus the Share button after a refused share, the "preparing…" text and unfocused name field, white JPEG background, and Escape leaving nothing prepared. Real phones were not tested.

## [0.9.6] - 2026-12-20
- Saving on a phone (Esti: "it should download straight to your Photos app, and same for Android"; "file name on save doesn't work"): a phone cannot write to Photos directly, so Save opens the phone's share sheet with the named file; tap Save Image (iPhone) or Save to device (Android) and it lands in Photos. The formats on a phone are PNG and JPEG (new, small, works everywhere). Where sharing is unavailable (Instagram's in-app browser) a dialog shows the picture to touch and hold, with a download link and a hint to open the page in Safari or Chrome. The image is encoded while you type the name, so the share sheet opens right on the tap (browsers need it inside the gesture).
- The wrong file name (a UUID like `1fd421cd-….png`) was the browser ignoring the download name for blob links, typical in in-app browsers and some phone browsers; the share sheet and the touch-and-hold dialog carry the real name.
- JPEG added to the format list on every device.
- From the 0.9.5 rebbe (must): a full-size save no longer builds a 100+ MB grain table on a phone (it hashes per pixel instead; only preview sizes use the cached table). Also: the 6-level mirror cap applies to quick frames only (not the settled frame or a small image's save), the main canvas is created with willReadFrequently, and the comments match the code.

## [0.9.5] - 2026-12-20
- Smooth dials (Esti: "the dials are super laggy"). Measured with the CPU slowed 6x (about a mid-range phone): one full-size frame took 909 ms, so the dial under your finger froze for most of a second. Now:
  - while you change anything, the picture is computed small (280 px) and scaled up into the same canvas: 37 ms a frame at 6x (6 ms on a laptop); about 330 ms after the last change one full-size frame replaces it;
  - the full-size frame itself is 3x faster (909 to 293 ms): per-column and per-row trig computed once, the three colour phases from one cos and one sin, no `pow` at sharpness 1, the grain noise table made once per size, and a two-pass soft-focus blur;
  - the app-wide 75% overlay is redrawn only when things settle; the infinite-mirror tunnel is at most 6 levels deep in the quick frames.
- The CLI-vs-app pixel parity is unchanged (mean difference about 1/255).
- Tests: quick frames are small and a full frame follows; a small frame costs under a third of a full one.

## [0.9.4] - 2026-12-20
- Spanish pages carry a visible translation note, as the club site's gate now requires: "traducción hecha por Claude (una IA); todavía sin revisar por una persona." (one `<p class="tr-note">` in the footer, plus its small stylesheet in the head). Set `_translation` to `"human"` in `src/i18n/es.json` when a person has reviewed the Spanish and the note becomes "traducción revisada por una persona." English pages have none.
- Upload dialog: the picture preview is at most 40% of the screen height, so the buttons are on screen on a landscape phone.
- Tests: real touch-swipe gestures (a swipe over a dial's label scrolls, on the dial graphic it does not), the translation note (exactly one on Spanish pages, none on English), and the landscape dialog.

## [0.9.3] - 2026-12-20
- Phones: the dials no longer block touch scrolling. Only the dial graphic captures a drag (`touch-action:none` moved from the whole dial cell to its svg), so a swipe over the dial grid scrolls the page; dragging a dial still turns it. (rebbe pass 2, must)
- The upload and save dialogs fit short screens (landscape phones): the card is at most 90% of the viewport height and scrolls inside instead of being cut off.
- Tests: `test/pages.mjs` checks the touch-action split at 390 px with both dial sections open, and that the upload dialog with a picture fits at 800x360, on all four pages.
- Known limits: on phones, keyboard/screen-reader focus order follows the page structure (save, show original, … before upload), not the visual order; to be reworked later with `grid-template-areas`.

## [0.9.2] - 2026-12-20
- Show original: the button label no longer changes with its state (a screen reader said "show filtered, pressed" while the original was showing). `aria-pressed` and the pressed style carry the state; the caption above the picture still says which one you are seeing. (rebbe pass 1, must)
- Preset names are translated (`ig-sutil`, `ig-fuerte`, `logo (máx.)`); their `p:` keys stay identifiers.
- Dial labels, aria-labels and slider labels are built with `textContent`/`setAttribute`, never parsed as HTML, so a translation containing a quote or `<` cannot break the markup.
- The optional 75% filter over the app's own UI is capped (stripe 0.2, beat 0.1) so UI text stays readable even under the strongest presets. Correction to 0.9.0: the base colors were contrast-checked; the optional overlay lowers text contrast (it is off under `prefers-contrast: more` and has a checkbox).
- Tests: placeholder check simplified; the Spanish pages are scanned for any English UI string (99 strings, text and attributes).

## [0.9.1] - 2026-12-20
- Phone layout (robot 1's ship-check): under 760 px the app is one column (upload, picture, save, show original, intensity, dials, templates, the rest) with no horizontal overflow and no clipped text at 360 and 390 px. Before this the picture column was 28 px wide.
- Nav: the apps menu now sits on the same line as home/manifesto (the app's details/summary rules were leaking into the club nav; they are scoped to the app now).
- Tests: `test/pages.mjs` checks overflow, picture width and nav alignment at 360, 390 and 1280 px on all four pages.

## [0.9.0] - 2026-12-20
- English and Spanish are peers: one template (`src/template.html`) and two language files (`src/i18n/en.json`, `es.json`); `scripts/build.mjs` writes a page per language. The Spanish is a Claude draft (tú, plain, no gendered words); native-speaker review (Luz) is still owed.
- Pages for the club site (`dist/en/filter/`, `dist/es/filter/`: club shell, apps dropdown, noindex, canonical/hreflang, lang toggle, exactly as the club's bilingual gate expects) and for the GitHub Pages mirror (`docs/index.html` English, `docs/es/index.html` Spanish).
- Club look: Courier Prime, paper `#D8E6F8` / ink `#1E2D57` / club blue `#1D52BE`, light and dark follow the browser, flat typewriter-style keys, violet kept as the accent (non-text only, contrast checked). The 75% app-chrome filter turns itself off under `prefers-contrast: more`.
- "hold to see original" became a toggle button ("show original" / "show filtered", aria-pressed), usable from keyboard, mouse and touch.
- Footer link to the exact release's source (AGPL).
- Tests: `test/pages.mjs` (all four pages: loads clean, placeholders, lang, canonical/hreflang/toggle markup, accessible names, no English on the Spanish pages), and `check.sh` fails if the generated pages are stale.

## [0.8.3] - 2026-12-20
- Saving no longer fails silently: errors show in the status line, and pictures over 16.7 megapixels (the smallest browser canvas limit, iOS Safari) are saved scaled down to fit, with a note saying so.
- Works when the browser blocks storage (private mode, full disk): templates and the format choice just aren't remembered (saving a template says so) instead of breaking the app.
- Imported templates are checked: only known dials with numbers are kept, clamped to their ranges; anything else is skipped and counted.
- "Hold to see original" works with touch, pen and keyboard (hold Space or Enter), not only a mouse.
- Keyboard focus stays inside the save dialog while it's open; the status line is announced to screen readers.
- "Copy settings" includes `--width`, so the CLI writes the same size the app saves; if the clipboard is blocked, the command is shown to copy by hand.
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

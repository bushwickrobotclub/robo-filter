// Checks the app's hand-written QOI / farbfeld / PPM encoders: QOI + PPM via ffmpeg's decoder, farbfeld by parsing.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'docs/index.html'), 'utf8');
const code = html.slice(html.indexOf('const be32'), html.indexOf('const FMT'));
const { encQOI, encFF, encPPM } = new Function(code + '; return {encQOI, encFF, encPPM};')();
const w = 97, h = 61, d = new Uint8ClampedArray(w * h * 4);          // odd size, runs + gradients + noise
for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; const noise = (i * 2654435761 >>> 24) & 255;
  d.set(y < 20 ? [10, 20, 30, 255] : y < 40 ? [x * 2, y * 4, (x + y) & 255, 255] : [noise, noise ^ 77, (noise * 3) & 255, 255], i * 4); }
const tmp = mkdtempSync(join(tmpdir(), 'enc-')); let bad = 0;
for (const [ext, bytes] of [['qoi', encQOI(d, w, h)], ['ppm', encPPM(d, w, h)]]) {
  const f = join(tmp, 't.' + ext), r = join(tmp, ext + '.rgba'); writeFileSync(f, bytes);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-pix_fmt', 'rgba', '-f', 'rawvideo', r]);
  const got = readFileSync(r); let same = got.length === d.length;
  for (let i = 0; same && i < d.length; i++) if (i % 4 !== 3 && got[i] !== d[i]) same = false;
  console.log(`${same ? 'ok  ' : 'FAIL'} ${ext} roundtrip`); if (!same) bad++;
}
const ff = encFF(d, w, h); let okff = String.fromCharCode(...ff.slice(0, 8)) === 'farbfeld' && ff.length === 16 + w * h * 8;
for (let i = 0; okff && i < w * h * 4; i++) if (ff[16 + i * 2] !== d[i] || ff[17 + i * 2] !== d[i]) okff = false;
console.log(`${okff ? 'ok  ' : 'FAIL'} farbfeld`); if (!okff) bad++;
process.exit(bad ? 1 : 0);

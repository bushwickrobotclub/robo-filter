// CLI <-> app parity: render the same image both ways and compare pixels. Dev-only (needs playwright-core + a Chrome/Chromium).
// Usage: PLAYWRIGHT=/path/to/node_modules/playwright-core CHROME=/path/to/chrome node test/parity.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pw = process.env.PLAYWRIGHT;   // path to a playwright-core install; check.sh reads it from the untracked .release/env if present
if (!pw) { console.log('FAIL parity: set PLAYWRIGHT=/path/to/node_modules/playwright-core (and CHROME if Chrome is elsewhere), e.g. in .release/env'); process.exit(1); }
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const { chromium } = await import(pathToFileURL(join(pw, 'index.mjs')).href).catch(() => import(pathToFileURL(join(pw, 'index.js')).href));
const tmp = mkdtempSync(join(tmpdir(), 'parity-'));
const W = 400, src = join(tmp, 'in.png');
execFileSync(join(root, 'bin/slide'), ['Hello, world.||We are the|Bushwick|Robot Club.||A liberation|tech collective.', src, '112', 'center']);
const cases = [
  { name: 'default look', app: {} },
  { name: 'intensity 40', app: { intensity: 40 } },
  { name: 'mirror inf', app: { mDepth: 1, mScale: .82, mAngle: 12, mCurve: .1, intensity: 60 } },
  { name: 'mirror 5, strong', app: { mDepth: .35, stripeAmt: .75, wobble: 2, stripeWave: 6, tear: 5, split: 3 } },
  { name: 'brightness +45', app: { brightness: 45 } },
  { name: 'brightness -60, mirror 5', app: { brightness: -60, mDepth: .35 } },
  { name: 'brightness +80, intensity 0', app: { brightness: 80, intensity: 0 } },
  { name: 'scramble #1', scramble: true }, { name: 'scramble #2', scramble: true }, { name: 'scramble #3', scramble: true },
];
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage();
await page.goto(pathToFileURL(join(root, 'docs/index.html')).href);
const dataUrl = 'data:image/png;base64,' + readFileSync(src).toString('base64');
let worst = 0, fail = false;
for (const c of cases) {
  // 1) set the app's dials, render, and ask the app for its own "copy settings" flags
  const r = await page.evaluate(async ({ dataUrl, W, c }) => {
    const im = new Image(); await new Promise(r => { im.onload = r; im.src = dataUrl; }); img = im;
    for (const [k,,,,,d] of [...K, ...M]) S[k] = d; S.intensity = INT_DEFAULT;
    Object.assign(S, c.app || {}); if (c.scramble) scramble(false);
    const cv = document.createElement('canvas'); render(cv, W);
    const a = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let bin = ''; for (let i = 0; i < a.length; i += 8192) bin += String.fromCharCode(...a.subarray(i, i + 8192));
    return { flags: cliFlags(), px: btoa(bin) };
  }, { dataUrl, W, c });
  // 2) run the CLI with exactly those flags
  const out = join(tmp, 'cli.png'), raw = join(tmp, 'cli.rgba');
  execFileSync(join(root, 'bin/moire'), [src, out, '--width', String(W), ...r.flags]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-pix_fmt', 'rgba', '-f', 'rawvideo', raw]);
  const a = Buffer.from(r.px, 'base64'), b = readFileSync(raw);
  let mad = -1; if (a.length === b.length) { let s = 0, n = 0; for (let i = 0; i < a.length; i++) if (i % 4 !== 3) { s += Math.abs(a[i] - b[i]); n++; } mad = s / n; }
  worst = Math.max(worst, mad); const ok = mad >= 0 && mad < 6; if (!ok) fail = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${c.name}: mean abs diff ${mad.toFixed(2)}/255   ${r.flags.slice(0, 6).join(' ')} ...`);
}
await browser.close();
console.log(fail ? 'PARITY FAILED' : `parity ok (worst ${worst.toFixed(2)})`); process.exit(fail ? 1 : 0);

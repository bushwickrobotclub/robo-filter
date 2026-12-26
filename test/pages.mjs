// SPDX-License-Identifier: AGPL-3.0-or-later
// Page checks (dev-only): the four generated pages (club en/es, mirror en/es) load clean, both languages are real peers
// (no leftover placeholders, no English UI text on the Spanish pages, the exact markup the club site's gate expects).
// Usage: PLAYWRIGHT=/path/to/playwright-core [CHROME=...] node test/pages.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), pw = process.env.PLAYWRIGHT;
if (!pw) { console.log('FAIL pages: set PLAYWRIGHT=/path/to/node_modules/playwright-core, e.g. in .release/env'); process.exit(1); }
const { chromium } = await import(pathToFileURL(join(pw, 'index.mjs')).href).catch(() => import(pathToFileURL(join(pw, 'index.js')).href));
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) bad++; };
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = buf => { let c = -1; for (const x of buf) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function tinyPng(w, h) {   // a solid-colour RGB PNG, so the tests need no image files
  const { deflateSync } = require('node:zlib'); const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = 200; raw[i + 1] = 90; raw[i + 2] = 40; }
  const chunk = (type, data) => { const t = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), c = Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(t)); return Buffer.concat([len, t, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const PAGES = [['dist/en/filter/index.html', 'en', 'club'], ['dist/es/filter/index.html', 'es', 'club'], ['docs/index.html', 'en', 'mirror'], ['docs/es/index.html', 'es', 'mirror']];
const en = JSON.parse(readFileSync(join(root, 'src/i18n/en.json'), 'utf8')), es = JSON.parse(readFileSync(join(root, 'src/i18n/es.json'), 'utf8'));
const PNG1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'); // 1x1 PNG: scales to the dialog's full picture height
const version = readFileSync(join(root, 'VERSION'), 'utf8').trim();
// strings that must differ between the languages (a copy-paste English string left in es.json would pass the key check)
const SAME_OK = new Set(['p_ig_moire', 'asp_orig', 'crop_zoom', 'save_ok_none', 'f_png', 'f_webp', 'f_qoi', 'f_ff', 'f_ppm', 'd_seed', 'd_blur_none']);
const same = Object.keys(en).filter(k => !k.startsWith('_') && en[k] === es[k] && !SAME_OK.has(k) && /[a-z]{4}/i.test(en[k]));
ok(same.length === 0, 'es.json: every string is translated' + (same.length ? ' (still English: ' + same.join(', ') + ')' : ''));
const b = await chromium.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const [file, lang, variant] of PAGES) {
  const html = readFileSync(join(root, file), 'utf8'), tag = `${variant} ${lang}`;
  ok(!/\{\{\w+\}\}/.test(html), `${tag}: no leftover {{placeholders}}`);
  ok(html.includes(`<html lang="${lang}">`), `${tag}: <html lang="${lang}">`);
  const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
  ok(!/[;{}]\s*\/\/ /.test(css), `${tag}: no JS-style // comments in the CSS (one silently dropped a whole rule)`);
  ok(html.includes(`<title>robo-filter ${version}</title>`) && html.includes(`<small>${version}</small>`), `${tag}: version ${version} in title and header`);
  ok(html.includes('content="noindex"'), `${tag}: noindex`);
  ok(html.includes(`/tree/v${version}">`), `${tag}: footer source link points at the v${version} tag`);
  if (variant === 'club') {
    const own = `https://bushwickrobot.club/${lang}/filter/`;
    ok(html.includes(`<link rel="canonical" href="${own}">`), `${tag}: canonical is its own URL`);
    ok(['en', 'es'].every(l => html.includes(`<link rel="alternate" hreflang="${l}" href="https://bushwickrobot.club/${l}/filter/">`)) &&
       html.includes('<link rel="alternate" hreflang="x-default" href="https://bushwickrobot.club/">'), `${tag}: hreflang en, es, x-default`);
    const langNav = lang === 'en'
      ? '<nav class="lang" aria-label="language"><b aria-current="true">en</b> &middot; <a href="/es/filter/" hreflang="es" lang="es" aria-label="es, Español">es</a></nav>'
      : '<nav class="lang" aria-label="idioma"><a href="/en/filter/" hreflang="en" lang="en" aria-label="en, English">en</a> &middot; <b aria-current="true">es</b></nav>';
    ok(html.includes(langNav), `${tag}: lang toggle markup exactly as the club gate expects`);
    ok(html.includes(`<a href="/${lang}/bunny-time/">bunny time</a><details class="apps"><summary>apps</summary>`), `${tag}: bunny time tab, then the apps dropdown, inside the site nav`);
  }
  const ctx = await b.newContext(); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(pathToFileURL(join(root, file)).href); await p.waitForTimeout(150);
  ok(errs.length === 0, `${tag}: loads with no page errors ${errs.join(';')}`);
  const names = await p.evaluate(() => [...document.querySelectorAll('button,select,input:not([type=hidden]),summary')].filter(e => e.offsetParent !== null || e.closest('details'))
    .filter(e => !(e.getAttribute('aria-label') || e.textContent.trim() || e.getAttribute('title') || (e.labels && e.labels.length))).map(e => e.id || e.tagName));
  ok(names.length === 0, `${tag}: every visible control has an accessible name ${names.join(',')}`);
  // no English UI text on the Spanish pages: every English string that differs from its Spanish one must be absent from the rendered text and attributes
  if (lang === 'es') {
    const seen = await p.evaluate(() => { const bits = [document.body.innerText]; for (const e of document.querySelectorAll('[title],[aria-label],[alt],option,optgroup')) bits.push(e.getAttribute('title') || '', e.getAttribute('aria-label') || '', e.getAttribute('alt') || '', e.getAttribute('label') || '', e.textContent); return bits.join('\n'); });
    const leaked = Object.keys(en).filter(k => !k.startsWith('_') && en[k] !== es[k] && en[k].length >= 5 && !SAME_OK.has(k) && seen.includes(en[k]));
    ok(leaked.length === 0, `${tag}: no English UI text (${Object.keys(en).length} strings scanned)` + (leaked.length ? ' leaked: ' + leaked.join(', ') : ''));
  }
  // dialogs open and are in the page's language
  await p.evaluate(() => { document.body.classList.add('has-img'); img = {width: 10, height: 10, name: 'x.png'}; });
  await p.click('#save'); const dlg = (await p.textContent('#stitle')).trim();
  ok(dlg === (lang === 'en' ? en : es).save_dlg, `${tag}: save dialog title is "${dlg}"`);
  ok(await p.evaluate(() => document.querySelectorAll('#knobs .knob, #mknobs .knob').length) >= 13, `${tag}: dials built`);
  await ctx.close();
  // a full-size save must not build a big grain table (memory on phones): sizes over the limit hash per pixel and cache nothing
  { const gc = await b.newContext(); const gp = await gc.newPage(); await gp.goto(pathToFileURL(join(root, file)).href); await gp.waitForTimeout(100);
    const r = await gp.evaluate(() => { const src = document.createElement('canvas'); src.width = 1500; src.height = 1000; src.getContext('2d').fillRect(0, 0, 1500, 1000); document.body.classList.add('has-img'); img = src; img.name = 't';
      S.grain = .05; const before = noiseCache.size; render(document.createElement('canvas'), 1500); const big = noiseCache.size; render(document.createElement('canvas'), 400); return { before, big, small: noiseCache.size }; });
    ok(r.big === r.before && r.small === r.before + 1, `${tag}: grain table only for preview sizes (cache ${r.before} -> ${r.big} after a 1.5 MP frame -> ${r.small} after a 0.4 MP one)`);
    await gc.close(); }
  // empty state and the upload cap: tools stay hidden until a picture is loaded; a big photo is scaled to <= 2400 px on its long side
  { const ec = await b.newContext(); const ep = await ec.newPage(); const eerrs = []; ep.on('pageerror', e => eerrs.push(e.message));
    await ep.goto(pathToFileURL(join(root, file)).href); await ep.waitForTimeout(100);
    const hidden = await ep.evaluate(() => ['save', 'hold', 'copy', 'reset', 'preset', 'bigknob', 'rowS', 'rowT'].filter(id => document.getElementById(id).offsetParent !== null));
    ok(hidden.length === 0, `${tag}: before a picture is loaded these are hidden: save, show original, copy, reset, presets, dials, templates ${hidden.length ? '(still visible: ' + hidden.join(',') + ')' : ''}`);
    ok(await ep.evaluate(() => getComputedStyle(document.getElementById('empty')).borderStyle) === 'dashed', `${tag}: the empty-state box is styled (dashed border)`);
    ok(await ep.evaluate(() => document.getElementById('upload').offsetParent !== null && document.getElementById('empty').offsetParent !== null), `${tag}: the upload button and the 'upload an image to start' prompt are shown`);
    const r = await ep.evaluate(async () => {
      const mk = (w, h, name) => new Promise(res => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#c63'; g.fillRect(0, 0, w, h); g.fillStyle = '#36c'; g.fillRect(w / 4, h / 4, w / 2, h / 2); c.toBlob(bl => res(new File([bl], name, { type: 'image/png' }))); });
      const wait = ms => new Promise(res => setTimeout(res, ms));
      load(await mk(4000, 3000, 'big.png')); await wait(800);
      const big = { w: img.width, h: img.height, info: document.getElementById('info').textContent, shown: document.getElementById('save').offsetParent !== null };
      load(await mk(600, 400, 'small.png')); await wait(500);
      return { big, small: { w: img.width, h: img.height, info: document.getElementById('info').textContent } };
    });
    ok(r.big.w === 2400 && r.big.h === 1800, `${tag}: a 4000x3000 upload becomes ${r.big.w}x${r.big.h}`);
    ok(/2400/.test(r.big.info) && /4000/.test(r.big.info), `${tag}: the status line says it was resized (${r.big.info})`);
    ok(r.big.shown, `${tag}: the tools appear once a picture is loaded`);
    ok(r.small.w === 600 && r.small.h === 400, `${tag}: a small upload keeps its size (${r.small.w}x${r.small.h}, ${r.small.info})`);
    ok(eerrs.length === 0, `${tag}: loading pictures has no page errors ${eerrs.join(';')}`);
    await ec.close(); }
  // locks: a locked dial or slider survives scramble, undo, presets, templates and reset, and cannot be dragged or typed over
  { const lc2 = await b.newContext(); const lp2 = await lc2.newPage(); const lerrs = []; lp2.on('pageerror', e => lerrs.push(e.message));
    await lp2.goto(pathToFileURL(join(root, file)).href); await lp2.waitForTimeout(100);
    const r = await lp2.evaluate(async () => {
      document.body.classList.add('has-img'); const out = {};
      S.split = 5; S.stripe = 9; syncUI();
      toggleLock('split'); toggleLock('stripe'); toggleLock('intensity'); S.intensity = 55; syncUI();
      for (let i = 0; i < 6; i++) scramble(false);
      out.afterScramble = [S.split, S.stripe, S.intensity];
      LKEL.split.focus(); LKEL.split.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      out.afterKey = S.split;
      const pre = document.getElementById('preset'); pre.value = 'p:logo (max)'; pre.dispatchEvent(new Event('change'));
      out.afterPreset = [S.split, S.stripe];
      document.getElementById('reset').click();
      out.afterReset = [S.split, S.stripe, S.intensity];
      out.sliderDisabled = LKEL.stripe.querySelector('input[type=range]').disabled; out.knobAria = LKEL.split.getAttribute('aria-disabled'); out.pressed = LKB.split.getAttribute('aria-pressed');
      toggleLock('split'); toggleLock('stripe'); toggleLock('intensity'); document.getElementById('reset').click();
      out.afterUnlockReset = [S.split, S.stripe, S.intensity]; out.unlockedAria = LKEL.split.getAttribute('aria-disabled');
      return out; });
    ok(r.afterScramble.join() === '5,9,55', `${tag}: locked dials and sliders survive six scrambles (${r.afterScramble})`);
    ok(r.afterKey === 5, `${tag}: a locked dial ignores the keyboard (${r.afterKey})`);
    ok(r.afterPreset.join() === '5,9', `${tag}: presets leave locked controls alone (${r.afterPreset})`);
    ok(r.afterReset.join() === '5,9,55', `${tag}: reset leaves locked controls alone (${r.afterReset})`);
    ok(r.sliderDisabled === true && r.knobAria === 'true' && r.pressed === 'true', `${tag}: locked controls are disabled and announced (aria-pressed ${r.pressed}, aria-disabled ${r.knobAria})`);
    ok(r.afterUnlockReset.join() === '3,5.75,75' && r.unlockedAria === 'false', `${tag}: unlocking lets reset change them again (${r.afterUnlockReset})`);
    ok(lerrs.length === 0, `${tag}: locks have no page errors ${lerrs.join(';')}`);
    await lc2.close(); }
  // crop & zoom: upload shows the crop dialog, a shape + zoom + pan change the picture the filter gets, and it can be redone after upload
  { const kc = await b.newContext(); const kp = await kc.newPage(); const kerrs = []; kp.on('pageerror', e => kerrs.push(e.message));
    await kp.goto(pathToFileURL(join(root, file)).href); await kp.waitForTimeout(100);
    await kp.setInputFiles('#file', { name: 'wide.png', mimeType: 'image/png', buffer: tinyPng(400, 200) });
    await kp.waitForFunction(() => !document.getElementById('cwrap').hidden, null, { timeout: 4000 });
    await kp.click('#casp button[data-a="1:1"]');
    await kp.evaluate(() => { const z = document.getElementById('czoom'); z.value = 2; z.dispatchEvent(new Event('input')); });
    const box = await kp.evaluate(() => { const r = document.getElementById('cc').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await kp.mouse.move(box[0], box[1]); await kp.mouse.down(); await kp.mouse.move(box[0] - 30, box[1], { steps: 4 }); await kp.mouse.up();
    const moved = await kp.evaluate(() => cropSt.cx);
    await kp.click('#mok'); await kp.waitForFunction(() => document.getElementById('modal').hidden);
    const r1 = await kp.evaluate(() => ({ w: img.width, h: img.height, orig: origSrc.width + 'x' + origSrc.height, st: cropState.aspect + '@' + cropState.zoom, save: document.getElementById('save').offsetParent !== null }));
    ok(r1.w === r1.h && r1.w === 100 && r1.orig === '400x200', `${tag}: a 1:1 crop at zoom 2 of a 400x200 picture is 100x100 (got ${r1.w}x${r1.h}; original kept ${r1.orig})`);
    ok(moved > 0.5, `${tag}: dragging the picture moves the window (centre x ${moved.toFixed(2)})`);
    await kp.click('#cropbtn'); await kp.waitForSelector('#modal:not([hidden])');
    const again = await kp.evaluate(() => ({ aspect: cropSt.aspect, zoom: cropSt.zoom }));
    ok(again.aspect === '1:1' && Math.abs(again.zoom - 2) < .01, `${tag}: "crop & zoom" after upload reopens with the current window (${again.aspect} @ ${again.zoom})`);
    await kp.click('#casp button[data-a="orig"]'); await kp.evaluate(() => { const z = document.getElementById('czoom'); z.value = 1; z.dispatchEvent(new Event('input')); }); await kp.click('#mok');
    const r2 = await kp.evaluate(() => ({ w: img.width, h: img.height }));
    ok(r2.w === 400 && r2.h === 200, `${tag}: re-cropping back to original restores the full picture (${r2.w}x${r2.h})`);
    await kp.click('#cropbtn'); await kp.click('#mno'); ok((await kp.evaluate(() => img.width)) === 400, `${tag}: cancelling the crop keeps the picture`);
    // rebbe 0.10.0 musts: (1) a picture dropped during an edit, then Cancel, must not release the live picture; (2) Tab reaches the crop canvas
    await kp.evaluate(() => { const c = document.createElement('canvas'); c.width = 3000; c.height = 2000; c.getContext('2d').fillRect(0, 0, 3000, 2000); return new Promise(res => c.toBlob(bl => { window.__big = new File([bl], 'big.png', { type: 'image/png' }); res(); })); });
    await kp.click('#cropbtn'); await kp.waitForSelector('#modal:not([hidden])');
    await kp.evaluate(() => askLoad(window.__big)); await kp.click('#mno'); await kp.waitForTimeout(300);
    const live = await kp.evaluate(() => ({ w: img.width, h: img.height, ow: origSrc.width }));
    ok(live.w > 0 && live.h > 0 && live.ow > 0, `${tag}: drop during an edit then Cancel keeps the live picture (${live.w}x${live.h})`);
    await kp.click('#cropbtn'); await kp.waitForSelector('#modal:not([hidden])');
    const seen = []; for (let i = 0; i < 12; i++) { await kp.keyboard.press('Tab'); seen.push(await kp.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.tagName))); }
    ok(seen.includes('cc'), `${tag}: Tab reaches the crop canvas (${[...new Set(seen)].join(',')})`);
    await kp.keyboard.press('Escape');
    ok(kerrs.length === 0, `${tag}: crop flow has no page errors ${kerrs.join(';')}`);
    await kc.close(); }
  // the real upload flow end to end: file input -> 'use this image?' dialog -> use -> tools appear; a slower older load never wins
  { const fc = await b.newContext(); const fp = await fc.newPage(); const ferrs = []; fp.on('pageerror', e => ferrs.push(e.message));
    await fp.goto(pathToFileURL(join(root, file)).href); await fp.waitForTimeout(100);
    await fp.setInputFiles('#file', { name: 'a.png', mimeType: 'image/png', buffer: tinyPng(32, 24) });
    await fp.waitForSelector('#modal:not([hidden])', { timeout: 3000 }); await fp.click('#mok'); await fp.waitForFunction(() => document.body.classList.contains('has-img') && img && img.width === 32, null, { timeout: 3000 }).catch(() => {});
    const r = await fp.evaluate(() => ({ has: document.body.classList.contains('has-img'), w: img && img.width, save: document.getElementById('save').offsetParent !== null }));
    ok(r.has && r.w === 32 && r.save, `${tag}: file input -> dialog -> Use this image -> tools appear (${r.w}px wide)`);
    const race = await fp.evaluate(async () => { const mk = (w, h) => new Promise(res => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.toBlob(bl => res(new File([bl], w + '.png', { type: 'image/png' }))); });
      const real = createImageBitmap; createImageBitmap = (f, o) => new Promise(res => setTimeout(() => res(real(f, o)), 400));      // the big one decodes slowly
      load(await mk(3000, 2000)); await new Promise(r => setTimeout(r, 50)); load(await mk(500, 300)); await new Promise(r => setTimeout(r, 900)); createImageBitmap = real; return img.width; });
    ok(race === 500, `${tag}: a slow older load does not overwrite a newer one (final picture ${race}px wide)`);
    const race2 = await fp.evaluate(async () => { const mk = (w, h) => new Promise(res => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.toBlob(bl => res(new File([bl], w + '.png', { type: 'image/png' }))); });
      const a = await mk(900, 700), b2 = await mk(300, 200); load(a); load(b2); await new Promise(r => setTimeout(r, 700)); return img.width; });
    ok(race2 === 300, `${tag}: two quick small loads end on the newer one (${race2}px wide)`);
    ok(ferrs.length === 0, `${tag}: upload flow has no page errors ${ferrs.join(';')}`);
    await fc.close(); }
  // smooth dials: while things change the picture is computed small and scaled up, then one full frame 330 ms after the last change
  { const pc = await b.newContext(); const pp = await pc.newPage(); await pp.goto(pathToFileURL(join(root, file)).href); await pp.waitForTimeout(100);
    const r = await pp.evaluate(async () => {
      const src = document.createElement('canvas'); src.width = 1000; src.height = 1500; const g = src.getContext('2d'); g.fillStyle = '#336'; g.fillRect(0, 0, 1000, 1500); g.fillStyle = '#fc6'; g.fillRect(200, 300, 400, 300);
      document.body.classList.add('has-img'); img = src; img.name = 't';
      const calls = []; const r0 = render; render = (c, W) => { calls.push(W); return r0(c, W); };
      const time = (W) => { const a = performance.now(); r0(document.createElement('canvas'), W); return performance.now() - a; };
      time(800); time(280); const full = time(800), low = time(280);
      S.stripeAmt = .5; schedule(); S.stripeAmt = .6; schedule();                       // two quick changes: one small frame (rAF coalesces)
      await new Promise(res => setTimeout(res, 120)); const early = calls.slice();
      await new Promise(res => setTimeout(res, 500)); render = r0;
      return { early, all: calls, canvasW: document.getElementById('c').width, ratio: full / Math.max(low, .01) };
    });
    ok(r.early.length >= 1 && r.early.every(w => w === 280), `${tag}: while adjusting, frames are computed small (${r.early.join(',')})`);
    ok(r.all[r.all.length - 1] === 800 && r.canvasW === 800, `${tag}: a full-size frame replaces it when you stop (canvas ${r.canvasW}px)`);
    ok(r.ratio > 3, `${tag}: a small frame costs under a third of a full one (x${r.ratio.toFixed(1)} faster)`);
    await pc.close(); }
  // saving on a phone: iPhone uses the share sheet (named file, its Save Image puts it in Photos); Android Chrome downloads normally
  // (right name, Downloads folder, shows in Gallery/Photos); an in-app browser without sharing gets a touch-and-hold picture;
  // if the share sheet refuses (the tap's gesture expired while encoding), the same dialog offers a Share button (a fresh tap).
  const L = lang === 'en' ? en : es;
  const UA = { iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
               android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
               inapp: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0' };
  for (const mode of ['iphone', 'android', 'inapp', 'retry']) {
    const ua = UA[mode] || UA.iphone, platform = mode === 'android' ? 'Linux armv8l' : 'iPhone';
    const mc = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, acceptDownloads: true, userAgent: ua }); const mp = await mc.newPage(); const merrs = []; mp.on('pageerror', e => merrs.push(e.message));
    await mp.addInitScript(([m, plat]) => { window.__shared = []; Object.defineProperty(navigator, 'platform', { get: () => plat, configurable: true });
      if (m === 'inapp') { Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); }
      else { let n = 0; navigator.canShare = d => !!(d && d.files && d.files.length);
        navigator.share = async d => { if (m === 'retry' && n++ === 0) throw new DOMException('gesture expired', 'NotAllowedError'); window.__shared.push(d.files[0].name + ':' + d.files[0].type + ':' + d.files[0].size); }; } }, [mode, platform]);
    await mp.goto(pathToFileURL(join(root, file)).href); await mp.waitForTimeout(100);
    await mp.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; c.getContext('2d').fillRect(0, 0, 600, 400); document.body.classList.add('has-img'); img = c; img.name = 'photo.jpg'; });
    const open = await mp.evaluate(() => { document.getElementById('save').click(); const ok = document.getElementById('sok'); return { info: document.getElementById('sinfo').textContent, focus: document.activeElement.id, busy: document.getElementById('smodal').classList.contains('busy'), okOff: ok.disabled, okText: ok.textContent }; });
    const size = L.full_size.replace('{w}', 600).replace('{h}', 400);
    if (mode === 'iphone') {
      ok(open.info === L.preparing_note, `${tag}: while the image is prepared the dialog says "${open.info}"`);
      ok(open.focus !== 'sname', `${tag}: on a phone the name field is not focused on open (no keyboard while preparing; focus on #${open.focus})`);
    }
    ok(open.busy && open.okOff && open.okText === L.preparing, `${tag}: while preparing, the dialog is visibly busy (Save disabled and reads "${open.okText}")`);
    ok(open.info === L.preparing_note, `${tag}: the busy line explains the wait ("${open.info}")`);
    const back = await mp.waitForFunction(s => document.getElementById('sinfo').textContent === s, size, { timeout: 3000 }).then(() => true, () => false);
    ok(back, `${tag}: then the size line comes back ("${size}")`);
    const idle = await mp.evaluate(() => ({ busy: document.getElementById('smodal').classList.contains('busy'), off: document.getElementById('sok').disabled, text: document.getElementById('sok').textContent }));
    ok(!idle.busy && !idle.off && idle.text === L.save_ok, `${tag}: when ready, Save is enabled and reads "${idle.text}"`);
    const st = await mp.evaluate(() => ({ opts: [...document.querySelectorAll('#fmt option')].filter(o => !o.hidden && !o.disabled).map(o => o.value).join(), hint: document.getElementById('shint').hidden ? '' : document.getElementById('shint').textContent }));
    if (mode === 'iphone') { ok(st.opts === 'png,jpeg', `${tag}: on a phone the format list is PNG and JPEG only (${st.opts})`); ok(st.hint === L.photos_hint_ios, `${tag}: iPhone hint says to choose Save Image`); }
    if (mode === 'android') ok(st.hint === L.photos_hint_android, `${tag}: Android hint says Downloads, Gallery/Photos`);
    if (mode === 'inapp') ok(st.hint === L.inapp_hint, `${tag}: in-app hint says to open the page in Safari or Chrome`);
    await mp.fill('#sname', 'my pic');
    if (mode === 'android') {
      const dl = mp.waitForEvent('download', { timeout: 3000 }).catch(() => null); await mp.click('#sok'); const d = await dl; await mp.waitForTimeout(100);
      const sh = await mp.evaluate(() => window.__shared.length);
      ok(d && d.suggestedFilename() === 'my pic.png' && sh === 0, `${tag}: Android Chrome downloads the named file and does not open the share sheet (${d && d.suggestedFilename()}, shared ${sh})`);
    } else { await mp.click('#sok'); await mp.waitForTimeout(700); }
    if (mode === 'iphone') { const r = await mp.evaluate(() => ({ sh: window.__shared, info: document.getElementById('info').textContent }));
      ok(r.sh.length === 1 && /^my pic\.png:image\/png:\d+$/.test(r.sh[0]) && r.info === L.shared, `${tag}: iPhone Save opens the share sheet with the named file (${r.sh[0]}; "${r.info}")`); }
    if (mode === 'inapp') {
      const vis = await mp.evaluate(() => !document.getElementById('rmodal').hidden && document.getElementById('rimg').src.startsWith('blob:') && document.getElementById('rdl').download);
      ok(vis === 'my pic.png', `${tag}: without sharing, a touch-and-hold picture dialog opens (${vis})`);
      ok(await mp.evaluate(() => document.getElementById('rshare').hidden), `${tag}: no Share button where sharing is unavailable`);
      const tabs = []; for (let i = 0; i < 2; i++) { await mp.keyboard.press('Tab'); tabs.push(await mp.evaluate(() => document.activeElement.id)); }
      ok(tabs.join() === 'rdl,rclose', `${tag}: Tab inside the picture dialog reaches the download link and wraps (${tabs.join()})`);
    }
    if (mode === 'retry') {
      const r0 = await mp.evaluate(() => ({ open: !document.getElementById('rmodal').hidden, share: !document.getElementById('rshare').hidden }));
      ok(r0.open && r0.share, `${tag}: when the share sheet refuses, the picture dialog offers a Share button (open ${r0.open}, share ${r0.share})`);
      await mp.click('#rshare'); await mp.waitForTimeout(200);
      const r = await mp.evaluate(() => ({ sh: window.__shared, open: !document.getElementById('rmodal').hidden, info: document.getElementById('info').textContent }));
      ok(r.sh.length === 1 && r.sh[0].startsWith('my pic.png:image/png:') && !r.open && r.info === L.shared, `${tag}: its Share button shares the named file again and closes (${r.sh[0]})`);
    }
    ok(merrs.length === 0, `${tag}: phone save (${mode}) has no page errors ${merrs.join(';')}`);
    await mc.close();
  }
  // a transparent picture saved as JPEG at intensity 0 is white where it was transparent, not black
  { const jc = await b.newContext(); const jp = await jc.newPage(); await jp.goto(pathToFileURL(join(root, file)).href); await jp.waitForTimeout(100);
    const px = await jp.evaluate(async () => { const c = document.createElement('canvas'); c.width = 40; c.height = 20; c.getContext('2d').fillStyle = '#00f'; c.getContext('2d').fillRect(0, 0, 20, 20); document.body.classList.add('has-img'); img = c; img.name = 't'; S.intensity = 0;
      const { blob } = await encodeSave('jpeg'); const bm = await createImageBitmap(blob); const k = document.createElement('canvas'); k.width = 40; k.height = 20; const x = k.getContext('2d'); x.drawImage(bm, 0, 0);
      return [...x.getImageData(30, 10, 1, 1).data]; });
    ok(px[0] > 240 && px[1] > 240 && px[2] > 240, `${tag}: transparent parts of a JPEG save are white (${px.slice(0, 3).join(',')})`);
    const stale = await jp.evaluate(async () => { document.getElementById('save').click(); document.getElementById('smodal').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(r => setTimeout(r, 300)); return prepared === null; });
    ok(stale, `${tag}: Escape right after opening the save dialog leaves nothing prepared`);
    await jc.close(); }
  // translation note: exactly one on every Spanish page (the club gate's rule), none on the English pages
  const notes = html.match(/<p class="tr-note">[^<]*<\/p>/g) || [];
  const want = lang === 'es' ? `<p class="tr-note">${es._translation === 'human' ? es._tr_note_human : es._tr_note_claude}</p>` : null;
  ok(lang === 'es' ? notes.length === 1 && notes[0] === want : notes.length === 0, `${tag}: translation note ${lang === 'es' ? 'present once, exact text' : 'absent'}`);
  // real touch gestures on a phone: a swipe over a dial's label scrolls the page, a swipe on the dial graphic does not
  { const tc = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const tp = await tc.newPage();
    await tp.goto(pathToFileURL(join(root, file)).href); await tp.waitForTimeout(100);
    await tp.evaluate(() => { document.body.classList.add('has-img'); document.querySelectorAll('#right details').forEach(d => d.open = true); });
    const cdp = await tc.newCDPSession(tp);
    const where = async sel => tp.evaluate(s => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
    const swipe = async ([x, y]) => { const y0 = await tp.evaluate(() => scrollY); await cdp.send('Input.synthesizeScrollGesture', { x, y, yDistance: -150, gestureSourceType: 'touch', speed: 600 }); await tp.waitForTimeout(300); return (await tp.evaluate(() => scrollY)) - y0; };
    const onLabel = await swipe(await where('#knobs .knob .nm'));
    ok(onLabel > 40, `${tag}: touch swipe over a dial's label scrolls the page (${onLabel}px)`);
    const onDial = await swipe(await where('#knobs .knob svg'));
    ok(Math.abs(onDial) < 5, `${tag}: touch swipe on the dial graphic does not scroll (${onDial}px)`);
    await tc.close(); }
  // a landscape phone (740x360): the upload dialog's buttons must be on screen when it opens (rebbe pass 3 should)
  { const lc = await b.newContext({ viewport: { width: 740, height: 360 } }); const lp = await lc.newPage();
    await lp.goto(pathToFileURL(join(root, file)).href); await lp.waitForTimeout(100);
    const r = await lp.evaluate(async () => { const c = document.createElement('canvas'); c.width = 400; c.height = 600; c.getContext('2d').fillRect(0, 0, 400, 600);
      cropSrc = c; cropSt = cropDefault(); openCropDialog(T.crop_title); showCrop();
      const ok = document.getElementById('mok').getBoundingClientRect(); return { bottom: ok.bottom, vh: innerHeight }; });
    ok(r.bottom <= r.vh, `${tag}: upload dialog buttons are on screen on a 740x360 landscape phone (bottom ${Math.round(r.bottom)} <= ${r.vh})`);
    await lc.close(); }
  // layout: phone widths must not overflow or clip (the club's ship-check a11y pass), and the apps menu shares the nav baseline
  for (const [w, h] of [[360, 740], [390, 844], [1280, 800]]) {
    const c2 = await b.newContext({ viewport: { width: w, height: h } }); const q = await c2.newPage();
    await q.goto(pathToFileURL(join(root, file)).href); await q.waitForTimeout(100);
    const r = await q.evaluate(() => {
      const vw = innerWidth, wide = [...document.querySelectorAll('body *')].filter(e => { const s = getComputedStyle(e); if (s.position === 'fixed' || s.display === 'none' || s.visibility === 'hidden') return false;
        const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > vw + 1 || b.left < -1) && !e.closest('[hidden]'); }).map(e => (e.id || e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().right));
      const link = document.querySelector('.top nav a'), sum = document.querySelector('.top summary');
      return { over: document.documentElement.scrollWidth - vw, wide: wide.slice(0, 5), mainW: document.getElementById('main').getBoundingClientRect().width,
               dy: link && sum ? Math.abs(link.getBoundingClientRect().top - sum.getBoundingClientRect().top) : 0 };
    });
    ok(r.over <= 0 && r.wide.length === 0, `${tag} @${w}: no horizontal overflow ${r.over > 0 ? '(+' + r.over + 'px) ' : ''}${r.wide.join(' ')}`);
    ok(w >= 760 || r.mainW >= w - 40, `${tag} @${w}: the picture column is full width (${Math.round(r.mainW)}px)`);
    if (variant === 'club') ok(r.dy <= 3, `${tag} @${w}: apps menu on the same line as home (${r.dy.toFixed(1)}px off)`);
    await c2.close();
  }
  // touch: on a phone a swipe over the dial grid must scroll the page; only the dial graphic itself captures the drag
  { const c3 = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const q = await c3.newPage();
    await q.goto(pathToFileURL(join(root, file)).href); await q.waitForTimeout(100);
    const t = await q.evaluate(() => { document.querySelectorAll('details:has(#knobs), details:has(#mknobs)').forEach(d => d.open = true);
      const k = document.querySelector('#knobs .knob'), s = k && k.querySelector('svg');
      return { open: document.querySelector('details:has(#knobs)').open && document.querySelector('details:has(#mknobs)').open,
               knob: k ? getComputedStyle(k).touchAction : 'missing', svg: s ? getComputedStyle(s).touchAction : 'missing',
               all: [...document.querySelectorAll('.knob')].every(e => getComputedStyle(e).touchAction !== 'none' && getComputedStyle(e.querySelector('svg')).touchAction === 'none') }; });
    ok(t.open && t.knob !== 'none' && t.svg === 'none' && t.all, `${tag} @390: dial cells let touch scroll (knob ${t.knob}), the dial graphic captures it (svg ${t.svg})`);
    await c3.close(); }
  // short screens: the upload dialog (with a picture) fits a landscape phone and scrolls inside instead of being cut off
  { const c4 = await b.newContext({ viewport: { width: 800, height: 360 } }); const q = await c4.newPage();
    await q.goto(pathToFileURL(join(root, file)).href); await q.waitForTimeout(100);
    await q.setInputFiles('#file', { name: 'tall.png', mimeType: 'image/png', buffer: PNG1 });
    await q.waitForFunction(() => !document.getElementById('modal').hidden && !document.getElementById('cwrap').hidden);
    const d = await q.evaluate(() => { const c = document.querySelector('#modal .card'); return { h: c.getBoundingClientRect().height, max: innerHeight * 0.9, ok: document.getElementById('mok').getBoundingClientRect().bottom, vh: innerHeight }; });
    ok(d.h <= d.max + 1 && d.ok <= d.vh, `${tag} @800x360: the crop dialog fits (${Math.round(d.h)}px <= ${Math.round(d.max)}px) with its buttons on screen`);
    await c4.close(); }
}
await b.close(); process.exit(bad ? 1 : 0);

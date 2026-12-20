// App behavior checks (dev-only, like parity.mjs): blocked storage, template import validation, the save pixel budget,
// save errors shown, dialog focus, keyboard hold, the copy fallback. Usage: PLAYWRIGHT=... [CHROME=...] node test/app.mjs
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const html = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'docs/index.html'), pw = process.env.PLAYWRIGHT;
if (!pw) { console.log('FAIL app: set PLAYWRIGHT=/path/to/node_modules/playwright-core, e.g. in .release/env'); process.exit(1); }
const { chromium } = await import(pathToFileURL(join(pw, 'index.mjs')).href).catch(() => import(pathToFileURL(join(pw, 'index.js')).href));
const b = await chromium.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) bad++; };
// 1) storage blocked
{ const ctx = await b.newContext(); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { Storage.prototype.getItem = () => { throw new DOMException('no', 'SecurityError'); }; Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  p.on('dialog', d => d.accept('mine'));
  await p.goto(pathToFileURL(html).href); await p.evaluate(() => document.body.classList.add('has-img')); await p.click('#tsave');
  ok(errs.length === 0, 'storage blocked: page loads without errors ' + errs.join(';'));
  ok((await p.textContent('#info')).includes("couldn't save"), 'storage blocked: save template says so');
  await ctx.close(); }
// 2) normal page
const ctx = await b.newContext({ acceptDownloads: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(pathToFileURL(html).href);
// import validation
await p.setInputFiles('#tfile', { name: 't.json', mimeType: 'application/json', buffer: Buffer.from('{"good":{"stripeAmt":5,"intensity":50,"evil":"x"},"junk":"str","__proto__":{"seed":3},"empty":{}}') });
await p.waitForTimeout(200);
const info = await p.textContent('#info'); ok(/imported 2 template\(s\), skipped 2/.test(info), 'import: ' + info);
const raw = await p.evaluate(() => localStorage.getItem('brcMoireTemplates')); const stored = JSON.parse(raw); 
ok(stored.good.stripeAmt === 1 && !('evil' in stored.good) && Object.hasOwn(stored, '__proto__') && raw.includes('"__proto__":{"seed":3}'), 'import: clamped, unknown keys dropped, __proto__ is a plain name ' + JSON.stringify(stored));
await p.setInputFiles('#tfile', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('[1,2]') }); await p.waitForTimeout(200);
ok((await p.textContent('#info')).includes('no templates'), 'import array: ' + await p.textContent('#info'));
// saveWidth budget
const sw = await p.evaluate(() => { document.body.classList.add('has-img'); img = { width: 8000, height: 6000 }; const W = saveWidth(); return [W, W * Math.round(6000 * W / 8000)]; });
ok(sw[1] <= 4096 * 4096 && sw[1] > 4096 * 4096 * 0.99, 'pixel budget 8000x6000 -> ' + sw.join(' px, area '));
const sw2 = await p.evaluate(() => { document.body.classList.add('has-img'); img = { width: 1179, height: 1571 }; return saveWidth(); }); ok(sw2 === 1179, 'small image keeps full width');
// real image + save as qoi
await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#48c'; x.fillRect(0, 0, 300, 200);
  const im = new Image(); await new Promise(r => { im.onload = r; im.src = c.toDataURL(); }); im.name = 'test.png'; document.body.classList.add('has-img'); img = im; schedule(); });
await p.evaluate(() => { window.showSaveFilePicker = undefined; });  // force the download path
await p.click('#save'); ok(!(await p.isHidden('#smodal')), 'save dialog opens');
// tab trap
for (let i = 0; i < 6; i++) await p.keyboard.press('Tab');
ok(await p.evaluate(() => $('smodal').contains(document.activeElement)), 'tab stays in save dialog');
await p.selectOption('#fmt', 'qoi');
const dl = p.waitForEvent('download'); await p.click('#sok'); const d = await dl;
ok(d.suggestedFilename() === 'test-moire.qoi', 'qoi download ' + d.suggestedFilename());
await p.waitForTimeout(200); ok((await p.textContent('#info')).startsWith('saved'), 'save info: ' + await p.textContent('#info'));
// save error path: toBlob returns null
await p.evaluate(() => { HTMLCanvasElement.prototype.toBlob = function (cb) { cb(null); }; });
await p.click('#save'); await p.selectOption('#fmt', 'png'); await p.click('#sok'); await p.waitForTimeout(200);
ok((await p.textContent('#info')).startsWith("couldn't save"), 'save error shown: ' + await p.textContent('#info'));
// show original is a toggle button: the label stays fixed, aria-pressed carries the state; works from the keyboard
await p.focus('#hold'); await p.keyboard.press(' ');
ok(await p.evaluate(() => hold) && (await p.getAttribute('#hold', 'aria-pressed')) === 'true' && (await p.textContent('#hold')) === 'show original', 'toggle original: on (label unchanged)');
await p.keyboard.press('Enter');
ok(!(await p.evaluate(() => hold)) && (await p.getAttribute('#hold', 'aria-pressed')) === 'false' && (await p.textContent('#hold')) === 'show original', 'toggle original: off');
// copy fallback includes --width
await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
let shown = ''; p.once('dialog', dd => { shown = dd.defaultValue(); dd.dismiss(); }); await p.click('#copy'); await p.waitForTimeout(200);
ok(shown.includes('--width 300 '), 'copy fallback prompt has --width: ' + shown.slice(0, 60));
ok(errs.length === 0, 'no page errors ' + errs.join(';'));
await b.close(); process.exit(bad ? 1 : 0);

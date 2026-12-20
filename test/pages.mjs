// SPDX-License-Identifier: AGPL-3.0-or-later
// Page checks (dev-only): the four generated pages (club en/es, mirror en/es) load clean, both languages are real peers
// (no leftover placeholders, no English UI text on the Spanish pages, the exact markup the club site's gate expects).
// Usage: PLAYWRIGHT=/path/to/playwright-core [CHROME=...] node test/pages.mjs
import { readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), pw = process.env.PLAYWRIGHT;
if (!pw) { console.log('FAIL pages: set PLAYWRIGHT=/path/to/node_modules/playwright-core, e.g. in .release/env'); process.exit(1); }
const { chromium } = await import(pathToFileURL(join(pw, 'index.mjs')).href).catch(() => import(pathToFileURL(join(pw, 'index.js')).href));
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) bad++; };
const PAGES = [['dist/en/filter/index.html', 'en', 'club'], ['dist/es/filter/index.html', 'es', 'club'], ['docs/index.html', 'en', 'mirror'], ['docs/es/index.html', 'es', 'mirror']];
const en = JSON.parse(readFileSync(join(root, 'src/i18n/en.json'), 'utf8')), es = JSON.parse(readFileSync(join(root, 'src/i18n/es.json'), 'utf8'));
const version = readFileSync(join(root, 'VERSION'), 'utf8').trim();
// strings that must differ between the languages (a copy-paste English string left in es.json would pass the key check)
const SAME_OK = new Set(['save_ok_none', 'f_png', 'f_webp', 'f_qoi', 'f_ff', 'f_ppm', 'd_seed', 'd_blur_none']);
const same = Object.keys(en).filter(k => !k.startsWith('_') && en[k] === es[k] && !SAME_OK.has(k) && /[a-z]{4}/i.test(en[k]));
ok(same.length === 0, 'es.json: every string is translated' + (same.length ? ' (still English: ' + same.join(', ') + ')' : ''));
const b = await chromium.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const [file, lang, variant] of PAGES) {
  const html = readFileSync(join(root, file), 'utf8'), tag = `${variant} ${lang}`;
  ok(!/\{\{|\}\}/.test(html.replace(/\$\{[^}]*\}/g, '')) || !/\{\{\w+\}\}/.test(html), `${tag}: no leftover {{placeholders}}`);
  ok(html.includes(`<html lang="${lang}">`), `${tag}: <html lang="${lang}">`);
  ok(html.includes(`<title>robo-filter ${version}</title>`) && html.includes(`<small>${version}</small>`), `${tag}: version ${version} in title and header`);
  ok(html.includes('content="noindex"'), `${tag}: noindex`);
  ok(html.includes(`/tree/v${version}">`), `${tag}: footer source link points at the v${version} tag`);
  if (lang === 'es') ok(!html.includes('>upload image<') && !html.includes('>Cancel<') && !html.includes('hold to see'), `${tag}: no English UI text`);
  if (variant === 'club') {
    const own = `https://bushwickrobot.club/${lang}/filter/`;
    ok(html.includes(`<link rel="canonical" href="${own}">`), `${tag}: canonical is its own URL`);
    ok(['en', 'es'].every(l => html.includes(`<link rel="alternate" hreflang="${l}" href="https://bushwickrobot.club/${l}/filter/">`)) &&
       html.includes('<link rel="alternate" hreflang="x-default" href="https://bushwickrobot.club/">'), `${tag}: hreflang en, es, x-default`);
    const langNav = lang === 'en'
      ? '<nav class="lang" aria-label="language"><b aria-current="true">en</b> &middot; <a href="/es/filter/" hreflang="es" lang="es" aria-label="es, Español">es</a></nav>'
      : '<nav class="lang" aria-label="idioma"><a href="/en/filter/" hreflang="en" lang="en" aria-label="en, English">en</a> &middot; <b aria-current="true">es</b></nav>';
    ok(html.includes(langNav), `${tag}: lang toggle markup exactly as the club gate expects`);
    ok(html.includes('<details class="apps"><summary>apps</summary>'), `${tag}: apps dropdown inside the site nav`);
  }
  const ctx = await b.newContext(); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(pathToFileURL(join(root, file)).href); await p.waitForTimeout(150);
  ok(errs.length === 0, `${tag}: loads with no page errors ${errs.join(';')}`);
  const names = await p.evaluate(() => [...document.querySelectorAll('button,select,input:not([type=hidden]),summary')].filter(e => e.offsetParent !== null || e.closest('details'))
    .filter(e => !(e.getAttribute('aria-label') || e.textContent.trim() || e.getAttribute('title') || (e.labels && e.labels.length))).map(e => e.id || e.tagName));
  ok(names.length === 0, `${tag}: every visible control has an accessible name ${names.join(',')}`);
  // dialogs open and are in the page's language
  await p.evaluate(() => { img = {width: 10, height: 10, name: 'x.png'}; });
  await p.click('#save'); const dlg = (await p.textContent('#stitle')).trim();
  ok(dlg === (lang === 'en' ? en : es).save_dlg, `${tag}: save dialog title is "${dlg}"`);
  ok(await p.evaluate(() => document.querySelectorAll('#knobs .knob, #mknobs .knob').length) >= 13, `${tag}: dials built`);
  await ctx.close();
}
await b.close(); process.exit(bad ? 1 : 0);

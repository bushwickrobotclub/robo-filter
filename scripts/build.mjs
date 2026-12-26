// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Bushwick Robot Club contributors. See LICENSE.
//
// build.mjs: one template + two language files -> every page we ship. English and Spanish are peers: neither is the default.
//   club pages   dist/en/filter/index.html, dist/es/filter/index.html   (byte-copied into esti-nyc by whoever holds that repo)
//   mirror pages docs/index.html (en), docs/es/index.html (es)          (GitHub Pages: bushwickrobotclub.github.io/robo-filter/)
// Usage: node scripts/build.mjs          write the files
//        node scripts/build.mjs --check  fail if the files on disk differ from a fresh build (check.sh runs this)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const version = readFileSync(join(root, 'VERSION'), 'utf8').trim();
const template = readFileSync(join(root, 'src/template.html'), 'utf8');
const LANGS = ['en', 'es'];
const strings = Object.fromEntries(LANGS.map(l => [l, JSON.parse(readFileSync(join(root, `src/i18n/${l}.json`), 'utf8'))]));
const CLUB = 'https://bushwickrobot.club';
const SOURCE = `https://github.com/bushwickrobotclub/robo-filter/tree/v${version}`;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- club shell: exactly what the club site's gate (esti-nyc scripts/check-bilingual.py) expects ----
const APPS_CSS = `<style>
.apps{position:relative}
div.top{flex-wrap:wrap-reverse;row-gap:.25rem}
.top nav:not(.lang){flex-wrap:wrap;column-gap:clamp(.6rem,3vw,1.25rem);font-size:min(1em,3.6vw)}
.top nav:not(.lang)>a{white-space:nowrap}
.top nav.lang{margin-left:auto}
.apps summary{display:inline-block;white-space:nowrap;padding:.25rem 0;color:#1D52BE;text-decoration:underline;cursor:pointer;list-style:none}
.apps summary::-webkit-details-marker{display:none}
.apps summary::after{content:"\\25BE";display:inline-block;margin-left:.3ch;text-decoration:none}
.apps[open] summary::after{content:"\\25B4"}
.apps .menu{position:absolute;z-index:10;right:0;top:100%;min-width:9rem;margin-top:.25rem;padding:.35rem .75rem;background:#D8E6F8;border:2px solid #1D52BE}
.apps .menu a{display:block;padding:.35rem 0}
@media (prefers-color-scheme:dark){.apps summary{color:#CFE1FF}.apps .menu{background:#3A5078;border-color:#CFE1FF}}
</style>`;
const APPS_SCRIPT = `<script>
document.querySelectorAll("details.apps").forEach(function(d){
d.addEventListener("keydown",function(e){if(e.key==="Escape"&&d.open){d.open=false;d.querySelector("summary").focus()}});
document.addEventListener("click",function(e){if(d.open&&!d.contains(e.target))d.open=false})});
</script>\n`;
const FONTS = `<style>
@font-face{font-family:"Courier Prime";src:url(/fonts/CourierPrime-Regular.ttf) format("truetype");font-weight:400;font-display:swap}
@font-face{font-family:"Courier Prime";src:url(/fonts/CourierPrime-Bold.ttf) format("truetype");font-weight:700;font-display:swap}
</style>`;
// Spanish pages carry a visible translation note (the club gate requires exactly one of the two lines on every /es/ page and none on /en/)
const TR_CSS = `<style>
.tr-note{margin-top:2.5rem;font-size:.85rem;color:#47598A}
@media (prefers-color-scheme:dark){.tr-note{color:#BDD0F0}}
</style>`;
const trNote = l => {
  if (l !== 'es') return '';
  const s = strings.es, kind = s._translation;
  if (kind !== 'claude' && kind !== 'human') throw new Error('es.json _translation must be "claude" or "human"');
  return `<p class="tr-note">${esc(kind === 'human' ? s._tr_note_human : s._tr_note_claude)}</p>`;
};
const ICON = `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Ccircle cx='8' cy='8' r='5' fill='%231D52BE'/%3E%3C/svg%3E">`;
const DESC = { en: 'A small tool that gives photos the look of the Bushwick Robot Club posts. It runs in your browser: nothing you load is uploaded.',
               es: 'Una herramienta pequeña que da a las fotos el aspecto de las publicaciones del Bushwick Robot Club. Funciona en tu navegador: nada de lo que cargues se sube.' };
const FOOT = { en: 'free software. Nothing you load leaves your browser.', es: 'software libre. Nada de lo que cargues sale de tu navegador.' };
const SRC = { en: 'source (AGPL-3.0)', es: 'código fuente (AGPL-3.0)' };

const CLUB_TOP = {
  en: `<div class="top"><nav aria-label="site"><a href="/en/">home</a><a href="/en/manifesto/">manifesto</a><a href="/en/bunny-time/">bunny time</a><details class="apps"><summary>apps</summary><div class="menu"><a href="/en/filter/" aria-current="page">filter</a></div></details></nav><nav class="lang" aria-label="language"><b aria-current="true">en</b> &middot; <a href="/es/filter/" hreflang="es" lang="es" aria-label="es, Español">es</a></nav></div>`,
  es: `<div class="top"><nav aria-label="sitio"><a href="/es/">inicio</a><a href="/es/manifiesto/">manifiesto</a><a href="/es/bunny-time/">bunny time</a><details class="apps"><summary>apps</summary><div class="menu"><a href="/es/filter/" aria-current="page">filtro</a></div></details></nav><nav class="lang" aria-label="idioma"><a href="/en/filter/" hreflang="en" lang="en" aria-label="en, English">en</a> &middot; <b aria-current="true">es</b></nav></div>`,
};
const clubHead = l => `
<meta name="description" content="${esc(DESC[l])}">
<meta name="robots" content="noindex">
<link rel="canonical" href="${CLUB}/${l}/filter/">
<link rel="alternate" hreflang="en" href="${CLUB}/en/filter/">
<link rel="alternate" hreflang="es" href="${CLUB}/es/filter/">
<link rel="alternate" hreflang="x-default" href="${CLUB}/">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#D8E6F8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#3A5078" media="(prefers-color-scheme: dark)">
${ICON}
${APPS_CSS}
${l === 'es' ? TR_CSS : ''}
${FONTS}
`;

// ---- GitHub Pages mirror shell: standalone, links to its own other language, no web fonts (Courier New fallback) ----
const MIRROR_TOP = {
  en: `<div class="top"><nav aria-label="site"><a href="${CLUB}/">bushwick robot club</a></nav><nav class="lang" aria-label="language"><b aria-current="true">en</b> &middot; <a href="es/" hreflang="es" lang="es" aria-label="es, Español">es</a></nav></div>`,
  es: `<div class="top"><nav aria-label="sitio"><a href="${CLUB}/es/">bushwick robot club</a></nav><nav class="lang" aria-label="idioma"><a href="../" hreflang="en" lang="en" aria-label="en, English">en</a> &middot; <b aria-current="true">es</b></nav></div>`,
};
const mirrorHead = l => `
<meta name="description" content="${esc(DESC[l])}">
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
${ICON}
`;

function render(l, variant) {
  const T = strings[l], club = variant === 'club';
  const dict = Object.fromEntries(Object.entries(T).filter(([k]) => !k.startsWith('_')));
  const footer = `<footer><a href="${SOURCE}">${esc(SRC[l])}</a> · ${esc(FOOT[l])}${trNote(l)}</footer>`;
  const vars = { lang: l, version, head_extra: club ? clubHead(l) : mirrorHead(l), top: club ? CLUB_TOP[l] : MIRROR_TOP[l], footer,
    apps_script: club ? APPS_SCRIPT : '',
    // JSON for a <script>: keep "</script>" and "<!--" from ending it early
    T_JSON: JSON.stringify(dict).replace(/</g, '\\u003c') };
  const out = template.replace(/\{\{(\w+)\}\}/g, (m, k) => {
    if (k in vars) return vars[k];
    if (k in dict) return esc(dict[k]);
    throw new Error(`template placeholder {{${k}}} has no value (${l})`);
  });
  for (const k of Object.keys(dict)) if (!template.includes(`{{${k}}}`) && !template.includes(`T.${k}`) && !template.includes(`T['${k}']`))
    console.warn(`note: string "${k}" (${l}) is not used by the template`);
  return out;
}

const OUTPUTS = [
  ['dist/en/filter/index.html', 'en', 'club'], ['dist/es/filter/index.html', 'es', 'club'],
  ['docs/index.html', 'en', 'mirror'], ['docs/es/index.html', 'es', 'mirror'],
];
// both languages must define exactly the same keys, or a page would silently fall back to nothing
const ke = Object.keys(strings.en).filter(k => !k.startsWith('_')).sort(), ks = Object.keys(strings.es).filter(k => !k.startsWith('_')).sort();
const missing = [...ke.filter(k => !ks.includes(k)).map(k => `es missing ${k}`), ...ks.filter(k => !ke.includes(k)).map(k => `en missing ${k}`)];
if (missing.length) { console.error('i18n mismatch:\n  ' + missing.join('\n  ')); process.exit(1); }

const check = process.argv.includes('--check');
let stale = 0;
for (const [file, l, variant] of OUTPUTS) {
  const html = render(l, variant), path = join(root, file);
  if (check) {
    const same = existsSync(path) && readFileSync(path, 'utf8') === html;
    console.log(`${same ? 'ok  ' : 'STALE'} ${file}`); if (!same) stale++;
  } else { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, html); console.log(`wrote ${file} (${html.length} bytes)`); }
}
process.exit(stale ? 1 : 0);

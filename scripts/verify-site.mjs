import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, relative } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
assert(args.every(arg => arg === '--production'), 'Usage: node scripts/verify-site.mjs [--production]');
const production = args.includes('--production');
const dist = resolve(root, production ? 'dist-production' : 'dist');
const html = await readFile(resolve(dist, 'index.html'), 'utf8');
assert.match(html, /<html[^>]*lang="en-CA"/);
assert.match(html, production ? /name="robots"[^>]*content="index, follow"/ : /name="robots"[^>]*content="noindex, nofollow"/);
if (production) {
  assert.doesNotMatch(html, /noindex|127\.0\.0\.1|localhost/);
  assert.match(html, /rel="canonical"[^>]*href="https:\/\/logoslearninglabs\.com\/"/);
  assert.equal((await readFile(resolve(dist, 'CNAME'), 'utf8')).trim(), 'logoslearninglabs.com');
  assert((await stat(resolve(dist, '.nojekyll'))).isFile());
  assert.match(await readFile(resolve(dist, 'sitemap.xml'), 'utf8'), /<loc>https:\/\/logoslearninglabs\.com\/<\/loc>/);
}
assert.equal((html.match(/<h1\b/g) ?? []).length, 1, 'Exactly one primary heading');
assert.match(html, /Logos Learning Labs Inc\./);
assert.match(html, /8171 Ackroyd Road/);
assert.match(html, /Suite 1014/);
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'No duplicate element IDs');
let checked = 0;
for (const [, raw] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
  const url = raw.replaceAll('&amp;', '&');
  if (/^(https?:|mailto:|data:)/.test(url)) continue;
  if (url.startsWith('#')) { assert(ids.includes(url.slice(1)), `Missing anchor ${url}`); continue; }
  const path = resolve(dist, url.replace(/^\//, '').split('?')[0]);
  assert(!relative(dist, path).startsWith('..'), `Path outside output: ${url}`);
  assert((await stat(path)).isFile(), `Missing resource ${url}`);
  checked++;
}
assert.deepEqual((await readdir(resolve(dist, 'vendor/mint-ui/0.6.1'))).sort(), ['components.css', 'mint-ui.js', 'theme.css']);
for (const name of ['.git', '.local', 'docs', 'src', 'package.json', 'AGENTS.md', 'README.md', 'pnpm-lock.yaml']) {
  assert(!(await readdir(dist)).includes(name), `Source-only file leaked: ${name}`);
}
const robots = await readFile(resolve(dist, 'robots.txt'), 'utf8');
if (production) {
  assert.match(robots, /Allow:\s*\//);
  assert.match(robots, /Sitemap: https:\/\/logoslearninglabs\.com\/sitemap\.xml/);
  assert.doesNotMatch(robots, /Disallow:\s*\//);
} else {
  assert.match(robots, /Disallow:\s*\//);
  assert(!(await readdir(dist)).includes('CNAME'), 'Local builds must exclude the publishing domain configuration');
}
for (const screen of ['flags', 'map', 'home', 'shapes', 'study', 'icon']) assert((await stat(resolve(dist, `assets/apps/country-quiz-${screen}.png`))).isFile());
const script = await readFile(resolve(dist, 'scripts/site.js'), 'utf8');
// Mint UI sets transform:none on buttons under reduced motion, which left the skip link visible over the header.
assert.match(await readFile(resolve(dist, 'styles/site.css'), 'utf8'), /@media\(prefers-reduced-motion:reduce\)\{[^\n]*\.mint-app \.skip-link\.mint-button:not\(:focus\)\{transform:translateY\(-160%\)!important\}/, 'Skip link must stay hidden under reduced motion');
for (const [, src] of script.matchAll(/src: '([^']+)'/g)) assert((await stat(resolve(dist, src.replace(/^\//, '')))).isFile(), `Missing preview image ${src}`);
const buttonScreens = [...html.matchAll(/data-screen="([^"]+)"/g)].map(match => match[1]);
assert.deepEqual(buttonScreens, [...script.matchAll(/^\s+(\w+): \{ src:/gm)].map(match => match[1]), 'Preview buttons and screens must match');
// The app was renamed from Flag Quiz to Country Quiz in version 1.1.0 (October 2026), and to Country Quiz HQ on the App Store on 2026-12-03.
assert.match(html, /COUNTRY QUIZ HQ <span class="brand-bar">\/<\/span> LOGOS/);
assert.match(html, /starting with Country Quiz HQ\./);
assert.doesNotMatch(html, /Country Quiz \| LOGOS|COUNTRY QUIZ <span/, 'The pre-December name must not return');
assert.match(html, /href="https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.logoslearninglabs\.flagquiz"/);
assert.match(html, /href="https:\/\/apps\.apple\.com\/app\/apple-store\/id6773493254"/);
for (const text of [html, script]) assert.doesNotMatch(text, /flag quiz|one flag at a time|assets\/apps\/flag-/i, 'Old Flag Quiz name or assets must not return');
console.log(`Verified ${production ? 'production' : 'local noindex'} English Astro output, ${checked} local resources, anchors, company details and Mint runtime-only distribution.`);

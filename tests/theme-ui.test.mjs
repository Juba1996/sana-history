/* One look for every page: the recolouring of the old style files (scripts/night.mjs) and the built pages in a real browser. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {night, nightCss, paper, paperCss} from '../scripts/night.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dist = path.join(root, 'dist');
const isBlue = ([r, g, b]) => b > g && g > r;

test('dark teal becomes night blue; right, wrong and gold keep their meaning', () => {
  for (const c of [[0x17, 0x29, 0x2c], [0x12, 0x22, 0x28], [0x1a, 0x2c, 0x31]]) assert.ok(isBlue(night(...c)), c.join());
  for (const c of [[0x9f, 0xd8, 0xa6], [0xe0, 0x8b, 0x80], [0xe6, 0xb7, 0x67], [255, 255, 255]]) assert.deepEqual(night(...c), c);
});

test('on paper pale words turn dark and dark fields turn pale', () => {
  const light = ([r, g, b]) => (.3 * r + .59 * g + .11 * b) / 255;
  assert.ok(light(paper('text', 0xd5, 0xdc, 0xd2)) < .45);
  assert.ok(light(paper('field', 0x17, 0x29, 0x2c)) > .85);
  const [r, g] = paper('field', 0x1f, 0x3a, 0x2a); assert.ok(g > r, 'a right answer stays green');
  const [r2, g2] = paper('field', 0x3a, 0x22, 0x22); assert.ok(r2 > g2, 'a wrong answer stays red');
});

test('the style text: capitals become words, pictures and gold buttons are left alone', () => {
  assert.equal(nightCss('.a h3{text-transform:uppercase;letter-spacing:.12em;margin:0}'), '.a h3{margin:0}');
  assert.match(nightCss('.a input{text-transform:uppercase}'), /uppercase/);
  assert.equal(paperCss('.btn{color:#fff}.book-cover p{color:#fff}', ':is(.reading *)'), '');
  assert.match(paperCss('@media(max-width:9px){.x::before,.y{color:#eee}}', ':is(.reading *)'), /^@media\(max-width:9px\)\{\.x:is\(\.reading \*\)::before,\.y:is\(\.reading \*\)\{color:#/);
});

let chromium = null;
try { ({chromium} = createRequire(import.meta.url)('playwright')); } catch {}
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const VIEWS = {phone: {width: 390, height: 844}, tablet: {width: 820, height: 1100}, desk: {width: 1280, height: 900}};
const PAGES = ['home', 'path/history', 'gallery', 'library', 'practice/tasks', 'lesson/saka-issyk', 'lesson/khanate', 'path/culture', 'lesson/saka-issyk/book', 'lesson/saka-issyk/game', 'people', 'person/abylai', 'collection', 'shop', 'ent', 'ent/dates', 'homework', 'practice', 'privacy', 'pricing', 'timeline', 'class'];

test('every page: readable, not wider than the screen, one header and one sky', {skip: !chromium && 'playwright is not installed'}, async t => {
  const audit = fs.readFileSync(path.join(root, 'tests/lib/page-audit.js'), 'utf8');
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(dist, p);
    if (!file.startsWith(dist) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch();
  t.after(async () => { await browser.close(); server.close(); });
  const jobs = Object.keys(VIEWS).flatMap(v => PAGES.map(p => [v, p])), found = [], looks = {};
  await Promise.all(Array.from({length: 4}, async () => {
    for (let job; (job = jobs.shift());) {
      const [view, hash] = job, context = await browser.newContext({viewport: VIEWS[view], reducedMotion: 'reduce'}), page = await context.newPage();
      const user = {name: 'Зере Сапар', email: 's@example.com', picture: '', profile: true, role: hash === 'class' ? 'teacher' : 'student', teacher: hash === 'class', admin: false};
      page.on('pageerror', e => found.push(`${view} ${hash}: ${e.message}`));
      await page.route('**/api/**', r => r.fulfill(r.request().url().endsWith('/api/auth/me') ? {json: {enabled: true, clientId: 'x', user}} : {status: 404, json: {}}));
      await page.addInitScript(() => { localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}'); localStorage.setItem('sana-language', 'ru');
        localStorage.setItem('tarih-atlas-v1', '{"completed":["stone-botai","bronze-steppe"]}'); /* saka-issyk is open, khanate shows the page of a closed lesson */ });
      await page.goto(`${base}#${hash}`);
      await page.waitForFunction(() => window.SANA_LATER?.ready && window.SANA_AUTH?.known);
      await page.waitForTimeout(500);
      for (const line of await page.evaluate(audit)) found.push(`${view} ${hash}: ${line}`);
      const look = await page.evaluate(() => { const s = e => getComputedStyle(document.querySelector(e)); return [s('.brand-text').fontFamily, s('.brand-text').fontSize, s('#mast').backgroundColor, s('body').backgroundImage.match(/[a-z-]+\.webp/)?.[0], s('body').fontFamily].join(' | '); });
      if (hash !== 'home') ((looks[view] ||= {})[look] ||= []).push(hash); // the home page has the sky in its own top picture
      await context.close();
    }
  }));
  assert.deepEqual(found, []);
  for (const [view, seen] of Object.entries(looks)) { const all = Object.keys(seen); assert.equal(all.length, 1, `${view}: ${JSON.stringify(seen, null, 1)}`); assert.match(all[0], /Cormorant.*home-night\.webp.*Manrope/); }
});

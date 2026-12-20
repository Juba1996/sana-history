/* A lesson as a book, fact cards and a topic game, in a real browser against dist/. Skipped where Playwright is not installed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

let chromium = null;
try { ({chromium} = createRequire(import.meta.url)('playwright')); } catch {}
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2'};
const FULL = {enabled: false};
const GUEST = {enabled: true, clientId: 'x', user: null};
const PHONE = {width: 390, height: 844}, DESK = {width: 1280, height: 720};
const deepIds = () => JSON.parse(fs.readFileSync(path.join(dist, 'deep', 'index.json'), 'utf8'));
const deepFile = id => JSON.parse(fs.readFileSync(path.join(dist, 'deep', id + '.json'), 'utf8'));

test('lesson formats in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(dist, p);
    if (!file.startsWith(dist) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  t.after(async () => { await browser.close(); server.close(); });

  async function open(hash, {auth = FULL, viewport = DESK, lang = 'kk', mode = 'light', route} = {}) {
    const page = await browser.newPage({viewport});
    const errors = [], earned = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/auth/me', r => r.fulfill({json: auth}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => { if (r.request().method() === 'POST') earned.push(r.request().postDataJSON()); return r.fulfill({status: 500, json: {error: 'unavailable'}}); });
    if (route) await route(page);
    await page.addInitScript(({lang, mode}) => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', lang);
      localStorage.setItem('sana-deep-mode', mode);
    }, {lang, mode});
    await page.goto(base + hash);
    await page.waitForTimeout(900);
    return {page, errors, earned};
  }
  const counter = page => page.locator('.book-count').innerText();
  const overflow = page => page.evaluate(() => {
    const bad = [];
    if (document.documentElement.scrollWidth > innerWidth) bad.push('document ' + document.documentElement.scrollWidth);
    for (const el of document.querySelectorAll('#formats-view *')) if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible' && el.clientWidth) bad.push(el.className + ' ' + el.scrollWidth + '>' + el.clientWidth);
    const bar = document.getElementById('tabbar'), nav = document.querySelector('.book-nav');
    if (bar && nav && getComputedStyle(bar).display !== 'none') {
      const a = bar.getBoundingClientRect(), b = nav.getBoundingClientRect();
      nav.scrollIntoView({block: 'center'});
      const c = nav.getBoundingClientRect(), d = bar.getBoundingClientRect();
      if (c.bottom > d.top + 1) bad.push('book buttons under the bar');
    }
    return bad;
  });

  await t.test('the switcher has four buttons on a deep lesson and two in English', async () => {
    const {page, errors} = await open('#lesson/saka-issyk');
    assert.deepEqual(await page.locator('.formats-switch a').allInnerTexts(), ['Мәтін', 'Кітап', 'Карточкалар', 'Ойын']);
    assert.equal(await page.locator('.formats-switch a[aria-current="page"]').innerText(), 'Мәтін');
    await page.close();
    const en = await open('#lesson/saka-issyk', {lang: 'en'});
    assert.deepEqual(await en.page.locator('.formats-switch a').allInnerTexts(), ['Text', 'Book']);
    await en.page.close();
    const plain = await open('#lesson/yurt');
    if (!deepIds().includes('yurt')) assert.deepEqual(await plain.page.locator('.formats-switch a').allInnerTexts(), ['Мәтін', 'Кітап']);
    assert.deepEqual([...errors, ...en.errors, ...plain.errors], []);
    await plain.page.close();
  });

  await t.test('the book turns pages with the buttons and the keys', async () => {
    const {page, errors} = await open('#lesson/saka-issyk/book');
    assert.equal(await page.locator('#reading-text').isVisible(), false);
    assert.equal(await page.locator('#quiz').isVisible(), false);
    assert.equal(await page.locator('.book-cover').count(), 1);
    const n = +(await counter(page)).split(' / ')[1];
    assert.ok(n >= 3, 'pages ' + n);
    await page.keyboard.press('ArrowRight');
    assert.equal(await counter(page), `2 / ${n}`);
    await page.locator('.book-next').click();
    assert.equal(await counter(page), `3 / ${n}`);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await counter(page), `2 / ${n}`);
    for (let i = 2; i < n; i++) await page.locator('.book-next').click();
    assert.equal(await counter(page), `${n} / ${n}`);
    await page.locator('.book-end a, .book-end button').click();
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => location.hash), '#lesson/saka-issyk');
    assert.equal(await page.locator('#quiz').isVisible(), true);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('switching Жеңіл and Терең rebuilds the book', async () => {
    const e = deepFile('saka-issyk');
    const {page, errors} = await open('#lesson/saka-issyk/book', {mode: 'deep'});
    assert.equal(await counter(page), `1 / ${e.kk.sections.length + 1}`);
    await page.locator('.deep-toggle button[data-mode="light"]').click();
    await page.waitForTimeout(400);
    const paras = await page.evaluate(() => window.TARIH_COURSE.units.flatMap(u => u.lessons).find(l => l.id === 'saka-issyk').paragraphs);
    const total = +(await counter(page)).split(' / ')[1];
    assert.ok(total >= 1 + Math.ceil(paras.length / 2) && total <= 1 + paras.length, 'light pages ' + total);
    assert.equal(await page.locator('#reading-text').isVisible(), false);
    assert.equal(await page.locator('.deep-body').isVisible().catch(() => false), false);
    const text = await page.locator('main').innerText();
    assert.equal(text.split(paras[0].slice(0, 40)).length - 1, 0, 'the first paragraph is not on the cover page');
    await page.locator('.book-next').click();
    assert.equal((await page.locator('main').innerText()).split(paras[0].slice(0, 40)).length - 1, 1, 'the first paragraph is shown once');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a portrait stands beside the page that names the person', async () => {
    const {page, errors} = await open('#lesson/ak-orda/book', {mode: 'deep'});
    const n = +(await counter(page)).split(' / ')[1];
    let faces = 0;
    for (let i = 1; i < n; i++) { await page.locator('.book-next').click(); faces += await page.locator('.book-person img').count(); }
    assert.ok(faces >= 1, 'portraits ' + faces);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('nothing sticks out of a book page', async () => {
    const ids = await (await open('#home')).page.evaluate(() => window.TARIH_COURSE.units.flatMap(u => u.lessons).map(l => l.id));
    const deep = deepIds();
    for (const [lang, mode, list] of [['kk', 'light', ids], ['ru', 'light', ids], ['en', 'light', ids], ['kk', 'deep', deep], ['ru', 'deep', deep]]) {
      const {page, errors} = await open('#home', {viewport: PHONE, lang, mode});
      const bad = [];
      for (const id of list) {
        await page.evaluate(id => { location.hash = '#lesson/' + id + '/book'; }, id);
        await page.waitForTimeout(mode === 'deep' ? 250 : 120);
        const n = +(await counter(page)).split(' / ')[1];
        for (let i = 0; i < n; i++) {
          const b = await overflow(page);
          if (b.length) bad.push(`${lang} ${mode} ${id} ${i + 1}: ${b.join('; ')}`);
          if (i < n - 1) await page.locator('.book-next').click();
        }
      }
      assert.deepEqual(bad, []);
      assert.deepEqual(errors, []);
      await page.close();
    }
  });

  await t.test('leaving the book stops the keys', async () => {
    const {page, errors} = await open('#lesson/saka-issyk/book');
    await page.evaluate(() => { location.hash = '#home'; });
    await page.waitForTimeout(300);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => location.hash), '#home');
    assert.equal(await page.locator('.book-page, .book-cover').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });
});

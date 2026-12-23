/* A lesson as a book, fact cards and a topic game, in a real browser against dist/. Skipped where Playwright is not installed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {trackUnits} from '../server/course-ids.mjs';

/* every level passed before: all lessons are open (route.js), these tests are not about the order */
const PASSED = JSON.stringify({completed: [], passedUnits: Object.values(trackUnits).flat()});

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
const factsIds = () => JSON.parse(fs.readFileSync(path.join(dist, 'facts', 'index.json'), 'utf8'));
const factsFile = id => JSON.parse(fs.readFileSync(path.join(dist, 'facts', id + '.json'), 'utf8'));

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
    const page = await browser.newPage({viewport, reducedMotion: 'reduce'});
    const errors = [], earned = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/auth/me', r => r.fulfill({json: auth}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => { if (r.request().method() === 'POST') earned.push(r.request().postDataJSON()); return r.fulfill({status: 500, json: {error: 'unavailable'}}); });
    if (route) await route(page);
    await page.addInitScript(({lang, mode, PASSED}) => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', lang);
      localStorage.setItem('sana-deep-mode', mode);
      localStorage.setItem('tarih-atlas-v1', PASSED);
    }, {lang, mode, PASSED});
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

  /* on a phone the book is a reader over the whole screen: nothing sideways, nothing below the screen, the bar hidden */
  const readerFits = page => page.evaluate(() => {
    const bad = [], r = document.querySelector('.reader'), flow = document.querySelector('.reader-flow');
    if (!r || !flow) return ['no reader'];
    if (document.documentElement.scrollWidth > innerWidth) bad.push('document ' + document.documentElement.scrollWidth);
    if (flow.scrollHeight > flow.clientHeight + 1) bad.push(`below the screen ${flow.scrollHeight}>${flow.clientHeight}`);
    const box = r.getBoundingClientRect();
    if (box.top > 0 || box.bottom < innerHeight - 1 || box.left > 0 || box.right < innerWidth - 1) bad.push('reader is not the whole screen');
    const hit = document.elementFromPoint(innerWidth / 2, innerHeight - 5);
    if (!r.contains(hit)) bad.push('something covers the reader: ' + (hit?.id || hit?.className));
    return bad;
  });
  const readerText = async page => {
    const n = +(await counter(page)).split(' / ')[1], seen = [];
    for (let i = 0; i < n; i++) {
      seen.push(await page.evaluate(() => {
        const flow = document.querySelector('.reader-flow'), box = document.querySelector('.reader-viewport').getBoundingClientRect(), out = [];
        for (const el of flow.querySelectorAll('p,h2,h3,figcaption')) {
          for (const rect of el.getClientRects()) if (rect.left >= box.left - 1 && rect.right <= box.right + 1) { out.push(el.textContent); break; }
        }
        return out.join(' ');
      }));
      if (i < n - 1) await page.locator('.book-next').click();
    }
    return seen.join(' ');
  };

  await t.test('on a phone the book is a reader over the whole screen', async () => {
    const {page, errors} = await open('#lesson/saka-issyk/book', {viewport: PHONE});
    assert.deepEqual(await readerFits(page), []);
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('reader-open')), true);
    assert.equal(await counter(page), `1 / ${(await counter(page)).split(' / ')[1]}`);
    const n = +(await counter(page)).split(' / ')[1];
    await page.mouse.click(350, 420);
    assert.equal(await counter(page), `2 / ${n}`);
    await page.mouse.click(40, 420);
    assert.equal(await counter(page), `1 / ${n}`);
    await page.evaluate(() => {
      const el = document.querySelector('.reader-flow');
      const touch = x => new Touch({identifier: 1, target: el, clientX: x, clientY: 400});
      el.dispatchEvent(new TouchEvent('touchstart', {touches: [touch(300)], changedTouches: [touch(300)], bubbles: true}));
      el.dispatchEvent(new TouchEvent('touchend', {touches: [], changedTouches: [touch(120)], bubbles: true}));
    });
    assert.equal(await counter(page), `2 / ${n}`);
    await page.locator('.reader-close').click();
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => location.hash), '#lesson/saka-issyk');
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('reader-open')), false);
    assert.equal(await page.locator('#tabbar').isVisible(), true);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the reader shows every paragraph and a section starts a page', async () => {
    for (const mode of ['light', 'deep']) {
      const {page, errors} = await open('#lesson/saka-issyk/book', {viewport: PHONE, mode});
      const e = deepFile('saka-issyk');
      const paras = mode === 'deep' ? e.kk.sections.flatMap(x => x.p)
        : await page.evaluate(() => window.TARIH_COURSE.units.flatMap(u => u.lessons).find(l => l.id === 'saka-issyk').paragraphs);
      const text = await readerText(page);
      for (const p of paras) assert.ok(text.includes(p.slice(0, 30)), `${mode}: ${p.slice(0, 30)}`);
      if (mode === 'deep') {
        const starts = await page.evaluate(() => {
          const flow = document.querySelector('.reader-flow'), w = flow.clientWidth, x0 = flow.getBoundingClientRect().left;
          return [...flow.querySelectorAll('h2')].map(h => Math.round((h.getBoundingClientRect().left - x0) % w));
        });
        assert.ok(starts.every(x => Math.abs(x) < 30), 'headings start a page: ' + starts);
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  });

  await t.test('turning the phone keeps the place in the reader', async () => {
    const {page} = await open('#lesson/saka-issyk/book', {viewport: PHONE, mode: 'deep'});
    for (let i = 0; i < 3; i++) await page.locator('.book-next').click();
    await page.setViewportSize({width: 844, height: 390});
    await page.waitForTimeout(400);
    await page.setViewportSize({width: 390, height: 844});
    await page.waitForTimeout(400);
    const [at, n] = (await counter(page)).split(' / ').map(Number);
    assert.ok(at >= 3 && at <= 5 && at <= n, 'place ' + at);
    assert.deepEqual(await readerFits(page), []);
    await page.close();
  });

  await t.test('on a computer the book is not a reader', async () => {
    const {page} = await open('#lesson/saka-issyk/book');
    assert.equal(await page.locator('.reader').count(), 0);
    assert.equal(await page.locator('.book-cover').count(), 1);
    await page.close();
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
    assert.deepEqual(await plain.page.locator('.formats-switch a').allInnerTexts(), ['Мәтін', 'Кітап', 'Карточкалар', 'Ойын'], 'yurt has a facts file');
    assert.deepEqual([...errors, ...en.errors, ...plain.errors], []);
    await plain.page.close();
  });

  await t.test('a lesson outside history takes its cards and game from its facts file', async () => {
    const {page, errors} = await open('#lesson/yurt/cards');
    await page.waitForSelector('.fact-card');
    assert.equal(await page.locator('.fact-card .fact-text').innerText(), factsFile('yurt').kk.terms[0][0]);
    assert.equal(await page.locator('.card-count').innerText(), '1 / ' + (factsFile('yurt').kk.terms.length + factsFile('yurt').timeline.length + factsFile('yurt').kk.traps.length));
    await page.locator('.card-no').click();
    const cache = await page.evaluate(() => JSON.parse(localStorage.getItem('sana-term-cache') || '{}'));
    assert.deepEqual(cache.yurt.kk[0], factsFile('yurt').kk.terms[0], 'an unknown term is kept for homework');
    await page.evaluate(() => { location.hash = '#lesson/yurt/game'; });
    await page.waitForSelector('.order-list, .match-term');
    assert.ok(await page.locator('.order-list li, .match-term').count() >= 4);
    await page.evaluate(() => { location.hash = '#lesson/yurt/book'; });
    await page.waitForSelector('.book-cover, .reader');
    assert.equal(await page.locator('.reader-modes, .deep-toggle:visible').count(), 0, 'no Терең switch without a deep file');
    assert.deepEqual(errors, []);
    await page.close();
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
          const b = await readerFits(page);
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

  const deckOf = (page, id, lang) => page.evaluate(async ({id, lang}) => window.SANA_FORMATS_CORE.cards(await (await fetch(`deep/${id}.json`)).json(), lang), {id, lang});
  const cardCount = page => page.locator('.card-count').innerText();
  const balance = page => page.evaluate(() => window.SANA_COINS.view().balance);

  await t.test('a card turns over and «Білмеймін» brings it back', async () => {
    const {page, errors} = await open('#lesson/saka-issyk/cards');
    const deck = await deckOf(page, 'saka-issyk', 'kk');
    assert.equal(await cardCount(page), `1 / ${deck.length}`);
    assert.match(await page.locator('.fact-card').innerText(), new RegExp(deck[0].front.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    await page.keyboard.press('Space');
    assert.equal(await page.locator('.fact-card').getAttribute('aria-pressed'), 'true');
    assert.ok((await page.locator('.fact-card').innerText()).includes(deck[0].back));
    await page.keyboard.press('ArrowLeft');
    assert.equal(await cardCount(page), `2 / ${deck.length + 1}`);
    for (let i = 0; i < deck.length; i++) await page.keyboard.press('ArrowRight');
    assert.match(await page.locator('.cards-result').innerText(), new RegExp(`Білдің: ${deck.length - 1} / ${deck.length}`));
    assert.equal(await page.locator('.cards-result a[href="#lesson/saka-issyk/game"]').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('an unknown term goes to the notebook with the lesson\'s terms', async () => {
    const {page} = await open('#lesson/saka-issyk/cards');
    await page.locator('.card-no').click();
    const notebook = await page.evaluate(() => JSON.parse(localStorage.getItem('sana-mistakes-v1') || '{}'));
    assert.ok('term:saka-issyk:0' in notebook, JSON.stringify(notebook));
    const cache = await page.evaluate(() => JSON.parse(localStorage.getItem('sana-term-cache') || '{}'));
    assert.deepEqual(cache['saka-issyk'].kk[0], deepFile('saka-issyk').kk.terms[0]);
    await page.locator('.card-yes').click();
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('sana-mistakes-v1') || '{}'));
    assert.deepEqual(Object.keys(after), ['term:saka-issyk:0'], 'a known card adds nothing');
    await page.close();
  });

  await t.test('finishing the deck and the game pays the game coins', async () => {
    const {page, errors} = await open('#lesson/saka-issyk/cards');
    const before = await balance(page), deck = await deckOf(page, 'saka-issyk', 'kk');
    for (let i = 0; i < deck.length; i++) await page.locator('.card-yes').click();
    await page.waitForTimeout(300);
    assert.equal(await balance(page), before + 5);
    await page.locator('.cards-result a[href="#lesson/saka-issyk/game"]').click();
    await page.waitForTimeout(600);
    if (await page.locator('.order-check').count()) { await page.locator('.order-check').click(); await page.locator('.game-next').click(); }
    for (let i = 0; i < 4; i++) {
      const term = page.locator('.match-term:not([disabled])').first();
      const pair = await term.getAttribute('data-k');
      await term.click();
      await page.locator(`.match-def[data-k="${pair}"]`).click();
    }
    await page.waitForTimeout(300);
    assert.ok(await page.locator('.game-result').isVisible());
    assert.equal(await balance(page), before + 10);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the game: put in order, then match, with a score', async () => {
    const pick = await open('#home');
    const id = await pick.page.evaluate(async ids => {
      for (const id of ids) { const e = await (await fetch(`deep/${id}.json`)).json(); if (window.SANA_FORMATS_CORE.orderRound(e.timeline, 'ru', () => 0.5)) return id; }
    }, deepIds());
    await pick.page.close();
    const {page, errors} = await open(`#lesson/${id}/game`, {lang: 'ru'});
    assert.equal(await page.locator('.order-list li').count(), 4);
    const order = await page.locator('.order-list li').evaluateAll(lis => lis.map(li => +li.dataset.i));
    await page.locator('.order-list li').nth(1).locator('.order-up').click();
    const moved = await page.locator('.order-list li').evaluateAll(lis => lis.map(li => +li.dataset.i));
    assert.deepEqual(moved, [order[1], order[0], ...order.slice(2)]);
    await page.locator('.order-check').click();
    const right = moved.filter((v, k) => v === k).length;
    assert.equal(await page.locator('.order-list li.is-right').count(), right);
    assert.equal(await page.locator('.order-year:visible').count(), 4, 'dates are shown after the check');
    await page.locator('.game-next').click();
    const terms = await page.locator('.match-term').count();
    assert.equal(terms, 4);
    const first = page.locator('.match-term').first(), k = await first.getAttribute('data-k');
    await first.click();
    await page.locator(`.match-def:not([data-k="${k}"])`).first().click();
    assert.equal(await page.locator('.match-def.is-wrong').count(), 1);
    for (let i = 0; i < 4; i++) {
      const term = page.locator('.match-term:not([disabled])').first(), kk = await term.getAttribute('data-k');
      await term.click();
      await page.locator(`.match-def[data-k="${kk}"]`).click();
    }
    assert.match(await page.locator('.game-result').innerText(), new RegExp(`Верно: ${right + 3} / 8`));
    await page.locator('.game-again').click();
    assert.equal(await page.locator('.order-list li').count(), 4);
    assert.deepEqual(errors, []);
    await page.close();
    const one = await open('#lesson/revolt-1916/game');
    assert.equal(await one.page.locator('.order-list').count(), 0);
    for (let i = 0; i < 4; i++) {
      const term = one.page.locator('.match-term:not([disabled])').first(), kk = await term.getAttribute('data-k');
      await term.click();
      await one.page.locator(`.match-def[data-k="${kk}"]`).click();
    }
    assert.match(await one.page.locator('.game-result').innerText(), /Дұрыс: 4 \/ 4/);
    await one.page.close();
  });

  await t.test('card text fits on both sides', async () => {
    for (const viewport of [DESK, PHONE]) for (const lang of ['kk', 'ru']) {
      const {page, errors} = await open('#home', {viewport, lang});
      const bad = [];
      for (const id of [...deepIds(), ...factsIds()]) {
        await page.evaluate(id => { location.hash = '#lesson/' + id + '/cards'; }, id);
        await page.waitForSelector('.fact-card');
        bad.push(...await page.evaluate(async id => {
          const out = [], fits = side => { const c = document.querySelector('.fact-card'); if (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth) out.push(`${id} ${side}: ${c.innerText.slice(0, 50)}`); };
          const frame = () => new Promise(r => requestAnimationFrame(() => r()));
          while (document.querySelector('.fact-card')) {
            fits('front'); document.querySelector('.fact-card').click(); await frame();
            fits('back'); document.querySelector('.card-yes').click(); await frame();
          }
          return out;
        }, id));
      }
      assert.deepEqual(bad, [], `${viewport.width} ${lang}`);
      assert.deepEqual(errors, []);
      await page.close();
    }
  });

  await t.test('English shows the text where cards were asked for', async () => {
    const {page, errors} = await open('#lesson/saka-issyk/cards', {lang: 'en'});
    assert.equal(await page.locator('#reading-text').isVisible(), true);
    assert.equal(await page.locator('.fact-card').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a «Терең» file that does not load says so', async () => {
    for (const view of ['cards', 'game']) {
      const {page, errors} = await open(`#lesson/saka-issyk/${view}`, {route: p => p.route('**/deep/saka-issyk.json', r => r.fulfill({status: 500, body: ''}))});
      assert.match(await page.locator('#formats-view').innerText(), /жүктелмеді/);
      assert.deepEqual(errors, []);
      await page.close();
    }
  });

  await t.test('a guest is asked to register before cards and the game', async () => {
    const e = deepFile('saka-issyk');
    for (const view of ['cards', 'game']) {
      const {page, errors} = await open(`#lesson/saka-issyk/${view}`, {auth: GUEST});
      assert.equal(await page.locator('.formats-register button').count(), 1);
      const text = await page.locator('#formats-view').innerText();
      for (const [term] of e.kk.terms) assert.ok(!text.includes(term), term);
      assert.deepEqual(errors, []);
      await page.close();
    }
  });

  await t.test('leaving the cards stops the keys', async () => {
    const {page, errors} = await open('#lesson/saka-issyk/cards');
    await page.evaluate(() => { location.hash = '#home'; });
    await page.waitForTimeout(300);
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => localStorage.getItem('sana-mistakes-v1')), null);
    assert.equal(await page.locator('.fact-card').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });
});

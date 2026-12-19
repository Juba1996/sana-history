/* The phone layout in a real browser against dist/: the bottom bar, the menu sheet, sizes. Skipped where Playwright is not installed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

let chromium = null, devices = {};
try { ({chromium, devices} = createRequire(import.meta.url)('playwright')); } catch {}
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2'};

const day = (offset = 0) => new Date(Date.now() + 5 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10);
const HW = {id: 'a1b2c3d4e5f60718', lessons: ['stone-botai'], questions: ['ancient-1', 'ancient-2', 'ancient-3', 'ancient-4', 'ancient-5'], due: day(3), created: Date.now()};
const MEMBER = {code: 'ABCDEF', studentId: '0123456789abcdef', token: 'f'.repeat(64), name: 'Дана', className: '9 А', teacher: 'Айгүл'};

test('the phone layout in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  const PHONE = devices['iPhone 13'];
  async function open(hash, {store = {}, view = PHONE, classApi = () => ({status: 404, json: {}}), tour = 1, auth = {enabled: true, clientId: 'x', user: null}} = {}) {
    const context = await browser.newContext(view.viewport && view.userAgent ? view : {viewport: view});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/auth/me', r => r.fulfill({json: auth}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => r.fulfill({status: 500, json: {error: 'unavailable'}}));
    await page.route('**/api/class**', r => { const p = new URL(r.request().url()).pathname, out = classApi(r.request().method(), p); r.fulfill({status: out.status || 200, json: out.json || {}}); });
    await page.addInitScript(({store, tour}) => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', JSON.stringify(tour ? {lang: 1, tour: 1} : {lang: 1}));
      localStorage.setItem('sana-language', 'kk');
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, JSON.stringify(v));
    }, {store, tour});
    await page.goto(base + hash);
    await page.waitForTimeout(1200);
    page.done = () => context.close();
    return {page, errors};
  }
  const visible = (page, sel) => page.locator(sel).first().isVisible();
  const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

  await t.test('a phone has the bottom bar and no sideways menu', async () => {
    const {page, errors} = await open('#home');
    assert.equal(await visible(page, '#tabbar'), true);
    assert.deepEqual(await page.locator('#tabbar [data-tab]').evaluateAll(n => n.map(x => x.dataset.tab)), ['home', 'learn', 'games', 'homework', 'menu']);
    assert.equal(await visible(page, '#mast .nav'), false);
    assert.equal(await fits(page), true);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('the active tab follows the page', async () => {
    const {page} = await open('#games');
    const current = () => page.locator('#tabbar [aria-current="page"]').evaluateAll(n => n.map(x => x.dataset.tab));
    assert.deepEqual(await current(), ['games']);
    await page.goto(base + '#lesson/saka-issyk'); await page.waitForTimeout(500);
    assert.deepEqual(await current(), ['learn']);
    await page.goto(base + '#homework'); await page.waitForTimeout(500);
    assert.deepEqual(await current(), ['homework']);
    await page.goto(base + '#maps'); await page.waitForTimeout(500);
    assert.deepEqual(await current(), ['menu']);
    await page.done();
  });

  await t.test('the homework tab opens the teacher\'s homework when there is one', async () => {
    const me = (m, p) => p.endsWith('/me') ? {json: {class: {code: 'ABCDEF', name: '9 А', teacher: 'Айгүл'}, name: 'Дана', results: 0, homework: [HW], mine: {}}} : {status: 404};
    const {page} = await open('#home', {store: {'sana-auth-class': MEMBER, 'sana-auth-class-hw': {code: 'ABCDEF', at: Date.now(), list: [HW], mine: {}}}, classApi: me});
    assert.equal(await page.locator('#tabbar [data-tab="homework"]').getAttribute('href'), '#homework/' + HW.id);
    const {page: alone} = await open('#home');
    assert.equal(await alone.locator('#tabbar [data-tab="homework"]').getAttribute('href'), '#homework');
    await page.done(); await alone.done();
  });

  await t.test('the menu sheet has every section, the language and sign-in', async () => {
    const {page, errors} = await open('#home');
    assert.equal(await visible(page, '#menu-sheet'), false);
    await page.locator('#tabbar [data-tab="menu"]').click();
    assert.equal(await visible(page, '#menu-sheet'), true);
    assert.equal(await page.locator('#tabbar [data-tab="menu"]').getAttribute('aria-expanded'), 'true');
    const links = await page.locator('#menu-sheet a').evaluateAll(n => n.map(a => a.getAttribute('href')));
    for (const href of ['#people', '#maps', '#timeline', '#videos', '#comics', '#worlds', '#ask', '#ent', '#practice', '#collection', '#shop', '#class', '#about'])
      assert.ok(links.includes(href), href + ' is in the sheet');
    assert.equal(await page.locator('#menu-sheet select').count(), 1);
    assert.equal(await page.locator('#menu-sheet .auth-google').isVisible(), true);
    assert.equal(await page.locator('#menu-sheet [data-sheet-level]').innerText().then(s => /Сана-коин/.test(s)), true);
    await page.locator('#menu-sheet a[href="#about"]').click();
    await page.waitForTimeout(500);
    assert.equal(await visible(page, '#menu-sheet'), false);
    assert.match(page.url(), /#about$/);
    /* a guest's locked section asks to sign in: the sheet gets out of the way of that window */
    await page.locator('#tabbar [data-tab="menu"]').click();
    await page.locator('#menu-sheet a[href="#maps"]').click();
    await page.waitForTimeout(300);
    assert.equal(await visible(page, '#menu-sheet'), false);
    assert.equal(await visible(page, '.ob-gate'), true);
    await page.locator('.ob-back').click();
    await page.locator('#tabbar [data-tab="menu"]').click();
    await page.keyboard.press('Escape');
    assert.equal(await visible(page, '#menu-sheet'), false);
    await page.locator('#tabbar [data-tab="menu"]').click();
    await page.locator('#menu-sheet .sheet-close').click();
    assert.equal(await visible(page, '#menu-sheet'), false);
    assert.equal(await page.locator('#auth-slot').count(), 1);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('the language changes from the sheet', async () => {
    const {page, errors} = await open('#home');
    await page.locator('#tabbar [data-tab="menu"]').click();
    await page.locator('#menu-sheet select').selectOption('ru');
    await page.waitForTimeout(500);
    assert.equal(await page.locator('#tabbar [data-tab="home"]').innerText(), 'Главная');
    assert.equal(await visible(page, '#menu-sheet'), false);
    assert.equal(await page.evaluate(() => window.SANA_I18N.lang), 'ru');
    assert.deepEqual(errors, []);
    await page.done();
  });

  /* what a finger presses: buttons, arrows, answer options, filters, tabs, form fields (not inline text links or timeline dots) */
  const TARGETS = ['.btn', '.outline-btn', '.quiet-btn', '.round', '#mast .user', '#mast .brand', '.hw-option', '.answer', '.pl-chips .chip',
    '.unit-pick', '.shelf-tabs a', '.deep-toggle button', '.memory-close', '.memory-replay', '.mk-pages button', '.atlas-periods button', '.text-link',
    '#main input:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=hidden])', '#main select', '#tabbar a', '#tabbar button'].join(',');
  const PAGES = ['home', 'lesson/saka-issyk', 'homework', 'shop', 'ent', 'class', 'collection', 'maps', 'path/history', 'section/history', 'people/all',
    'game', 'practice', 'about', 'ask', 'timeline', 'videos', 'comics', 'games', 'checkpoint/history/ancient'];
  await t.test('every page fits and its buttons are big enough', async () => {
    const sizes = [{width: 360, height: 640}, {width: 390, height: 844}, {width: 768, height: 1024}];
    const found = await Promise.all(sizes.map(async size => {
      const {page, errors} = await open('#home', {view: size, auth: {enabled: false}});
      const bad = [];
      for (const hash of PAGES) {
        await page.evaluate(h => { location.hash = h; }, '#' + hash);
        await page.waitForTimeout(450);
        if (!await fits(page)) bad.push(`${size.width}: #${hash} scrolls sideways`);
        if (size.width > 650) continue;
        const small = await page.evaluate(sel => [...document.querySelectorAll(sel)].filter(n => {
          const r = n.getBoundingClientRect(), cs = getComputedStyle(n);
          return r.width && r.height && cs.visibility !== 'hidden' && !n.closest('[hidden]') && r.height < 43.5;
        }).map(n => `${n.tagName.toLowerCase()}.${[...n.classList].join('.')} ${Math.round(n.getBoundingClientRect().height)}`), TARGETS);
        for (const s of new Set(small)) bad.push(`${size.width}: #${hash} ${s}`);
      }
      bad.push(...errors.map(e => `${size.width}: page error ${e}`));
      await page.done();
      return bad;
    }));
    assert.deepEqual(found.flat(), []);
  });

  await t.test('the header is one thin line on a phone', async () => {
    const {page} = await open('#home');
    assert.ok(await page.locator('#mast').evaluate(n => n.getBoundingClientRect().height) <= 64);
    await page.done();
  });

  await t.test('the panel never covers the bottom of a page', async () => {
    const {page} = await open('#homework');
    const bar = () => page.locator('#tabbar').evaluate(n => n.getBoundingClientRect().top);
    await page.locator('#hw-check').scrollIntoViewIfNeeded();
    assert.ok(await page.locator('#hw-check').evaluate(n => n.getBoundingClientRect().bottom) <= await bar());
    for (const hash of ['#homework', '#lesson/saka-issyk', '#home']) {
      await page.evaluate(h => { location.hash = h; }, hash);
      await page.waitForTimeout(450);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(100);
      assert.ok(await page.locator('#foot').evaluate(n => n.getBoundingClientRect().bottom) <= await bar() + 1, hash);
    }
    await page.done();
  });

  await t.test('the first-visit guide points at the bottom bar on a phone', async () => {
    const {page, errors} = await open('#home');
    await page.evaluate(() => window.SANA_ONBOARD.tour());
    await page.waitForTimeout(300);
    const holeIn = async tab => {
      await page.waitForTimeout(250);
      const [h, t] = await page.evaluate(sel => [document.querySelector('.pl-tour-hole').getBoundingClientRect(), document.querySelector(sel).getBoundingClientRect()].map(r => r.toJSON()), `#tabbar [data-tab="${tab}"]`);
      const x = h.left + h.width / 2, y = h.top + h.height / 2;
      return h.width > 0 && x >= t.left && x <= t.right && y >= t.top && y <= t.bottom;
    };
    await page.locator('.pl-tour-card [data-t="next"]').click();
    assert.equal(await holeIn('learn'), true, 'learn');
    await page.locator('.pl-tour-card [data-t="next"]').click();
    assert.equal(await holeIn('menu'), true, 'library is in the menu');
    await page.locator('.pl-tour-card [data-t="next"]').click();
    assert.equal(await holeIn('games'), true, 'games');
    assert.equal(await visible(page, '#mast .nav-menu:not([hidden])'), false);
    for (let i = 0; i < 4; i++) await page.locator('.pl-tour-card [data-t="next"]').click();
    assert.equal(await holeIn('menu'), true, 'the language is in the menu');
    assert.match(await page.locator('.pl-tour-card').innerText(), /Мәзір/);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('a guest with coins sees the coin note next to sign-in in the sheet', async () => {
    const {page} = await open('#home');
    await page.evaluate(() => window.SANA_COINS.earn('lesson', 'saka-issyk'));
    await page.waitForTimeout(300);
    await page.locator('#tabbar [data-tab="menu"]').click();
    assert.equal(await page.locator('#menu-sheet #coins-note').isVisible(), true);
    await page.locator('#menu-sheet .sheet-close').click();
    assert.equal(await page.locator('#user-menu #coins-note').count(), 1);
    await page.done();
  });

  await t.test('the menu tab does not cover the guide', async () => {
    const {page} = await open('#home');
    await page.evaluate(() => window.SANA_ONBOARD.tour());
    await page.waitForTimeout(300);
    await page.locator('.pl-tour-card [data-t="next"]').click();
    await page.locator('.pl-tour-card [data-t="next"]').click();
    await page.waitForTimeout(250);
    await page.locator('#tabbar [data-tab="menu"]').click({force: true});
    assert.equal(await visible(page, '#menu-sheet'), false);
    assert.equal(await visible(page, '.pl-tour-card'), true);
    await page.keyboard.press('Escape');
    await page.locator('#tabbar [data-tab="menu"]').click();
    assert.equal(await visible(page, '#menu-sheet'), true);
    await page.done();
  });

  await t.test('scrolling something into view keeps it above the bar', async () => {
    const {page} = await open('#lesson/saka-issyk');
    const [bottom, bar] = await page.evaluate(() => {
      const n = [...document.querySelectorAll('#main .btn, #main .answer')].pop();
      window.scrollTo(0, 0); n.scrollIntoView({block: 'nearest', behavior: 'instant'});
      return [n.getBoundingClientRect().bottom, document.getElementById('tabbar').getBoundingClientRect().top];
    });
    assert.ok(bottom <= bar + 0.5, `${bottom} > ${bar}`);
    await page.done();
  });

  await t.test('a computer keeps the top menu', async () => {
    const {page, errors} = await open('#home', {view: {width: 1280, height: 900}});
    assert.equal(await visible(page, '#tabbar'), false);
    assert.equal(await visible(page, '#mast .nav'), true);
    assert.equal(await visible(page, '#mast .sana-language'), true);
    await page.setViewportSize({width: 390, height: 844});
    await page.waitForTimeout(200);
    assert.equal(await visible(page, '#tabbar'), true);
    await page.locator('#tabbar [data-tab="menu"]').click();
    await page.setViewportSize({width: 1280, height: 900});
    await page.waitForTimeout(200);
    assert.equal(await visible(page, '#tabbar'), false);
    assert.equal(await visible(page, '#menu-sheet'), false);
    assert.equal(await visible(page, '#mast .nav'), true);
    await page.locator('#user-button').click();
    assert.equal(await page.locator('#user-menu #auth-slot').count(), 1);
    assert.equal(await visible(page, '#user-menu'), true);
    assert.deepEqual(errors, []);
    await page.done();
  });
});

/* A guest takes one whole ЕНТ mock test before registering (access.js, ent.js), in a real browser against dist/. */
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
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const day = (offset = 0) => new Date(Date.now() + 5 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10);
const PHONE = {width: 390, height: 844}, DESK = {width: 1280, height: 900};
const MEMBER = {code: 'ABCDEF', studentId: '0123456789abcdef', token: 'f'.repeat(64), name: 'Дана', className: '9 А', teacher: 'Айгүл'};
const ZERE = {name: 'Зере Сапар', email: 's@example.com', picture: '', profile: true, role: 'student', goal: 'ent', admin: false};
const AIGUL = {name: 'Айгүл Омар', email: 't@example.com', picture: '', profile: true, role: 'teacher', admin: false};

test('one ЕНТ mock test for a guest', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {user = null, view = PHONE, lang = 'kk', store = {}, classApi = () => ({status: 404}), me} = {}) {
    const context = await browser.newContext({viewport: view}), page = await context.newPage(), errors = [], calls = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/**', r => {
      const p = new URL(r.request().url()).pathname;
      if (p === '/api/auth/me') return me ? me(r) : r.fulfill({json: {enabled: true, clientId: 'x', user}});
      if (p === '/api/progress') return r.fulfill({json: {data: null, updatedAt: 0}});
      if (p.startsWith('/api/class')) { calls.push(r.request().method() + ' ' + p); const out = classApi(p); return r.fulfill({status: out.status || 200, json: out.json || {}}); }
      r.fulfill({status: 500, json: {error: 'unavailable'}});
    });
    await page.addInitScript(({store, lang}) => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', lang);
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, JSON.stringify(v));
    }, {store, lang});
    await page.goto(base + hash);
    await page.waitForFunction(() => window.SANA_LATER?.ready && window.SANA_AUTH?.known);
    await page.waitForTimeout(400);
    page.done = () => context.close();
    return {page, errors, calls};
  }
  const text = (page, sel) => page.locator(sel).innerText();
  const result = {t: Date.now(), score: 12, total: 20, sec: 300, eras: {ancient: [1, 2], medieval: [1, 3], khanate: [3, 5], colonial: [3, 4], soviet: [3, 4], independent: [1, 2]}, wrong: ['ancient-1']};
  const gate = page => page.locator('.ob-gate').isVisible();
  /* every question answered with its first option */
  async function pass(page) {
    for (let i = 0; i < 20; i++) await page.locator('.ent-option').first().click();
    await page.locator('[data-act="finish"]').click();
    await page.waitForSelector('.ent-score');
  }

  await t.test('from the home page to the result without registering', async () => {
    const {page, errors} = await open('#home', {lang: 'ru'});
    await page.locator('.hm-lead a[href="#ent/test"]').click();
    await page.waitForSelector('.ent-question');
    assert.match(await text(page, '.ent-test-head'), /Вопрос 1 из 20/);
    await pass(page);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('sana-ent-results')).length), 1);
    assert.ok(await page.locator('.ent-mistake').count() > 0, 'the mistakes are explained');
    assert.equal(await page.locator('.ai-btn').count(), 0, 'the AI needs a key a guest does not have');
    assert.equal(await page.locator('[data-act="new-test"], [data-act="notebook"]').count(), 0);
    assert.match(await text(page, '.ent-guest'), /регистрир/i);
    /* the mistakes of this test can be answered again */
    await page.locator('[data-act="retry"]').click();
    assert.match(await text(page, 'h1'), /Работа над ошибками/);
    await page.goto(base + '#ent'); await page.waitForTimeout(300);
    await page.locator('.ent-guest [data-act="register"]').click();
    assert.equal(await gate(page), true);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('the second test asks to register, by any address', async () => {
    for (const hash of ['#ent', '#ent/test']) {
      const {page, errors} = await open(hash, {lang: 'ru', store: {'sana-ent-results': [result]}});
      assert.equal(await page.locator('.ent-question').count(), 0, hash);
      assert.match(await text(page, '.ent-score'), /12/);
      assert.equal(await page.locator('.ent-eras .ent-era-row').count(), 6);
      assert.equal(await page.locator('.ent-guest [data-act="register"]').isVisible(), true);
      assert.deepEqual(errors, []);
      await page.done();
    }
  });

  await t.test('the rest of the section stays closed', async () => {
    const {page} = await open('#ent', {lang: 'ru'});
    assert.equal(await page.locator('a.ent-mode[href="#ent/test"]').count(), 1);
    assert.equal(await page.locator('.ent-page a.acc-locked:not([href="#practice"])').count(), 0, 'no closed links but the menu’s own');
    assert.equal(await page.locator('.ent-notebook:not(.ent-guest), .ent-centers').count(), 0);
    await page.goto(base + '#ent/dates'); await page.waitForTimeout(300);
    assert.equal(await page.locator('.acc-page').count(), 1);
    assert.match(await text(page, '.acc-demo'), /пробный тест ЕНТ/i);
    await page.done();
  });

  await t.test('a guest: the test on the home page and in practice, then its result', async () => {
    const store = {'tarih-atlas-v1': {completed: ['stone-botai']}};
    const {page: home} = await open('#home', {lang: 'ru', store});
    assert.equal(await home.locator('#homework-card .hm-goal a').getAttribute('href'), '#ent/test');
    await home.done();
    const {page} = await open('#practice', {lang: 'ru', store});
    assert.equal(await page.locator('.hm-ent a.hm-btn').getAttribute('href'), '#ent/test');
    assert.match(await text(page, '.hm-ent'), /без регистрации/);
    await page.done();
    const {page: after} = await open('#practice', {lang: 'ru', store: {...store, 'sana-ent-results': [result]}});
    assert.match(await text(after, '.hm-ent'), /12 из 20/);
    assert.equal(await after.locator('.hm-ent a[href="#ent/test"]').count(), 0);
    await after.done();
    const {page: newcomer} = await open('#home', {lang: 'ru', store: {'sana-ent-results': [result]}});
    assert.match(await text(newcomer, '.hm-lead'), /12 из 20/);
    await newcomer.done();
  });

  await t.test('a registered student and a class member see the whole section', async () => {
    for (const over of [{user: ZERE}, {store: {'sana-auth-class': MEMBER}, classApi: () => ({json: {class: {code: 'ABCDEF', name: '9 А', teacher: 'Айгүл'}, homework: [], mine: {}}})}]) {
      const {page} = await open('#ent', {lang: 'ru', ...over, store: {...over.store, 'sana-ent-results': [result]}});
      assert.equal(await page.locator('.ent-guest').count(), 0);
      assert.equal(await page.locator('a.ent-mode').count(), 2);
      await page.locator('a.ent-mode[href="#ent/test"]').click();
      await page.waitForSelector('.ent-question');
      await page.done();
    }
  });
});

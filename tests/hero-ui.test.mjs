/* «Кейіпкерім» — the student's hero page, the «Киім» shelf and the hero in the header, in a real browser against dist/.
   Skipped where Playwright is not installed. */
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
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2'};

test('the hero page', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {wallet = null, atlas = null, signedIn = false, owned = [], viewport = {width: 1280, height: 900}} = {}) {
    const page = await browser.newPage({viewport});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/auth/me', r => r.fulfill({json: signedIn
      ? {enabled: true, clientId: 'x', user: {name: 'Ая', email: 'a@example.com', picture: '', profile: true, admin: false}}
      : {enabled: true, clientId: 'x', user: null}}));
    await page.route('**/api/auth/session', r => r.fulfill({json: {ok: true}}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => r.fulfill(signedIn
      ? {json: {balance: 40, today: {earned: 0, cap: 100}, streak: 0, owned, log: [], welcomed: true}}
      : {status: 401, json: {error: 'unauthorized'}}));
    await page.addInitScript(([w, a]) => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
      if (w) localStorage.setItem('sana-coins-v1', JSON.stringify(w));
      if (a) localStorage.setItem('tarih-atlas-v1', JSON.stringify(a));
    }, [wallet, atlas]);
    await page.goto(base + hash);
    await page.waitForTimeout(1000);
    return {page, errors};
  }
  const hero = page => page.evaluate(() => JSON.parse(localStorage.getItem('tarih-atlas-v1')).look?.hero);

  await t.test('a guest dresses the hero and buys a tymak', async () => {
    const {page, errors} = await open('#hero', {wallet: {balance: 150}});
    await page.waitForSelector('.hero-page svg.hero-figure');
    await page.click('[data-sex="girl"]');
    await page.fill('#hero-name', 'Айым');
    await page.locator('#hero-name').blur();
    await page.click('.hero-item[data-item="wear-tymak"]');
    assert.match(await page.locator('.hero-info').innerText(), /Тымақ/);
    assert.match(await page.locator('.hero-buy').innerText(), /100/);
    await page.click('.hero-buy');
    await page.waitForSelector('.hero-item[data-item="wear-tymak"][aria-pressed="true"]');
    assert.equal(await page.evaluate(() => window.SANA_COINS.view().balance), 50);
    const saved = await hero(page);
    assert.equal(saved.sex, 'girl');
    assert.equal(saved.name, 'Айым');
    assert.equal(saved.outfit.head, 'wear-tymak');
    assert.equal(await page.locator('.user-emblem.has-hero svg.hero-bust').count(), 1);
    assert.match(await page.locator('.hero-status').innerText(), /Тымақ/);
    assert.equal(await page.locator('a.hero-walk[href="#worlds"]').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('typing a name and tapping an item at once keeps both', async () => {
    const {page, errors} = await open('#hero', {wallet: {balance: 0}});
    await page.fill('#hero-name', 'Ерлан');
    await page.click('.hero-item[data-item="wear-borik"]');
    assert.match(await page.locator('.hero-info').innerText(), /Бөрік/);
    assert.equal((await hero(page)).name, 'Ерлан');
    assert.equal(await page.locator('.hero-name-show').innerText(), 'Ерлан');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('an item that was not bought is not shown but stays chosen', async () => {
    const atlas = {look: {hero: {sex: 'girl', skin: 0, name: 'Ая', outfit: {head: 'wear-saukele', body: 'start-koilek', feet: 'start-etik', extra: ''}}}};
    const {page, errors} = await open('#hero', {atlas});
    await page.waitForSelector('.hero-page svg.hero-figure');
    assert.equal(await page.locator('.hero-figure [data-item="wear-saukele"]').count(), 0);
    assert.equal(await page.locator('.hero-figure [data-item="start-takiya"]').count(), 1);
    assert.equal(await page.locator('.hero-item[data-item="wear-saukele"].is-locked').count(), 1);
    assert.equal((await hero(page)).outfit.head, 'wear-saukele');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('not enough coins: the buy button is off and says why', async () => {
    const {page, errors} = await open('#hero', {wallet: {balance: 30}});
    await page.click('.hero-item[data-item="wear-sauyt"]');
    assert.equal(await page.locator('.hero-buy').isDisabled(), true);
    assert.match(await page.locator('.hero-info').innerText(), /Монета жетпейді/);
    assert.equal(await page.locator('.hero-item[data-item="wear-sauyt"][aria-pressed="true"]').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the shop has a clothes shelf that leads to the hero', async () => {
    const {page, errors} = await open('#shop', {wallet: {balance: 0, owned: ['wear-belt']}});
    await page.waitForSelector('.shop-shelf[data-kind="wear"]');
    assert.equal(await page.locator('.shop-shelf[data-kind="wear"] .shop-item').count(), 12);
    assert.equal(await page.locator('.shop-shelf[data-kind="wear"] .shop-item svg.hero-item-art').count(), 12);
    /* a full card, not squeezed by the horse-item badge style */
    assert.ok(await page.locator('.shop-item[data-item="wear-bow"]').evaluate(e => e.getBoundingClientRect().width) > 150);
    assert.equal(await page.locator('.shop-item[data-item="wear-belt"] a[href="#hero"]').count(), 1);
    assert.equal(await page.locator('.shop-item[data-item="wear-bow"] a[href="#hero"]').count(), 0);
    assert.equal(await page.locator('.shop-shelf[data-kind="wear"] > p a[href="#hero"]').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the student menu links to the hero', async () => {
    const {page} = await open('#home');
    assert.ok(await page.locator('#user-menu a[href="#hero"]').count() >= 1);
    await page.close();
  });

  await t.test('on a phone the hero page does not scroll sideways', async () => {
    const {page, errors} = await open('#hero', {viewport: {width: 390, height: 844}});
    await page.waitForSelector('.hero-page svg.hero-figure');
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    assert.ok(sw <= cw, `${sw} > ${cw}`);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('signed in: what was bought is kept for the 3D cities and forgotten on sign-out', async () => {
    const {page, errors} = await open('#hero', {signedIn: true, owned: ['wear-bow']});
    await page.waitForFunction(() => localStorage.getItem('sana-coins-owned') === '["wear-bow"]');
    await page.evaluate(() => window.SANA_AUTH.signOut());
    await page.waitForFunction(() => localStorage.getItem('sana-coins-owned') === null);
    assert.deepEqual(errors, []);
    await page.close();
  });
});

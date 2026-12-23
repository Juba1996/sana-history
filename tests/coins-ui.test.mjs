/* Sana-coins in a real browser against dist/. Skipped where Playwright is not installed. */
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

test('sana-coins in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {signedIn = false, coinsStatus = 200, wallet = null} = {}) {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/auth/me', r => r.fulfill({json: signedIn
      ? {enabled: true, clientId: 'x', user: {name: 'Ая', email: 'a@example.com', picture: '', profile: true, admin: false}}
      : {enabled: true, clientId: 'x', user: null}}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => r.fulfill({status: coinsStatus, json: {error: 'unavailable'}}));
    await page.addInitScript(w => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
      if (w) localStorage.setItem('sana-coins-v1', JSON.stringify(w));
      localStorage.setItem('tarih-atlas-v1', JSON.stringify({completed: ['stone-botai', 'bronze-steppe']})); // saka-issyk is the next lesson
    }, wallet);
    await page.goto(base + hash);
    await page.waitForTimeout(1200);
    return {page, errors};
  }
  /* saka-issyk: both questions are multiple choice; the right answers are options 1 and 2 */
  async function finishLesson(page) {
    for (const [i, answer] of [[0, 1], [1, 2]].map(([i, a]) => [i, a])) {
      await page.locator(`#quiz input[value="${answer}"]`).check();
      await page.locator('#quiz #submit-answer').click();
      if (i === 0) await page.locator('#quiz #result button').click();
    }
    await page.waitForSelector('#quiz .completion-note');
  }

  await t.test('a guest earns coins for a finished lesson and sees them in the header', async () => {
    const {page, errors} = await open('#lesson/saka-issyk');
    await finishLesson(page);
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => window.SANA_COINS.view().balance), 10);
    assert.match(await page.locator('#user-level').textContent(), /10 Сана-коин/);
    assert.match(await page.locator('#quiz .completion-note').innerText(), /Сана-коин/);
    const mats = await page.evaluate(() => JSON.parse(localStorage.getItem('tarih-atlas-v1')).mats);
    assert.ok(Object.values(mats).every(v => v === 0), 'no materials are handed out any more');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a server error while signed in does not break the lesson', async () => {
    const {page, errors} = await open('#lesson/saka-issyk', {signedIn: true, coinsStatus: 500});
    await finishLesson(page);
    assert.match(await page.locator('#quiz .earned-screen h3').innerText(), /Сабақ аяқталды/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('games give coins instead of materials', async () => {
    const {page} = await open('#duel');
    const result = await page.evaluate(() => new Promise(resolve => {
      const s = {mats: {}};
      addEventListener('sana:coinschange', () => resolve({steel: s.mats.steel, balance: window.SANA_COINS.view().balance}), {once: true});
      setTimeout(() => resolve({steel: s.mats.steel, balance: null}), 3000);
      window.TARIH_PLAY.addMats(s, {steel: 1});
    }));
    assert.deepEqual(result, {steel: undefined, balance: 5});
    await page.close();
  });

  await t.test('signing in moves the guest wallet and old materials once, then clears them', async () => {
    const page = await browser.newPage();
    let welcomeBody = null;
    await page.route('**/api/auth/me', r => r.fulfill({json: {enabled: true, clientId: 'x', user: {name: 'Ая', email: 'a@example.com', picture: '', profile: true, admin: false}}}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins/welcome', r => { welcomeBody = JSON.parse(r.request().postData()); r.fulfill({json: {added: 67, balance: 67, today: {earned: 0, cap: 100, games: 0, gamesCap: 20}, streak: 0, owned: [], log: [], welcomed: true}}); });
    await page.route('**/api/coins', r => r.fulfill({json: {balance: 0, today: {earned: 0, cap: 100, games: 0, gamesCap: 20}, streak: 0, owned: [], log: [], welcomed: false}}));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-coins-v1', JSON.stringify({balance: 25, owned: []}));
      localStorage.setItem('tarih-atlas-v1', JSON.stringify({completed: [], mats: {wood: 2, silk: 2}, crafted: {}}));
    });
    await page.goto(base + '#home');
    await page.waitForTimeout(1500);
    assert.deepEqual({coins: welcomeBody.coins, mats: welcomeBody.mats}, {coins: 25, mats: {wood: 2, silk: 2}});
    assert.equal(await page.evaluate(() => localStorage.getItem('sana-coins-v1')), null);
    const mats = await page.evaluate(() => JSON.parse(localStorage.getItem('tarih-atlas-v1')).mats);
    assert.ok(Object.values(mats).every(v => v === 0));
    assert.equal(await page.evaluate(() => window.SANA_COINS.view().balance), 67);
    await page.close();
  });
  await t.test('the workshop address opens the shop, with the pet and the four shelves', async () => {
    const {page, errors} = await open('#workshop');
    assert.match(page.url(), /#shop$/);
    for (const kind of ['card', 'pet', 'frame', 'title']) assert.equal(await page.locator(`.shop-shelf[data-kind="${kind}"]`).count(), 1, kind);
    assert.equal(await page.locator('.shop-page .rw-pet-art').count(), 1, 'the pet stays, now next to its shop');
    assert.equal(await page.locator('[data-rw-tab="craft"], [data-rw-tab="trade"]').count(), 0, 'no crafting or trading any more');
    await page.evaluate(() => { location.hash = '#me'; });
    await page.waitForSelector('.me-row[href="#shop"]');
    assert.equal(await page.locator('a[href="#workshop"]').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  const rich = {balance: 300, day: '', earnedToday: 0, gamesToday: 0, claimed: {lesson: [], unit: []}, dailyDays: [], owned: [], purchases: [], log: [], welcomed: false};

  await t.test('buying with enough coins marks the item as owned; a double click charges once', async () => {
    const {page, errors} = await open('#shop', {wallet: rich});
    await page.locator('[data-buy="pet-kora"]').dblclick();
    await page.waitForSelector('[data-item="pet-kora"] .shop-owned');
    assert.equal(await page.evaluate(() => window.SANA_COINS.view().balance), 150);
    assert.match(await page.locator('#shop-balance').innerText(), /150/);
    assert.equal(await page.locator('.shop-page .rw-pet-art .shop-wear[data-wear="pet-kora"]').count(), 1, 'the bought item shows on the pet');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('not enough coins keeps the button disabled with the price shown', async () => {
    const {page} = await open('#shop', {wallet: {...rich, balance: 70}});
    const button = page.locator('[data-buy="pet-er"]');
    assert.equal(await button.isDisabled(), true);
    assert.match(await button.innerText(), /200/);
    assert.equal(await page.locator('[data-buy="title-batyr"]').isDisabled(), false);
    await page.close();
  });

  await t.test('a bought card shows in the collection and a chosen title shows in the header', async () => {
    const {page} = await open('#shop', {wallet: {...rich, owned: ['card-farabi', 'title-batyr']}});
    await page.locator('[data-wear-choose="title-batyr"]').click();
    assert.match(await page.locator('.user-title').innerText(), /Батыр/);
    await page.evaluate(() => { location.hash = '#collection'; });
    await page.waitForTimeout(600);
    assert.equal(await page.locator('.shop-bought [data-item="card-farabi"]').count(), 1);
    await page.close();
  });
  await t.test('the coins move at sign-in never overwrites the account progress', async () => {
    const page = await browser.newPage();
    const pushed = [];
    let welcomes = 0, firstPut; const putSeen = new Promise(res => { firstPut = res; });
    const server = {'tarih-atlas-v1': JSON.stringify({completed: ['stone-botai', 'bronze-steppe'], passedUnits: [], mats: {}})};
    const user = {name: 'Ая', email: 'a@example.com', picture: '', profile: true, admin: false};
    await page.route('**/api/auth/me', r => r.fulfill({json: {enabled: true, clientId: 'x', user}}));
    await page.route('**/api/progress', async r => {
      if (r.request().method() === 'GET') return r.fulfill({json: pushed.length ? {data: pushed.at(-1), updatedAt: 10 + pushed.length} : {data: server, updatedAt: 10}});
      pushed.push(JSON.parse(r.request().postData()).data); firstPut();
      await new Promise(res => setTimeout(res, 1500)); // the account copy is still being saved when the coins answer comes
      return r.fulfill({json: {ok: true, updatedAt: 10 + pushed.length}});
    });
    await page.route('**/api/coins/welcome', async r => {
      welcomes++; await putSeen; await new Promise(res => setTimeout(res, 100)); // lands after the merge, before the reload
      r.fulfill({json: {added: 30, balance: 30, today: {earned: 0, cap: 100, games: 0, gamesCap: 20}, streak: 0, owned: [], log: [], welcomed: true}});
    });
    await page.route('**/api/coins', r => r.fulfill({json: {balance: 0, today: {earned: 0, cap: 100, games: 0, gamesCap: 20}, streak: 0, owned: [], log: [], welcomed: false}}));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-coins-v1', JSON.stringify({balance: 20, owned: []}));
      localStorage.setItem('tarih-atlas-v1', JSON.stringify({completed: ['saka-issyk'], passedUnits: [], mats: {wood: 3}}));
    });
    await page.goto(base + '#home');
    await page.waitForTimeout(7000);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    await page.waitForTimeout(500);
    const finished = d => JSON.parse(d['tarih-atlas-v1']).completed;
    assert.ok(welcomes >= 1, 'the coins still move once the progress is merged');
    for (const d of pushed) assert.ok(finished(d).includes('bronze-steppe'), 'every copy sent to the account keeps its lessons: ' + finished(d));
    const local = await page.evaluate(() => JSON.parse(localStorage.getItem('tarih-atlas-v1')));
    assert.ok(local.completed.includes('bronze-steppe') && local.completed.includes('stone-botai'));
    await page.close();
  });
});

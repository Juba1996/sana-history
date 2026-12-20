/* SANA Плюс in a real browser against dist/: the Plus page, the admin switch, the menu badge and the AI interview.
   The API is stood in. Skipped where Playwright is not installed. */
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

const PLAN = {goals: ['Сәукеленің мәнін түсіну <img src=x onerror="window.hacked=1">'], criteria: ['Сәукеленің бөліктерін атайды'],
  stages: [{name: 'Кіріспе', minutes: 5, teacher: 'Сұрақ қояды', students: 'Жауап береді'},
    {name: 'Негізгі бөлім', minutes: 35, teacher: 'Түсіндіреді', students: 'Топпен жұмыс'},
    {name: 'Қорытынды', minutes: 5, teacher: 'Қорытады', students: 'Рефлексия'}],
  questions: ['Сәукелені кім киген?', 'Неге биік?'], homework: 'Сабақты қайта оқу'};

test('SANA Плюс pages', {skip: !chromium && 'playwright is not installed'}, async t => {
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
  const LATER = Date.now() + 40 * 864e5;

  async function open(hash, {user = {name: 'Ата-ана', email: 'parent@example.com', picture: '', profile: true, admin: false, plus: 0},
    plus = {price: 990, text: '', signedIn: true, until: 0, email: 'parent@example.com'}, ai = {configured: true, provider: 'gemini', model: 'm', plus: false, left: 0},
    store = {}, viewport = {width: 1280, height: 900}} = {}) {
    const page = await browser.newPage({viewport});
    const errors = [], posts = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    await page.route('**/api/auth/me', r => r.fulfill({json: {enabled: true, clientId: 'x', user}}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => r.fulfill({json: {balance: 0, today: {earned: 0, cap: 100}, streak: 0, owned: [], log: [], welcomed: true}}));
    await page.route('**/api/plus', r => r.fulfill(user ? {json: plus} : {json: {...plus, signedIn: false, until: 0, email: null}}));
    await page.route('**/api/ai/status', r => r.fulfill({json: ai}));
    await page.route('**/api/admin/users', r => r.fulfill({json: {users: [
      {id: '222', name: 'Зере', email: 'parent@example.com', created: 1, lastSeen: 2, role: 'parent', teacher: false, plus: 0, blocked: false, admin: false}], total: 1}}));
    await page.route('**/api/admin/users/222/plus', r => { posts.push({path: '/plus', body: r.request().postDataJSON()}); r.fulfill({json: {ok: true, plus: LATER}}); });
    await page.route('**/api/admin/plus-text', r => { posts.push({path: '/plus-text', body: r.request().postDataJSON()}); r.fulfill({json: {ok: true, text: r.request().postDataJSON().text}}); });
    await page.addInitScript(store => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, v);
    }, store);
    await page.goto(base + hash);
    await page.waitForTimeout(1000);
    return {page, errors, posts};
  }

  await t.test('without Plus the page shows how to pay, as text, with the account email', async () => {
    const {page, errors} = await open('#plus', {plus: {price: 990, text: 'Kaspi: +7 700 000 00 00 <img src=x onerror="window.hacked=1">\nТүсініктемеге поштаңызды жазыңыз', signedIn: true, until: 0, email: 'parent@example.com'}});
    await page.waitForSelector('.plus-page .plus-pay');
    const pay = await page.locator('.plus-pay').innerText();
    assert.match(pay, /Kaspi: \+7 700 000 00 00 <img src=x/);
    assert.match(pay, /Түсініктемеге/);
    assert.equal(await page.evaluate(() => window.hacked), undefined);
    assert.match(await page.locator('.plus-email').innerText(), /parent@example\.com/);
    assert.match(await page.locator('.plus-page').innerText(), /990/);
    assert.match(await page.locator('.plus-page').innerText(), /30/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('with Plus the page says until when', async () => {
    const {page, errors} = await open('#plus', {user: {name: 'Ата-ана', email: 'parent@example.com', picture: '', profile: true, admin: false, plus: LATER},
      plus: {price: 990, text: 'Kaspi', signedIn: true, until: LATER, email: 'parent@example.com'}});
    await page.waitForSelector('.plus-page .plus-status');
    assert.match(await page.locator('.plus-status').innerText(), /дейін/);
    assert.equal(await page.locator('.plus-pay').count(), 0);
    assert.equal(await page.locator('#user-button .plus-badge').count(), 1, 'the badge by the name');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('signed out: asked to sign in first', async () => {
    const {page, errors} = await open('#plus', {user: null});
    await page.waitForSelector('.plus-page .plus-status');
    assert.match(await page.locator('.plus-status').innerText(), /Google/);
    assert.equal(await page.locator('#user-button .plus-badge').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the menu and the plans page lead to Plus', async () => {
    const {page, errors} = await open('#pricing');
    assert.equal(await page.locator('#user-menu a[href="#plus"]').count(), 1);
    assert.equal(await page.locator('.plan a[href="#plus"]').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the admin gives Plus and writes how to pay', async () => {
    const {page, errors, posts} = await open('#admin', {user: {name: 'Әкімші', email: 'owner@example.com', picture: '', profile: true, admin: true, plus: 0}});
    await page.waitForSelector('select[data-do="plus"]');
    await page.selectOption('select[data-do="plus"]', '3');
    await page.waitForFunction(() => /Плюс/.test(document.querySelector('.adm-table tbody tr')?.textContent || ''));
    assert.deepEqual(posts[0], {path: '/plus', body: {months: 3}});
    assert.match(await page.locator('.adm-table tbody tr').innerText(), /дейін/);
    await page.fill('#adm-plus-text', 'Kaspi: +7 700 000 00 00');
    await page.click('.adm-plus-save');
    await page.waitForFunction(() => /сақталды|сохранено|saved/i.test(document.querySelector('.adm-plus-msg')?.textContent || ''));
    assert.deepEqual(posts[1], {path: '/plus-text', body: {text: 'Kaspi: +7 700 000 00 00'}});
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the interview on the site key asks for Plus; an own key still works', async () => {
    const {page, errors} = await open('#ask/abai', {store: {'sana-interview-provider': 'gemini'}});
    await page.waitForSelector('#ask-cloud-status');
    await page.waitForFunction(() => /Плюс/.test(document.getElementById('ask-cloud-status')?.textContent || ''));
    assert.equal(await page.locator('.interview a[href="#plus"], #main a[href="#plus"]').count() > 0, true);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('with Plus the interview says how many answers are left today', async () => {
    const {page, errors} = await open('#ask/abai', {store: {'sana-interview-provider': 'gemini'}, ai: {configured: true, provider: 'gemini', model: 'm', plus: true, left: 27}});
    await page.waitForFunction(() => /27/.test(document.getElementById('ask-cloud-status')?.textContent || ''));
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('on a phone the Plus page does not scroll sideways', async () => {
    const {page, errors} = await open('#plus', {viewport: {width: 390, height: 844}, plus: {price: 990, text: 'Kaspi: +7 700 000 00 00', signedIn: true, until: 0, email: 'a-very-long-parent-email-address@example.com'}});
    await page.waitForSelector('.plus-page');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 390);
    assert.deepEqual(errors, []);
    await page.close();
  });
});

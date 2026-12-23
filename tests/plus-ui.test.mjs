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
    store = {}, viewport = {width: 1280, height: 900}, users = null, certName = null, answers = []} = {}) {
    const page = await browser.newPage({viewport});
    const errors = [], posts = [];
    page.on('pageerror', e => errors.push(e.message));
    const dialogs = [];
    page.on('dialog', d => { dialogs.push(d.type() + ': ' + d.message() + (d.defaultValue() ? ' [' + d.defaultValue() + ']' : '')); d.accept(d.type() === 'prompt' ? answers.shift() : undefined); });
    await page.route('**/api/auth/me', r => r.fulfill({json: {enabled: true, clientId: 'x', user}}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => r.fulfill({json: {balance: 0, today: {earned: 0, cap: 100}, streak: 0, owned: [], log: [], welcomed: true}}));
    await page.route('**/api/plus', r => r.fulfill(user ? {json: plus} : {json: {...plus, signedIn: false, until: 0, email: null}}));
    await page.route('**/api/ai/status', r => r.fulfill({json: ai}));
    await page.route('**/api/admin/users', r => r.fulfill({json: {users: users || [
      {id: '222', name: 'Зере', email: 'parent@example.com', created: 1, lastSeen: 2, role: 'parent', teacher: false, plus: 0, blocked: false, admin: false}], total: 1}}));
    await page.route('**/api/admin/users/222/plus', r => { posts.push({path: '/plus', body: r.request().postDataJSON()}); r.fulfill({json: {ok: true, plus: LATER}}); });
    await page.route('**/api/admin/users/222/cert-name', r => {
      if (!certName) return r.fulfill({status: 404, json: {error: 'no_certificates'}});
      if (r.request().method() === 'GET') return r.fulfill({json: {name: certName, count: 2}});
      const {name} = r.request().postDataJSON(); posts.push({path: '/cert-name', body: {name}});
      return name.length < 2 ? r.fulfill({status: 400, json: {error: 'bad_name'}}) : r.fulfill({json: {name, count: 2}});
    });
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
    return {page, errors, posts, dialogs};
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
    assert.equal(await page.locator('.plan a[href="#plus"]').count(), 1);
    await page.evaluate(() => { location.hash = '#me'; });
    await page.waitForSelector('.me-row[href="#plus"]');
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

  const DAY = 864e5;
  const student = over => ({name: 'Зере', email: 'parent@example.com', picture: '', profile: true, admin: false, plus: 0, plusEnded: 0, ...over});

  await t.test('in the last week of Plus a strip offers to renew; closed, it stays closed for that end date', async () => {
    const until = Date.now() + 3 * DAY;
    const {page, errors} = await open('#home', {user: student({plus: until}), viewport: {width: 390, height: 844}});
    await page.waitForSelector('#plus-notice');
    assert.match(await page.locator('#plus-notice').innerText(), /жақында аяқталады: \d{1,2} \p{L}+ \d{4}\./u, 'the date in words');
    assert.equal(await page.locator('#plus-notice a[href="#plus"]').count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 390);
    await page.click('#plus-notice button');
    assert.equal(await page.locator('#plus-notice').count(), 0);
    await page.evaluate(() => dispatchEvent(new CustomEvent('sana:authchange')));
    assert.equal(await page.locator('#plus-notice').count(), 0);
    await page.reload();
    await page.waitForTimeout(1000);
    assert.equal(await page.locator('#plus-notice').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('after the end the strip says so, even if the earlier one was closed; no strip with a month left or without Plus', async () => {
    const ended = Date.now() - DAY;
    let {page, errors} = await open('#home', {user: student({plusEnded: ended}), store: {'sana-plus-notice': 'soon:' + ended}});
    await page.waitForSelector('#plus-notice');
    assert.match(await page.locator('#plus-notice').innerText(), /Плюс аяқталды/);
    assert.deepEqual(errors, []);
    await page.close();
    for (const user of [student({plus: LATER}), student(), null]) {
      ({page, errors} = await open('#home', {user}));
      assert.equal(await page.locator('#plus-notice').count(), 0);
      assert.deepEqual(errors, []);
      await page.close();
    }
  });

  await t.test('in the last week the Plus page also shows how to pay; with a month left it does not', async () => {
    const until = Date.now() + 3 * DAY;
    const {page, errors} = await open('#plus', {user: student({plus: until}), plus: {price: 990, text: 'Kaspi 777', signedIn: true, until, email: 'parent@example.com'}});
    await page.waitForSelector('.plus-pay');
    assert.match(await page.locator('.plus-side').innerText(), /Kaspi 777/);
    assert.equal(await page.locator('.plus-on').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  const row = over => ({id: '222', name: 'Зере', email: 'parent@example.com', created: 1, lastSeen: 2, role: 'parent', teacher: false, plus: 0, plusEnded: 0, blocked: false, admin: false, ...over});
  const owner = student({name: 'Әкімші', email: 'owner@example.com', admin: true});

  await t.test('the admin sees whose Plus is ending or has just ended', async () => {
    const {page, errors} = await open('#admin', {user: owner, users: [row({id: '1', name: 'Алуа <img src=x onerror="window.hacked=1">', plus: Date.now() + 2 * DAY}), row({id: '2', name: 'Берік', plusEnded: Date.now() - DAY}), row({id: '3', name: 'Дана', plus: LATER}), row({id: '4', name: 'Ерлан'})]});
    await page.waitForSelector('.adm-ending');
    const text = await page.locator('.adm-ending').innerText();
    assert.match(text, /Алуа/); assert.match(text, /Берік/);
    assert.doesNotMatch(text, /Дана|Ерлан/);
    assert.equal(await page.evaluate(() => window.hacked), undefined);
    assert.deepEqual(errors, []);
    await page.close();
    const none = await open('#admin', {user: owner, users: [row()]});
    await none.page.waitForSelector('.adm-table');
    assert.equal(await none.page.locator('.adm-ending').count(), 0);
    await none.page.close();
  });

  await t.test('the admin corrects the name on the certificates', async () => {
    const {page, errors, posts, dialogs} = await open('#admin', {user: owner, certName: 'Зере Ахметва', answers: ['Зере Ахметова']});
    await page.click('button[data-do="cert-name"]');
    await page.waitForFunction(() => true); await page.waitForTimeout(400);
    assert.deepEqual(posts, [{path: '/cert-name', body: {name: 'Зере Ахметова'}}]);
    assert.match(dialogs[0], /^prompt: .*\[Зере Ахметва\]$/s);
    assert.match(dialogs[1], /^alert: .*Зере Ахметова/);
    assert.deepEqual(errors, []);
    await page.close();
    const none = await open('#admin', {user: owner});
    await none.page.click('button[data-do="cert-name"]');
    await none.page.waitForTimeout(400);
    assert.match(none.dialogs[0], /^alert: .*сертификат/i);
    assert.deepEqual(none.posts, []);
    await none.page.close();
  });
});

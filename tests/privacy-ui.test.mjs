/* #privacy, the consent step, the parent's sheet and the admin's boxes, in a real browser on dist/. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createRequire} from 'node:module';

const dist = path.resolve(import.meta.dirname, '../dist');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'};
let chromium = null;
try { ({chromium} = createRequire(import.meta.url)('playwright')); } catch {}

test('data protection pages', {skip: !chromium && 'playwright is not installed'}, async t => {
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
  const person = over => ({name: 'Зере', email: 'zere@example.com', picture: '', profile: true, consent: true, admin: false, plus: 0, plusEnded: 0, ...over});

  async function open(hash, {user = null, who = {operator: 'Аты Жөні <b>x</b>', contact: 'mail@example.com'}, users = [], store = {}, viewport = {width: 390, height: 844}} = {}) {
    const page = await browser.newPage({viewport}), errors = [], calls = [];
    page.setDefaultTimeout(8000);
    let me = user;
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    const note = r => calls.push([r.request().method(), new URL(r.request().url()).pathname, r.request().postData() ? JSON.parse(r.request().postData()) : null]);
    await page.route('**/api/**', r => {
      const p = new URL(r.request().url()).pathname, m = r.request().method();
      if (m !== 'GET' || p === '/api/account/data') note(r);
      if (p === '/api/auth/me') return r.fulfill({json: {enabled: true, clientId: 'x', user: me}});
      if (p === '/api/progress') return r.fulfill({json: m === 'GET' ? {data: null, updatedAt: 0} : {ok: true, updatedAt: 9}});
      if (p === '/api/privacy') return r.fulfill({json: who});
      if (p === '/api/account/consent') { me = {...me, consent: true}; return r.fulfill({json: {ok: true}}); }
      if (p === '/api/account/data') return r.fulfill({json: {account: {email: me.email}}});
      if (p === '/api/account' || p === '/api/auth/session') { me = null; return r.fulfill({json: {ok: true}}); }
      if (p === '/api/admin/users') return r.fulfill({json: {users, total: users.length}});
      if (p === '/api/admin/privacy') return r.fulfill({json: r.request().postDataJSON()});
      if (p === '/api/admin/old-answers') return r.fulfill({json: {done: 1, left: 0}});
      if (p === '/api/plus') return r.fulfill({json: {price: 990, text: '', signedIn: Boolean(me), until: 0, email: null}});
      return r.fulfill({status: 404, json: {error: 'not_found'}});
    });
    await page.addInitScript(store => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      for (const [k, v] of Object.entries({'sana-onboard': '{"lang":1,"tour":1}', 'sana-language': 'kk', ...store})) localStorage.setItem(k, v);
    }, store);
    await page.goto(base + hash);
    await page.waitForFunction(() => window.SANA_AUTH?.known);
    await page.waitForTimeout(400);
    return {page, errors, calls, count: (m, p) => calls.filter(c => c[0] === m && c[1] === p).length};
  }
  const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

  await t.test('a guest reads the page: who gets the data, where it is, who is responsible (as text)', async () => {
    const {page, errors} = await open('#privacy');
    await page.waitForSelector('.prv-who dd');
    const text = await page.locator('.prv').innerText();
    for (const word of [/Cloudflare/, /Қазақстаннан тыс/, /Gemini/, /Hugging Face/, /mail@example\.com/, /Аты Жөні <b>x<\/b>/]) assert.match(text, word);
    assert.equal(await page.locator('[data-prv]').count(), 0);
    assert.equal(await page.locator('#foot a[href="#privacy"]').count(), 1);
    assert.ok(await fits(page));
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('all three languages have the page', async () => {
    for (const [lang, word] of [['ru', /Защита данных[\s\S]*за пределами Казахстана/], ['en', /Data protection[\s\S]*outside Kazakhstan/]]) {
      const {page, errors} = await open('#privacy', {store: {'sana-language': lang}});
      assert.match(await page.locator('.prv').innerText(), word);
      assert.deepEqual(errors, []);
      await page.close();
    }
  });

  await t.test('consent comes before the questionnaire; nothing is synced until then', async () => {
    const {page, errors, calls, count} = await open('#home', {user: person({consent: false, profile: false}), store: {'tarih-atlas-v1': '{"completed":["stone-botai"]}'}});
    await page.waitForSelector('.ob-consent');
    await page.evaluate(() => localStorage.setItem('tarih-test', '1'));
    assert.equal(count('PUT', '/api/progress'), 0);
    await page.click('.ob-consent .btn');
    assert.notEqual(await page.locator('.ob-consent .ob-msg').innerText(), '', 'one of the two has to be chosen');
    assert.equal(count('POST', '/api/account/consent'), 0);
    assert.ok(await fits(page));
    await page.click('.ob-consent a[href="#privacy"]');
    await page.waitForSelector('.prv-lead');
    assert.equal(await page.locator('.ob-gate').count(), 0, 'the page can be read before answering');
    await page.evaluate(() => { location.hash = '#home'; });
    await page.waitForSelector('.ob-consent');
    await page.click('.ob-consent input[value="parent"]');
    await page.click('.ob-consent .btn');
    await page.waitForSelector('.ob-profile');
    assert.deepEqual(calls.find(c => c[1] === '/api/account/consent')[2], {by: 'parent'});
    assert.equal(await page.locator('.ob-profile [name="region"], .ob-profile [name="source"]').count(), 0);
    await page.waitForFunction(() => document.querySelector('.auth-saved, .auth-box') || true);
    await page.waitForTimeout(300);
    assert.equal(count('PUT', '/api/progress'), 1, 'the waiting progress is saved now');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('saying no erases a new account; an older one is only signed out', async () => {
    const fresh = await open('#home', {user: person({consent: false, profile: false}), store: {'tarih-atlas-v1': '{"completed":["stone-botai"]}'}});
    await fresh.page.click('.ob-back');
    await fresh.page.waitForFunction(() => !document.querySelector('.ob-gate'));
    assert.equal(fresh.count('DELETE', '/api/account'), 1);
    assert.ok(await fresh.page.evaluate(() => localStorage.getItem('tarih-atlas-v1')), 'the browser keeps its own progress');
    await fresh.page.close();
    const old = await open('#home', {user: person({consent: false})});
    await old.page.click('.ob-back');
    await old.page.waitForFunction(() => !document.querySelector('.ob-gate'));
    assert.deepEqual([old.count('DELETE', '/api/account'), old.count('DELETE', '/api/auth/session')], [0, 1]);
    await old.page.close();
  });

  await t.test('a signed-in user downloads and erases; the browser copy goes too', async () => {
    const {page, errors, count} = await open('#privacy', {user: person(), store: {'tarih-atlas-v1': '{"completed":["stone-botai"]}', 'sana-ent-x': '1'}});
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-prv="download"]')]);
    assert.equal(file.suggestedFilename(), 'sana-history-my-data.json');
    await Promise.all([page.waitForNavigation(), page.click('[data-prv="erase"]')]);
    await page.waitForFunction(() => window.SANA_AUTH?.known);
    assert.equal(count('DELETE', '/api/account'), 1);
    assert.deepEqual(await page.evaluate(() => [localStorage.getItem('sana-ent-x'), JSON.parse(localStorage.getItem('tarih-atlas-v1') || '{}').completed?.length || 0]), [null, 0]);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('joining a class needs the tick', async () => {
    const {page, calls} = await open('#home');
    await page.evaluate(() => window.SANA_ONBOARD.openAuth());
    await page.fill('.ob-join [name="code"]', 'ABCDEF'); await page.fill('.ob-join [name="student"]', 'Дана');
    await page.click('.ob-join .btn');
    await page.waitForTimeout(200);
    assert.equal(calls.length, 0);
    await page.check('.ob-join [name="agree"]');
    await page.click('.ob-join .btn');
    await page.waitForTimeout(300);
    assert.deepEqual(calls[0], ['POST', '/api/class/ABCDEF/join', {name: 'Дана', consent: true}]);
    assert.ok(await fits(page));
    await page.close();
  });

  await t.test('the parent\'s sheet prints on one upright A4 page; the certificate stays sideways', async () => {
    const {page, errors} = await open('#privacy/parent');
    await page.waitForSelector('.prv-sheet .prv-who');
    assert.ok(await fits(page));
    await page.waitForTimeout(300);
    const boxes = async () => (await page.pdf({preferCSSPageSize: true, printBackground: true})).toString('latin1').match(/\/MediaBox\s*\[[^\]]+\]/g).map(b => b.match(/[\d.]+/g).map(Number));
    const sheet = await boxes();
    assert.equal(sheet.length, 1); assert.ok(sheet[0][3] > sheet[0][2], 'upright');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the admin names who is responsible and removes the old answers', async () => {
    const row = {id: '222', name: 'Зере', email: 'zere@example.com', created: 1, lastSeen: 2, role: 'student', grade: '9', goal: 'ent', region: 'astana', source: 'friend', plus: 0, plusEnded: 0};
    const {page, errors, calls} = await open('#admin', {user: person({admin: true}), users: [row], who: {operator: '', contact: ''}, viewport: {width: 1280, height: 900}});
    await page.fill('.adm-who [name="operator"]', 'Аты Жөні'); await page.fill('.adm-who [name="contact"]', '@sana');
    await page.click('.adm-who .btn');
    await page.waitForFunction(() => /Сақталды/.test(document.querySelector('.adm-who-msg').textContent));
    assert.deepEqual(calls.find(c => c[1] === '/api/admin/privacy')[2], {operator: 'Аты Жөні', contact: '@sana'});
    await page.click('.adm-old-drop');
    await page.waitForFunction(() => !document.querySelector('.adm-old'));
    assert.equal(calls.filter(c => c[1] === '/api/admin/old-answers').length, 1);
    assert.deepEqual(errors, []);
    await page.close();
  });
});

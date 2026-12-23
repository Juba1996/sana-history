/* Certificates in a real browser against dist/: the list of levels, the name asked once, a certificate page anyone
   can open and print, the check by number. The API is stood in. Skipped where Playwright is not installed. */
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
const CODE = 'SANA-7K3F-92QD';
const CERT = {code: CODE, name: 'Зере Ахметова', ref: 'ancient', at: Date.UTC(2026, 11, 20, 6)};

test('certificates pages', {skip: !chromium && 'playwright is not installed'}, async t => {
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
  const PLUS = Date.now() + 30 * 864e5;

  async function open(hash, {plus = PLUS, signedIn = true, list = {name: '', certs: []}, passed = ['ancient', 'turkic'], cert = CERT,
    post = null, viewport = {width: 1280, height: 900}} = {}) {
    const page = await browser.newPage({viewport});
    const errors = [], calls = [];
    page.on('pageerror', e => errors.push(e.message));
    const user = signedIn ? {name: 'Zere_07', email: 'student@example.com', picture: '', profile: true, admin: false, plus} : null;
    await page.route('**/api/auth/me', r => r.fulfill({json: {enabled: true, clientId: 'x', user}}));
    await page.route('**/api/progress', r => { calls.push(r.request().method() + ' progress'); r.fulfill({json: r.request().method() === 'GET' ? {data: null, updatedAt: 0} : {updatedAt: Date.now()}}); });
    await page.route('**/api/coins**', r => r.fulfill({json: {balance: 0, today: {earned: 0, cap: 100}, streak: 0, owned: [], log: [], welcomed: true}}));
    await page.route('**/api/class**', r => r.fulfill({json: {classes: [], joined: []}}));
    await page.route('**/api/certs', r => {
      if (r.request().method() === 'GET') return signedIn ? r.fulfill({json: {...list, plus: plus > Date.now() ? plus : 0}}) : r.fulfill({status: 401, json: {error: 'signed_out'}});
      const body = r.request().postDataJSON();
      calls.push('POST certs ' + JSON.stringify(body));
      const answer = post ? post(body) : {json: {...CERT, ref: body.ref}};
      return r.fulfill(answer);
    });
    await page.route('**/api/certs/*', r => {
      const code = decodeURIComponent(r.request().url().split('/').pop()).toUpperCase();
      calls.push('GET cert ' + code);
      return code === cert?.code ? r.fulfill({json: cert}) : r.fulfill({status: 404, json: {error: 'not_found'}});
    });
    await page.addInitScript(passed => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
      localStorage.setItem('tarih-atlas-v1', JSON.stringify({passedUnits: passed, completed: []}));
      window.print = () => { window.printed = (window.printed || 0) + 1; };
    }, passed);
    await page.goto(base + hash);
    await page.waitForSelector('#main .shell');
    return {page, errors, calls};
  }

  await t.test('without Plus: a sample certificate and the way to Plus; no buttons to get one', async () => {
    const {page, errors} = await open('#certs', {plus: 0});
    await page.waitForSelector('.cert-preview .cert-sheet');
    assert.equal(await page.locator('.cert-preview a[href="#plus"]').count(), 1);
    assert.equal(await page.locator('button[data-ref]').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('signed out: asks to sign in; the check by number is still there', async () => {
    const {page, errors} = await open('#certs', {signedIn: false});
    await page.waitForSelector('.cert-signin');
    assert.equal(await page.locator('.cert-check input').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('with Plus: every level of both tracks and each whole track; only passed levels can be taken', async () => {
    const {page, errors} = await open('#certs');
    await page.waitForSelector('.cert-row');
    const rows = await page.locator('.cert-row').count();
    const expected = await page.evaluate(() => window.TARIH_COURSE.tracks.reduce((n, tr) => n + tr.units.length + 1, 0));
    assert.equal(rows, expected);
    assert.deepEqual(await page.locator('button[data-ref]').evaluateAll(b => b.map(x => x.dataset.ref)), ['ancient', 'turkic']);
    assert.ok(await page.locator('.cert-row.cert-locked').count() >= rows - 2);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the first certificate asks for the name, saves progress first, refuses a bad name, then opens the certificate', async () => {
    const {page, errors, calls} = await open('#certs', {post: body => body.name === 'А' ? {status: 400, json: {error: 'bad_name'}} : {json: {...CERT, ref: body.ref, name: body.name}}});
    await page.click('button[data-ref="ancient"]');
    await page.waitForSelector('.cert-name-form input[name="name"]');
    await page.fill('.cert-name-form input[name="name"]', 'А');
    await page.click('.cert-name-form button[type="submit"]');
    await page.waitForFunction(() => document.querySelector('.cert-msg')?.textContent.length > 0);
    assert.match(await page.locator('.cert-msg').innerText(), /2/);
    await page.fill('.cert-name-form input[name="name"]', 'Зере Ахметова');
    await page.click('.cert-name-form button[type="submit"]');
    await page.waitForFunction(code => location.hash === '#cert/' + code, CODE);
    const post = calls.findIndex(c => c.startsWith('POST certs') && c.includes('Зере Ахметова'));
    assert.ok(post > 0);
    assert.deepEqual(JSON.parse(calls[post].slice('POST certs '.length)), {ref: 'ancient', name: 'Зере Ахметова'});
    assert.ok(calls.slice(0, post).includes('PUT progress'), 'progress is saved before asking');
    await page.waitForSelector('.cert-sheet');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('when the name is known no form is shown; a level not saved yet gives a clear message', async () => {
    const {page, errors} = await open('#certs', {list: {name: 'Зере Ахметова', certs: [{code: CODE, ref: 'ancient', at: CERT.at}]},
      post: () => ({status: 409, json: {error: 'not_passed'}})});
    await page.waitForSelector(`a[href="#cert/${CODE}"]`);
    assert.equal(await page.locator('button[data-ref]').count(), 1);
    await page.click('button[data-ref="turkic"]');
    await page.waitForFunction(() => document.querySelector('.cert-msg')?.textContent.length > 0);
    assert.equal(await page.locator('.cert-name-form').count(), 0);
    assert.match(await page.locator('.cert-msg').innerText(), /минут/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the certificate page: checked by the server, open without signing in, text escaped, printable', async () => {
    const {page, errors} = await open('#cert/' + CODE, {signedIn: false, cert: {...CERT, name: 'Зере <img src=x onerror="window.hacked=1">'}});
    await page.waitForSelector('.cert-ok');
    const sheet = await page.locator('.cert-sheet').innerText();
    const unit = await page.evaluate(() => window.TARIH_COURSE.units.find(u => u.id === 'ancient').name);
    assert.ok(sheet.includes(unit), sheet);
    assert.match(sheet, /Зере <img/);
    assert.match(sheet, /SANA-7K3F-92QD/);
    assert.match(sheet, /2026/);
    assert.match(sheet, /Мемлекеттік құжат емес/);
    assert.equal(await page.evaluate(() => window.hacked), undefined);
    await page.click('[data-act="print"]');
    assert.equal(await page.evaluate(() => window.printed), 1);
    await page.emulateMedia({media: 'print'});
    assert.equal(await page.locator('#mast').evaluate(e => getComputedStyle(e).display), 'none');
    assert.equal(await page.locator('.cert-ok').evaluate(e => getComputedStyle(e).display), 'none');
    assert.notEqual(await page.locator('.cert-sheet').evaluate(e => getComputedStyle(e).display), 'none');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a whole-track certificate names the track; a wrong number says not found', async () => {
    const {page, errors} = await open('#cert/' + CODE, {cert: {...CERT, ref: 'track:history'}});
    await page.waitForSelector('.cert-sheet');
    const track = await page.evaluate(() => window.TARIH_COURSE.tracks.find(t => t.id === 'history').name);
    assert.ok((await page.locator('.cert-sheet').innerText()).includes(track));
    await page.evaluate(() => { location.hash = '#cert/SANA-AAAA-AAAA'; });
    await page.waitForSelector('.cert-missing');
    assert.equal(await page.locator('.cert-sheet').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the check form opens a number typed in lower case', async () => {
    const {page, errors} = await open('#certs');
    await page.waitForSelector('.cert-check input');
    await page.fill('.cert-check input', ' sana-7k3f-92qd ');
    await page.click('.cert-check button[type="submit"]');
    await page.waitForFunction(code => location.hash === '#cert/' + code, CODE);
    await page.waitForSelector('.cert-ok');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('on a phone both pages fit the screen', async () => {
    for (const hash of ['#certs', '#cert/' + CODE]) {
      const {page, errors} = await open(hash, {viewport: {width: 390, height: 844}});
      await page.waitForSelector(hash === '#certs' ? '.cert-row' : '.cert-sheet');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), hash);
      assert.deepEqual(errors, []);
      await page.close();
    }
  });

  await t.test('the menu and the Plus page lead to the certificates', async () => {
    const {page, errors} = await open('#plus');
    await page.waitForSelector('.plus-page');
    assert.equal(await page.locator('.plus-page a[href="#certs"]').count(), 1);
    assert.ok(await page.locator('#main a[href="#certs"]').count() >= 1);
    await page.evaluate(() => { location.hash = '#me'; });
    await page.waitForSelector('.me-row[href="#certs"]');
    assert.deepEqual(errors, []);
    await page.close();
  });
});

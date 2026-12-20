/* «ИИ көмекші» — the teacher's AI helpers page and the admin's teacher mark, in a real browser against dist/ with the API
   stood in. Skipped where Playwright is not installed. */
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

test('the teacher AI page', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {status = {verified: true, configured: true, balance: 200, week: '2026-12-21', costs: {plan: 20, simple: 10, quiz: 15}},
    signedIn = true, admin = false, answer = null, viewport = {width: 1280, height: 900}} = {}) {
    const page = await browser.newPage({viewport});
    const errors = [], posts = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/auth/me', r => r.fulfill({json: signedIn
      ? {enabled: true, clientId: 'x', user: {name: 'Мұғалім', email: 't@example.com', picture: '', profile: true, admin}}
      : {enabled: true, clientId: 'x', user: null}}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => r.fulfill({json: {balance: 0, today: {earned: 0, cap: 100}, streak: 0, owned: [], log: [], welcomed: true}}));
    await page.route('**/api/teacher-ai', async r => {
      if (r.request().method() === 'GET') return r.fulfill(signedIn ? {json: status} : {status: 401, json: {error: 'signed_out'}});
      posts.push(r.request().postDataJSON());
      await new Promise(res => setTimeout(res, 150));
      return r.fulfill(answer || {json: {tool: 'plan', lesson: 'saukele', language: 'kk', result: PLAN, balance: 180}});
    });
    await page.route('**/api/admin/users', r => r.fulfill({json: {users: [
      {id: '222', name: 'Айгүл', email: 'aigul@example.com', created: 1, lastSeen: 2, role: 'teacher', teacher: false, blocked: false, admin: false}], total: 1}}));
    await page.route('**/api/admin/users/222/teacher', r => { posts.push(r.request().postDataJSON()); r.fulfill({json: {ok: true, teacher: true}}); });
    await page.addInitScript(() => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
    });
    await page.goto(base + hash);
    await page.waitForTimeout(1000);
    return {page, errors, posts};
  }

  await t.test('a checked teacher gets a lesson plan for 20 coins', async () => {
    const {page, errors, posts} = await open('#teacher-ai');
    await page.waitForSelector('.tai-page');
    assert.match(await page.locator('.tai-wallet').innerText(), /200/);
    await page.selectOption('#tai-lesson', 'saukele');
    await page.click('button[data-tool="plan"]');
    assert.equal(await page.locator('button[data-tool="simple"]').isDisabled(), true, 'buttons are off while the AI writes');
    await page.waitForSelector('.tai-result .tai-ai-mark');
    assert.equal(posts[0].tool, 'plan');
    assert.equal(posts[0].lesson, 'saukele');
    assert.equal(posts[0].language, 'kk');
    assert.match(posts[0].id, /^[\w-]{8,64}$/);
    const text = await page.locator('.tai-result').innerText();
    assert.match(text, /Кіріспе/);
    assert.match(text, /Сабақты қайта оқу/);
    assert.match(text, /<img src=x/, 'what the AI wrote is shown as text');
    assert.equal(await page.evaluate(() => window.hacked), undefined);
    assert.match(await page.locator('.tai-wallet').innerText(), /180/);
    assert.equal(await page.locator('.tai-result .tai-copy').count(), 1);
    assert.equal(await page.locator('.tai-result .tai-print').count(), 1);
    assert.equal(await page.locator('.tai-recent [data-recent]').count(), 1);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('sana-teacher-ai-v1')).length), 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('without the AI key the buttons are off and say why', async () => {
    const {page, errors} = await open('#teacher-ai', {status: {verified: true, configured: false, balance: 200, week: '2026-12-21', costs: {plan: 20, simple: 10, quiz: 15}}});
    await page.waitForSelector('.tai-page .tai-note');
    assert.match(await page.locator('.tai-note').innerText(), /ИИ әлі қосылмаған/);
    for (const tool of ['plan', 'simple', 'quiz']) assert.equal(await page.locator(`button[data-tool="${tool}"]`).isDisabled(), true);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a teacher not yet checked is told how to get checked', async () => {
    const {page, errors} = await open('#teacher-ai', {status: {verified: false, configured: true, balance: 0, week: '2026-12-21', costs: {plan: 20, simple: 10, quiz: 15}}});
    await page.waitForSelector('.tai-page .tai-note');
    assert.match(await page.locator('.tai-note').innerText(), /тексерілген мұғалім/);
    assert.equal(await page.locator('button[data-tool="plan"]').isDisabled(), true);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('signed out: asked to sign in', async () => {
    const {page, errors} = await open('#teacher-ai', {signedIn: false});
    await page.waitForSelector('.tai-page .tai-note');
    assert.match(await page.locator('.tai-note').innerText(), /Google/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('when the AI fails the teacher hears that the coins came back', async () => {
    const {page, errors} = await open('#teacher-ai', {answer: {status: 502, json: {error: 'bad_answer'}}});
    await page.click('button[data-tool="quiz"]');
    await page.waitForFunction(() => /қайтарылды/.test(document.querySelector('.tai-status')?.textContent || ''));
    assert.equal(await page.locator('button[data-tool="quiz"]').isDisabled(), false);
    assert.equal(await page.locator('.tai-result .tai-ai-mark').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('on a phone the page does not scroll sideways', async () => {
    const {page, errors} = await open('#teacher-ai', {viewport: {width: 390, height: 844}});
    await page.click('button[data-tool="plan"]');
    await page.waitForSelector('.tai-result .tai-ai-mark');
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    assert.ok(sw <= cw, `${sw} > ${cw}`);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the teacher dashboard links to the helpers', async () => {
    const {page} = await open('#home');
    assert.ok(await page.locator('#user-menu a[href="#teacher-ai"]').count() >= 1);
    await page.close();
  });

  await t.test('the admin marks a checked teacher', async () => {
    const {page, errors, posts} = await open('#admin', {admin: true});
    await page.waitForSelector('button[data-do="teacher"]');
    await page.click('button[data-do="teacher"]');
    await page.waitForFunction(() => document.querySelector('button[data-do="teacher"]')?.getAttribute('aria-pressed') === 'true');
    assert.deepEqual(posts.at(-1), {verified: true});
    assert.deepEqual(errors, []);
    await page.close();
  });
});

/* Who sees what: the student's class, the teacher's classes, comics and the AI chat out of the menu, coins for every game.
   A real browser against dist/. Skipped where Playwright is not installed. */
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
const MEMBER = {code: 'ABCDEF', studentId: '0123456789abcdef', token: 'f'.repeat(64), name: 'Дана', className: '9 А', teacher: 'Айгүл'};
const person = (role, more = {}) => ({name: 'Зере Сапар', email: 's@example.com', picture: '', profile: true, role, admin: false, ...more});
const inClass = p => p.endsWith('/me') ? {class: {code: 'ABCDEF', name: '9 А', teacher: 'Айгүл'}, name: 'Дана', homework: [], mine: {}} : null;
const HW = (id, lesson, due) => ({id, lessons: [lesson], questions: ['ancient-1'], due, created: 1});

test('the logic of the site in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {user = null, store = {}, api = () => null, width = 390} = {}) {
    const context = await browser.newContext({viewport: {width, height: 844}}), page = await context.newPage(); page.setDefaultTimeout(8000); const errors = [], calls = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/**', r => {
      const p = new URL(r.request().url()).pathname, method = r.request().method();
      calls.push([method, p, r.request().postData()]);
      if (p === '/api/auth/me') return r.fulfill({json: {enabled: true, clientId: 'x', user}});
      if (p === '/api/progress') return r.fulfill({json: {data: null, updatedAt: 0}});
      const out = api(p, method);
      return out ? r.fulfill({json: out}) : r.fulfill({status: 404, json: {error: 'not_found'}});
    });
    await page.addInitScript(store => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'ru');
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    }, store);
    await page.goto(base + hash);
    await page.waitForFunction(() => window.SANA_LATER?.ready && window.SANA_AUTH?.known);
    await page.waitForTimeout(400);
    page.done = () => context.close();
    return {page, errors, calls};
  }
  const text = (page, sel) => page.locator(sel).innerText();
  const menu = page => page.evaluate(() => { location.hash = '#me'; }).then(() => page.waitForSelector('.me-row')).then(() => page.locator('.me-row[href], #tabbar a').evaluateAll(n => n.map(a => [a.getAttribute('href'), (a.querySelector('b') || a).textContent.trim()])));

  await t.test('a student without a class: «Мой класс» asks for the code and shows no teacher tools', async () => {
    const {page, errors} = await open('#class', {user: person('student'), api: p => p === '/api/class' ? {teacher: {name: 'З'}, classes: []} : null});
    assert.equal(await text(page, 'h1'), 'Мой класс');
    assert.equal(await page.locator('.cls-join input[name="code"]').isVisible(), true);
    assert.equal(await page.locator('.cls-new, .cls-slides, a[href="#teacher-ai"]').count(), 0);
    await page.locator('.cls-teach a').click();
    await page.waitForSelector('.cls-new');
    assert.equal(await text(page, 'h1'), 'Классы');
    assert.deepEqual((await menu(page)).filter(([h]) => h === '#class'), [['#class', 'Мой класс']]);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('a guest with a code gets in from «Мой класс»', async () => {
    const {page, errors} = await open('#class', {api: (p, m) => p.endsWith('/join') ? {class: {code: 'ABCDEF', name: '9 А', teacher: 'Айгүл'}, studentId: MEMBER.studentId, token: MEMBER.token} : p.endsWith('/me') ? {class: {code: 'ABCDEF', name: '9 А', teacher: 'Айгүл'}, name: 'Дана', homework: [], mine: {}} : null});
    await page.locator('.cls-join input[name="code"]').fill('abcdef');
    await page.locator('.cls-join input[name="student"]').fill('Дана');
    await page.locator('.cls-join input[name="agree"]').check();
    await page.locator('.cls-join button').click();
    await page.waitForSelector('.cls-me');
    assert.match(await text(page, '.cls-me'), /9 А[\s\S]*Айгүл[\s\S]*Дана/);
    assert.match(await text(page, '.cls-tasks'), /Пока заданий нет/);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('a member sees all homework: the nearest first, the done last', async () => {
    const list = [HW('a1a1a1a1', 'saka-issyk', day(5)), HW('b2b2b2b2', 'stone-botai', day(1)), HW('c3c3c3c3', 'yurt', day(-2))];
    const mine = {c3c3c3c3: {score: 1, total: 1, lessons: ['yurt']}};
    const {page, errors} = await open('#class', {store: {'sana-auth-class': MEMBER}, api: p => p.endsWith('/me') ? {class: {code: 'ABCDEF', name: '9 А', teacher: 'Айгүл'}, name: 'Дана', homework: list, mine} : null});
    await page.waitForSelector('.cls-mine a');
    assert.deepEqual(await page.locator('.cls-mine a').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#homework/b2b2b2b2', '#homework/a1a1a1a1', '#homework/c3c3c3c3']);
    assert.match(await page.locator('.cls-mine li').last().innerText(), /Сделано/);
    assert.equal(await page.locator('[data-class-act="leave"]').count(), 1);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('a teacher: «Мои классы» opens the teacher dashboard', async () => {
    const {page, errors} = await open('#class', {user: person('teacher'), api: p => p === '/api/class' ? {teacher: {name: 'А'}, classes: []} : null});
    assert.equal(await text(page, 'h1'), 'Классы');
    assert.equal(await page.locator('.cls-new').count(), 1);
    const links = await menu(page);
    assert.ok(links.some(([h, name]) => h === '#class' && name === 'Классы') && links.some(([h]) => h === '#teacher-ai'));
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('comics: not in the menu and no editor button until an issue is out; then the link appears by itself', async () => {
    const empty = await open('#comics', {user: person('student'), api: p => p === '/api/comics' ? {configured: true, issues: [], planned: 15} : null});
    await empty.page.waitForSelector('.comics-hero');
    assert.equal(await empty.page.locator('a[href="#comics-admin"], .comics-card').count(), 0);
    await empty.page.evaluate(() => { location.hash = '#library'; });
    await empty.page.waitForSelector('.library-links');
    assert.equal(await empty.page.locator('.library-links a[href="#comics"]').count(), 0);
    assert.deepEqual(empty.errors, []);
    await empty.page.done();
    const boss = await open('#comics', {user: person('student', {admin: true}), api: p => p === '/api/comics' ? {configured: true, issues: [], planned: 15} : null});
    await boss.page.waitForSelector('a[href="#comics-admin"]');
    await boss.page.done();
    const issue = {number: 1, status: 'published', title: {ru: 'Начало'}, synopsis: {}, notes: {}, pages: [{url: '/api/comics/media/00000000-0000-0000-0000-000000000000.png', type: 'image/png', name: 'a'}]};
    const out = await open('#home', {user: person('student'), api: p => p === '/api/comics' ? {configured: true, issues: [issue], planned: 15} : null});
    await out.page.waitForFunction(() => localStorage.getItem('comics-ready') === '1', null, {timeout: 9000});
    await out.page.evaluate(() => { location.hash = '#library'; });
    await out.page.waitForSelector('.library-links a[href="#comics"]');
    await out.page.done();
  });

  await t.test('the AI chat is in the library, not in the main menu, and says what it needs', async () => {
    const {page, errors} = await open('#library', {user: person('student'), width: 1280});
    assert.equal(await page.locator('#mast .nav a[href="#ask"]').count(), 0);
    assert.equal(await page.locator('#main a[href="#ask"]').count(), 1);
    await page.evaluate(() => { location.hash = '#ask/abai'; });
    await page.waitForSelector('#ask-way');
    assert.equal(await page.locator('#ask-way').isVisible(), true);
    assert.equal(await page.locator('#ask-way a[href="#ask/library"]').count(), 1);
    await page.done();
    const plus = await open('#ask/abai', {user: person('student', {plus: Date.now() + 9e8})});
    assert.equal(await plus.page.locator('#ask-way').isVisible(), false);
    assert.equal(await plus.page.locator('input[name="interview-provider"][value="gemini"]').isChecked(), true);
    assert.deepEqual([...errors, ...plus.errors], []);
    await plus.page.done();
  });

  await t.test('a finished game gives coins once; looking at it again after a reload gives nothing', async () => {
    const {page, errors} = await open('#forks', {store: {'sana-auth-class': MEMBER}, api: inClass});
    const balance = () => page.evaluate(() => window.SANA_COINS.view().balance);
    await page.locator('[data-role]').first().click();
    await page.locator('[data-choice]').first().click();
    assert.equal(await balance(), 0);
    await page.locator('[data-reveal]').click();
    await page.waitForSelector('.gc-say');
    assert.equal(await balance(), 5);
    assert.match(await text(page, '.gc-say'), /\+5/);
    await page.reload();
    await page.waitForSelector('.forks-fact');
    await page.locator('.forks-head h1').click();
    await page.waitForTimeout(300);
    assert.equal(await balance(), 5);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('chess gives coins at mate, not before', async () => {
    const moves = ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6'];
    const {page, errors} = await open('#chess', {store: {'sana-auth-class': MEMBER}, api: inClass});
    await page.evaluate(([team, moves]) => localStorage.setItem('sana-chess-v1', JSON.stringify({team, difficulty: 'learner', playing: true, moves})), [['kabanbai','bogenbai','tole','zhanibek','kerey','kazybek','bopai','tauke'], moves]);
    await page.reload();
    await page.locator('[data-square="h5"]').click();
    assert.equal(await page.evaluate(() => window.SANA_COINS.view().balance), 0);
    await page.locator('[data-square="f7"]').click();
    await page.waitForSelector('.ce-status.is-over');
    await page.waitForSelector('.gc-say');
    assert.equal(await page.evaluate(() => window.SANA_COINS.view().balance), 5);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('the portrait game gives coins when the last pair is found', async () => {
    const {page, errors} = await open('#game', {store: {'sana-auth-class': MEMBER}, api: inClass, width: 1280});
    await page.waitForSelector('[data-id][data-slot]');
    const ids = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-id][data-slot]')].map(c => c.dataset.id))]);
    for (const id of ids) {
      for (const side of [0, 1]) { await page.locator(`[data-id="${id}"][data-slot]`).nth(side).click(); await page.waitForTimeout(60); }
      await page.waitForTimeout(500);
    }
    await page.waitForSelector('.gc-say', {timeout: 5000});
    assert.equal(await page.evaluate(() => window.SANA_COINS.view().balance), 5);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('somebody who already has classes gets the dashboard, whatever the questionnaire says', async () => {
    const {page, errors} = await open('#class', {user: person('parent'), api: p => p === '/api/class' ? {teacher: {name: 'З'}, classes: [{code: 'ABCDEF', name: '9 А', created: 1}]} : null});
    await page.waitForSelector('.cls-new');
    assert.equal(await text(page, 'h1'), 'Классы');
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('a teacher has the tools in the menu, on a computer and on a phone, and no word is cut', async () => {
    for (const lang of ['kk', 'ru', 'en']) for (const role of ['teacher', 'student']) {
      const {page, errors} = await open('#home', {user: person(role), store: {'sana-language': lang}, width: 360, api: p => p === '/api/class' ? {teacher: {name: 'А'}, classes: []} : null});
      assert.deepEqual(await page.locator('#tabbar span').evaluateAll(n => n.filter(s => s.scrollWidth > s.clientWidth).map(s => s.textContent)), [], lang + role);
      if (role === 'teacher') {
        assert.deepEqual(await page.locator('#mast [data-nav]').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#class', '#class/-/homework', '#path/history', '#class/-/slides', '#teacher-ai']);
        const on = () => page.locator('#tabbar [aria-current]').evaluateAll(n => n.map(a => a.dataset.tab));
        assert.deepEqual(await on(), []);
        for (const [hash, tab] of [['#class', 'class'], ['#class/-/homework', 'homework'], ['#class/-/slides', 'slides'], ['#path/history', 'lessons'], ['#lesson/saka-issyk', 'lessons'], ['#library', 'me']]) {
          await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(250);
          assert.deepEqual(await on(), [tab], hash);
        }
        await page.evaluate(() => { location.hash = '#me'; }); await page.waitForSelector('.me-row');
        const links = await page.locator('.me-row[href]').evaluateAll(n => n.map(a => a.getAttribute('href')));
        for (const h of ['#home', '#library', '#games', '#ent']) assert.ok(links.includes(h), h);
        assert.equal(links.includes('#class'), false);
      }
      assert.deepEqual(errors, []);
      await page.done();
    }
  });

  await t.test('every game of the hall has a rule for coins', async () => {
    const {page} = await open('#games', {user: person('student')});
    const missing = await page.evaluate(() => [...new Set([...document.querySelectorAll('.pl-game')].map(a => a.getAttribute('href').slice(1).split('/')[0]))]
      .filter(id => id !== 'timeline' && !window.SANA_COIN_RULES.GAMES.includes(id)));
    assert.deepEqual(missing, []);
    await page.done();
  });
});

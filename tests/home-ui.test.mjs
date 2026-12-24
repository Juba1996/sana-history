/* The home page in a real browser against dist/: newcomer, student, teacher; and the pages the old home blocks moved to.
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
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const day = (offset = 0) => new Date(Date.now() + 5 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10);
const PHONE = {width: 390, height: 844}, DESK = {width: 1280, height: 900};
const MEMBER = {code: 'ABCDEF', studentId: '0123456789abcdef', token: 'f'.repeat(64), name: 'Дана', className: '9 А', teacher: 'Айгүл'};
const ZERE = {name: 'Зере Сапар', email: 's@example.com', picture: '', profile: true, role: 'student', goal: 'ent', admin: false};
const AIGUL = {name: 'Айгүл Омар', email: 't@example.com', picture: '', profile: true, role: 'teacher', admin: false};

test('the home page in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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
  const progress = (...completed) => ({'tarih-atlas-v1': {completed}});
  const screens = page => page.evaluate(() => document.documentElement.scrollHeight / innerHeight);

  await t.test('a newcomer sees one clear start, not everything at once', async () => {
    const {page, errors} = await open('#home');
    assert.equal(await text(page, '#main h1'), 'Қазақстан тарихы');
    assert.equal(await page.locator('.hm-lead a.hm-btn').getAttribute('href'), '#lesson/stone-botai');
    assert.equal(await page.locator('.hm-tile').count(), 4);
    assert.equal(await page.locator('#homework-card').count(), 0);
    assert.equal(await page.locator('.hm-teach a[href="#class/-/teacher"]').count(), 1);
    assert.equal(await page.locator('#demo-bar').isVisible(), false);
    assert.ok(await screens(page) < 2.8, String(await screens(page)));
    await page.locator('.hm-login').click();
    assert.equal(await page.locator('.ob-gate').isVisible(), true);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('a student is greeted and shown one thing to do; the rest of the plan is quiet lines', async () => {
    const {page, errors} = await open('#home', {user: ZERE, store: progress('stone-botai', 'bronze-steppe')});
    assert.equal(await text(page, '#main h1'), 'Сәлем, Зере!');
    assert.equal(await page.locator('.hm-lead a.hm-btn').getAttribute('href'), '#lesson/saka-issyk');
    assert.match(await text(page, '.hm-lead'), /Ежелгі Қазақстан[\s\S]*Есік[\s\S]*3-сабақ/);
    assert.equal(await page.locator('#main .hm-btn').count(), 1, 'one button on the whole page');
    assert.deepEqual(await page.locator('.hw-plan a').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#homework']);
    assert.equal(await page.locator('.hm-tile,.hm-ent,.hm-daily').count(), 0);
    assert.equal(await text(page, '.hm-line'), 'Бүгін алға жүреміз!');
    await page.waitForFunction(() => document.querySelector('.hm-bars canvas')?.width > 100);
    assert.equal(await page.locator('.hm-login').count(), 0);
    assert.ok(await screens(page) < 1.5, String(await screens(page)));
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('the switch in the header starts and stops the living picture, and the choice is kept', async () => {
    const {page, errors} = await open('#home', {store: {'living-picture': 'off'}});
    const state = () => page.evaluate(() => [document.querySelector('.hm-motion').getAttribute('aria-checked'), SANA_LIVING.running, document.querySelectorAll('.hm-living').length]);
    await page.waitForFunction(() => window.SANA_LIVING);
    assert.deepEqual(await state(), ['false', false, 0]);
    await page.locator('.hm-motion').click();
    await page.waitForSelector('.hm-living.is-on');
    assert.deepEqual(await state(), ['true', true, 1]);
    assert.equal(await text(page, '.hm-say'), 'Анимация қосылды');
    assert.equal(await page.evaluate(() => localStorage.getItem('living-picture')), 'on');
    /* the picture never covers the card or its button */
    assert.equal(await page.evaluate(() => { const r = document.querySelector('.hm-lead a.hm-btn').getBoundingClientRect(); return Boolean(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('a.hm-btn')); }), true);
    /* another page and back: one picture, not two */
    await page.evaluate(() => { location.hash = '#library'; });
    await page.waitForFunction(() => !document.querySelector('.hm-hero') && !SANA_LIVING.running);
    await page.evaluate(() => { location.hash = '#home'; });
    await page.waitForSelector('.hm-living.is-on');
    assert.deepEqual(await state(), ['true', true, 1]);
    await page.locator('.hm-motion').click();
    assert.deepEqual(await state(), ['false', false, 0]);
    assert.equal(await page.evaluate(() => localStorage.getItem('living-picture')), 'off');
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('all lessons of a chapter done: the card leads to its check', async () => {
    const {page} = await open('#home', {user: ZERE, store: progress('stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju')});
    assert.equal(await page.locator('.hm-lead a.hm-btn').getAttribute('href'), '#checkpoint/history/ancient');
    await page.done();
  });

  await t.test('a guest whose next lesson is locked is offered to register', async () => {
    const {page} = await open('#home', {store: {'tarih-atlas-v1': {completed: ['stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju'], passedUnits: ['ancient']}}});
    assert.equal(await text(page, '#main h1'), 'Сәлем!');
    assert.match(await text(page, '.hm-lead'), /тіркел/i);
    await page.locator('.hm-lead .hm-btn').click();
    assert.equal(await page.locator('.ob-gate').isVisible(), true);
    await page.done();
  });

  await t.test('a guest with lessons done: nothing in the header overlaps, no closed page is offered, the start is in sight', async () => {
    for (const lang of ['kk', 'ru', 'en']) for (const [width, height] of [[360, 640], [390, 664]]) {
      const {page} = await open('#home', {lang, view: {width, height}, store: progress('stone-botai')});
      await page.waitForSelector('#homework-card .hm-goal a[href="#ent/test"]');
      const seen = await page.evaluate(() => {
        const row = ['.brand-text', '.hm-motion', '.hm-coins', '.hm-login', '.user-wrap'].map(q => document.querySelector('#mast ' + q)).filter(el => el?.getClientRects().length).map(el => el.getBoundingClientRect());
        return {header: row.every((r, i) => !i || r.left >= row[i - 1].right), closed: document.querySelectorAll('.hm a.hm-btn.acc-locked').length,
          start: document.querySelector('.hm-lead .hm-btn').getBoundingClientRect().bottom <= document.querySelector('#tabbar').getBoundingClientRect().top};
      });
      assert.deepEqual(seen, {header: true, closed: 0, start: true}, `${lang} ${width}`);
      await page.done();
    }
  });

  await t.test('the ЕНТ card says what the last test showed', async () => {
    const eras = {ancient: [2, 2], medieval: [3, 3], khanate: [1, 5], colonial: [3, 4], soviet: [3, 4], independent: [2, 2]};
    const {page} = await open('#practice', {user: ZERE, lang: 'ru', store: {...progress('stone-botai'), 'sana-ent-results': [{t: Date.now(), score: 14, total: 20, eras, wrong: []}]}});
    assert.match(await text(page, '.hm-ent'), /14 из 20/);
    assert.match(await text(page, '.hm-ent'), /Казахск/);
    const {page: fresh} = await open('#practice', {user: ZERE, lang: 'ru', store: progress('stone-botai')});
    assert.match(await text(fresh, '.hm-ent'), /20 вопросов/);
    await page.done(); await fresh.done();
  });

  await t.test('the person of the day answers a wrong and a right choice', async () => {
    const {page, errors} = await open('#practice', {user: ZERE, lang: 'ru', store: progress('stone-botai')});
    assert.equal(await text(page, '#pl-daily h2'), 'Личность дня');
    const n = await page.locator('#pl-daily [data-daily]').count();
    for (let i = 0; i < n && await page.locator('#pl-daily [data-daily]').count(); i++) await page.locator('#pl-daily [data-daily]').nth(i).click();
    assert.equal(await page.locator('#pl-daily [data-daily]').count(), 0);
    assert.equal(await page.locator('#pl-daily a[href^="#person/"]').count(), 1);
    assert.deepEqual(errors, []);
    await page.done();
  });

  const HW = {id: 'a1b2c3d4e5f60718', lessons: ['stone-botai'], questions: ['ancient-1', 'ancient-2'], due: day(3), created: 20};
  const kid = (id, done) => ({id, name: 'Оқушы ' + id, joined: 1, results: [], homework: done ? {[HW.id]: {score: 1, total: 2, wrong: ['ancient-1'], lessons: ['stone-botai'], first: 1, at: 1}} : {}});
  const classes = p => p === '/api/class' ? {json: {teacher: {name: 'Айгүл'}, classes: [{code: 'AAAAAA', name: '7 «Б»', created: 1}, {code: 'BBBBBB', name: '<b>8 «А»</b>', created: 2}]}}
    : p === '/api/class/AAAAAA' ? {json: {class: {code: 'AAAAAA', name: '7 «Б»', created: 1}, students: [kid('1', 1), kid('2', 1), kid('3', 0)], homework: [HW], daybattles: [], livebattles: []}}
    : p === '/api/class/BBBBBB' ? {json: {class: {code: 'BBBBBB', name: '<b>8 «А»</b>', created: 2}, students: [], homework: [], daybattles: [], livebattles: []}} : {status: 404};

  await t.test('a teacher sees the homework of the class, the actions and the classes', async () => {
    const {page, errors} = await open('#home', {user: AIGUL, lang: 'ru', classApi: classes});
    await page.waitForSelector('.hm-class');
    assert.equal(await text(page, '#main h1'), 'Здравствуйте, Айгүл!');
    assert.match(await text(page, '.hm-lead'), /7 «Б»/);
    assert.match(await text(page, '.hm-lead'), /Сдали 2 из 3/);
    assert.equal(await page.locator('.hm-lead a.hm-btn').getAttribute('href'), '#class/AAAAAA/homework');
    assert.equal(await page.locator('.hm-class').count(), 2);
    assert.match(await text(page, '.hm-class >> nth=0'), /<b>8 «А»<\/b>/);
    assert.match(await text(page, '.hm-class >> nth=1'), /3 ученика/);
    assert.equal(await page.locator('#homework-card').count(), 0);
    assert.deepEqual(await page.locator('#tabbar [data-tab]').evaluateAll(n => n.map(x => x.dataset.tab)), ['class', 'homework', 'lessons', 'slides', 'me']);
    assert.ok(await screens(page) < 3, String(await screens(page)));
    await page.locator('.hm-lead a.hm-btn').click();
    await page.waitForSelector('.cls-hw');
    await page.waitForTimeout(400);
    assert.ok(await page.locator('.cls-hw').evaluate(n => Math.abs(n.getBoundingClientRect().top) < innerHeight / 2), 'the page opens at the homework');
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('a teacher without a class is asked to make one; no connection says so', async () => {
    const {page} = await open('#home', {user: AIGUL, lang: 'ru', classApi: () => ({json: {teacher: {name: 'А'}, classes: []}})});
    await page.waitForSelector('.hm-lead a[href="#class"]');
    assert.match(await text(page, '.hm-lead'), /Создать класс/);
    let broken = true;
    const {page: off, errors} = await open('#home', {user: AIGUL, lang: 'ru', classApi: p => broken ? {status: 500} : classes(p)});
    await off.waitForSelector('.hm-lead button');
    broken = false;
    await off.locator('.hm-lead button').click();
    await off.waitForSelector('.hm-class');
    assert.deepEqual(errors, []);
    await page.done(); await off.done();
  });

  await t.test('a slow sign-in check does not flash the newcomer page at a known student', async () => {
    let go; const gate = new Promise(r => { go = r; });
    const context = await browser.newContext({viewport: PHONE}), page = await context.newPage();
    await page.route('**/api/**', r => r.fulfill({status: 500, json: {}}));
    await page.route('**/api/auth/me', async r => { await gate; r.fulfill({json: {enabled: true, clientId: 'x', user: null}}); });
    await page.addInitScript(() => { localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}'); if (!localStorage.getItem('sana-language')) { localStorage.setItem('sana-language', 'kk'); localStorage.setItem('sana-auth-home', '{"role":"student","name":"Зере"}'); } });
    await page.goto(base + '#home');
    await page.waitForSelector('#main h1');
    assert.equal(await text(page, '#main h1'), 'Сәлем, Зере!');
    go();
    await page.waitForFunction(() => document.querySelector('#main h1').textContent === 'Қазақстан тарихы');
    assert.equal(await page.evaluate(() => localStorage.getItem('sana-auth-home')), null);
    await context.close();
  });

  await t.test('nothing from the old home page is lost', async () => {
    const {page, errors} = await open('#library', {user: ZERE});
    const hrefs = sel => page.locator(sel).evaluateAll(n => n.map(a => a.getAttribute('href')));
    const library = await hrefs('#main a');
    for (const h of ['#section/history', '#section/traditions', '#section/music', '#section/sport', '#section/language', '#section/life', '#section/architecture', '#people/all', '#maps', '#timeline', '#videos', '#ask'])
      assert.ok(library.includes(h), h);
    await page.goto(base + '#home/catalog'); await page.waitForTimeout(400);
    assert.match(page.url(), /#library$/);
    await page.goto(base + '#games'); await page.waitForTimeout(400);
    const games = await hrefs('#main a');
    for (const h of ['#battle', '#territory', '#chess', '#forks', '#quest', '#legend', '#duel', '#costume', '#game', '#sound']) assert.ok(games.includes(h), h);
    await page.goto(base + '#path/history'); await page.waitForTimeout(400);
    assert.equal(await page.locator('.rd-levels a').count(), 9);
    await page.goto(base + '#practice'); await page.waitForTimeout(400);
    const practice = await hrefs('#main a');
    for (const h of ['#homework', '#ent/dates', '#practice/tasks', '#games']) assert.ok(practice.includes(h), h);
    await page.goto(base + '#practice/tasks'); await page.waitForTimeout(400);
    const tasks = await hrefs('#main a');
    for (const h of ['#practice/order', '#practice/match', '#practice/map', '#practice/adaptive']) assert.ok(tasks.includes(h), h);
    await page.goto(base + '#games'); await page.waitForTimeout(400);
    const art = await page.locator('.pl-game img').evaluateAll(n => n.map(i => i.getAttribute('src')));
    assert.equal(new Set(art).size, art.length, 'every game has its own picture');
    await page.goto(base + '#me'); await page.waitForTimeout(400);
    assert.ok((await hrefs('#main a')).includes('#tour'));
    assert.equal(await page.evaluate(() => 'home' in document.documentElement.dataset), false, 'the new look stays on the home page');
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('every role, language and width: fits, no Kazakh left in Russian and English, buttons big enough', async () => {
    const roles = {newcomer: {}, student: {user: ZERE, store: progress('stone-botai')}, member: {store: {...progress('stone-botai'), 'sana-auth-class': MEMBER}}, teacher: {user: AIGUL, classApi: classes}};
    const found = await Promise.all(Object.entries(roles).map(async ([role, options]) => {
      const bad = [];
      for (const lang of ['kk', 'ru', 'en']) for (const view of lang === 'kk' ? [{width: 360, height: 640}, {width: 768, height: 1024}, DESK] : [PHONE]) {
        const {page, errors} = await open('#home', {...options, lang, view});
        const at = `${role} ${lang} ${view.width}`;
        if (!await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)) bad.push(at + ' scrolls sideways');
        if (lang !== 'kk') bad.push(...await page.evaluate(() => [...document.querySelectorAll('#mast *, #main *, #foot *')].filter(e => !e.children.length && !e.closest('[lang="kk"], option, .hm h1, .user, .auth-user') && /[әғқңөұүһі]/i.test(e.textContent)).map(e => e.textContent.trim())).then(l => l.map(x => at + ' ' + x)));
        if (view.width < 650) bad.push(...await page.evaluate(() => [...document.querySelectorAll('.hm a, .hm button, #mast a, #mast button')].filter(n => { const r = n.getBoundingClientRect(); return r.width && r.height && !n.closest('p, [hidden]') && r.height < 43.5; }).map(n => n.className + ' ' + n.getBoundingClientRect().height)).then(l => l.map(x => at + ' ' + x)));
        bad.push(...errors.map(e => at + ' ' + e));
        await page.done();
      }
      return bad;
    }));
    assert.deepEqual(found.flat(), []);
  });
});

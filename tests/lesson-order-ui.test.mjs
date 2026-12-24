/* Lessons in order and a plan that stays on its way (docs/superpowers/specs/2026-12-23-lesson-order-design.md), in a real browser against dist/.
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
const USER = role => ({name: 'Зере Сапар', email: 's@example.com', picture: '', profile: true, role, admin: false});
const ANCIENT = ['stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju'];

test('the order of lessons in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, progress = {}, user = USER('student'), store = {}) {
    const context = await browser.newContext({viewport: {width: 390, height: 844}}), page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/**', r => {
      const p = new URL(r.request().url()).pathname;
      if (p === '/api/auth/me') return r.fulfill({json: {enabled: true, clientId: 'x', user}});
      if (p === '/api/progress') return r.fulfill({json: {data: null, updatedAt: 0}});
      r.fulfill({status: 500, json: {error: 'unavailable'}});
    });
    await page.addInitScript(({progress, store}) => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'ru');
      localStorage.setItem('tarih-atlas-v1', JSON.stringify(progress));
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, JSON.stringify(v));
    }, {progress, store});
    await page.goto(base + hash);
    await page.waitForFunction(() => window.SANA_LATER?.ready && window.SANA_AUTH?.known);
    await page.waitForTimeout(400);
    const go = async h => { await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(400); };
    const done = async () => { assert.deepEqual(errors, []); await context.close(); };
    return {page, go, done, text: sel => page.locator(sel).first().innerText()};
  }
  const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('tarih-atlas-v1')));
  const units = page => page.evaluate(() => Object.fromEntries(window.TARIH_COURSE.units.map(u => [u.id, u.lessons.map(l => l.id)])));

  const HOMEWORK = lessons => ({'sana-auth-class': {code: 'ABCDEF', studentId: '0123456789abcdef', token: 'f'.repeat(64), name: 'Дана', className: '9 А', teacher: 'Айгүл'},
    'sana-auth-class-hw': {code: 'ABCDEF', at: Date.now(), list: [{id: 'a1b2c3d4e5f60718', lessons, questions: ['ancient-1'], due: '2099-01-01', created: 1}], mine: {}}});

  await t.test('only the next lesson is open; the done ones stay open; a later level is closed', async () => {
    const {page, go, done, text} = await open('#path/history/ancient', {completed: ANCIENT.slice(0, 1)});
    const links = () => page.locator('.lesson-nodes a').evaluateAll(n => n.map(a => a.getAttribute('href')));
    assert.deepEqual(await links(), ['#lesson/stone-botai', '#lesson/bronze-steppe']);
    assert.deepEqual(await page.locator('.node').evaluateAll(n => n.map(x => ['complete', 'playable', 'sealed'].find(c => x.classList.contains(c)))), ['complete', 'playable', 'sealed', 'sealed']);
    await page.locator('.node button').first().click({force: true});
    await page.waitForSelector('.rd-note.is-on');
    assert.match(await text('.rd-note'), /Сначала пройди урок «Бронзовый век»/);
    await go('#path/history/khanate-era');
    assert.deepEqual(await links(), []);
    assert.match(await text('.rd-count'), /закрыт/i);
    assert.equal(await page.locator('.checkpoint-row.ready').count(), 0);
    assert.match(await text('.rd-levels [aria-current]'), /Казахское ханство/);
    await page.locator('.checkpoint-row button').click({force: true});
    await page.waitForSelector('.rd-note.is-on');
    assert.match(await text('.rd-note'), /Сначала пройди уровень «Древний Казахстан»/);
    await go('#path/culture');
    assert.equal((await links()).length, 1, 'the other track has its own first lesson');
    await done();
  });

  await t.test('the address of a closed lesson, its book and its game say what comes first', async () => {
    const {page, go, done, text} = await open('#lesson/khanate', {completed: ANCIENT.slice(0, 1)});
    for (const h of ['#lesson/khanate', '#lesson/khanate/book', '#lesson/khanate/game', '#lesson/saka-issyk']) {
      await go(h);
      assert.equal(await page.locator('.lesson-page').count(), 0, h);
      assert.match(await text('.closed-lesson h1'), /Урок пока закрыт/);
      assert.equal(await page.locator('.closed-lesson a.btn').getAttribute('href'), '#lesson/bronze-steppe');
    }
    await page.locator('.closed-lesson a.btn').click();
    await page.waitForSelector('.lesson-page');
    await done();
    const ready = await open('#lesson/first-khaganate', {completed: ANCIENT});
    assert.equal(await ready.page.locator('.closed-lesson a.btn').getAttribute('href'), '#checkpoint/history/ancient');
    await ready.done();
    const passed = await open('#lesson/first-khaganate', {completed: ANCIENT, passedUnits: ['ancient']});
    assert.equal(await passed.page.locator('.lesson-page').count(), 1);
    await passed.done();
  });

  await t.test('links to closed lessons have a lock and lead to the closed page, the open ones have none', async () => {
    const {page, go, done} = await open('#section/history/ancient', {completed: ANCIENT.slice(0, 1)});
    await go('#lesson/stone-botai');
    await page.waitForSelector('.lesson-aside a[href="#lesson/saka-issyk"].acc-closed .acc-lock');
    assert.equal(await page.locator('.lesson-aside a[href="#lesson/bronze-steppe"] .acc-lock').count(), 0);
    await page.locator('.lesson-aside a[href="#lesson/saka-issyk"]').click();
    await page.waitForSelector('.closed-lesson');
    assert.equal(await page.locator('.ob-gate').isVisible().catch(() => false), false, 'a registered student is not asked to register');
    await done();
  });

  await t.test('the lesson of the teacher\'s homework is open, the ones around it are not', async () => {
    const {page, go, done} = await open('#lesson/khanate', {completed: []}, null, HOMEWORK(['khanate']));
    assert.equal(await page.locator('.lesson-page').count(), 1);
    await go('#lesson/steppe-cities');
    assert.equal(await page.locator('.closed-lesson').count(), 1);
    await go('#path/history/khanate-era');
    assert.deepEqual(await page.locator('.lesson-nodes a').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#lesson/khanate']);
    await done();
  });

  await t.test('homework that arrives while the closed page is open lets the student in', async () => {
    const {page, done} = await open('#lesson/khanate', {completed: []}, null, HOMEWORK([ANCIENT[0]]));
    assert.equal(await page.locator('.closed-lesson').count(), 1);
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('sana-auth-class-hw')); d.list[0].lessons = ['khanate'];
      localStorage.setItem('sana-auth-class-hw', JSON.stringify(d)); dispatchEvent(new CustomEvent('sana:classhomework'));
    });
    await page.waitForSelector('.lesson-page');
    await done();
  });

  await t.test('today\'s lesson of the personal ЕНТ plan is open', async () => {
    const {page, done} = await open('#home');
    assert.deepEqual(await page.evaluate(() => {
      const C = TARIH_COURSE, s = {completed: [], passedUnits: []}, old = SANA_ENT_PLAN.day;
      SANA_ENT_PLAN.day = () => ({kind: 'study', lesson: 'khanate'});
      const seen = ['khanate', 'steppe-cities'].map(id => C.lessonOpen(id, s));
      SANA_ENT_PLAN.day = old;
      return seen;
    }), [true, false]);
    await done();
  });

  await t.test('what was done or passed before stays, also out of order', async () => {
    const {page: first, done: over} = await open('#home'), all = await units(first);
    await over();
    const {page, go, done, text} = await open('#path/history/khanate-era', {completed: all['khanate-era'], passedUnits: ['khanate-era']});
    assert.equal(await page.locator('.lesson-nodes .node a').count(), 4);
    await go('#lesson/' + all['khanate-era'][2]);
    assert.equal(await page.locator('.lesson-page').count(), 1);
    await go('#home');
    assert.match(await text('.hm-lead'), /Древний Казахстан/);
    await done();
    /* read by homework, the level itself is still closed: the lessons open, the check waits */
    const early = await open('#path/history/khanate-era', {completed: all['khanate-era']});
    assert.equal(await early.page.locator('.lesson-nodes a').count(), 4);
    await early.go('#checkpoint/history/khanate-era');
    assert.equal(await early.page.locator('[data-chk="start"]').count(), 0);
    await early.done();
  });

  await t.test('a look at the other track, or a lesson from it, does not move the plan', async () => {
    const {page, go, done, text} = await open('#home', {completed: ANCIENT.slice(0, 2)});
    assert.match(await text('.hm-lead'), /Древний Казахстан[\s\S]*Уровень 1, урок 3 из 4/);
    await go('#path/culture');
    assert.match(await text('.rd-head'), /Гостеприимство/);
    await page.evaluate(() => localStorage.removeItem('sana-homework-v1'));
    await go('#home');
    assert.match(await text('.hm-lead'), /Древний Казахстан[\s\S]*Уровень 1, урок 3 из 4/);
    assert.equal(await page.locator('.hm-lead a[href="#lesson/saka-issyk"]').count() > 0, true);
    await done();
  });

  await t.test('the plan moves to the other track only when the student says so', async () => {
    const {page, go, done, text} = await open('#home', {completed: ANCIENT.slice(0, 1)});
    const all = await units(page);
    await go('#path/history');
    assert.equal(await page.locator('[data-route="track"]').count(), 0);
    await go('#path/history/khanate-era');
    assert.equal(await page.locator('[data-route]').count(), 0, 'no way past the order');
    await go('#path/culture');
    await page.locator('[data-route="track"]').click();
    assert.deepEqual((await saved(page)).start, {track: 'culture'});
    await go('#homework');
    assert.equal(await page.locator(`#main a[href="#lesson/${all.customs[0]}"]`).count() > 0, true);
    await page.reload(); await page.waitForTimeout(800);
    await go('#home');
    assert.match(await text('.hm-lead'), /Гостеприимство/);
    await done();
  });

  await t.test('a plan of today with a lesson that is closed now gets the next open one', async () => {
    const {page, done} = await open('#homework', {completed: ANCIENT.slice(0, 1), start: {track: 'history', unit: 'khanate-era'}}, USER('student'),
      {'sana-homework-v1': {day: new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10), src: '', lesson: 'khanate', items: [], answers: {}, paid: false}});
    assert.equal(await page.locator('#main a[href="#lesson/khanate"]').count(), 0);
    assert.ok(await page.locator('#main a[href="#lesson/bronze-steppe"]').count() > 0);
    await done();
  });

  await t.test('a finished track gives way to the other', async () => {
    const {page, done} = await open('#home');
    const seen = await page.evaluate(() => {
      const C = window.TARIH_COURSE, [h, c] = C.tracks, ids = h.units.map(u => u.id), at = p => C.planUnit({completed: [], passedUnits: p}).id;
      return {first: at([]) === ids[0], gap: at([ids[0], ids[2]]) === ids[1], other: at(ids) === c.units[0].id, all: at(C.units.map(u => u.id)) === ids.at(-1)};
    });
    assert.deepEqual(seen, {first: true, gap: true, other: true, all: true});
    await done();
  });

  await t.test('a student who was really on the culture track stays there; one look does not count', async () => {
    const {page: one, done: over} = await open('#home', {completed: ANCIENT.slice(0, 1), lastTrack: 'culture'});
    assert.equal(await one.evaluate(() => TARIH_COURSE.mainTrack(JSON.parse(localStorage.getItem('tarih-atlas-v1'))).id), 'history');
    const all = await units(one);
    await over();
    const {text, done} = await open('#home', {completed: all.customs.slice(0, 2), lastTrack: 'culture'});
    assert.match(await text('.hm-lead'), /Гостеприимство/);
    await done();
  });

  await t.test('a guest is asked to register, not sent to the closed test; demo lessons go in order, the others ask', async () => {
    const {page, go, done, text} = await open('#practice', {completed: ANCIENT.slice(0, 1)}, null);
    assert.equal(await page.locator('#main a.hm-btn[href="#ent"]').count(), 0);
    assert.match(await text('.hm-ent'), /регистрац/i);
    await page.locator('.hm-ent [data-hm="login"]').click();
    assert.equal(await page.locator('.ob-gate').isVisible(), true);
    await page.reload(); await page.waitForTimeout(800);
    await go('#path/history/ancient');
    assert.deepEqual(await page.locator('.lesson-nodes a').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#lesson/stone-botai', '#lesson/bronze-steppe']);
    await go('#lesson/yurt');
    assert.equal(await page.locator('.lesson-page').count(), 1, 'the demo promises the yurt');
    await go('#lesson/khanate');
    assert.equal(await page.locator('.acc-page .acc-register').count(), 1);
    await done();
  });

  await t.test('a teacher opens any lesson', async () => {
    const {page, go, done, text} = await open('#path/history/modern', {}, USER('teacher'));
    assert.equal(await page.locator('.lesson-nodes a').count(), 4);
    assert.doesNotMatch(await text('#main'), /закрыт|undefined/i);
    assert.equal(await page.locator('[data-route]').count(), 0);
    await go('#lesson/famine-repression');
    assert.equal(await page.locator('.lesson-page').count(), 1);
    assert.equal(await page.locator('.acc-closed').count(), 0);
    await done();
  });
});

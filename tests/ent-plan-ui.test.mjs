/* Personal ЕНТ plan (#ent-plan) in a real browser against dist/: the Plus gate, the start form, the diagnostic,
   a study day done in the plan for the day (#homework), the weekly mock day and the end of the plan. The API is stood in.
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
const KEY = 'sana-ent-plan-v1';
const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
const plan = (over = {}) => ({v: 1, created: addDays(today, -2), start: addDays(today, -2), exam: addDays(today, 60), minutes: 20, weeks: {}, days: {}, read: [], ...over});
const result = (daysAgo, score = 9) => ({t: Date.now() - daysAgo * 864e5, score, total: 20, sec: 900,
  eras: {ancient: [2, 2], medieval: [2, 3], khanate: [1, 5], colonial: [2, 4], soviet: [1, 4], independent: [1, 2]}, wrong: []});

test('ЕНТ plan page', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {plus = PLUS, signedIn = true, store = {}, viewport = {width: 1280, height: 900}} = {}) {
    const page = await browser.newPage({viewport});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    const user = signedIn ? {name: 'Айгерім', email: 'student@example.com', picture: '', profile: true, goal: 'ent', admin: false, plus} : null;
    await page.route('**/api/auth/me', r => r.fulfill({json: {enabled: true, clientId: 'x', user}}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => r.fulfill({json: {balance: 0, today: {earned: 0, cap: 100}, streak: 0, owned: [], log: [], welcomed: true}}));
    await page.route('**/api/class**', r => r.fulfill({json: {classes: [], joined: []}}));
    await page.addInitScript(store => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    }, store);
    await page.goto(base + hash);
    await page.waitForSelector('#main .shell');
    await page.waitForTimeout(600);
    return {page, errors};
  }
  const stored = (page, key = KEY) => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), key);

  await t.test('without Plus: what the plan is, a sample day and the way to Plus; no tasks', async () => {
    const {page, errors} = await open('#ent-plan', {plus: 0});
    await page.waitForSelector('.ep-preview');
    assert.equal(await page.locator('.ep-preview a[href="#plus"]').count(), 1);
    assert.equal(await page.locator('.ep-form, .ep-steps').count(), 0);
    assert.match(await page.locator('.ep-preview').innerText(), /Сынақ тест/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('signed out: the preview asks to sign in first', async () => {
    const {page, errors} = await open('#ent-plan', {signedIn: false});
    await page.waitForSelector('.ep-preview');
    assert.equal(await page.locator('.ep-signin').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('start: a date too near is refused; a good one saves the plan and asks for the diagnostic test', async () => {
    const {page, errors} = await open('#ent-plan');
    await page.waitForSelector('.ep-form');
    await page.fill('.ep-form input[name="exam"]', addDays(today, 3));
    await page.check('.ep-form input[name="minutes"][value="40"]');
    await page.click('.ep-form button[type="submit"]');
    assert.match(await page.locator('.ep-msg').innerText(), /7/);
    assert.equal(await stored(page), null);
    await page.fill('.ep-form input[name="exam"]', addDays(today, 90));
    await page.click('.ep-form button[type="submit"]');
    await page.waitForSelector('.ep-diag');
    const saved = await stored(page);
    assert.equal(saved.exam, addDays(today, 90));
    assert.equal(saved.minutes, 40);
    assert.equal(saved.start, null);
    assert.match(await page.locator('.ep-left').innerText(), /90/);
    await page.click('.ep-diag [data-act="mock"]');
    await page.waitForSelector('.ent-test .ent-question');
    assert.equal(await page.evaluate(() => location.hash), '#ent/test');
    assert.equal(await page.locator('.ent-dots button').count(), 20);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a mock test after the start begins the plan: a study day with a lesson, questions and dates of one era', async () => {
    const {page, errors} = await open('#ent-plan', {store: {[KEY]: plan({created: today, start: null}), 'sana-ent-results': [result(0)]}});
    await page.waitForSelector('.ep-steps');
    assert.equal((await stored(page)).start, today);
    assert.equal(await page.locator('.ep-steps li').count(), 3);
    assert.equal(await page.locator('.ep-today a.btn').getAttribute('href'), '#homework', 'the tasks are in the plan for the day');
    assert.equal(await page.locator('.ep-week .ep-wd').count(), 7);
    assert.equal(await page.locator('.ep-eras .ep-era-row').count(), 6);
    assert.equal(await page.locator('.ep-chart span').count(), 1);
    const saved = await stored(page);
    assert.equal(saved.weeks['0'].length, 6);
    assert.equal(saved.days[today].era, saved.weeks['0'][0]);
    assert.equal(saved.days[today].qs.length, 5);
    assert.equal(saved.days[today].ds.length, 5);
    assert.deepEqual(errors, []);
    await page.close();
  });

  const lessonDone = (page, id) => page.evaluate(id => { const s = JSON.parse(localStorage.getItem('tarih-atlas-v1')) || {}; s.completed = [...(s.completed || []), id]; localStorage.setItem('tarih-atlas-v1', JSON.stringify(s)); }, id);
  async function answer(page, pick) {
    await page.click(`.hw-option[data-i="${pick}"]`);
    await page.click('#hw-check'); await page.click('#hw-next');
  }

  await t.test('a study day fills the plan for the day: lesson, questions (mistakes go to the notebook), dates; then the day is done', async () => {
    const {page, errors} = await open('#homework', {store: {[KEY]: plan(), 'sana-ent-results': [result(2)]}});
    await page.waitForSelector('.hw-step');
    assert.deepEqual(await page.locator('.hw-step').evaluateAll(n => n.map(x => x.id)), ['hw-step-lesson', 'hw-step-ent', 'hw-step-dates']);
    assert.match(await page.locator('#hw-body').innerText(), /60/);
    const rec = (await stored(page)).days[today];
    assert.equal(await page.locator('#hw-step-lesson a.btn').getAttribute('href'), '#lesson/' + rec.lesson);
    for (const [k] of rec.qs.entries()) await answer(page, k === 0 ? 1 : 0);
    await page.waitForSelector('#hw-step-ent.hw-step-done');
    assert.match(await page.locator('#hw-step-ent').innerText(), /4\/5/);
    assert.equal((await stored(page, 'sana-ent-mistakes'))[rec.qs[0]], 1);
    for (const id of rec.ds) await answer(page, await page.evaluate(id => window.SANA_ENT_DATA.DATES.find(d => d.id === id).y, id));
    await page.waitForSelector('#hw-step-dates.hw-step-done');
    const mastery = await stored(page, 'sana-ent-dates');
    assert.ok(rec.ds.every(id => mastery[id] >= 1));
    let saved = (await stored(page)).days[today];
    assert.deepEqual([saved.done.q, saved.done.d, saved.done.lesson], [1, 1, undefined]);
    await lessonDone(page, rec.lesson);
    await page.goto(base + 'index.html#homework');
    await page.waitForSelector('#hw-step-lesson.hw-step-done');
    assert.equal((await stored(page)).days[today].done.lesson, 1);
    assert.ok((await stored(page)).read.includes(rec.lesson));
    await page.goto(base + 'index.html#ent-plan');
    await page.waitForSelector('.ep-today.ep-day-done');
    assert.match(await page.locator('.ep-today').innerText(), /5\/5/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a lesson finished long ago is read again and ticked by hand', async () => {
    const first = await open('#homework', {store: {[KEY]: plan(), 'sana-ent-results': [result(2)]}});
    await first.page.waitForSelector('.hw-step');
    const id = (await stored(first.page)).days[today].lesson;
    await first.page.close();
    const {page, errors} = await open('#homework', {store: {[KEY]: plan(), 'sana-ent-results': [result(2)], 'tarih-atlas-v1': {completed: [id]}}});
    await page.waitForSelector('#hw-step-lesson:not(.hw-step-done)');
    await page.click('[data-hw="read"]');
    await page.waitForSelector('#hw-step-lesson.hw-step-done');
    assert.equal((await stored(page)).days[today].done.lesson, 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the lesson of the plan opens in the «Терең» version when it has one', async () => {
    const {page, errors} = await open('#homework', {store: {[KEY]: plan(), 'sana-ent-results': [result(2)]}});
    await page.waitForSelector('#hw-step-lesson');
    const deep = (await stored(page, 'sana-homework-v1')).deep;
    await page.click('#hw-step-lesson a.btn');
    await page.waitForTimeout(400);
    assert.match(await page.evaluate(() => location.hash), /^#lesson\//);
    if (deep) assert.equal(await page.evaluate(() => localStorage.getItem('sana-deep-mode')), 'deep');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('on the day of the mock test the plan for the day is the test', async () => {
    const store = {[KEY]: plan({start: addDays(today, -6), created: addDays(today, -6)}), 'sana-ent-results': [result(6)]};
    const {page, errors} = await open('#homework', {store});
    await page.waitForSelector('.hw-step');
    assert.deepEqual(await page.locator('.hw-step').evaluateAll(n => n.map(x => x.id)), ['hw-step-mock']);
    await page.click('[data-hw="mock"]');
    await page.waitForSelector('.ent-test .ent-question');
    await page.close();
    const again = await open('#homework', {store: {...store, 'sana-ent-results': [result(6), result(0, 14)]}});
    await again.page.waitForSelector('#hw-step-mock.hw-step-done');
    assert.deepEqual([...errors, ...again.errors], []);
    await again.page.close();
  });

  await t.test('without Plus an old plan does not fill the day', async () => {
    const {page, errors} = await open('#homework', {plus: 0, store: {[KEY]: plan(), 'sana-ent-results': [result(2)]}});
    await page.waitForSelector('.hw-step');
    assert.deepEqual(await page.locator('.hw-step').evaluateAll(n => n.map(x => x.id)), ['hw-step-lesson', 'hw-step-ent']);
    assert.equal(await page.locator('#hw-step-lesson a.btn').getAttribute('href'), '#lesson/stone-botai');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('day seven is the weekly mock test; it shows done once a test is taken that day', async () => {
    const {page, errors} = await open('#ent-plan', {store: {[KEY]: plan({start: addDays(today, -6), created: addDays(today, -6)}), 'sana-ent-results': [result(6)]}});
    await page.waitForSelector('.ep-mock');
    assert.equal(await page.locator('.ep-mock [data-act="mock"]').count(), 1);
    await page.close();
    const again = await open('#ent-plan', {store: {[KEY]: plan({start: addDays(today, -6), created: addDays(today, -6)}), 'sana-ent-results': [result(6), result(0, 14)]}});
    await again.page.waitForSelector('.ep-mock.ep-day-done');
    assert.equal(await again.page.locator('.ep-chart span').count(), 2);
    assert.deepEqual([...errors, ...again.errors], []);
    await again.page.close();
  });

  await t.test('after the exam date the plan says so and offers a new one', async () => {
    const {page, errors} = await open('#ent-plan', {store: {[KEY]: plan({start: addDays(today, -30), created: addDays(today, -30), exam: addDays(today, -1)}), 'sana-ent-results': [result(30)]}});
    await page.waitForSelector('.ep-over');
    await page.click('.ep-over [data-act="reset"]');
    await page.waitForSelector('.ep-form');
    assert.equal(await stored(page), null);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('on a phone the page fits the screen', async () => {
    const {page, errors} = await open('#ent-plan', {viewport: {width: 390, height: 844}, store: {[KEY]: plan(), 'sana-ent-results': [result(2)]}});
    await page.waitForSelector('.ep-steps');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.evaluate(() => { location.hash = '#homework'; });
    await page.waitForSelector('.hw-option');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the ЕНТ page leads to the plan', async () => {
    const {page, errors} = await open('#ent', {plus: 0});
    await page.waitForSelector('.ent-page');
    assert.equal(await page.locator('.ent-page a[href="#ent-plan"]').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  });
});

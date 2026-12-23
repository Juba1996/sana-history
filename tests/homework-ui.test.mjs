/* The plan for the day in a real browser against dist/. Skipped where Playwright is not installed. */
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

test('the plan for the day in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, store = {}) {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/auth/me', r => r.fulfill({json: {enabled: true, clientId: 'x', user: null}}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => r.fulfill({status: 500, json: {error: 'unavailable'}}));
    await page.addInitScript(store => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, JSON.stringify(v));
    }, store);
    await page.goto(base + hash);
    await page.waitForTimeout(1200);
    return {page, errors};
  }
  const balance = page => page.evaluate(() => window.SANA_COINS.view().balance);
  const stored = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), key);
  async function answerAll(page, n = 3) { // a guest has no goal: three questions of the review
    for (let i = 0; i < n; i++) {
      await page.locator('.hw-option').first().click();
      await page.locator('#hw-check').click();
      await page.locator('#hw-next').click();
    }
    await page.waitForTimeout(300);
  }

  const today = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
  const doneHomework = () => ({day: today(), lesson: 'stone-botai', items: [{key: 'ent:ancient-1', kind: 'ent', ref: 'ancient-1'}],
    answers: {'ent:ancient-1': true}, paid: false});

  await t.test('a signed-in student is paid on the account even when sign-in is slow to answer', async () => {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}});
    const errors = [], calls = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/auth/me', async r => { await new Promise(x => setTimeout(x, 700));
      r.fulfill({json: {enabled: true, clientId: 'x', user: {name: 'Ая', email: 'a@example.com', picture: '', profile: true, admin: false}}}); });
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => {
      const p = new URL(r.request().url()).pathname;
      calls.push(r.request().method() + ' ' + p + ' ' + (r.request().postData() || ''));
      if (p.endsWith('/welcome')) return r.fulfill({status: 409, json: {error: 'already_welcomed'}});
      r.fulfill({json: {balance: 15, today: {earned: 15, cap: 100}, streak: 0, owned: [], log: [], welcomed: true, added: 15, bonus: 0, capped: false}});
    });
    await page.addInitScript(hw => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
      localStorage.setItem('tarih-atlas-v1', JSON.stringify({completed: ['stone-botai']}));
      localStorage.setItem('sana-homework-v1', JSON.stringify(hw));
    }, doneHomework());
    await page.goto(base + '#home');
    await page.waitForTimeout(2500);
    assert.ok(calls.some(c => c.startsWith('POST /api/coins/earn') && c.includes('"homework"')), calls.join('\n'));
    assert.ok(!calls.some(c => c.includes('/welcome')), 'nothing is paid into the guest wallet');
    assert.equal(await page.evaluate(() => localStorage.getItem('sana-coins-v1')), null);
    assert.equal((await stored(page, 'sana-homework-v1')).paid, true);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a plan already paid shows as paid; the homework of the older version still opens', async () => {
    const day = today();
    const {page, errors} = await open('#home', {'tarih-atlas-v1': {completed: ['stone-botai']}, 'sana-homework-v1': doneHomework(),
      'sana-coins-v1': {balance: 15, day, earnedToday: 15, gamesToday: 0, claimed: {lesson: [], unit: []}, lastHomework: day, owned: [], purchases: [], log: []}});
    assert.equal((await stored(page, 'sana-homework-v1')).paid, true);
    assert.match(await page.locator('#homework-card').innerText(), /Бүгін орындалды · \+15 Сана-коин/);
    assert.equal(await balance(page), 15);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a finished lesson is never the new lesson of the day', async () => {
    const {page, errors} = await open('#homework', {'tarih-atlas-v1': {completed: ['stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju']}});
    assert.equal((await stored(page, 'sana-homework-v1')).lesson, null);
    assert.equal(await page.locator('#hw-step-lesson').count(), 0);
    assert.equal(await page.locator('#hw-step-check a.btn').getAttribute('href'), '#checkpoint/history/ancient', 'the chapter is done: its check is the first step');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the plan is the main card of the home page: its steps in order and one button for the first of them', async () => {
    const {page, errors} = await open('#home', {'tarih-atlas-v1': {completed: ['stone-botai']}, 'sana-mistakes-v1': {'lesson:stone-botai:main': 1}});
    const card = page.locator('#homework-card');
    assert.match(await card.innerText(), /Күн жоспары/);
    assert.deepEqual(await card.locator('.hw-plan a').evaluateAll(n => n.map(a => [a.getAttribute('href'), a.querySelector('b').textContent])),
      [['#lesson/bronze-steppe', 'Жаңа сабақ'], ['#homework', 'Қатемен жұмыс'], ['#homework', 'Өткенді қайталау']]);
    assert.deepEqual(await card.locator('.hm-btn').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#lesson/bronze-steppe']);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('one step at a time: the mistakes, then the review; the lesson leads back to the plan', async () => {
    const {page, errors} = await open('#homework', {'tarih-atlas-v1': {completed: ['stone-botai', 'bronze-steppe', 'saka-issyk']}, 'sana-mistakes-v1': {'lesson:stone-botai:main': 1, 'lesson:stone-botai:practice': 2}});
    assert.deepEqual(await page.locator('.hw-step').evaluateAll(n => n.map(x => x.id)), ['hw-step-lesson', 'hw-step-fix', 'hw-step-review']);
    assert.equal(await page.locator('#hw-step-fix #hw-quiz').count(), 1);
    assert.equal(await page.locator('#hw-quiz').count(), 1);
    await answerAll(page, 2);
    assert.match(await page.locator('#hw-step-fix').innerText(), /[0-2]\/2/);
    assert.equal(await page.locator('#hw-step-review #hw-quiz').count(), 1);
    await page.goto(base + '#lesson/usun-kangju');
    await page.waitForTimeout(600);
    for (const [i, answer] of [[0, 0], [1, 1]]) {
      await page.locator(`#quiz input[value="${answer}"]`).check();
      await page.locator('#quiz #submit-answer').click();
      if (i === 0) await page.locator('#quiz #result button').click();
    }
    await page.waitForSelector('#quiz .win-actions');
    assert.equal(await page.locator('#quiz .win-actions .btn').getAttribute('href'), '#homework');
    assert.equal(await page.locator('#quiz .win-actions .btn').count(), 1);
    await page.locator('#quiz .win-actions .btn').click();
    await page.waitForSelector('#hw-step-lesson.hw-step-done');
    await answerAll(page, 2); // both questions of stone-botai were mistakes, so the review has the two other lessons
    assert.match(await page.locator('#hw-status').innerText(), /Бүгін орындалды · \+15 Сана-коин/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('answering the questions and finishing the lesson pays 15 once', async () => {
    const {page, errors} = await open('#homework', {'tarih-atlas-v1': {completed: ['stone-botai', 'bronze-steppe', 'saka-issyk']}});
    assert.equal((await stored(page, 'sana-homework-v1')).lesson, 'usun-kangju');
    assert.equal(await page.locator('#hw-step-lesson a.btn').getAttribute('href'), '#lesson/usun-kangju');
    await answerAll(page);
    assert.equal(await balance(page), 0, 'the lesson is not done yet');
    await page.goto(base + '#lesson/usun-kangju');
    await page.waitForTimeout(600);
    for (const [i, answer] of [[0, 0], [1, 1]]) {
      await page.locator(`#quiz input[value="${answer}"]`).check();
      await page.locator('#quiz #submit-answer').click();
      if (i === 0) await page.locator('#quiz #result button').click();
    }
    await page.waitForSelector('#quiz .completion-note');
    await page.goto(base + '#home');
    await page.waitForTimeout(800);
    assert.equal(await balance(page), 25);
    assert.match(await page.locator('#homework-card').innerText(), /Бүгін орындалды · \+15 Сана-коин/);
    const before = await stored(page, 'sana-homework-v1');
    assert.equal(before.paid, true);
    await page.reload();
    await page.waitForTimeout(1200);
    assert.equal(await balance(page), 25);
    assert.deepEqual(await stored(page, 'sana-homework-v1'), before);
    await page.goto(base + '#homework');
    await page.waitForTimeout(500);
    assert.equal(await page.locator('.hw-option').count(), 0, 'the answered questions stay answered');
    assert.equal(await balance(page), 25);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a fixed mistake leaves the notebook and pays 3', async () => {
    const {page, errors} = await open('#homework', {'sana-mistakes-v1': {'lesson:saka-issyk:main': 1}});
    const lesson = await page.evaluate(() => {
      const l = window.TARIH_COURSE.units.flatMap(u => u.lessons).find(l => l.id === 'saka-issyk');
      return {question: l.question, correct: l.correct};
    });
    assert.match(await page.locator('#hw-quiz').innerText(), new RegExp(lesson.question.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    await page.locator(`.hw-option[data-i="${lesson.correct}"]`).click();
    await page.locator('#hw-check').click();
    await page.waitForTimeout(300);
    assert.deepEqual(await stored(page, 'sana-mistakes-v1'), {});
    assert.equal(await balance(page), 3);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('an unknown term from the cards comes back as a question', async () => {
    const terms = JSON.parse(fs.readFileSync(path.join(dist, 'deep', 'saka-issyk.json'), 'utf8'));
    const cache = {'saka-issyk': {kk: terms.kk.terms, ru: terms.ru.terms}};
    const {page, errors} = await open('#homework', {'sana-mistakes-v1': {'term:saka-issyk:1': 1, 'term:nope:1': 2, 'term:usun-kangju:0': 3}, 'sana-term-cache': cache});
    const text = await page.locator('#hw-quiz').innerText();
    assert.ok(text.includes(`«${terms.kk.terms[1][0]}» деген не?`), text);
    assert.equal(await page.locator('.hw-option').count(), 3);
    await page.locator('.hw-option', {hasText: terms.kk.terms[1][1]}).click();
    await page.locator('#hw-check').click();
    await page.waitForTimeout(300);
    const left = await stored(page, 'sana-mistakes-v1');
    assert.ok(!('term:saka-issyk:1' in left), JSON.stringify(left));
    assert.equal(await balance(page), 3);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a wrong lesson answer is remembered', async () => {
    const {page, errors} = await open('#lesson/saka-issyk', {'tarih-atlas-v1': {completed: ['stone-botai', 'bronze-steppe']}});
    await page.locator('#quiz input[value="0"]').check();
    await page.locator('#quiz #submit-answer').click();
    await page.waitForTimeout(300);
    assert.ok(Object.hasOwn(await stored(page, 'sana-mistakes-v1') || {}, 'lesson:saka-issyk:main'));
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a locked next lesson does not block the plan', async () => {
    const {page, errors} = await open('#home', {'tarih-atlas-v1': {completed: ['stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju', 'yurt'], passedUnits: ['ancient']}});
    assert.match(await page.locator('#homework-card').innerText(), /Келесі сабақ тіркелгеннен кейін ашылады/);
    await page.goto(base + '#homework');
    await page.waitForTimeout(500);
    await answerAll(page);
    assert.equal(await balance(page), 15);
    assert.equal((await stored(page, 'sana-homework-v1')).paid, true);
    assert.deepEqual(errors, []);
    await page.close();
  });
});

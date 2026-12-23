/* The level check in a real browser against dist/. Skipped where Playwright is not installed. */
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

test('the level check in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, store = {}, viewport = {width: 1280, height: 900}) {
    const page = await browser.newPage({viewport});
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
  const stored = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), key);
  const ids = ['stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju'];
  const EXAM = '#checkpoint/history/ancient';
  /* answers the question on the screen; right=false is only for questions with options */
  const answer = async (page, right) => {
    const key = await page.locator('#exam-quiz form').getAttribute('data-key');
    const typed = await page.locator('.activity-host').count();
    if (typed) {
      const order = await page.locator('[data-order]').count(), left = await page.locator('[data-left]').count();
      for (let i = 0; i < order; i++) await page.locator(`[data-order="${i}"]`).click();
      for (let i = 0; i < left; i++) { await page.locator(`[data-left="${i}"]`).click(); await page.locator(`[data-right="${i}"]`).click(); }
    } else {
      const correct = await page.evaluate(k => window.SANA_CHECK_CORE.find(window.TARIH_COURSE.units.flatMap(u => u.lessons), k).q.correct, key);
      await page.locator(`#exam-quiz input[value="${right ? correct : (correct + 1) % 3}"]`).check();
    }
    await page.locator('#exam-quiz form > .btn').click();
    return {key, typed: !!typed};
  };
  /* the whole check with this many wrong answers */
  async function take(page, wrong) {
    const missed = [];
    const total = Number((await page.locator('.task-top span').innerText()).split('/')[1]);
    for (let i = 0; i < total; i++) {
      const typed = await page.locator('.activity-host').count(), bad = !typed && missed.length < wrong;
      const a = await answer(page, !bad);
      if (bad) missed.push(a.key);
    }
    await page.waitForSelector('.exam-win');
    return {missed, total};
  }

  await t.test('the rules first; nothing is said until the end; one attempt per question', async () => {
    const {page, errors} = await open(EXAM, {'tarih-atlas-v1': {completed: ids}});
    assert.match(await page.locator('.chk-rules').innerText(), /бір рет[\s\S]*кемінде 7/);
    await page.locator('[data-chk="start"]').click();
    assert.equal(await page.locator('.task-top span').innerText(), '1 / 10');
    assert.equal(await page.locator('#exam-quiz form > .btn').isDisabled(), true);
    while (await page.locator('.activity-host').count()) await answer(page, true);
    const at = Number((await page.locator('.task-top span').innerText()).split(' ')[0]);
    const {key} = await answer(page, false);
    assert.equal(await page.locator('.task-top span').innerText(), `${at + 1} / 10`, 'a wrong answer goes on like a right one');
    assert.equal(await page.locator('.task-correct, .lr-help, #feedback').count(), 0);
    assert.equal((await stored(page, 'sana-check-v1')).ancient.run.qa[key].ok, false);
    const legend = await page.locator('#exam-quiz legend').innerText();
    await page.reload(); await page.waitForSelector('#exam-quiz legend');
    assert.equal(await page.locator('#exam-quiz legend').innerText(), legend, 'a closed page goes on from the same question');
    assert.equal(await page.locator('.task-top span').innerText(), `${at + 1} / 10`);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('6 of 10: not passed, the answers are not shown, the mistakes come back, a new attempt is possible', async () => {
    const {page, errors} = await open(EXAM, {'tarih-atlas-v1': {completed: ids}});
    await page.locator('[data-chk="start"]').click();
    const {missed} = await take(page, 4);
    assert.match(await page.locator('.chk-score').innerText(), /6\/10/);
    assert.deepEqual((await stored(page, 'tarih-atlas-v1')).passedUnits || [], []);
    assert.equal(await page.locator('.lr-item').count(), 4);
    assert.equal(await page.locator('.lr-right, .lr-answer, .lr-reveal').count(), 0);
    assert.deepEqual(Object.keys(await stored(page, 'sana-mistakes-v1')).sort(), missed.map(k => 'lesson:' + k).sort());
    assert.match(await page.locator('.win-actions a').getAttribute('href'), /^#lesson\//);
    assert.deepEqual((await stored(page, 'sana-check-v1')).ancient.last.score, 6);
    await page.locator('[data-chk="start"]').click();
    assert.equal(await page.locator('.task-top span').innerText(), '1 / 10');
    await page.goto(base + '#path/history/ancient');
    await page.waitForTimeout(400);
    assert.match(await page.locator('.checkpoint-row p').innerText(), /басталды/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('7 of 10: passed once, the next level opens, the answers are explained', async () => {
    const {page, errors} = await open(EXAM, {'tarih-atlas-v1': {completed: ids}});
    await page.locator('[data-chk="start"]').click();
    await take(page, 3);
    assert.match(await page.locator('.chk-score').innerText(), /7\/10/);
    assert.deepEqual((await stored(page, 'tarih-atlas-v1')).passedUnits, ['ancient']);
    assert.equal(await page.locator('.lr-item').count(), 3);
    assert.equal(await page.locator('.lr-right').count(), 3);
    assert.equal(await page.locator('.win-actions a[href="#path/history/turkic"]').count(), 1);
    await page.goto(base + '#path/history/turkic'); await page.waitForTimeout(400);
    assert.equal(await page.locator('.node.playable a').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a level passed before stays passed when a repeat fails; the check stays closed before the lessons', async () => {
    const {page} = await open(EXAM, {'tarih-atlas-v1': {completed: ids, passedUnits: ['ancient']}});
    await page.locator('[data-chk="start"]').click();
    await take(page, 5);
    assert.deepEqual((await stored(page, 'tarih-atlas-v1')).passedUnits, ['ancient']);
    await page.close();
    const early = await open(EXAM, {'tarih-atlas-v1': {completed: ids.slice(0, 3)}});
    assert.equal(await early.page.locator('#exam-quiz').count(), 0);
    assert.equal(await early.page.locator('.path-page').count(), 1);
    await early.page.close();
  });

  await t.test('the phone, in Russian: translated, and no sideways scroll', async () => {
    const {page, errors} = await open(EXAM, {'tarih-atlas-v1': {completed: ids}}, {width: 360, height: 740});
    await page.evaluate(() => window.SANA_I18N.setLang('ru')); await page.waitForTimeout(900);
    assert.match(await page.locator('.chk-rules').innerText(), /одна попытка/);
    await page.locator('[data-chk="start"]').click();
    for (let i = 0; i < 10; i++) {
      await page.waitForTimeout(80);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'question ' + (i + 1));
      assert.doesNotMatch(await page.locator('#exam-quiz').innerText(), /[әғқңөұүһі]{1}[а-я]*(ды|ңыз|дың|лау)\b/i);
      await answer(page, i > 4);
    }
    await page.waitForSelector('.exam-win');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    await page.close();
  });
});

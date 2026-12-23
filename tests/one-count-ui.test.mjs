/* One clear count: a level is a part of the course, progress is lessons (docs/superpowers/specs/2026-12-23-one-count-design.md). */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {trackUnits} from '../server/course-ids.mjs';

let chromium = null;
try { ({chromium} = createRequire(import.meta.url)('playwright')); } catch {}
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const ANCIENT = ['stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju'];

test('one clear count in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {completed = [], passedUnits = [], lang = 'ru', role = 'student'} = {}) {
    const context = await browser.newContext({viewport: {width: 390, height: 844}, reducedMotion: 'reduce'}), page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/**', r => {
      const p = new URL(r.request().url()).pathname;
      if (p === '/api/auth/me') return r.fulfill({json: {enabled: true, clientId: 'x', user: {name: 'Зере', email: 's@example.com', picture: '', profile: true, role, goal: 'school', admin: false}}});
      if (p === '/api/progress') return r.fulfill({json: {data: null, updatedAt: 0}});
      if (p === '/api/coins') return r.fulfill({json: {balance: 40, today: {earned: 0, cap: 100}, streak: 0, owned: [], log: [], welcomed: true}});
      r.fulfill({status: 500, json: {}});
    });
    await page.addInitScript(({lang, atlas}) => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', lang);
      localStorage.setItem('tarih-atlas-v1', JSON.stringify(atlas));
    }, {lang, atlas: {completed, passedUnits}});
    await page.goto(base + hash);
    await page.waitForFunction(() => window.SANA_LATER?.ready && window.SANA_AUTH?.known);
    await page.waitForTimeout(500);
    return {page, end: async () => { assert.deepEqual(errors, []); await context.close(); }};
  }
  const text = (page, sel) => page.locator(sel).innerText();
  const EXTRA = /(?<![а-яё])(очк|опыт)|ұпай|experience|\bpoints?\b/i;

  await t.test('the own page: lessons, the level in each track, coins; no level or points of the student', async () => {
    const {page, end} = await open('#me', {completed: [...ANCIENT, 'first-khaganate'], passedUnits: ['ancient']});
    const card = await text(page, '.me-card');
    assert.match(card, /Пройдено уроков: 5 из 74/);
    assert.match(card, /История Казахстана: уровень 2 из 9/); assert.match(card, /Тюркская эпоха/);
    assert.match(card, /Традиции и культура: уровень 1 из 12/);
    assert.match(card, /Сана-коинов: 40/);
    assert.doesNotMatch(card, EXTRA); assert.doesNotMatch(card, /Уровень \d+,/);
    assert.deepEqual(await page.locator('.me-tracks a').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#path/history/turkic', '#path/culture/' + trackUnits.culture[0]]);
    assert.equal(await page.locator('#user-level').count(), 0);
    assert.equal((await text(page, '.me')).match(/коинов/g).length, 1, 'the coins are counted in one place');
    await end();
    for (const [lang, line] of [['kk', /Қазақстан тарихы: 2-деңгей, барлығы 9/], ['en', /level 2 of 9/]]) {
      const one = await open('#me', {lang, completed: ANCIENT, passedUnits: ['ancient']});
      assert.match(await text(one.page, '.me-card'), line); assert.doesNotMatch(await text(one.page, '.me-card'), EXTRA);
      await one.end();
    }
  });

  await t.test('a whole track passed says so; a teacher has no progress of a student', async () => {
    const a = await open('#me', {passedUnits: trackUnits.history});
    assert.match(await text(a.page, '.me-card'), /История Казахстана: все уровни пройдены/);
    await a.end();
    const b = await open('#me', {role: 'teacher'});
    assert.equal(await b.page.locator('.me-tracks').count(), 0);
    await b.end();
  });

  await t.test('the home card names the level and the lesson in it', async () => {
    const {page, end} = await open('#home', {completed: ANCIENT.slice(0, 2)});
    assert.match(await text(page, '.hm-part'), /Древний Казахстан[\s\S]*Уровень 1, урок 3 из 4/);
    assert.match(await page.locator('.hm-path').getAttribute('aria-label'), /уровн/);
    await end();
    const kk = await open('#home', {lang: 'kk', completed: ANCIENT.slice(0, 2)});
    assert.match(await text(kk.page, '.hm-part'), /1-деңгей, 3-сабақ/);
    assert.doesNotMatch(await kk.page.locator('.hm-path').getAttribute('aria-label'), /тарау/i);
    await kk.end();
  });

  await t.test('the finish of a lesson gives coins, no points', async () => {
    const {page, end} = await open('#lesson/saka-issyk', {completed: ANCIENT.slice(0, 2)});
    for (const [i, answer] of [[0, 1], [1, 2]]) {
      await page.locator(`#quiz input[value="${answer}"]`).check(); await page.locator('#quiz #submit-answer').click();
      if (i === 0) await page.locator('#quiz #result button').click();
    }
    await page.waitForSelector('#quiz .completion-note'); await page.waitForTimeout(200);
    assert.equal(await text(page, '#quiz .completion-note'), 'Награда: 10 Сана-коинов.');
    await end();
  });

  await t.test('the horse grows by lessons, in the same places as before', async () => {
    for (const [lang, n, seen, stage] of [['ru', 0, /Пройдено уроков: 0[\s\S]*До следующего этапа осталось уроков: 1/, 1], ['ru', 3, /Пройдено уроков: 3[\s\S]*осталось уроков: 2/, 2],
      ['ru', 5, /Пройдено уроков: 5/, 3], ['kk', 5, /Өтілген сабақ: 5/, 3], ['en', 1, /Lessons done: 1[\s\S]*Lessons left until the next stage: 4/, 2]]) {
      const {page, end} = await open('#shop', {lang, completed: [...ANCIENT, 'first-khaganate'].slice(0, n)});
      await page.waitForSelector('.rw-pet-info'); await page.waitForTimeout(300);
      const info = await text(page, '.rw-pet-info');
      assert.match(info, seen, `${lang} ${n}`); assert.doesNotMatch(info, EXTRA, `${lang} ${n}`);
      assert.equal(await page.locator('.rw-stages .rw-reached').count(), stage);
      await end();
    }
  });

  await t.test('strength of an opponent is not called a level', async () => {
    const {page, end} = await open('#chess', {completed: ANCIENT});
    await page.waitForSelector('.ce-launch');
    assert.match(await text(page, '.ce-launch'), /Сила соперника/);
    await end();
  });
});

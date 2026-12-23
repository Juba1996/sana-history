/* Order for the teacher: one page, one job (docs/superpowers/specs/2026-12-23-teacher-order-design.md). */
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
const HW = (id, lesson, created) => ({id: id.repeat(16), lessons: [lesson], questions: ['ancient-1', 'ancient-2'], due: day(3), created});

test('order for the teacher in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  const two = () => ({
    ABCDEF: {name: '9 А', created: 1, students: [{id: '1'.repeat(16), name: 'Әли', joined: 1, results: [], homework: {['a'.repeat(16)]: {first: 1, t: 1, score: 2, total: 2, wrong: [], lessons: ['stone-botai']}}}], homework: [HW('a', 'stone-botai', 10)]},
    GHJKLM: {name: '9 Ә', created: 2, students: [], homework: [HW('b', 'saka-issyk', 20)]}});

  async function open(hash, {classes = two(), role = 'teacher', lang = 'ru', width = 390, broken = ''} = {}) {
    const context = await browser.newContext({viewport: {width, height: 844}, reducedMotion: 'reduce'}), page = await context.newPage(), errors = [], calls = [];
    page.setDefaultTimeout(8000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/**', r => {
      const p = new URL(r.request().url()).pathname, method = r.request().method(), body = r.request().postDataJSON?.() ?? null;
      if (p === '/api/auth/me') return r.fulfill({json: {enabled: true, clientId: 'x', user: role ? {name: 'Айгүл', email: 't@example.com', picture: '', profile: true, role, goal: 'school', admin: false} : null}});
      if (p === '/api/progress') return r.fulfill({json: {data: null, updatedAt: 0}});
      if (!p.startsWith('/api/class')) return r.fulfill({status: 404, json: {}});
      if (!role) return r.fulfill({status: 401, json: {}});
      const [, , , code, what, id] = p.split('/'), c = classes[code];
      if (method !== 'GET') calls.push([method, p, body]);
      if (!code) return r.fulfill({json: {teacher: {name: 'Айгүл'}, classes: Object.entries(classes).map(([code, c]) => ({code, name: c.name, created: c.created}))}});
      if (!c || code === broken) return r.fulfill({status: 500, json: {}});
      if (method === 'GET') return r.fulfill({json: {class: {code, name: c.name, created: c.created}, students: c.students, homework: c.homework, daybattles: [], livebattles: []}});
      if (method === 'POST' && what === 'homework') { const hw = {id: 'c'.repeat(16), ...body, created: 30}; c.homework.unshift(hw); return r.fulfill({status: 201, json: {homework: hw}}); }
      if (method === 'DELETE' && what === 'homework') { c.homework = c.homework.filter(h => h.id !== id); return r.fulfill({json: {ok: true}}); }
      r.fulfill({status: 404, json: {}});
    });
    await page.addInitScript(lang => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', lang);
    }, lang);
    await page.goto(base + hash);
    await page.waitForFunction(() => window.SANA_LATER?.ready && window.SANA_AUTH?.known);
    await page.waitForTimeout(500);
    return {page, calls, end: async () => { assert.deepEqual(errors, []); await context.close(); }};
  }
  const text = (page, sel) => page.locator(sel).innerText();
  const FORMS = ['.cls-new', '.cls-hw-new', '.cls-slides-new'];
  const shown = async page => { const out = []; for (const f of FORMS) if (await page.locator(f).count()) out.push(f); return out; };

  await t.test('classes, homework and slides are three pages, each with one job', async () => {
    for (const [hash, name, form] of [['#class', 'Классы', '.cls-new'], ['#class/-/homework', 'Задания', '.cls-hw-new'], ['#class/-/slides', 'Презентации', '.cls-slides-new']]) {
      const {page, end} = await open(hash);
      await page.waitForSelector(form);
      assert.equal(await text(page, 'h1'), name); assert.deepEqual(await shown(page), [form], hash);
      assert.match(await page.title(), new RegExp(name));
      assert.equal(await page.evaluate(() => scrollY), 0, 'opens at the top');
      await end();
    }
  });

  await t.test('homework: the class is chosen, one class is chosen by itself; the list shows every class, newest first', async () => {
    const {page, calls, end} = await open('#class/-/homework');
    await page.waitForSelector('.cls-hw-item');
    const items = await page.locator('.cls-hw-item summary').allInnerTexts();
    assert.equal(items.length, 2); assert.match(items[0], /9 Ә/); assert.match(items[1], /9 А[\s\S]*1\/1/);
    await page.locator('.cls-hw-new select[name="lesson"]').first().selectOption('usun-kangju');
    await page.locator('.cls-hw-new button[type="submit"]').click();
    assert.equal(calls.length, 0, 'without a class nothing is sent');
    await page.locator('.cls-hw-new select[name="class"]').selectOption('ABCDEF');
    await page.locator('.cls-hw-new button[type="submit"]').click();
    await page.waitForFunction(() => document.querySelectorAll('.cls-hw-item').length === 3);
    assert.equal(calls.length, 1); assert.equal(calls[0][1], '/api/class/ABCDEF/homework'); assert.deepEqual(calls[0][2].lessons, ['usun-kangju']);
    assert.match(await text(page, '.cls-hw-item:first-of-type summary'), /9 А/);
    await end();
    const one = await open('#class/-/homework', {classes: {ABCDEF: two().ABCDEF}});
    await one.page.waitForSelector('.cls-hw-new');
    assert.equal(await one.page.locator('.cls-hw-new select[name="class"]').count(), 0);
    assert.match(await text(one.page, '.cls-hw-new'), /9 А/);
    assert.match(one.page.url(), /#class\/-\/homework$/);
    await one.end();
  });

  await t.test('no classes yet: homework says to make one; one class that does not load does not hide the others', async () => {
    const a = await open('#class/-/homework', {classes: {}});
    assert.equal(await a.page.locator('.cls-hw-new').count(), 0);
    assert.equal(await a.page.locator('.cls-out a[href="#class/-/teacher"]').count(), 1);
    await a.end();
    const b = await open('#class/-/homework', {broken: 'GHJKLM'});
    await b.page.waitForSelector('.cls-hw-item');
    assert.equal(await b.page.locator('.cls-hw-item').count(), 1);
    assert.match(await text(b.page, '.cls-out'), /Не загрузился класс: 9 Ә/);
    await b.end();
  });

  await t.test('one class: students, homework and the battle are tabs', async () => {
    const {page, end} = await open('#class/ABCDEF');
    await page.waitForSelector('.cls-tabs');
    assert.equal(await text(page, 'h1'), '9 А');
    assert.deepEqual(await page.locator('.cls-tabs a').evaluateAll(n => n.map(a => [a.getAttribute('href'), a.textContent.trim(), a.getAttribute('aria-current')])),
      [['#class/ABCDEF', 'Ученики', 'page'], ['#class/ABCDEF/homework', 'Задания', null], ['#class/ABCDEF/battle', 'Битва', null]]);
    assert.equal(await page.locator('.cls-code-card').count(), 1); assert.match(await text(page, '.cls-table'), /Әли/);
    assert.equal(await page.locator('.cls-hw-new, .cb-new').count(), 0);
    await page.locator('.cls-tabs a').nth(1).click(); await page.waitForSelector('.cls-hw-new');
    assert.equal(await page.locator('.cls-hw-item').count(), 1); assert.equal(await page.locator('.cls-code-card, .cb-new').count(), 0);
    await page.locator('.cls-tabs a').nth(2).click(); await page.waitForSelector('.cb-new');
    assert.equal(await page.locator('.cls-code-card, .cls-hw-new').count(), 0);
    await end();
  });

  await t.test('a lesson: set it to a class, show the slides, ask the AI helper; the menu says «Уроки»', async () => {
    const {page, calls, end} = await open('#lesson/saka-issyk');
    assert.deepEqual(await page.locator('#tabbar [aria-current]').evaluateAll(n => n.map(a => a.textContent.trim())), ['Уроки']);
    assert.deepEqual(await page.locator('.teach-bar a').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#class/-/homework/saka-issyk', '#slides/saka-issyk/ru', '#teacher-ai/saka-issyk']);
    assert.equal(await page.locator('a[href^="#slides/saka-issyk"]').count(), 1);
    assert.equal(await page.locator('.reward-list').count(), 0, 'no reward block for a teacher');
    const [bar, read] = await page.evaluate(() => ['.teach-bar', '#reading-text'].map(s => document.querySelector(s).getBoundingClientRect().top));
    assert.ok(bar < read, 'above the text');
    await page.locator('.teach-bar a').first().click(); await page.waitForSelector('.cls-hw-new');
    assert.equal(await page.locator('.cls-hw-new select[name="lesson"]').first().inputValue(), 'saka-issyk');
    await page.locator('.cls-hw-new select[name="class"]').selectOption('GHJKLM');
    await page.locator('.cls-hw-new button[type="submit"]').click();
    await page.waitForFunction(() => document.querySelectorAll('.cls-hw-item').length === 3);
    assert.deepEqual(calls[0][2].lessons, ['saka-issyk']);
    assert.equal(await page.locator('.cls-hw-new select[name="lesson"]').first().inputValue(), '', 'the form is empty again, so the same homework is not set twice');
    await end();
    const ai = await open('#teacher-ai/saka-issyk');
    assert.equal(await ai.page.locator('#tai-lesson').inputValue(), 'saka-issyk');
    await ai.end();
    const pupil = await open('#lesson/stone-botai', {role: 'student'});
    assert.equal(await pupil.page.locator('.teach-bar').count(), 0);
    assert.doesNotMatch(await text(pupil.page, '.lesson-aside'), /опыт/);
    await pupil.end();
  });

  await t.test('the menu: five places on a computer, on a phone the AI helper is on the home page and in «Я»', async () => {
    for (const lang of ['kk', 'ru', 'en']) for (const width of [360, 900, 1280]) {
      const {page, end} = await open('#home', {lang, width});
      assert.deepEqual(await page.locator('#mast [data-nav]').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#class', '#class/-/homework', '#path/history', '#class/-/slides', '#teacher-ai']);
      assert.deepEqual(await page.locator('#tabbar a').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#class', '#class/-/homework', '#path/history', '#class/-/slides', '#me']);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, lang + width);
      if (width > 820) assert.equal(await page.locator('#mast .nav a').evaluateAll(n => new Set(n.map(a => Math.round(a.getBoundingClientRect().top))).size), 1, 'one row ' + lang + width);
      if (width > 820) assert.equal(await page.locator('#mast .nav a').evaluateAll(n => n.every(a => a.getClientRects().length === 1 && a.offsetHeight < 60)), true, 'no word wraps ' + lang + width);
      await page.waitForSelector('.hm-act[href="#class/-/homework"]'); assert.equal(await page.locator('.hm-act[href="#teacher-ai"]').count(), 1);
      await page.evaluate(() => { location.hash = '#path/history'; }); await page.waitForSelector('.path-page');
      assert.equal(await page.locator('.sec-tabs').count(), 0, 'no student tabs');
      await page.evaluate(() => { location.hash = '#me'; }); await page.waitForSelector('.me-row');
      assert.equal(await page.locator('.me-row[href="#teacher-ai"]').count(), 1);
      await end();
    }
  });

  await t.test('somebody with classes and the student\'s menu gets links between the pages; a guest is asked to sign in', async () => {
    const {page, end} = await open('#class/-/teacher', {role: 'parent'});
    await page.waitForSelector('.cls-new');
    assert.deepEqual(await page.locator('.cls-tabs a').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#class/-/teacher', '#class/-/homework', '#class/-/slides', '#teacher-ai']);
    await end();
    const own = await open('#class'); await own.page.waitForSelector('.cls-new');
    assert.equal(await own.page.locator('.cls-tabs').count(), 0); await own.end();
    for (const hash of ['#class/-/homework', '#class/-/slides']) { const guest = await open(hash, {role: ''}); assert.deepEqual(await shown(guest.page), [], hash); assert.ok(await guest.page.locator('#main button').count() > 0, hash); await guest.end(); }
  });
});

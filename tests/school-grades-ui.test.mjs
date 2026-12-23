/* Lessons by school class (docs/superpowers/specs/2026-12-23-lessons-by-class-design.md). */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

let chromium = null;
try { ({chromium} = createRequire(import.meta.url)('playwright')); } catch {}
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dist = path.join(root, 'dist');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2'};

test('the list by class: every lesson is known, every paragraph is a paragraph', () => {
  const window = {}, box = vm.createContext({window});
  for (const f of ['lessons.js', 'early.js', 'late.js', 'culture.js', 'new-sections.js', 'activity-bank.js', 'history-sources.js', 'curriculum.js', 'school-grades.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), box, {filename: f});
  const {BOOKS, gradeOf} = window.SANA_GRADES, LIST = JSON.parse(JSON.stringify(window.SANA_GRADES.LIST)), all = new Set(window.TARIH_COURSE.lessonLocation.keys());
  assert.deepEqual(Object.keys(LIST), ['5', '6', '7', '8', '9', '10', '11']);
  for (const [grade, rows] of Object.entries(LIST)) {
    assert.ok(BOOKS[grade].name && /^https:\/\/okulyk\.kz\/istorija-kazahstana\/\d+\/$/.test(BOOKS[grade].url), grade);
    assert.ok(rows.length >= 4, `grade ${grade} has lessons`);
    assert.equal(new Set(rows.map(r => r[0])).size, rows.length, `grade ${grade}: a lesson once`);
    for (const [id, para] of rows) { assert.ok(all.has(id), id); assert.match(para, /^\d+(\.\d+)?(–\d+(\.\d+)?)?(, \d+(\.\d+)?(–\d+(\.\d+)?)?)*$/, id); }
    const first = rows.map(r => parseFloat(r[1]));
    assert.deepEqual(first, [...first].sort((a, b) => a - b), `grade ${grade}: the order of the textbook`);
  }
  /* every lesson of the history track has a place in grades 5–9 */
  const main = new Set([5, 6, 7, 8, 9].flatMap(g => LIST[g].map(r => r[0])));
  assert.deepEqual([...window.TARIH_COURSE.tracks[0].units.flatMap(u => u.lessons).map(l => l.id).filter(id => !main.has(id))], []);
  /* the periods of the present editions */
  for (const [id, grade] of [['stone-botai', 5], ['khanate', 6], ['kenesary-movement', 7], ['revolt-1916', 8], ['wartime-homefront', 8], ['virgin-lands', 9], ['independence', 9]]) assert.ok(LIST[grade].some(r => r[0] === id), `${id} in ${grade}`);
  for (const [name, grade] of [['9 А', 9], ['11 «А»', 11], ['7Б', 7], [' 5 «В»', 5], ['ҰБТ тобы №7', null], ['4 А', null], ['12 А', null], ['110', null], ['', null]]) assert.equal(gradeOf(name), grade, name);
});

test('lessons by class in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {names = ['9 А', '6 Ә'], role = 'teacher', lang = 'ru', width = 390} = {}) {
    const context = await browser.newContext({viewport: {width, height: 844}, reducedMotion: 'reduce'}), page = await context.newPage(), errors = [];
    const codes = ['ABCDEF', 'GHJKLM'];
    page.setDefaultTimeout(8000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/**', r => {
      const p = new URL(r.request().url()).pathname;
      if (p === '/api/auth/me') return r.fulfill({json: {enabled: true, clientId: 'x', user: {name: 'Айгүл', email: 't@example.com', picture: '', profile: true, role, goal: 'school', admin: false}}});
      if (p === '/api/progress') return r.fulfill({json: {data: null, updatedAt: 0}});
      if (p === '/api/class') return r.fulfill({json: {teacher: {name: 'Айгүл'}, classes: names.map((name, i) => ({code: codes[i], name, created: i + 1}))}});
      const i = codes.indexOf(p.split('/')[3]);
      if (p.startsWith('/api/class/') && names[i]) return r.fulfill({json: {class: {code: codes[i], name: names[i], created: i + 1}, students: [], homework: [], daybattles: [], livebattles: []}});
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
    await page.waitForTimeout(400);
    return {page, end: async () => { assert.deepEqual(errors, []); await context.close(); }};
  }
  const ids = page => page.locator('.gr-list.by-book .gr-row').evaluateAll(n => n.map(r => r.dataset.lesson));

  await t.test('«Уроки» in the menu: choose a class, see its lessons, the choice is remembered', async () => {
    const {page, end} = await open('#class');
    await page.locator('#tabbar [data-tab="lessons"]').click();
    await page.waitForSelector('.gr-pick');
    assert.equal(await page.locator('h1').innerText(), 'Уроки');
    assert.deepEqual(await page.locator('.gr-pick a').evaluateAll(n => n.map(a => a.getAttribute('href'))), [5, 6, 7, 8, 9, 10, 11].map(g => '#grade/' + g));
    assert.equal(await page.locator('.gr-row').count(), 0, 'nothing is guessed before a class is chosen');
    assert.deepEqual(await page.locator('.gr-course a').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#path/history', '#path/culture']);
    await page.locator('.gr-pick a[href="#grade/7"]').click();
    await page.waitForSelector('.gr-row');
    assert.equal(await page.locator('.gr-pick [aria-current]').innerText(), '7');
    assert.deepEqual(await ids(page), await page.evaluate(() => window.SANA_GRADES.LIST[7].map(r => r[0])));
    assert.match(await page.title(), /7 класс/);
    const row = page.locator('.gr-row[data-lesson="kenesary-movement"]');
    assert.match(await row.innerText(), /§ 27/);
    assert.deepEqual(await row.locator('a').evaluateAll(n => n.map(a => a.getAttribute('href'))), ['#lesson/kenesary-movement', '#class/-/homework/kenesary-movement', '#slides/kenesary-movement/ru']);
    assert.deepEqual(await page.locator('#tabbar [aria-current]').evaluateAll(n => n.map(a => a.dataset.tab)), ['lessons']);
    /* what no textbook names is offered, not hidden and not guessed */
    const rest = await page.locator('.gr-any .gr-row').evaluateAll(n => n.map(r => r.dataset.lesson));
    const known = await page.evaluate(() => { const L = Object.values(window.SANA_GRADES.LIST).flat().map(r => r[0]); return {named: [...new Set(L)], all: [...window.TARIH_COURSE.lessonLocation.keys()]}; });
    assert.deepEqual([...rest].sort(), known.all.filter(id => !known.named.includes(id)).sort());
    /* the page tells where the list comes from and who has not checked it */
    assert.match(await page.locator('.gr-source').innerText(), /учебник[\s\S]*Проверьте/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no sideways scroll');
    await page.locator('#tabbar [data-tab="homework"]').click();
    await page.locator('#tabbar [data-tab="lessons"]').click();
    await page.waitForSelector('.gr-row');
    assert.equal(await page.locator('.gr-pick [aria-current]').innerText(), '7');
    await end();
  });

  await t.test('setting a lesson: the form has it chosen; the lessons of the class come first', async () => {
    const {page, end} = await open('#grade/9', {names: ['9 А']});
    await page.locator('.gr-row[data-lesson="virgin-lands"] .outline-btn').click();
    await page.waitForSelector('.cls-hw-new');
    const select = page.locator('.cls-hw-new select[name="lesson"]').first();
    assert.equal(await select.inputValue(), 'virgin-lands');
    const groups = await select.locator('optgroup').evaluateAll(n => n.map(g => [g.label, [...g.children].map(o => o.value)]));
    const nine = await page.evaluate(() => window.SANA_GRADES.LIST[9].map(r => r[0]));
    assert.equal(groups[0][0], '9 класс, по учебнику'); assert.deepEqual(groups[0][1], nine);
    const all = groups.flatMap(g => g[1]);
    assert.equal(all.length, 74); assert.equal(new Set(all).size, 74, 'no lesson twice, none lost');
    assert.ok(groups.every(g => g[1].length), 'no empty group');
    await page.goto(base + '#class/-/slides'); await page.waitForSelector('.cls-slides-new');
    assert.equal(await page.locator('.cls-slides-new optgroup').first().getAttribute('label'), '9 класс, по учебнику');
    await end();
  });

  await t.test('two classes of different years: both groups stand first; a group without a year changes nothing', async () => {
    const a = await open('#class/-/homework');
    await a.page.waitForSelector('.cls-hw-new');
    assert.deepEqual((await a.page.locator('.cls-hw-new select[name="lesson"]').first().locator('optgroup').evaluateAll(n => n.map(g => g.label))).slice(0, 2), ['6 класс, по учебнику', '9 класс, по учебнику']);
    await a.end();
    const b = await open('#class/-/homework', {names: ['Группа ЕНТ №7']});
    await b.page.waitForSelector('.cls-hw-new');
    assert.equal(await b.page.locator('.cls-hw-new select[name="lesson"]').first().locator('optgroup').first().getAttribute('label'), 'Древний Казахстан');
    await b.end();
  });

  await t.test('a wrong number, a student, three languages, a computer', async () => {
    const wrong = await open('#grade/4');
    assert.equal(await wrong.page.locator('.gr-pick a').count(), 7); assert.equal(await wrong.page.locator('.gr-row').count(), 0);
    await wrong.end();
    const pupil = await open('#grade/7', {role: 'student'});
    assert.equal(await pupil.page.locator('.gr-row').count(), 0);
    assert.equal(await pupil.page.locator('#main a[href^="#path/"]').count(), 1);
    await pupil.end();
    for (const [lang, h1, set] of [['kk', 'Сабақтар', 'Сыныпқа беру'], ['en', 'Lessons', 'Set to a class']]) {
      const x = await open('#grade/11', {lang, width: 1280});
      assert.equal(await x.page.locator('h1').innerText(), h1);
      assert.equal((await x.page.locator('.gr-row .outline-btn').first().innerText()).trim(), set);
      if (lang === 'en') assert.doesNotMatch(await x.page.locator('.gr-page').innerText(), /[А-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһ]/);
      await x.end();
    }
  });
});

/* Open lessons and a plan that stays on its way (docs/superpowers/specs/2026-12-23-open-lessons-design.md), in a real browser against dist/.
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

test('open lessons in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, progress = {}, user = USER('student')) {
    const context = await browser.newContext({viewport: {width: 390, height: 844}}), page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/**', r => {
      const p = new URL(r.request().url()).pathname;
      if (p === '/api/auth/me') return r.fulfill({json: {enabled: true, clientId: 'x', user}});
      if (p === '/api/progress') return r.fulfill({json: {data: null, updatedAt: 0}});
      r.fulfill({status: 500, json: {error: 'unavailable'}});
    });
    await page.addInitScript(progress => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'ru');
      localStorage.setItem('tarih-atlas-v1', JSON.stringify(progress));
    }, progress);
    await page.goto(base + hash);
    await page.waitForFunction(() => window.SANA_LATER?.ready && window.SANA_AUTH?.known);
    await page.waitForTimeout(400);
    const go = async h => { await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(400); };
    const done = async () => { assert.deepEqual(errors, []); await context.close(); };
    return {page, go, done, text: sel => page.locator(sel).first().innerText()};
  }
  const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('tarih-atlas-v1')));
  const units = page => page.evaluate(() => Object.fromEntries(window.TARIH_COURSE.units.map(u => [u.id, u.lessons.map(l => l.id)])));

  await t.test('every lesson of a later level opens from the learning path; nothing says «locked»', async () => {
    const {page, go, done, text} = await open('#path/history/khanate-era');
    const lessons = (await units(page))['khanate-era'];
    assert.deepEqual(await page.locator('.lesson-nodes a').evaluateAll(n => n.map(a => a.getAttribute('href'))), lessons.map(id => '#lesson/' + id));
    assert.equal(await page.locator('.node.sealed, .level-state.locked, .unit-pick.locked').count(), 0);
    assert.equal(await page.locator('.level-state').isVisible(), false, 'the plan is not here');
    assert.deepEqual(await page.locator('.node-state').allInnerTexts(), Array(4).fill('Читать'));
    assert.ok(await page.locator('.unit-pick.selected').evaluate(n => { const a = n.getBoundingClientRect(), b = n.closest('ol').getBoundingClientRect(); return a.left >= b.left - 1 && a.right <= b.right + 1; }), 'the chosen level is in sight');
    assert.doesNotMatch(await text('#main'), /закрыт|undefined|чтобы открыть/i);
    await page.locator('.lesson-nodes a').nth(2).click();
    await page.waitForSelector('.lesson-page');
    assert.equal(await page.evaluate(() => location.hash), '#lesson/' + lessons[2]);
    await go('#path/history/khanate-era');
    assert.equal(await page.locator('.checkpoint-row.ready').count(), 0, 'the check waits for the lessons of its level');
    await done();
  });

  await t.test('a level read before the first one can be checked, and stays passed', async () => {
    const {page: first, done: over} = await open('#home'), all = await units(first);
    await over();
    const {page, go, done, text} = await open('#path/history/khanate-era', {completed: all['khanate-era']});
    assert.equal(await page.locator('.checkpoint-row.ready a').getAttribute('href'), '#checkpoint/history/khanate-era');
    await page.locator('.checkpoint-row.ready a').click();
    await page.waitForSelector('[data-chk="start"]');
    await done();
    const again = await open('#path/history/khanate-era', {completed: all['khanate-era'], passedUnits: ['khanate-era']});
    assert.match(await again.text('.level-state'), /Сдано/);
    await again.go('#certs');
    assert.deepEqual(await again.page.evaluate(() => TARIH_COURSE.tracks[0].units.filter(u => TARIH_COURSE.unitState(TARIH_COURSE.tracks[0], u, {passedUnits: ['khanate-era'], completed: []}) === 'passed').map(u => u.id)), ['khanate-era']);
    /* the plan is still at the first level */
    await again.go('#home');
    assert.match(await again.text('.hm-part'), /Древний Казахстан/);
    await again.done();
  });

  await t.test('a look at the other track, or a lesson from it, does not move the plan', async () => {
    const {page, go, done, text} = await open('#home', {completed: ANCIENT.slice(0, 2)});
    assert.match(await text('.hm-part'), /Древний Казахстан[\s\S]*Урок 3 из 4/);
    await go('#path/culture');
    assert.match(await text('.path-board'), /Гостеприимство/);
    await page.evaluate(() => localStorage.removeItem('sana-homework-v1'));
    await go('#home');
    assert.match(await text('.hm-part'), /Древний Казахстан[\s\S]*Урок 3 из 4/);
    assert.equal(await page.locator('.hm-lead a[href="#lesson/saka-issyk"]').count() > 0, true);
    await done();
  });

  await t.test('«lead the plan from here»: the plan, the home page and the next visit follow the choice', async () => {
    const {page, go, done, text} = await open('#home', {completed: ANCIENT.slice(0, 1)});
    const all = await units(page);
    await go('#path/history/ancient');
    assert.equal(await page.locator('[data-route="start"]').count(), 0, 'the plan is here already');
    await go('#path/history/khanate-era');
    await page.locator('[data-route="start"]').click();
    assert.deepEqual((await saved(page)).start, {track: 'history', unit: 'khanate-era'});
    assert.equal(await page.locator('[data-route="start"]').count(), 0);
    assert.match(await text('.level-state'), /Твой план здесь/);
    await go('#homework');
    assert.equal(await page.locator(`#main a[href="#lesson/${all['khanate-era'][0]}"]`).count() > 0, true);
    await page.reload(); await page.waitForTimeout(800);
    await go('#home');
    assert.match(await text('.hm-part'), /Казахское ханство/);
    await done();
  });

  await t.test('the levels before the chosen start come after the last one; a finished track gives way to the other', async () => {
    const {page, done} = await open('#home');
    const seen = await page.evaluate(() => {
      const C = window.TARIH_COURSE, [h, c] = C.tracks, ids = h.units.map(u => u.id), at = s => C.mainTrack(s).units[C.currentIndex(C.mainTrack(s), s)].id;
      const base = {completed: [], start: {track: 'history', unit: ids[7]}};
      return {ids, culture: c.units[0].id, from: at({...base, passedUnits: []}), wrap: at({...base, passedUnits: ids.slice(7)}), other: at({...base, passedUnits: ids}),
        all: at({...base, passedUnits: C.units.map(u => u.id)}), bad: at({completed: [], passedUnits: [], start: {track: 'history', unit: 'nope'}})};
    });
    assert.equal(seen.from, seen.ids[7]);
    assert.equal(seen.wrap, seen.ids[0]);
    assert.equal(seen.other, seen.culture);
    assert.equal(seen.all, seen.ids.at(-1));
    assert.equal(seen.bad, seen.ids[0]);
    await done();
  });

  await t.test('a student who was really on the culture track stays there; one look does not count', async () => {
    const {page: one, done: over} = await open('#home', {completed: ANCIENT.slice(0, 1), lastTrack: 'culture'});
    assert.equal(await one.evaluate(() => TARIH_COURSE.mainTrack(JSON.parse(localStorage.getItem('tarih-atlas-v1'))).id), 'history');
    const all = await units(one);
    await over();
    const {text, done} = await open('#home', {completed: all.customs.slice(0, 2), lastTrack: 'culture'});
    assert.match(await text('.hm-part'), /Гостеприимство/);
    await done();
  });

  await t.test('a guest is asked to register, not sent to the closed test; demo lessons open, the others ask', async () => {
    const {page, go, done, text} = await open('#home', {completed: ANCIENT.slice(0, 1)}, null);
    assert.equal(await page.locator('.hm-body a.hm-btn[href="#ent"]').count(), 0);
    assert.match(await text('.hm-ent'), /регистрац/i);
    await page.locator('.hm-ent [data-hm="login"]').click();
    assert.equal(await page.locator('.ob-gate').isVisible(), true);
    await page.reload(); await page.waitForTimeout(800);
    await go('#path/history/turkic');
    assert.equal(await page.locator('.lesson-nodes a.acc-locked').count(), 4);
    assert.equal(await page.locator('[data-route="start"]').count(), 0);
    await go('#path/history/ancient');
    assert.equal(await page.locator('.lesson-nodes a').count(), 4);
    assert.equal(await page.locator('.lesson-nodes a.acc-locked').count(), 0);
    await done();
  });

  await t.test('a teacher reads any lesson and is not offered a plan', async () => {
    const {page, done} = await open('#path/history/modern', {}, USER('teacher'));
    assert.equal(await page.locator('.lesson-nodes a').count(), 4);
    assert.equal(await page.locator('[data-route="start"]').count(), 0);
    await done();
  });
});

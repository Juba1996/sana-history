/* The new look for a student: the road of yurts, the leopard at the questions, the painting of a level, the gallery. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

let chromium = null;
try { ({chromium} = createRequire(import.meta.url)('playwright')); } catch {}
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const ANCIENT = ['stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju'];

test('the pictures of all levels and the short names of all lessons', () => {
  const root = path.join(dist, '..'), window = {}, read = f => fs.readFileSync(path.join(root, f), 'utf8');
  for (const f of ['gallery-data.js', 'road-names.js']) vm.runInNewContext(read(f), {window});
  for (const [unit, [art, fx, fy]] of Object.entries(window.SANA_PAINTINGS)) {
    assert.ok(fs.existsSync(path.join(root, `assets/${art}.webp`)), art);
    assert.ok(fs.existsSync(path.join(root, `assets/sketch/${unit}.webp`)), unit);
    assert.ok(fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1, unit);
  }
  assert.equal(new Set(Object.values(window.SANA_PAINTINGS).map(p => p[0])).size, 21, 'every level has its own picture');
  assert.equal(Object.keys(window.SANA_ROAD_NAMES).length, 74);
  for (const [id, names] of Object.entries(window.SANA_ROAD_NAMES)) { assert.equal(names.length, 3, id); for (const n of names) assert.ok(n.trim() && n.length <= 26, `${id}: ${n}`); }
});

test('the new look in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {completed = [], passedUnits = [], lang = 'ru', view = {width: 390, height: 844}, role = 'student', move = 'off'} = {}) {
    const context = await browser.newContext({viewport: view, hasTouch: view.width < 600}), page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/**', r => {
      const p = new URL(r.request().url()).pathname;
      if (p === '/api/auth/me') return r.fulfill({json: {enabled: true, clientId: 'x', user: {name: 'Зере', email: 's@example.com', picture: '', profile: true, role, goal: 'school', admin: false}}});
      if (p === '/api/progress') return r.fulfill({json: {data: null, updatedAt: 0}});
      r.fulfill({status: 500, json: {}});
    });
    await page.addInitScript(({lang, atlas, move}) => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', lang); localStorage.setItem('living-picture', move);
      localStorage.setItem('tarih-atlas-v1', JSON.stringify(atlas));
    }, {lang, atlas: {completed, passedUnits}, move});
    await page.goto(base + hash);
    await page.waitForFunction(() => window.SANA_LATER?.ready && window.SANA_AUTH?.known);
    await page.waitForTimeout(500);
    return {page, end: async () => { assert.deepEqual(errors, []); await context.close(); }};
  }
  const text = (page, sel) => page.locator(sel).innerText();
  /* is the painting coloured in its piece i of n */
  const coloured = (page, sel, i, n) => page.locator(sel).evaluate((c, [i, n]) => {
    const w = c.width / n, d = c.getContext('2d').getImageData(i * w + w * .2, c.height * .3, w * .6, c.height * .4).data; let sum = 0;
    for (let k = 0; k < d.length; k += 4) sum += Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]);
    return sum / (d.length / 4) > 38;
  }, [i, n]);
  async function finish(page) {
    for (const [i, answer] of [[0, 1], [1, 2]]) {
      await page.locator(`#quiz input[value="${answer}"]`).check(); await page.locator('#quiz #submit-answer').click();
      if (i === 0) await page.locator('#quiz #result button').click();
    }
    await page.waitForSelector('#quiz .pt-frame canvas'); await page.waitForTimeout(400);
  }

  await t.test('every level: its road has all lessons and the check in their order, nothing leaves the picture', async () => {
    const {page, end} = await open('#path/history');
    const list = await page.evaluate(() => TARIH_COURSE.tracks.flatMap(t => t.units.map(u => [t.id, u.id, u.lessons.map(l => l.id)])));
    assert.equal(list.length, 21);
    await page.evaluate(() => localStorage.setItem('tarih-atlas-v1', JSON.stringify({completed: TARIH_COURSE.units.flatMap(u => u.lessons).map(l => l.id), passedUnits: TARIH_COURSE.units.map(u => u.id)})));
    await page.reload(); await page.waitForFunction(() => window.SANA_LATER?.ready && window.SANA_AUTH?.known);
    for (const [track, unit, lessons] of list) {
      await page.evaluate(h => { location.hash = h; }, `path/${track}/${unit}`); await page.waitForTimeout(120);
      assert.deepEqual(await page.locator('.rd-stops a').evaluateAll(n => n.map(a => a.getAttribute('href'))), [...lessons.map(l => '#lesson/' + l), `#checkpoint/${track}/${unit}`], unit);
      const bad = await page.evaluate(() => {
        const road = document.querySelector('.rd-road').getBoundingClientRect(), tags = [...document.querySelectorAll('.rd-tag')].map(n => n.getBoundingClientRect()), out = [];
        tags.forEach((a, i) => { if (a.left < road.left || a.right > road.right || a.bottom > road.bottom) out.push('out ' + i);
          tags.slice(i + 1).forEach((b, j) => { if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) out.push(`over ${i} ${i + 1 + j}`); }); });
        return out;
      });
      assert.deepEqual(bad, [], unit);
    }
    await end();
  });

  await t.test('low and wide screens: the next yurt is seen without scrolling and can be pressed', async () => {
    for (const view of [{width: 360, height: 640}, {width: 390, height: 664}, {width: 820, height: 1100}, {width: 1280, height: 860}]) for (const lang of ['kk', 'ru', 'en']) {
      const {page, end} = await open('#path/history/ancient', {view, lang, completed: ANCIENT.slice(0, 1)});
      const seen = await page.evaluate(() => { const r = document.querySelector('.is-next a').getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return Boolean(hit?.closest('.is-next a')) && document.documentElement.scrollWidth <= document.documentElement.clientWidth; });
      assert.equal(seen, true, `${view.width}×${view.height} ${lang}`);
      await end();
    }
  });

  await t.test('all lessons done: the leopard stands at the check and it is said what is needed', async () => {
    const {page, end} = await open('#path/history/ancient', {completed: ANCIENT});
    assert.equal(await page.locator('.checkpoint-row.ready a').getAttribute('href'), '#checkpoint/history/ancient');
    assert.match(await text(page, '.checkpoint-row p'), /верных: 7/);
    await end();
  });

  await t.test('a wrong and a right answer: the leopard thinks along, then is glad; it leaves with the next choice', async () => {
    const {page, end} = await open('#lesson/saka-issyk', {completed: ANCIENT.slice(0, 2)});
    await page.locator('#quiz input[value="0"]').check(); await page.locator('#submit-answer').click();
    await page.waitForSelector('.qb.is-think');
    await page.locator('#quiz input[value="1"]').check();
    assert.equal(await page.locator('.qb').count(), 0);
    await page.locator('#submit-answer').click(); await page.waitForSelector('.qb.is-happy');
    assert.equal(await page.locator('.qb').count(), 1);
    await end();
  });

  await t.test('a finished lesson: its piece is painted by the button, and the way on is under the painting', async () => {
    const {page, end} = await open('#lesson/saka-issyk', {completed: ANCIENT.slice(0, 2)});
    await finish(page);
    assert.deepEqual([await coloured(page, '#quiz .pt-frame canvas', 0, 4), await coloured(page, '#quiz .pt-frame canvas', 2, 4)], [true, false]);
    await page.locator('.pt-auto').click(); await page.waitForSelector('.pt-word .pt-bars');
    assert.deepEqual([await coloured(page, '#quiz .pt-frame canvas', 2, 4), await coloured(page, '#quiz .pt-frame canvas', 3, 4)], [true, false]);
    assert.equal(await page.locator('#quiz .win-actions').count(), 1);
    await page.locator('.pt-finish .win-actions .btn').click(); await page.waitForSelector('.rd-road');
    assert.equal(await page.locator('.is-next a').getAttribute('href'), '#lesson/usun-kangju');
    await end();
  });

  await t.test('painting with a finger: strokes in the piece finish it, strokes beside it do not', async () => {
    const {page, end} = await open('#lesson/saka-issyk', {completed: ANCIENT.slice(0, 2)});
    await finish(page);
    const canvas = page.locator('#quiz .pt-frame canvas'); await canvas.scrollIntoViewIfNeeded();
    const r = await canvas.boundingBox(), rub = async (from, to) => { for (let y = .05; y < 1; y += .09) { await page.mouse.move(r.x + r.width * from, r.y + r.height * y); await page.mouse.down(); await page.mouse.move(r.x + r.width * to, r.y + r.height * y, {steps: 6}); await page.mouse.up(); } };
    await rub(.02, .3);
    assert.equal(await page.locator('.pt-word .pt-bars').count(), 0);
    await rub(.5, .74);
    await page.waitForSelector('.pt-word .pt-bars', {timeout: 5000});
    assert.deepEqual([await coloured(page, '#quiz .pt-frame canvas', 2, 4), await coloured(page, '#quiz .pt-frame canvas', 3, 4)], [true, false]);
    await end();
  });

  await t.test('after a lesson the leopard walks from its yurt to the next one', async () => {
    const {page, end} = await open('#path/history/ancient', {completed: ANCIENT.slice(0, 3), move: 'on'});
    await page.evaluate(() => { SANA_ROAD.leave('saka-issyk'); location.hash = 'home'; }); await page.waitForTimeout(300);
    await page.evaluate(() => { location.hash = 'path/history/ancient'; }); await page.waitForSelector('.rd-walker');
    const top = () => page.locator('.rd-walker').evaluate(n => parseFloat(n.style.top)), first = await top();
    await page.waitForFunction(first => parseFloat(document.querySelector('.rd-walker').style.top) < first - 5, first, {timeout: 9000});
    await end();
  });

  await t.test('the gallery: 21 pictures, the started one in colours, the others as sketches', async () => {
    for (const lang of ['kk', 'ru', 'en']) {
      const {page, end} = await open('#gallery', {lang, completed: ANCIENT.slice(0, 1), view: lang === 'ru' ? {width: 1280, height: 860} : undefined});
      assert.equal(await page.locator('.pt-wall [data-paint]').count(), 21);
      await page.waitForTimeout(500);
      assert.deepEqual([await coloured(page, '[data-paint="ancient"] canvas', 0, 4), await coloured(page, '[data-paint="ancient"] canvas', 3, 4)], [true, false]);
      if (lang !== 'kk') assert.doesNotMatch(await text(page, '#main'), /[әғқңөұүһі]/i);
      await end();
    }
  });

  await t.test('the switch stops the leopard; a teacher keeps the list of lessons', async () => {
    const {page, end} = await open('#me', {completed: ANCIENT.slice(0, 1)});
    assert.equal(await page.evaluate(() => SANA_BARS.isMoving), false);
    await page.locator('[data-me-motion]').click();
    assert.equal(await page.evaluate(() => SANA_BARS.isMoving), true);
    assert.equal(await page.evaluate(() => localStorage.getItem('living-picture')), 'on');
    await end();
    const teacher = await open('#path/history', {role: 'teacher'});
    assert.deepEqual([await teacher.page.locator('.rd').count(), await teacher.page.locator('.path-page .node').count() > 0], [0, true]);
    await teacher.end();
  });
});

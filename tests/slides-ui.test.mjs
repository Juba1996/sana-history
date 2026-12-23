/* Teacher slides in a real browser against dist/: the show, the teacher block, the lesson button. Skipped where Playwright is not installed. */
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
const TEACHER = {enabled: true, clientId: 'x', user: {name: 'Айгүл Т', email: 't@example.com', picture: '', profile: true, admin: false}};
const GUEST = {enabled: true, clientId: 'x', user: null};

test('teacher slides in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {auth = TEACHER, viewport = {width: 1280, height: 720}} = {}) {
    const page = await browser.newPage({viewport});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/auth/me', r => r.fulfill({json: auth}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => r.fulfill({status: 500, json: {error: 'unavailable'}}));
    await page.route('**/api/class**', r => r.fulfill({json: {teacher: {name: 'Айгүл'}, classes: []}}));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
    });
    await page.goto(base + hash);
    await page.waitForTimeout(1200);
    return {page, errors};
  }
  const count = page => page.locator('.slide-count').innerText();

  await t.test('the show has the lesson\'s slides and moves with the keys', async () => {
    const {page, errors} = await open('#slides/saka-issyk/kk');
    const n = await page.evaluate(async () => (await window.SANA_SLIDES.gather(['saka-issyk'], 'kk')).length);
    assert.ok(n >= 8, 'slides: ' + n);
    assert.equal(await count(page), `1 / ${n}`);
    assert.match(await page.locator('.slide').innerText(), /Есік/);
    await page.keyboard.press('ArrowRight');
    assert.equal(await count(page), `2 / ${n}`);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await count(page), `1 / ${n}`);
    const box = await page.locator('.slides-stage').boundingBox();
    await page.mouse.click(box.x + box.width * 0.8, box.y + box.height / 2);
    assert.equal(await count(page), `2 / ${n}`);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the answer comes on the next press', async () => {
    const {page} = await open('#slides/saka-issyk/kk');
    const slides = await page.evaluate(async () => window.SANA_SLIDES.gather(['saka-issyk'], 'kk'));
    const q = slides.findIndex(s => s.kind === 'question');
    for (let i = 0; i < q; i++) await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('.slide').getAttribute('data-kind'), 'question');
    assert.doesNotMatch(await page.locator('.slide').innerText(), new RegExp(slides[q + 1].explanation.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('.slide').getAttribute('data-kind'), 'answer');
    assert.match(await page.locator('.slide').innerText(), new RegExp(slides[q + 1].explanation.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal(await page.locator('.slide .slide-option.is-right').count(), 1);
    await page.close();
  });

  await t.test('nothing sticks out of a slide', async () => {
    const {page, errors} = await open('#home');
    const bad = [];
    for (const lang of ['kk', 'ru', 'en']) {
      await page.evaluate(l => window.SANA_I18N.setLang(l), lang);
      await page.waitForTimeout(300);
      for (const size of [[1280, 720], [390, 219]]) {
        bad.push(...await page.evaluate(async ([lang, w, h]) => {
          const ids = window.TARIH_COURSE.units.flatMap(u => u.lessons.map(l => l.id));
          const stage = document.createElement('div');
          stage.className = 'slides-stage';
          stage.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:99`;
          document.body.append(stage);
          const out = [];
          for (const id of ids) {
            for (const [i, s] of (await window.SANA_SLIDES.gather([id], lang)).entries()) {
              window.SANA_SLIDES.draw(s, stage);
              const slide = stage.querySelector('.slide'), body = stage.querySelector('.slide-body');
              const sr = slide.getBoundingClientRect();
              const outside = [...slide.querySelectorAll('*')].some(n => { const r = n.getBoundingClientRect(); return r.width && (r.bottom > sr.bottom + 1 || r.right > sr.right + 1); });
              if (body.scrollHeight > body.clientHeight + 1 || outside) out.push(`${lang} ${w} ${id} #${i + 1} ${s.kind}`);
            }
          }
          stage.remove();
          return out;
        }, [lang, ...size]));
      }
    }
    assert.deepEqual(bad, []);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('an unknown lesson says so', async () => {
    const {page, errors} = await open('#slides/nope/kk');
    assert.match(await page.locator('main').innerText(), /Сабақ табылмады/);
    assert.equal(await page.locator('.slide').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a guest is asked to sign in', async () => {
    const {page} = await open('#slides/saka-issyk/kk', {auth: GUEST});
    assert.equal(await page.locator('main .slides-signin button').isVisible(), true);
    assert.equal(await page.locator('.slide').count(), 0);
    await page.close();
  });

  await t.test('the language menu on the show changes the show, not back', async () => {
    const {page, errors} = await open('#slides/saka-issyk/kk');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => window.SANA_I18N.setLang('ru'));
    await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => window.SANA_I18N.lang), 'ru');
    assert.equal(await page.evaluate(() => location.hash), '#slides/saka-issyk/ru');
    assert.match(await count(page), /^3 \//);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('progress saved in another tab keeps the slide', async () => {
    const {page} = await open('#slides/saka-issyk/kk');
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
    await page.evaluate(() => window.dispatchEvent(new StorageEvent('storage', {key: 'tarih-atlas-v1'})));
    await page.waitForTimeout(800);
    assert.match(await count(page), /^5 \//);
    await page.close();
  });

  await t.test('leaving the show stops the keys', async () => {
    const {page, errors} = await open('#slides/saka-issyk/kk');
    await page.evaluate(() => { location.hash = '#home'; });
    await page.waitForTimeout(400);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => location.hash), '#home');
    assert.equal(await page.locator('.slide').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the teacher block opens the show', async () => {
    const {page, errors} = await open('#class/-/slides');
    const block = page.locator('.cls-slides');
    await block.locator('select[name="lesson"]').first().selectOption('saka-issyk');
    await block.locator('select[name="lang"]').selectOption('ru');
    await block.locator('button[type="submit"]').click();
    await page.waitForTimeout(1200);
    assert.match(page.url(), /#slides\/saka-issyk\/ru$/);
    assert.equal(await page.evaluate(() => window.SANA_I18N.lang), 'ru');
    assert.equal(await page.locator('.slide-count').isVisible(), true);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a lesson page has the button only for a signed-in user', async () => {
    const {page} = await open('#lesson/stone-botai');
    assert.equal(await page.locator('a[href^="#slides/stone-botai/"]').count(), 1);
    const {page: guest} = await open('#lesson/stone-botai', {auth: GUEST});
    assert.equal(await guest.locator('a[href^="#slides/stone-botai/"]').count(), 0);
    await page.close(); await guest.close();
  });
});

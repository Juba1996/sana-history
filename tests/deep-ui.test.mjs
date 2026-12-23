/* The «Терең» switch on a lesson page, in a real browser against dist/. Skipped where Playwright is not installed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {trackUnits} from '../server/course-ids.mjs';

/* every level passed before: all lessons are open (route.js), these tests are not about the order */
const PASSED = JSON.stringify({completed: [], passedUnits: Object.values(trackUnits).flat()});

let chromium = null;
try { ({chromium} = createRequire(import.meta.url)('playwright')); } catch {}
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'};

const para = (tag, n) => Array.from({length: n}, (_, i) => `${tag}${i}`).join(' ');
const entry = (id, tag) => ({
  id,
  kk: {sections: [0, 1, 2].map(i => ({h: `${tag} бөлім ${i}`, p: [para(tag + 'kk', 60), para(tag + 'kk2_', 60)]})), terms: [['термин', 'мағына']], traps: ['Жиі шатастырады']},
  ru: {sections: [0, 1, 2].map(i => ({h: `${tag} раздел ${i}`, p: [para(tag + 'ru', 60), para(tag + 'ru2_', 60)]})), terms: [['термин', 'значение']], traps: ['Часто путают']},
  timeline: [{y: '-3500', kk: 'Ботай', ru: 'Ботай'}], people: [], disputed: [],
  sources: [{kind: 'textbook', label: 'Омарбеков Т., 5 сынып, §3', url: 'https://okulyk.kz/istorija-kazahstana/130/'}, {kind: 'web', label: 'e-history.kz', url: 'https://e-history.kz/'}],
  checked: '2026-12-19'
});
const FIX = {'stone-botai': entry('stone-botai', 'BOTAI'), 'bronze-steppe': entry('bronze-steppe', 'BRONZE')};

test('deep mode on the lesson page', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {signedIn = true, deep = {}, lang = 'kk', mode} = {}) {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/auth/me', r => r.fulfill({json: {enabled: true, clientId: 'x', user: signedIn ? {name: 'Ая', email: 'a@example.com', picture: '', profile: true, admin: false} : null}}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/deep/index.json', r => r.fulfill({json: Object.keys(FIX)}));
    await page.route('**/deep/*.json', async r => {
      const id = r.request().url().split('/').pop().replace('.json', '');
      if (id === 'index') return r.fallback();
      if (deep.abort) return r.abort();
      if (deep.delay?.[id]) await new Promise(res => setTimeout(res, deep.delay[id]));
      return FIX[id] ? r.fulfill({json: FIX[id]}) : r.fulfill({status: 404, body: ''});
    });
    await page.addInitScript(([l, m, passed]) => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', l);
      if (m) localStorage.setItem('sana-deep-mode', m);
      localStorage.setItem('tarih-atlas-v1', passed);
    }, [lang, mode || '', PASSED]);
    await page.goto(base + hash);
    await page.waitForTimeout(1200);
    return {page, errors};
  }
  const deepButton = page => page.locator('.deep-toggle button[data-mode="deep"]');

  await t.test('toggle', async () => {
    const {page, errors} = await open('#lesson/stone-botai');
    assert.equal(await page.locator('.deep-toggle').count(), 1);
    await deepButton(page).click();
    await page.waitForSelector('.deep-body h2');
    assert.ok(await page.locator('.deep-body h2').count() >= 3);
    assert.equal(await page.locator('#reading-text').isVisible(), false);
    await page.reload(); await page.waitForTimeout(1200);
    await page.waitForSelector('.deep-body h2');
    assert.match(await page.locator('.deep-body').innerText(), /BOTAI бөлім 0/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('no-deep', async () => {
    const {page} = await open('#lesson/oghuz-kimak', {mode: 'deep'});
    assert.equal(await page.locator('.deep-toggle').count(), 0);
    assert.equal(await page.locator('#reading-text').isVisible(), true);
    await page.close();
  });

  await t.test('offline', async () => {
    const {page} = await open('#lesson/stone-botai', {mode: 'deep', deep: {abort: true}});
    await page.waitForSelector('.deep-error');
    assert.equal(await page.locator('#reading-text').isVisible(), true);
    await page.close();
  });

  await t.test('race', async () => {
    const {page} = await open('#home', {mode: 'deep', deep: {delay: {'stone-botai': 800}}});
    await page.evaluate(() => { location.hash = '#lesson/stone-botai'; });
    await page.waitForTimeout(100);
    await page.evaluate(() => { location.hash = '#lesson/bronze-steppe'; });
    await page.waitForTimeout(1500);
    const text = await page.locator('#main').innerText();
    assert.doesNotMatch(text, /BOTAI/);
    assert.match(text, /BRONZE бөлім 0/);
    await page.close();
  });

  await t.test('demo', async () => {
    const {page} = await open('#lesson/stone-botai', {signedIn: false, mode: 'deep'});
    await page.waitForSelector('.deep-register');
    assert.equal(await page.locator('.deep-body p').count(), 2);
    assert.equal(await page.locator('.deep-timeline').count(), 0);
    assert.equal(await page.locator('.deep-ent').count(), 0);
    assert.doesNotMatch(await page.locator('#main').innerHTML(), /BOTAI бөлім 1/);
    await page.close();
  });

  await t.test('lang', async () => {
    const {page} = await open('#lesson/stone-botai', {mode: 'deep'});
    await page.waitForSelector('.deep-body h2');
    await page.selectOption('#sana-language', 'ru');
    await page.waitForTimeout(800);
    assert.equal((await page.locator('.deep-body h2').first().innerText()).trim(), 'BOTAI раздел 0');
    await page.selectOption('#sana-language', 'en');
    await page.waitForTimeout(800);
    assert.equal(await page.locator('.deep-en-note').count(), 1);
    assert.equal(await page.locator('#reading-text').isVisible(), true);
    await page.close();
  });
});

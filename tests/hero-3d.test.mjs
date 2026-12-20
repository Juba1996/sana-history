/* The student's hero walks the 3D cities: the Sauran page builds it from the saved look, dressed only in what was bought.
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
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'};

test('the hero in a 3D city', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function city(storage) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(s => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, storage);
    await page.goto(base + 'world3d/sauran.html');
    await page.waitForFunction(() => window.SANA3D && window.SANA3D.ready, null, {timeout: 60000});
    const avatar = await page.evaluate(() => { const a = window.SANA3D.app.player.avatar; return {hero: a.hero, parts: a.parts}; });
    await page.close();
    return {avatar, errors};
  }

  await t.test('a girl in a bought saukele; the sholpy not bought stays off', async () => {
    const hero = {sex: 'girl', skin: 2, name: 'Айым', outfit: {head: 'wear-saukele', body: 'start-koilek', feet: 'start-etik', extra: 'wear-sholpy'}};
    const {avatar, errors} = await city({'tarih-atlas-v1': JSON.stringify({look: {hero}}), 'sana-coins-v1': JSON.stringify({owned: ['wear-saukele']})});
    assert.equal(avatar.hero.sex, 'girl');
    assert.equal(avatar.hero.skin, 2);
    assert.ok(avatar.parts.includes('saukele'));
    assert.ok(avatar.parts.includes('dress'));
    assert.ok(!avatar.parts.includes('sholpy'));
    assert.deepEqual(errors, []);
  });

  await t.test('a boy in armour with a bow, bought on the account', async () => {
    const hero = {sex: 'boy', skin: 0, outfit: {head: 'wear-dulyga', body: 'wear-sauyt', feet: 'wear-boots', extra: 'wear-bow'}};
    const {avatar, errors} = await city({'tarih-atlas-v1': JSON.stringify({look: {hero}}),
      'sana-coins-owned': JSON.stringify(['wear-dulyga', 'wear-sauyt', 'wear-boots', 'wear-bow'])});
    assert.deepEqual([...avatar.parts].sort(), ['armor', 'bow', 'helmet', 'tallboots']);
    assert.deepEqual(errors, []);
  });

  await t.test('no hero yet: the old traveller', async () => {
    const {avatar, errors} = await city({});
    assert.equal(avatar.hero, null);
    assert.deepEqual(avatar.parts, []);
    assert.deepEqual(errors, []);
  });

  await t.test('broken progress: the old traveller, the city still opens', async () => {
    const {avatar, errors} = await city({'tarih-atlas-v1': '{broken'});
    assert.equal(avatar.hero, null);
    assert.deepEqual(errors, []);
  });
});

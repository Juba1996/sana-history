/* The built site: few files, one language at a time, later files after the first page (scripts/bundle.mjs, later.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import {createRequire} from 'node:module';

const root = path.resolve(import.meta.dirname, '..'), dist = path.join(root, 'dist');
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const build = JSON.parse(html.match(/window\.SANA_BUILD=(\{.*?\});let l=/)[1]);
const core = html.match(/<script defer src="(b\/core\.[^"]+)"/)[1];
const text = f => fs.readFileSync(path.join(dist, f), 'utf8');
const packed = f => zlib.gzipSync(text(f)).length / 1024;

test('the page asks for one style file and one script; both stay small', () => {
  const styles = [...html.matchAll(/rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]);
  assert.equal(styles.length, 1);
  assert.equal([...html.matchAll(/<script defer src="([^"]+)" onerror="sanaAgain\(this\.src\)"><\/script>/g)].length, 1);
  assert.ok(packed(styles[0]) < 75, `styles ${packed(styles[0])} KB`);
  assert.ok(packed(core) < 270, `first script ${packed(core)} KB: mark what the home page does not need with data-later in index.html`);
  assert.ok(packed(build.dict.ru[0]) < 135 && packed(build.dict.en[0]) < 135);
  assert.ok(!/url\(["']?assets\/syrmaq\.webp/.test(text(styles[0])));
  for (const [, , file] of text(styles[0]).matchAll(/url\((["']?)(assets\/[^"')]+)\1\)/g)) assert.ok(fs.existsSync(path.join(dist, file)), file);
});

test('no translation is lost: each language has every line of the catalogues', () => {
  const window = {}, context = vm.createContext({window});
  for (const f of fs.readdirSync(path.join(root, 'locales')).filter(f => f.endsWith('.js'))) new vm.Script(fs.readFileSync(path.join(root, 'locales', f), 'utf8')).runInContext(context);
  const lists = ['SANA_CORPUS', 'SANA_UI_TRANSLATIONS', 'SANA_NAME_TRANSLATIONS', 'SANA_MUSIC_TRANSLATIONS', 'SANA_EDITORIAL_TRANSLATIONS', 'SANA_EXTRA_TRANSLATIONS', 'SANA_MAP_TRANSLATIONS', 'SANA_WORLDS_TRANSLATIONS'];
  const all = Object.keys(window).filter(k => Array.isArray(window[k]));
  assert.deepEqual(all.sort(), [...lists].sort(), 'a new catalogue has to be added to LISTS in scripts/bundle.mjs');
  const rows = new Map(lists.flatMap(k => window[k]).map(r => [r[0], r]));
  for (const [lang, at] of [['ru', 1], ['en', 2]]) {
    const w = {}, c = vm.createContext({window: w});
    for (const f of build.dict[lang]) new vm.Script(text(f)).runInContext(c);
    const got = new Map(w.SANA_DICT.flatMap(d => d.rows));
    assert.equal(got.size, rows.size);
    for (const [kk, row] of rows) assert.equal(got.get(kk), row[at]);
    assert.deepEqual(Object.keys(w.SANA_DICT[0].lessons), Object.keys(window.SANA_LESSON_TRANSLATIONS));
  }
});

let chromium = null;
try { ({chromium} = createRequire(import.meta.url)('playwright')); } catch {}
test('the built site in a browser', {skip: !chromium && 'playwright is not installed'}, async t => {
  const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp'};
  let missing = null;
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const kept = /^\/(b\/|site\.)/.test(p) ? {'cache-control': 'public, max-age=31536000, immutable'} : {};
    if (missing?.left && missing.what.test(p)) { missing.left--; res.writeHead(404, kept); return res.end(); }
    if (p === '/api/auth/me') { res.writeHead(200, {'content-type': 'application/json'}); return res.end('{"enabled":false}'); }
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(dist, p);
    if (!file.startsWith(dist) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream', ...kept});
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch();
  t.after(async () => { await browser.close(); server.close(); });
  async function open(hash, {lang = 'kk', later} = {}) {
    const page = await browser.newPage({viewport: {width: 390, height: 844}}), errors = [], asked = [];
    page.setDefaultTimeout(10000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => asked.push(new URL(r.url()).pathname.slice(1)));
    await page.route('**/api/**', r => r.fulfill({json: {enabled: false}}));
    if (later) await page.route('**/b/later.*', later);
    await page.addInitScript(lang => { localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}'); if (!localStorage.getItem('sana-language')) localStorage.setItem('sana-language', lang); }, lang);
    await page.goto(base + hash);
    return {page, errors, asked};
  }

  await t.test('Kazakh asks for no dictionary; a phone takes the small pictures', async () => {
    const {page, errors, asked} = await open('#home');
    await page.waitForFunction(() => window.SANA_LATER.ready);
    assert.equal(asked.filter(f => /^b\/(ru|en)/.test(f)).length, 0);
    assert.ok(asked.includes('assets/sm/home-night.webp') && !asked.some(f => /^assets\/(home-night|auyl-panorama|sm\/auyl-panorama|sm\/syrmaq)/.test(f)), asked.join());
    assert.equal(asked.filter(f => /\.js$/.test(f)).length, 2);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the home page is drawn before the later files; another page waits for them', async () => {
    let let_go; const gate = new Promise(r => { let_go = r; });
    const {page, errors} = await open('#home', {later: async r => { await gate; r.continue(); }});
    await page.waitForSelector('.hm-hero h1');
    await page.evaluate(() => { location.hash = '#ent'; });
    await page.waitForSelector('.boot[role=status]');
    let_go();
    await page.waitForFunction(() => !document.querySelector('.boot') && /ҰБТ/.test(document.querySelector('#main h1')?.textContent));
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('no connection: a line and «try again», not an empty page', async () => {
    let broken = true;
    const {page} = await open('#home', {later: r => broken ? r.abort() : r.continue()});
    await page.waitForTimeout(1500); // the page has reloaded itself once, in case it was from before a deploy
    await page.evaluate(() => { location.hash = '#ent'; });
    await page.waitForSelector('.boot button');
    broken = false;
    await page.click('.boot button');
    await page.waitForFunction(() => /ҰБТ/.test(document.querySelector('#main h1')?.textContent));
    await page.close();
  });

  await t.test('files missing for a moment (a deploy): the page tries again, past the «not found» the browser has kept', async () => {
    for (const what of [/^\/site\./, /^\/b\/core\./, /^\/b\/later\./, /^\/b\/ru\./]) {
      /* no page.route here: it would switch the browser cache off */
      const context = await browser.newContext(), page = await context.newPage();
      await context.addInitScript(() => localStorage.setItem('sana-language', 'ru'));
      missing = {what, left: what.source.includes('site') ? 3 : 1};
      await page.goto(base + '#home');
      await page.waitForFunction(() => window.SANA_LATER?.ready && document.querySelector('.hm-tile, .ob-gate') && /Защита данных/.test(document.querySelector('#foot').textContent) && [...document.styleSheets].some(s => /site\./.test(s.href) && s.cssRules.length > 100), null, {timeout: 20000});
      assert.equal(missing.left, 0);
      await context.close();
    }
  });

  await t.test('switching the language on an open lesson brings its dictionary and translates the text', async () => {
    const {page, errors, asked} = await open('#lesson/stone-botai');
    await page.waitForSelector('#reading-text');
    await page.evaluate(() => window.SANA_I18N.setLang('ru'));
    await page.waitForFunction(() => { const text = document.querySelector('#reading-text')?.innerText || ''; return text.length > 200 && !/[әғқңөұүһі]/i.test(text); });
    assert.equal(asked.filter(f => /^b\/ru/.test(f)).length, 2);
    assert.equal(asked.filter(f => /^b\/en/.test(f)).length, 0);
    assert.deepEqual(errors, []);
    await page.reload();
    await page.waitForFunction(() => { const text = document.querySelector('#reading-text')?.innerText || ''; return text.length > 200 && !/[әғқңөұүһі]/i.test(text); });
    await page.close();
  });

  await t.test('the Russian home page has no Kazakh left even before the long dictionary', async () => {
    const {page} = await open('#home', {lang: 'ru', later: r => r.abort()});
    await page.route('**/b/ru-more.*', r => r.abort());
    await page.waitForSelector('.hm-tile');
    const left = await page.evaluate(() => [...document.querySelectorAll('#mast *, #main *, #foot *')].filter(e => !e.children.length && !e.closest('[lang="kk"], option') && /[әғқңөұүһі]/i.test(e.textContent)).map(e => e.textContent.trim()));
    assert.deepEqual(left, []);
    await page.close();
  });
});

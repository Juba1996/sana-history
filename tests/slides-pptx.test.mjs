/* Teacher slides as a PowerPoint file, in a real browser against dist/. Skipped where Playwright is not installed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

let chromium = null;
try { ({chromium} = createRequire(import.meta.url)('playwright')); } catch {}
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2'};
const TEACHER = {enabled: true, clientId: 'x', user: {name: 'Айгүл Т', email: 't@example.com', picture: '', profile: true, admin: false}};

/* the entries of a zip file: name → Buffer (stored or deflated, which is all a .pptx uses) */
function unzip(buf) {
  let end = buf.length - 22;
  while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  const count = buf.readUInt16LE(end + 10);
  let at = buf.readUInt32LE(end + 16);
  const files = new Map();
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(at + 10), size = buf.readUInt32LE(at + 20), nameLen = buf.readUInt16LE(at + 28),
      extra = buf.readUInt16LE(at + 30), comment = buf.readUInt16LE(at + 32), local = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    files.set(name, method === 8 ? zlib.inflateRawSync(data) : data);
    at += 46 + nameLen + extra + comment;
  }
  return files;
}

test('teacher slides as a PowerPoint file', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {failLibrary = 0} = {}) {
    const context = await browser.newContext({viewport: {width: 1280, height: 720}, acceptDownloads: true});
    const page = await context.newPage();
    const errors = [], library = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/auth/me', r => r.fulfill({json: TEACHER}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => r.fulfill({status: 500, json: {error: 'unavailable'}}));
    await page.route('**/api/class**', r => r.fulfill({json: {teacher: {name: 'Айгүл'}, classes: []}}));
    await page.route('**/vendor/pptxgen.bundle.js', r => { library.push(1); return failLibrary-- > 0 ? r.fulfill({status: 500, body: ''}) : r.continue(); });
    await page.addInitScript(() => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
    });
    await page.goto(base + hash);
    await page.waitForTimeout(1200);
    page.done = () => context.close();
    return {page, errors, library};
  }
  async function download(page, button) {
    const [file] = await Promise.all([page.waitForEvent('download', {timeout: 30000}), page.locator(button).click()]);
    return {name: file.suggestedFilename(), zip: unzip(fs.readFileSync(await file.path()))};
  }
  const slideFiles = zip => [...zip.keys()].filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  /* width and height of a JPEG, from its SOF marker */
  function jpegSize(b) {
    for (let i = 2; i < b.length - 9;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xc3) return {w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5)};
      i += 2 + b.readUInt16BE(i + 2);
    }
    return null;
  }

  let made;
  await t.test('the library loads only on download', async () => {
    const {page, library} = await open('#home');
    await page.evaluate(() => { location.hash = '#slides/saka-issyk/kk'; });
    await page.waitForTimeout(1000);
    assert.equal(library.length, 0);
    made = {page, ...(await download(page, '#slides-download'))};
    assert.equal(library.length, 1);
  });

  await t.test('the file has the same slides as the show, with notes', async () => {
    const {page, name, zip} = made;
    const slides = await page.evaluate(async () => window.SANA_SLIDES.gather(['saka-issyk'], 'kk'));
    assert.equal(name, 'SANA-esik-qorgany-zhane-saqtardyn-an-stili.pptx');
    assert.equal(slideFiles(zip).length, slides.length);
    assert.match(zip.get('ppt/slides/slide1.xml').toString(), /Есік қорғаны/);
    const notes = [...zip.keys()].filter(n => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n)).map(n => zip.get(n).toString()).join('');
    const first = slides.find(s => s.kind === 'text').notes.split('\n')[0].slice(0, 40);
    assert.ok(notes.includes(first), 'notes have the first paragraph');
  });

  await t.test('pictures go in as JPEG', async () => {
    const media = [...made.zip.keys()].filter(n => n.startsWith('ppt/media/') && !n.endsWith('/'));
    assert.ok(media.length >= 1);
    for (const m of media) assert.match(m, /\.jpe?g$/, m);
  });

  await t.test('pictures keep their shape in the file', async () => {
    const {zip} = made;
    let seen = 0;
    for (const n of slideFiles(zip)) {
      const xml = zip.get(n).toString(), rels = zip.get(n.replace('slides/', 'slides/_rels/') + '.rels').toString();
      for (const [pic] of xml.matchAll(/<p:pic>[\s\S]*?<\/p:pic>/g)) {
        const id = pic.match(/r:embed="([^"]+)"/)[1], [, cx, cy] = pic.match(/<a:ext cx="(\d+)" cy="(\d+)"/);
        const target = rels.match(new RegExp(`Id="${id}"[^>]*Target="([^"]+)"`))[1].replace('../', 'ppt/');
        const size = jpegSize(zip.get(target)), crop = pic.match(/<a:srcRect l="(-?\d+)" t="(-?\d+)" r="(-?\d+)" b="(-?\d+)"/)?.slice(1).map(Number) || [0, 0, 0, 0];
        const shown = (size.w * (1 - (crop[0] + crop[2]) / 100000)) / (size.h * (1 - (crop[1] + crop[3]) / 100000));
        assert.ok(Math.abs(shown / (cx / cy) - 1) < 0.03, `${n}: picture ${shown.toFixed(2)} in a frame ${(cx / cy).toFixed(2)}`);
        seen++;
      }
    }
    assert.ok(seen >= 2, 'pictures checked: ' + seen);
  });

  await t.test('text fits in the file', async () => {
    const {zip} = made;
    for (const n of slideFiles(zip)) {
      const xml = zip.get(n).toString();
      for (const [, sz] of xml.matchAll(/ sz="(\d+)"/g)) assert.ok(+sz >= 1400, `${n} font ${sz}`);
      for (const [, x, y, cx, cy] of xml.matchAll(/<a:off x="(-?\d+)" y="(-?\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"\/>/g)) {
        assert.ok(+x >= 0 && +y >= 0 && +x + +cx <= 12192000 && +y + +cy <= 6858000, `${n} frame ${x},${y} ${cx}×${cy}`);
      }
    }
    await made.page.done();
  });

  await t.test('a failed download says so and the button works again', async () => {
    const {page, errors} = await open('#slides/saka-issyk/kk', {failLibrary: 1});
    await page.locator('#slides-download').click();
    await page.waitForTimeout(1500);
    assert.match(await page.locator('.slides-status').innerText(), /Файл жасалмады/);
    assert.equal(await page.locator('#slides-download').isDisabled(), false);
    const {zip} = await download(page, '#slides-download');
    assert.ok(slideFiles(zip).length > 5);
    assert.deepEqual(errors, []);
    await page.done();
  });

  await t.test('the teacher block downloads two lessons in one file', async () => {
    const {page} = await open('#class/-/slides');
    const block = page.locator('.cls-slides');
    await block.locator('select[name="lesson"]').nth(0).selectOption('saka-issyk');
    await block.locator('select[name="lesson"]').nth(1).selectOption('usun-kangju');
    const n = await page.evaluate(async () => (await window.SANA_SLIDES.gather(['saka-issyk', 'usun-kangju'], 'kk')).length);
    const {zip} = await download(page, '.cls-slides [data-slides-download]');
    assert.equal(slideFiles(zip).length, n);
    await page.done();
  });

  await t.test('the teacher block makes a file in another language', async () => {
    const {page, errors} = await open('#class/-/slides');
    const block = page.locator('.cls-slides');
    await block.locator('select[name="lesson"]').nth(0).selectOption('saka-issyk');
    await block.locator('select[name="lang"]').selectOption('ru');
    const {zip} = await download(page, '.cls-slides [data-slides-download]');
    assert.match(page.url(), /#slides\/saka-issyk\/ru$/);
    assert.match(zip.get('ppt/slides/slide2.xml').toString(), /Вопрос урока/);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('sana-slides-download')), null);
    assert.deepEqual(errors, []);
    await page.done();
  });
});

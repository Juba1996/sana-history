/* «Күн сайысы» — the daily class battle in a real browser against dist/: the teacher sets it, a student plays it.
   The class API is replaced by the test; it scores answers with the same battle-core.js. Skipped where Playwright is not installed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import '../battle-core.js';

let chromium = null;
try { ({chromium} = createRequire(import.meta.url)('playwright')); } catch {}
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2'};
const B = globalThis.SANA_BATTLE_CORE;
const ENT = (() => { const window = {}; vm.runInNewContext(fs.readFileSync(path.join(root, 'ent-data.js'), 'utf8'), {window}); return window.SANA_ENT_DATA; })();
const day = (offset = 0) => new Date(Date.now() + 5 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10);
const QS = ENT.QUESTIONS.filter(q => q.era === 'soviet').slice(0, 5).map((q, i) => ({id: q.id, order: [[1, 0, 2, 3], [0, 1, 2, 3], [3, 2, 0, 1], [2, 3, 1, 0], [0, 2, 1, 3]][i]}));
const BATTLE = {id: 'b1b2c3d4e5f60718', questions: QS, due: day(0), created: Date.now()};
const MEMBER = {code: 'ABCDEF', studentId: '0123456789abcdef', token: 'f'.repeat(64), name: 'Дана', className: '9 А', teacher: 'Айгүл'};
const PHONE = {width: 390, height: 844}, DESK = {width: 1280, height: 900};

test('the daily class battle in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {store = {}, classApi = () => ({status: 404, json: {}}), teacher = false, viewport = DESK, clock = false} = {}) {
    const page = await browser.newPage({viewport});
    const errors = [], calls = [];
    page.on('pageerror', e => errors.push(e.message));
    if (clock) await page.clock.install();
    await page.route('**/api/auth/me', r => r.fulfill({json: teacher
      ? {enabled: true, clientId: 'x', user: {name: 'Айгүл', email: 't@example.com', picture: '', profile: true, admin: false}}
      : {enabled: true, clientId: 'x', user: null}}));
    await page.route('**/api/progress', r => r.fulfill({json: {data: null, updatedAt: 0}}));
    await page.route('**/api/coins**', r => r.fulfill({status: 500, json: {error: 'unavailable'}}));
    await page.route('**/api/class**', r => {
      const q = r.request(), p = new URL(q.url()).pathname, body = q.postData() ? JSON.parse(q.postData()) : undefined;
      calls.push({method: q.method(), path: p, body});
      const out = classApi(q.method(), p, body, calls);
      r.fulfill({status: out.status || 200, json: out.json || {}});
    });
    page.on('dialog', d => d.accept());
    await page.addInitScript(store => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, JSON.stringify(v));
    }, store);
    await page.goto(base + hash);
    await page.waitForTimeout(1500);
    return {page, errors, calls};
  }
  /* the student's side of the API: me, answers (scored with battle-core), table */
  const studentApi = ({battles = {}, list = [BATTLE], others = [{name: 'Әли', score: 5, total: 5, sec: 40}]} = {}) => (method, p, body) => {
    if (p.endsWith('/me')) return {json: {class: {code: 'ABCDEF', name: '9 А', teacher: 'Айгүл'}, name: 'Дана', results: 0, homework: [], mine: {}, daybattles: list, battles}};
    if (p.endsWith('/answers')) {
      if (battles[BATTLE.id]) return {status: 409};
      const result = B.score(BATTLE.questions, body.answers);
      if (!result) return {status: 400};
      battles[BATTLE.id] = result;
      return {json: {result}};
    }
    if (p.endsWith('/table')) {
      const mine = battles[BATTLE.id] ? [{name: 'Дана', ...battles[BATTLE.id], me: true}] : [];
      return {json: {rows: B.rank([...others.map(o => ({...o, me: false})), ...mine])}};
    }
    return {status: 404};
  };
  const student = () => ({'sana-auth-class': MEMBER});

  await t.test('a teacher starts a battle of the day from chosen eras', async () => {
    const view = {class: {code: 'ABCDEF', name: '9 А', created: Date.now()}, students: [{id: '1'.repeat(16), name: 'Дана', joined: Date.now(), results: [], homework: {}, battles: {}}], homework: [], daybattles: []};
    const {page, errors, calls} = await open('#class/ABCDEF/battle', {teacher: true, classApi: (m, p) => m === 'GET' ? {json: view} : p.endsWith('/daybattle') ? {status: 201, json: {daybattle: BATTLE}} : {status: 404}});
    const form = page.locator('.cb-new');
    await form.locator('input[value="khanate"]').check();
    await form.locator('input[value="soviet"]').check();
    await form.locator('select[name="count"]').selectOption('15');
    await form.locator('select[name="due"]').selectOption(day(1));
    await form.locator('button[type="submit"]').click();
    await page.waitForTimeout(400);
    const sent = calls.find(c => c.method === 'POST' && c.path === '/api/class/ABCDEF/daybattle');
    assert.ok(sent, 'the battle is sent');
    assert.equal(sent.body.questions.length, 15);
    assert.equal(sent.body.due, day(1));
    assert.ok(sent.body.questions.every(q => /^(khanate|soviet)-/.test(q.id) && [...q.order].sort().join() === '0,1,2,3'));
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the teacher sees who played, the table and the hardest questions', async () => {
    const wrongAll = {score: 4, total: 5, sec: 30, wrong: [QS[0].id], t: Date.now()};
    const students = [['Дана', {...wrongAll, sec: 50}], ['Әли', {score: 5, total: 5, sec: 30, wrong: [], t: 1}], ['Ерлан', {...wrongAll}], ['Аян', null]]
      .map(([name, r], i) => ({id: String(i).repeat(16), name, joined: 1, results: [], homework: {}, battles: r ? {[BATTLE.id]: r} : {}}));
    const view = {class: {code: 'ABCDEF', name: '9 А', created: 1}, students, homework: [], daybattles: [BATTLE]};
    const {page, errors} = await open('#class/ABCDEF/battle', {teacher: true, classApi: () => ({json: view})});
    const item = page.locator('.cb-item');
    assert.match(await item.locator('.cls-hw-done').innerText(), /3\/4/);
    assert.deepEqual(await item.locator('.cb-table tbody th').allInnerTexts(), ['Әли', 'Ерлан', 'Дана']);
    assert.match(await item.locator('.cls-missed').innerText(), new RegExp(ENT.QUESTIONS.find(q => q.id === QS[0].id).a[0][0].slice(0, 15)));
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a student plays the battle once: 20 seconds a question, the server\'s score, the table, the notebook', async () => {
    for (const viewport of [DESK, PHONE]) {
      const {page, errors, calls} = await open('#home', {store: student(), classApi: studentApi(), viewport, clock: true});
      const banner = page.locator('#classbattle-banner .cb-banner');
      assert.match(await banner.innerText(), /Күн сайысы/);
      const before = await page.evaluate(() => window.SANA_COINS.view().balance);
      await banner.click();
      await page.locator('.cb-start').click();
      for (let k = 0; k < 5; k++) {
        await page.locator('.cb-q').waitFor();
        assert.match(await page.locator('.cb-top').innerText(), new RegExp(`${k + 1} / 5`));
        if (k === 3) await page.clock.fastForward(21000);               // no answer: the time runs out
        else await page.locator(`.cb-option[data-pos="${k === 0 ? 1 : 0}"]`).click(); // right, right, wrong, —, right
        assert.equal(await page.locator('.cb-option.is-right').count(), 1);
        if (viewport === PHONE && k === 0) assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'nothing sideways');
        await page.clock.fastForward(1300);
      }
      await page.locator('.cb-table').waitFor();
      const sent = calls.find(c => c.path.endsWith('/answers'));
      assert.equal(sent.body.answers.length, 5);
      assert.deepEqual(sent.body.answers.map(a => a.choice), [1, 0, 0, -1, 0]);
      assert.equal(sent.body.answers[3].sec, 20);
      assert.ok(sent.body.answers.every(a => a.sec >= 0 && a.sec <= 20));
      assert.match(await page.locator('.cb-done h2').innerText(), /3 \/ 5/);
      assert.deepEqual(await page.locator('.cb-table tbody th').allInnerTexts(), ['Әли', 'Дана']);
      assert.equal(await page.locator('.cb-table tr.is-me th').innerText(), 'Дана');
      const book = await page.evaluate(() => JSON.parse(localStorage.getItem('sana-ent-mistakes') || '{}'));
      assert.deepEqual(Object.keys(book).sort(), [QS[2].id, QS[3].id].sort());
      assert.equal(await page.evaluate(() => window.SANA_COINS.view().balance), before + 5, 'game coins');
      await page.evaluate(() => { location.hash = '#home'; });
      await page.waitForTimeout(400);
      assert.match(await page.locator('#classbattle-banner .cb-banner').innerText(), /3\/5/, 'the banner shows the score');
      assert.deepEqual(errors, []);
      await page.close();
    }
  });

  await t.test('a played or closed battle shows the table, not the questions', async () => {
    const played = await open(`#classbattle/day/${BATTLE.id}`, {store: student(), classApi: studentApi({battles: {[BATTLE.id]: {score: 2, total: 5, sec: 60, wrong: []}}})});
    await played.page.locator('.cb-table').waitFor();
    assert.equal(await played.page.locator('.cb-start').count(), 0);
    assert.match(await played.page.locator('.cb-done').innerText(), /2 \/ 5/);
    await played.page.close();
    const late = await open(`#classbattle/day/${BATTLE.id}`, {store: student(), classApi: studentApi({list: [{...BATTLE, due: day(-1)}]})});
    await late.page.locator('.cb-table').waitFor();
    assert.match(await late.page.locator('.cb-play').innerText(), /мерзімі өтті/);
    assert.equal(await late.page.locator('.cb-start').count(), 0);
    assert.deepEqual([...played.errors, ...late.errors], []);
    await late.page.close();
  });

  await t.test('not in a class: the battle asks to join first; a lost connection keeps the answers for a retry', async () => {
    const guest = await open(`#classbattle/day/${BATTLE.id}`);
    assert.match(await guest.page.locator('.cb-play').innerText(), /сыныпқа кір/i);
    await guest.page.close();
    let fail = true;
    const api = studentApi();
    const {page, calls} = await open(`#classbattle/day/${BATTLE.id}`, {store: student(), clock: true,
      classApi: (m, p, body) => p.endsWith('/answers') && fail ? (fail = false, {status: 503}) : api(m, p, body)});
    await page.locator('.cb-start').click();
    for (let k = 0; k < 5; k++) { await page.locator('.cb-q').waitFor(); await page.locator('.cb-option').first().click(); await page.clock.fastForward(1300); }
    await page.locator('.cb-retry').click();
    await page.locator('.cb-table').waitFor();
    const sends = calls.filter(c => c.path.endsWith('/answers'));
    assert.equal(sends.length, 2);
    assert.deepEqual(sends[0].body.answers, sends[1].body.answers);
    await page.close();
  });
});

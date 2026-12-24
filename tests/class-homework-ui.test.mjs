/* Homework from the teacher in a real browser against dist/: the student's side and the teacher's side.
   The class API is replaced by the test. Skipped where Playwright is not installed. */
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

const day = (offset = 0) => new Date(Date.now() + 5 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10);
const HW = {id: 'a1b2c3d4e5f60718', lessons: ['stone-botai'], questions: ['ancient-1', 'ancient-2', 'ancient-3', 'ancient-4', 'ancient-5'], due: day(3), created: Date.now()};
const MEMBER = {code: 'ABCDEF', studentId: '0123456789abcdef', token: 'f'.repeat(64), name: 'Дана', className: '9 А', teacher: 'Айгүл'};

test('homework from the teacher in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  /* classApi(method, path, body) → {status, json}; every call is recorded in `calls` */
  async function open(hash, {store = {}, classApi = () => ({status: 404, json: {}}), teacher = false} = {}) {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}});
    const errors = [], calls = [];
    page.on('pageerror', e => errors.push(e.message));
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
  const me = (list = [HW], mine = {}) => (method, p) => p.endsWith('/me') ? {json: {class: {code: 'ABCDEF', name: '9 А', teacher: 'Айгүл'}, name: 'Дана', results: 0, homework: list, mine}}
    : p.endsWith('/result') ? {json: {ok: true}} : {status: 404};
  const student = (extra = {}) => ({'sana-auth-class': MEMBER, ...extra});
  const balance = page => page.evaluate(() => window.SANA_COINS.view().balance);
  async function answerAll(page) {
    for (let i = 0; i < 5; i++) {
      await page.locator('.hw-option').first().click();
      await page.locator('#hw-check').click();
      await page.locator('#hw-next').click();
    }
    await page.waitForTimeout(500);
  }

  await t.test('the teacher\'s homework takes the place of the lesson in the plan of a class student', async () => {
    const {page, errors} = await open('#home', {store: student(), classApi: me()});
    const card = page.locator('#homework-card');
    assert.match(await card.innerText(), /Мұғалімнің тапсырмасы/);
    assert.equal(await card.locator('.hm-btn').getAttribute('href'), '#homework/' + HW.id);
    assert.doesNotMatch(await card.innerText(), /Жаңа сабақ/);
    await page.goto(base + '#homework'); await page.waitForTimeout(400);
    assert.deepEqual(await page.locator('.hw-step').evaluateAll(n => n.map(x => x.id)), ['hw-step-teacher']);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('answering sends the result to the teacher and pays 15', async () => {
    const {page, errors, calls} = await open('#homework/' + HW.id, {store: student({'tarih-atlas-v1': {completed: ['stone-botai']}}), classApi: me()});
    assert.match(await page.locator('#hw-step-lesson').innerText(), /✓/);
    await answerAll(page);
    const sent = calls.filter(c => c.path.endsWith(`/homework/${HW.id}/result`));
    assert.equal(sent.length, 1);
    assert.equal(sent[0].body.result.total, 5);
    assert.deepEqual(sent[0].body.result.lessons, ['stone-botai']);
    assert.equal(sent[0].body.token, MEMBER.token);
    assert.equal(await balance(page), 15);
    await page.goto(base + '#home');
    await page.waitForTimeout(800);
    assert.match(await page.locator('#homework-card li.is-done').innerText(), /Мұғалімнің тапсырмасы/, 'done today: it stays in the plan, ticked');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the homework a student has opened is the one in today\'s plan, also when another is due sooner', async () => {
    const later = {...HW, id: 'd'.repeat(16), due: day(9)};
    const {page, errors} = await open('#homework/' + later.id, {store: student(), classApi: me([HW, later])});
    await page.goto(base + '#homework'); await page.waitForTimeout(400);
    assert.equal(await page.locator('#hw-step-teacher a.btn').getAttribute('href'), '#homework/' + later.id);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a failed send is sent again later', async () => {
    let fail = true;
    const api = (m, p, b, calls) => {
      if (p.endsWith('/result')) { if (fail) { fail = false; return {status: 503}; } return {json: {ok: true}}; }
      return me()(m, p);
    };
    const {page, errors, calls} = await open('#homework/' + HW.id, {store: student(), classApi: api});
    await answerAll(page);
    assert.equal(calls.filter(c => c.path.endsWith('/result')).length, 1);
    await page.reload();
    await page.waitForTimeout(1500);
    assert.equal(calls.filter(c => c.path.endsWith('/result')).length, 2);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('sana-auth-class-hw-pending') || '[]')), []);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('homework removed by the teacher disappears', async () => {
    const cached = {'sana-auth-class-hw': {code: 'ABCDEF', list: [HW], mine: {}}};
    const {page, errors} = await open('#home', {store: student(cached), classApi: me([])});
    assert.match(await page.locator('#homework-card').innerText(), /Ботай[\s\S]*Сабақты бастау/);
    await page.goto(base + '#homework/' + HW.id);
    await page.waitForTimeout(800);
    assert.match(await page.locator('main').innerText(), /Тапсырма табылмады/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  const results = calls => calls.filter(c => c.path.endsWith(`/homework/${HW.id}/result`));

  await t.test('questions first, lessons later still reaches the teacher and pays', async () => {
    const {page, errors, calls} = await open('#homework/' + HW.id, {store: student(), classApi: me()});
    await answerAll(page);
    assert.deepEqual(results(calls).map(c => c.body.result.lessons), [[]]);
    assert.equal(await balance(page), 0);
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('tarih-atlas-v1')) || {}; s.completed = ['stone-botai']; localStorage.setItem('tarih-atlas-v1', JSON.stringify(s)); });
    await page.goto(base + 'index.html#home'); // a fresh load, as when the student comes back after the lesson
    await page.waitForTimeout(1500);
    assert.deepEqual(results(calls).map(c => c.body.result.lessons), [[], ['stone-botai']]);
    assert.equal(await balance(page), 15);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('work done before rejoining is sent to the new membership', async () => {
    const mine = {};
    const answers = Object.fromEntries(HW.questions.map(id => ['ent:' + id, true]));
    const {page, errors, calls} = await open('#home', {store: student({'tarih-atlas-v1': {completed: ['stone-botai']},
      'sana-class-homework-v1': {[HW.id]: {answers, sent: 'all', paid: true}}}), classApi: (m, p, b) => {
      /* a new membership: the server has nothing until the result arrives, then keeps it */
      if (p.endsWith('/result')) { mine[HW.id] = {first: 1, t: 1, ...b.result}; return {json: {ok: true}}; }
      return me([HW], mine)(m, p);
    }});
    assert.equal(results(calls).length, 1);
    assert.equal(results(calls)[0].body.result.score, 5);
    await page.reload();
    await page.waitForTimeout(1500);
    assert.equal(results(calls).length, 1, 'sent once, not on every visit');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('a student who has just joined sees the homework at once', async () => {
    const api = (m, p, b) => p.endsWith('/join') ? {status: 201, json: {class: {code: 'ABCDEF', name: '9 А', teacher: 'Айгүл'}, studentId: MEMBER.studentId, token: MEMBER.token}} : me()(m, p);
    const {page, errors} = await open('#home', {classApi: api});
    await page.evaluate(() => document.getElementById('main').insertAdjacentHTML('afterbegin', '<div>' + window.SANA_CLASS.joinForm() + '</div>'));
    await page.locator('.cls-join input[name="code"]').fill('ABCDEF');
    await page.locator('.cls-join input[name="student"]').fill('Дана');
    await page.locator('.cls-join input[name="agree"]').check();
    await page.locator('.cls-join button').click();
    await page.waitForTimeout(1200);
    assert.match(await page.locator('#homework-card').innerText(), /Мұғалімнің тапсырмасы/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('when the class is deleted its homework goes away', async () => {
    const cached = {'sana-auth-class-hw': {code: 'ABCDEF', list: [HW], mine: {}}, 'tarih-atlas-v1': {completed: ['stone-botai']}};
    const {page, errors} = await open('#home', {store: student(cached), classApi: () => ({status: 404, json: {error: 'not_found'}})});
    assert.match(await page.locator('#homework-card').innerText(), /Қола[\s\S]*Сабақты бастау/);
    assert.equal(await page.evaluate(() => localStorage.getItem('sana-auth-class-hw')), null);
    assert.deepEqual(errors, []);
    await page.close();
  });

  /* the teacher's class: a small stateful stand-in for the class API */
  function teacherApi(homework = [], students = []) {
    return (method, p, body) => {
      if (method === 'GET' && p === '/api/class/ABCDEF') return {json: {class: {code: 'ABCDEF', name: '9 А', created: Date.now()}, students, homework: [...homework].reverse()}};
      if (method === 'POST' && p === '/api/class/ABCDEF/homework') { const hw = {id: 'b'.repeat(16), ...body, created: Date.now()}; homework.push(hw); return {status: 201, json: {homework: hw}}; }
      if (method === 'DELETE' && p.startsWith('/api/class/ABCDEF/homework/')) { homework.splice(0, homework.length, ...homework.filter(h => !p.endsWith(h.id))); return {json: {ok: true}}; }
      return {status: 404};
    };
  }

  await t.test('a teacher sets homework from the homework tab of a class', async () => {
    const {page, errors, calls} = await open('#class/ABCDEF/homework', {teacher: true, classApi: teacherApi()});
    await page.locator('.cls-hw-new select[name="lesson"]').first().selectOption('stone-botai');
    await page.locator('.cls-hw-new select[name="count"]').selectOption('10');
    assert.equal(await page.locator('.cls-hw-new input[name="due"]').inputValue(), day(7));
    await page.locator('.cls-hw-new button[type="submit"]').click();
    await page.waitForTimeout(800);
    const post = calls.find(c => c.method === 'POST' && c.path === '/api/class/ABCDEF/homework');
    assert.ok(post, 'the homework was sent');
    assert.deepEqual(post.body.lessons, ['stone-botai']);
    assert.equal(post.body.questions.length, 10);
    assert.ok(post.body.questions.every(id => id.startsWith('ancient-')));
    assert.equal(post.body.due, day(7));
    assert.equal(await page.locator('.cls-hw-item').count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the teacher sees who did the homework', async () => {
    const end = Date.parse(HW.due + 'T00:00:00Z') + 86400e3 - 5 * 3600e3;
    const students = [
      {id: '1'.repeat(16), name: 'Әли', joined: 1, results: [], homework: {[HW.id]: {first: end - 1000, t: end - 1000, score: 4, total: 5, wrong: ['ancient-2'], lessons: ['stone-botai']}}},
      {id: '2'.repeat(16), name: 'Бек', joined: 1, results: [], homework: {[HW.id]: {first: end + 1000, t: end + 1000, score: 3, total: 5, wrong: ['ancient-2', 'ancient-3'], lessons: ['stone-botai']}}},
      {id: '3'.repeat(16), name: 'Дана', joined: 1, results: [], homework: {}}];
    const {page, errors} = await open('#class/ABCDEF/homework', {teacher: true, classApi: teacherApi([HW], students)});
    const item = page.locator('.cls-hw-item');
    const text = await item.innerText();
    assert.match(text, /2\/3/);
    assert.match(text, /кеш тапсырды/);
    assert.match(text, /Дана/);
    const q = await page.evaluate(() => { const q = window.SANA_ENT_DATA.QUESTIONS.find(x => x.id === 'ancient-2'); return [q.q[0], q.a[0][0]]; });
    assert.ok(text.includes(q[0]) && text.includes(q[1]), 'the most missed question with its right answer');
    assert.deepEqual(errors, []);
    await page.close();
  });

  /* homework with the teacher's own questions (from the AI helper, checked and fixed) */
  const OWN = {id: 'c'.repeat(16), lessons: ['stone-botai'], questions: ['t1', 't2', 't3', 't4', 't5'], lang: 'kk', due: day(3), created: Date.now(),
    custom: Array.from({length: 5}, (_, i) => ({q: i ? `Мұғалім сұрағы ${i + 1}?` : 'Ботай <img src=x onerror="window.hacked=1"> қайда?',
      options: [`Дұрыс ${i + 1}`, `Қате А${i}`, `Қате Ә${i}`, `Қате Б${i}`], answer: 0, explain: 'Мәтінде солай жазылған.'}))};

  await t.test('a student answers the teacher\'s own questions', async () => {
    const {page, errors, calls} = await open('#homework/' + OWN.id, {store: student(), classApi: me([OWN])});
    const quiz = page.locator('#hw-quiz');
    assert.match(await quiz.innerText(), /Ботай <img src=x onerror="window.hacked=1"> қайда\?/);
    assert.match(await quiz.innerText(), /Мұғалім/);
    for (let i = 0; i < 5; i++) {
      await page.locator('.hw-option', {hasText: i === 1 ? `Қате А${i}` : `Дұрыс ${i + 1}`}).click();
      await page.locator('#hw-check').click();
      await page.locator('#hw-next').click();
    }
    await page.waitForTimeout(500);
    const sent = calls.filter(c => c.path.endsWith(`/homework/${OWN.id}/result`));
    assert.equal(sent.length, 1);
    assert.deepEqual([sent[0].body.result.score, sent[0].body.result.total, sent[0].body.result.wrong], [4, 5, ['t2']]);
    assert.equal(await page.evaluate(() => window.hacked), undefined);
    assert.equal(await page.evaluate(() => localStorage.getItem('sana-ent-mistakes')), null, 'not in the ЕНТ notebook');
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the teacher sees the most missed of their own questions', async () => {
    const students = [
      {id: '1'.repeat(16), name: 'Әли', joined: 1, results: [], homework: {[OWN.id]: {first: 1, t: 1, score: 4, total: 5, wrong: ['t2'], lessons: ['stone-botai']}}}];
    const {page, errors} = await open('#class/ABCDEF/homework', {teacher: true, classApi: teacherApi([OWN], students)});
    const text = await page.locator('.cls-hw-item').innerText();
    assert.match(text, /ИИ сұрақтары/);
    assert.match(text, /Мұғалім сұрағы 2\?/);
    assert.match(text, /Дұрыс 2/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the teacher deletes homework', async () => {
    const {page, errors, calls} = await open('#class/ABCDEF/homework', {teacher: true, classApi: teacherApi([HW])});
    await page.locator('[data-class-act="delete-hw"]').click();
    await page.waitForTimeout(800);
    assert.ok(calls.some(c => c.method === 'DELETE' && c.path === `/api/class/ABCDEF/homework/${HW.id}`));
    assert.equal(await page.locator('.cls-hw-item').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test('the teacher downloads the class report in Excel', async () => {
    const done = {first: 1000, t: 1000, score: 4, total: 5, wrong: ['ancient-2'], lessons: ['stone-botai']};
    const students = [{id: '1'.repeat(16), name: 'Әли', joined: 1, homework: {[HW.id]: done}, results: [{t: 1000, score: 12, total: 20, sec: 60, eras: {ancient: [1, 4]}, wrong: ['ancient-1']}]}];
    const {page, errors} = await open('#class/ABCDEF', {teacher: true, classApi: teacherApi([HW], students)});
    const [file] = await Promise.all([page.waitForEvent('download'), page.locator('[data-class-excel]').click()]);
    assert.match(file.suggestedFilename(), /^SANA-9-a-\d{4}-\d\d-\d\d\.xlsx$/);
    const text = fs.readFileSync(await file.path()).toString('utf8');
    assert.equal(text.slice(0, 2), 'PK');
    for (const word of ['Қорытынды', 'Тапсырмалар', 'Әли', 'Сынып есебі: 9 А']) assert.ok(text.includes(word), word);
    assert.doesNotMatch(text, /stone-botai/); // the lesson by its name, not its id
    assert.match(await page.locator('.cls-excel .cls-msg').innerText(), /Файл жүктелді/);
    assert.deepEqual(errors, []);
    await page.close();
    const none = await open('#class/ABCDEF', {teacher: true, classApi: teacherApi([HW], [])});
    assert.equal(await none.page.locator('[data-class-excel]').count(), 0, 'nothing to report on an empty class');
    await none.page.close();
  });

  await t.test('a student outside a class still gets a plan', async () => {
    const {page, errors, calls} = await open('#home', {store: {'tarih-atlas-v1': {completed: ['stone-botai']}}});
    assert.match(await page.locator('#homework-card').innerText(), /Қола[\s\S]*Сабақты бастау/);
    assert.deepEqual(calls, []);
    assert.deepEqual(errors, []);
    await page.close();
  });
});

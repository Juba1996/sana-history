/* The plan for the day follows the student's goal (docs/superpowers/specs/2026-12-23-plan-by-goal-design.md). */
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
const DONE = {'tarih-atlas-v1': {completed: ['stone-botai', 'bronze-steppe', 'saka-issyk']}};
const today = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);

test('the plan by the goal in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  /* goal null: a guest; save: the status of PATCH /api/profile; me: another answer of the sign-in check */
  async function open(hash, goal, {store = DONE, save = 200, me} = {}) {
    const context = await browser.newContext({viewport: {width: 390, height: 844}, reducedMotion: 'reduce'}), page = await context.newPage(), errors = [], sent = [];
    let now = goal;
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/**', r => {
      const q = r.request(), p = new URL(q.url()).pathname;
      if (p === '/api/auth/me') return me ? me(r) : r.fulfill({json: {enabled: true, clientId: 'x', user: now === null ? null : {name: 'Зере', email: 's@example.com', picture: '', profile: true, role: 'student', goal: now, admin: false}}});
      if (p === '/api/progress') return r.fulfill({json: {data: null, updatedAt: 0}});
      if (p === '/api/profile') { sent.push([q.method(), q.postDataJSON()]); if (save === 200) now = q.postDataJSON().goal; return r.fulfill({status: save, json: {}}); }
      if (p === '/api/coins') return r.fulfill({json: {balance: 0, today: {earned: 0, cap: 100}, streak: 0, owned: [], log: [], welcomed: true}});
      r.fulfill({status: 500, json: {}});
    });
    await page.addInitScript(store => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'ru');
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, JSON.stringify(v));
    }, store);
    await page.goto(base + hash);
    await page.waitForFunction(() => window.SANA_LATER?.ready && window.SANA_AUTH?.known);
    await page.waitForTimeout(500);
    const plan = () => page.evaluate(() => JSON.parse(localStorage.getItem('sana-homework-v1')));
    const steps = () => page.locator('.hw-step').evaluateAll(n => n.map(x => x.id.slice(8)));
    const end = async () => { assert.deepEqual(errors, []); await context.close(); };
    return {page, sent, plan, steps, end};
  }

  await t.test('goal ЕНТ: five ЕНТ questions; school, interest and a guest: a review of three', async () => {
    const ent = await open('#homework', 'ent');
    assert.deepEqual(await ent.steps(), ['lesson', 'ent']);
    assert.equal((await ent.plan()).items.length, 5);
    await ent.end();
    for (const goal of ['school', 'interest', null]) {
      const {page, plan, steps, end} = await open('#homework', goal);
      assert.deepEqual(await steps(), ['lesson', 'review'], String(goal));
      assert.match(await page.locator('#hw-step-review h2').innerText(), /Повторение пройденного/);
      assert.equal((await plan()).items.length, 3);
      assert.doesNotMatch(await page.locator('#hw-body .hw-steps').innerText(), /ЕНТ/);
      assert.equal(await page.locator('.hw-goal').count(), goal === null ? 0 : 1);
      await end();
    }
  });

  await t.test('a wrong answer of the review goes to the notebook, a right one is no fixed mistake', async () => {
    const {page, plan, end} = await open('#homework', 'school'), items = (await plan()).items;
    const correct = await page.evaluate(items => items.map(i => { const l = window.TARIH_COURSE.units.flatMap(u => u.lessons).find(l => l.id === i.ref); return (i.which === 'main' ? l : l.practice).correct; }), items);
    await page.locator(`.hw-option:not([data-i="${correct[0]}"])`).first().click(); await page.locator('#hw-check').click();
    assert.deepEqual(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('sana-mistakes-v1')))), [items[0].key]);
    assert.equal(await page.locator('.hw-result a').getAttribute('href'), '#lesson/' + items[0].ref);
    await page.locator('#hw-next').click();
    assert.equal(await page.locator('.hw-tag').count(), 0);
    await page.locator(`.hw-option[data-i="${correct[1]}"]`).click(); await page.locator('#hw-check').click();
    assert.match(await page.locator('.hw-yes').innerText(), /^✓ Верно!$/);
    await end();
  });

  await t.test('changing the goal: saved in the account, the plan changes at once, answers stay', async () => {
    const {page, sent, plan, steps, end} = await open('#homework', 'school');
    assert.equal(await page.locator('.hw-goal [aria-pressed="true"]').innerText(), 'Уроки в школе');
    await page.locator('.hw-option').first().click(); await page.locator('#hw-check').click(); await page.locator('#hw-next').click();
    await page.locator('.hw-goal [data-goal="ent"]').click();
    await page.waitForSelector('#hw-step-ent');
    assert.deepEqual(sent, [['PATCH', {goal: 'ent'}]]);
    assert.deepEqual(await steps(), ['lesson', 'ent']);
    assert.match(await page.locator('.hw-goal [role="status"]').innerText(), /Готово/);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.goal), 'ent', 'the keyboard stays on the choice');
    assert.equal(await page.evaluate(() => localStorage.getItem('sana-deep-default')), 'deep');
    await page.locator('.hw-goal [data-goal="interest"]').click();
    await page.waitForSelector('#hw-step-review');
    const hw = await plan();
    assert.equal(hw.items.filter(i => i.key in hw.answers).length, 1, 'the answered question stays answered');
    await page.reload(); await page.waitForTimeout(900);
    assert.deepEqual(await steps(), ['lesson', 'review']);
    await end();
  });

  await t.test('the goal is not saved: it says so and nothing changes', async () => {
    const {page, steps, end} = await open('#homework', 'school', {save: 500});
    await page.locator('.hw-goal [data-goal="ent"]').click();
    await page.waitForFunction(() => /Не сохранилось/.test(document.querySelector('.hw-goal [role="status"]').textContent));
    assert.equal(await page.locator('.hw-goal [aria-pressed="true"]').getAttribute('data-goal'), 'school');
    assert.equal(await page.locator('.hw-goal button:disabled').count(), 0);
    assert.deepEqual(await steps(), ['lesson', 'review']);
    await end();
  });

  await t.test('a plan of today: a paid one stays until tomorrow, an open one made before is built by the goal and keeps its done lesson', async () => {
    const old = {day: today(), src: '', lesson: 'saka-issyk', items: [{key: 'ent:ancient-1', kind: 'ent', ref: 'ancient-1', step: 'ent'}], answers: {}, paid: false};
    const a = await open('#homework', 'school', {store: {...DONE, 'sana-homework-v1': old}});
    assert.deepEqual(await a.steps(), ['lesson', 'review']);
    assert.equal((await a.plan()).lesson, 'saka-issyk');
    assert.equal(await a.page.locator('#hw-step-lesson.hw-step-done').count(), 1);
    await a.end();
    const b = await open('#homework', 'school', {store: {...DONE, 'sana-homework-v1': {...old, answers: {'ent:ancient-1': true}, paid: true, added: 15}}});
    assert.deepEqual(await b.steps(), ['lesson', 'ent']);
    await b.page.locator('.hw-goal [data-goal="interest"]').click();
    await b.page.waitForFunction(() => /завтра/.test(document.querySelector('.hw-goal [role="status"]').textContent));
    assert.equal((await b.plan()).paid, true);
    await b.end();
  });

  await t.test('no connection: the goal known before still leads the plan', async () => {
    const {steps, end} = await open('#homework', 'ent', {me: r => r.abort(), store: {...DONE, 'sana-auth-home': {role: 'student', name: 'Зере', goal: 'ent'}}});
    assert.deepEqual(await steps(), ['lesson', 'ent']);
    await end();
  });

  await t.test('practice: the mistakes that wait, the ЕНТ card, and the goal is changed there', async () => {
    const ent = await open('#practice', 'ent');
    assert.match(await ent.page.locator('.hm-ent').innerText(), /Подготовка к ЕНТ/);
    await ent.end();
    const {page, sent, end} = await open('#practice', 'school', {store: {...DONE, 'sana-mistakes-v1': {'lesson:stone-botai:main': 1}, 'sana-ent-mistakes': {'ancient-1': 1}}});
    assert.match(await page.locator('.pc-row[href="#homework"]').innerText(), /Работа над ошибками[\s\S]*Ждут повтора: 1/);
    await page.goto(base + '#home'); await page.waitForTimeout(400);
    assert.doesNotMatch(await page.locator('#homework-card').innerText(), /ЕНТ/);
    await page.goto(base + '#me'); await page.waitForTimeout(400);
    assert.match(await page.locator('.me-row[href="#homework"]').innerText(), /Урок, ошибки, повторение/);
    await page.goto(base + '#practice'); await page.waitForTimeout(400);
    await page.locator('[data-hm="ent"]').click();
    await page.waitForFunction(() => /Подготовка к ЕНТ/.test(document.querySelector('.hm-ent').innerText));
    assert.deepEqual(sent, [['PATCH', {goal: 'ent'}]]);
    await page.goto(base + '#home');
    await page.waitForFunction(() => /Вопросы ЕНТ/.test(document.querySelector('#homework-card').innerText));
    await end();
  });
});

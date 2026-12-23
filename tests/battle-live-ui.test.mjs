/* «Тірі сайыс» — the live class battle in a real browser against dist/: the board (teacher) and a phone (student) in one room.
   The socket is replaced by the test (page.routeWebSocket); behind it the same battle-core.js rules run, as in the Durable Object.
   Skipped where Playwright is not installed. */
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
const B = globalThis.SANA_BATTLE_CORE, L = B.live;
const ENT = (() => { const window = {}; vm.runInNewContext(fs.readFileSync(path.join(root, 'ent-data.js'), 'utf8'), {window}); return window.SANA_ENT_DATA; })();
const Q = new Map(ENT.QUESTIONS.map(q => [q.id, q]));
const MEMBER = {code: 'ABCDEF', studentId: '0123456789abcdef', token: 'f'.repeat(64), name: 'Дана', className: '9 А', teacher: 'Айгүл'};
const PHONE = {width: 390, height: 844}, DESK = {width: 1280, height: 900};

/* the fake Durable Object: one room for every page of a subtest */
function fakeRoom() {
  const room = {s: null, sockets: [], tickets: new Map(), received: [], open: true, kick: null};
  const view = x => JSON.stringify(L.view(room.s, x.who, Date.now()));
  room.broadcast = (list = room.sockets) => list.filter(x => !x.closed).forEach(x => x.ws.send(view(x)));
  room.connect = ws => {
    const ticket = new URL(ws.url()).searchParams.get('ticket');
    let who;
    if (ticket) {
      const rec = room.tickets.get(ticket);
      room.tickets.delete(ticket);
      if (!rec || !room.s || L.join(room.s, rec) !== 'ok') { ws.close({code: 1008}); return; }
      room.sockets.filter(x => x.who.id === rec.id).forEach(x => { x.closed = true; x.ws.close({code: 4002, reason: 'replaced'}); });
      who = {role: 'player', id: rec.id};
    } else { room.s ||= L.create('ABCDEF'); who = {role: 'host'}; }
    const x = {ws, who, closed: false};
    room.sockets.push(x);
    ws.onMessage(text => {
      if (text === 'ping') return ws.send('pong');
      const msg = JSON.parse(text), now = Date.now();
      room.received.push({role: who.role, msg});
      if (who.role === 'player') {
        L.answer(room.s, who.id, msg, now);
        if (L.allAnswered(room.s)) { L.reveal(room.s); return room.broadcast(); }
        return room.broadcast(room.sockets.filter(y => y.who.role === 'host' || y === x));
      }
      if (msg.t === 'start') L.start(room.s, msg.questions, now);
      if (msg.t === 'next') { if (room.s.phase === 'question') L.reveal(room.s); else L.next(room.s, now); }
      if (msg.t === 'kick') {
        L.kick(room.s, msg.id);
        room.sockets.filter(y => y.who.id === msg.id && !y.closed).forEach(y => { y.closed = true; y.ws.send(JSON.stringify({type: 'kicked'})); y.ws.close({code: 4001, reason: 'kicked'}); });
      }
      if (msg.t === 'end') { room.sockets.filter(y => !y.closed).forEach(y => { y.closed = true; y.ws.send(JSON.stringify({type: 'ended'})); y.ws.close({code: 1000}); }); room.s = null; return; }
      room.broadcast();
    });
    ws.onClose(() => { x.closed = true; });
    room.broadcast();
  };
  /* POST /battle/ticket */
  room.ticket = body => {
    if (!room.open || !room.s) return {status: 404, json: {error: 'no_battle'}};
    if (room.s.kicked.includes(body.studentId)) return {status: 403, json: {error: 'kicked'}};
    const t = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
    room.tickets.set(t, {id: body.studentId, name: body.studentId === MEMBER.studentId ? 'Дана' : 'Әли'});
    return {json: {ticket: t}};
  };
  room.drop = id => room.sockets.filter(x => x.who.id === id && !x.closed).forEach(x => { x.closed = true; x.ws.close({code: 1011, reason: 'gone'}); });
  return room;
}

test('the live class battle in the browser', {skip: !chromium && 'playwright is not installed'}, async t => {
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

  async function open(hash, {room, store = {}, teacher = false, viewport = DESK, clock = false, classApi = () => ({status: 404})} = {}) {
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
      const out = p.endsWith('/battle/ticket') && room ? room.ticket(body)
        : p.endsWith('/me') ? {json: {class: {code: 'ABCDEF', name: '9 А', teacher: 'Айгүл'}, name: 'Дана', results: 0, homework: [], mine: {}, daybattles: [], battles: {}, live: Boolean(room?.s)}}
        : classApi(q.method(), p, body);
      r.fulfill({status: out.status || 200, json: out.json || {}});
    });
    if (room) await page.routeWebSocket(/\/api\/class\/ABCDEF\/battle\/live/, ws => room.connect(ws));
    page.on('dialog', d => d.accept());
    await page.addInitScript(store => {
      if (sessionStorage.getItem('t')) return;
      sessionStorage.setItem('t', '1');
      localStorage.setItem('sana-onboard', '{"lang":1,"tour":1}');
      localStorage.setItem('sana-language', 'kk');
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, JSON.stringify(v));
    }, store);
    await page.goto(base + hash);
    await page.waitForTimeout(1200);
    return {page, errors, calls};
  }
  const student = () => ({'sana-auth-class': MEMBER});
  const current = room => room.s.questions[room.s.k];
  const rightPos = room => B.rightAt(current(room).order);

  await t.test('a whole battle: lobby with the code and QR, questions on the board and the phone, reveal, podium', async () => {
    const room = fakeRoom();
    const board = await open('#classbattle/host/ABCDEF', {room, teacher: true});
    assert.match(await board.page.locator('.cbl-code').innerText(), /ABCDEF/);
    await board.page.locator('.cbl-qr svg').waitFor();
    const phone = await open('#classbattle/live/ABCDEF', {room, store: student(), viewport: PHONE});
    await phone.page.locator('.cbl-wait').waitFor();
    assert.match(await phone.page.locator('.cbl-wait').innerText(), /Дана/);
    await board.page.locator('.cbl-players li', {hasText: 'Дана'}).waitFor();

    await board.page.locator('.cbl-setup input[value="soviet"]').check();
    await board.page.locator('.cbl-setup select[name="count"]').selectOption('5');
    await board.page.locator('.cbl-start').click();
    await phone.page.locator('.cbl-q').waitFor();
    const start = room.received.find(r => r.msg.t === 'start');
    assert.equal(start.msg.questions.length, 5);
    assert.ok(B.validQuestions(start.msg.questions));
    assert.ok(start.msg.questions.every(q => q.id.startsWith('soviet-')));

    const q0 = Q.get(current(room).id);
    assert.equal(await phone.page.locator('.cbl-q').innerText(), q0.q[0], 'the phone shows the question text too');
    assert.equal(await board.page.locator('.cbl-q').innerText(), q0.q[0]);
    assert.equal(await phone.page.locator('.cb-option').count(), 4);
    assert.equal(await board.page.locator('.cb-option.is-right').count(), 0, 'no right answer before the reveal');
    assert.equal(await phone.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'nothing sideways on a phone');

    await phone.page.locator(`.cb-option[data-pos="${rightPos(room)}"]`).click();
    await phone.page.locator('.cbl-result').waitFor();
    assert.match(await phone.page.locator('.cbl-result').innerText(), /Дұрыс!\s*\+\d{3,4}/);
    await board.page.locator('.cb-option.is-right').waitFor();
    assert.equal(await board.page.locator('.cb-option.is-right').getAttribute('data-pos'), String(B.rightAt(current(room).order)));
    assert.match(await board.page.locator('.cb-option.is-right .cbl-count').innerText(), /1/);
    assert.match(await board.page.locator('.cbl-top').innerText(), /Дана/);
    assert.match(await board.page.locator('.cbl-explain').innerText(), new RegExp(q0.x[0].slice(0, 12)));

    await board.page.locator('.cbl-next').click();
    await phone.page.locator('.cbl-q').waitFor();
    const wrongId = current(room).id;
    await phone.page.locator(`.cb-option[data-pos="${(rightPos(room) + 1) % 4}"]`).click();
    await phone.page.locator('.cbl-result').waitFor();
    assert.match(await phone.page.locator('.cbl-result').innerText(), /Қате/);
    assert.match(await phone.page.locator('.cbl-result').innerText(), new RegExp(Q.get(wrongId).a[0][0].slice(0, 12).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'the right answer is shown');
    const book = await phone.page.evaluate(() => JSON.parse(localStorage.getItem('sana-ent-mistakes') || '{}'));
    assert.deepEqual(Object.keys(book), [wrongId], 'the wrong answer goes to the UNT notebook');

    const before = await phone.page.evaluate(() => window.SANA_COINS.view().balance);
    for (let k = 2; k < 5; k++) {
      await board.page.locator('.cbl-next').click();             // the next question
      await board.page.locator('.cbl-q').waitFor();
      await board.page.locator('.cbl-next').click();             // the teacher reveals it early
      await board.page.locator('.cb-option.is-right').waitFor();
    }
    await board.page.locator('.cbl-next').click();               // the results
    await board.page.locator('.cbl-podium').waitFor();
    assert.match(await board.page.locator('.cbl-p1').innerText(), /Дана/);
    assert.equal(await board.page.locator('.cbl-rows tbody tr').count(), 1);
    await phone.page.locator('.cbl-final').waitFor();
    assert.match(await phone.page.locator('.cbl-final').innerText(), /1\s*\/\s*1/);
    await phone.page.waitForTimeout(300);
    assert.equal(await phone.page.evaluate(() => window.SANA_COINS.view().balance), before + 5, 'game coins at the final');

    await board.page.locator('.cbl-end').click();
    await phone.page.locator('.cbl-over').waitFor();
    assert.deepEqual([...board.errors, ...phone.errors], []);
    await board.page.close(); await phone.page.close();
  });

  await t.test('a phone that loses the connection comes back by itself; a kicked student is told so', async () => {
    const room = fakeRoom();
    const board = await open('#classbattle/host/ABCDEF', {room, teacher: true});
    const phone = await open('#classbattle/live/ABCDEF', {room, store: student(), viewport: PHONE});
    await phone.page.locator('.cbl-wait').waitFor();
    room.drop(MEMBER.studentId);
    await phone.page.waitForTimeout(2500);
    assert.equal(phone.calls.filter(c => c.path.endsWith('/battle/ticket')).length, 2, 'a new ticket after the drop');
    await phone.page.locator('.cbl-wait').waitFor();
    await board.page.locator(`.cbl-kick[data-id="${MEMBER.studentId}"]`).click();
    await phone.page.locator('.cbl-over').waitFor();
    assert.match(await phone.page.locator('.cbl-over').innerText(), /шығарды/);
    await phone.page.waitForTimeout(2500);
    assert.equal(phone.calls.filter(c => c.path.endsWith('/battle/ticket')).length, 2, 'a kicked phone does not come back');
    assert.deepEqual([...board.errors, ...phone.errors], []);
    await board.page.close(); await phone.page.close();
  });

  await t.test('before the teacher opens it the phone waits; outside the class it asks to join; the banner leads in', async () => {
    const room = fakeRoom();
    const phone = await open('#classbattle/live/ABCDEF', {room, store: student(), viewport: PHONE, clock: true});
    await phone.page.locator('.cbl-wait').waitFor();
    assert.match(await phone.page.locator('.cbl-wait').innerText(), /әлі ашқан жоқ/);
    room.s = L.create('ABCDEF');
    await phone.page.clock.fastForward(5100);
    await phone.page.locator('.cbl-wait', {hasText: 'Дана'}).waitFor();
    await phone.page.close();

    const guest = await open('#classbattle/live/ABCDEF', {room, viewport: PHONE});
    assert.equal(await guest.page.locator('.cbl-phone .cls-join input[name="code"]').inputValue(), 'ABCDEF');
    await guest.page.close();
    const other = await open('#classbattle/live/ABCDEF', {room, store: {'sana-auth-class': {...MEMBER, code: 'ZZZZZZ'}}});
    assert.equal(await other.page.locator('.cbl-phone .cls-join input[name="code"]').inputValue(), 'ABCDEF');
    assert.match(await other.page.locator('.cbl-phone').innerText(), /басқа сынып/i);
    await other.page.close();

    const home = await open('#home', {room, store: student()});
    await home.page.locator('#classbattle-banner .cb-banner.is-live').waitFor();
    assert.equal(await home.page.locator('#classbattle-banner .cb-banner.is-live').getAttribute('href'), '#classbattle/live/ABCDEF');
    assert.deepEqual(home.errors, []);
    await home.page.close();
  });

  await t.test('the teacher\'s class page opens the board and lists finished live battles', async () => {
    const hardId = ENT.QUESTIONS[0].id;
    const view = {class: {code: 'ABCDEF', name: '9 А', created: 1}, students: [], homework: [], daybattles: [],
      livebattles: [{id: 'a'.repeat(16), t: Date.now(), total: 10, players: 3, rows: [{name: 'Әли', score: 8200, right: 9, place: 1}, {name: 'Дана', score: 7000, right: 8, place: 2}], hardest: [{id: hardId, wrong: 3, n: 3}]}]};
    const {page, errors} = await open('#class/ABCDEF/battle', {teacher: true, classApi: () => ({json: view})});
    assert.equal(await page.locator('.cbl-open').getAttribute('href'), '#classbattle/host/ABCDEF');
    assert.match(await page.locator('.cbl-history').innerText(), /Әли/);
    assert.match(await page.locator('.cbl-history .cls-missed').innerText(), new RegExp(ENT.QUESTIONS[0].a[0][0].slice(0, 12)));
    assert.deepEqual(errors, []);
    await page.close();
  });
});

/* The live class battle on the server: the Durable Object (server/battle-live.mjs) and the Worker's checks (server/classes.mjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {ClassBattle} from '../server/battle-live.mjs';
import {handleClasses} from '../server/classes.mjs';

const B = globalThis.SANA_BATTLE_CORE;
const CODE = 'K7M2QX';
const A = 'a1'.repeat(8), B2 = 'b2'.repeat(8);
class MemoryKV {
  map = new Map();
  async get(k, type) { const v = this.map.get(k); return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; }
  async put(k, v) { this.map.set(k, v); }
  async delete(k) { this.map.delete(k); }
  async list({prefix = '', limit = 1000} = {}) { return {keys: [...this.map.keys()].filter(k => k.startsWith(prefix)).sort().slice(0, limit).map(name => ({name})), list_complete: true}; }
}
class Storage {
  map = new Map(); alarm = null;
  async get(k) { return this.map.has(k) ? structuredClone(this.map.get(k)) : undefined; }
  async put(k, v) { this.map.set(k, structuredClone(v)); }
  async delete(k) { return this.map.delete(k); }
  async deleteAll() { this.map.clear(); }
  async setAlarm(t) { this.alarm = t; }
  async getAlarm() { return this.alarm; }
  async deleteAlarm() { this.alarm = null; }
}
class Socket {
  sent = []; closed = null; att = null; tags = [];
  send(m) { if (this.closed) throw new Error('closed'); this.sent.push(JSON.parse(m)); }
  close(code, reason) { this.closed = {code, reason}; }
  serializeAttachment(a) { this.att = structuredClone(a); }
  deserializeAttachment() { return this.att; }
  get last() { return this.sent.at(-1); }
}
function room() {
  const storage = new Storage(), sockets = [];
  const ctx = {storage, acceptWebSocket(ws, tags) { ws.tags = tags; sockets.push(ws); }, getWebSockets: tag => sockets.filter(w => !w.closed && (!tag || w.tags.includes(tag)))};
  const env = {ACCOUNTS: new MemoryKV()};
  const d = new ClassBattle(ctx, env);
  let clock = 1_000_000;
  d.now = () => clock;
  const tick = ms => { clock += ms; };
  const host = async () => (await d.enter({code: CODE, host: '1'}, () => new Socket())).ws;
  const ticket = async (id, name) => d.fetch(new Request('https://battle/ticket', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({code: CODE, id, name})}));
  const player = async (id, name) => { const t = await (await ticket(id, name)).json(); return (await d.enter({code: CODE, ticket: t.ticket}, () => new Socket())).ws; };
  const say = (ws, msg) => d.webSocketMessage(ws, typeof msg === 'string' ? msg : JSON.stringify(msg));
  return {d, ctx, env, storage, host, ticket, player, say, tick, now: () => clock};
}
const bank = B.ERAS.flatMap(era => Array.from({length: 6}, (_, i) => ({id: `${era}-${i + 1}`, era})));
const five = () => B.pick({eras: [], count: 5, bank});
const rightOf = v => B.rightAt(v.q.order);

test('the teacher opens a lobby; students need a one-time ticket that lives 60 seconds', async () => {
  const r = room();
  assert.equal((await r.ticket(A, 'Әли')).status, 404, 'no ticket before the teacher opens the battle');
  const board = await r.host();
  assert.equal(board.last.phase, 'lobby');
  const t = await (await r.ticket(A, 'Әли')).json();
  assert.match(t.ticket, /^[a-f0-9]{64}$/);
  const ok = await r.d.enter({code: CODE, ticket: t.ticket}, () => new Socket());
  assert.ok(ok.ws);
  assert.deepEqual(ok.ws.att, {role: 'player', id: A});
  assert.equal((await r.d.enter({code: CODE, ticket: t.ticket}, () => new Socket())).status, 403, 'a ticket works once');
  const old = await (await r.ticket(B2, 'Дана')).json();
  r.tick(61_000);
  assert.equal((await r.d.enter({code: CODE, ticket: old.ticket}, () => new Socket())).status, 403, 'a ticket expires');
  assert.equal((await r.d.enter({code: CODE, ticket: 'f'.repeat(64)}, () => new Socket())).status, 403);
  assert.deepEqual(board.last.list.map(p => p.name), ['Әли']);
  assert.equal(ok.ws.last.me.name, 'Әли');
});

test('a round: the question goes out without the right answer; one answer each; everyone answered → reveal', async () => {
  const r = room();
  const board = await r.host(), a = await r.player(A, 'Әли'), b = await r.player(B2, 'Дана');
  await r.say(a, {t: 'start', questions: five()});
  assert.equal(a.last.phase, 'lobby', 'a student cannot start');
  await r.say(board, {t: 'start', questions: five().slice(0, 4)});
  assert.equal(board.last.type, 'error');
  await r.say(board, {t: 'start', questions: five()});
  for (const ws of [board, a, b]) { assert.equal(ws.last.phase, 'question'); assert.ok(!('right' in ws.last)); assert.equal(ws.last.left, 20_000); }
  assert.equal(r.storage.alarm, r.now() + 21_000, 'the alarm reveals a second after the deadline');
  const q = a.last, right = B.rightAt(q.q.order);
  r.tick(4000);
  await r.say(a, {t: 'answer', k: 0, choice: right});
  await r.say(a, {t: 'answer', k: 0, choice: (right + 1) % 4});
  assert.equal(a.last.me.choice, right, 'the first answer stays');
  assert.equal(board.last.answered, 1);
  assert.equal(b.last.answered, 0, 'other phones are not told about each answer');
  await r.say(b, {t: 'answer', k: 0, choice: (right + 1) % 4});
  for (const ws of [board, a, b]) { assert.equal(ws.last.phase, 'reveal'); assert.equal(ws.last.right, right); }
  assert.equal(a.last.me.points, 900);
  assert.equal(b.last.me.points, 0);
  await r.say(board, {t: 'next'});
  assert.equal(a.last.phase, 'question');
  assert.equal(a.last.k, 1);
  await r.say(a, 'not json');
  await r.say(a, 'x'.repeat(5000));
  assert.equal(a.last.k, 1, 'junk is ignored');
});

test('the alarm reveals a question nobody finished; the teacher can reveal early', async () => {
  const r = room();
  const board = await r.host(), a = await r.player(A, 'Әли');
  await r.say(board, {t: 'start', questions: five()});
  r.tick(10_000);
  await r.d.alarm();
  assert.equal(a.last.phase, 'question', 'too early');
  r.tick(11_000);
  await r.d.alarm();
  assert.equal(a.last.phase, 'reveal');
  assert.equal(a.last.me.choice, -1);
  await r.say(board, {t: 'next'});
  await r.say(board, {t: 'next'});
  assert.equal(board.last.phase, 'reveal', 'next during a question reveals it');
});

test('a phone that comes back keeps its score and its answer; a second tab replaces the first', async () => {
  const r = room();
  const board = await r.host(), a = await r.player(A, 'Әли');
  await r.player(B2, 'Дана');
  await r.say(board, {t: 'start', questions: five()});
  await r.say(a, {t: 'answer', k: 0, choice: rightOf(a.last)});
  const again = await r.player(A, 'Әли');
  assert.deepEqual(a.closed, {code: 4002, reason: 'replaced'});
  assert.equal(again.last.phase, 'question');
  assert.equal(again.last.me.choice, rightOf(again.last));
  await r.say(again, {t: 'answer', k: 0, choice: (rightOf(again.last) + 1) % 4});
  await r.say(board, {t: 'next'});
  assert.equal(again.last.me.score, 1000);
});

test('a kicked student is closed and cannot get a ticket again', async () => {
  const r = room();
  const board = await r.host(), a = await r.player(A, 'Әли');
  await r.say(board, {t: 'kick', id: A});
  assert.equal(a.sent.at(-1).type, 'kicked');
  assert.deepEqual(a.closed, {code: 4001, reason: 'kicked'});
  assert.deepEqual(board.last.list, []);
  assert.equal((await r.ticket(A, 'Әли')).status, 403);
});

test('the final is saved for the teacher; «end» closes everyone and clears the battle', async () => {
  const r = room();
  const board = await r.host(), a = await r.player(A, 'Әли'), b = await r.player(B2, 'Дана');
  await r.say(board, {t: 'start', questions: five()});
  for (let k = 0; k < 5; k++) {
    await r.say(a, {t: 'answer', k, choice: rightOf(a.last)});
    await r.say(b, {t: 'answer', k, choice: (rightOf(b.last) + 1) % 4});
    await r.say(board, {t: 'next'});
  }
  assert.equal(board.last.phase, 'final');
  assert.deepEqual(board.last.rows.map(x => x.name), ['Әли', 'Дана']);
  assert.equal(board.last.hardest.length, 0, 'half right is not «hard»');
  const saved = await r.env.ACCOUNTS.get('battle:' + CODE, 'json');
  assert.equal(saved.length, 1);
  assert.deepEqual(saved[0].rows.map(x => [x.name, x.score, x.right]), [['Әли', 5000, 5], ['Дана', 0, 0]]);
  assert.equal(saved[0].total, 5);
  await r.say(board, {t: 'next'});
  assert.equal((await r.env.ACCOUNTS.get('battle:' + CODE, 'json')).length, 1, 'saved once');
  await r.say(board, {t: 'start', questions: five()});
  assert.equal(a.last.phase, 'question', 'one more round');
  assert.equal(a.last.me.score, 0);
  await r.say(board, {t: 'end'});
  for (const ws of [board, a, b]) { assert.equal(ws.sent.at(-1).type, 'ended'); assert.equal(ws.closed.code, 1000); }
  assert.equal(r.storage.map.size, 0);
  assert.equal(r.storage.alarm, null);
  assert.deepEqual(await (await r.d.fetch(new Request('https://battle/status'))).json(), {phase: null});
});

test('an hour without anything ends the battle', async () => {
  const r = room();
  const board = await r.host();
  assert.deepEqual(await (await r.d.fetch(new Request('https://battle/status'))).json(), {phase: 'lobby'});
  r.tick(3_600_001);
  await r.d.alarm();
  assert.equal(board.sent.at(-1).type, 'ended');
  assert.equal(r.storage.map.size, 0);
});

/* ---------- the Worker in front of it ---------- */
const origin = 'https://sana-history.example';
const fakeBattles = () => {
  const calls = [];
  return {calls, idFromName: n => 'id:' + n, get: id => ({fetch: async req => {
    const u = new URL(req.url);
    calls.push({id, path: u.pathname, query: Object.fromEntries(u.searchParams), upgrade: req.headers.get('upgrade'), body: req.method === 'POST' ? await req.json() : null});
    return u.pathname === '/status' ? Response.json({phase: 'question'}) : Response.json({ok: true});
  }})};
};
async function school(withBattles = true) {
  const e = {GOOGLE_CLIENT_ID: '1234-test.apps.googleusercontent.com', ACCOUNTS: new MemoryKV(), ...(withBattles ? {BATTLES: fakeBattles()} : {})};
  const sid = 'a'.repeat(64), other = 'b'.repeat(64);
  await e.ACCOUNTS.put('session:' + sid, JSON.stringify({sub: 't-1', name: 'Айгүл'}));
  await e.ACCOUNTS.put('session:' + other, JSON.stringify({sub: 't-2', name: 'Basqa'}));
  const post = (path, body, headers = {}) => handleClasses(new Request(origin + path, {method: 'POST', headers: {origin, 'content-type': 'application/json', ...headers}, body: JSON.stringify(body)}), e);
  const {code} = await (await post('/api/class', {name: '7 Ә'}, {cookie: 'sana_session=' + sid})).json();
  const student = await (await post(`/api/class/${code}/join`, {name: 'Әли'})).json();
  const socket = (query = '', headers = {}) => handleClasses(new Request(`${origin}/api/class/${code}/battle/live${query}`, {headers: {upgrade: 'websocket', origin, ...headers}}), e);
  return {e, code, student, post, socket, teacher: 'sana_session=' + sid, stranger: 'sana_session=' + other};
}

test('the Worker: only the class teacher hosts, from the site itself; a student connects with a ticket', async () => {
  const s = await school();
  assert.equal((await s.socket('', {cookie: s.teacher, upgrade: ''})).status, 426);
  assert.equal((await s.socket('', {cookie: s.teacher, origin: 'https://evil.example'})).status, 403);
  assert.equal((await s.socket('')).status, 401);
  assert.equal((await s.socket('', {cookie: s.stranger})).status, 404);
  assert.equal((await s.socket('', {cookie: s.teacher})).status, 200);
  assert.deepEqual(s.e.BATTLES.calls.at(-1), {id: 'id:' + s.code, path: '/connect', query: {code: s.code, host: '1'}, upgrade: 'websocket', body: null});
  assert.equal((await s.socket('?ticket=abc')).status, 400);
  assert.equal((await s.socket('?ticket=' + 'c'.repeat(64) + '&host=1')).status, 200);
  assert.deepEqual(s.e.BATTLES.calls.at(-1).query, {code: s.code, ticket: 'c'.repeat(64)}, 'a student cannot ask to be the host');
});

test('the Worker: a ticket needs the student token; «me» tells if a battle is on', async () => {
  const s = await school();
  const {studentId, token} = s.student;
  assert.equal((await s.post(`/api/class/${s.code}/battle/ticket`, {studentId, token: 'f'.repeat(64)})).status, 403);
  assert.equal((await s.post(`/api/class/${s.code}/battle/ticket`, {studentId, token})).status, 200);
  assert.deepEqual(s.e.BATTLES.calls.at(-1).body, {code: s.code, id: studentId, name: 'Әли'});
  assert.equal((await (await s.post(`/api/class/${s.code}/me`, {studentId, token})).json()).live, true);
  const off = await school(false);
  assert.equal((await (await off.post(`/api/class/${off.code}/me`, {studentId: off.student.studentId, token: off.student.token})).json()).live, false);
  assert.equal((await off.post(`/api/class/${off.code}/battle/ticket`, {studentId: off.student.studentId, token: off.student.token})).status, 503);
});

test('the Worker: the teacher sees past live battles; deleting the class removes them', async () => {
  const s = await school();
  await s.e.ACCOUNTS.put('battle:' + s.code, JSON.stringify([{id: 'x1', t: 1}, {id: 'x2', t: 2}]));
  const view = await (await handleClasses(new Request(`${origin}/api/class/${s.code}`, {headers: {cookie: s.teacher}}), s.e)).json();
  assert.deepEqual(view.livebattles.map(b => b.id), ['x2', 'x1']);
  await handleClasses(new Request(`${origin}/api/class/${s.code}`, {method: 'DELETE', headers: {cookie: s.teacher, origin}}), s.e);
  assert.equal(await s.e.ACCOUNTS.get('battle:' + s.code), null);
});

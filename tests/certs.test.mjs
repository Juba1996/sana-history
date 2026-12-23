/* Certificates for passed levels: issued by the server to Plus students from the account's saved progress,
   checked by anyone by number. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {handleCerts} from '../server/certs.mjs';
import {touchUser} from '../server/users.mjs';
import {trackUnits} from '../server/course-ids.mjs';

const origin = 'https://sana-history.example';
class MemoryKV {
  map = new Map(); meta = new Map();
  async get(k, type) { const v = this.map.get(k); return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; }
  async put(k, v, o = {}) { this.map.set(k, v); if (o.metadata) this.meta.set(k, o.metadata); }
  async delete(k) { this.map.delete(k); this.meta.delete(k); }
  async list({prefix = '', limit = 1000}) { const keys = [...this.map.keys()].filter(k => k.startsWith(prefix)).sort().slice(0, limit); return {keys: keys.map(name => ({name, metadata: this.meta.get(name)})), list_complete: true}; }
}
const sid = n => String(n).repeat(64).slice(0, 64);
const DAY = 864e5;
async function setup({plus = Date.now() + 30 * DAY, passed = ['ancient', 'turkic']} = {}) {
  const ACCOUNTS = new MemoryKV();
  ACCOUNTS.map.set('session:' + sid(2), JSON.stringify({sub: '222', name: 'Zere_07', email: 'student@example.com'}));
  const env = {ACCOUNTS, GOOGLE_CLIENT_ID: 'x.apps.googleusercontent.com'};
  await touchUser(env, {sub: '222', name: 'Zere_07', email: 'student@example.com'});
  const rec = await ACCOUNTS.get('user:222', 'json');
  await ACCOUNTS.put('user:222', JSON.stringify({...rec, plus}));
  if (passed) await progress(env, passed);
  return env;
}
const progress = (env, passedUnits, raw) => env.ACCOUNTS.put('progress:222', JSON.stringify({data: {'tarih-atlas-v1': raw ?? JSON.stringify({passedUnits, completed: []})}, updatedAt: Date.now()}));
const req = (path, method = 'GET', body, session = 2, from = origin) => new Request(origin + path, {method,
  headers: {...(session ? {cookie: 'sana_session=' + sid(session)} : {}), ...(method !== 'GET' ? {origin: from, 'content-type': 'application/json'} : {})},
  ...(body !== undefined ? {body: JSON.stringify(body)} : {})});
const call = async (env, ...args) => { const r = await handleCerts(req(...args), env); return {status: r.status, body: await r.json()}; };
const CODE = /^SANA-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

test('other paths are not ours; the list needs sign-in and starts empty', async () => {
  const env = await setup();
  assert.equal(await handleCerts(req('/api/plus'), env), null);
  assert.equal((await call(env, '/api/certs', 'GET', undefined, 0)).status, 401);
  const r = await call(env, '/api/certs');
  assert.equal(r.status, 200);
  assert.deepEqual({name: r.body.name, certs: r.body.certs}, {name: '', certs: []});
  assert.ok(r.body.plus > Date.now());
});

test('a Plus student gets a numbered certificate for a passed level; the name is asked once and kept', async () => {
  const env = await setup();
  assert.equal((await call(env, '/api/certs', 'POST', {ref: 'ancient'})).body.error, 'name_required');
  for (const name of ['А', '<b>Зере</b>', 'Зере\u0007Ахмет', 'x'.repeat(61), '12345', '']) {
    assert.equal((await call(env, '/api/certs', 'POST', {ref: 'ancient', name})).body.error, 'bad_name', JSON.stringify(name));
  }
  const first = await call(env, '/api/certs', 'POST', {ref: 'ancient', name: '  Зере   Ахметова '});
  assert.equal(first.status, 200);
  assert.match(first.body.code, CODE);
  assert.equal(first.body.name, 'Зере Ахметова');
  assert.equal(first.body.ref, 'ancient');
  const again = await call(env, '/api/certs', 'POST', {ref: 'ancient', name: 'Басқа Адам'});
  assert.equal(again.body.code, first.body.code, 'one certificate per level');
  const second = await call(env, '/api/certs', 'POST', {ref: 'turkic', name: 'Басқа Адам'});
  assert.equal(second.body.name, 'Зере Ахметова', 'the name never changes');
  assert.notEqual(second.body.code, first.body.code);
  const list = await call(env, '/api/certs');
  assert.equal(list.body.name, 'Зере Ахметова');
  assert.deepEqual(list.body.certs.map(c => c.ref).sort(), ['ancient', 'turkic']);
  for (const name of ["Ж. О'Нил-Смит", 'Ayana Serik']) {
    const env2 = await setup();
    assert.equal((await call(env2, '/api/certs', 'POST', {ref: 'ancient', name})).status, 200, name);
  }
});

test('only passed levels, each by itself; unknown refs refused; tracks need every level', async () => {
  const env = await setup({passed: ['ancient', 'medieval']});
  const ask = ref => call(env, '/api/certs', 'POST', {ref, name: 'Зере Ахметова'});
  assert.equal((await ask('medieval')).status, 200, 'one passed before the order was kept');
  assert.equal((await ask('turkic')).body.error, 'not_passed');
  assert.equal((await ask('ancient')).status, 200);
  assert.equal((await ask('nope')).body.error, 'unknown_ref');
  assert.equal((await ask('track:nope')).body.error, 'unknown_ref');
  assert.equal((await ask(42)).body.error, 'unknown_ref');
  assert.equal((await ask('track:history')).body.error, 'not_passed');
  await progress(env, trackUnits.history);
  assert.equal((await ask('track:history')).status, 200);
  await progress(env, null, '{broken');
  assert.equal((await ask('turkic')).body.error, 'not_passed');
  await env.ACCOUNTS.delete('progress:222');
  assert.equal((await ask('turkic')).body.error, 'not_passed');
});

test('without Plus no new certificates, but issued ones stay', async () => {
  const env = await setup();
  const made = await call(env, '/api/certs', 'POST', {ref: 'ancient', name: 'Зере Ахметова'});
  const rec = await env.ACCOUNTS.get('user:222', 'json');
  await env.ACCOUNTS.put('user:222', JSON.stringify({...rec, plus: Date.now() - DAY}));
  assert.equal((await call(env, '/api/certs', 'POST', {ref: 'turkic'})).body.error, 'plus_required');
  const list = await call(env, '/api/certs');
  assert.equal(list.body.plus, 0);
  assert.deepEqual(list.body.certs.map(c => c.code), [made.body.code]);
  assert.equal((await call(env, '/api/certs/' + made.body.code, 'GET', undefined, 0)).status, 200);
});

test('anyone checks a number without signing in; nothing private is shown', async () => {
  const env = await setup();
  const made = await call(env, '/api/certs', 'POST', {ref: 'ancient', name: 'Зере Ахметова'});
  const r = await call(env, '/api/certs/' + made.body.code, 'GET', undefined, 0);
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.body).sort(), ['at', 'code', 'name', 'ref']);
  assert.equal(r.body.name, 'Зере Ахметова');
  assert.equal((await call(env, '/api/certs/' + made.body.code.toLowerCase(), 'GET', undefined, 0)).status, 200, 'lower case is fine');
  assert.equal((await call(env, '/api/certs/SANA-AAAA-AAAA', 'GET', undefined, 0)).status, 404);
  assert.equal((await call(env, '/api/certs/%2E%2E%2Fuser%3A222', 'GET', undefined, 0)).status, 404);
});

test('writes need the same origin and POST', async () => {
  const env = await setup();
  assert.equal((await call(env, '/api/certs', 'POST', {ref: 'ancient', name: 'Зере Ахметова'}, 2, 'https://evil.example')).status, 403);
  assert.equal((await call(env, '/api/certs', 'POST', {ref: 'ancient', name: 'Зере Ахметова'}, 0)).status, 401);
  assert.equal((await call(env, '/api/certs', 'DELETE', {})).status, 405);
  assert.equal((await call(env, '/api/certs/SANA-AAAA-AAAA', 'POST', {})).status, 405);
});

test('the worker sends /api/certs to the certificates', async () => {
  const {default: worker} = await import('../server/worker.mjs');
  const env = await setup();
  const made = await call(env, '/api/certs', 'POST', {ref: 'ancient', name: 'Зере Ахметова'});
  const r = await worker.fetch(req('/api/certs/' + made.body.code, 'GET', undefined, 0), env);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).name, 'Зере Ахметова');
});

test('the admin corrects the name on every certificate; numbers stay; others cannot', async () => {
  const env = await setup();
  env.ADMIN_EMAILS = 'owner@example.com';
  env.ACCOUNTS.map.set('session:' + sid(1), JSON.stringify({sub: '111', name: 'Санжар', email: 'owner@example.com'}));
  const path = '/api/admin/users/222/cert-name';
  assert.equal((await call(env, path, 'GET', undefined, 1)).status, 404, 'no certificates yet');
  assert.equal((await call(env, path, 'POST', {name: 'Зере Ахметова'}, 1)).status, 404);
  const codes = [];
  for (const ref of ['ancient', 'turkic']) codes.push((await call(env, '/api/certs', 'POST', {ref, name: 'Зере Ахметва'})).body.code);
  assert.deepEqual((await call(env, path, 'GET', undefined, 1)).body, {name: 'Зере Ахметва', count: 2});
  assert.equal((await call(env, path, 'POST', {name: 'Зере Ахметова'}, 2)).status, 403, 'only the admin');
  assert.equal((await call(env, path, 'GET', undefined, 2)).status, 403);
  assert.equal((await call(env, path, 'GET', undefined, 0)).status, 401);
  assert.equal((await call(env, path, 'POST', {name: 'Зере Ахметова'}, 1, 'https://evil.example')).status, 403);
  assert.equal((await call(env, path, 'POST', {name: '<b>'}, 1)).body.error, 'bad_name');
  assert.equal((await call(env, path, 'DELETE', {}, 1)).status, 405);
  assert.deepEqual((await call(env, path, 'POST', {name: ' Зере  Ахметова '}, 1)).body, {name: 'Зере Ахметова', count: 2});
  for (const code of codes) assert.equal((await call(env, '/api/certs/' + code, 'GET', undefined, 0)).body.name, 'Зере Ахметова');
  assert.equal((await call(env, '/api/certs')).body.name, 'Зере Ахметова');
  const {default: worker} = await import('../server/worker.mjs');
  assert.equal((await worker.fetch(req(path, 'GET', undefined, 1), env)).status, 200, 'the worker routes it');
});

test('deleting a user deletes their certificates', async () => {
  const {handleUsers} = await import('../server/users.mjs');
  const env = await setup();
  env.ADMIN_EMAILS = 'owner@example.com';
  env.ACCOUNTS.map.set('session:' + sid(1), JSON.stringify({sub: '111', name: 'Санжар', email: 'owner@example.com'}));
  const {body} = await call(env, '/api/certs', 'POST', {ref: 'ancient', name: 'Зере Ахметова'});
  assert.equal((await handleUsers(req('/api/admin/users/222', 'DELETE', undefined, 1), env)).status, 200);
  assert.equal((await call(env, '/api/certs/' + body.code, 'GET', undefined, 0)).status, 404);
  assert.equal(await env.ACCOUNTS.get('certs:222'), null);
});

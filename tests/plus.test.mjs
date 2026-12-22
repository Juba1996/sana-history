/* SANA Плюс: the admin sets an end date by hand (manual payment); Plus unlocks AI interviews on the site's key. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {handleUsers, touchUser, plusUntil} from '../server/users.mjs';
import {handlePlus} from '../server/plus.mjs';
import {handleAccounts} from '../server/accounts.mjs';

const origin = 'https://sana-history.example';
class MemoryKV {
  map = new Map(); meta = new Map();
  async get(k, type) { const v = this.map.get(k); return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; }
  async put(k, v, o = {}) { this.map.set(k, v); if (o.metadata) this.meta.set(k, o.metadata); }
  async delete(k) { this.map.delete(k); this.meta.delete(k); }
  async list({prefix = '', limit = 1000}) { const keys = [...this.map.keys()].filter(k => k.startsWith(prefix)).sort().slice(0, limit); return {keys: keys.map(name => ({name, metadata: this.meta.get(name)})), list_complete: true}; }
}
const sid = n => String(n).repeat(64).slice(0, 64);
async function setup() {
  const ACCOUNTS = new MemoryKV();
  ACCOUNTS.map.set('session:' + sid(1), JSON.stringify({sub: '111', name: 'Санжар', email: 'owner@example.com'}));
  ACCOUNTS.map.set('session:' + sid(2), JSON.stringify({sub: '222', name: 'Зере', email: 'parent@example.com'}));
  const env = {ACCOUNTS, ADMIN_EMAILS: 'owner@example.com', GOOGLE_CLIENT_ID: 'x.apps.googleusercontent.com'};
  await touchUser(env, {sub: '111', name: 'Санжар', email: 'owner@example.com'});
  await touchUser(env, {sub: '222', name: 'Зере', email: 'parent@example.com'});
  return env;
}
const req = (path, method = 'GET', body, session) => new Request(origin + path, {method,
  headers: {...(session ? {cookie: 'sana_session=' + sid(session)} : {}), ...(method !== 'GET' ? {origin, 'content-type': 'application/json'} : {})},
  ...(body !== undefined ? {body: JSON.stringify(body)} : {})});
const setPlus = (env, months, session = 1, id = '222') => handleUsers(req(`/api/admin/users/${id}/plus`, 'POST', {months}, session), env);
const DAY = 864e5;

test('the admin switches Plus on for 1, 3 or 12 months and extends it from the current end', async () => {
  const env = await setup();
  assert.equal((await setPlus(env, 1, 2)).status, 403, 'only the admin');
  for (const bad of [2, -1, 1.5, '1', null]) assert.equal((await setPlus(env, bad)).status, 400, String(bad));
  const before = Date.now();
  const r = await setPlus(env, 1);
  assert.equal(r.status, 200);
  const first = (await r.json()).plus;
  assert.ok(first > before + 27 * DAY && first < before + 32 * DAY);
  assert.equal(await plusUntil(env, '222'), first);
  const more = (await (await setPlus(env, 3)).json()).plus;
  const expected = new Date(first); expected.setUTCMonth(expected.getUTCMonth() + 3);
  assert.equal(more, expected.getTime(), 'added after the current end');
  const list = await (await handleUsers(req('/api/admin/users', 'GET', undefined, 1), env)).json();
  assert.equal(list.users.find(u => u.id === '222').plus, more);
  assert.equal(list.users.find(u => u.id === '111').plus, 0);
  assert.equal((await (await setPlus(env, 1, 1, '111')).json()).ok, true, 'an admin may give Plus to themselves');
  const off = await (await setPlus(env, 0)).json();
  assert.equal(off.plus, 0);
  assert.equal(await plusUntil(env, '222'), 0);
});

test('expired or blocked means no Plus', async () => {
  const env = await setup();
  const rec = await env.ACCOUNTS.get('user:222', 'json');
  await env.ACCOUNTS.put('user:222', JSON.stringify({...rec, plus: Date.now() - 1000}));
  assert.equal(await plusUntil(env, '222'), 0);
  await env.ACCOUNTS.put('user:222', JSON.stringify({...rec, plus: Date.now() + DAY, blocked: Date.now()}));
  assert.equal(await plusUntil(env, '222'), 0);
  assert.equal(await plusUntil(env, 'nobody'), 0);
});

test('/api/auth/me tells the page about Plus', async () => {
  const env = await setup();
  const me = async () => (await (await handleAccounts(req('/api/auth/me', 'GET', undefined, 2), env)).json()).user;
  assert.equal((await me()).plus, 0);
  const until = (await (await setPlus(env, 12)).json()).plus;
  assert.equal((await me()).plus, until);
});

test('the payment text is the admin\'s; the Plus page reads it with the visitor\'s status', async () => {
  const env = await setup();
  const save = (text, session = 1) => handlePlus(req('/api/admin/plus-text', 'POST', {text}, session), env);
  assert.equal((await save('Kaspi', 2)).status, 403);
  assert.equal((await save('я'.repeat(1501))).status, 400);
  assert.equal((await save(42)).status, 400);
  assert.equal((await save('  Kaspi: +7 700 000 00 00\nТүсініктемеге email жазыңыз  ')).status, 200);
  const guest = await (await handlePlus(req('/api/plus'), env)).json();
  assert.deepEqual(guest, {price: 990, text: 'Kaspi: +7 700 000 00 00\nТүсініктемеге email жазыңыз', signedIn: false, until: 0, email: null});
  await setPlus(env, 1);
  const parent = await (await handlePlus(req('/api/plus', 'GET', undefined, 2), env)).json();
  assert.equal(parent.signedIn, true);
  assert.equal(parent.email, 'parent@example.com');
  assert.ok(parent.until > Date.now());
  assert.equal(await handlePlus(req('/api/other'), env), null);
});

test('for a week after the end the page and the admin list know when Plus ended; switched off or blocked says nothing', async () => {
  const env = await setup();
  const put = async over => env.ACCOUNTS.put('user:222', JSON.stringify({...await env.ACCOUNTS.get('user:222', 'json'), ...over}));
  const me = async () => (await (await handleAccounts(req('/api/auth/me', 'GET', undefined, 2), env)).json()).user;
  assert.equal((await me()).plusEnded, 0);
  const ended = Date.now() - 2 * DAY;
  await put({plus: ended});
  assert.deepEqual([(await me()).plus, (await me()).plusEnded], [0, ended]);
  await put({plus: Date.now() - 8 * DAY});
  assert.equal((await me()).plusEnded, 0);
  await put({plus: Date.now() + DAY});
  assert.equal((await me()).plusEnded, 0);
  await setPlus(env, 0);
  assert.equal((await me()).plusEnded, 0);
  /* the admin list reads the metadata */
  const metaPut = over => { const m = env.ACCOUNTS.meta.get('user:222'); env.ACCOUNTS.meta.set('user:222', {...m, ...over}); };
  const row = async () => (await (await handleUsers(req('/api/admin/users', 'GET', undefined, 1), env)).json()).users.find(u => u.id === '222');
  metaPut({p: ended});
  assert.deepEqual([(await row()).plus, (await row()).plusEnded], [0, ended]);
  metaPut({b: 1});
  assert.equal((await row()).plusEnded, 0);
});

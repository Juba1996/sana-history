/* Sana-coins on the server: one Durable Object wallet per account, reached through /api/coins. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {handleCoins, CoinVault} from '../server/coins.mjs';
import {handleAccounts} from '../server/accounts.mjs';
import {handleUsers, recordSignIn} from '../server/users.mjs';

const origin = 'https://sana-history.example';
class MemoryKV {
  map = new Map(); meta = new Map();
  async get(k, type) { const v = this.map.get(k); return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; }
  async put(k, v, o = {}) { this.map.set(k, v); if (o.metadata) this.meta.set(k, o.metadata); }
  async delete(k) { this.map.delete(k); this.meta.delete(k); }
  async list({prefix = '', cursor, limit = 1000}) {
    const keys = [...this.map.keys()].filter(k => k.startsWith(prefix)).sort();
    const start = Number(cursor || 0), page = keys.slice(start, start + limit);
    return {keys: page.map(name => ({name, metadata: this.meta.get(name)})), list_complete: start + page.length >= keys.length, cursor: String(start + page.length)};
  }
}
/* Durable Object storage stand-in. Like the real one, each call is awaited, so racing requests interleave. */
const memoryStorage = () => {
  const m = new Map();
  return {get: async k => structuredClone(m.get(k)), put: async (k, v) => { await null; m.set(k, structuredClone(v)); }};
};
function vaultNamespace(env) {
  const vaults = new Map();
  return {idFromName: n => n, get: id => {
    if (!vaults.has(id)) vaults.set(id, new CoinVault({storage: memoryStorage(), blockConcurrencyWhile: f => f()}, env));
    const v = vaults.get(id);
    return {fetch: r => v.fetch(r)};
  }};
}
const sid = n => String(n).repeat(64).slice(0, 64);
function setup() {
  const ACCOUNTS = new MemoryKV();
  ACCOUNTS.map.set('session:' + sid(1), JSON.stringify({sub: '111', name: 'Санжар', email: 'owner@example.com'}));
  ACCOUNTS.map.set('session:' + sid(2), JSON.stringify({sub: '222', name: 'Зере', email: 'student@example.com'}));
  const env = {ACCOUNTS, GOOGLE_CLIENT_ID: '1234-test.apps.googleusercontent.com', ADMIN_EMAILS: 'owner@example.com'};
  env.COINS = vaultNamespace(env);
  return env;
}
const req = (path, method = 'GET', body, session, extra = {}) => new Request(origin + path, {method,
  headers: {...(session ? {cookie: 'sana_session=' + sid(session)} : {}), ...(method !== 'GET' ? {origin, 'content-type': 'application/json'} : {}), ...extra},
  ...(body !== undefined ? {body: JSON.stringify(body)} : {})});
const call = async (env, path, method, body, session) => { const r = await handleCoins(req(path, method, body, session), env); return {status: r.status, body: await r.json()}; };
const earn = (env, s, reason, ref) => call(env, '/api/coins/earn', 'POST', {reason, ref}, s);

test('other paths are not ours; without the vault binding the coins API says not configured', async () => {
  assert.equal(await handleCoins(req('/api/other'), setup()), null);
  const env = setup(); delete env.COINS;
  assert.equal((await handleCoins(req('/api/coins', 'GET', undefined, 1), env)).status, 503);
});

test('signed out gets 401, foreign origin gets 403', async () => {
  const env = setup();
  assert.equal((await call(env, '/api/coins', 'GET')).status, 401);
  const cross = await handleCoins(req('/api/coins/earn', 'POST', {reason: 'lesson', ref: 'stone-botai'}, 1, {origin: 'https://evil.example'}), env);
  assert.equal(cross.status, 403);
});

test('a signed-in student earns 10 for a lesson once', async () => {
  const env = setup();
  const a = await earn(env, 2, 'lesson', 'stone-botai');
  assert.equal(a.status, 200); assert.equal(a.body.added, 10); assert.equal(a.body.balance, 10);
  const b = await earn(env, 2, 'lesson', 'stone-botai');
  assert.equal(b.status, 409); assert.equal(b.body.error, 'already_claimed');
  assert.equal((await earn(env, 2, 'lesson', 'nope')).status, 400);
  assert.equal((await earn(env, 2, 'gift', 'x')).status, 400);
  const v = await call(env, '/api/coins', 'GET', undefined, 2);
  assert.equal(v.body.balance, 10); assert.equal(v.body.today.cap, 100);
});

test('the server takes homework and mistake claims', async () => {
  const env = setup();
  const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
  const a = await earn(env, 2, 'homework', today);
  assert.equal(a.status, 200); assert.equal(a.body.added, 15);
  assert.equal((await earn(env, 2, 'homework', today)).status, 409);
  const m = await earn(env, 2, 'mistake', 'lesson:stone-botai:main');
  assert.equal(m.status, 200); assert.equal(m.body.added, 3);
  assert.equal((await earn(env, 2, 'mistake', 'lesson:nope:main')).status, 400);
});

test('two students have separate wallets', async () => {
  const env = setup();
  await earn(env, 1, 'unit', 'ancient');
  await earn(env, 2, 'lesson', 'stone-botai');
  assert.equal((await call(env, '/api/coins', 'GET', undefined, 1)).body.balance, 30);
  assert.equal((await call(env, '/api/coins', 'GET', undefined, 2)).body.balance, 10);
});

test('double purchase with the same id charges once; racing purchases never overspend', async () => {
  const env = setup();
  await call(env, '/api/coins/welcome', 'POST', {mats: {livestock: 10}}, 2); // 360 coins
  const buy = (item, id) => call(env, '/api/coins/buy', 'POST', {item, id}, 2);
  const [a, b] = await Promise.all([buy('pet-er', 'same-purchase-1'), buy('pet-er', 'same-purchase-1')]);
  assert.deepEqual([a.status, b.status], [200, 200]);
  assert.equal((await call(env, '/api/coins', 'GET', undefined, 2)).body.balance, 160);
  const race = await Promise.all([buy('pet-kora', 'race-aaaa-1'), buy('pet-zhabu', 'race-bbbb-2')]); // 150 + 120 > 160
  assert.equal(race.filter(r => r.status === 200).length, 1);
  assert.equal(race.find(r => r.status === 409).body.error, 'not_enough');
  assert.ok((await call(env, '/api/coins', 'GET', undefined, 2)).body.balance >= 0);
  assert.equal((await buy('nope', 'race-cccc-3')).status, 400);
});

test('welcome is accepted once and capped at 500', async () => {
  const env = setup();
  const a = await call(env, '/api/coins/welcome', 'POST', {coins: 9999, mats: {livestock: 99}}, 2);
  assert.equal(a.status, 200); assert.equal(a.body.added, 500); assert.equal(a.body.welcomed, true);
  const b = await call(env, '/api/coins/welcome', 'POST', {coins: 10}, 2);
  assert.equal(b.status, 409); assert.equal(b.body.error, 'already_welcomed');
});

test('oversized or broken bodies are refused', async () => {
  const env = setup();
  const big = await handleCoins(req('/api/coins/welcome', 'POST', {coins: 1, pad: 'x'.repeat(5000)}, 2), env);
  assert.equal(big.status, 400);
  const broken = await handleCoins(new Request(origin + '/api/coins/earn', {method: 'POST', headers: {origin, cookie: 'sana_session=' + sid(2)}, body: '{'}), env);
  assert.equal(broken.status, 400);
});

test('the browser never uploads the guest wallet', async () => {
  const src = await fs.readFile(new URL('../auth.js', import.meta.url), 'utf8');
  const re = new RegExp(src.match(/PRIVATE = \/(.+?)\/[;,]/)[1]);
  assert.ok(re.test('sana-coins-v1'));
});

test('progress sync cannot carry coins', async () => {
  const env = setup();
  await earn(env, 2, 'lesson', 'stone-botai');
  const put = await handleAccounts(req('/api/progress', 'PUT', {data: {'sana-coins-v1': '{"balance":99999}'}, updatedAt: 5}, 2), env);
  assert.equal(put.status, 400);
  assert.equal((await call(env, '/api/coins', 'GET', undefined, 2)).body.balance, 10);
});

test('a blocked user cannot earn', async () => {
  const env = setup();
  await recordSignIn(env, {sub: '222', name: 'Зере', email: 'student@example.com'}, sid(2));
  assert.equal((await handleUsers(req('/api/admin/users/222/block', 'POST', {blocked: true}, 1), env)).status, 200);
  assert.equal((await earn(env, 2, 'lesson', 'stone-botai')).status, 401);
});

test('course ids are generated for the server', async () => {
  const {lessonIds, unitIds} = await import('../server/course-ids.mjs');
  assert.ok(lessonIds.includes('stone-botai')); assert.ok(unitIds.includes('ancient'));
  assert.equal(lessonIds.length, 74); assert.equal(unitIds.length, 21);
});

/* Data protection: consent before anything is saved, a full copy, a full erase, fewer questions. */
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server/worker.mjs';
import {CoinVault} from '../server/coins.mjs';
import {touchUser, recordSignIn} from '../server/users.mjs';

const origin = 'https://sana-history.example';
class MemoryKV {
  map = new Map(); meta = new Map();
  async get(k, type) { const v = this.map.get(k); return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; }
  async put(k, v, o = {}) { this.map.set(k, v); this.meta.delete(k); if (o.metadata) this.meta.set(k, o.metadata); }
  async delete(k) { this.map.delete(k); this.meta.delete(k); }
  async list({prefix = '', limit = 1000}) { const keys = [...this.map.keys()].filter(k => k.startsWith(prefix)).sort().slice(0, limit); return {keys: keys.map(name => ({name, metadata: this.meta.get(name)})), list_complete: true}; }
}
function coins() {
  const vaults = new Map();
  return {vaults, idFromName: n => n, get(id) {
    if (!vaults.has(id)) { const m = new Map(); vaults.set(id, {m, v: new CoinVault({storage: {get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, deleteAll: async () => m.clear()}})}); }
    return vaults.get(id).v;
  }};
}
const sid = n => String(n).repeat(64).slice(0, 64);
async function setup() {
  const ACCOUNTS = new MemoryKV(), env = {ACCOUNTS, COINS: coins(), GOOGLE_CLIENT_ID: 'x.apps.googleusercontent.com', ADMIN_EMAILS: 'owner@example.com'};
  for (const [n, sub, name, email] of [[1, '111', 'Санжар', 'owner@example.com'], [2, '222', 'Зере', 'zere@example.com'], [3, '333', 'Мұғалім', 'teacher@example.com']]) {
    ACCOUNTS.map.set('session:' + sid(n), JSON.stringify({sub, name, email}));
    await recordSignIn(env, {sub, name, email}, sid(n));
  }
  return env;
}
async function call(env, path, method = 'GET', body, session = 2, from = origin) {
  const r = await worker.fetch(new Request(origin + path, {method, headers: {...(session ? {cookie: 'sana_session=' + sid(session)} : {}), ...(method !== 'GET' ? {origin: from, 'content-type': 'application/json'} : {})},
    ...(body !== undefined ? {body: JSON.stringify(body)} : {})}), env);
  return {status: r.status, body: await r.json(), headers: r.headers};
}
const saveProgress = (env, session) => call(env, '/api/progress', 'PUT', {data: {'tarih-atlas-v1': '{"completed":["stone-botai"]}'}, updatedAt: 5}, session);

test('nothing is saved before consent; consent is asked once and says who gave it', async () => {
  const env = await setup();
  assert.equal((await call(env, '/api/auth/me')).body.user.consent, false);
  const refused = await saveProgress(env);
  assert.deepEqual([refused.status, refused.body.error], [403, 'consent_required']);
  assert.equal(await env.ACCOUNTS.get('progress:222'), null);
  assert.equal((await call(env, '/api/profile', 'PUT', {role: 'student', grade: '10', goal: 'ent'})).body.error, 'consent_required');
  assert.equal((await call(env, '/api/account/consent', 'POST', {by: 'parent'}, 0)).status, 401);
  assert.equal((await call(env, '/api/account/consent', 'POST', {by: 'parent'}, 2, 'https://evil.example')).status, 403);
  for (const by of [undefined, 'friend', true]) assert.equal((await call(env, '/api/account/consent', 'POST', {by})).status, 400);
  assert.deepEqual((await call(env, '/api/account/consent', 'POST', {by: 'parent'})).body, {ok: true});
  const {consent} = await env.ACCOUNTS.get('user:222', 'json');
  assert.equal(consent.by, 'parent'); assert.equal(consent.v, 1); assert.ok(consent.at > 0);
  assert.equal((await call(env, '/api/auth/me')).body.user.consent, true);
  assert.equal((await saveProgress(env)).status, 200);
  assert.equal((await call(env, '/api/profile', 'PUT', {role: 'student', grade: '10', goal: 'ent'})).status, 200);
});

test('region and source are neither needed nor kept', async () => {
  const env = await setup();
  await call(env, '/api/account/consent', 'POST', {by: 'self'});
  await call(env, '/api/profile', 'PUT', {role: 'student', grade: '10', goal: 'ent', region: 'almaty', source: 'friend'});
  const {profile} = await env.ACCOUNTS.get('user:222', 'json');
  assert.deepEqual([profile.role, profile.grade, profile.goal, 'region' in profile, 'source' in profile], ['student', '10', 'ent', false, false]);
});

test('the admin removes the old region and source answers; the rest of the record stays', async () => {
  const env = await setup();
  const old = await env.ACCOUNTS.get('user:222', 'json');
  await env.ACCOUNTS.put('user:222', JSON.stringify({...old, plus: 9e12, profile: {role: 'student', grade: '9', region: 'astana', goal: 'ent', source: 'friend', at: 1}}), {metadata: {n: 'Зере', e: 'zere@example.com', r: 'student', re: 'astana', s: 'friend'}});
  assert.equal((await call(env, '/api/admin/old-answers', 'DELETE', undefined, 2)).status, 403);
  assert.equal((await call(env, '/api/admin/old-answers', 'DELETE', undefined, 0)).status, 401);
  assert.deepEqual((await call(env, '/api/admin/old-answers', 'DELETE', undefined, 1)).body, {done: 1, left: 0});
  const now = await env.ACCOUNTS.get('user:222', 'json');
  assert.deepEqual(now.profile, {role: 'student', grade: '9', goal: 'ent', at: 1});
  assert.equal(now.plus, 9e12);
  assert.equal(env.ACCOUNTS.meta.get('user:222').re, undefined);
  assert.deepEqual((await call(env, '/api/admin/old-answers', 'DELETE', undefined, 1)).body, {done: 0, left: 0});
});

test('a user downloads everything kept about them, without secrets and without other people', async () => {
  const env = await setup();
  await call(env, '/api/account/consent', 'POST', {by: 'self'}, 3);
  await saveProgress(env, 3);
  const code = (await call(env, '/api/class', 'POST', {name: '10 «А»'}, 3)).body.code;
  await call(env, `/api/class/${code}/join`, 'POST', {name: 'Дана', consent: true}, 0);
  assert.equal((await call(env, '/api/account/data', 'GET', undefined, 0)).status, 401);
  const {status, body} = await call(env, '/api/account/data', 'GET', undefined, 3);
  assert.equal(status, 200);
  assert.equal(body.account.email, 'teacher@example.com');
  assert.equal(body.account.consent.by, 'self');
  assert.ok(body.progress.data['tarih-atlas-v1']);
  assert.equal(body.classes[0].name, '10 «А»');
  assert.equal(typeof body.coins.balance, 'number');
  const text = JSON.stringify(body);
  assert.equal(text.includes(sid(3)), false, 'no session ids');
  assert.equal(text.includes('Дана'), false, 'no students');
});

test('erasing the account removes everything, everywhere; other people keep theirs', async () => {
  const env = await setup(), kv = env.ACCOUNTS;
  for (const s of [2, 3]) { await call(env, '/api/account/consent', 'POST', {by: 'self'}, s); await saveProgress(env, s); await call(env, '/api/coins/earn', 'POST', {reason: 'lesson', ref: 'stone-botai'}, s); }
  const code = (await call(env, '/api/class', 'POST', {name: '10 «А»'}, 3)).body.code;
  await call(env, `/api/class/${code}/join`, 'POST', {name: 'Дана', consent: true}, 0);
  for (const k of ['hw:', 'daybattle:', 'battle:']) await kv.put(k + code, '[]');
  await kv.put('certs:333', JSON.stringify({name: 'Мұғалім', list: [{code: 'SANA-AAAA-BBBB'}]})); await kv.put('cert:SANA-AAAA-BBBB', '{}');
  await kv.put('aiq:333:2026-12-22', '4');
  await env.COINS.get('teacher:333').fetch(new Request('https://coins.internal/teacher/spend', {method: 'POST', body: JSON.stringify({tool: 'plan', id: 'x'})}));
  assert.equal((await call(env, '/api/account', 'DELETE', undefined, 0)).status, 401);
  assert.equal((await call(env, '/api/account', 'DELETE', undefined, 3, 'https://evil.example')).status, 403);
  assert.ok(env.COINS.vaults.get('333').m.size > 0);
  const gone = await call(env, '/api/account', 'DELETE', undefined, 3);
  assert.equal(gone.status, 200);
  assert.match(gone.headers.get('set-cookie'), /sana_session=;/);
  const left = [...kv.map.entries()].filter(([k, v]) => k.includes('333') || k.includes(code) || k.startsWith('cert') || k === 'session:' + sid(3) || String(v).includes('teacher@example.com')).map(([k]) => k);
  assert.deepEqual(left, []);
  assert.equal(env.COINS.vaults.get('333').m.size, 0);
  assert.equal(env.COINS.vaults.get('teacher:333').m.size, 0);
  assert.ok(await kv.get('user:222')); assert.ok(await kv.get('progress:222')); assert.ok(env.COINS.vaults.get('222').m.size > 0);
  assert.equal((await call(env, '/api/auth/me', 'GET', undefined, 3)).body.user, null);
});

test('the admin\'s delete erases just as fully', async () => {
  const env = await setup();
  await call(env, '/api/coins/earn', 'POST', {reason: 'lesson', ref: 'stone-botai'}, 2);
  assert.equal((await call(env, '/api/admin/users/222', 'DELETE', undefined, 1)).status, 200);
  assert.equal(env.COINS.vaults.get('222').m.size, 0);
  assert.deepEqual([...env.ACCOUNTS.map.keys()].filter(k => k.includes('222')), [ 'session:' + sid(2) ].filter(k => env.ACCOUNTS.map.has(k)));
});

test('a session pushed out of the list of ten ends', async () => {
  const env = await setup(), s = {sub: '222', name: 'Зере', email: 'zere@example.com'};
  for (let i = 0; i < 10; i++) await recordSignIn(env, s, 'new' + i);
  assert.equal(await env.ACCOUNTS.get('session:' + sid(2)), null);
});

test('the responsible person and contact are the admin\'s text, public to read', async () => {
  const env = await setup();
  assert.deepEqual((await call(env, '/api/privacy', 'GET', undefined, 0)).body, {operator: '', contact: ''});
  const save = (body, s = 1, from) => call(env, '/api/admin/privacy', 'POST', body, s, from);
  assert.equal((await save({operator: 'А', contact: 'Б'}, 2)).status, 403);
  assert.equal((await save({operator: 'А', contact: 'Б'}, 1, 'https://evil.example')).status, 403);
  assert.equal((await save({operator: 'А'.repeat(201), contact: 'Б'})).status, 400);
  assert.equal((await save({operator: 5, contact: 'Б'})).status, 400);
  assert.equal((await save({operator: '  Аты  Жөні ', contact: 'mail@example.com\u0007'})).status, 200);
  assert.deepEqual((await call(env, '/api/privacy', 'GET', undefined, 0)).body, {operator: 'Аты Жөні', contact: 'mail@example.com'});
});

test('joining a class keeps when the consent was given', async () => {
  const env = await setup();
  const code = (await call(env, '/api/class', 'POST', {name: '10 «А»'}, 3)).body.code;
  const r = await call(env, `/api/class/${code}/join`, 'POST', {name: 'Дана', consent: true}, 0);
  assert.ok((await env.ACCOUNTS.get(`member:${code}:${r.body.studentId}`, 'json')).consent > 0);
});

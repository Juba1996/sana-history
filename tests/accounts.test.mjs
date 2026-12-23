import test from 'node:test';
import assert from 'node:assert/strict';
import {handleAccounts, verifyIdToken, resetKeyCache} from '../server/accounts.mjs';

const origin = 'https://sana-history.example';
const clientId = '1234-test.apps.googleusercontent.com';
const nonce = 'a'.repeat(32);
const enc = s => Buffer.from(s).toString('base64url');
const pair = await crypto.subtle.generateKey({name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256'}, true, ['sign', 'verify']);
const other = await crypto.subtle.generateKey({name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256'}, true, ['sign', 'verify']);
const jwk = {...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'k1', use: 'sig', alg: 'RS256'};
let certRequests = 0;
globalThis.fetch = async url => { certRequests++; assert.equal(String(url), 'https://www.googleapis.com/oauth2/v3/certs'); return Response.json({keys: [jwk]}, {headers: {'cache-control': 'public, max-age=3600'}}); };

async function token(claims = {}, {key = pair.privateKey, kid = 'k1', alg = 'RS256'} = {}) {
  const now = Math.floor(Date.now() / 1000);
  const body = {iss: 'https://accounts.google.com', aud: clientId, sub: '1098765', exp: now + 3600, iat: now, nonce, name: 'Айгерім', email: 'student@example.com', picture: 'https://lh3.googleusercontent.com/a/photo', ...claims};
  const head = enc(JSON.stringify({alg, kid, typ: 'JWT'})) + '.' + enc(JSON.stringify(body));
  const sig = Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head))).toString('base64url');
  return head + '.' + sig;
}
class MemoryKV { map = new Map(); async get(k, type) { const v = this.map.get(k); return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; } async put(k, v) { this.map.set(k, v); } async delete(k) { this.map.delete(k); } }
const env = () => ({GOOGLE_CLIENT_ID: clientId, ACCOUNTS: new MemoryKV()});
const req = (path, method = 'GET', body, headers = {}) => new Request(origin + path, {method, headers: {...(method !== 'GET' ? {origin, 'content-type': 'application/json'} : {}), ...headers}, ...(body !== undefined ? {body: JSON.stringify(body)} : {})});
async function signIn(e) { const r = await handleAccounts(req('/api/auth/session', 'POST', {idToken: await token(), nonce}), e); assert.equal(r.status, 200); return r.headers.get('set-cookie').split(';')[0]; }

test('without a client ID or KV the feature reports disabled and stores nothing', async () => {
  const r = await handleAccounts(req('/api/auth/me'), {});
  assert.deepEqual(await r.json(), {enabled: false, clientId: null, user: null});
  assert.equal((await handleAccounts(req('/api/progress'), {})).status, 503);
  assert.equal((await handleAccounts(req('/api/auth/session', 'POST', {idToken: 'x', nonce}), {GOOGLE_CLIENT_ID: clientId})).status, 503);
  assert.equal(await handleAccounts(req('/api/other'), env()), null);
});

test('valid Google ID tokens are accepted; forged, foreign, expired or replayed ones are not', async () => {
  resetKeyCache();
  const ok = await verifyIdToken(await token(), {clientId, nonce});
  assert.equal(ok.sub, '1098765');
  const bad = async (t, opts = {}) => assert.rejects(verifyIdToken(t, {clientId, nonce, ...opts}));
  await bad(await token({}, {key: other.privateKey}));
  await bad(await token({aud: 'someone-else.apps.googleusercontent.com'}));
  await bad(await token({iss: 'https://evil.example'}));
  await bad(await token({exp: Math.floor(Date.now() / 1000) - 600}));
  await bad(await token(), {nonce: 'b'.repeat(32)});
  await bad(await token({}, {alg: 'none'}));
  await bad(await token({}, {kid: 'unknown'}));
  await bad('not.a.token');
  const parts = (await token()).split('.');
  await bad(parts[0] + '.' + enc(JSON.stringify({...JSON.parse(Buffer.from(parts[1], 'base64url')), sub: '1'})) + '.' + parts[2]);
});

test('sign-in sets an HttpOnly session; me, sign-out and cross-origin rules', async () => {
  const e = env();
  const c = await signIn(e);
  const raw = [...e.ACCOUNTS.map.keys()].sort();
  assert.equal(raw.length, 2); assert.match(raw[0], /^session:[a-f0-9]{64}$/); assert.equal(raw[1], 'user:1098765');
  assert.ok(!JSON.stringify([...e.ACCOUNTS.map.values()]).includes('eyJ'), 'Google token is not stored');
  const me = await (await handleAccounts(req('/api/auth/me', 'GET', undefined, {cookie: c}), e)).json();
  assert.equal(me.user.name, 'Айгерім'); assert.equal(me.clientId, clientId);
  assert.equal(me.user.role, '');
  const record = JSON.parse(e.ACCOUNTS.map.get('user:1098765'));
  const roleOf = async extra => { await e.ACCOUNTS.put('user:1098765', JSON.stringify({...record, ...extra})); return (await (await handleAccounts(req('/api/auth/me', 'GET', undefined, {cookie: c}), e)).json()).user.role; };
  assert.equal(await roleOf({profile: {role: 'teacher'}}), 'teacher');
  assert.equal(await roleOf({profile: {role: 'other'}, teacher: 1}), 'teacher', 'confirmed by the admin');
  assert.equal(me.user.goal, '');
  await e.ACCOUNTS.put('user:1098765', JSON.stringify({...record, profile: {role: 'student', goal: 'school'}}));
  assert.equal((await (await handleAccounts(req('/api/auth/me', 'GET', undefined, {cookie: c}), e)).json()).user.goal, 'school');
  await e.ACCOUNTS.put('user:1098765', JSON.stringify(record));
  assert.equal(me.user.profile, false); assert.equal(me.user.admin, false);
  assert.equal(me.user.adminList, 'empty', 'a signed-in user learns only whether the admin list is set');
  const withList = {...e, ADMIN_EMAILS: 'owner@example.com'};
  const me2 = await (await handleAccounts(req('/api/auth/me', 'GET', undefined, {cookie: c}), withList)).json();
  assert.equal(me2.user.adminList, 'set'); assert.equal(me2.user.admin, false);
  assert.ok(!JSON.stringify(me2).includes('owner@example.com'), 'the list itself is never sent');
  const cross = new Request(origin + '/api/auth/session', {method: 'POST', headers: {origin: 'https://evil.example', 'content-type': 'application/json'}, body: JSON.stringify({idToken: await token(), nonce})});
  assert.equal((await handleAccounts(cross, e)).status, 403);
  assert.equal((await handleAccounts(req('/api/auth/session', 'POST', {idToken: await token(), nonce: 'short'}), e)).status, 400);
  const out = await handleAccounts(req('/api/auth/session', 'DELETE', undefined, {cookie: c}), e);
  assert.match(out.headers.get('set-cookie'), /Max-Age=0/);
  assert.equal((await (await handleAccounts(req('/api/auth/me', 'GET', undefined, {cookie: c}), e)).json()).user, null);
});

test('progress is per account, validated and kept private', async () => {
  const e = env();
  assert.equal((await handleAccounts(req('/api/progress'), e)).status, 401);
  const c = await signIn(e);
  assert.deepEqual(await (await handleAccounts(req('/api/progress', 'GET', undefined, {cookie: c}), e)).json(), {data: null, updatedAt: 0});
  /* the user agreed (server/privacy.mjs) */
  const [key, record] = [...e.ACCOUNTS.map].find(([k]) => k.startsWith('user:'));
  await e.ACCOUNTS.put(key, JSON.stringify({...JSON.parse(record), consent: {v: 1, by: 'self', at: 1}}));
  const data = {'tarih-atlas-v1': '{"completed":["khanate"]}', 'sana-3d-sauran-v1': '{"seen":["walls"]}'};
  assert.equal((await handleAccounts(req('/api/progress', 'PUT', {data, updatedAt: 5}, {cookie: c}), e)).status, 200);
  assert.deepEqual((await (await handleAccounts(req('/api/progress', 'GET', undefined, {cookie: c}), e)).json()).data, data);
  for (const badData of [{'sana-gemini-key': 'secret'}, {'other-key': 'x'}, {'tarih-atlas-v1': 5}, ['x']])
    assert.equal((await handleAccounts(req('/api/progress', 'PUT', {data: badData}, {cookie: c}), e)).status, 400);
  const huge = {'tarih-big': 'x'.repeat(300 * 1024)};
  assert.equal((await handleAccounts(req('/api/progress', 'PUT', {data: huge}, {cookie: c}), e)).status, 413);
});

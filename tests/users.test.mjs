import test from 'node:test';
import assert from 'node:assert/strict';
import {handleUsers, cleanProfile, touchUser, isAdmin, recordSignIn} from '../server/users.mjs';

const origin = 'https://sana-history.example';
class MemoryKV {
  map = new Map(); meta = new Map();
  async get(k, type) { const v = this.map.get(k); return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; }
  async put(k, v, o = {}) { this.map.set(k, v); if (o.metadata) this.meta.set(k, o.metadata); }
  async delete(k) { this.map.delete(k); this.meta.delete(k); }
  async list({prefix = '', cursor, limit = 1000}) {
    const keys = [...this.map.keys()].filter(k => k.startsWith(prefix)).sort();
    const start = Number(cursor || 0), page = keys.slice(start, start + limit);
    const end = start + page.length;
    return {keys: page.map(name => ({name, metadata: this.meta.get(name)})), list_complete: end >= keys.length, cursor: String(end)};
  }
}
const sid = n => String(n).repeat(64).slice(0, 64);
function setup() {
  const ACCOUNTS = new MemoryKV();
  ACCOUNTS.map.set('session:' + sid(1), JSON.stringify({sub: '111', name: 'Санжар', email: 'Owner@Example.com'}));
  ACCOUNTS.map.set('session:' + sid(2), JSON.stringify({sub: '222', name: 'Зере', email: 'student@example.com'}));
  return {ACCOUNTS, ADMIN_EMAILS: 'owner@example.com, second@example.com'};
}
const req = (path, method = 'GET', body, session) => new Request(origin + path, {method,
  headers: {...(session ? {cookie: 'sana_session=' + sid(session)} : {}), ...(method !== 'GET' ? {origin, 'content-type': 'application/json'} : {})},
  ...(body !== undefined ? {body: JSON.stringify(body)} : {})});

test('questionnaire answers must come from the fixed lists', () => {
  assert.deepEqual(cleanProfile({role: 'student', grade: 11, region: 'almaty', goal: 'ent', source: 'teacher'}),
    {role: 'student', grade: '11', goal: 'ent'}, 'region and source are no longer kept');
  assert.deepEqual(cleanProfile({role: 'teacher', grade: '9', region: 'astana', goal: 'teaching'}), {role: 'teacher', goal: 'teaching'});
  assert.equal(cleanProfile({role: 'student', region: 'almaty', goal: 'ent'}), null, 'a student gives a grade');
  assert.equal(cleanProfile({role: 'hacker', region: 'almaty', goal: 'ent'}), null);
  assert.equal(cleanProfile({role: 'parent', goal: '<script>'}), null);
});

test('admins come only from ADMIN_EMAILS, case-insensitively', () => {
  assert.equal(isAdmin({ADMIN_EMAILS: 'a@b.kz'}, {email: 'A@B.kz'}), true);
  assert.equal(isAdmin({ADMIN_EMAILS: 'a@b.kz'}, {email: 'c@b.kz'}), false);
  assert.equal(isAdmin({}, {email: 'a@b.kz'}), false);
  assert.equal(isAdmin({ADMIN_EMAILS: 'a@b.kz'}, null), false);
});

test('ADMIN_EMAILS typed with quotes, semicolons, spaces or line breaks still works', () => {
  for (const v of ['"a@b.kz"', "'a@b.kz'", ' a@b.kz\n', 'x@y.kz; a@b.kz', 'x@y.kz\na@b.kz', '<a@b.kz>', 'a@b.kz.'])
    assert.equal(isAdmin({ADMIN_EMAILS: v}, {email: 'a@b.kz'}), true, v);
  assert.equal(isAdmin({ADMIN_EMAILS: '"x@y.kz"'}, {email: 'a@b.kz'}), false);
});

test('a signed-in user saves a profile; only an admin can read the user list', async () => {
  const env = setup();
  assert.equal((await handleUsers(req('/api/profile'), env)).status, 401);
  assert.deepEqual(await (await handleUsers(req('/api/profile', 'GET', undefined, 2), env)).json(), {profile: null});
  assert.equal((await handleUsers(req('/api/profile', 'PATCH', {goal: 'ent'}, 2), env)).status, 409, 'there is no questionnaire yet');
  await env.ACCOUNTS.put('user:222', JSON.stringify({...await env.ACCOUNTS.get('user:222', 'json'), consent: {v: 1, by: 'self', at: 1}}));
  assert.equal((await handleUsers(req('/api/profile', 'PUT', {role: 'student', region: 'almaty', goal: 'ent'}, 2), env)).status, 400);
  assert.equal((await handleUsers(req('/api/profile', 'PUT', {role: 'student', grade: '10', region: 'almaty', goal: 'ent'}, 2), env)).status, 200);
  /* the goal alone (the plan for the day): the rest of the questionnaire stays */
  const goal = async body => (await handleUsers(req('/api/profile', 'PATCH', body, 2), env)).status;
  assert.equal(await goal({goal: 'fun'}), 400); assert.equal(await goal({}), 400);
  assert.equal(await goal({goal: 'school', role: 'teacher'}), 200);
  const {profile} = await (await handleUsers(req('/api/profile', 'GET', undefined, 2), env)).json();
  assert.deepEqual([profile.role, profile.grade, profile.goal], ['student', '10', 'school']);
  assert.equal(await goal({goal: 'ent'}), 200);
  const cross = new Request(origin + '/api/profile', {method: 'PUT', headers: {cookie: 'sana_session=' + sid(2), origin: 'https://evil.example', 'content-type': 'application/json'}, body: '{}'});
  assert.equal((await handleUsers(cross, env)).status, 403);

  assert.equal((await handleUsers(req('/api/admin/users', 'GET', undefined, 2), env)).status, 403);
  await touchUser(env, {sub: '111', name: 'Санжар', email: 'Owner@Example.com'});
  const r = await handleUsers(req('/api/admin/users', 'GET', undefined, 1), env);
  assert.equal(r.status, 200);
  const {users, total} = await r.json();
  assert.equal(total, 2);
  const zere = users.find(u => u.email === 'student@example.com');
  assert.deepEqual([zere.role, zere.grade, zere.region, zere.goal], ['student', '10', null, 'ent']);
  assert.equal(JSON.stringify(users).includes('session'), false);
});

test('visits refresh the record at most twice a day', async () => {
  const env = setup(), s = {sub: '333', name: 'Ая', email: 'a@example.com'};
  let writes = 0; const put = env.ACCOUNTS.put.bind(env.ACCOUNTS); env.ACCOUNTS.put = (...a) => { writes++; return put(...a); };
  await touchUser(env, s, 1000);
  await touchUser(env, s, 2000);
  assert.equal(writes, 1);
  await touchUser(env, s, 1000 + 13 * 3600 * 1000);
  assert.equal(writes, 2);
});

test('an admin blocks, unblocks and deletes a user; their sessions end', async () => {
  const env = setup();
  await touchUser(env, {sub: '111', name: 'Санжар', email: 'Owner@Example.com'});
  await recordSignIn(env, {sub: '222', name: 'Зере', email: 'student@example.com'}, sid(2));
  env.ACCOUNTS.map.set('session:' + sid(3), JSON.stringify({sub: '222', name: 'Зере', email: 'student@example.com'}));
  await recordSignIn(env, {sub: '222', name: 'Зере', email: 'student@example.com'}, sid(3));
  env.ACCOUNTS.map.set('progress:222', '{"data":{},"updatedAt":1}');

  assert.equal((await handleUsers(req('/api/admin/users/111', 'DELETE', undefined, 2), env)).status, 403, 'not an admin');
  assert.equal((await handleUsers(req('/api/admin/users/111', 'DELETE', undefined, 1), env)).status, 400, 'an admin cannot delete an admin');
  assert.equal((await handleUsers(req('/api/admin/users/999', 'DELETE', undefined, 1), env)).status, 404);
  const cross = new Request(origin + '/api/admin/users/222', {method: 'DELETE', headers: {cookie: 'sana_session=' + sid(1), origin: 'https://evil.example'}});
  assert.equal((await handleUsers(cross, env)).status, 403);

  assert.equal((await handleUsers(req('/api/admin/users/222/block', 'POST', {blocked: true}, 1), env)).status, 200);
  assert.equal(env.ACCOUNTS.map.has('session:' + sid(2)), false);
  assert.equal(env.ACCOUNTS.map.has('session:' + sid(3)), false);
  assert.equal(await recordSignIn(env, {sub: '222', name: 'Зере', email: 'student@example.com'}, sid(4)), null, 'a blocked user cannot sign in');
  let list = (await (await handleUsers(req('/api/admin/users', 'GET', undefined, 1), env)).json()).users;
  assert.equal(list.find(u => u.id === '222').blocked, true);

  assert.equal((await handleUsers(req('/api/admin/users/222/block', 'POST', {blocked: false}, 1), env)).status, 200);
  assert.ok(await recordSignIn(env, {sub: '222', name: 'Зере', email: 'student@example.com'}, sid(5)));

  assert.equal((await handleUsers(req('/api/admin/users/222', 'DELETE', undefined, 1), env)).status, 200);
  assert.equal(env.ACCOUNTS.map.has('user:222'), false);
  assert.equal(env.ACCOUNTS.map.has('progress:222'), false);
  list = (await (await handleUsers(req('/api/admin/users', 'GET', undefined, 1), env)).json()).users;
  assert.deepEqual(list.map(u => u.id), ['111']);
});

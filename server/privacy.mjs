/** The user's own data (#privacy): consent, a full copy, a full erase; who is responsible for the data.
 *   GET    /api/privacy            {operator, contact}      (anyone)
 *   POST   /api/admin/privacy      {operator, contact}      (admin) kept in KV settings:privacy, never in the repository
 *   POST   /api/account/consent    {by: 'self'|'parent'}    (signed in) 18 or older, or a parent agreed
 *   GET    /api/account/data       everything kept about the signed-in user, as JSON
 *   DELETE /api/account            erase the account and everything that belongs to it (server/erase.mjs)
 *   DELETE /api/admin/old-answers  {done, left}             (admin) drop the region and «how did you hear» answers no longer asked
 */
import {json, fail, sameOrigin, readJson, currentUser, clearedCookie} from './accounts.mjs';
import {isAdmin, saveUser, touchUser, CONSENT_VERSION} from './users.mjs';
import {eraseUser} from './erase.mjs';

const KEY = 'settings:privacy';
const PATHS = new Set(['/api/privacy', '/api/admin/privacy', '/api/account/consent', '/api/account/data', '/api/account', '/api/admin/old-answers']);
const BATCH = 200;
const line = value => typeof value !== 'string' ? null : value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();

async function vault(env, name, action) {
  if (!env.COINS) return null;
  const r = await env.COINS.get(env.COINS.idFromName(name)).fetch(new Request('https://coins.internal/' + action));
  return r.ok ? r.json() : null;
}

async function copyOf(env, user) {
  const kv = env.ACCOUNTS, {sessions, sub, ...account} = await touchUser(env, user);
  const classes = [];
  for (const code of await kv.get('teacher:' + sub, 'json') || []) {
    const c = await kv.get('class:' + code, 'json');
    if (c) classes.push({code, name: c.name, created: c.created, homework: await kv.get('hw:' + code, 'json') || []});
  }
  const certs = await kv.get('certs:' + sub, 'json');
  return {account: {...account, picture: user.picture || ''}, progress: await kv.get('progress:' + sub, 'json'), certificates: certs, coins: await vault(env, sub, 'view'),
    teacherCoins: account.teacher ? await vault(env, 'teacher:' + sub, 'teacher/view') : null, classes};
}

async function dropOldAnswers(env) {
  const old = [];
  let cursor;
  do {
    const page = await env.ACCOUNTS.list({prefix: 'user:', cursor, limit: 1000});
    for (const k of page.keys) if (k.metadata?.re || k.metadata?.s) old.push(k.name);
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  const now = old.slice(0, BATCH);
  await Promise.all(now.map(async key => {
    const record = await env.ACCOUNTS.get(key, 'json');
    if (!record) return;
    if (record.profile) { delete record.profile.region; delete record.profile.source; }
    await saveUser(env, record);
  }));
  return {done: now.length, left: old.length - now.length};
}

export async function handlePrivacy(request, env) {
  const path = new URL(request.url).pathname, method = request.method;
  if (!PATHS.has(path)) return null;
  if (!env.ACCOUNTS?.get) return fail('not_configured', 503);
  if (method !== 'GET' && !sameOrigin(request)) return fail('forbidden', 403);
  try {
    if (path === '/api/privacy') {
      if (method !== 'GET') return fail('method_not_allowed', 405);
      const saved = await env.ACCOUNTS.get(KEY, 'json');
      return json({operator: saved?.operator || '', contact: saved?.contact || ''});
    }
    const user = await currentUser(request, env);
    if (!user) return fail('signed_out', 401);
    if (path.startsWith('/api/admin/')) {
      if (!isAdmin(env, user)) return fail('forbidden', 403);
      if (path === '/api/admin/old-answers') return method === 'DELETE' ? json(await dropOldAnswers(env)) : fail('method_not_allowed', 405);
      if (method !== 'POST') return fail('method_not_allowed', 405);
      const body = await readJson(request, 4096), operator = line(body.operator), contact = line(body.contact);
      if (operator === null || contact === null || operator.length > 200 || contact.length > 200) return fail('invalid_request', 400);
      await env.ACCOUNTS.put(KEY, JSON.stringify({operator, contact, at: Date.now()}));
      return json({operator, contact});
    }
    if (path === '/api/account/consent' && method === 'POST') {
      const {by} = await readJson(request, 256);
      if (by !== 'self' && by !== 'parent') return fail('invalid_request', 400);
      const record = await touchUser(env, user);
      record.consent = {v: CONSENT_VERSION, by, at: Date.now()};
      await saveUser(env, record);
      return json({ok: true});
    }
    if (path === '/api/account/data' && method === 'GET') return json(await copyOf(env, user));
    if (path === '/api/account' && method === 'DELETE') {
      await eraseUser(env, user.sub);
      await env.ACCOUNTS.delete('session:' + user.id);
      return json({ok: true}, 200, {'set-cookie': clearedCookie()});
    }
    return fail('method_not_allowed', 405);
  } catch (error) {
    return fail(error.status ? error.message : 'unavailable', error.status || 503);
  }
}

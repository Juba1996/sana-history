/** Registered users, their short questionnaire and the admin list.
 * Every Google sign-in is recorded as user:<sub> in the ACCOUNTS KV namespace. The record's metadata holds
 * the fields the admin list shows, so the list needs one KV list call per 1000 users and no extra reads.
 *
 * GET  /api/profile        {profile|null}               (signed in)
 * PUT  /api/profile        {role, grade, region, goal, source}
 * GET  /api/admin/users    {users:[...], total}         (signed in, email listed in ADMIN_EMAILS)
 *
 * ADMIN_EMAILS is a comma-separated list kept as a Cloudflare secret, never in the repository.
 * Answers are choices from fixed lists: no free text is stored.
 */
import {json, fail, sameOrigin, readJson, currentUser} from './accounts.mjs';

export const CHOICES = {
  role: ['student', 'teacher', 'university', 'parent', 'other'],
  grade: ['5', '6', '7', '8', '9', '10', '11'],
  region: ['astana', 'almaty-city', 'shymkent', 'abai', 'akmola', 'aktobe', 'almaty', 'atyrau', 'east-kz', 'zhambyl', 'zhetysu',
    'west-kz', 'karaganda', 'kostanay', 'kyzylorda', 'mangystau', 'pavlodar', 'north-kz', 'turkistan', 'ulytau', 'abroad'],
  goal: ['ent', 'school', 'interest', 'teaching'],
  source: ['teacher', 'friend', 'social', 'search', 'event', 'other']
};
const TOUCH_EVERY = 12 * 3600 * 1000;
const MAX_LIST = 5000;

export function cleanProfile(body) {
  if (!body || typeof body !== 'object') return null;
  const out = {};
  for (const field of ['role', 'region', 'goal']) {
    if (!CHOICES[field].includes(body[field])) return null;
    out[field] = body[field];
  }
  if (out.role === 'student') {
    if (!CHOICES.grade.includes(String(body.grade))) return null;
    out.grade = String(body.grade);
  }
  if (body.source !== undefined && body.source !== null && body.source !== '') {
    if (!CHOICES.source.includes(body.source)) return null;
    out.source = body.source;
  }
  return out;
}

export function adminEmails(env) {
  return new Set(String(env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(s => s.includes('@')));
}
export const isAdmin = (env, user) => Boolean(user?.email) && adminEmails(env).has(String(user.email).toLowerCase());

/* the list view of one record: kept under the 1024-byte KV metadata limit */
function meta(record) {
  const m = {n: record.name.slice(0, 60), e: record.email.slice(0, 100), c: record.created, l: record.lastSeen};
  if (record.profile) Object.assign(m, {r: record.profile.role, g: record.profile.grade, re: record.profile.region, go: record.profile.goal, s: record.profile.source});
  return m;
}
async function save(env, record) {
  await env.ACCOUNTS.put('user:' + record.sub, JSON.stringify(record), {metadata: meta(record)});
}

/** Records a signed-in user (on sign-in and, at most twice a day, on later visits). Returns the stored record. */
export async function touchUser(env, session, now = Date.now()) {
  const key = 'user:' + session.sub;
  const record = await env.ACCOUNTS.get(key, 'json');
  if (!record) {
    const fresh = {sub: session.sub, name: session.name || '', email: session.email || '', created: now, lastSeen: now, profile: null};
    await save(env, fresh);
    return fresh;
  }
  if (now - (record.lastSeen || 0) > TOUCH_EVERY || record.name !== (session.name || record.name) || record.email !== (session.email || record.email)) {
    Object.assign(record, {name: session.name || record.name, email: session.email || record.email, lastSeen: now});
    await save(env, record);
  }
  return record;
}

export async function handleUsers(request, env) {
  const path = new URL(request.url).pathname;
  if (path !== '/api/profile' && path !== '/api/admin/users') return null;
  if (!env.ACCOUNTS?.get) return fail('not_configured', 503);
  if (request.method !== 'GET' && !sameOrigin(request)) return fail('forbidden', 403);
  try {
    const user = await currentUser(request, env);
    if (!user) return fail('signed_out', 401);
    if (path === '/api/profile') {
      if (request.method === 'GET') {
        const record = await touchUser(env, user);
        return json({profile: record.profile || null});
      }
      if (request.method === 'PUT' || request.method === 'POST') {
        const profile = cleanProfile(await readJson(request, 2048));
        if (!profile) return fail('invalid_request', 400);
        const record = await touchUser(env, user);
        record.profile = {...profile, at: Date.now()};
        await save(env, record);
        return json({ok: true});
      }
      return fail('method_not_allowed', 405);
    }
    if (request.method !== 'GET') return fail('method_not_allowed', 405);
    if (!isAdmin(env, user)) return fail('forbidden', 403);
    const users = [];
    let cursor;
    do {
      const page = await env.ACCOUNTS.list({prefix: 'user:', cursor, limit: 1000});
      for (const k of page.keys) if (k.metadata) users.push(k.metadata);
      cursor = page.list_complete ? null : page.cursor;
    } while (cursor && users.length < MAX_LIST);
    users.sort((a, b) => (b.c || 0) - (a.c || 0));
    return json({users: users.map(m => ({name: m.n, email: m.e, created: m.c, lastSeen: m.l, role: m.r || null, grade: m.g || null,
      region: m.re || null, goal: m.go || null, source: m.s || null})), total: users.length});
  } catch (error) {
    return fail(error.status ? error.message : 'unavailable', error.status || 503);
  }
}

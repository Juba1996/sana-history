/** Registered users, their short questionnaire and the admin list.
 * Every Google sign-in is recorded as user:<sub> in the ACCOUNTS KV namespace. The record's metadata holds
 * the fields the admin list shows, so the list needs one KV list call per 1000 users and no extra reads.
 *
 * GET  /api/profile        {profile|null}               (signed in)
 * PUT  /api/profile        {role, grade, region, goal, source}
 * GET  /api/admin/users    {users:[...], total}         (signed in, email listed in ADMIN_EMAILS)
 * POST /api/admin/users/<id>/block {blocked}            block or unblock: a blocked user's sessions end and sign-in is refused
 * DELETE /api/admin/users/<id>                          delete the record, saved progress, certificates and sessions (they may register again)
 * POST /api/admin/users/<id>/teacher {verified}        mark a checked teacher (the AI helpers, server/teacher-ai.mjs); an admin may mark themselves
 * POST /api/admin/users/<id>/plus {months: 0|1|3|12}  SANA Плюс paid by hand: adds calendar months after the current end (0 switches it off)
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
const MAX_SESSIONS = 10;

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
  /* forgiving about how the secret was typed: commas, semicolons, spaces or new lines between addresses;
     quotes, angle brackets and a trailing dot around one are dropped */
  return new Set(String(env.ADMIN_EMAILS || '').split(/[\s,;]+/)
    .map(s => s.replace(/^["'<]+|["'>.]+$/g, '').toLowerCase()).filter(s => s.includes('@')));
}
export const isAdmin = (env, user) => Boolean(user?.email) && adminEmails(env).has(String(user.email).toLowerCase());

/* the list view of one record: kept under the 1024-byte KV metadata limit */
function meta(record) {
  const m = {n: record.name.slice(0, 60), e: record.email.slice(0, 100), c: record.created, l: record.lastSeen};
  if (record.blocked) m.b = 1;
  if (record.teacher) m.t = 1;
  if (record.plus) m.p = record.plus;
  if (record.profile) Object.assign(m, {r: record.profile.role, g: record.profile.grade, re: record.profile.region, go: record.profile.goal, s: record.profile.source});
  return m;
}
async function save(env, record) {
  await env.ACCOUNTS.put('user:' + record.sub, JSON.stringify(record), {metadata: meta(record)});
}

/** A teacher the admin has checked: they may spend teacher coins on the AI helpers. */
export async function isTeacher(env, sub) {
  const record = await env.ACCOUNTS.get('user:' + sub, 'json');
  return Boolean(record?.teacher && !record.blocked);
}

/** The end of the user's SANA Плюс (ms), or 0: none, ended, or the user is blocked. */
export async function plusUntil(env, sub, now = Date.now()) {
  const record = await env.ACCOUNTS.get('user:' + sub, 'json');
  return activePlus(record, now);
}
export const activePlus = (record, now = Date.now()) => record && !record.blocked && record.plus > now ? record.plus : 0;
/** When Plus ended (ms) if that was within the last week, else 0: the pages offer to renew it. */
export const endedPlus = (record, now = Date.now()) => record && !record.blocked && record.plus <= now && now - record.plus < 7 * 864e5 ? record.plus : 0;
const PLUS_MONTHS = [0, 1, 3, 12];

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

/** On Google sign-in: records the user and remembers the session id so an admin can end it. Null for a blocked user. */
export async function recordSignIn(env, session, id, now = Date.now()) {
  const record = await touchUser(env, session, now);
  if (record.blocked) return null;
  record.sessions = [...(record.sessions || []).filter(s => s !== id), id].slice(-MAX_SESSIONS);
  await save(env, record);
  return record;
}
async function endSessions(env, record) {
  await Promise.all((record.sessions || []).map(id => env.ACCOUNTS.delete('session:' + id)));
  record.sessions = [];
}

async function adminAction(request, env, user, id, kind) {
  const block = kind === '/block';
  if (env.ADMIN_RATE_LIMITER?.limit) {
    const {success} = await env.ADMIN_RATE_LIMITER.limit({key: 'users:' + user.sub});
    if (!success) return json({error: 'rate_limited'}, 429, {'retry-after': '60'});
  }
  const record = await env.ACCOUNTS.get('user:' + id, 'json');
  if (!record) return fail('not_found', 404);
  if (kind === '/teacher') {
    if (request.method !== 'POST') return fail('method_not_allowed', 405);
    const body = await readJson(request, 256);
    if (typeof body.verified !== 'boolean') return fail('invalid_request', 400);
    if (body.verified) record.teacher = Date.now(); else delete record.teacher;
    await save(env, record);
    return json({ok: true, teacher: Boolean(record.teacher)});
  }
  if (kind === '/plus') {
    if (request.method !== 'POST') return fail('method_not_allowed', 405);
    const {months} = await readJson(request, 256);
    if (!PLUS_MONTHS.includes(months)) return fail('invalid_request', 400);
    if (!months) delete record.plus;
    else {
      const end = new Date(Math.max(Date.now(), record.plus || 0));
      end.setUTCMonth(end.getUTCMonth() + months);
      record.plus = end.getTime();
    }
    await save(env, record);
    return json({ok: true, plus: activePlus(record)});
  }
  if (record.sub === user.sub || isAdmin(env, record)) return fail('protected_user', 400);
  if (block && request.method === 'POST') {
    const body = await readJson(request, 256);
    if (typeof body.blocked !== 'boolean') return fail('invalid_request', 400);
    if (body.blocked) { record.blocked = Date.now(); await endSessions(env, record); } else delete record.blocked;
    await save(env, record);
    return json({ok: true, blocked: Boolean(record.blocked)});
  }
  if (!block && request.method === 'DELETE') {
    await endSessions(env, record);
    /* certificates show a name to anyone with the number, so they go too (server/certs.mjs) */
    const certs = (await env.ACCOUNTS.get('certs:' + id, 'json'))?.list || [];
    await Promise.all(certs.map(c => env.ACCOUNTS.delete('cert:' + c.code)));
    await Promise.all(['user:', 'progress:', 'certs:'].map(prefix => env.ACCOUNTS.delete(prefix + id)));
    return json({ok: true});
  }
  return fail('method_not_allowed', 405);
}

export async function handleUsers(request, env) {
  const path = new URL(request.url).pathname;
  const action = path.match(/^\/api\/admin\/users\/([\w-]{1,64})(\/block|\/teacher|\/plus)?$/);
  if (path !== '/api/profile' && path !== '/api/admin/users' && !action) return null;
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
    if (!isAdmin(env, user)) return fail('forbidden', 403);
    if (action) return await adminAction(request, env, user, action[1], action[2] || '');
    if (request.method !== 'GET') return fail('method_not_allowed', 405);
    const users = [];
    let cursor;
    do {
      const page = await env.ACCOUNTS.list({prefix: 'user:', cursor, limit: 1000});
      for (const k of page.keys) if (k.metadata) users.push({...k.metadata, id: k.name.slice(5)});
      cursor = page.list_complete ? null : page.cursor;
    } while (cursor && users.length < MAX_LIST);
    users.sort((a, b) => (b.c || 0) - (a.c || 0));
    return json({users: users.map(m => ({id: m.id, blocked: Boolean(m.b), teacher: Boolean(m.t), plus: activePlus({blocked: m.b, plus: m.p}), plusEnded: endedPlus({blocked: m.b, plus: m.p}), admin: adminEmails(env).has(String(m.e || '').toLowerCase()), name: m.n, email: m.e, created: m.c, lastSeen: m.l, role: m.r || null, grade: m.g || null,
      region: m.re || null, goal: m.go || null, source: m.s || null})), total: users.length});
  } catch (error) {
    return fail(error.status ? error.message : 'unavailable', error.status || 503);
  }
}

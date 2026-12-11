/* Classes: a teacher (signed in with Google) creates a class and gets a short code; students join with the code
   and a display name (no Google account needed), and their UNT mock-test results go to the teacher.
   KV layout (ACCOUNTS namespace):
     class:<CODE>          {code, name, owner, ownerName, created}
     teacher:<sub>         [CODE, ...]
     member:<CODE>:<id>    {id, name, token (SHA-256 hex), joined, results: [...]}
   A student can only write to their own record, so concurrent submissions never overwrite each other. */
import {json, fail, enabled, sameOrigin, hex, readJson, currentUser} from './accounts.mjs';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE = /^[A-HJ-NP-Z2-9]{6}$/;
const ID = /^[a-f0-9]{16}$/;
const TOKEN = /^[a-f0-9]{64}$/;
const ERAS = new Set(['ancient', 'medieval', 'khanate', 'colonial', 'soviet', 'independent']);
const MAX_CLASSES = 20, MAX_MEMBERS = 80, MAX_RESULTS = 40;

const sha = async text => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
const cleanName = (value, max) => {
  const name = String(value ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
  return name.length >= 1 ? name : null;
};
const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => ALPHABET[b % ALPHABET.length]).join('');
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

export function cleanResult(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  if (!int(r.total, 1, 50) || !int(r.score, 0, r.total) || !int(r.sec, 0, 36000)) return null;
  const eras = {};
  for (const [era, pair] of Object.entries(r.eras || {})) {
    if (!ERAS.has(era) || !Array.isArray(pair) || pair.length !== 2 || !int(pair[1], 1, 50) || !int(pair[0], 0, pair[1])) return null;
    eras[era] = [pair[0], pair[1]];
  }
  const wrong = Array.isArray(r.wrong) ? r.wrong.filter(id => typeof id === 'string' && /^[a-z]{3,12}-\d{1,3}$/.test(id)).slice(0, 50) : [];
  return {t: Date.now(), score: r.score, total: r.total, sec: r.sec, eras, wrong};
}

async function listMembers(env, code) {
  const keys = [];
  let cursor;
  do {
    const page = await env.ACCOUNTS.list({prefix: `member:${code}:`, cursor});
    keys.push(...page.keys.map(k => k.name));
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor && keys.length < MAX_MEMBERS * 2);
  const records = await Promise.all(keys.map(k => env.ACCOUNTS.get(k, 'json')));
  return records.filter(Boolean);
}
const publicMember = m => ({id: m.id, name: m.name, joined: m.joined, results: m.results || []});

export async function handleClasses(request, env) {
  const url = new URL(request.url);
  const parts = url.pathname.split('/').filter(Boolean); // api, class, CODE?, action?, id?
  if (parts[0] !== 'api' || parts[1] !== 'class') return null;
  if (!enabled(env) || !env.ACCOUNTS.list) return fail('not_configured', 503);
  if (request.method !== 'GET' && !sameOrigin(request)) return fail('forbidden', 403);
  const code = parts[2]?.toUpperCase(), action = parts[3];
  try {
    /* Teacher: list and create classes. */
    if (!code) {
      const user = await currentUser(request, env);
      if (!user) return fail('signed_out', 401);
      const codes = await env.ACCOUNTS.get('teacher:' + user.sub, 'json') || [];
      if (request.method === 'GET') {
        const classes = (await Promise.all(codes.map(c => env.ACCOUNTS.get('class:' + c, 'json')))).filter(c => c && c.owner === user.sub);
        return json({teacher: {name: user.name}, classes: classes.map(c => ({code: c.code, name: c.name, created: c.created}))});
      }
      if (request.method === 'POST') {
        const body = await readJson(request, 2048);
        const name = cleanName(body.name, 60);
        if (!name) return fail('invalid_request', 400);
        if (codes.length >= MAX_CLASSES) return fail('too_many_classes', 409);
        let c = newCode();
        for (let i = 0; i < 5 && await env.ACCOUNTS.get('class:' + c); i++) c = newCode();
        const record = {code: c, name, owner: user.sub, ownerName: String(user.name || '').split(' ')[0].slice(0, 40), created: Date.now()};
        await env.ACCOUNTS.put('class:' + c, JSON.stringify(record));
        await env.ACCOUNTS.put('teacher:' + user.sub, JSON.stringify([...codes, c]));
        return json({code: c, name}, 201);
      }
      return fail('method_not_allowed', 405);
    }
    if (!CODE.test(code)) return fail('not_found', 404);
    const cls = await env.ACCOUNTS.get('class:' + code, 'json');
    if (!cls) {
      /* Only failed lookups count against the limit, so a whole school behind one address can still join. */
      if (env.AI_RATE_LIMITER?.limit) {
        const {success} = await env.AI_RATE_LIMITER.limit({key: 'classmiss:' + (request.headers.get('CF-Connecting-IP') || 'unknown')});
        if (!success) return json({error: 'rate_limited'}, 429, {'retry-after': '60'});
      }
      return fail('not_found', 404);
    }

    /* Student: join, send a result, leave. */
    if (action === 'join' && request.method === 'POST') {
      const body = await readJson(request, 2048);
      const name = cleanName(body.name, 40);
      if (!name) return fail('invalid_request', 400);
      const page = await env.ACCOUNTS.list({prefix: `member:${code}:`, limit: MAX_MEMBERS});
      if (page.keys.length >= MAX_MEMBERS) return fail('class_full', 409);
      const id = hex(crypto.getRandomValues(new Uint8Array(8))), token = hex(crypto.getRandomValues(new Uint8Array(32)));
      await env.ACCOUNTS.put(`member:${code}:${id}`, JSON.stringify({id, name, token: await sha(token), joined: Date.now(), results: []}));
      return json({class: {code, name: cls.name, teacher: cls.ownerName}, studentId: id, token}, 201);
    }
    if ((action === 'result' || action === 'leave' || action === 'me') && request.method === 'POST') {
      const body = await readJson(request, 8192);
      if (!ID.test(body.studentId || '') || !TOKEN.test(body.token || '')) return fail('invalid_request', 400);
      const key = `member:${code}:${body.studentId}`;
      const member = await env.ACCOUNTS.get(key, 'json');
      if (!member || member.token !== await sha(body.token)) return fail('not_member', 403);
      if (action === 'me') return json({class: {code, name: cls.name, teacher: cls.ownerName}, name: member.name, results: (member.results || []).length});
      if (action === 'leave') { await env.ACCOUNTS.delete(key); return json({ok: true}); }
      const result = cleanResult(body.result);
      if (!result) return fail('invalid_request', 400);
      member.results = [...(member.results || []), result].slice(-MAX_RESULTS);
      await env.ACCOUNTS.put(key, JSON.stringify(member));
      return json({ok: true});
    }

    /* Teacher: one class with its students; remove a student; delete the class. */
    const user = await currentUser(request, env);
    if (!user) return fail('signed_out', 401);
    if (cls.owner !== user.sub) return fail('not_found', 404);
    if (!action && request.method === 'GET') {
      const members = await listMembers(env, code);
      return json({class: {code, name: cls.name, created: cls.created}, students: members.map(publicMember).sort((a, b) => a.name.localeCompare(b.name))});
    }
    if (action === 'student' && request.method === 'DELETE' && ID.test(parts[4] || '')) {
      await env.ACCOUNTS.delete(`member:${code}:${parts[4]}`);
      return json({ok: true});
    }
    if (!action && request.method === 'DELETE') {
      const members = await listMembers(env, code);
      await Promise.all(members.map(m => env.ACCOUNTS.delete(`member:${code}:${m.id}`)));
      await env.ACCOUNTS.delete('class:' + code);
      const codes = await env.ACCOUNTS.get('teacher:' + user.sub, 'json') || [];
      await env.ACCOUNTS.put('teacher:' + user.sub, JSON.stringify(codes.filter(c => c !== code)));
      return json({ok: true});
    }
    return fail('method_not_allowed', 405);
  } catch (error) {
    return fail(error.status ? error.message : 'unavailable', error.status || 503);
  }
}

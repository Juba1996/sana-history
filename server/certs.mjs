/** Certificates for passed levels (SANA Плюс).
 *   GET  /api/certs              {name, certs:[{code, ref, at}], plus}       the signed-in student's certificates
 *   POST /api/certs  {ref, name?} {code, name, ref, at}                       issue one (Plus, level passed)
 *   GET  /api/certs/<CODE>       {code, name, ref, at}                       anyone may check a number
 *   GET|POST /api/admin/users/<id>/cert-name  {name}  → {name, count}         (admin) correct the name on all of a student's certificates
 * ref is a unit id or 'track:<track id>' (every level of the track). A level counts as passed when the account's saved
 * progress (progress:<sub> → tarih-atlas-v1 → passedUnits) has it, counted in track order as the site does.
 * The name is typed once with the first certificate and kept. KV: cert:<CODE> and certs:<sub>. */
import {json, fail, sameOrigin, readJson, currentUser} from './accounts.mjs';
import {plusUntil, isAdmin} from './users.mjs';
import {trackUnits} from './course-ids.mjs';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.replace('L', ''); // 31: no I, L, O, 0, 1
const CODE = /^SANA-[A-HJ-KM-NP-Z2-9]{4}-[A-HJ-KM-NP-Z2-9]{4}$/;
const UNIT_TRACK = new Map(Object.entries(trackUnits).flatMap(([track, units]) => units.map(u => [u, track])));
const NAME = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*[\p{L}\p{M}.]$/u;

export function cleanName(value) {
  if (typeof value !== 'string') return null;
  const name = value.trim().replace(/\s+/g, ' ');
  return name.length >= 2 && name.length <= 60 && NAME.test(name) ? name : null;
}
const knownRef = ref => typeof ref === 'string' && (UNIT_TRACK.has(ref) || (ref.startsWith('track:') && Object.hasOwn(trackUnits, ref.slice(6))));

/* the passed units of each track, in order, stopping at the first gap (like readState in app.js) */
async function passedUnits(env, sub) {
  const saved = await env.ACCOUNTS.get('progress:' + sub, 'json').catch(() => null);
  let state = null;
  try { state = JSON.parse(saved?.data?.['tarih-atlas-v1'] ?? 'null'); } catch {}
  const have = new Set(Array.isArray(state?.passedUnits) ? state.passedUnits : []), out = new Set();
  for (const units of Object.values(trackUnits)) for (const u of units) { if (!have.has(u)) break; out.add(u); }
  return out;
}
const passed = (ref, units) => ref.startsWith('track:') ? trackUnits[ref.slice(6)].every(u => units.has(u)) : units.has(ref);

function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const s = [...bytes].map(b => LETTERS[b % LETTERS.length]).join('');
  return `SANA-${s.slice(0, 4)}-${s.slice(4)}`;
}
const pub = c => ({code: c.code, name: c.name, ref: c.ref, at: c.at});

async function adminName(request, env, id) {
  if (request.method !== 'GET' && request.method !== 'POST') return fail('method_not_allowed', 405);
  if (request.method === 'POST' && !sameOrigin(request)) return fail('forbidden', 403);
  const user = await currentUser(request, env);
  if (!user) return fail('signed_out', 401);
  if (!isAdmin(env, user)) return fail('forbidden', 403);
  const theirs = await env.ACCOUNTS.get('certs:' + id, 'json');
  if (!theirs?.list?.length) return fail('no_certificates', 404);
  if (request.method === 'POST') {
    const name = cleanName((await readJson(request, 1024)).name);
    if (!name) return fail('bad_name', 400);
    await Promise.all(theirs.list.map(async c => {
      const cert = await env.ACCOUNTS.get('cert:' + c.code, 'json');
      if (cert) await env.ACCOUNTS.put('cert:' + c.code, JSON.stringify({...cert, name}));
    }));
    theirs.name = name;
    await env.ACCOUNTS.put('certs:' + id, JSON.stringify(theirs));
  }
  return json({name: theirs.name, count: theirs.list.length});
}

export async function handleCerts(request, env) {
  const path = new URL(request.url).pathname;
  const admin = path.match(/^\/api\/admin\/users\/([\w-]{1,64})\/cert-name$/);
  if (!admin && path !== '/api/certs' && !path.startsWith('/api/certs/')) return null;
  if (!env.ACCOUNTS?.get) return fail('not_configured', 503);
  try {
    if (admin) return await adminName(request, env, admin[1]);
    if (path !== '/api/certs') {
      if (request.method !== 'GET') return fail('method_not_allowed', 405);
      const code = decodeURIComponent(path.slice('/api/certs/'.length)).toUpperCase();
      const cert = CODE.test(code) ? await env.ACCOUNTS.get('cert:' + code, 'json') : null;
      return cert ? json(pub(cert)) : fail('not_found', 404);
    }
    if (request.method !== 'GET' && request.method !== 'POST') return fail('method_not_allowed', 405);
    if (request.method === 'POST' && !sameOrigin(request)) return fail('forbidden', 403);
    const user = await currentUser(request, env);
    if (!user) return fail('signed_out', 401);
    const mine = (await env.ACCOUNTS.get('certs:' + user.sub, 'json')) || {name: '', list: []};
    const plus = await plusUntil(env, user.sub);
    if (request.method === 'GET') return json({name: mine.name, certs: mine.list, plus});

    const {ref, name} = await readJson(request, 2048);
    if (!knownRef(ref)) return fail('unknown_ref', 400);
    const had = mine.list.find(c => c.ref === ref);
    if (had) return json({...had, name: mine.name});
    if (!plus) return fail('plus_required', 403);
    if (!passed(ref, await passedUnits(env, user.sub))) return fail('not_passed', 409);
    if (!mine.name) {
      if (name === undefined || name === null) return fail('name_required', 400);
      const clean = cleanName(name);
      if (!clean) return fail('bad_name', 400);
      mine.name = clean;
    }
    let code = newCode();
    while (await env.ACCOUNTS.get('cert:' + code)) code = newCode();
    const cert = {code, sub: user.sub, name: mine.name, ref, at: Date.now()};
    await env.ACCOUNTS.put('cert:' + code, JSON.stringify(cert));
    mine.list = [...mine.list, {code, ref, at: cert.at}];
    await env.ACCOUNTS.put('certs:' + user.sub, JSON.stringify(mine));
    return json(pub(cert));
  } catch (error) {
    return fail(error.status ? error.message : 'unavailable', error.status || 503);
  }
}

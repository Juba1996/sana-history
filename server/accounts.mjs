/** Google sign-in and progress sync.
 * Needs GOOGLE_CLIENT_ID (a public OAuth "Web application" client ID) and a KV namespace bound as ACCOUNTS.
 * Without them every endpoint reports {enabled:false} and the site keeps progress only in the browser.
 *
 * Sign-in is the OpenID Connect implicit flow for an ID token: the browser goes to Google, Google returns
 * the token in the fragment of /auth-callback.html, and that page posts it here once. The server checks the
 * signature against Google's keys, issuer, audience, expiry and the nonce the browser generated, then keeps
 * a random session id in KV (30 days) behind an HttpOnly cookie. Google tokens are never stored.
 *
 * GET    /api/auth/me        {enabled, clientId, user|null}  (user carries profile: questionnaire done, role and goal: its answers, admin: listed in ADMIN_EMAILS)
 * POST   /api/auth/session   {idToken, nonce} -> sets the session cookie
 * DELETE /api/auth/session   signs out
 * GET    /api/progress       {data|null, updatedAt}
 * PUT    /api/progress       {data:{key:value}, updatedAt}  (POST is accepted too, for sendBeacon)
 */
import {touchUser, recordSignIn, isAdmin, adminEmails, activePlus, endedPlus, consented} from './users.mjs';

const COOKIE = 'sana_session';
const SESSION_TTL = 30 * 24 * 3600;
const MAX_TOKEN = 8 * 1024;
const MAX_PROGRESS = 256 * 1024;
const ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);
const CERTS = 'https://www.googleapis.com/oauth2/v3/certs';
export const KEY_PATTERN = /^(sana|tarih)-[\w.:-]{1,120}$/;
const PRIVATE_KEYS = /^sana-(gemini-key|sync-|auth-|coins-)/;

export const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), {
  status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra}
});
export const fail = (code, status) => json({error: code}, status);
export const enabled = env => Boolean(typeof env.GOOGLE_CLIENT_ID === 'string' && /^[\w.-]+\.apps\.googleusercontent\.com$/.test(env.GOOGLE_CLIENT_ID) && env.ACCOUNTS?.get);
export const sameOrigin = request => request.headers.get('origin') === new URL(request.url).origin;
const b64url = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4)), c => c.charCodeAt(0));
export const hex = bytes => [...bytes].map(v => v.toString(16).padStart(2, '0')).join('');

export async function readJson(request, limit) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json') && !request.headers.get('content-type')?.toLowerCase().startsWith('text/plain')) throw Object.assign(new Error('invalid_content_type'), {status: 415});
  if (Number(request.headers.get('content-length')) > limit) throw Object.assign(new Error('request_too_large'), {status: 413});
  const reader = request.body?.getReader();
  if (!reader) throw Object.assign(new Error('invalid_request'), {status: 400});
  const chunks = []; let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) { await reader.cancel(); throw Object.assign(new Error('request_too_large'), {status: 413}); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size); let at = 0;
  for (const chunk of chunks) { bytes.set(chunk, at); at += chunk.byteLength; }
  let body;
  try { body = JSON.parse(new TextDecoder().decode(bytes)); } catch { throw Object.assign(new Error('invalid_request'), {status: 400}); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw Object.assign(new Error('invalid_request'), {status: 400});
  return body;
}

let certCache = {keys: null, until: 0};
async function googleKeys(fetcher, force = false) {
  if (!force && certCache.keys && certCache.until > Date.now()) return certCache.keys;
  const response = await fetcher(CERTS);
  if (!response.ok) throw new Error('certs_unavailable');
  const maxAge = Number(/max-age=(\d+)/.exec(response.headers.get('cache-control') || '')?.[1] || 3600);
  const {keys} = await response.json();
  certCache = {keys: Array.isArray(keys) ? keys : [], until: Date.now() + Math.min(maxAge, 86400) * 1000};
  return certCache.keys;
}
export function resetKeyCache() { certCache = {keys: null, until: 0}; }

/** Verifies a Google ID token; returns its claims or throws. */
export async function verifyIdToken(token, {clientId, nonce, fetcher = fetch, now = Date.now()}) {
  const parts = typeof token === 'string' ? token.split('.') : [];
  if (parts.length !== 3 || token.length > MAX_TOKEN) throw new Error('invalid_token');
  let header, claims;
  try { header = JSON.parse(new TextDecoder().decode(b64url(parts[0]))); claims = JSON.parse(new TextDecoder().decode(b64url(parts[1]))); }
  catch { throw new Error('invalid_token'); }
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw new Error('invalid_token');
  let jwk = (await googleKeys(fetcher)).find(k => k.kid === header.kid);
  if (!jwk) jwk = (await googleKeys(fetcher, true)).find(k => k.kid === header.kid);
  if (!jwk || jwk.kty !== 'RSA') throw new Error('invalid_token');
  const key = await crypto.subtle.importKey('jwk', {kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true}, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['verify']);
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!valid) throw new Error('invalid_token');
  const seconds = now / 1000;
  if (!ISSUERS.has(claims.iss) || claims.aud !== clientId || typeof claims.sub !== 'string' || !/^\d{1,64}$/.test(claims.sub)) throw new Error('invalid_token');
  if (!(claims.exp > seconds - 60) || !(claims.iat < seconds + 300)) throw new Error('expired_token');
  if (!nonce || claims.nonce !== nonce) throw new Error('invalid_token');
  return claims;
}

function sessionId(request) {
  const value = (request.headers.get('cookie') || '').split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || '';
  return /^[a-f0-9]{64}$/.test(value) ? value : null;
}
export async function currentUser(request, env) {
  const id = sessionId(request);
  if (!id) return null;
  const session = await env.ACCOUNTS.get('session:' + id, 'json');
  return session?.sub ? {...session, id} : null;
}
const cookie = (value, maxAge) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
export const clearedCookie = () => cookie('', 0);

function cleanProgress(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const out = {};
  for (const [key, value] of Object.entries(data)) {
    if (!KEY_PATTERN.test(key) || PRIVATE_KEYS.test(key) || typeof value !== 'string') return null;
    out[key] = value;
  }
  return out;
}

export async function handleAccounts(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path !== '/api/auth/me' && path !== '/api/auth/session' && path !== '/api/progress') return null;
  if (path === '/api/auth/me' && request.method === 'GET') {
    if (!enabled(env)) return json({enabled: false, clientId: null, user: null});
    const user = await currentUser(request, env);
    if (!user) return json({enabled: true, clientId: env.GOOGLE_CLIENT_ID, user: null});
    let profile = false, role = '', goal = '', plus = 0, plusEnded = 0, consent = true;
    try {
      const record = await touchUser(env, user);
      if (record.blocked) {
        await env.ACCOUNTS.delete('session:' + user.id);
        return json({enabled: true, clientId: env.GOOGLE_CLIENT_ID, user: null, blocked: true}, 200, {'set-cookie': cookie('', 0)});
      }
      profile = Boolean(record.profile);
      role = record.teacher ? 'teacher' : record.profile?.role || '';
      goal = record.profile?.goal || '';
      plus = activePlus(record);
      plusEnded = endedPlus(record);
      consent = consented(record);
    } catch {}
    return json({enabled: true, clientId: env.GOOGLE_CLIENT_ID, user: {name: user.name, picture: user.picture, email: user.email, profile, role, goal, plus, plusEnded, consent, admin: isAdmin(env, user), adminList: adminEmails(env).size ? 'set' : 'empty'}});
  }
  if (!enabled(env)) return fail('not_configured', 503);
  if (request.method !== 'GET' && !sameOrigin(request)) return fail('forbidden', 403);
  try {
    if (path === '/api/auth/session' && request.method === 'POST') {
      if (env.AI_RATE_LIMITER?.limit) {
        const {success} = await env.AI_RATE_LIMITER.limit({key: 'auth:' + (request.headers.get('CF-Connecting-IP') || 'unknown')});
        if (!success) return json({error: 'rate_limited'}, 429, {'retry-after': '60'});
      }
      const body = await readJson(request, MAX_TOKEN + 512);
      if (typeof body.nonce !== 'string' || !/^[a-f0-9]{32,64}$/.test(body.nonce)) return fail('invalid_request', 400);
      let claims;
      try { claims = await verifyIdToken(body.idToken, {clientId: env.GOOGLE_CLIENT_ID, nonce: body.nonce}); }
      catch (error) { return fail(error.message === 'expired_token' ? 'expired_token' : 'invalid_token', 401); }
      const id = hex(crypto.getRandomValues(new Uint8Array(32)));
      const user = {sub: claims.sub, name: String(claims.name || claims.given_name || '').slice(0, 80), email: String(claims.email || '').slice(0, 120),
        picture: /^https:\/\/[\w.-]+\.googleusercontent\.com\//.test(claims.picture || '') ? claims.picture : ''};
      let record;
      try { record = await recordSignIn(env, user, id); } catch {}
      if (record === null) return fail('blocked', 403);
      await env.ACCOUNTS.put('session:' + id, JSON.stringify(user), {expirationTtl: SESSION_TTL});
      return json({user: {name: user.name, picture: user.picture, email: user.email}}, 200, {'set-cookie': cookie(id, SESSION_TTL)});
    }
    if (path === '/api/auth/session' && request.method === 'DELETE') {
      const id = sessionId(request);
      if (id) await env.ACCOUNTS.delete('session:' + id);
      return json({ok: true}, 200, {'set-cookie': cookie('', 0)});
    }
    if (path === '/api/progress') {
      const user = await currentUser(request, env);
      if (!user) return fail('signed_out', 401);
      if (request.method === 'GET') {
        const saved = await env.ACCOUNTS.get('progress:' + user.sub, 'json');
        return json({data: saved?.data || null, updatedAt: saved?.updatedAt || 0});
      }
      if (request.method === 'PUT' || request.method === 'POST') {
        const body = await readJson(request, MAX_PROGRESS);
        const data = cleanProgress(body.data);
        if (!data) return fail('invalid_request', 400);
        if (!consented(await env.ACCOUNTS.get('user:' + user.sub, 'json'))) return fail('consent_required', 403);
        const updatedAt = Math.min(Number(body.updatedAt) || Date.now(), Date.now() + 60000);
        await env.ACCOUNTS.put('progress:' + user.sub, JSON.stringify({data, updatedAt}));
        return json({ok: true, updatedAt});
      }
    }
    return fail('method_not_allowed', 405);
  } catch (error) {
    return fail(error.status ? error.message : 'unavailable', error.status || 503);
  }
}

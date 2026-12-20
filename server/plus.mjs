/** SANA Плюс paid by hand (no payment provider yet): the admin writes how to pay, the Plus page shows it.
 *   GET  /api/plus             {price, text, signedIn, until, email}   (anyone; until/email for the signed-in visitor)
 *   POST /api/admin/plus-text  {text}                                  (admin) up to 1500 characters, plain text
 * The end date itself is set per user in server/users.mjs (/api/admin/users/<id>/plus). */
import {json, fail, sameOrigin, readJson, currentUser} from './accounts.mjs';
import {isAdmin, plusUntil} from './users.mjs';

export const PLUS_PRICE = 990;
const KEY = 'settings:plus';

export async function handlePlus(request, env) {
  const path = new URL(request.url).pathname;
  if (path !== '/api/plus' && path !== '/api/admin/plus-text') return null;
  if (!env.ACCOUNTS?.get) return fail('not_configured', 503);
  try {
    const user = await currentUser(request, env);
    if (path === '/api/plus') {
      if (request.method !== 'GET') return fail('method_not_allowed', 405);
      const saved = await env.ACCOUNTS.get(KEY, 'json');
      return json({price: PLUS_PRICE, text: saved?.text || '', signedIn: Boolean(user), until: user ? await plusUntil(env, user.sub) : 0, email: user?.email || null});
    }
    if (request.method !== 'POST') return fail('method_not_allowed', 405);
    if (!sameOrigin(request)) return fail('forbidden', 403);
    if (!user) return fail('signed_out', 401);
    if (!isAdmin(env, user)) return fail('forbidden', 403);
    const {text} = await readJson(request, 8192);
    if (typeof text !== 'string') return fail('invalid_request', 400);
    const clean = text.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim();
    if (clean.length > 1500) return fail('invalid_request', 400);
    await env.ACCOUNTS.put(KEY, JSON.stringify({text: clean, at: Date.now()}));
    return json({ok: true, text: clean});
  } catch (error) {
    return fail(error.status ? error.message : 'unavailable', error.status || 503);
  }
}

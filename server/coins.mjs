/* Sana-coins. Each signed-in account has its own wallet in a Durable Object (CoinVault), so the server — not the
   browser — decides the balance, and a wallet's requests run one after another (no double spending).
   The rules themselves live in coin-rules.js, shared with the browser's guest wallet.
     GET  /api/coins            balance, today's limit, streak, owned items, recent log
     POST /api/coins/earn       {reason: 'lesson'|'unit'|'game', ref}
     POST /api/coins/buy        {item, id}   id: one-time purchase id, so a double click charges once
     POST /api/coins/welcome    {coins, mats, crafted, owned}   once per account, at most 500 coins */
import '../coin-rules.js';
import '../shop-catalog.js';
import '../teacher-ai-core.js';
import {lessonIds, unitIds} from './course-ids.mjs';
import {json, fail, sameOrigin, currentUser} from './accounts.mjs';

const R = globalThis.SANA_COIN_RULES;
const TA = globalThis.SANA_TEACHER_AI;
const catalog = globalThis.SANA_SHOP_CATALOG;
const LESSONS = new Set(lessonIds), UNITS = new Set(unitIds);
const MAX_BODY = 4096;
const STATUS = {unknown_reason: 400, unknown_ref: 400, unknown_item: 400, invalid_request: 400,
  already_claimed: 409, owned: 409, not_enough: 409, already_welcomed: 409};
const ACTIONS = {'/api/coins': 'view', '/api/coins/earn': 'earn', '/api/coins/buy': 'buy', '/api/coins/welcome': 'welcome'};
const FIELDS = {earn: ['reason', 'ref'], buy: ['item', 'id'], welcome: ['coins', 'mats', 'crafted', 'owned']};

export class CoinVault {
  constructor(ctx) {
    this.ctx = ctx;
    this.queue = Promise.resolve();
  }
  /* One request at a time: read the wallet, apply a rule, write it back. */
  fetch(request) {
    const run = this.queue.then(() => this.handle(request));
    this.queue = run.catch(() => {});
    return run;
  }
  async handle(request) {
    const action = new URL(request.url).pathname.slice(1);
    const now = Date.now();
    /* only server/erase.mjs asks for this: no public path leads here (ACTIONS below) */
    if (action === 'erase') { await this.ctx.storage.deleteAll(); return json({ok: true}); }
    /* a teacher's weekly coins for the AI helpers live in their own vault ("teacher:<sub>"), under their own key */
    if (action.startsWith('teacher/')) {
      const w = TA.current(await this.ctx.storage.get('teacher'), now);
      if (action === 'teacher/view') return json(w);
      const body = await request.json();
      const r = action === 'teacher/spend' ? TA.spend(w, body, now) : action === 'teacher/refund' ? TA.refund(w, body, now) : null;
      if (!r) return fail('not_found', 404);
      if (!r.ok) return fail(r.error, r.error === 'invalid_request' ? 400 : 409);
      await this.ctx.storage.put('teacher', r.wallet);
      return json(r.wallet);
    }
    const wallet = (await this.ctx.storage.get('wallet')) || R.emptyWallet();
    if (action === 'view') return json(R.view(wallet, now));
    const body = await request.json();
    const result = action === 'earn' ? R.earn(wallet, body, {now, lessonIds: LESSONS, unitIds: UNITS})
      : action === 'buy' ? R.buy(wallet, body, {catalog})
      : action === 'welcome' ? R.welcome(wallet, body, {catalog}) : null;
    if (!result) return fail('not_found', 404);
    if (!result.ok) return fail(result.error, STATUS[result.error] || 400);
    await this.ctx.storage.put('wallet', result.wallet);
    const {wallet: next, ok, ...extra} = result;
    return json({...extra, ...R.view(next, now)});
  }
}

export async function handleCoins(request, env) {
  const action = ACTIONS[new URL(request.url).pathname];
  if (!action) return null;
  if (!env.COINS || !env.ACCOUNTS) return fail('not_configured', 503);
  const view = action === 'view';
  if (request.method !== (view ? 'GET' : 'POST')) return fail('method_not_allowed', 405);
  if (!view && !sameOrigin(request)) return fail('forbidden', 403);
  const user = await currentUser(request, env);
  if (!user) return fail('signed_out', 401);
  if (env.AI_RATE_LIMITER?.limit) {
    const {success} = await env.AI_RATE_LIMITER.limit({key: 'coins:' + user.sub});
    if (!success) return json({error: 'rate_limited'}, 429, {'retry-after': '60'});
  }
  let payload;
  if (!view) {
    const text = await request.text();
    if (text.length > MAX_BODY) return fail('invalid_request', 400);
    let body;
    try { body = JSON.parse(text); } catch { return fail('invalid_request', 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('invalid_request', 400);
    payload = Object.fromEntries(FIELDS[action].filter(k => k in body).map(k => [k, body[k]]));
  }
  const stub = env.COINS.get(env.COINS.idFromName(user.sub));
  return stub.fetch(new Request('https://coins.internal/' + action, view ? {} :
    {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(payload)}));
}

/* «Тірі сайыс» — the live class battle. One Durable Object per class (idFromName(CODE)), holding the game and the sockets
   (WebSocket hibernation: the object may sleep between messages, so the game lives in its storage, not in memory).
   The rules are battle-core.js (SANA_BATTLE_CORE.live); this file only connects, times and sends.
   The Worker (classes.mjs) checks who connects and calls, on https://battle/…:
     GET  /status                        {phase | null}: is a battle on (for the students' banner)
     POST /ticket {code, id, name}       a one-time ticket for a class member (60 s); 404 no lobby, 403 kicked, 409 full
     GET  /connect?code=&host=1          the class's teacher (already checked)        → WebSocket
     GET  /connect?code=&ticket=         a student with a ticket                      → WebSocket
   Messages: host {t:'start', questions} {t:'next'} {t:'kick', id} {t:'end'}; player {t:'answer', k, choice}; 'ping' → 'pong'.
   Each socket gets its own view after a change (live.view: the right answer only from the reveal on).
   A finished round is kept for the teacher in KV battle:<CODE> (last 20). An hour without activity, or «end», clears it all. */
import '../battle-core.js';
import {json, fail, hex} from './accounts.mjs';

const L = globalThis.SANA_BATTLE_CORE.live;
const HOUR = 3600e3, TICKET_MS = 60e3, MAX_MESSAGE = 4096, HISTORY = 20;
const CODE = /^[A-HJ-NP-Z2-9]{6}$/, TICKET = /^[a-f0-9]{64}$/, ID = /^[a-f0-9]{16}$/;

export class ClassBattle {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.queue = Promise.resolve();
    this.now = () => Date.now();
    if (globalThis.WebSocketRequestResponsePair && ctx.setWebSocketAutoResponse) ctx.setWebSocketAutoResponse(new globalThis.WebSocketRequestResponsePair('ping', 'pong'));
  }
  /* one thing at a time: read the game, change it, write it back */
  run(fn) {
    const r = this.queue.then(fn);
    this.queue = r.catch(() => {});
    return r;
  }
  load() { return this.ctx.storage.get('state'); }
  async save(s) {
    await this.ctx.storage.put('state', s);
    await this.ctx.storage.setAlarm(s.phase === 'question' ? s.deadline + L.GRACE : s.active + HOUR);
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/status') return json({phase: (await this.load())?.phase || null});
    if (url.pathname === '/ticket' && request.method === 'POST') return this.run(() => this.ticket(request));
    if (url.pathname === '/connect') {
      if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return fail('upgrade_required', 426);
      let client;
      const r = await this.enter(Object.fromEntries(url.searchParams), () => { const pair = new WebSocketPair(); client = pair[0]; return pair[1]; });
      return r.ws ? new Response(null, {status: 101, webSocket: client}) : fail(r.error, r.status);
    }
    return fail('not_found', 404);
  }

  async ticket(request) {
    const {code, id, name} = await request.json();
    if (!CODE.test(code || '') || !ID.test(id || '') || typeof name !== 'string') return fail('invalid_request', 400);
    const s = await this.load();
    if (!s) return fail('no_battle', 404);
    if (s.kicked.includes(id)) return fail('kicked', 403);
    if (s.players.length >= L.MAX_PLAYERS && !s.players.some(p => p.id === id)) return fail('full', 409);
    const ticket = hex(crypto.getRandomValues(new Uint8Array(32)));
    await this.ctx.storage.put('ticket:' + ticket, {id, name: name.slice(0, 40), exp: this.now() + TICKET_MS});
    return json({ticket});
  }

  /* checks a connection and, when it may come in, makes its socket (makeSocket) and greets it */
  enter(params, makeSocket) {
    return this.run(async () => {
      const now = this.now();
      if (!CODE.test(params.code || '')) return {error: 'invalid_request', status: 400};
      let s = await this.load(), who;
      if (params.host === '1') {
        s ||= L.create(params.code);
        who = {role: 'host'};
      } else {
        if (!TICKET.test(params.ticket || '')) return {error: 'bad_ticket', status: 403};
        const rec = await this.ctx.storage.get('ticket:' + params.ticket);
        await this.ctx.storage.delete('ticket:' + params.ticket);
        if (!rec || rec.exp < now) return {error: 'bad_ticket', status: 403};
        if (!s) return {error: 'no_battle', status: 404};
        const joined = L.join(s, {id: rec.id, name: rec.name});
        if (joined !== 'ok') return {error: joined, status: joined === 'kicked' ? 403 : 409};
        for (const old of this.ctx.getWebSockets('p:' + rec.id)) { try { old.close(4002, 'replaced'); } catch {} }
        who = {role: 'player', id: rec.id};
      }
      s.active = now;
      await this.save(s);
      const ws = makeSocket();
      this.ctx.acceptWebSocket(ws, who.role === 'host' ? ['host'] : ['player', 'p:' + who.id]);
      ws.serializeAttachment(who);
      this.broadcast(s);
      return {ws};
    });
  }

  send(ws, s, now = this.now()) {
    try { ws.send(JSON.stringify(L.view(s, ws.deserializeAttachment() || {role: 'player'}, now))); } catch {}
  }
  broadcast(s, sockets = this.ctx.getWebSockets()) {
    const now = this.now();
    for (const ws of sockets) this.send(ws, s, now);
  }

  webSocketMessage(ws, text) {
    return this.run(async () => {
      if (typeof text !== 'string' || text.length > MAX_MESSAGE) return;
      let msg;
      try { msg = JSON.parse(text); } catch { return; }
      if (!msg || typeof msg !== 'object') return;
      const who = ws.deserializeAttachment(), s = await this.load(), now = this.now();
      if (!who || !s) return;
      s.active = now;
      if (who.role === 'player') {
        if (msg.t !== 'answer') return;
        if (L.answer(s, who.id, {k: msg.k, choice: msg.choice}, now) !== 'ok') { this.send(ws, s, now); return; }
        if (L.allAnswered(s)) { L.reveal(s); await this.save(s); this.broadcast(s); return; }
        await this.save(s);
        this.broadcast(s, [...this.ctx.getWebSockets('host'), ws]);
        return;
      }
      if (msg.t === 'end') return this.finish();
      if (msg.t === 'start') {
        if (!L.start(s, msg.questions, now)) { try { ws.send(JSON.stringify({type: 'error', error: 'invalid'})); } catch {} return; }
      } else if (msg.t === 'next') {
        if (s.phase === 'question') L.reveal(s); else L.next(s, now);
      } else if (msg.t === 'kick' && typeof msg.id === 'string') {
        L.kick(s, msg.id);
        for (const p of this.ctx.getWebSockets('p:' + msg.id)) { try { p.send(JSON.stringify({type: 'kicked'})); p.close(4001, 'kicked'); } catch {} }
      } else return;
      await this.keep(s, now);
      await this.save(s);
      this.broadcast(s);
    });
  }

  /* a finished round goes to the teacher's history, once */
  async keep(s, now) {
    if (s.phase !== 'final' || s.kept === s.round || !this.env.ACCOUNTS) return;
    s.kept = s.round;
    const list = await this.env.ACCOUNTS.get('battle:' + s.code, 'json') || [];
    const rows = L.table(s).map(({name, score, right, place}) => ({name, score, right, place}));
    list.push({id: hex(crypto.getRandomValues(new Uint8Array(8))), t: now, total: s.questions.length, players: s.players.length, rows, hardest: L.hardest(s)});
    await this.env.ACCOUNTS.put('battle:' + s.code, JSON.stringify(list.slice(-HISTORY)));
  }

  async finish() {
    for (const ws of this.ctx.getWebSockets()) { try { ws.send(JSON.stringify({type: 'ended'})); ws.close(1000, 'ended'); } catch {} }
    await this.ctx.storage.deleteAll();
    await this.ctx.storage.deleteAlarm();
  }

  alarm() {
    return this.run(async () => {
      const s = await this.load(), now = this.now();
      if (!s) return;
      if (now >= s.active + HOUR) return this.finish();
      if (s.phase === 'question' && now >= s.deadline + L.GRACE) {
        L.reveal(s);
        await this.save(s);
        this.broadcast(s);
        return;
      }
      await this.save(s);
    });
  }

  webSocketClose(ws) { try { ws.close(1000, 'bye'); } catch {} }
  webSocketError(ws) { try { ws.close(1011, 'error'); } catch {} }
}

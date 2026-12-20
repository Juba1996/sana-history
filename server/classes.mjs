/* Classes: a teacher (signed in with Google) creates a class and gets a short code; students join with the code
   and a display name (no Google account needed), and their UNT mock-test results go to the teacher.
   KV layout (ACCOUNTS namespace):
     class:<CODE>          {code, name, owner, ownerName, created}
     teacher:<sub>         [CODE, ...]
     member:<CODE>:<id>    {id, name, token (SHA-256 hex), joined, results: [...], homework: {<hw id>: {first, t, score, total, wrong, lessons}}}
     hw:<CODE>             [{id, lessons, questions, due, created}, ...] — homework set by the teacher, newest last;
                           with the teacher's own questions also {custom: [{q, options, answer, explain}], lang}, questions = t1…tN
     battle:<CODE>         [{id, t, total, players, rows, hardest}, ...] — finished live battles (server/battle-live.mjs), last 20
     daybattle:<CODE>      [{id, questions: [{id, order}], due, created}, ...] — «Күн сайысы» battles, newest last;
                           a student's answers are scored here (battle-core.js) and kept in member.battles[<id>]
   A student can only write to their own record, so concurrent submissions never overwrite each other. */
import {json, fail, enabled, sameOrigin, hex, readJson, currentUser} from './accounts.mjs';
import {lessonIds} from './course-ids.mjs';
import {isTeacher} from './users.mjs';
import '../coin-rules.js';
import '../battle-core.js';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE = /^[A-HJ-NP-Z2-9]{6}$/;
const ID = /^[a-f0-9]{16}$/;
const TOKEN = /^[a-f0-9]{64}$/;
const ERAS = new Set(['ancient', 'medieval', 'khanate', 'colonial', 'soviet', 'independent']);
const MAX_CLASSES = 20, MAX_MEMBERS = 80, MAX_RESULTS = 40, MAX_HOMEWORK = 30, MAX_BATTLES = 30;
const QUESTION = /^(ancient|medieval|khanate|colonial|soviet|independent)-\d{1,3}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const LESSONS = new Set(lessonIds);
const dayKey = now => globalThis.SANA_COIN_RULES.dayKey(now);
const unique = list => new Set(list).size === list.length;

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

/* The teacher's own questions (made by the AI helper, then checked and fixed): 5–10, each with four different options.
   Text is folded to one line; it is always shown escaped. */
const cleanText = (value, max) => {
  if (typeof value !== 'string') return null;
  const text = value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length <= max ? text : null;
};
function cleanCustom(list) {
  if (!Array.isArray(list) || list.length < 5 || list.length > 10) return null;
  const out = [];
  for (const x of list) {
    if (!x || typeof x !== 'object' || Array.isArray(x) || !Array.isArray(x.options) || x.options.length !== 4 || !int(x.answer, 0, 3)) return null;
    const q = cleanText(x.q, 400), options = x.options.map(o => cleanText(o, 200)), explain = cleanText(x.explain ?? '', 600);
    if (!q || options.some(o => !o) || !unique(options) || explain === null) return null;
    out.push({q, options, answer: x.answer, explain});
  }
  return out;
}

/* Homework from the teacher: 1–3 lessons and either 5–20 ЕНТ questions or 5–10 of the teacher's own questions (custom, in
   kk or ru), due today … +60 days (Kazakhstan time). */
export function cleanHomework(body, now = Date.now()) {
  const {lessons, due} = body || {};
  let {questions} = body || {}, custom = null;
  if (!Array.isArray(lessons) || lessons.length < 1 || lessons.length > 3 || !unique(lessons) || !lessons.every(id => typeof id === 'string' && LESSONS.has(id))) return null;
  if (body.custom !== undefined) {
    if (questions !== undefined || !['kk', 'ru'].includes(body.lang) || !(custom = cleanCustom(body.custom))) return null;
    questions = custom.map((_, i) => 't' + (i + 1));
  } else if (!Array.isArray(questions) || questions.length < 5 || questions.length > 20 || !unique(questions) || !questions.every(id => typeof id === 'string' && QUESTION.test(id))) return null;
  const t = typeof due === 'string' && DAY.test(due) ? Date.parse(due + 'T00:00:00Z') : NaN;
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== due) return null;
  if (due < dayKey(now) || due > dayKey(now + 60 * 86400e3)) return null;
  return {id: hex(crypto.getRandomValues(new Uint8Array(8))), lessons: [...lessons], questions: [...questions], ...(custom ? {custom, lang: body.lang} : {}), due, created: now};
}
export function cleanHomeworkResult(r, hw) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  const total = hw.questions.length;
  if (r.total !== total || !int(r.score, 0, total)) return null;
  const wrong = Array.isArray(r.wrong) ? r.wrong : [], lessons = Array.isArray(r.lessons) ? r.lessons : [];
  if (!unique(wrong) || wrong.length > total - r.score || !wrong.every(id => hw.questions.includes(id))) return null;
  if (!unique(lessons) || !lessons.every(id => hw.lessons.includes(id))) return null;
  return {score: r.score, total, wrong: [...wrong], lessons: [...lessons]};
}
const homeworkOf = async (env, code) => await env.ACCOUNTS.get('hw:' + code, 'json') || [];

/* «Күн сайысы»: 5, 10 or 15 distinct UNT questions, each with an order of its four options; due today or tomorrow */
export function cleanDayBattle(body, now = Date.now()) {
  const {questions, due} = body || {};
  if (!globalThis.SANA_BATTLE_CORE.validQuestions(questions)) return null;
  if (due !== dayKey(now) && due !== dayKey(now + 86400e3)) return null;
  return {id: hex(crypto.getRandomValues(new Uint8Array(8))), questions: questions.map(q => ({id: q.id, order: [...q.order]})), due, created: now};
}
const battlesOf = async (env, code) => await env.ACCOUNTS.get('daybattle:' + code, 'json') || [];
/* «Тірі сайыс» (server/battle-live.mjs): one Durable Object per class */
const battle = (env, code) => env.BATTLES.get(env.BATTLES.idFromName(code));
async function liveNow(env, code) {
  if (!env.BATTLES) return false;
  try { return Boolean((await (await battle(env, code).fetch(new Request('https://battle/status'))).json()).phase); } catch { return false; }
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
const publicMember = m => ({id: m.id, name: m.name, joined: m.joined, results: m.results || [], homework: m.homework || {}, battles: m.battles || {}});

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

    /* «Тірі сайыс»: a socket to the class's live battle. A browser sends its Origin with a socket, and the teacher's cookie
       would go with any site's socket, so only the site itself may open one. A ticket makes a student; no ticket, the teacher. */
    if (action === 'battle' && parts[4] === 'live' && !parts[5] && request.method === 'GET') {
      if (!env.BATTLES) return fail('not_configured', 503);
      if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return fail('upgrade_required', 426);
      if (!sameOrigin(request)) return fail('forbidden', 403);
      const ticket = url.searchParams.get('ticket');
      let params;
      if (ticket !== null) {
        if (!TOKEN.test(ticket)) return fail('invalid_request', 400);
        params = {code, ticket};
      } else {
        const user = await currentUser(request, env);
        if (!user) return fail('signed_out', 401);
        if (cls.owner !== user.sub) return fail('not_found', 404);
        params = {code, host: '1'};
      }
      return battle(env, code).fetch(new Request('https://battle/connect?' + new URLSearchParams(params), {headers: {upgrade: 'websocket'}}));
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
    const studentHomework = action === 'homework' && parts[5] === 'result' && request.method === 'POST';
    const studentTicket = action === 'battle' && parts[4] === 'ticket' && !parts[5] && request.method === 'POST';
    const studentBattle = action === 'daybattle' && ID.test(parts[4] || '') && (parts[5] === 'answers' || parts[5] === 'table') && request.method === 'POST';
    if ((action === 'result' || action === 'leave' || action === 'me' || studentHomework || studentBattle || studentTicket) && request.method === 'POST') {
      const body = await readJson(request, 8192);
      if (!ID.test(body.studentId || '') || !TOKEN.test(body.token || '')) return fail('invalid_request', 400);
      const key = `member:${code}:${body.studentId}`;
      const member = await env.ACCOUNTS.get(key, 'json');
      if (!member || member.token !== await sha(body.token)) return fail('not_member', 403);
      if (action === 'me') return json({class: {code, name: cls.name, teacher: cls.ownerName}, name: member.name, results: (member.results || []).length,
        homework: await homeworkOf(env, code), mine: member.homework || {}, daybattles: await battlesOf(env, code), battles: member.battles || {}, live: await liveNow(env, code)});
      if (studentTicket) {
        if (!env.BATTLES) return fail('not_configured', 503);
        return battle(env, code).fetch(new Request('https://battle/ticket', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({code, id: member.id, name: member.name})}));
      }
      if (studentBattle) {
        const battle = (await battlesOf(env, code)).find(b => b.id === parts[4]);
        if (!battle) return fail('not_found', 404);
        if (parts[5] === 'table') {
          const rows = (await listMembers(env, code)).filter(m => m.battles?.[battle.id])
            .map(m => ({name: m.name, score: m.battles[battle.id].score, total: m.battles[battle.id].total, sec: m.battles[battle.id].sec, me: m.id === member.id}));
          return json({rows: globalThis.SANA_BATTLE_CORE.rank(rows)});
        }
        if (member.battles?.[battle.id]) return fail('already_played', 409);
        if (battle.due < dayKey(Date.now())) return fail('too_late', 410);
        const scored = globalThis.SANA_BATTLE_CORE.score(battle.questions, body.answers);
        if (!scored) return fail('invalid_request', 400);
        member.battles = {...(member.battles || {}), [battle.id]: {...scored, t: Date.now()}};
        await env.ACCOUNTS.put(key, JSON.stringify(member));
        return json({result: scored});
      }
      if (studentHomework) {
        const hw = (await homeworkOf(env, code)).find(h => h.id === parts[4]);
        if (!hw) return fail('not_found', 404);
        const clean = cleanHomeworkResult(body.result, hw);
        if (!clean) return fail('invalid_request', 400);
        const now = Date.now(), before = (member.homework || {})[hw.id];
        member.homework = {...(member.homework || {}), [hw.id]: {first: before?.first || now, t: now, ...clean}};
        await env.ACCOUNTS.put(key, JSON.stringify(member));
        return json({ok: true});
      }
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
      return json({class: {code, name: cls.name, created: cls.created}, students: members.map(publicMember).sort((a, b) => a.name.localeCompare(b.name)),
        homework: (await homeworkOf(env, code)).slice().reverse(), daybattles: (await battlesOf(env, code)).slice().reverse(),
        livebattles: (await env.ACCOUNTS.get('battle:' + code, 'json') || []).slice().reverse()});
    }
    if (action === 'daybattle' && !parts[4] && request.method === 'POST') {
      const battle = cleanDayBattle(await readJson(request, 4096));
      if (!battle) return fail('invalid_request', 400);
      const list = await battlesOf(env, code);
      if (list.length >= MAX_BATTLES) return fail('too_many_battles', 409);
      await env.ACCOUNTS.put('daybattle:' + code, JSON.stringify([...list, battle]));
      return json({daybattle: battle}, 201);
    }
    if (action === 'daybattle' && ID.test(parts[4] || '') && !parts[5] && request.method === 'DELETE') {
      const list = await battlesOf(env, code);
      await env.ACCOUNTS.put('daybattle:' + code, JSON.stringify(list.filter(b => b.id !== parts[4])));
      return json({ok: true});
    }
    if (action === 'homework' && !parts[4] && request.method === 'POST') {
      const body = await readJson(request, 24576);
      /* the teacher's own text goes to children only from a teacher the admin has checked */
      if (body?.custom !== undefined && !await isTeacher(env, user.sub)) return fail('not_teacher', 403);
      const hw = cleanHomework(body);
      if (!hw) return fail('invalid_request', 400);
      const list = await homeworkOf(env, code);
      if (list.length >= MAX_HOMEWORK) return fail('too_many_homework', 409);
      await env.ACCOUNTS.put('hw:' + code, JSON.stringify([...list, hw]));
      return json({homework: hw}, 201);
    }
    if (action === 'homework' && ID.test(parts[4] || '') && !parts[5] && request.method === 'DELETE') {
      const list = await homeworkOf(env, code);
      await env.ACCOUNTS.put('hw:' + code, JSON.stringify(list.filter(h => h.id !== parts[4])));
      return json({ok: true});
    }
    if (action === 'student' && request.method === 'DELETE' && ID.test(parts[4] || '')) {
      await env.ACCOUNTS.delete(`member:${code}:${parts[4]}`);
      return json({ok: true});
    }
    if (!action && request.method === 'DELETE') {
      const members = await listMembers(env, code);
      await Promise.all(members.map(m => env.ACCOUNTS.delete(`member:${code}:${m.id}`)));
      await env.ACCOUNTS.delete('class:' + code);
      await env.ACCOUNTS.delete('hw:' + code);
      await env.ACCOUNTS.delete('daybattle:' + code);
      await env.ACCOUNTS.delete('battle:' + code);
      const codes = await env.ACCOUNTS.get('teacher:' + user.sub, 'json') || [];
      await env.ACCOUNTS.put('teacher:' + user.sub, JSON.stringify(codes.filter(c => c !== code)));
      return json({ok: true});
    }
    return fail('method_not_allowed', 405);
  } catch (error) {
    return fail(error.status ? error.message : 'unavailable', error.status || 503);
  }
}

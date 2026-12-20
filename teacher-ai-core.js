'use strict';
/* Teacher coins and the AI helpers' rules: one file for the server (server/teacher-ai.mjs) and the teacher's page.
   A checked teacher has 200 coins each week (from Monday, Kazakhstan time); unused coins do not pile up. A request is paid
   once by its id and given back if the AI fails. What the AI writes is accepted only in the expected shape, as plain text. */
(() => {
  const TOOLS = Object.freeze({plan: 20, simple: 10, quiz: 15});
  const WEEKLY = 200, LANGS = Object.freeze(['kk', 'ru']), KEEP = 50, MAX = 1200;
  const KZ = 5 * 3600e3, DAY = 86400e3, ID = /^[\w-]{8,64}$/;

  /* Monday of the week, as YYYY-MM-DD in Kazakhstan */
  function weekKey(now) {
    const local = new Date(now + KZ);
    const back = (local.getUTCDay() + 6) % 7;
    return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - back * DAY).toISOString().slice(0, 10);
  }
  function current(wallet, now) {
    const week = weekKey(now), w = wallet && typeof wallet === 'object' ? wallet : {};
    const done = Array.isArray(w.done) ? w.done.filter(id => typeof id === 'string') : [];
    if (w.week !== week || typeof w.balance !== 'number') return {week, balance: WEEKLY, done};
    return {week, balance: Math.max(0, Math.min(WEEKLY, w.balance)), done};
  }
  const valid = ({tool, id} = {}) => Object.hasOwn(TOOLS, tool) && typeof id === 'string' && ID.test(id);
  function spend(wallet, req, now) {
    if (!valid(req)) return {ok: false, error: 'invalid_request'};
    const w = current(wallet, now);
    if (w.done.includes(req.id)) return {ok: false, error: 'duplicate'};
    if (w.balance < TOOLS[req.tool]) return {ok: false, error: 'not_enough'};
    return {ok: true, wallet: {...w, balance: w.balance - TOOLS[req.tool], done: [...w.done, req.id].slice(-KEEP)}};
  }
  function refund(wallet, req, now) {
    if (!valid(req)) return {ok: false, error: 'invalid_request'};
    const w = current(wallet, now);
    if (!w.done.includes(req.id)) return {ok: false, error: 'unknown_request'};
    return {ok: true, wallet: {...w, balance: Math.min(WEEKLY, w.balance + TOOLS[req.tool]), done: w.done.filter(id => id !== req.id)}};
  }

  /* the JSON object inside what the AI wrote (it may wrap it in a code fence or add a sentence around it) */
  function parse(text) {
    if (typeof text !== 'string') return null;
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    try { const o = JSON.parse(text.slice(a, b + 1)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; }
  }
  const str = v => typeof v === 'string' && v.trim() && v.length <= MAX ? v.trim() : null;
  function list(v, min, max, each) {
    if (!Array.isArray(v) || v.length < min || v.length > max) return null;
    const out = v.map(each);
    return out.every(x => x !== null) ? out : null;
  }
  const whole = o => Object.values(o).every(v => v !== null) ? o : null;
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  const clean = Object.freeze({
    plan(o) {
      if (!obj(o)) return null;
      return whole({
        goals: list(o.goals, 1, 6, str), criteria: list(o.criteria, 1, 8, str),
        stages: list(o.stages, 3, 8, s => obj(s) && Number.isInteger(s.minutes) && s.minutes >= 1 && s.minutes <= 45
          ? whole({name: str(s.name), minutes: s.minutes, teacher: str(s.teacher), students: str(s.students)}) : null),
        questions: list(o.questions, 2, 10, str), homework: str(o.homework)
      });
    },
    simple(o) {
      if (!obj(o)) return null;
      return whole({title: str(o.title), paragraphs: list(o.paragraphs, 2, 12, str),
        words: list(o.words === undefined ? [] : o.words, 0, 12, w => obj(w) ? whole({word: str(w.word), meaning: str(w.meaning)}) : null)});
    },
    quiz(o) {
      if (!obj(o)) return null;
      return whole({questions: list(o.questions, 10, 10, q => obj(q) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3
        ? whole({q: str(q.q), options: list(q.options, 4, 4, str), answer: q.answer, explain: str(q.explain)}) : null)});
    }
  });

  globalThis.SANA_TEACHER_AI = Object.freeze({TOOLS, WEEKLY, LANGS, weekKey, current, spend, refund, parse, clean});
})();

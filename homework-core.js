'use strict';
/* Daily homework: one new lesson and five review questions, the student's own mistakes first.
   Pure functions, shared by the page (homework.js) and the tests. */
(() => {
  const SIZE = 5;
  /* course units → eras of the ЕНТ bank */
  const UNIT_ERA = Object.freeze({ancient: 'ancient', turkic: 'medieval', medieval: 'medieval', 'khanate-era': 'khanate',
    imperial: 'colonial', modern: 'soviet', republic: 'independent'});
  const LESSON_KEY = /^lesson:([\w-]+):(main|practice)$/;
  const TERM_KEY = /^term:([\w-]+):(\d{1,2})$/; // a term not known on a fact card (lesson-formats.js)

  /* the same day always gives the same order */
  function seeded(text) {
    let h = 2166136261;
    for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => {
      h = (h + 0x6D2B79F5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const choice = q => !!q && Array.isArray(q.options) && q.options.length > 1 && Number.isInteger(q.correct) && !q.type;

  function build({day, nextLessonId, lessonLocked, completed = [], unitOfLesson, lessonMistakes = [], entMistakes = [], lessons, entQuestions = [], termReady = () => false}) {
    const items = [];
    const bank = new Map(entQuestions.map(q => [q.id, q]));
    for (const key of lessonMistakes) {
      if (items.length >= SIZE) break;
      const t = TERM_KEY.exec(key);
      if (t) { if (lessons.has(t[1]) && termReady(key)) items.push({key, kind: 'term', ref: t[1], n: +t[2]}); continue; }
      const m = LESSON_KEY.exec(key), lesson = m && lessons.get(m[1]);
      if (!lesson || !choice(m[2] === 'main' ? lesson : lesson.practice)) continue;
      items.push({key, kind: 'lesson', ref: m[1], which: m[2]});
    }
    for (const id of entMistakes) {
      if (items.length >= SIZE) break;
      if (bank.has(id) && !items.some(i => i.key === 'ent:' + id)) items.push({key: 'ent:' + id, kind: 'ent', ref: id});
    }
    const eras = new Set(completed.map(id => UNIT_ERA[unitOfLesson(id)]).filter(Boolean));
    if (!eras.size) eras.add('ancient');
    const taken = new Set(items.map(i => i.key));
    const pool = shuffle(entQuestions.filter(q => eras.has(q.era) && !taken.has('ent:' + q.id)), seeded('homework:' + day));
    for (const q of pool) {
      if (items.length >= SIZE) break;
      items.push({key: 'ent:' + q.id, kind: 'ent', ref: q.id});
    }
    return {day, lesson: lessonLocked ? null : nextLessonId || null, items, answers: {}, paid: false};
  }

  function status(hw, completed = []) {
    const lessonDone = !hw.lesson || completed.includes(hw.lesson);
    const questionsDone = hw.items.every(i => !!hw.answers && Object.prototype.hasOwnProperty.call(hw.answers, i.key));
    return {lessonDone, questionsDone, done: lessonDone && questionsDone};
  }

  /* ---- homework from the teacher ---- */
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  function pickQuestions({lessons, count, unitOfLesson, entQuestions, rand}) {
    const eras = new Set(lessons.map(id => UNIT_ERA[unitOfLesson(id)]).filter(Boolean));
    const pool = entQuestions.filter(q => !eras.size || eras.has(q.era));
    return shuffle(pool, rand).slice(0, count).map(q => q.id);
  }
  /* ЕНТ questions are answered under «ent:<id>»; the teacher's own questions (hw.custom, ids t1…tN) under «ai:<id>» */
  const keyOf = (hw, id) => (Array.isArray(hw.custom) ? 'ai:' : 'ent:') + id;
  const teacherItems = hw => hw.questions.map((id, i) => Array.isArray(hw.custom)
    ? {key: keyOf(hw, id), kind: 'custom', ref: id, q: hw.custom[i]} : {key: keyOf(hw, id), kind: 'ent', ref: id});
  function teacherStatus(hw, answers = {}, completed = []) {
    const lessonsDone = hw.lessons.every(id => completed.includes(id));
    const questionsDone = hw.questions.every(id => has(answers, keyOf(hw, id)));
    const score = hw.questions.filter(id => answers[keyOf(hw, id)] === true).length;
    const wrong = hw.questions.filter(id => answers[keyOf(hw, id)] === false);
    return {lessonsDone, questionsDone, done: lessonsDone && questionsDone, score, wrong};
  }
  /* the last moment of the due day in Kazakhstan (UTC+5) */
  const dueEnd = due => Date.parse(due + 'T00:00:00Z') + 86400e3 - 5 * 3600e3;
  function report(hw, students) {
    const end = dueEnd(hw.due), missed = {};
    const rows = students.map(s => {
      const r = s.homework?.[hw.id];
      if (!r) return {id: s.id, name: s.name, state: 'none', score: null, total: hw.questions.length, late: false};
      (r.wrong || []).forEach(id => { missed[id] = (missed[id] || 0) + 1; });
      const state = hw.lessons.every(id => (r.lessons || []).includes(id)) ? 'done' : 'questions';
      return {id: s.id, name: s.name, state, score: r.score, total: r.total, late: r.first > end};
    });
    return {rows, done: rows.filter(r => r.state === 'done').length,
      missed: Object.entries(missed).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => ({id, n}))};
  }

  /* «25 желтоқсан»: browsers do not know Kazakh month names, so they are written here */
  const MONTHS = {
    kk: ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'],
    ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']};
  const dayText = (day, lang = 'kk') => `${Number(day.slice(8, 10))} ${(MONTHS[lang] || MONTHS.kk)[Number(day.slice(5, 7)) - 1]}`;

  globalThis.SANA_HOMEWORK_CORE = Object.freeze({UNIT_ERA, SIZE, build, status, seeded, shuffle, pickQuestions, keyOf, teacherItems, teacherStatus, dueEnd, report, dayText});
})();

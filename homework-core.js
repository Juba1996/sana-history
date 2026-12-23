'use strict';
/* The plan for the day: a lesson, the student's own mistakes, then ЕНТ questions or a short review, by the student's goal
   (docs/superpowers/specs/2026-12-23-day-plan-design.md, 2026-12-23-plan-by-goal-design.md).
   Pure functions, shared by the page (homework.js) and the tests. */
(() => {
  const SIZE = 5, REVIEW = 3;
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

  /* ent: the student's goal is the ЕНТ. plan: today of the personal ЕНТ plan (ent-plan.js), null without one. check: a chapter whose lessons are all done */
  const sourceOf = plan => !plan ? '' : plan.kind === 'study' ? 'study:' + plan.era : plan.kind;
  function build({day, nextLessonId, lessonLocked, check = null, plan = null, ent: exam = true, completed = [], unitOfLesson, lessonMistakes = [], entMistakes = [], lessons, entQuestions = [], termReady = () => false}) {
    const study = plan?.kind === 'study' ? plan : null, bank = new Map(entQuestions.map(q => [q.id, q]));
    const ent = (id, step) => ({key: 'ent:' + id, kind: 'ent', ref: id, step});
    const fix = [], planned = new Set(study?.qs || []);
    for (const key of lessonMistakes) {
      if (fix.length >= SIZE) break;
      const t = TERM_KEY.exec(key);
      if (t) { if (lessons.has(t[1]) && termReady(key)) fix.push({key, kind: 'term', ref: t[1], n: +t[2], step: 'fix'}); continue; }
      const m = LESSON_KEY.exec(key), lesson = m && lessons.get(m[1]);
      if (!lesson || !choice(m[2] === 'main' ? lesson : lesson.practice)) continue;
      fix.push({key, kind: 'lesson', ref: m[1], which: m[2], step: 'fix'});
    }
    if (exam || plan) for (const id of entMistakes) if (fix.length < SIZE && bank.has(id) && !planned.has(id)) fix.push(ent(id, 'fix'));
    let own = [];
    if (study) own = study.qs.filter(id => bank.has(id));
    else if (!plan && exam) {
      const eras = new Set(completed.map(id => UNIT_ERA[unitOfLesson(id)]).filter(Boolean));
      if (!eras.size) eras.add('ancient');
      const taken = new Set(fix.map(i => i.key)), missed = new Set(entMistakes), about = aboutLessons(completed);
      own = shuffle(entQuestions.filter(q => eras.has(q.era) && !taken.has('ent:' + q.id)), seeded('homework:' + day))
        .sort((a, b) => missed.has(a.id) - missed.has(b.id) || about(b) - about(a)).map(q => q.id).slice(0, SIZE);
    }
    const lesson = study ? study.lesson || null : plan || lessonLocked ? null : nextLessonId || null;
    /* what is remembered from finished lessons: one question of a lesson */
    const review = [];
    if (!plan && !exam) {
      const rand = seeded('review:' + day), taken = new Set(fix.map(i => i.key));
      for (const id of shuffle(completed, rand)) {
        if (review.length >= REVIEW) break;
        const l = id !== lesson && lessons.get(id);
        const which = l && shuffle(['main', 'practice'], rand).find(w => choice(w === 'main' ? l : l.practice) && !taken.has(`lesson:${id}:${w}`));
        if (which) review.push({key: `lesson:${id}:${which}`, kind: 'lesson', ref: id, which, step: 'review'});
      }
    }
    return {day, src: sourceOf(plan), lesson, items: [...fix, ...review, ...own.map(id => ent(id, 'ent')), ...(study?.ds || []).map(id => ({key: 'date:' + id, kind: 'date', ref: id, step: 'dates'}))],
      answers: {}, paid: false, ...(!plan && !exam ? {review: true} : {}), ...(check && !plan ? {check} : {}), ...(plan && !study ? {mock: true} : {}),
      ...(study?.deep ? {deep: true} : {}), ...(study && completed.includes(lesson) ? {again: true} : {})};
  }

  const stepOf = item => item.step || (item.kind === 'ent' ? 'ent' : 'fix'); // items of the older version have no step
  /* what is in the plan and what is done: [{id, done}] in order, question steps also {n, right, total} */
  function steps(hw, {completed = [], passed = [], locked = false, teacherDone = false, mockDone = false} = {}) {
    const out = [];
    if (hw.teacher) out.push({id: 'teacher', done: teacherDone});
    else if (hw.lesson && !locked) out.push({id: 'lesson', done: hw.again ? !!hw.read : completed.includes(hw.lesson)});
    else if (hw.check) out.push({id: 'check', done: passed.includes(hw.check)});
    for (const id of ['fix', 'review', 'ent', 'dates']) {
      const items = hw.items.filter(i => stepOf(i) === id), n = items.filter(i => has(hw.answers, i.key)).length;
      if (items.length) out.push({id, done: n === items.length, n, right: items.filter(i => hw.answers?.[i.key] === true).length, total: items.length});
    }
    if (hw.mock) out.push({id: 'mock', done: mockDone});
    return out;
  }

  /* ---- homework from the teacher ---- */
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  /* questions written for these lessons (q.link) come first, the rest from the same eras */
  const aboutLessons = ids => { const links = new Set(ids.map(id => '#lesson/' + id)); return q => links.has(q.link); };
  function pickQuestions({lessons, count, unitOfLesson, entQuestions, rand}) {
    const eras = new Set(lessons.map(id => UNIT_ERA[unitOfLesson(id)]).filter(Boolean));
    const about = aboutLessons(lessons), pool = entQuestions.filter(q => about(q) || !eras.size || eras.has(q.era));
    return shuffle(pool, rand).sort((a, b) => about(b) - about(a)).slice(0, count).map(q => q.id);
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

  globalThis.SANA_HOMEWORK_CORE = Object.freeze({UNIT_ERA, SIZE, build, steps, stepOf, sourceOf, seeded, shuffle, pickQuestions, keyOf, teacherItems, teacherStatus, dueEnd, report, dayText});
})();

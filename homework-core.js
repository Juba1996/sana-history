'use strict';
/* Daily homework: one new lesson and five review questions, the student's own mistakes first.
   Pure functions, shared by the page (homework.js) and the tests. */
(() => {
  const SIZE = 5;
  /* course units → eras of the ЕНТ bank */
  const UNIT_ERA = Object.freeze({ancient: 'ancient', turkic: 'medieval', medieval: 'medieval', 'khanate-era': 'khanate',
    imperial: 'colonial', modern: 'soviet', republic: 'independent'});
  const LESSON_KEY = /^lesson:([\w-]+):(main|practice)$/;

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

  function build({day, nextLessonId, lessonLocked, completed = [], unitOfLesson, lessonMistakes = [], entMistakes = [], lessons, entQuestions = []}) {
    const items = [];
    const bank = new Map(entQuestions.map(q => [q.id, q]));
    for (const key of lessonMistakes) {
      if (items.length >= SIZE) break;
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

  globalThis.SANA_HOMEWORK_CORE = Object.freeze({UNIT_ERA, SIZE, build, status, seeded, shuffle});
})();

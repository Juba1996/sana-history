'use strict';
/* The level check: which questions and how many right answers pass (docs/superpowers/specs/2026-12-23-honest-check-design.md).
   Pure functions, shared by the page (check.js) and the tests. Needs homework-core.js (seeded, shuffle). */
(() => {
  const MAX = 10, PASS = 0.7, KINDS = ['practice', 'main', 'activity'];
  const H = () => globalThis.SANA_HOMEWORK_CORE;
  const choice = q => !!q && Array.isArray(q.options) && q.options.length > 1 && Number.isInteger(q.correct) && !q.type;
  const task = (lesson, which) => which === 'main' ? (choice(lesson) ? lesson : null) : which === 'practice' ? (choice(lesson.practice) ? lesson.practice : null) : lesson.activity || null;

  /* the keys of one attempt, «<lesson>:<kind>»: the lessons take turns, so that each has its share */
  function pick(lessons, seed) {
    const rand = H().seeded('check:' + seed), piles = lessons.map(l => H().shuffle(KINDS.filter(k => task(l, k)), rand).map(k => l.id + ':' + k)), out = [];
    while (out.length < MAX && piles.some(p => p.length)) for (const pile of H().shuffle(piles, rand)) if (pile.length && out.length < MAX) out.push(pile.pop());
    return H().shuffle(out, rand);
  }
  function find(lessons, key) {
    const [id, which] = String(key).split(':'), lesson = lessons.find(l => l.id === id), q = lesson && KINDS.includes(which) ? task(lesson, which) : null;
    return q ? {key, lesson, which, q} : null;
  }
  const order = (q, seed) => H().shuffle(q.options.map((_, i) => i), H().seeded('options:' + seed));
  const need = total => Math.ceil(total * PASS - 1e-9);
  globalThis.SANA_CHECK_CORE = Object.freeze({pick, find, order, need, passed: (score, total) => score >= need(total)});
})();

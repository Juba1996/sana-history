'use strict';
/* The class battle's rules, with no network: which questions, in which order of options, how answers are scored,
   how the class table is ranked. One file for the browser, the server (server/classes.mjs) and the tests.
   A question is {id, order}: position k on the screen shows option order[k] of the UNT question; option 0 is right. */
(() => {
  const ERAS = Object.freeze(['ancient', 'medieval', 'khanate', 'colonial', 'soviet', 'independent']);
  const SECONDS = 20;

  function shuffle(list, rand) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* distinct questions from the chosen eras (all of them when none is chosen) */
  function pick({eras = [], count, bank, rand = Math.random}) {
    const want = new Set(eras.length ? eras : ERAS);
    const pool = [...new Map(bank.filter(q => want.has(q.era)).map(q => [q.id, q])).values()];
    return shuffle(pool, rand).slice(0, count).map(q => ({id: q.id, order: shuffle([0, 1, 2, 3], rand)}));
  }
  const rightAt = order => order.indexOf(0);

  /* one answer per question: choice is a screen position 0–3, or −1 for no answer; sec 0–20 */
  function score(questions, answers) {
    if (!Array.isArray(answers) || answers.length !== questions.length) return null;
    let right = 0, sec = 0;
    const wrong = [];
    for (let i = 0; i < questions.length; i++) {
      const a = answers[i];
      if (!a || !Number.isInteger(a.choice) || a.choice < -1 || a.choice > 3) return null;
      if (typeof a.sec !== 'number' || !Number.isFinite(a.sec) || a.sec < 0 || a.sec > SECONDS) return null;
      sec += a.sec;
      if (a.choice === rightAt(questions[i].order)) right++; else wrong.push(questions[i].id);
    }
    return {score: right, total: questions.length, sec: Math.round(sec * 10) / 10, wrong};
  }

  /* more right first, then less time; the same result shares a place */
  function rank(rows) {
    const out = [...rows].sort((a, b) => b.score - a.score || a.sec - b.sec || String(a.name).localeCompare(String(b.name)));
    out.forEach((r, i) => { const prev = out[i - 1]; r.place = prev && prev.score === r.score && prev.sec === r.sec ? prev.place : i + 1; });
    return out;
  }

  /* the questions fewer than half of the players got right, most wrong first */
  function hardest(questions, results) {
    if (!results.length) return [];
    return questions.map(q => ({id: q.id, wrong: results.filter(r => (r.wrong || []).includes(q.id)).length}))
      .filter(x => x.wrong * 2 > results.length).sort((a, b) => b.wrong - a.wrong);
  }

  globalThis.SANA_BATTLE_CORE = Object.freeze({ERAS, SECONDS, pick, rightAt, score, rank, hardest, shuffle});
})();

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

  const QUESTION = /^(ancient|medieval|khanate|colonial|soviet|independent)-\d{1,3}$/;
  const SIZES = [5, 10, 15];
  /* a battle's questions as the teacher's browser sent them: 5, 10 or 15 distinct UNT ids, each order a permutation of 0..3 */
  function validQuestions(qs) {
    if (!Array.isArray(qs) || !SIZES.includes(qs.length)) return false;
    const ok = q => q && typeof q === 'object' && typeof q.id === 'string' && QUESTION.test(q.id) && Array.isArray(q.order) && q.order.length === 4
      && q.order.every(Number.isInteger) && [...q.order].sort().join() === '0,1,2,3';
    return qs.every(ok) && new Set(qs.map(q => q.id)).size === qs.length;
  }

  /* ---------- the live battle: one state object, changed only by these functions (the server's Durable Object keeps it) ----------
     phases: lobby → question ⇄ reveal → final (→ question again with «one more round»).
     A player is {id, name, score, time, answers}: answers[k] = {choice, ms, points}; time = ms spent on right answers. */
  const MAX_PLAYERS = 80, MS = SECONDS * 1000, GRACE = 1000;
  const points = ms => Math.round(1000 * (1 - Math.min(Math.max(ms, 0), MS) / MS / 2));
  const live = {
    MAX_PLAYERS, GRACE, points,
    create: code => ({code, phase: 'lobby', round: 0, k: -1, questions: [], shown: 0, deadline: 0, players: [], kicked: []}),
    join(s, {id, name}) {
      if (s.kicked.includes(id)) return 'kicked';
      const p = s.players.find(x => x.id === id);
      if (p) { p.name = name; return 'ok'; }
      if (s.players.length >= MAX_PLAYERS) return 'full';
      s.players.push({id, name, score: 0, time: 0, answers: []});
      return 'ok';
    },
    start(s, questions, now) {
      if ((s.phase !== 'lobby' && s.phase !== 'final') || !validQuestions(questions)) return false;
      s.questions = questions.map(q => ({id: q.id, order: [...q.order]}));
      s.round++; s.k = 0;
      for (const p of s.players) { p.score = 0; p.time = 0; p.answers = []; }
      open(s, now);
      return true;
    },
    answer(s, id, {k, choice} = {}, now) {
      if (s.phase !== 'question') return 'closed';
      if (k !== s.k) return 'stale';
      const p = s.players.find(x => x.id === id);
      if (!p) return 'unknown';
      if (!Number.isInteger(choice) || choice < 0 || choice > 3) return 'invalid';
      if (p.answers[k]) return 'answered';
      if (now > s.deadline + GRACE) return 'late';
      const ms = Math.min(MS, Math.max(0, now - s.shown)), ok = choice === rightAt(s.questions[k].order);
      p.answers[k] = {choice, ms, points: ok ? points(ms) : 0};
      if (ok) { p.score += p.answers[k].points; p.time += ms; }
      return 'ok';
    },
    allAnswered: s => s.phase === 'question' && s.players.length > 0 && s.players.every(p => p.answers[s.k]),
    reveal(s) {
      if (s.phase !== 'question') return;
      for (const p of s.players) p.answers[s.k] ||= {choice: -1, ms: MS, points: 0};
      s.phase = 'reveal';
    },
    next(s, now) {
      if (s.phase !== 'reveal') return;
      if (s.k + 1 < s.questions.length) { s.k++; open(s, now); } else s.phase = 'final';
    },
    kick(s, id) {
      s.players = s.players.filter(p => p.id !== id);
      if (!s.kicked.includes(id)) s.kicked.push(id);
    },
    table: s => rank(s.players.map(p => ({id: p.id, name: p.name, score: p.score, right: p.answers.filter(a => a && a.points > 0).length, sec: Math.round(p.time / 100) / 10}))),
    /* the questions fewer than half of the players who saw them got right */
    hardest(s) {
      const done = s.phase === 'question' ? s.k : s.k + 1;
      return s.questions.slice(0, Math.max(0, done)).map((q, k) => {
        const seen = s.players.filter(p => p.answers[k]);
        return {id: q.id, wrong: seen.filter(p => p.answers[k].choice !== rightAt(q.order)).length, n: seen.length};
      }).filter(x => x.wrong * 2 > x.n).sort((a, b) => b.wrong - a.wrong);
    },
    /* what one socket is sent: the right position only from the reveal on; the host gets the players, a player gets itself */
    view(s, who, now) {
      const shown = s.phase === 'question' || s.phase === 'reveal', q = shown ? s.questions[s.k] : null;
      const v = {type: 'state', phase: s.phase, round: s.round, k: s.k, total: s.questions.length, players: s.players.length,
        answered: shown ? s.players.filter(p => p.answers[s.k] && p.answers[s.k].choice >= 0).length : 0,
        q: q ? {id: q.id, order: [...q.order]} : null, left: s.phase === 'question' ? Math.max(0, s.deadline - now) : 0};
      const table = s.phase === 'reveal' || s.phase === 'final' || who.role === 'player' ? live.table(s) : [];
      if (s.phase === 'reveal') {
        v.right = rightAt(q.order);
        v.counts = [0, 1, 2, 3].map(i => s.players.filter(p => p.answers[s.k]?.choice === i).length);
        v.top = table.slice(0, 5).map(({name, score, place}) => ({name, score, place}));
      }
      if (s.phase === 'final') {
        v.top = table.slice(0, 3).map(({name, score, place}) => ({name, score, place}));
        if (who.role === 'host') { v.rows = table.map(({name, score, right, sec, place}) => ({name, score, right, sec, place})); v.hardest = live.hardest(s); }
      }
      if (who.role === 'host') v.list = s.players.map(({id, name, score}) => ({id, name, score}));
      else {
        const p = s.players.find(x => x.id === who.id), row = p && table.find(r => r.id === p.id), a = p && s.k >= 0 ? p.answers[s.k] : null;
        v.me = p ? {name: p.name, score: p.score, right: row.right, place: row.place, of: s.players.length,
          choice: a ? a.choice : null, points: a && (s.phase === 'reveal' || s.phase === 'final') ? a.points : null} : null;
      }
      return v;
    }
  };
  function open(s, now) { s.phase = 'question'; s.shown = now; s.deadline = now + MS; }

  globalThis.SANA_BATTLE_CORE = Object.freeze({ERAS, SECONDS, pick, rightAt, score, rank, hardest, shuffle, validQuestions, live: Object.freeze(live)});
})();

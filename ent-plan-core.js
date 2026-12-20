'use strict';
/* Personal ЕНТ plan (SANA Плюс): pure functions shared by the page (ent-plan.js) and the tests.
   A plan week is six study days, each given to one era, then a mock test; the next week is planned
   again from the newest results, so weak eras get more days. Needs homework-core.js (UNIT_ERA, seeded). */
(() => {
  const ERAS = Object.freeze(['ancient', 'medieval', 'khanate', 'colonial', 'soviet', 'independent']);
  /* how many of the 20 «History of Kazakhstan» tasks each era has (as in ent.js) */
  const SHARE = Object.freeze({ancient: 2, medieval: 3, khanate: 5, colonial: 4, soviet: 4, independent: 2});
  const SIZES = Object.freeze({20: Object.freeze({q: 5, d: 5}), 40: Object.freeze({q: 10, d: 5}), 60: Object.freeze({q: 15, d: 10})});
  const STUDY_DAYS = 6, MAX_DAYS = 3, KEEP_DAYS = 60;
  const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
  const hw = () => globalThis.SANA_HOMEWORK_CORE;

  function toTime(day) {
    const m = DAY.exec(String(day));
    if (!m) return NaN;
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return new Date(t).toISOString().slice(0, 10) === day ? t : NaN;
  }
  const addDays = (day, n) => new Date(toTime(day) + n * 864e5).toISOString().slice(0, 10);
  const daysBetween = (from, to) => Math.round((toTime(to) - toTime(from)) / 864e5);

  function validStart({exam, minutes, today}) {
    if (Number.isNaN(toTime(exam))) return 'date';
    const ahead = daysBetween(today, exam);
    if (!(ahead >= 7 && ahead <= 365)) return 'date';
    return SIZES[minutes] ? '' : 'minutes';
  }

  function stage({start, exam, today}) {
    const left = daysBetween(today, exam), n = Math.max(0, daysBetween(start, today));
    const week = Math.floor(n / 7), day = n % 7;
    return {left, week, day, kind: left <= 0 ? 'over' : day === STUDY_DAYS ? 'mock' : 'study'};
  }

  /* results: mock tests ({eras: {era: [ok, n]}}), the last three count; answers: [{era, ok}] from the plan days */
  function accuracy(results = [], answers = []) {
    const sum = Object.fromEntries(ERAS.map(e => [e, [0, 0]]));
    for (const r of results.slice(-3)) for (const [era, v] of Object.entries(r?.eras || {})) {
      if (!sum[era] || !Array.isArray(v)) continue;
      sum[era][0] += +v[0] || 0; sum[era][1] += +v[1] || 0;
    }
    for (const a of answers) if (sum[a?.era]) { sum[a.era][1]++; if (a.ok) sum[a.era][0]++; }
    return Object.fromEntries(ERAS.map(e => { const [ok, n] = sum[e]; return [e, {ok, n, acc: n ? (ok + 1) / (n + 2) : 0.5}]; }));
  }

  /* six days: by need = (1 − accuracy + 0.1) × the era's share of the test, largest remainder, three at most;
     then laid out so the era with most days left goes next, never the same era twice in a row when avoidable */
  function schedule(acc) {
    const need = Object.fromEntries(ERAS.map(e => [e, (1 - (acc[e]?.acc ?? 0.5) + 0.1) * SHARE[e]]));
    const total = ERAS.reduce((s, e) => s + need[e], 0);
    const quota = Object.fromEntries(ERAS.map(e => [e, need[e] / total * STUDY_DAYS]));
    const count = Object.fromEntries(ERAS.map(e => [e, Math.min(MAX_DAYS, Math.floor(quota[e]))]));
    let left = STUDY_DAYS - ERAS.reduce((s, e) => s + count[e], 0);
    const byRest = [...ERAS].sort((a, b) => (quota[b] - Math.floor(quota[b])) - (quota[a] - Math.floor(quota[a])) || need[b] - need[a]);
    while (left > 0) for (const e of byRest) { if (left > 0 && count[e] < MAX_DAYS) { count[e]++; left--; } }
    const weakFirst = [...ERAS].sort((a, b) => (acc[a]?.acc ?? 0.5) - (acc[b]?.acc ?? 0.5) || need[b] - need[a]);
    const days = [];
    while (days.length < STUDY_DAYS) {
      const open = weakFirst.filter(e => count[e] > 0).sort((a, b) => count[b] - count[a]);
      const next = open.find(e => e !== days.at(-1)) || open[0];
      days.push(next); count[next]--;
    }
    return days;
  }

  /* lessons: [{id, unit}] in course order; a «Терең» lesson not read yet, then any unread, then start again */
  function lessonFor({era, lessons, deep = [], read = []}) {
    const deepSet = new Set(deep), readSet = new Set(read), map = hw().UNIT_ERA;
    const own = lessons.filter(l => map[l.unit] === era).map(l => l.id);
    return own.find(id => deepSet.has(id) && !readSet.has(id)) || own.find(id => !readSet.has(id)) || own.find(id => deepSet.has(id)) || own[0] || null;
  }

  function questionsFor({era, bank, mistakes = {}, seed, n}) {
    const own = bank.filter(q => q.era === era);
    const missed = own.filter(q => mistakes[q.id] > 0).sort((a, b) => mistakes[b.id] - mistakes[a.id]);
    const rest = hw().shuffle(own.filter(q => !(mistakes[q.id] > 0)), hw().seeded(`${seed}:${era}:q`));
    return [...missed, ...rest].slice(0, n).map(q => q.id);
  }

  function datesFor({era, dates, mastery = {}, seed, n}) {
    const rand = hw().seeded(`${seed}:${era}:d`);
    const order = list => hw().shuffle(list, rand).sort((a, b) => (mastery[a.id] || 0) - (mastery[b.id] || 0));
    return [...order(dates.filter(d => d.era === era)), ...order(dates.filter(d => d.era !== era))].slice(0, n).map(d => d.id);
  }

  const level = ratio => ratio >= 0.75 ? 'good' : ratio >= 0.5 ? 'mid' : 'low';
  const prune = (days, today) => Object.fromEntries(Object.entries(days || {}).filter(([day]) => daysBetween(day, today) < KEEP_DAYS));

  globalThis.SANA_ENT_PLAN_CORE = Object.freeze({ERAS, SHARE, SIZES, addDays, daysBetween, validStart, stage, accuracy, schedule, lessonFor, questionsFor, datesFor, level, prune});
})();

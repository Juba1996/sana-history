/* Personal ЕНТ plan: the pure part — dates, the weekly schedule by weak eras, and what a study day holds. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../homework-core.js';
import '../ent-plan-core.js';

const C = globalThis.SANA_ENT_PLAN_CORE;
const window = {};
new vm.Script(fs.readFileSync(new URL('../ent-data.js', import.meta.url), 'utf8')).runInContext(vm.createContext({window}));
const ENT = window.SANA_ENT_DATA;

test('the start form wants an exam 7 to 365 days ahead and 20, 40 or 60 minutes', () => {
  const today = '2026-12-20';
  assert.equal(C.validStart({exam: '2027-06-01', minutes: 40, today}), '');
  assert.equal(C.validStart({exam: '2026-12-27', minutes: 20, today}), '');
  assert.equal(C.validStart({exam: '2026-12-26', minutes: 20, today}), 'date');
  assert.equal(C.validStart({exam: '2027-12-21', minutes: 20, today}), 'date');
  assert.equal(C.validStart({exam: '2027-02-30', minutes: 20, today}), 'date');
  assert.equal(C.validStart({exam: 'soon', minutes: 20, today}), 'date');
  assert.equal(C.validStart({exam: '2027-06-01', minutes: 30, today}), 'minutes');
  assert.deepEqual(C.SIZES[20], {q: 5, d: 5});
  assert.deepEqual(C.SIZES[40], {q: 10, d: 5});
  assert.deepEqual(C.SIZES[60], {q: 15, d: 10});
});

test('days: six study days, then the weekly mock test; days left to the exam', () => {
  assert.equal(C.addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(C.daysBetween('2026-12-20', '2027-01-02'), 13);
  assert.deepEqual(C.stage({start: '2026-12-20', exam: '2027-06-01', today: '2026-12-20'}), {left: 163, week: 0, day: 0, kind: 'study'});
  assert.deepEqual(C.stage({start: '2026-12-20', exam: '2027-06-01', today: '2026-12-26'}), {left: 157, week: 0, day: 6, kind: 'mock'});
  assert.deepEqual(C.stage({start: '2026-12-20', exam: '2027-06-01', today: '2026-12-29'}), {left: 154, week: 1, day: 2, kind: 'study'});
  assert.equal(C.stage({start: '2026-12-20', exam: '2027-01-02', today: '2027-01-02'}).kind, 'over');
  assert.equal(C.stage({start: '2026-12-20', exam: '2027-01-02', today: '2027-01-09'}).kind, 'over');
});

test('accuracy: the last three mock tests and the plan answers, smoothed; an untested era counts as half', () => {
  const results = [
    {t: 1, eras: {soviet: [0, 4]}},
    {t: 2, eras: {soviet: [4, 4], khanate: [1, 5]}},
    {t: 3, eras: {khanate: [2, 5]}},
    {t: 4, eras: {khanate: [0, 5]}}];
  const acc = C.accuracy(results, [{era: 'khanate', ok: true}, {era: 'ancient', ok: false}]);
  assert.deepEqual(Object.keys(acc).sort(), [...C.ERAS].sort());
  assert.deepEqual(acc.khanate, {ok: 4, n: 16, acc: 5 / 18});
  assert.deepEqual(acc.soviet, {ok: 4, n: 4, acc: 5 / 6});
  assert.deepEqual(acc.ancient, {ok: 0, n: 1, acc: 1 / 3});
  assert.deepEqual(acc.medieval, {ok: 0, n: 0, acc: 0.5});
});

const accOf = map => Object.fromEntries(C.ERAS.map(e => [e, {ok: 0, n: 0, acc: map[e] ?? 0.5}]));

test('the week gives six days to eras by need: weak and big eras get more, one era three days at most', () => {
  const even = C.schedule(accOf({}));
  assert.equal(even.length, 6);
  const count = list => list.reduce((m, e) => ({...m, [e]: (m[e] || 0) + 1}), {});
  assert.ok(count(even).khanate >= 1 && count(even).khanate >= (count(even).ancient || 0));
  const weak = C.schedule(accOf({soviet: 0.1, ancient: 0.95, medieval: 0.9, khanate: 0.9, colonial: 0.9, independent: 0.9}));
  assert.equal(weak[0], 'soviet');
  assert.ok(count(weak).soviet >= 2 && count(weak).soviet <= 3);
  const one = C.schedule(accOf({soviet: 0, ancient: 1, medieval: 1, khanate: 1, colonial: 1, independent: 1}));
  assert.equal(count(one).soviet, 3);
  assert.equal(one.length, 6);
  for (let i = 1; i < 6; i++) if (one[i] === one[i - 1]) assert.fail(`the same era two days in a row: ${one}`);
  assert.deepEqual(C.schedule(accOf({soviet: 0.2})), C.schedule(accOf({soviet: 0.2})));
});

test('the lesson of the day: a «Терең» lesson of the era not read yet, then any lesson of the era', () => {
  const lessons = [{id: 'a1', unit: 'modern'}, {id: 'a2', unit: 'modern'}, {id: 'a3', unit: 'modern'}, {id: 'b1', unit: 'ancient'}];
  assert.equal(C.lessonFor({era: 'soviet', lessons, deep: ['a2', 'a3'], read: []}), 'a2');
  assert.equal(C.lessonFor({era: 'soviet', lessons, deep: ['a2', 'a3'], read: ['a2']}), 'a3');
  assert.equal(C.lessonFor({era: 'soviet', lessons, deep: ['a2', 'a3'], read: ['a2', 'a3']}), 'a1');
  assert.equal(C.lessonFor({era: 'soviet', lessons, deep: ['a2', 'a3'], read: ['a1', 'a2', 'a3']}), 'a2');
  assert.equal(C.lessonFor({era: 'independent', lessons, deep: [], read: []}), null);
});

test('questions of the day: the era only, own mistakes first (most missed first), then a fixed shuffle for the day', () => {
  const bank = ENT.QUESTIONS.map(({id, era}) => ({id, era}));
  const ids = C.questionsFor({era: 'soviet', bank, mistakes: {'soviet-3': 1, 'soviet-7': 4, 'khanate-1': 9}, seed: '2026-12-20', n: 10});
  assert.equal(ids.length, 10);
  assert.deepEqual(ids.slice(0, 2), ['soviet-7', 'soviet-3']);
  assert.ok(ids.every(id => id.startsWith('soviet-')));
  assert.equal(new Set(ids).size, 10);
  assert.deepEqual(C.questionsFor({era: 'soviet', bank, mistakes: {}, seed: 'x', n: 5}), C.questionsFor({era: 'soviet', bank, mistakes: {}, seed: 'x', n: 5}));
  assert.equal(C.questionsFor({era: 'ancient', bank, mistakes: {}, seed: 'x', n: 15}).length, 15);
});

test('dates of the day: least known of the era first, topped up from other eras when the era has few', () => {
  const dates = ENT.DATES.map(({id, era}) => ({id, era}));
  const soviet = dates.filter(d => d.era === 'soviet').map(d => d.id);
  const mastery = Object.fromEntries(soviet.map(id => [id, 3]));
  mastery[soviet[4]] = 0; mastery[soviet[9]] = 1;
  const ids = C.datesFor({era: 'soviet', dates, mastery, seed: 's', n: 5});
  assert.deepEqual(ids.slice(0, 2), [soviet[4], soviet[9]]);
  assert.ok(ids.every(id => soviet.includes(id)));
  const ancient = C.datesFor({era: 'ancient', dates, mastery: {}, seed: 's', n: 5});
  assert.equal(ancient.length, 5);
  assert.equal(dates.find(d => d.id === ancient[0]).era, 'ancient');
  assert.equal(new Set(ancient).size, 5);
});

test('colours of the era bars and old days dropped', () => {
  assert.equal(C.level(0.75), 'good');
  assert.equal(C.level(0.5), 'mid');
  assert.equal(C.level(0.49), 'low');
  const days = {};
  for (let i = 0; i < 70; i++) days[C.addDays('2026-10-01', i)] = {era: 'soviet'};
  const kept = C.prune(days, '2026-12-09');
  assert.equal(Object.keys(kept).length, 60);
  assert.ok(kept['2026-12-09'] && !kept['2026-10-01']);
});

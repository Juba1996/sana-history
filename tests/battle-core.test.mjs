/* The class battle's rules: questions, option orders, scores and the table. Shared by the browser and the server. */
import test from 'node:test';
import assert from 'node:assert/strict';
import '../battle-core.js';

const B = globalThis.SANA_BATTLE_CORE;
const bank = [...B.ERAS.flatMap(era => Array.from({length: 6}, (_, i) => ({id: `${era}-${i + 1}`, era})))];
const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sorted = a => [...a].sort((x, y) => x - y);

test('questions come from the chosen eras, once each, with a shuffled order of the four options', () => {
  const qs = B.pick({eras: ['khanate', 'soviet'], count: 10, bank, rand: seeded(7)});
  assert.equal(qs.length, 10);
  assert.equal(new Set(qs.map(q => q.id)).size, 10);
  assert.ok(qs.every(q => /^(khanate|soviet)-/.test(q.id)));
  assert.ok(qs.every(q => JSON.stringify(sorted(q.order)) === '[0,1,2,3]'));
  assert.ok(qs.some(q => q.order[0] !== 0), 'the right answer is not always first');
  assert.equal(B.pick({eras: [], count: 15, bank, rand: seeded(3)}).length, 15, 'no eras means all eras');
  assert.equal(B.pick({eras: ['ancient'], count: 10, bank, rand: seeded(3)}).length, 6, 'fewer when the eras hold fewer');
});

test('the right answer is where option 0 stands', () => {
  assert.equal(B.rightAt([2, 0, 3, 1]), 1);
  assert.equal(B.rightAt([0, 1, 2, 3]), 0);
});

test('a score counts right answers and the time; wrong and missed questions are listed', () => {
  const qs = [{id: 'khanate-1', order: [1, 0, 2, 3]}, {id: 'soviet-2', order: [0, 1, 2, 3]}, {id: 'soviet-3', order: [3, 2, 1, 0]}];
  assert.deepEqual(B.score(qs, [{choice: 1, sec: 4.5}, {choice: 2, sec: 10}, {choice: -1, sec: 20}]),
    {score: 1, total: 3, sec: 34.5, wrong: ['soviet-2', 'soviet-3']});
  assert.equal(B.score(qs, [{choice: 1, sec: 4}, {choice: 0, sec: 4}]), null, 'one answer per question');
  assert.equal(B.score(qs, [{choice: 1, sec: 21}, {choice: 0, sec: 4}, {choice: 3, sec: 1}]), null, 'at most 20 seconds');
  assert.equal(B.score(qs, [{choice: 4, sec: 2}, {choice: 0, sec: 4}, {choice: 3, sec: 1}]), null, 'four options');
  assert.equal(B.score(qs, [{choice: '1', sec: 2}, {choice: 0, sec: 4}, {choice: 3, sec: 1}]), null);
  assert.equal(B.score(qs, 'all right'), null);
});

test('the table: more right first, then less time; equal results share a place', () => {
  const rows = B.rank([{name: 'Дана', score: 7, sec: 90}, {name: 'Әли', score: 9, sec: 120}, {name: 'Ерлан', score: 7, sec: 60}, {name: 'Аян', score: 7, sec: 60}]);
  assert.deepEqual(rows.map(r => [r.name, r.place]), [['Әли', 1], ['Аян', 2], ['Ерлан', 2], ['Дана', 4]]);
});

test('the hardest questions: fewer than half right, most wrong first', () => {
  const qs = [{id: 'a-1'}, {id: 'a-2'}, {id: 'a-3'}];
  const results = [{wrong: ['a-1', 'a-2']}, {wrong: ['a-1']}, {wrong: ['a-1', 'a-2']}, {wrong: []}];
  assert.deepEqual(B.hardest(qs, results), [{id: 'a-1', wrong: 3}]);
  assert.deepEqual(B.hardest(qs, []), []);
});

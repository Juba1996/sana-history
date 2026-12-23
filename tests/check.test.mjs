/* The level check: which questions, and how many right answers pass. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../homework-core.js';
import '../check-core.js';

const C = globalThis.SANA_CHECK_CORE;
const window = {}, ctx = vm.createContext({window});
for (const f of ['lessons.js', 'early.js', 'late.js', 'culture.js', 'new-sections.js', 'activity-bank.js', 'history-sources.js', 'curriculum.js']) new vm.Script(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')).runInContext(ctx);
const units = window.TARIH_COURSE.units, unit = id => units.find(u => u.id === id);

test('70% passes, rounded up', () => {
  assert.deepEqual([4, 5, 6, 8, 10].map(C.need), [3, 4, 5, 6, 7]);
  assert.equal(C.passed(7, 10), true); assert.equal(C.passed(6, 10), false);
});

test('every level has at least six questions, at most ten, all different, two or more from each lesson', () => {
  for (const u of units) {
    const keys = C.pick(u.lessons, 'seed');
    assert.ok(keys.length >= 6 && keys.length <= 10, u.id + ' ' + keys.length);
    assert.equal(new Set(keys).size, keys.length);
    for (const l of u.lessons) assert.ok(keys.filter(k => k.startsWith(l.id + ':')).length >= 2, u.id + ' ' + l.id);
    for (const k of keys) assert.ok(C.find(u.lessons, k)?.q.question, k);
  }
});

test('a new attempt has another order; the same attempt stays the same', () => {
  const lessons = unit('ancient').lessons;
  assert.deepEqual(C.pick(lessons, 'a'), C.pick(lessons, 'a'));
  assert.ok(['b', 'c', 'd'].some(s => C.pick(lessons, s).join() !== C.pick(lessons, 'a').join()));
  const orders = ['a', 'b', 'c', 'd', 'e'].map(s => C.order(lessons[0], s + 'x').join());
  assert.ok(new Set(orders).size > 1, 'the options change places too');
  assert.deepEqual([...C.order(lessons[0], 'a')].sort(), [0, 1, 2]);
});

test('questions without options are not taken, a key that is gone is not found', () => {
  const lessons = unit('reading-monuments').lessons;
  assert.ok(!C.pick(lessons, 's').some(k => k.endsWith(':practice')));
  assert.equal(C.find(lessons, 'gone:main'), null);
  assert.equal(C.find(lessons, lessons[0].id + ':practice'), null);
});

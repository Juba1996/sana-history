/* Daily homework: which lesson and which five review questions a student gets today. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../homework-core.js';

const H = globalThis.SANA_HOMEWORK_CORE;
const load = (files, extra = {}) => {
  const window = {...extra};
  const ctx = vm.createContext({window, ...extra});
  for (const f of files) new vm.Script(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), {filename: f}).runInContext(ctx);
  return window;
};
const course = load(['lessons.js', 'early.js', 'late.js', 'culture.js', 'new-sections.js', 'activity-bank.js', 'history-sources.js', 'curriculum.js']).TARIH_COURSE;
const ent = load(['ent-data.js']).SANA_ENT_DATA;
const lessons = new Map(course.units.flatMap(u => u.lessons).map(l => [l.id, l]));
const entQuestions = ent.QUESTIONS.map(({id, era}) => ({id, era}));
const eraOf = Object.fromEntries(entQuestions.map(q => [q.id, q.era]));
const unitOfLesson = id => course.lessonLocation.get(id)?.unit.id || null;
const noPractice = [...lessons.values()].find(l => !l.practice?.options).id;

const input = (over = {}) => ({day: '2026-12-19', nextLessonId: 'saka-issyk', lessonLocked: false, completed: [], unitOfLesson,
  lessonMistakes: [], entMistakes: [], lessons, entQuestions, ...over});

test('mistakes come first, oldest first, at most five', () => {
  const lessonMistakes = ['lesson:stone-botai:main', 'lesson:bronze-steppe:practice', 'lesson:saka-issyk:main'];
  const entMistakes = ['soviet-1', 'ancient-2', 'khanate-3', 'medieval-4'];
  const hw = H.build(input({lessonMistakes, entMistakes}));
  assert.deepEqual(hw.items.map(i => i.key), [...lessonMistakes, 'ent:soviet-1', 'ent:ancient-2']);
  assert.deepEqual(hw.items.slice(0, 3).map(i => [i.kind, i.ref, i.which]),
    [['lesson', 'stone-botai', 'main'], ['lesson', 'bronze-steppe', 'practice'], ['lesson', 'saka-issyk', 'main']]);
  assert.deepEqual([hw.items[3].kind, hw.items[3].ref], ['ent', 'soviet-1']);
  assert.equal(hw.lesson, 'saka-issyk'); assert.deepEqual(hw.answers, {}); assert.equal(hw.paid, false);
});

test('the rest are questions from the eras of finished lessons', () => {
  const hw = H.build(input({completed: ['stone-botai']}));
  assert.equal(hw.items.length, 5);
  assert.ok(hw.items.every(i => i.kind === 'ent' && eraOf[i.ref] === 'ancient' && i.key === 'ent:' + i.ref));
  assert.equal(new Set(hw.items.map(i => i.ref)).size, 5);
  const later = H.build(input({completed: ['stone-botai', ...course.units.find(u => u.id === 'imperial').lessons.map(l => l.id)]}));
  assert.ok(later.items.every(i => ['ancient', 'colonial'].includes(eraOf[i.ref])));
});

test('a new student gets ancient questions', () => {
  const hw = H.build(input());
  assert.equal(hw.items.length, 5);
  assert.ok(hw.items.every(i => eraOf[i.ref] === 'ancient'));
});

test('the filler never repeats a question that is already a mistake', () => {
  const hw = H.build(input({entMistakes: ['ancient-1', 'ancient-2']}));
  assert.equal(new Set(hw.items.map(i => i.key)).size, 5);
});

test('the same day gives the same homework, another day a different one', () => {
  assert.deepEqual(H.build(input()), H.build(input()));
  const days = ['2026-12-20', '2026-12-21', '2026-12-22'].map(day => H.build(input({day})).items.map(i => i.ref).join());
  assert.ok(days.some(d => d !== H.build(input()).items.map(i => i.ref).join()));
  assert.equal(H.build(input({day: '2026-12-20'})).day, '2026-12-20');
});

test('stale mistakes are skipped', () => {
  const hw = H.build(input({lessonMistakes: ['lesson:gone:main', `lesson:${noPractice}:practice`, 'lesson:stone-botai:main'], entMistakes: ['ancient-999']}));
  assert.equal(hw.items.length, 5);
  assert.equal(hw.items[0].key, 'lesson:stone-botai:main');
  assert.ok(!hw.items.some(i => ['lesson:gone:main', `lesson:${noPractice}:practice`, 'ent:ancient-999'].includes(i.key)));
});

test('a fixed mistake is not in tomorrow\'s homework', () => {
  const today = H.build(input({lessonMistakes: ['lesson:stone-botai:main']}));
  assert.equal(today.items[0].key, 'lesson:stone-botai:main');
  const tomorrow = H.build(input({day: '2026-12-20', lessonMistakes: []}));
  assert.ok(!tomorrow.items.some(i => i.key === 'lesson:stone-botai:main'));
});

test('a locked or missing next lesson is not a step', () => {
  const locked = H.build(input({lessonLocked: true}));
  assert.equal(locked.lesson, null);
  assert.equal(H.status(locked, []).lessonDone, true);
  assert.equal(H.build(input({nextLessonId: null})).lesson, null);
});

test('status follows lessons finished anywhere and every answer', () => {
  const hw = H.build(input());
  assert.deepEqual(H.status(hw, []), {lessonDone: false, questionsDone: false, done: false});
  assert.equal(H.status(hw, ['saka-issyk']).lessonDone, true);
  const answered = {...hw, answers: Object.fromEntries(hw.items.map(i => [i.key, {right: true}]))};
  assert.deepEqual(H.status(answered, ['saka-issyk']), {lessonDone: true, questionsDone: true, done: true});
  assert.equal(H.status(answered, []).done, false);  const wrongToo = {...hw, answers: Object.fromEntries(hw.items.map(i => [i.key, false]))};
  assert.equal(H.status(wrongToo, ['saka-issyk']).questionsDone, true, 'a wrong answer is still an answer');
});

test('units map to ENT eras', () => {
  assert.deepEqual({...H.UNIT_ERA}, {ancient: 'ancient', turkic: 'medieval', medieval: 'medieval', 'khanate-era': 'khanate',
    imperial: 'colonial', modern: 'soviet', republic: 'independent'});
});

test('mistakes notebook', () => {
  const store = new Map();
  const localStorage = {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k)};
  let now = 1000;
  const w = load(['mistakes.js'], {localStorage, Date: {now: () => now}});
  const M = w.SANA_MISTAKES;
  M.add('lesson:stone-botai:main'); now = 2000;
  M.add('lesson:saka-issyk:practice'); now = 3000;
  M.add('lesson:stone-botai:main');
  assert.deepEqual(JSON.parse(store.get('sana-mistakes-v1')), {'lesson:stone-botai:main': 1000, 'lesson:saka-issyk:practice': 2000});
  assert.deepEqual([...M.lessonKeys()], ['lesson:stone-botai:main', 'lesson:saka-issyk:practice']);
  M.remove('lesson:stone-botai:main');
  assert.deepEqual([...M.lessonKeys()], ['lesson:saka-issyk:practice']);
  store.set('sana-ent-mistakes', JSON.stringify({'ancient-3': 2, 'soviet-1': 1}));
  M.remove('ent:ancient-3');
  assert.deepEqual(JSON.parse(store.get('sana-ent-mistakes')), {'soviet-1': 1});
  store.set('sana-mistakes-v1', 'broken');
  assert.deepEqual([...M.lessonKeys()], []);
});

test('a wrong answer in a lesson goes to the notebook', () => {
  const src = fs.readFileSync(new URL('../lesson-review.js', import.meta.url), 'utf8');
  assert.match(src, /SANA_MISTAKES\?\.add\('lesson:' \+ item\.lesson\.id \+ ':' \+ item\.which\)/);
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const at = s => html.indexOf(`src="${s}"`);
  assert.ok(at('mistakes.js') > 0 && at('mistakes.js') < at('lesson-review.js'));
  assert.ok(at('homework-core.js') > at('coin-rules.js'));
});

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

test('an unknown term from the cards is a mistake when its terms are kept', () => {
  const lessonMistakes = ['term:saka-issyk:1', 'lesson:stone-botai:main', 'term:saka-issyk:3'];
  const hw = H.build(input({lessonMistakes, termReady: k => k === 'term:saka-issyk:1'}));
  assert.deepEqual(hw.items.slice(0, 2).map(i => i.key), ['term:saka-issyk:1', 'lesson:stone-botai:main']);
  assert.deepEqual([hw.items[0].kind, hw.items[0].ref, hw.items[0].n], ['term', 'saka-issyk', 1]);
  assert.ok(!hw.items.some(i => i.key === 'term:saka-issyk:3'));
  assert.ok(!H.build(input({lessonMistakes})).items.some(i => i.kind === 'term'), 'without termReady terms are skipped');
});

test('a term goes to the notebook with the lesson\'s terms kept', () => {
  const store = new Map();
  const localStorage = {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k)};
  const M = load(['mistakes.js'], {localStorage, Date}).SANA_MISTAKES;
  const entry = {kk: {terms: [['Оба', 'қорған']]}, ru: {terms: [['Курган', 'насыпь']]}};
  M.addTerm('saka-issyk', 0, entry);
  assert.deepEqual(Object.keys(JSON.parse(store.get('sana-mistakes-v1'))), ['term:saka-issyk:0']);
  assert.deepEqual(JSON.parse(store.get('sana-term-cache')), {'saka-issyk': {kk: [['Оба', 'қорған']], ru: [['Курган', 'насыпь']]}});
  assert.deepEqual(JSON.parse(JSON.stringify(M.terms('saka-issyk'))), {kk: [['Оба', 'қорған']], ru: [['Курган', 'насыпь']]});
  assert.equal(M.terms('nope'), null);
});

test('a wrong answer in a lesson goes to the notebook', () => {
  const src = fs.readFileSync(new URL('../lesson-review.js', import.meta.url), 'utf8');
  assert.match(src, /SANA_MISTAKES\?\.add\('lesson:' \+ item\.lesson\.id \+ ':' \+ item\.which\)/);
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const at = s => html.indexOf(`src="${s}"`);
  assert.ok(at('mistakes.js') > 0 && at('mistakes.js') < at('lesson-review.js'));
  assert.ok(at('homework-core.js') > at('coin-rules.js'));
});

test('teacher questions come from the eras of the chosen lessons', () => {
  const imperial = course.units.find(u => u.id === 'imperial').lessons[0].id;
  const ids = H.pickQuestions({lessons: [imperial], count: 10, unitOfLesson, entQuestions, rand: H.seeded('x')});
  assert.equal(ids.length, 10); assert.equal(new Set(ids).size, 10);
  assert.ok(ids.every(id => eraOf[id] === 'colonial'));
  const culture = course.units.find(u => u.id === 'customs').lessons[0].id;
  const any = H.pickQuestions({lessons: [culture], count: 20, unitOfLesson, entQuestions, rand: H.seeded('y')});
  assert.equal(any.length, 20);
  assert.ok(new Set(any.map(id => eraOf[id])).size > 1);
});

const assignment = {id: 'a'.repeat(16), lessons: ['stone-botai', 'bronze-steppe'], questions: ['ancient-1', 'ancient-2', 'ancient-3', 'ancient-4', 'ancient-5'], due: '2026-12-25'};

test('teacher status needs every lesson and every answer', () => {
  assert.deepEqual(H.teacherItems(assignment)[0], {key: 'ent:ancient-1', kind: 'ent', ref: 'ancient-1'});
  const answers = {'ent:ancient-1': true, 'ent:ancient-2': false, 'ent:ancient-3': true, 'ent:ancient-4': true, 'ent:ancient-5': false};
  const half = H.teacherStatus(assignment, answers, ['stone-botai']);
  assert.deepEqual([half.lessonsDone, half.questionsDone, half.done], [false, true, false]);
  const all = H.teacherStatus(assignment, answers, ['stone-botai', 'bronze-steppe']);
  assert.deepEqual(all, {lessonsDone: true, questionsDone: true, done: true, score: 3, wrong: ['ancient-2', 'ancient-5']});
  assert.equal(H.teacherStatus(assignment, {'ent:ancient-1': true}, ['stone-botai', 'bronze-steppe']).done, false);
});

const own = {...assignment, questions: ['t1', 't2'], lang: 'kk',
  custom: [{q: 'Q1?', options: ['a', 'b', 'c', 'd'], answer: 2, explain: ''}, {q: 'Q2?', options: ['e', 'f', 'g', 'h'], answer: 0, explain: 'x'}]};

test('the teacher\'s own questions are kept under their own keys', () => {
  assert.deepEqual(H.teacherItems(own)[1], {key: 'ai:t2', kind: 'custom', ref: 't2', q: own.custom[1]});
  const st = H.teacherStatus(own, {'ai:t1': true, 'ai:t2': false, 'ent:t1': false}, ['stone-botai', 'bronze-steppe']);
  assert.deepEqual(st, {lessonsDone: true, questionsDone: true, done: true, score: 1, wrong: ['t2']});
  assert.equal(H.teacherStatus(own, {'ent:t1': true, 'ent:t2': true}, []).questionsDone, false);
});

test('the due day ends at Kazakhstan midnight', () => {
  assert.equal(H.dueEnd('2026-12-25'), Date.UTC(2026, 11, 25, 19)); // 26 Dec 00:00 in Kazakhstan
});

test('the report shows who did it, late or not, and the most missed questions', () => {
  const end = H.dueEnd(assignment.due);
  const both = ['stone-botai', 'bronze-steppe'];
  const students = [
    {id: '1', name: 'Әли', homework: {[assignment.id]: {first: end - 1000, score: 4, total: 5, wrong: ['ancient-2'], lessons: both}}},
    {id: '2', name: 'Бек', homework: {[assignment.id]: {first: end + 1000, score: 3, total: 5, wrong: ['ancient-2', 'ancient-3'], lessons: both}}},
    {id: '3', name: 'Дана', homework: {[assignment.id]: {first: end - 5000, score: 5, total: 5, wrong: [], lessons: ['stone-botai']}}},
    {id: '4', name: 'Ерлан', homework: {}}];
  const r = H.report(assignment, students);
  assert.deepEqual(r.rows.map(x => [x.name, x.state, x.late]), [['Әли', 'done', false], ['Бек', 'done', true], ['Дана', 'questions', false], ['Ерлан', 'none', false]]);
  assert.equal(r.done, 2);
  assert.deepEqual(r.missed[0], {id: 'ancient-2', n: 2});
  assert.equal(r.rows[1].score, 3);
});

test('dates read well in all three languages', () => {
  assert.equal(H.dayText('2026-12-25', 'kk'), '25 желтоқсан');
  assert.equal(H.dayText('2026-03-08', 'ru'), '8 марта');
  assert.equal(H.dayText('2026-01-01', 'en'), '1 January');
  assert.equal(H.dayText('2026-05-09'), '9 мамыр');
});

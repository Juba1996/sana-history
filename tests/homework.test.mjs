/* Daily homework: what is in a student's plan for the day. */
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
  assert.deepEqual(hw.items.slice(0, 5).map(i => i.key), [...lessonMistakes, 'ent:soviet-1', 'ent:ancient-2']);
  assert.deepEqual(hw.items.map(i => i.step), [...Array(5).fill('fix'), ...Array(5).fill('ent')]);
  assert.ok(!hw.items.slice(5).some(i => entMistakes.includes(i.ref)), 'the other mistakes wait for another day');
  assert.deepEqual(hw.items.slice(0, 3).map(i => [i.kind, i.ref, i.which]),
    [['lesson', 'stone-botai', 'main'], ['lesson', 'bronze-steppe', 'practice'], ['lesson', 'saka-issyk', 'main']]);
  assert.deepEqual([hw.items[3].kind, hw.items[3].ref], ['ent', 'soviet-1']);
  assert.equal(hw.lesson, 'saka-issyk'); assert.deepEqual(hw.answers, {}); assert.equal(hw.paid, false);
});

test('five ЕНТ questions come from the eras of finished lessons', () => {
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

test('the ЕНТ questions never repeat a question that is already a mistake', () => {
  const hw = H.build(input({entMistakes: ['ancient-1', 'ancient-2']}));
  assert.equal(new Set(hw.items.map(i => i.key)).size, 7);
  const all = H.build(input({entMistakes: entQuestions.filter(q => q.era === 'ancient').map(q => q.id)}));
  assert.equal(new Set(all.items.map(i => i.key)).size, 10, 'when every question is a mistake they are used');
});

test('the same day gives the same homework, another day a different one', () => {
  assert.deepEqual(H.build(input()), H.build(input()));
  const days = ['2026-12-20', '2026-12-21', '2026-12-22'].map(day => H.build(input({day})).items.map(i => i.ref).join());
  assert.ok(days.some(d => d !== H.build(input()).items.map(i => i.ref).join()));
  assert.equal(H.build(input({day: '2026-12-20'})).day, '2026-12-20');
});

test('stale mistakes are skipped', () => {
  const hw = H.build(input({lessonMistakes: ['lesson:gone:main', `lesson:${noPractice}:practice`, 'lesson:stone-botai:main'], entMistakes: ['ancient-999']}));
  assert.equal(hw.items.length, 6);
  assert.equal(hw.items[0].key, 'lesson:stone-botai:main');
  assert.ok(!hw.items.some(i => ['lesson:gone:main', `lesson:${noPractice}:practice`, 'ent:ancient-999'].includes(i.key)));
});

test('a fixed mistake is not in tomorrow\'s homework', () => {
  const today = H.build(input({lessonMistakes: ['lesson:stone-botai:main']}));
  assert.equal(today.items[0].key, 'lesson:stone-botai:main');
  const tomorrow = H.build(input({day: '2026-12-20', lessonMistakes: []}));
  assert.ok(!tomorrow.items.some(i => i.key === 'lesson:stone-botai:main'));
});

const ids = list => list.map(s => s.id), done = list => list.map(s => s.done);
const answerAll = (hw, v = true) => ({...hw, answers: Object.fromEntries(hw.items.map(i => [i.key, v]))});

test('a locked or missing next lesson is not a step', () => {
  assert.equal(H.build(input({lessonLocked: true})).lesson, null);
  assert.deepEqual(ids(H.steps(H.build(input({nextLessonId: null})))), ['ent']);
  assert.deepEqual(ids(H.steps(H.build(input()), {locked: true})), ['ent']);
});

test('the steps of a day: the lesson, the mistakes when there are any, the ЕНТ questions', () => {
  const hw = H.build(input({lessonMistakes: ['lesson:stone-botai:main']}));
  assert.deepEqual(H.steps(hw), [{id: 'lesson', done: false}, {id: 'fix', done: false, n: 0, right: 0, total: 1}, {id: 'ent', done: false, n: 0, right: 0, total: 5}]);
  assert.deepEqual(done(H.steps(hw, {completed: ['saka-issyk']})), [true, false, false]);
  assert.deepEqual(done(H.steps(answerAll(hw), {completed: ['saka-issyk']})), [true, true, true]);
  assert.deepEqual(H.steps(answerAll(hw, false)).at(-1), {id: 'ent', done: true, n: 5, right: 0, total: 5}, 'a wrong answer is still an answer');
  assert.deepEqual(ids(H.steps(H.build(input()))), ['lesson', 'ent']);
});

test('the homework of the older version still opens', () => {
  const old = {day: '2026-12-19', lesson: 'saka-issyk', items: [{key: 'lesson:stone-botai:main', kind: 'lesson', ref: 'stone-botai', which: 'main'}, {key: 'ent:ancient-1', kind: 'ent', ref: 'ancient-1'}], answers: {'ent:ancient-1': true}, paid: true};
  assert.deepEqual(H.steps(old).map(s => [s.id, s.done]), [['lesson', false], ['fix', false], ['ent', true]]);
});

test('a finished chapter puts its check into the plan', () => {
  const hw = H.build(input({nextLessonId: null, check: 'ancient'}));
  assert.deepEqual(ids(H.steps(hw)), ['check', 'ent']);
  assert.equal(H.steps(hw, {passed: ['ancient']})[0].done, true);
});

test('the teacher\'s homework takes the place of the lesson', () => {
  const hw = {...H.build(input({lessonMistakes: ['lesson:stone-botai:main']})), teacher: 'a'.repeat(16)};
  assert.deepEqual(ids(H.steps(hw, {teacherDone: false})), ['teacher', 'fix', 'ent']);
  assert.equal(H.steps(hw, {teacherDone: true})[0].done, true);
});

test('the personal ЕНТ plan fills the day: its lesson, questions and dates; mistakes are not asked twice', () => {
  const plan = {kind: 'study', era: 'soviet', lesson: 'saka-issyk', deep: true, qs: ['soviet-1', 'soviet-2'], ds: ['d1', 'd2']};
  const hw = H.build(input({plan, nextLessonId: 'stone-botai', completed: ['saka-issyk'], entMistakes: ['soviet-1', 'ancient-2']}));
  assert.equal(hw.src, 'study:soviet'); assert.equal(hw.lesson, 'saka-issyk'); assert.equal(hw.deep, true);
  assert.deepEqual(hw.items.map(i => [i.step, i.key]), [['fix', 'ent:ancient-2'], ['ent', 'ent:soviet-1'], ['ent', 'ent:soviet-2'], ['dates', 'date:d1'], ['dates', 'date:d2']]);
  assert.equal(H.steps(hw, {completed: ['saka-issyk']})[0].done, false, 'a lesson finished before is read again');
  assert.equal(H.steps({...hw, read: true}, {completed: ['saka-issyk']})[0].done, true);
  assert.equal(H.steps(H.build(input({plan})), {completed: ['saka-issyk']})[0].done, true);
});

test('on the day of a mock test the plan is the test and the mistakes', () => {
  for (const kind of ['mock', 'diag']) {
    const hw = H.build(input({plan: {kind}, entMistakes: ['ancient-2']}));
    assert.equal(hw.src, kind);
    assert.deepEqual(ids(H.steps(hw)), ['fix', 'mock']);
    assert.equal(H.steps(hw, {mockDone: true})[1].done, true);
  }
});

test('without the goal ЕНТ the third step is a short review: three questions from three finished lessons', () => {
  const completed = ['stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju'];
  const make = over => H.build(input({ent: false, nextLessonId: 'first-khaganate', completed, ...over}));
  const hw = make();
  assert.equal(hw.review, true);
  assert.deepEqual(ids(H.steps(hw)), ['lesson', 'review']);
  assert.deepEqual(H.steps(hw)[1], {id: 'review', done: false, n: 0, right: 0, total: 3});
  assert.ok(hw.items.every(i => i.kind === 'lesson' && completed.includes(i.ref) && i.key === `lesson:${i.ref}:${i.which}`));
  assert.equal(new Set(hw.items.map(i => i.ref)).size, 3, 'one question of a lesson');
  assert.deepEqual(make(), hw, 'the same all day');
  assert.ok(['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23'].some(day => make({day}).items.map(i => i.key).join() !== hw.items.map(i => i.key).join()));
});

test('the review: no ЕНТ mistakes, nothing asked twice, not the lesson of the day, nothing for a beginner', () => {
  const hw = H.build(input({ent: false, completed: ['stone-botai'], lessonMistakes: ['lesson:stone-botai:main'], entMistakes: ['ancient-1']}));
  assert.deepEqual(hw.items.map(i => [i.step, i.key]), [['fix', 'lesson:stone-botai:main'], ['review', 'lesson:stone-botai:practice']]);
  assert.deepEqual(ids(H.steps(H.build(input({ent: false})))), ['lesson']);
  assert.deepEqual(H.build(input({ent: false, nextLessonId: 'stone-botai', completed: ['stone-botai']})).items, [], 'the lesson done today is fresh');
});

test('the personal ЕНТ plan leads whatever the goal is', () => {
  const plan = {kind: 'study', era: 'soviet', lesson: 'saka-issyk', qs: ['soviet-1'], ds: []};
  const hw = H.build(input({ent: false, plan, completed: ['stone-botai'], entMistakes: ['ancient-2']}));
  assert.deepEqual(hw.items.map(i => i.key), ['ent:ancient-2', 'ent:soviet-1']);
  assert.ok(!hw.review);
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
  assert.ok(at('homework-core.js') > 0 && at('homework-core.js') < at('homework.js') && at('coin-rules.js') < at('app.js'));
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

test('questions about the set lessons go first, then the others of the same era', () => {
  const link = id => ent.QUESTIONS.find(q => q.id === id).link;
  const own = ent.QUESTIONS.filter(q => q.link === '#lesson/bronze-steppe').length;
  assert.ok(own >= 5 && own < 20, `${own} questions about the lesson`);
  const args = {lessons: ['bronze-steppe'], unitOfLesson, entQuestions: ent.QUESTIONS, rand: H.seeded('own')};
  assert.ok(H.pickQuestions({...args, count: 5}).every(id => link(id) === '#lesson/bronze-steppe'));
  const twenty = H.pickQuestions({...args, count: 20});
  assert.equal(new Set(twenty).size, 20);
  assert.equal(twenty.filter(id => link(id) === '#lesson/bronze-steppe').length, own);
  assert.ok(twenty.every(id => id.startsWith('ancient-')));
});

test('the ЕНТ questions of the day begin with the finished lessons', () => {
  const full = ent.QUESTIONS.map(({id, era, link}) => ({id, era, link}));
  const plan = H.build(input({completed: ['bronze-steppe'], entQuestions: full}));
  const own = plan.items.filter(i => i.kind === 'ent').map(i => ent.QUESTIONS.find(q => q.id === i.ref).link);
  assert.ok(own.length >= 5 && own.every(l => l === '#lesson/bronze-steppe'), String(own));
});

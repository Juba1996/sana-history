/* Teacher coins and the checks on what the AI writes: shared by the server and the teacher's page. */
import test from 'node:test';
import assert from 'node:assert/strict';
import '../teacher-ai-core.js';

const A = globalThis.SANA_TEACHER_AI;
const KZ = h => Date.UTC(2026, 11, 20, h - 5); // a time on Sunday 20.12.2026 in Kazakhstan (UTC+5)
const MON = Date.UTC(2026, 11, 21, 0 - 5); // Monday 21.12.2026, 00:00 in Kazakhstan

test('costs and the weekly amount', () => {
  assert.deepEqual({...A.TOOLS}, {plan: 20, simple: 10, quiz: 15});
  assert.equal(A.WEEKLY, 200);
  assert.deepEqual([...A.LANGS], ['kk', 'ru']);
});

test('the week starts on Monday in Kazakhstan', () => {
  assert.equal(A.weekKey(KZ(23) + 59 * 60e3), '2026-12-14');
  assert.equal(A.weekKey(MON), '2026-12-21');
  assert.equal(A.weekKey(MON + 3 * 86400e3), '2026-12-21');
});

test('a new week gives 200, unused coins do not pile up', () => {
  assert.deepEqual(A.current(null, MON), {week: '2026-12-21', balance: 200, done: []});
  const w = {week: '2026-12-14', balance: 35, done: ['abcdefgh1']};
  assert.equal(A.current(w, MON).balance, 200);
  assert.equal(A.current(w, KZ(12)).balance, 35);
  assert.equal(A.current({week: '2026-12-14', balance: 999}, MON).balance, 200);
});

test('spend takes the cost once per request id', () => {
  let r = A.spend(null, {tool: 'plan', id: 'req-00000001'}, MON);
  assert.equal(r.ok, true);
  assert.equal(r.wallet.balance, 180);
  assert.deepEqual(A.spend(r.wallet, {tool: 'plan', id: 'req-00000001'}, MON), {ok: false, error: 'duplicate'});
  assert.deepEqual(A.spend(r.wallet, {tool: 'nope', id: 'req-00000002'}, MON), {ok: false, error: 'invalid_request'});
  assert.deepEqual(A.spend(r.wallet, {tool: 'plan', id: 'x'}, MON), {ok: false, error: 'invalid_request'});
  let w = r.wallet;
  for (let i = 0; i < 9; i++) w = A.spend(w, {tool: 'plan', id: 'req-1000000' + i}, MON).wallet;
  assert.equal(w.balance, 0);
  assert.deepEqual(A.spend(w, {tool: 'simple', id: 'req-20000000'}, MON), {ok: false, error: 'not_enough'});
});

test('refund gives back once, never above 200', () => {
  const s = A.spend(null, {tool: 'quiz', id: 'req-00000001'}, MON).wallet;
  const r = A.refund(s, {tool: 'quiz', id: 'req-00000001'}, MON);
  assert.equal(r.ok, true);
  assert.equal(r.wallet.balance, 200);
  assert.equal(A.refund(r.wallet, {tool: 'quiz', id: 'req-00000001'}, MON).ok, false, 'not twice');
  assert.equal(A.refund(s, {tool: 'quiz', id: 'req-99999999'}, MON).ok, false, 'not for a request never paid');
  const before = A.spend({week: '2026-12-14', balance: 50, done: []}, {tool: 'plan', id: 'req-00000003'}, KZ(23)).wallet;
  assert.equal(A.refund(before, {tool: 'plan', id: 'req-00000003'}, MON).wallet.balance, 200, 'the new week is already full');
});

test('parse finds the JSON in what the AI wrote', () => {
  assert.deepEqual(A.parse('```json\n{"a":1}\n```'), {a: 1});
  assert.deepEqual(A.parse('Міне жоспар:\n{"a":{"b":2}}\nСәттілік!'), {a: {b: 2}});
  assert.equal(A.parse('no json here'), null);
  assert.equal(A.parse('{broken'), null);
  assert.equal(A.parse('[1,2]'), null);
  assert.equal(A.parse(null), null);
});

const plan = {goals: ['Мақсат 1'], criteria: ['Дескриптор'], stages: [
  {name: 'Басы', minutes: 5, teacher: 'Сәлемдеседі', students: 'Тыңдайды'},
  {name: 'Ортасы', minutes: 30, teacher: 'Түсіндіреді', students: 'Жазады'},
  {name: 'Соңы', minutes: 5, teacher: 'Қорытады', students: 'Жауап береді'}], questions: ['Не?', 'Неге?'], homework: 'Оқу', extra: 'x'};

test('a lesson plan must have every part', () => {
  const p = A.clean.plan(plan);
  assert.equal(p.stages.length, 3);
  assert.equal('extra' in p, false);
  assert.equal(A.clean.plan({...plan, stages: plan.stages.slice(0, 2)}), null);
  assert.equal(A.clean.plan({...plan, goals: []}), null);
  assert.equal(A.clean.plan({...plan, stages: [...plan.stages.slice(0, 2), {...plan.stages[2], minutes: 0}]}), null);
  assert.equal(A.clean.plan({...plan, homework: '   '}), null);
  assert.equal(A.clean.plan({...plan, homework: 'я'.repeat(1201)}), null);
  assert.equal(A.clean.plan(null), null);
  assert.equal(A.clean.plan({...plan, goals: ['  <img src=x onerror=alert(1)>  ']}).goals[0], '<img src=x onerror=alert(1)>', 'kept as plain text');
});

test('a simpler text has a title and paragraphs', () => {
  const s = A.clean.simple({title: 'Сәукеле', paragraphs: ['Бір.', 'Екі.'], words: [{word: 'Ұзату', meaning: 'Қызды күйеуге беру'}]});
  assert.equal(s.paragraphs.length, 2);
  assert.equal(s.words[0].word, 'Ұзату');
  assert.deepEqual(A.clean.simple({title: 'А', paragraphs: ['Бір.', 'Екі.']}).words, []);
  assert.equal(A.clean.simple({title: 'А', paragraphs: ['Бір.']}), null);
  assert.equal(A.clean.simple({title: '', paragraphs: ['Бір.', 'Екі.']}), null);
  assert.equal(A.clean.simple({title: 'А', paragraphs: ['Бір.', 'Екі.'], words: [{word: 'а'}]}), null);
});

test('a quiz has exactly 10 questions with four options', () => {
  const q = i => ({q: 'Сұрақ ' + i, options: ['а', 'ә', 'б', 'в'], answer: i % 4, explain: 'Себебі'});
  const ten = Array.from({length: 10}, (_, i) => q(i));
  assert.equal(A.clean.quiz({questions: ten}).questions.length, 10);
  assert.equal(A.clean.quiz({questions: ten.slice(0, 9)}), null);
  assert.equal(A.clean.quiz({questions: [...ten.slice(0, 9), {...q(9), options: ['а', 'ә', 'б']}]}), null);
  assert.equal(A.clean.quiz({questions: [...ten.slice(0, 9), {...q(9), answer: 4}]}), null);
  assert.equal(A.clean.quiz({questions: [...ten.slice(0, 9), {...q(9), answer: '1'}]}), null);
});

test('the server gets the text of every lesson', async () => {
  const {lessonText} = await import('../server/lesson-text.mjs');
  const {lessonIds} = await import('../server/course-ids.mjs');
  assert.deepEqual(Object.keys(lessonText).sort(), [...lessonIds].sort());
  assert.ok(lessonText.saukele.title);
  assert.ok(lessonText.saukele.paragraphs.length >= 2);
});

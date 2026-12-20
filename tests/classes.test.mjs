import test from 'node:test';
import assert from 'node:assert/strict';
import {handleClasses, cleanResult} from '../server/classes.mjs';

const origin = 'https://sana-history.example';
const clientId = '1234-test.apps.googleusercontent.com';
class MemoryKV {
  map = new Map();
  async get(k, type) { const v = this.map.get(k); return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; }
  async put(k, v) { this.map.set(k, v); }
  async delete(k) { this.map.delete(k); }
  async list({prefix = '', limit = 1000} = {}) { const keys = [...this.map.keys()].filter(k => k.startsWith(prefix)).sort().slice(0, limit).map(name => ({name})); return {keys, list_complete: true}; }
}
const env = () => { const e = {GOOGLE_CLIENT_ID: clientId, ACCOUNTS: new MemoryKV()}; return e; };
const session = async (e, sub = 't-1', name = 'Айгүл Серікқызы') => { const id = (sub === 't-1' ? 'a' : 'b').repeat(64); await e.ACCOUNTS.put('session:' + id, JSON.stringify({sub, name, email: 'teacher@example.com'})); return `sana_session=${id}`; };
const req = (path, method = 'GET', body, headers = {}) => new Request(origin + path, {method, headers: {...(method !== 'GET' ? {origin, 'content-type': 'application/json'} : {}), ...headers}, ...(body !== undefined ? {body: JSON.stringify(body)} : {})});
const result = {score: 15, total: 20, sec: 610, eras: {khanate: [4, 5], soviet: [3, 4]}, wrong: ['khanate-3', 'soviet-2']};

test('only signed-in teachers create classes; codes are short and unambiguous', async () => {
  const e = env();
  assert.equal(await handleClasses(req('/api/other'), e), null);
  assert.equal((await handleClasses(req('/api/class'), {})).status, 503);
  assert.equal((await handleClasses(req('/api/class', 'POST', {name: '11 А'}), e)).status, 401);
  const cookie = await session(e);
  assert.equal((await handleClasses(req('/api/class', 'POST', {name: '11 А'}, {cookie, origin: 'https://evil.example'}), e)).status, 403);
  assert.equal((await handleClasses(req('/api/class', 'POST', {name: '   '}, {cookie}), e)).status, 400);
  const r = await handleClasses(req('/api/class', 'POST', {name: '<b>11 А</b> тарих'}, {cookie}), e);
  assert.equal(r.status, 201);
  const {code, name} = await r.json();
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(name, 'b11 А/b тарих');
  const list = await (await handleClasses(req('/api/class', 'GET', undefined, {cookie}), e)).json();
  assert.deepEqual(list.classes.map(c => c.code), [code]);
});

test('students join with a code and a name, send results only with their own token', async () => {
  const e = env();
  const cookie = await session(e);
  const {code} = await (await handleClasses(req('/api/class', 'POST', {name: '11 Б'}, {cookie}), e)).json();
  assert.equal((await handleClasses(req('/api/class/ZZZZZZ/join', 'POST', {name: 'Әли'}), e)).status, 404);
  const joined = await handleClasses(req(`/api/class/${code.toLowerCase()}/join`, 'POST', {name: '  Әли   Н. '}), e);
  assert.equal(joined.status, 201);
  const {studentId, token, class: cls} = await joined.json();
  assert.equal(cls.teacher, 'Айгүл');
  assert.equal(JSON.stringify([...e.ACCOUNTS.map.values()]).includes(token), false, 'the raw token is not stored');
  assert.equal((await handleClasses(req(`/api/class/${code}/result`, 'POST', {studentId, token: 'f'.repeat(64), result}), e)).status, 403);
  assert.equal((await handleClasses(req(`/api/class/${code}/result`, 'POST', {studentId, token, result: {...result, score: 21}}), e)).status, 400);
  assert.equal((await handleClasses(req(`/api/class/${code}/result`, 'POST', {studentId, token, result}), e)).status, 200);
  const me = await (await handleClasses(req(`/api/class/${code}/me`, 'POST', {studentId, token}), e)).json();
  assert.equal(me.name, 'Әли Н.');
  const view = await (await handleClasses(req(`/api/class/${code}`, 'GET', undefined, {cookie}), e)).json();
  assert.equal(view.students.length, 1);
  assert.equal(view.students[0].results[0].score, 15);
  assert.deepEqual(view.students[0].results[0].wrong, ['khanate-3', 'soviet-2']);
  assert.equal('token' in view.students[0], false);
});

test('a class is visible and editable only by its teacher', async () => {
  const e = env();
  const cookie = await session(e), other = await session(e, 't-2', 'Basqa');
  const {code} = await (await handleClasses(req('/api/class', 'POST', {name: '10 В'}, {cookie}), e)).json();
  const {studentId, token} = await (await handleClasses(req(`/api/class/${code}/join`, 'POST', {name: 'Дана'}), e)).json();
  assert.equal((await handleClasses(req(`/api/class/${code}`), e)).status, 401);
  assert.equal((await handleClasses(req(`/api/class/${code}`, 'GET', undefined, {cookie: other}), e)).status, 404);
  assert.equal((await handleClasses(req(`/api/class/${code}/student/${studentId}`, 'DELETE', undefined, {cookie: other}), e)).status, 404);
  assert.equal((await handleClasses(req(`/api/class/${code}/student/${studentId}`, 'DELETE', undefined, {cookie}), e)).status, 200);
  assert.equal((await handleClasses(req(`/api/class/${code}/me`, 'POST', {studentId, token}), e)).status, 403);
  assert.equal((await handleClasses(req(`/api/class/${code}`, 'DELETE', undefined, {cookie}), e)).status, 200);
  assert.equal((await handleClasses(req(`/api/class/${code}/join`, 'POST', {name: 'X'}), e)).status, 404);
  assert.deepEqual((await (await handleClasses(req('/api/class', 'GET', undefined, {cookie}), e)).json()).classes, []);
});

test('results are validated and trimmed', () => {
  assert.equal(cleanResult(null), null);
  assert.equal(cleanResult({...result, eras: {mars: [1, 2]}}), null);
  assert.equal(cleanResult({...result, eras: {soviet: [5, 4]}}), null);
  assert.deepEqual(cleanResult({...result, wrong: ['x', 'khanate-1', '<script>']}).wrong, ['khanate-1']);
});

const day = (offset = 0) => new Date(Date.now() + 5 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10);
const qs = n => Array.from({length: n}, (_, i) => `colonial-${i + 1}`);
async function classWithStudent(e) {
  const cookie = await session(e);
  const {code} = await (await handleClasses(req('/api/class', 'POST', {name: '9 А'}, {cookie}), e)).json();
  const {studentId, token} = await (await handleClasses(req(`/api/class/${code}/join`, 'POST', {name: 'Дана'}), e)).json();
  return {cookie, code, studentId, token};
}
const setHw = (e, code, cookie, body) => handleClasses(req(`/api/class/${code}/homework`, 'POST', body, {cookie}), e);

test('a teacher sets homework; it is validated', async () => {
  const e = env();
  const {cookie, code} = await classWithStudent(e);
  const good = {lessons: ['stone-botai'], questions: qs(5), due: day(7)};
  const r = await setHw(e, code, cookie, good);
  assert.equal(r.status, 201);
  const {homework} = await r.json();
  assert.match(homework.id, /^[a-f0-9]{16}$/);
  assert.deepEqual([homework.lessons, homework.questions, homework.due], [good.lessons, good.questions, good.due]);
  const view = await (await handleClasses(req(`/api/class/${code}`, 'GET', undefined, {cookie}), e)).json();
  assert.deepEqual(view.homework.map(h => h.id), [homework.id]);
  for (const bad of [{lessons: []}, {lessons: ['stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju']}, {lessons: ['nope']},
    {lessons: ['stone-botai', 'stone-botai']}, {questions: qs(4)}, {questions: qs(21)}, {questions: [...qs(4), 'colonial-1']},
    {questions: [...qs(4), 'mars-1']}, {due: day(-1)}, {due: day(61)}, {due: '2026-13-01'}])
    assert.equal((await setHw(e, code, cookie, {...good, ...bad})).status, 400, JSON.stringify(bad));
  assert.equal((await setHw(e, code, undefined, good)).status, 401);
  assert.equal((await setHw(e, code, await session(e, 't-2', 'Basqa'), good)).status, 404);
  for (let i = 1; i < 30; i++) assert.equal((await setHw(e, code, cookie, good)).status, 201);
  assert.equal((await setHw(e, code, cookie, good)).status, 409);
});

test('students see homework and send their own result', async () => {
  const e = env();
  const {cookie, code, studentId, token} = await classWithStudent(e);
  const {homework} = await (await setHw(e, code, cookie, {lessons: ['stone-botai', 'bronze-steppe'], questions: qs(5), due: day(3)})).json();
  const me = await (await handleClasses(req(`/api/class/${code}/me`, 'POST', {studentId, token}), e)).json();
  assert.deepEqual(me.homework.map(h => h.id), [homework.id]);
  assert.deepEqual(me.mine, {});
  const send = (body, id = homework.id) => handleClasses(req(`/api/class/${code}/homework/${id}/result`, 'POST', body), e);
  const ok = {score: 4, total: 5, wrong: ['colonial-2'], lessons: ['stone-botai']};
  assert.equal((await send({studentId, token: 'f'.repeat(64), result: ok})).status, 403);
  assert.equal((await send({studentId, token, result: ok}, 'a'.repeat(16))).status, 404);
  assert.equal((await send({studentId, token, result: {...ok, total: 6}})).status, 400);
  assert.equal((await send({studentId, token, result: {...ok, score: 6}})).status, 400);
  assert.equal((await send({studentId, token, result: {...ok, wrong: ['soviet-1']}})).status, 400);
  assert.equal((await send({studentId, token, result: {...ok, lessons: ['saka-issyk']}})).status, 400);
  assert.equal((await send({studentId, token, result: ok})).status, 200);
  const first = (await (await handleClasses(req(`/api/class/${code}`, 'GET', undefined, {cookie}), e)).json()).students[0].homework[homework.id];
  assert.deepEqual([first.score, first.total, first.wrong, first.lessons], [4, 5, ['colonial-2'], ['stone-botai']]);
  await new Promise(r => setTimeout(r, 5));
  assert.equal((await send({studentId, token, result: {...ok, lessons: ['stone-botai', 'bronze-steppe']}})).status, 200);
  const again = (await (await handleClasses(req(`/api/class/${code}/me`, 'POST', {studentId, token}), e)).json()).mine[homework.id];
  assert.deepEqual(again.lessons, ['stone-botai', 'bronze-steppe']);
  assert.equal(again.first, first.first);
  assert.ok(again.t > first.t);
});

test('deleting homework or the class removes it', async () => {
  const e = env();
  const {cookie, code, studentId, token} = await classWithStudent(e);
  const {homework} = await (await setHw(e, code, cookie, {lessons: ['stone-botai'], questions: qs(5), due: day(0)})).json();
  assert.equal((await handleClasses(req(`/api/class/${code}/homework/${homework.id}`, 'DELETE', undefined, {cookie: await session(e, 't-2', 'B')}), e)).status, 404);
  assert.equal((await handleClasses(req(`/api/class/${code}/homework/${homework.id}`, 'DELETE', undefined, {cookie}), e)).status, 200);
  assert.deepEqual((await (await handleClasses(req(`/api/class/${code}/me`, 'POST', {studentId, token}), e)).json()).homework, []);
  await setHw(e, code, cookie, {lessons: ['stone-botai'], questions: qs(5), due: day(0)});
  assert.ok(e.ACCOUNTS.map.has('hw:' + code));
  assert.equal((await handleClasses(req(`/api/class/${code}`, 'DELETE', undefined, {cookie}), e)).status, 200);
  assert.equal(e.ACCOUNTS.map.has('hw:' + code), false);
});

/* «Күн сайысы»: the daily class battle */
const battleQs = (n, era = 'soviet') => Array.from({length: n}, (_, i) => ({id: `${era}-${i + 1}`, order: [(i % 4), ...[0, 1, 2, 3].filter(k => k !== i % 4)]}));
const rightOf = q => q.order.indexOf(0);
const setBattle = (e, code, cookie, body) => handleClasses(req(`/api/class/${code}/daybattle`, 'POST', body, {cookie}), e);
const play = (e, code, id, body) => handleClasses(req(`/api/class/${code}/daybattle/${id}/answers`, 'POST', body), e);
const table = (e, code, id, body) => handleClasses(req(`/api/class/${code}/daybattle/${id}/table`, 'POST', body), e);

test('a teacher starts a daily battle; it is validated', async () => {
  const e = env();
  const {cookie, code, studentId, token} = await classWithStudent(e);
  const good = {questions: battleQs(10), due: day(0)};
  const r = await setBattle(e, code, cookie, good);
  assert.equal(r.status, 201);
  const {daybattle} = await r.json();
  assert.match(daybattle.id, /^[a-f0-9]{16}$/);
  assert.deepEqual([daybattle.questions, daybattle.due], [good.questions, good.due]);
  assert.equal((await setBattle(e, code, cookie, {...good, due: day(1)})).status, 201, 'tomorrow is fine');
  for (const bad of [{questions: battleQs(4)}, {questions: battleQs(11)}, {questions: [...battleQs(9), battleQs(1)[0]]},
    {questions: battleQs(10).map((q, i) => i ? q : {...q, id: 'mars-1'})}, {questions: battleQs(10).map((q, i) => i ? q : {...q, order: [0, 0, 1, 2]})},
    {questions: battleQs(10).map((q, i) => i ? q : {...q, order: [0, 1, 2]})}, {due: day(-1)}, {due: day(2)}])
    assert.equal((await setBattle(e, code, cookie, {...good, ...bad})).status, 400, JSON.stringify(bad));
  assert.equal((await setBattle(e, code, undefined, good)).status, 401);
  assert.equal((await setBattle(e, code, await session(e, 't-2', 'Basqa'), good)).status, 404);
  const view = await (await handleClasses(req(`/api/class/${code}`, 'GET', undefined, {cookie}), e)).json();
  assert.equal(view.daybattles.length, 2);
  assert.equal(view.daybattles[1].id, daybattle.id, 'newest first');
  const me = await (await handleClasses(req(`/api/class/${code}/me`, 'POST', {studentId, token}), e)).json();
  assert.equal(me.daybattles.length, 2);
  assert.deepEqual(me.battles, {});
  for (let i = 2; i < 30; i++) assert.equal((await setBattle(e, code, cookie, good)).status, 201);
  assert.equal((await setBattle(e, code, cookie, good)).status, 409);
});

test('a student plays a daily battle once; the server scores it; the class sees the table', async () => {
  const e = env();
  const {cookie, code, studentId, token} = await classWithStudent(e);
  const second = await (await handleClasses(req(`/api/class/${code}/join`, 'POST', {name: 'Әли'}), e)).json();
  const qs5 = battleQs(5);
  const {daybattle} = await (await setBattle(e, code, cookie, {questions: qs5, due: day(0)})).json();
  const answers = qs5.map((q, i) => ({choice: i < 3 ? rightOf(q) : (rightOf(q) + 1) % 4, sec: 5}));
  assert.equal((await play(e, code, daybattle.id, {studentId, token: 'f'.repeat(64), answers})).status, 403);
  assert.equal((await play(e, code, 'a'.repeat(16), {studentId, token, answers})).status, 404);
  assert.equal((await play(e, code, daybattle.id, {studentId, token, answers: answers.slice(1)})).status, 400);
  assert.equal((await play(e, code, daybattle.id, {studentId, token, answers, score: 5})).status, 200);
  const stored = (await (await handleClasses(req(`/api/class/${code}/me`, 'POST', {studentId, token}), e)).json()).battles[daybattle.id];
  assert.deepEqual([stored.score, stored.total, stored.sec, stored.wrong], [3, 5, 25, ['soviet-4', 'soviet-5']], 'a claimed score is ignored');
  assert.equal((await play(e, code, daybattle.id, {studentId, token, answers})).status, 409, 'only once');
  const all = qs5.map(q => ({choice: rightOf(q), sec: 8}));
  assert.equal((await play(e, code, daybattle.id, {studentId: second.studentId, token: second.token, answers: all})).status, 200);
  const t = await (await table(e, code, daybattle.id, {studentId, token})).json();
  assert.deepEqual(t.rows.map(r => [r.name, r.score, r.place, r.me]), [['Әли', 5, 1, false], ['Дана', 3, 2, true]]);
  assert.equal('id' in t.rows[0] || 'token' in t.rows[0], false, 'no ids or tokens in the table');
  assert.equal((await table(e, code, daybattle.id, {studentId, token: 'f'.repeat(64)})).status, 403);
  const view = await (await handleClasses(req(`/api/class/${code}`, 'GET', undefined, {cookie}), e)).json();
  assert.equal(view.students.find(s => s.name === 'Әли').battles[daybattle.id].score, 5);
});

test('a battle past its day cannot be played, but its table can be seen; deleting removes it', async () => {
  const e = env();
  const {cookie, code, studentId, token} = await classWithStudent(e);
  const {daybattle} = await (await setBattle(e, code, cookie, {questions: battleQs(5), due: day(0)})).json();
  const list = JSON.parse(e.ACCOUNTS.map.get('daybattle:' + code));
  list[0].due = day(-1);
  e.ACCOUNTS.map.set('daybattle:' + code, JSON.stringify(list));
  const answers = battleQs(5).map(() => ({choice: 0, sec: 3}));
  assert.equal((await play(e, code, daybattle.id, {studentId, token, answers})).status, 410);
  assert.equal((await table(e, code, daybattle.id, {studentId, token})).status, 200);
  assert.equal((await handleClasses(req(`/api/class/${code}/daybattle/${daybattle.id}`, 'DELETE', undefined, {cookie: await session(e, 't-2', 'B')}), e)).status, 404);
  assert.equal((await handleClasses(req(`/api/class/${code}/daybattle/${daybattle.id}`, 'DELETE', undefined, {cookie}), e)).status, 200);
  assert.equal((await play(e, code, daybattle.id, {studentId, token, answers})).status, 404);
  await setBattle(e, code, cookie, {questions: battleQs(5), due: day(0)});
  assert.equal((await handleClasses(req(`/api/class/${code}`, 'DELETE', undefined, {cookie}), e)).status, 200);
  assert.equal(e.ACCOUNTS.map.has('daybattle:' + code), false);
});

/* homework with the teacher's own (AI-made, checked and fixed) questions */
const aiQ = n => Array.from({length: n}, (_, i) => ({q: `Сұрақ ${i + 1}?`, options: ['А', 'Ә', 'Б', 'В'], answer: i % 4, explain: 'Себебі мәтінде солай.'}));
const checkTeacher = (e, sub = 't-1') => e.ACCOUNTS.put('user:' + sub, JSON.stringify({sub, teacher: Date.now()}));

test('only a checked teacher sets homework with their own questions; they are validated', async () => {
  const e = env();
  const {cookie, code, studentId, token} = await classWithStudent(e);
  const good = {lessons: ['stone-botai'], custom: aiQ(10), lang: 'kk', due: day(7)};
  const refused = await setHw(e, code, cookie, good);
  assert.equal(refused.status, 403);
  assert.equal((await refused.json()).error, 'not_teacher');
  assert.equal(await e.ACCOUNTS.get('hw:' + code), null);
  await checkTeacher(e);
  const r = await setHw(e, code, cookie, {...good, custom: [{q: '  Ботай\u0000 қонысы   қай жерде? ', options: [' Солтүстікте ', 'Оңтүстікте', 'Батыста', 'Шығыста'], answer: 0, explain: ''}, ...aiQ(4)]});
  assert.equal(r.status, 201);
  const {homework} = await r.json();
  assert.deepEqual(homework.questions, ['t1', 't2', 't3', 't4', 't5']);
  assert.equal(homework.lang, 'kk');
  assert.deepEqual(homework.custom[0], {q: 'Ботай қонысы қай жерде?', options: ['Солтүстікте', 'Оңтүстікте', 'Батыста', 'Шығыста'], answer: 0, explain: ''});
  const one = {q: 'Q?', options: ['a', 'b', 'c', 'd'], answer: 1, explain: ''};
  for (const bad of [{custom: aiQ(4)}, {custom: aiQ(11)}, {custom: [...aiQ(4), {...one, answer: 4}]}, {custom: [...aiQ(4), {...one, options: ['a', 'a', 'c', 'd']}]},
    {custom: [...aiQ(4), {...one, options: ['a', 'b', 'c']}]}, {custom: [...aiQ(4), {...one, q: 'я'.repeat(401)}]}, {custom: [...aiQ(4), {...one, q: '   '}]},
    {custom: [...aiQ(4), {...one, options: ['a', 'b', 'c', 'д'.repeat(201)]}]}, {custom: [...aiQ(4), {...one, explain: 'е'.repeat(601)}]},
    {lang: 'en'}, {lang: undefined}, {questions: qs(5)}, {custom: 'nope'}])
    assert.equal((await setHw(e, code, cookie, {...good, ...bad})).status, 400, JSON.stringify(bad).slice(0, 80));
  await e.ACCOUNTS.put('user:t-1', JSON.stringify({sub: 't-1', teacher: Date.now(), blocked: Date.now()}));
  assert.equal((await setHw(e, code, cookie, good)).status, 403);
  /* a student answers them like any homework */
  const send = result => handleClasses(req(`/api/class/${code}/homework/${homework.id}/result`, 'POST', {studentId, token, result}), e);
  assert.equal((await send({score: 4, total: 5, wrong: ['colonial-2'], lessons: []})).status, 400);
  assert.equal((await send({score: 4, total: 5, wrong: ['t2'], lessons: ['stone-botai']})).status, 200);
  const me = await (await handleClasses(req(`/api/class/${code}/me`, 'POST', {studentId, token}), e)).json();
  assert.equal(me.homework[0].custom.length, 5);
  assert.deepEqual(me.mine[homework.id].wrong, ['t2']);
});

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

/* ---------- the live battle ---------- */
const L = B.live;
const tenQ = () => B.pick({eras: [], count: 10, bank, rand: seeded(11)});
const right = q => B.rightAt(q.order), wrongOf = q => (B.rightAt(q.order) + 1) % 4;
const game = () => {
  const s = L.create('K7M2QX');
  L.join(s, {id: 'a1', name: 'Әли'}); L.join(s, {id: 'b2', name: 'Дана'}); L.join(s, {id: 'c3', name: 'Ерлан'});
  return s;
};

test('a valid set of live questions: 5, 10 or 15 distinct UNT ids, each order a permutation', () => {
  assert.ok(B.validQuestions(tenQ()));
  assert.ok(!B.validQuestions(tenQ().slice(0, 9)), 'nine is not a battle size');
  const twice = tenQ(); twice[1] = {...twice[0]};
  assert.ok(!B.validQuestions(twice), 'a question twice');
  const badOrder = tenQ(); badOrder[0] = {...badOrder[0], order: [0, 0, 1, 2]};
  assert.ok(!B.validQuestions(badOrder));
  const badId = tenQ(); badId[0] = {...badId[0], id: 'mars-1'};
  assert.ok(!B.validQuestions(badId));
  assert.ok(!B.validQuestions('nope'));
});

test('players join the lobby; a kicked one cannot come back; a returning one keeps the score; 80 at most', () => {
  const s = game();
  assert.equal(s.phase, 'lobby');
  assert.equal(s.players.length, 3);
  L.start(s, tenQ(), 0);
  L.answer(s, 'a1', {k: 0, choice: right(s.questions[0])}, 2000);
  assert.equal(L.join(s, {id: 'a1', name: 'Әли Н.'}), 'ok');
  assert.equal(s.players.length, 3);
  assert.equal(s.players.find(p => p.id === 'a1').score, 950);
  assert.equal(s.players.find(p => p.id === 'a1').name, 'Әли Н.');
  L.kick(s, 'b2');
  assert.equal(s.players.length, 2);
  assert.equal(L.join(s, {id: 'b2', name: 'Дана'}), 'kicked');
  const big = L.create('K7M2QX');
  for (let i = 0; i < 80; i++) assert.equal(L.join(big, {id: 'p' + i, name: 'P' + i}), 'ok');
  assert.equal(L.join(big, {id: 'late', name: 'Late'}), 'full');
});

test('points: 1000 for an instant right answer, 500 at the last second, 0 when wrong; one answer a question', () => {
  assert.equal(L.points(0), 1000);
  assert.equal(L.points(20000), 500);
  assert.equal(L.points(4000), 900);
  assert.equal(L.points(30000), 500);
  const s = game(), qs = tenQ();
  assert.equal(L.answer(s, 'a1', {k: 0, choice: 0}, 0), 'closed', 'no answers in the lobby');
  assert.ok(L.start(s, qs, 1000));
  assert.equal(s.phase, 'question');
  assert.equal(s.deadline, 21000);
  assert.equal(L.answer(s, 'a1', {k: 0, choice: right(qs[0])}, 1000), 'ok');
  assert.equal(L.answer(s, 'a1', {k: 0, choice: wrongOf(qs[0])}, 1500), 'answered');
  assert.equal(L.answer(s, 'b2', {k: 0, choice: wrongOf(qs[0])}, 5000), 'ok');
  assert.equal(L.answer(s, 'zz', {k: 0, choice: 1}, 5000), 'unknown');
  assert.equal(L.answer(s, 'c3', {k: 0, choice: 7}, 5000), 'invalid');
  assert.equal(L.answer(s, 'c3', {k: 3, choice: 1}, 5000), 'stale');
  assert.equal(L.answer(s, 'c3', {k: 0, choice: 1}, 22001), 'late', 'more than a second after the deadline');
  assert.equal(L.answer(s, 'c3', {k: 0, choice: right(qs[0])}, 21800), 'ok', 'the second after the deadline is for the network');
  const [a, b, c] = s.players;
  assert.deepEqual([a.score, b.score, c.score], [1000, 0, 500]);
  assert.equal(c.answers[0].ms, 20000, 'time is capped at 20 seconds');
  assert.ok(L.allAnswered(s));
});

test('the reveal fills missed answers and counts each option; next goes on, then to the final', () => {
  const s = game(), qs = tenQ().slice(0, 5);
  L.start(s, qs, 0);
  L.answer(s, 'a1', {k: 0, choice: right(qs[0])}, 2000);
  L.answer(s, 'b2', {k: 0, choice: right(qs[0])}, 4000);
  assert.ok(!L.allAnswered(s));
  L.reveal(s);
  assert.equal(s.phase, 'reveal');
  assert.deepEqual(s.players[2].answers[0], {choice: -1, ms: 20000, points: 0});
  const v = L.view(s, {role: 'host'}, 5000);
  assert.equal(v.right, right(qs[0]));
  assert.equal(v.counts[right(qs[0])], 2);
  assert.equal(v.counts.reduce((x, y) => x + y), 2, 'a missed answer counts for no option');
  for (let k = 1; k < 5; k++) { L.next(s, k * 30000); assert.equal(s.phase, 'question'); assert.equal(s.k, k); L.reveal(s); }
  L.next(s, 200000);
  assert.equal(s.phase, 'final');
  assert.ok(L.start(s, tenQ(), 300000), 'one more round from the final');
  assert.equal(s.round, 2);
  assert.ok(s.players.every(p => p.score === 0 && p.time === 0 && p.answers.length === 0));
  assert.ok(!L.start(s, tenQ(), 300000), 'not in the middle of a question');
});

test('the table: points first, then less time on right answers; the hardest questions', () => {
  const s = game(), qs = tenQ().slice(0, 5);
  L.start(s, qs, 0);
  L.answer(s, 'a1', {k: 0, choice: right(qs[0])}, 4000);
  L.answer(s, 'b2', {k: 0, choice: right(qs[0])}, 4000);
  L.answer(s, 'c3', {k: 0, choice: wrongOf(qs[0])}, 1000);
  L.reveal(s); L.next(s, 30000);
  L.answer(s, 'a1', {k: 1, choice: wrongOf(qs[1])}, 31000);
  L.answer(s, 'b2', {k: 1, choice: wrongOf(qs[1])}, 31000);
  L.reveal(s);
  const t = L.table(s);
  assert.deepEqual(t.map(r => [r.score, r.right, r.sec, r.place]), [[900, 1, 4, 1], [900, 1, 4, 1], [0, 0, 0, 3]], 'the same points and time share a place');
  assert.equal(t[2].name, 'Ерлан');
  assert.deepEqual(L.hardest(s), [{id: qs[1].id, wrong: 3, n: 3}]);
  while (s.phase !== 'final') { L.next(s, 50000); L.reveal(s); }
  assert.ok(L.start(s, qs, 100000));
  L.answer(s, 'a1', {k: 0, choice: right(qs[0])}, 102000);
  L.answer(s, 'b2', {k: 0, choice: right(qs[0])}, 102000);
  L.answer(s, 'c3', {k: 0, choice: right(qs[0])}, 101000);
  L.reveal(s); L.next(s, 130000);
  L.answer(s, 'a1', {k: 1, choice: right(qs[1])}, 131000);
  L.answer(s, 'c3', {k: 1, choice: right(qs[1])}, 133000);
  assert.deepEqual(L.table(s).map(r => [r.name, r.score]), [['Әли', 1925], ['Ерлан', 1900], ['Дана', 950]], 'the new round starts from zero');
});

test('a view never shows the right answer during a question; the host sees the players, a player sees itself', () => {
  const s = game(), qs = tenQ();
  const lobby = L.view(s, {role: 'host'}, 0);
  assert.equal(lobby.phase, 'lobby');
  assert.deepEqual(lobby.list.map(p => p.name), ['Әли', 'Дана', 'Ерлан']);
  assert.equal(lobby.q, null);
  L.start(s, qs, 1000);
  L.answer(s, 'a1', {k: 0, choice: right(qs[0])}, 3000);
  for (const who of [{role: 'host'}, {role: 'player', id: 'a1'}, {role: 'player', id: 'b2'}]) {
    const v = L.view(s, who, 6000);
    assert.equal(v.type, 'state');
    assert.ok(!('right' in v) && !('counts' in v), 'no right answer before the reveal');
    assert.deepEqual(v.q, {id: qs[0].id, order: qs[0].order});
    assert.equal(v.left, 15000);
    assert.equal(v.answered, 1);
    assert.equal(v.players, 3);
    assert.equal(v.total, 10);
  }
  const me = L.view(s, {role: 'player', id: 'a1'}, 6000).me;
  assert.equal(me.choice, right(qs[0]));
  assert.ok(!('points' in me) || me.points === null, 'no points before the reveal');
  assert.ok(!('list' in L.view(s, {role: 'player', id: 'a1'}, 6000)), 'a player does not get the list');
  L.reveal(s);
  const after = L.view(s, {role: 'player', id: 'a1'}, 8000);
  assert.equal(after.me.points, 950);
  assert.equal(after.me.place, 1);
  assert.equal(after.me.of, 3);
  assert.equal(after.top.length, 3);
  for (let k = 1; k < 10; k++) { L.next(s, k * 30000); L.reveal(s); }
  L.next(s, 400000);
  const fin = L.view(s, {role: 'host'}, 400000), finP = L.view(s, {role: 'player', id: 'b2'}, 400000);
  assert.equal(fin.phase, 'final');
  assert.equal(fin.rows.length, 3);
  assert.ok(Array.isArray(fin.hardest));
  assert.ok(!('rows' in finP) && !('hardest' in finP));
  assert.equal(finP.top.length, 3);
  assert.equal(finP.me.of, 3);
  assert.equal(L.view(s, {role: 'player', id: 'nobody'}, 0).me, null);
});

/* The ЕНТ question bank: its size, its shape, and that saved question ids keep their meaning. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const load = files => { const window = {}, ctx = vm.createContext({window}); window.window = window;
  for (const f of files) new vm.Script(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), {filename: f}).runInContext(ctx); return window; };
const {QUESTIONS, ERAS} = load(['ent-data.js']).SANA_ENT_DATA;
const byId = new Map(QUESTIONS.map(q => [q.id, q]));

test('five hundred questions, fifty or more in every era', () => {
  assert.ok(QUESTIONS.length >= 500, String(QUESTIONS.length));
  for (const era of Object.keys(ERAS)) assert.ok(QUESTIONS.filter(q => q.era === era).length >= 50, era);
  assert.equal(byId.size, QUESTIONS.length);
});

test('every question has four different answers and an explanation in the three languages', () => {
  for (const q of QUESTIONS) {
    assert.equal(q.a.length, 4, q.id);
    for (const L of [0, 1, 2]) {
      assert.ok(q.q[L]?.trim() && q.x[L]?.trim(), q.id);
      assert.equal(new Set(q.a.map(a => a[L]?.trim().toLowerCase())).size, 4, `${q.id}: ${q.a.map(a => a[L])}`);
    }
  }
});

test('no question is asked twice', () => {
  for (const L of [0, 1, 2]) {
    const seen = new Map();
    for (const q of QUESTIONS) { const k = q.q[L].toLowerCase(); assert.ok(!seen.has(k), `${seen.get(k)} and ${q.id}: ${k}`); seen.set(k, q.id); }
  }
});

test('the ids saved in homework and mistakes still name the same questions', () => {
  const answer = {'ancient-1': 'Одними из самых ранних свидетельств одомашнивания лошади', 'ancient-15': 'В Каратау', 'medieval-29': '2003', 'khanate-30': '«Жеті жарғы»',
    'colonial-32': 'Мухамеджан Сералин', 'soviet-30': 'За книгу о восстании Кенесары', 'independent-22': 'На референдуме 15 марта 2026 года'};
  for (const [id, a] of Object.entries(answer)) assert.equal(byId.get(id).a[0][1], a, id);
});

test('the length of an answer does not give the right one away', () => {
  for (const L of [0, 1, 2]) {
    const longest = QUESTIONS.filter(q => q.a[0][L].length > Math.max(...q.a.slice(1).map(a => a[L].length))).length;
    assert.ok(longest / QUESTIONS.length < 0.42, `${L}: the right answer is the longest in ${longest} of ${QUESTIONS.length}`);
  }
});

test('the links lead to lessons that exist', () => {
  const course = fs.readFileSync(new URL('../school-grades.js', import.meta.url), 'utf8');
  for (const q of QUESTIONS) if (q.link?.startsWith('#lesson/')) assert.match(course + ' kinship-words erulik ', new RegExp(`[' ;]${q.link.slice(8)} `), q.id);
});

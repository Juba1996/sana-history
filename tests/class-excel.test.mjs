/* The class report in Excel: what the sheets say (class-excel.js) and that the file is a sound .xlsx (xlsx.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../homework-core.js';

const window = {SANA_I18N: {lang: 'ru', pick: (kk, ru) => ru}};
const ctx = vm.createContext({window, TextEncoder, Uint8Array, DataView, SANA_HOMEWORK_CORE: globalThis.SANA_HOMEWORK_CORE});
for (const f of ['ent-data.js', 'xlsx.js', 'class-excel.js']) new vm.Script(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), {filename: f}).runInContext(ctx);
const X = window.SANA_XLSX, R = window.SANA_CLASS_EXCEL, ent = window.SANA_ENT_DATA;

const NOW = Date.parse('2026-12-23T10:00:00Z'), at = s => Date.parse(s);
const HW = (id, due, over = {}) => ({id, lessons: ['stone-botai'], questions: ['ancient-1', 'ancient-2', 'ancient-3', 'ancient-4', 'ancient-5'], due, created: at('2026-12-01T00:00:00Z'), ...over});
const data = {class: {code: 'ABCDEF', name: '9 «А»', created: 0},
  homework: [HW('new', '2026-12-30'), HW('own', '2026-12-20', {questions: ['t1', 't2', 't3', 't4', 't5'], created: at('2026-12-05T00:00:00Z'),
    custom: [1, 2, 3, 4, 5].map(n => ({q: 'Свой вопрос ' + n, options: ['а' + n, 'б', 'в', 'г'], answer: 0, explain: ''}))}), HW('old', '2026-12-10')],
  students: [
    {id: 'a', name: 'Айша', joined: at('2026-12-01T05:00:00Z'), results: [
      {t: at('2026-12-02T20:30:00Z'), score: 10, total: 20, sec: 60, eras: {ancient: [1, 5], soviet: [9, 15]}, wrong: ['ancient-1', 'ancient-2']},
      {t: at('2026-12-09T05:00:00Z'), score: 16, total: 20, sec: 60, eras: {ancient: [2, 5], soviet: [14, 15]}, wrong: ['ancient-1']}],
      homework: {old: {first: at('2026-12-08T05:00:00Z'), t: 1, score: 4, total: 5, wrong: ['ancient-1'], lessons: ['stone-botai']},
        own: {first: at('2026-12-21T05:00:00Z'), t: 1, score: 2, total: 5, wrong: ['t1', 't2', 't3'], lessons: ['stone-botai']}}},
    {id: 'b', name: '=2+2', joined: at('2026-12-01T05:00:00Z'), results: [], homework: {old: {first: at('2026-12-09T05:00:00Z'), t: 1, score: 5, total: 5, wrong: [], lessons: []}}},
    {id: 'c', name: 'Поздний <Ли> & Ко', joined: at('2026-12-15T05:00:00Z'), results: [], homework: {}}]};
const build = (over = {}) => R.sheets({data: {...data, ...over}, ent, lessonTitle: id => 'Урок ' + id, lang: 'ru', now: NOW});
const val = c => c && typeof c === 'object' ? c.v : c;
const text = s => s.rows.map(r => r.map(c => val(c) ?? ''));
const find = (s, name) => text(s).find(r => r.includes(name));
const col = (s, title) => { const head = text(s).find(r => r.includes(title)); assert.ok(head, title); return head.indexOf(title); };

test('five sheets with short names', () => {
  assert.equal(build().map(s => s.name).join(), 'Сводка,Задания,Тесты ЕНТ,Периоды,Ошибки');
});

test('the summary counts homework and mock tests of every student', () => {
  const [s] = build(), a = find(s, 'Айша'), b = find(s, '=2+2'), c = find(s, 'Поздний <Ли> & Ко');
  assert.equal(a[col(s, 'Задано')], 3); assert.equal(a[col(s, 'Сделано')], 2); assert.equal(a[col(s, 'Сдано поздно')], 1); assert.equal(a[col(s, 'Долги')], 0);
  assert.ok(Math.abs(a[col(s, 'Балл за задания')] - 0.6) < 1e-9);
  assert.equal(a[col(s, 'Тестов ЕНТ')], 2); assert.ok(Math.abs(a[col(s, 'Балл за тесты')] - 0.65) < 1e-9);
  assert.equal(a[col(s, 'Лучший тест')], 0.8); assert.match(a[col(s, 'Слабый период')], /^Древность/);
  /* the questions are answered but the lesson is not: not done yet; one homework is overdue */
  assert.equal(b[col(s, 'Сделано')], 0); assert.equal(b[col(s, 'Долги')], 1); assert.equal(b[col(s, 'Балл за задания')], 1); assert.equal(b[col(s, 'Балл за тесты')], '');
  /* joined on 15 December: the homework due on the 10th is not theirs */
  assert.equal(c[col(s, 'Задано')], 2); assert.equal(c[col(s, 'Долги')], 1);
  assert.ok(text(s).flat().some(x => /9 «А»/.test(x)));
});

test('the homework grid reads like a register, the oldest homework first', () => {
  const s = build()[1], a = find(s, 'Айша'), b = find(s, '=2+2'), c = find(s, 'Поздний <Ли> & Ко');
  assert.deepEqual([...a.slice(2, 5)], [0.8, 0.4, 'ещё есть время']);
  assert.deepEqual([...b.slice(2, 5)], [1, 'не сдано', 'ещё есть время']);
  assert.deepEqual([...c.slice(2, 5)], ['не был в классе', 'не сдано', 'ещё есть время']);
  const cell = (n, i) => s.rows.find(r => r.some(x => val(x) === n))[i];
  assert.equal(cell('Айша', 3).s, 'late'); assert.ok(R.styles().lateUnread); assert.equal(cell('=2+2', 2).s, 'unread');
});

test('every mock test is a row with its day in Kazakhstan', () => {
  const s = build()[2], rows = s.rows.filter(r => r.some(c => val(c) === 'Айша'));
  assert.equal(rows.length, 2);
  assert.equal(rows[0].find(c => c?.s === 'date').v, X.day(at('2026-12-02T20:30:00Z')));
  assert.equal(X.day(at('2026-12-02T20:30:00Z')), 46359); // 3 December 2026
});

test('periods and mistakes', () => {
  const [, , , eras, miss] = build(), a = find(eras, 'Айша');
  assert.equal(a[col(eras, 'Древность')], 0.3); assert.ok(Math.abs(a[col(eras, 'Советский период')] - 23 / 30) < 1e-9); assert.equal(a[col(eras, 'Казахское ханство')], '');
  const rows = text(miss), first = rows.find(r => r.includes(ent.QUESTIONS.find(q => q.id === 'ancient-1').q[1]));
  assert.equal(first[col(miss, 'Всего')], 3); assert.equal(first[col(miss, 'В тестах')], 2); assert.equal(first[col(miss, 'В заданиях')], 1);
  assert.ok(first.includes('Одними из самых ранних свидетельств одомашнивания лошади'));
  assert.ok(rows.some(r => r.includes('Свой вопрос 1') && r.includes('а1')));
});

test('an empty class still makes a file', () => {
  const sheets = build({students: [], homework: []});
  assert.equal(sheets.length, 5); assert.ok(X.build(sheets).length > 1000);
});

/* reads a zip without compression */
function unzip(bytes) {
  const b = Buffer.from(bytes), out = {}; let i = 0;
  while (b.readUInt32LE(i) === 0x04034b50) { const size = b.readUInt32LE(i + 18), n = b.readUInt16LE(i + 26), e = b.readUInt16LE(i + 28), start = i + 30 + n + e;
    out[b.toString('utf8', i + 30, i + 30 + n)] = b.toString('utf8', start, start + size); i = start + size; }
  return out;
}
test('the file: safe text, no formulas from names, every part present', () => {
  const files = unzip(X.build(build()));
  for (const f of ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet5.xml']) assert.ok(files[f], f);
  const all = Object.values(files).join('');
  assert.match(all, /Поздний &lt;Ли&gt; &amp; Ко/); assert.match(all, /t="inlineStr"[^>]*><is><t[^>]*>=2\+2</); assert.doesNotMatch(all, /<f>=?2\+2/);
  assert.doesNotMatch(all, /NaN|undefined|Infinity/);
});

test('sheet names and control characters', () => {
  const files = unzip(X.build([{name: 'a/b:c*d?[e]\\' + 'x'.repeat(40), rows: [['a\u0001b']]}, {name: 'a b', rows: []}]));
  const names = [...files['xl/workbook.xml'].matchAll(/<sheet name="([^"]*)"/g)].map(m => m[1]);
  assert.ok(names.every(n => n.length <= 31 && !/[\][*?:/\\]/.test(n))); assert.match(files['xl/worksheets/sheet1.xml'], />ab</);
});

test('the file name is Latin', () => { assert.equal(R.fileName('9 «Ә» сынып', NOW), 'SANA-9-a-synyp-2026-12-23.xlsx'); assert.equal(R.fileName('***', NOW), 'SANA-class-2026-12-23.xlsx'); });

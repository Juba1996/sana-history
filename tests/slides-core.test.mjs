/* Building the slides of a lesson: slides-core.js on its own, in a vm. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const window = {};
vm.runInContext(fs.readFileSync(new URL('../slides-core.js', import.meta.url), 'utf8'), vm.createContext({window}), {filename: 'slides-core.js'});
const C = window.SANA_SLIDES_CORE, plain = x => JSON.parse(JSON.stringify(x)); // arrays from the vm are of another realm
const S = {build: (...a) => plain(C.build(...a)), bullets: (...a) => plain(C.bullets(...a)), label: C.label};
const words = s => s.split(/\s+/).filter(Boolean).length;

const lesson = (extra = {}) => ({id: 'saka-issyk', title: 'Есік қорғаны', period: 'Б.з.б. I мыңжылдық', summary: 'Алтын адамның киімі қалай қалпына келді?',
  paragraphs: ['Бірінші сөйлем. Екінші сөйлем.', 'Үшінші абзац. Тағы бір сөйлем.'],
  question: 'Не үшін?', options: ['А нұсқа', 'Б нұсқа', 'В нұсқа'], correct: 1, explanation: 'Себебі солай.',
  practice: {question: 'Қайсысы?', options: ['Бір', 'Екі'], correct: 0, explanation: 'Біріншісі.'},
  source: {label: 'Музей', url: 'https://example.kz'}, ...extra});
const deep = {sections: [{h: 'Сақтар кімдер?', p: ['Сақтар ежелгі тайпалар. Олар далада өмір сүрді.', 'Гректер оларды скифтер деді.']},
  {h: 'Есік қорғаны', p: ['Қорған 1970 жылы зерттелді.']}],
  terms: [['Оба', 'қорған'], ['Аң стилі', 'өнер тәсілі']], sources: [{label: 'Оқулық', url: 'https://okulyk.kz/1'}]};
const people = [{name: 'Тұмар', image: 'assets/face-early-tomiris.webp'}];
const item = (extra = {}) => ({lesson: lesson(), art: 'assets/era-ancient.webp', deep, people, ...extra});

test('a lesson with Терең gives title, hook, one slide per section, people, terms, questions, answers, sources', () => {
  const s = S.build([item()], 'kk');
  assert.deepEqual(s.map(x => x.kind), ['title', 'hook', 'text', 'text', 'people', 'terms', 'question', 'answer', 'question', 'answer', 'sources']);
  assert.equal(s[0].title, 'Есік қорғаны');
  assert.equal(s[0].image, 'assets/era-ancient.webp');
  assert.equal(s[2].title, 'Сақтар кімдер?');
  assert.equal(s[2].notes, 'Сақтар ежелгі тайпалар. Олар далада өмір сүрді.\n\nГректер оларды скифтер деді.');
  assert.deepEqual([...s[2].bullets], ['Сақтар ежелгі тайпалар.', 'Олар далада өмір сүрді.', 'Гректер оларды скифтер деді.']); // first sentences are chosen first, then shown in reading order
  assert.deepEqual([...s[5].terms].map(t => [...t]), [['Оба', 'қорған'], ['Аң стилі', 'өнер тәсілі']]);
  assert.equal(s[8].title, S.label('practice', 'kk'));
  assert.deepEqual(s[10].sources.map(x => x.label), ['Музей', 'Оқулық']);
  assert.ok(s.every(x => x.lesson === 'saka-issyk'));
});

test('without Терең every paragraph is a slide titled "<title> · n/N"', () => {
  const s = S.build([item({deep: null, people: []})], 'kk').filter(x => x.kind === 'text');
  assert.deepEqual(s.map(x => x.title), ['Есік қорғаны · 1/2', 'Есік қорғаны · 2/2']);
  assert.equal(s[1].notes, 'Үшінші абзац. Тағы бір сөйлем.');
});

test('every text slide has at most 4 bullets and 60 words', () => {
  const long = Array.from({length: 90}, (_, i) => 'сөз' + i).join(' ') + '.';
  const b = S.bullets([long]);
  assert.equal(b.length, 1);
  assert.equal(words(b[0]), 60);
  assert.ok(b[0].endsWith('…'));
  const many = Array.from({length: 6}, (_, i) => `Абзац ${i}. Екінші сөйлем ${i}.`);
  const m = S.bullets(many);
  assert.ok(m.length <= 4 && words(m.join(' ')) <= 60);
  const all = S.build([item({deep: {...deep, sections: [{h: 'Ұзын', p: [long, ...many]}]}})], 'kk').filter(x => x.kind === 'text');
  for (const x of all) assert.ok(x.bullets.length <= 4 && words(x.bullets.join(' ')) <= 60, x.title);
});

test('no practice, no people, no terms: those slides are left out', () => {
  const s = S.build([item({lesson: lesson({practice: undefined, source: undefined}), people: [], deep: {...deep, terms: [], sources: []}})], 'kk');
  assert.deepEqual(s.map(x => x.kind), ['title', 'hook', 'text', 'text', 'question', 'answer']);
});

test('in English Терең is not used', () => {
  const s = S.build([item()], 'en');
  assert.deepEqual(s.map(x => x.kind), ['title', 'hook', 'text', 'text', 'question', 'answer', 'question', 'answer', 'sources']);
  assert.equal(s[2].title, 'Есік қорғаны · 1/2');
  assert.deepEqual(s.at(-1).sources.map(x => x.label), ['Музей']);
  assert.equal(s[1].title, 'Lesson question');
});

test('the answer slide names the right option and the explanation', () => {
  const s = S.build([item()], 'ru');
  const q = s.find(x => x.kind === 'question'), a = s[s.indexOf(q) + 1];
  assert.deepEqual([...q.options], ['А нұсқа', 'Б нұсқа', 'В нұсқа']);
  assert.equal(q.explanation, undefined);
  assert.equal(a.kind, 'answer');
  assert.equal(a.correct, 1);
  assert.equal(a.explanation, 'Себебі солай.');
  assert.equal(a.title, 'Ответ');
});

test('two lessons follow each other', () => {
  const second = {lesson: lesson({id: 'usun-kangju', title: 'Үйсіндер'}), art: 'assets/x.webp', deep: null, people: []};
  const s = S.build([item(), second], 'kk');
  const end = s.findIndex(x => x.kind === 'sources');
  assert.equal(s[end + 1].kind, 'title');
  assert.equal(s[end + 1].lesson, 'usun-kangju');
  assert.ok(s.slice(end + 1).every(x => x.lesson === 'usun-kangju'));
});

test('abbreviations do not end a sentence', () => {
  assert.deepEqual(S.bullets(['Б.з.б. VIII–III ғасырларда сақтар өмір сүрді. Кейін үйсіндер келді.']), ['Б.з.б. VIII–III ғасырларда сақтар өмір сүрді.', 'Кейін үйсіндер келді.']);
  assert.deepEqual(S.bullets(['В XV в. Керей и Жанибек ушли. В 1465 г. Ханство возникло, т.е. Это было.']), ['В XV в. Керей и Жанибек ушли.', 'В 1465 г. Ханство возникло, т.е. Это было.']);
  assert.deepEqual(S.bullets(['1465 ж. Керей көшті. Хандық құрылды.']), ['1465 ж. Керей көшті.', 'Хандық құрылды.']);
});

test('a source named twice is listed once', () => {
  const twice = {...deep, sources: [{label: 'Музей', url: 'https://example.kz'}, {label: 'Оқулық', url: 'https://okulyk.kz/1'}]};
  assert.deepEqual(S.build([item({deep: twice})], 'kk').at(-1).sources.map(x => x.label), ['Музей', 'Оқулық']);
});

/* A lesson as a book, fact cards and a topic game: lesson-formats-core.js on its own, in a vm. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const window = {};
vm.runInContext(fs.readFileSync(new URL('../lesson-formats-core.js', import.meta.url), 'utf8'), vm.createContext({window}), {filename: 'lesson-formats-core.js'});
const C = window.SANA_FORMATS_CORE, plain = x => JSON.parse(JSON.stringify(x)); // arrays from the vm are of another realm
const deepDir = new URL('../deep/', import.meta.url);
const deepFiles = fs.readdirSync(deepDir).filter(f => f.endsWith('.json') && f !== 'index.json');
const entry = id => JSON.parse(fs.readFileSync(new URL(id + '.json', deepDir), 'utf8'));
const seeded = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const words = n => Array.from({length: n}, (_, i) => 'сөз' + i).join(' ');

test('simple dates become year spans', () => {
  assert.deepEqual(plain(C.years('1242')), [1242, 1242]);
  assert.deepEqual(plain(C.years('1242 ж.')), [1242, 1242]);
  assert.deepEqual(plain(C.years('б.з.б. 530')), [-530, -530]);
  assert.deepEqual(plain(C.years('1931–1933 жж.')), [1931, 1933]);
  assert.deepEqual(plain(C.years('1931-1933')), [1931, 1933]);
  assert.deepEqual(plain(C.years('1990-жж.')), [1990, 1999]);
  for (const y of ['XIV ғ. басы', '870 шамасы', '1518 немесе 1523', 'б.з.б. II мың.', '1465 (хижра 870)', '1242 ж. кейін', '1950-жж. соңы', 'VI ғ. 50–70 жж.'])
    assert.equal(C.years(y), null, y);
});

test('russian dates', () => {
  assert.equal(C.ruDate('б.з.б. 530'), '530 до н. э.');
  assert.equal(C.ruDate('1242 ж.'), '1242 г.');
  assert.equal(C.ruDate('1242'), '1242');
  assert.equal(C.ruDate('1931–1933 жж.'), '1931–1933 гг.');
  assert.equal(C.ruDate('1990-жж.'), '1990-е гг.');
  assert.equal(C.ruDate('XV ғ.'), null);
});

test('the order round never holds overlapping dates', () => {
  let made = 0;
  for (const f of deepFiles) {
    const e = JSON.parse(fs.readFileSync(new URL(f, deepDir), 'utf8'));
    for (const lang of ['kk', 'ru']) for (let seed = 1; seed < 30; seed++) {
      const r = plain(C.orderRound(e.timeline, lang, seeded(seed)));
      if (!r) continue;
      assert.equal(r.length, 4, f);
      const spans = r.map(x => C.years(x.y));
      for (let i = 1; i < 4; i++) assert.ok(spans[i][0] > spans[i - 1][1], `${f}: ${r.map(x => x.y).join(', ')}`);
      for (const x of r) assert.equal(x.text, e.timeline.find(t => t.y === x.y && t[lang] === x.text)?.[lang], f);
    }
    if (C.orderRound(e.timeline, 'kk', seeded(1))) made++;
  }
  assert.equal(C.orderRound(entry('revolt-1916').timeline, 'kk', seeded(1)), null);
  console.log(`order round: ${made} of ${deepFiles.length} lessons`);
  assert.ok(made >= 20, 'lessons with an order round: ' + made);
});

const lesson = {id: 'x', title: 'Сабақ', period: 'XV ғ.', paragraphs: [words(50), words(50), words(200), words(30)]};

test('light book: a cover, then one or two paragraphs a page', () => {
  const p = plain(C.pages({lesson, entry: null, lang: 'kk', deep: false, full: true, people: []}));
  assert.deepEqual(p[0], {kind: 'cover', title: 'Сабақ', sub: 'XV ғ.'});
  assert.deepEqual(p.slice(1).map(x => x.p.length), [2, 1, 1]);
  assert.ok(p.slice(1).every(x => x.kind === 'page' && x.h === '' && x.person === null));
});

test('deep book: a page a section, a guest gets the first two paragraphs', () => {
  const e = entry('saka-issyk');
  const p = plain(C.pages({lesson, entry: e, lang: 'ru', deep: true, full: true, people: []}));
  assert.equal(p.length, e.ru.sections.length + 1);
  assert.deepEqual(p[1].h, e.ru.sections[0].h);
  assert.deepEqual(p[2].p, e.ru.sections[1].p);
  const g = plain(C.pages({lesson, entry: e, lang: 'ru', deep: true, full: false, people: []}));
  assert.equal(g.length, 2);
  assert.deepEqual(g[1].p, e.ru.sections[0].p.slice(0, 2));
  const en = plain(C.pages({lesson, entry: e, lang: 'en', deep: true, full: true, people: []}));
  assert.equal(en.length, 4, 'English keeps the light text');
});

test('a portrait stands on the page that first names the person, once', () => {
  const l = {...lesson, paragraphs: ['Бұл бет туралы. ' + words(150), 'Тұрар Рысқұловтың еңбегі. ' + words(150), 'Рысқұлов тағы. ' + words(150)]};
  const people = [{id: 'ryskulov', name: 'Тұрар Рысқұлов', image: 'assets/r.webp'}, {id: 'nobody', name: 'Ешкім', image: 'assets/n.webp'}];
  const p = plain(C.pages({lesson: l, entry: null, lang: 'kk', deep: false, full: true, people}));
  assert.deepEqual(p.map(x => x.person?.name || null), [null, null, 'Тұрар Рысқұлов', null]);
});

test('cards: every term with its number, up to five dates, three traps', () => {
  const e = entry('saka-issyk');
  for (const lang of ['kk', 'ru']) {
    const c = plain(C.cards(e, lang));
    const terms = c.filter(x => x.kind === 'term'), dates = c.filter(x => x.kind === 'date'), traps = c.filter(x => x.kind === 'trap');
    assert.deepEqual(terms.map(x => [x.front, x.back, x.n]), e[lang].terms.map(([t, d], n) => [t, d, n]));
    assert.ok(dates.length >= 1 && dates.length <= 5);
    assert.deepEqual(traps.map(x => x.back), e[lang].traps);
    assert.equal(traps[0].front, lang === 'kk' ? 'Шатастырма!' : 'Не перепутай!');
    if (lang === 'ru') for (const d of dates) assert.doesNotMatch(d.front, /ж\.|ғ\.|б\.з\.б\./, d.front);
  }
  for (const f of deepFiles) for (const lang of ['kk', 'ru']) {
    const c = plain(C.cards(JSON.parse(fs.readFileSync(new URL(f, deepDir), 'utf8')), lang));
    assert.ok(c.every(x => x.front && x.back), f);
  }
});

test('a term question has the right answer and two others from the lesson', () => {
  const terms = entry('saka-issyk').kk.terms;
  const q = plain(C.termQuestion(terms, 0, 'kk', seeded(3)));
  assert.equal(q.text, `«${terms[0][0]}» деген не?`);
  assert.equal(q.correct, 0);
  assert.equal(q.options.length, 3);
  assert.equal(q.options.find(o => o.i === 0).text, terms[0][1]);
  assert.equal(new Set(q.options.map(o => o.text)).size, 3);
  assert.ok(q.options.every(o => terms.some(t => t[1] === o.text)));
  const ru = plain(C.termQuestion(entry('saka-issyk').ru.terms, 2, 'ru', seeded(3)));
  assert.match(ru.text, /^Что такое «.+»\?$/);
  assert.equal(C.termQuestion(terms, 99, 'kk', seeded(3)), null);
});

test('the match round has four pairs from the lesson', () => {
  const terms = entry('saka-issyk').ru.terms;
  const r = plain(C.matchRound(terms, seeded(5)));
  assert.equal(r.length, 4);
  assert.ok(r.every(([t, d]) => terms.some(x => x[0] === t && x[1] === d)));
  assert.equal(new Set(r.map(x => x[0])).size, 4);
});

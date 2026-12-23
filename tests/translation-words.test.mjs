/* The dictionary was first filled by a machine. These are the mistakes no child should meet:
   indecent words, and Kazakh horse names read as something else. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';

const window = {};
const context = vm.createContext({window});
const files = readdirSync('locales').filter(f => f.endsWith('.js'));
for (const f of files) new vm.Script(readFileSync(`locales/${f}`, 'utf8')).runInContext(context);
const rows = Object.values(window).filter(Array.isArray).flat().filter(r => Array.isArray(r) && r.length === 3 && r.every(x => typeof x === 'string'));
const course = {window:{}};
vm.createContext(course);
for (const f of ['lessons', 'early', 'late', 'culture', 'new-sections', 'activity-bank', 'history-sources', 'curriculum']) new vm.Script(readFileSync(`${f}.js`, 'utf8')).runInContext(course);
const find = kk => rows.filter(r => r[0] === kk);

test('no indecent words in Russian or English', () => {
  const bad = /британск[а-яё]* колумб|british columbia|(^|[.!?] )до н\. ?э\. В|^BC In|куннил|cunnil|порно|porn|эрот|erotic|оргазм|orgasm|пенис|penis|вагин|vagina|мастурб|проститу|девственниц|раздевани|undressing|наркотик|королева массажа|massage queen|\bfuck|\bshit/i;
  assert.ok(rows.length > 4000);
  assert.deepEqual(rows.filter(r => bad.test(r[1]) || bad.test(r[2])), []);
});

test('the horse stays a horse', () => {
  for (const kk of ['Тай', 'Тайды сипау', 'Құлын', 'Құлынды сипау', 'Құнан', 'Құнанды сипау', 'Құлының тай болып өсті. Жайлауда ойнақтап жүріп, сипағаныңда басын сәл иеді. Бес түрлі сабақты аяқтағанда құнан болады.']) {
    const found = find(kk);
    assert.ok(found.length, kk);
    for (const [, ru, en] of found) assert.doesNotMatch(`${ru} ${en}`, /тайск|тайц|\bThai|кольт|\bраб\b|slave/i, kk);
  }
  assert.equal(find('Құнанды сипау')[0][1], 'Погладить кунана');
});

test('people keep their own peoples and trades', () => {
  const ru = kk => find(kk)[0][1];
  assert.equal(ru('Массагет патшайымы'), 'Царица массагетов');
  assert.equal(ru('Хан, мәмілегер'), 'Хан, дипломат');
  assert.equal(ru('Түрік қағанатының негізін қалаушы'), 'Основатель Тюркского каганата');
  assert.equal(ru('Әнші'), 'Певец');
});

/* What the pupil really sees: a later dictionary replaces the row of an earlier one. */
const shown = new Map();
for (const name of ['CORPUS', 'UI', 'NAME', 'MUSIC', 'EDITORIAL', 'EXTRA', 'MAP', 'WORLDS'])
  for (const row of window[name === 'CORPUS' ? 'SANA_CORPUS' : `SANA_${name}_TRANSLATIONS`] || []) shown.set(row[0], row);

test('no known blunder of the machine is shown', () => {
  const bad = /undefined|голодомор|политическая броня|political armou?r|голубым сыром|blue cheese|cheeseboard|сырные доски|домовое товарищество|алджир|\baljir\b|\balgeria\b|гадалка по очереди|мартовский суп|march soup|rush games|оринбор|orinbor|чистая эрозия|общественное благо|public good|просьба к кордовскому|boiler room|казахских танц|посвящ[её]нной танцу|dedicated to \w+ dance|risk khan|громоздк|bulky road|семи статут|семь устав|seven statutes|ленинградская революц|leningrad revol|сагу об отрар|узкая дорога, скользк|narrow road, slippery|тропа бровей|eyebrow path|портретная сторона видео|portrait side of the video|турецк[а-яё]* каган|turkish khagan|деш кыпшак|desh kypshak|дорога абая|abay road/i;
  assert.ok(shown.size > 4000);
  assert.deepEqual([...shown.values()].filter(r => bad.test(r[1]) || bad.test(r[2])).map(r => r.slice(1)), []);
});

test('the lessons speak to the pupil as «ты»', () => {
  const lessons = new Set();
  (function walk(value) {
    if (typeof value === 'string') lessons.add(value);
    else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  })([course.window.TARIH_COURSE.tracks, course.window.TARIH_COURSE.units]);
  const seen = [...lessons].map(kk => shown.get(kk)).filter(Boolean);
  assert.ok(seen.length > 1000);
  const formal = /(^|[^а-яё])(вы|вам|вас|вами|ваш[а-яё]*)(?![а-яё])/i;
  assert.deepEqual(seen.filter(r => formal.test(r[1])).map(r => r[1]), []);
});

test('the whole site speaks to the pupil as «ты»', () => {
  const formal = /(^|[^а-яё])(вам|вас|вами|ваш[а-яё]*|нажмите|выберите|найдите|попробуйте|посмотрите|представьте|отметьте|введите|прочитайте|прочтите)(?![а-яё])/i;
  assert.deepEqual([...shown.values()].filter(r => formal.test(r[1])).map(r => r[1]), []);
});

test('names keep one spelling across the site', () => {
  const wrong = /джанибек|\bjanibek|\bkerei\b|алджир|\baljir|кюлтегин|культегин|kultegin|\bmahambet|bukeikhan|букейхан(?!ов)|kaganate|turgesh|mangistau|джонгар|dzongh?ar|zheti zhargy/i;
  assert.deepEqual([...shown.values()].filter(r => wrong.test(r[1]) || wrong.test(r[2])).map(r => r.slice(1)), []);
});

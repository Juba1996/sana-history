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

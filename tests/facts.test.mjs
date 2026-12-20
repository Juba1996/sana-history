import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadContext} from '../scripts/deep-check.mjs';
import {checkFacts} from '../scripts/facts-check.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = loadContext(root);
const dir = path.join(root, 'facts');
const files = () => (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(f => f.endsWith('.json') && f !== 'index.json');

function fixture(id = 'yurt') {
  const lang = () => ({terms: [['Шаңырақ', 'үйдің төбесі'], ['Уық', 'сырық'], ['Кереге', 'қабырға'], ['Туырлық', 'киіз']], traps: ['Бірі емес, екіншісі.', 'Үшіншісі емес.']});
  return {id, kk: lang(), ru: lang(), timeline: [{y: '1845 ж.', kk: 'туды', ru: 'родился'}],
    sources: [{label: 'Музей', url: 'https://nmrk.kz/'}], checked: '2026-12-20'};
}

test('a valid facts entry passes', () => {
  assert.deepEqual(checkFacts(fixture(), ctx), []);
  const e = fixture(); e.timeline = [];
  assert.deepEqual(checkFacts(e, ctx), []);
});

test('invalid facts entries are rejected', () => {
  const bad = (name, change) => { const e = fixture(); change(e); assert.notDeepEqual(checkFacts(e, ctx), [], name); };
  bad('no ru', e => delete e.ru);
  bad('3 terms', e => { e.kk.terms = e.kk.terms.slice(0, 3); });
  bad('7 terms', e => { e.ru.terms = [...e.ru.terms, ...e.ru.terms.slice(0, 3)]; });
  bad('long meaning', e => { e.kk.terms[0][1] = 'а'.repeat(121); });
  bad('long term', e => { e.kk.terms[0][0] = 'а'.repeat(41); });
  bad('1 trap', e => { e.ru.traps = e.ru.traps.slice(0, 1); });
  bad('long trap', e => { e.kk.traps[0] = 'а'.repeat(123); });
  bad('a century is not a date for the game', e => { e.timeline = [{y: 'XIV ғ.', kk: 'а', ru: 'а'}]; });
  bad('6 dates', e => { e.timeline = Array(6).fill(e.timeline[0]); });
  bad('a history lesson', e => { e.id = 'khanate'; });
  bad('unknown lesson', e => { e.id = 'nothing-here'; });
  bad('no source', e => { e.sources = []; });
  bad('http source', e => { e.sources[0].url = 'http://nmrk.kz/'; });
  bad('no checked date', e => { delete e.checked; });
});

test('every facts file is valid', () => {
  for (const f of files()) {
    const entry = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    assert.equal(entry.id + '.json', f, f + ': file name matches id');
    assert.deepEqual(checkFacts(entry, ctx), [], f);
    assert.equal(entry.sources[0].url, ctx.lessons.get(entry.id).source.url, f + ': the first source is the lesson source');
  }
});

test('every lesson outside history has a facts file', () => {
  const want = [...ctx.lessons.keys()].filter(id => !ctx.historyIds.has(id)).sort();
  assert.equal(want.length, 38);
  assert.deepEqual(files().map(f => f.slice(0, -5)).sort(), want);
});

test('the build lists the lessons that have a facts file', () => {
  const built = JSON.parse(fs.readFileSync(path.join(root, 'dist', 'facts', 'index.json'), 'utf8'));
  assert.deepEqual(built, files().map(f => f.slice(0, -5)).sort());
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadContext, checkDeep, entYearsFor} from '../scripts/deep-check.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = loadContext(root);
const words = n => Array.from({length: n}, (_, i) => 'сөз' + i).join(' ');

/* a minimal valid entry: 3 sections, 120 words each, every ENT year of the lesson in both texts */
function fixture(id, extra = entYearsFor(id, ctx).join(' ')) {
  const lang = () => ({sections: [0, 1, 2].map(i => ({h: 'Бөлім ' + i, p: [words(120) + (i === 0 ? ' ' + extra : '')]})), terms: [['термин', 'мағынасы']], traps: ['ловушка']});
  return {
    id, kk: lang(), ru: lang(),
    timeline: [{y: '1969', kk: 'Есік қорғаны', ru: 'Иссыкский курган'}],
    people: [], disputed: [],
    sources: [{kind: 'textbook', label: 'Омарбеков Т. Қазақстан тарихы, 5 сынып, §3', url: 'https://okulyk.kz/istorija-kazahstana/130/'},
      {kind: 'web', label: 'e-history.kz', url: 'https://e-history.kz/'}],
    checked: '2026-12-19'
  };
}

test('ENT years are read from the correct answer and its explanation', () => {
  assert.deepEqual(entYearsFor('saka-issyk', ctx).sort(), ['1969', '1970', '328', '329']);
  assert.deepEqual(entYearsFor('stone-botai', ctx), ['1980']);
});

test('a valid entry passes', () => {
  assert.deepEqual(checkDeep(fixture('stone-botai'), ctx), []);
  assert.deepEqual(checkDeep(fixture('saka-issyk'), ctx), []);
});

test('invalid entries are rejected', () => {
  const bad = (name, change, id = 'stone-botai') => {
    const e = fixture(id); change(e);
    assert.notDeepEqual(checkDeep(e, ctx), [], name);
  };
  bad('no ru', e => delete e.ru);
  bad('349 words', e => { e.kk.sections = [0, 1, 2].map(i => ({h: 'h' + i, p: [words(i ? 116 : 117)]})); });
  bad('2 sections', e => { e.ru.sections = e.ru.sections.slice(0, 2).map(s => ({h: s.h, p: [words(200)]})); });
  bad('no textbook source', e => { e.sources = e.sources.map(s => ({...s, kind: 'web'})); });
  bad('one source', e => { e.sources = e.sources.slice(0, 1); });
  bad('not a history lesson', e => { e.id = 'yurt'; });
  bad('unknown person', e => { e.people = ['nobody-here']; });
  bad('ENT year missing', e => { e.ru.sections[0].p = [words(121)]; }, 'saka-issyk');
  bad('timeline year not a string', e => { e.timeline[0].y = 1969; });
});

test('every deep file is valid', () => {
  const dir = path.join(root, 'deep');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'index.json') : [];
  for (const f of files) {
    const entry = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    assert.equal(entry.id + '.json', f, f + ': file name matches id');
    assert.deepEqual(checkDeep(entry, ctx), [], f);
  }
});

test('the build lists the lessons that have a deep file', () => {
  const dir = path.join(root, 'deep');
  const ids = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => f.slice(0, -5)).sort();
  const built = JSON.parse(fs.readFileSync(path.join(root, 'dist', 'deep', 'index.json'), 'utf8'));
  assert.deepEqual(built, ids);
});

/** Checks the «Терең» (deep) lesson files in deep/<lessonId>.json against the lesson data and the ENT bank.
 * Used by tests/deep.test.mjs. The site never loads this file. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const DATA = ['lessons', 'early', 'late', 'culture', 'new-sections', 'activity-bank', 'history-sources', 'curriculum', 'ent-data'];
const LANGS = ['kk', 'ru'];
const MIN_WORDS = 350, MAX_WORDS = 800, MIN_SECTIONS = 3, MIN_SOURCES = 2;

export function loadContext(root) {
  const window = {};
  const sandbox = vm.createContext({window, console});
  for (const name of DATA) vm.runInContext(fs.readFileSync(path.join(root, name + '.js'), 'utf8'), sandbox, {filename: name + '.js'});
  const lessons = new Map(window.TARIH_CATEGORIES.flatMap(c => c.lessons.map(l => [l.id, l])));
  const historyIds = new Set(window.TARIH_CATEGORIES.find(c => c.id === 'history').lessons.map(l => l.id));
  const atlas = fs.readFileSync(path.join(root, 'atlas.js'), 'utf8');
  const personIds = new Set([...atlas.matchAll(/\[\s*'[^']*',\s*'[^']*',\s*'[^']*',\s*'([a-z0-9 -]+)'\s*\]/g)].flatMap(m => m[1].split(' ')));
  return {lessons, historyIds, personIds, ent: window.SANA_ENT_DATA};
}

export function entYearsFor(lessonId, ctx) {
  const years = new Set();
  for (const q of ctx.ent.QUESTIONS) {
    if (q.link !== '#lesson/' + lessonId) continue;
    for (const text of [q.a[0][0], q.a[0][1], q.x[0], q.x[1]]) for (const m of String(text).matchAll(/(?<!\d)\d{3,4}(?!\d)/g)) years.add(m[0]);
  }
  return [...years];
}

const isText = v => typeof v === 'string' && v.trim().length > 0;
const countWords = sections => sections.flatMap(s => s.p).join(' ').split(/\s+/).filter(Boolean).length;

export function checkDeep(entry, ctx) {
  const errors = [];
  const err = msg => errors.push(`${entry?.id || '?'}: ${msg}`);
  if (!entry || typeof entry !== 'object') return ['not an object'];
  if (!ctx.historyIds.has(entry.id)) err('id is not a history lesson');
  for (const lang of LANGS) {
    const body = entry[lang];
    if (!body || !Array.isArray(body.sections)) { err(`${lang}: missing`); continue; }
    if (body.sections.length < MIN_SECTIONS) err(`${lang}: fewer than ${MIN_SECTIONS} sections`);
    if (!body.sections.every(s => isText(s?.h) && Array.isArray(s.p) && s.p.length && s.p.every(isText))) { err(`${lang}: a section needs h and p[]`); continue; }
    const n = countWords(body.sections);
    if (n < MIN_WORDS || n > MAX_WORDS) err(`${lang}: ${n} words, expected ${MIN_WORDS}–${MAX_WORDS}`);
    if (body.terms && !(Array.isArray(body.terms) && body.terms.every(t => Array.isArray(t) && t.length === 2 && t.every(isText)))) err(`${lang}: terms are [term, meaning] pairs`);
    if (body.traps && !(Array.isArray(body.traps) && body.traps.every(isText))) err(`${lang}: traps are strings`);
  }
  const timeline = entry.timeline || [];
  if (!Array.isArray(timeline) || !timeline.every(t => isText(t?.y) && LANGS.every(l => isText(t[l])))) err('timeline items need y (string), kk and ru');
  if (!Array.isArray(entry.people) || !entry.people.every(id => ctx.personIds.has(id))) err('people must be known person ids');
  if (entry.disputed && !(Array.isArray(entry.disputed) && entry.disputed.every(d => LANGS.every(l => isText(d?.[l])) && Array.isArray(d.variants) && d.variants.length >= 2))) err('disputed items need kk, ru and 2+ variants');
  const sources = Array.isArray(entry.sources) ? entry.sources : [];
  if (sources.length < MIN_SOURCES) err(`fewer than ${MIN_SOURCES} sources`);
  if (!sources.every(s => isText(s?.label) && /^https:\/\//.test(s?.url || '') && isText(s?.kind))) err('a source needs kind, label and an https url');
  if (!sources.some(s => s?.kind === 'textbook')) err('no textbook source');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.checked || '')) err('checked must be a date');
  if (!errors.length) {
    const tl = timeline.map(t => t.y).join(' ');
    for (const lang of LANGS) {
      const text = entry[lang].sections.flatMap(s => [s.h, ...s.p]).join(' ') + ' ' + tl + ' ' + timeline.map(t => t[lang]).join(' ');
      for (const y of entYearsFor(entry.id, ctx)) if (!text.includes(y)) err(`${lang}: ENT year ${y} is missing`);
    }
  }
  return errors;
}

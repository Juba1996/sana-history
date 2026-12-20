/** Checks facts/<lessonId>.json: the terms, dates and «Шатастырма!» cards of a lesson outside history,
 * which give it fact cards and the topic game. Used by tests/facts.test.mjs. The site never loads this file. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const LANGS = ['kk', 'ru'];
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const window = {};
vm.runInContext(fs.readFileSync(path.join(root, 'lesson-formats-core.js'), 'utf8'), vm.createContext({window}), {filename: 'lesson-formats-core.js'});
const {ruDate} = window.SANA_FORMATS_CORE;

const isText = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

export function checkFacts(entry, ctx) {
  const errors = [];
  const err = msg => errors.push(`${entry?.id || '?'}: ${msg}`);
  if (!entry || typeof entry !== 'object') return ['not an object'];
  if (!ctx.lessons.has(entry.id) || ctx.historyIds.has(entry.id)) err('id is not a lesson outside history');
  for (const lang of LANGS) {
    const body = entry[lang];
    if (!body) { err(`${lang}: missing`); continue; }
    const terms = Array.isArray(body.terms) ? body.terms : [];
    if (terms.length < 4 || terms.length > 6) err(`${lang}: ${terms.length} terms, expected 4–6`);
    if (!terms.every(t => Array.isArray(t) && t.length === 2 && isText(t[0], 40) && isText(t[1], 120))) err(`${lang}: a term is [term ≤ 40, meaning ≤ 120]`);
    const traps = Array.isArray(body.traps) ? body.traps : [];
    if (traps.length < 2 || traps.length > 3) err(`${lang}: ${traps.length} traps, expected 2–3`);
    if (!traps.every(t => isText(t, 122))) err(`${lang}: a trap is text ≤ 122`);
  }
  const timeline = Array.isArray(entry.timeline) ? entry.timeline : [null];
  if (timeline.length > 5) err(`${timeline.length} dates, expected at most 5`);
  for (const t of timeline) {
    if (!t || !ruDate(t.y) || !LANGS.every(l => isText(t[l], 122))) err(`a date needs y readable as a date, kk and ru ≤ 122: ${JSON.stringify(t)}`);
  }
  const sources = Array.isArray(entry.sources) ? entry.sources : [];
  if (!sources.length) err('no source');
  if (!sources.every(s => isText(s?.label, 300) && /^https:\/\//.test(s?.url || ''))) err('a source needs a label and an https url');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.checked || '')) err('checked must be a date');
  return errors;
}

/* The sheet for a history teacher: every ЕНТ question from a given one on, with its answers and room for a mark.
   node scripts/ent-review.mjs > docs/ent-bank-review-2.md */
import fs from 'node:fs';
import vm from 'node:vm';

const window = {};
new vm.Script(fs.readFileSync(new URL('../ent-data.js', import.meta.url), 'utf8')).runInContext(vm.createContext({window}));
const {ERAS, QUESTIONS} = window.SANA_ENT_DATA;
/* the questions already on the first sheet or written with it */
const BEFORE = {ancient: 15, medieval: 29, khanate: 30, colonial: 32, soviet: 30, independent: 22};
const fresh = QUESTIONS.filter(q => Number(q.id.split('-')[1]) > BEFORE[q.era]);
const out = [`# Новые вопросы ЕНТ: лист для учителя истории (${fresh.length})`, '',
  'Вопросы написала команда SANA History с помощью ИИ. Часть фактов сверена со школьными учебниками, но учитель истории их ещё не проверял. Это не официальные задания НЦТ.',
  '', 'Как проверять: отметьте «верно» или напишите, что исправить. ✅ — ответ, который сайт считает верным.', ''];
let n = 0;
for (const era of Object.keys(ERAS)) {
  out.push(`## ${ERAS[era][1]} / ${ERAS[era][0]}`, '');
  for (const q of fresh.filter(q => q.era === era)) {
    out.push(`**${++n}. ${q.q[1]}** \`${q.id}\``, '', q.q[0], '', ...q.a.map((a, i) => `- ${i ? '✗' : '✅'} ${a[1]}${a[0] === a[1] ? '' : ' / ' + a[0]}`), '',
      `Пояснение: ${q.x[1]}`, '', q.x[0], '', '- [ ] верно  - [ ] исправить: ______', '');
  }
}
console.log(out.join('\n'));

// Run with node locales/inventory.mjs. Reads only the local data modules.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const context=vm.createContext({window:{}});
for(const file of ['lessons.js','early.js','late.js','culture.js','new-sections.js','activity-bank.js','history-sources.js','curriculum.js','locales/ui.js','locales/lessons.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
const data=context.window;
const lessons=data.TARIH_CATEGORIES.flatMap(c=>c.lessons);
const translated=Object.keys(data.SANA_LESSON_TRANSLATIONS);
const report={
  status:'First milestone: interface and two complete lesson text/activity translations; remaining source corpus preserved in Kazakh.',
  languages:['kk','ru','en'],
  authoredUiStrings:data.SANA_UI_TRANSLATIONS.length,
  lessonCount:lessons.length,
  translatedLessons:translated,
  pendingLessons:lessons.filter(l=>!translated.includes(l.id)).map(l=>({id:l.id,title:l.title})),
  additionalPendingContent:['Historical biographies and timeline descriptions','Legacy quest, quiz and activity interface details','Museum-style extra panels, sound descriptions and captions','Learning-path introductions and advanced progress messages'],
  newModules:'Comics and Gemini interface provide their own authored three-language labels.',
  terminology:{khan:{ru:'хан',en:'khan'},khagan:{ru:'каган',en:'khagan'},zhuz:{ru:'жуз',en:'zhuz'},Zhetysu:{ru:'Жетысу',en:'Zhetysu'},'Kazakh Khanate':{ru:'Казахское ханство',en:'Kazakh Khanate'}}
};
fs.writeFileSync(path.join(root,'locales/coverage.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({lessons:lessons.length,translated:translated.length,uiStrings:report.authoredUiStrings,pending:report.pendingLessons.length}));

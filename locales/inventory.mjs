import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../',import.meta.url);
const read = name => fs.readFileSync(new URL(name,root),'utf8');
const window = {};
const context = vm.createContext({window});
const run = file => vm.runInContext(read(file),context,{filename:file});
for(const name of ['lessons','early','late','culture','new-sections','activity-bank','history-sources','curriculum','memory','atlas-early','atlas-modern','portraits-early','portraits-modern','portrait-captions','atlas','map-archive-data','voice-facts'])run(name+'.js');
const sourceStrings=new Set();
const seen=new WeakSet();
function collect(value){
  if(typeof value==='string'){
    if(/[\u0400-\u052f]/u.test(value)&&!/^https?:|^assets\/|\.(png|pdf|jpe?g|webp|svg)$/i.test(value))sourceStrings.add(value.trim());
  }else if(value&&typeof value==='object'&&!seen.has(value)){
    seen.add(value);
    Object.values(value).forEach(collect);
  }
}
collect(window);
const html=read('index.html');
for(const match of html.matchAll(/<script defer src="(locales\/[^"]+)"/g))run(match[1]);
const dictionaries=Object.entries(window).filter(([key,value])=>(key==='SANA_CORPUS'||key.startsWith('SANA_')&&key.endsWith('_TRANSLATIONS'))&&Array.isArray(value));
const bySource=new Map();
for(const [name,rows] of dictionaries){
  const keys=new Set();
  for(const row of rows){
    if(row.length!==3||!row.every(v=>typeof v==='string'&&v.trim()))throw Error('Invalid row in '+name);
    if(keys.has(row[0]))throw Error('Duplicate in '+name+': '+row[0]);
    keys.add(row[0]);
    const slots=s=>[...s.matchAll(/⟦\d+⟧/g)].map(m=>m[0]).sort().join(',');
    if(slots(row[0])!==slots(row[1])||slots(row[0])!==slots(row[2]))throw Error('Missing placeholder in '+name+': '+row[0]);
    bySource.set(row[0],row);
  }
}
for(const source of sourceStrings)if(!bySource.has(source))throw Error('Missing RU/EN translation for '+source);
const report={
  languages:['kk','ru','en'],
  lessons:window.TARIH_CATEGORIES.flatMap(c=>c.lessons).length,
  biographies:window.TARIH_ATLAS.people.length,
  maps:window.TARIH_MAP_SHEETS.length,
  bilingualSourceStrings:sourceStrings.size,
  catalogues:Object.fromEntries(dictionaries.map(([name,rows])=>[name,rows.length])),
  media:'Original archive images, recordings and external sources are preserved in the language of the source. Textual captions are localized.',
  editorial:'The legacy translation uses a machine-translated base with targeted editorial corrections. The interactive games have authored text for all three languages.'
};
const json=JSON.stringify(report,null,2)+'\n';
if(process.argv.includes('--check')){
  if(read('locales/coverage.json')!==json)throw Error('Refresh locales/coverage.json with node locales/inventory.mjs');
}else fs.writeFileSync(new URL('locales/coverage.json',root),json);
console.log(json.trim());

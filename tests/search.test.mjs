import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const window={dispatchEvent(){},TARIH_PLAY:{register(){}}};
const scope=vm.createContext({window,CustomEvent:class{}});
const localeScripts=[...readFileSync(new URL('../index.html',import.meta.url),'utf8').matchAll(/<script defer src="(locales\/[^"]+)\.js"/g)].map(match=>match[1]);
const scripts=[...localeScripts,'i18n','lessons','early','late','culture','new-sections','activity-bank','history-sources','curriculum','memory','atlas-early','atlas-modern','portraits-early','portraits-modern','portrait-captions','atlas','map-archive-data','map-archive','ask','ask-eval','timeline'];
for(const file of scripts)vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),scope,{filename:file+'.js'});
const {SANA_I18N:i18n,TARIH_ATLAS:atlas,TARIH_MAP_LIBRARY:maps,TARIH_ASK:ask}=window;
const suggestions=['Қазақ хандығы қашан құрылды?','Арал теңізіне не болды?','Талғар қаласы туралы айтшы','Домбыра туралы айтшы'];
const expected=[['#lesson/khanate','#person/kerey','#person/zhanibek','#lesson/dulati-chronicle'],['#lesson/aral-from-space'],['#lesson/silk-road'],['#lesson/dombra']];

test('translated library suggestions and free text return localized passages and original source links',()=>{
  for(const lang of ['ru','en','kk']){
    i18n.setLang(lang);
    suggestions.forEach((source,i)=>{
      const question=i18n.ui(source),reply=ask.ask(question,null);
      if(lang!=='kk')assert.notEqual(question,source);
      assert.equal(reply.kind,'answer',question);
      const accepted=lang==='kk'&&i===3?[...expected[i],'#lesson/orteke']:expected[i];
      assert.ok(accepted.includes(reply.doc.href),question+' → '+reply.doc.href);
      if(i===0)assert.match(reply.quote.join(' '),/1465/);
      assert.ok(reply.quote.every(sentence=>reply.doc.text.includes(sentence)));
      assert.match(reply.doc.source.url,/^https?:/);
      if(lang==='en')assert.doesNotMatch(reply.quote.join(' '),/[А-Яа-я]/u);
    });
  }
  for(const [lang,q] of [['en','When was the Kazakh Khanate founded?'],['ru','Кто основал Казахское ханство?']]){
    i18n.setLang(lang);
    const reply=ask.ask(q,null);
    assert.ok(expected[0].includes(reply.doc?.href),q+' → '+reply.doc?.href);
    assert.equal(ask.ask(lang==='ru'?'Квантовая телепортация фотонов':'Quantum teleportation of photons',null).kind,'unknown');
  }
});

test('atlas and map archive search translated names, titles and original spellings after language switches',()=>{
  const abai=atlas.byId.get('abai'),first=window.TARIH_MAP_SHEETS[0];
  for(const lang of ['kk','ru','en','ru']){
    i18n.setLang(lang);
    for(const query of [i18n.ui(abai.name),i18n.ui(abai.role),abai.name])assert.ok(atlas.searchPeople(query).includes(abai),query);
    for(const query of [i18n.ui(abai.name),abai.name])assert.ok(window.TARIH_TIMELINE.searchPeople(query).includes(abai),query);
    for(const query of [i18n.ui(first.title),first.title,first.id])assert.ok(maps.search(query).includes(first),query);
    assert.equal(maps.search('xyzzzz').length,0);
  }
});

test('the live benchmark uses the selected language and preserves the Kazakh evaluation set',()=>{
  const evaluator=window.TARIH_ASK_EVAL,original=ask.ask;
  try{
    for(const lang of ['kk','ru','en']){
      const queries=[];i18n.setLang(lang);
      ask.ask=q=>{queries.push(q);return {kind:'unknown'};};
      const result=evaluator.run();
      assert.equal(result.language,lang);
      assert.equal(queries.length,result.lessons.n+result.students.n+result.outside.n);
      const start=result.lessons.n;
      assert.deepEqual(queries.slice(start,start+35),Array.from(evaluator.student,([q])=>i18n.ui(q)));
      assert.deepEqual(queries.slice(-30),Array.from(evaluator.outside,q=>i18n.ui(q)));
      if(lang==='en')assert.ok(queries.every(q=>!/[әіңғүұқөһ]/iu.test(q)));
    }
  }finally{ask.ask=original;}
});

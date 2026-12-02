import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function runtime(saved='kk'){
  const storage=new Map([['sana-language',saved],['tarih-atlas-v1','{"completed":["khanate"],"passedUnits":[],"mats":{"wood":3}}']]);
  const events=[];
  const window={location:{hash:'#lesson/khanate'},dispatchEvent:event=>events.push(event)};
  const document={documentElement:{lang:'kk'}};
  const context=vm.createContext({window,document,localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}}});
  for(const file of ['lessons.js','early.js','late.js','culture.js','new-sections.js','activity-bank.js','history-sources.js','curriculum.js','locales/ui.js','locales/lessons.js','locales/corpus.js','locales/names.js','locales/music.js','locales/editorial.js','locales/extra.js','locales/maps.js','i18n.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
  return {I:window.SANA_I18N,window,document,storage,events};
}
test('switching languages preserves location and all existing learner progress',()=>{
  const {I,window,document,storage,events}=runtime();
  const originalProgress=storage.get('tarih-atlas-v1');
  for(const lang of ['ru','en','kk']){
    assert.equal(I.setLang(lang),true);
    assert.equal(I.lang,lang);
    assert.equal(document.documentElement.lang,lang);
    assert.equal(window.location.hash,'#lesson/khanate');
    assert.equal(storage.get('tarih-atlas-v1'),originalProgress);
    assert.equal(storage.get('sana-language'),lang);
  }
  assert.deepEqual(events.map(e=>[e.type,e.detail.lang]),[['sana:languagechange','ru'],['sana:languagechange','en'],['sana:languagechange','kk']]);
  assert.equal(I.setLang('fr'),false);
  assert.equal(events.length,3);
});
test('saved language and authored UI labels fall back safely',()=>{
  const {I}=runtime('en');
  assert.equal(I.pick('Қазақша','Русский','English'),'English');
  assert.equal(I.ui('Басты бет'),'Home');
  assert.equal(I.ui('  12 тапсырма '),'  Activities: 12 ');
  assert.equal(I.ui('Аяқталған сабақтар: 2/74'),'Lessons completed: 2/74');
  assert.equal(I.ui('Unrecognised custom text'),'Unrecognised custom text');
  assert.equal(I.t('unknown.key'),'unknown.key');
  assert.equal(I.t('progress',{done:2,total:74}),'Lessons completed: 2/74');
  assert.equal(I.escape('<img src=x onerror=alert(1)>'),'&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(runtime('invalid').I.lang,'kk');
});
test('translated lessons retain answers, source URLs, IDs and the untouched original',()=>{
  const {I,window}=runtime();
  const lessons=window.TARIH_CATEGORIES.flatMap(c=>c.lessons);
  for(const original of lessons){
    const before=JSON.stringify(original);
    for(const lang of ['ru','en']){
      I.setLang(lang);
      const translated=I.lesson(original);
      assert.ok(translated.title.length);
      assert.equal(translated._sanaLanguage,lang);
      assert.equal(translated._sanaTranslated,true);
      assert.equal(translated.id,original.id);
      assert.equal(translated.correct,original.correct);
      assert.equal(translated.options.length,original.options.length);
      assert.equal(translated.practice?.correct,original.practice?.correct);
      assert.equal(translated.source.url,original.source.url);
      if(original.activity){
        assert.equal(translated.activity.type,original.activity.type);
        assert.equal(translated.activity.lessonId,original.activity.lessonId);
        assert.equal(translated.activity.source?.url,original.activity.source?.url);
        if(original.activity.target)assert.equal(translated.activity.target,original.activity.target);
        if(original.activity.pairs)assert.equal(translated.activity.pairs.length,original.activity.pairs.length);
      }
      translated.paragraphs[0]='local edit';
      assert.equal(JSON.stringify(original),before);
    }
    I.setLang('kk');
    assert.equal(I.lesson(original).title,original.title);
  }
});
test('all 74 lessons include both translations and source-linked reading text',()=>{
  const {I,window}=runtime();
  assert.equal(I.coverage.lessonIds.length,74);
  for(const original of window.TARIH_CATEGORIES.flatMap(c=>c.lessons)){
    for(const lang of ['ru','en']){
      I.setLang(lang);
      const localized=I.lesson(original);
      assert.equal(localized._sanaLanguage,lang);
      for(let i=0;i<original.paragraphs.length;i++)assert.notEqual(localized.paragraphs[i],original.paragraphs[i],original.id+' paragraph '+i);
      assert.equal(I.notice('#lesson/'+original.id),'');
    }
  }
});
test('matching instructions and lesson rewards translate using bounded patterns',()=>{
  const {I}=runtime('ru');
  assert.equal(I.ui('Құрылған жұп: 0 / 3'),'Составлено пар: 0 / 3');
  assert.equal(I.ui('2-карточка таңдалды. Оң жақтағы сәйкес карточканы таңда.'),'Выбрана карточка 2. Найди подходящую карточку справа.');
  assert.equal(I.ui('Оқу жолы · 4-деңгей'),'Учебный маршрут · уровень 4');
  assert.equal(I.ui('Тарих · Середина и вторая половина XV века'),'История · Середина и вторая половина XV века');
  assert.equal(I.ui('Былғары ×2 · Ағаш ×1'),'Кожа ×2 · Древесина ×1');
  assert.equal(I.ui('Болат ×1'),'Сталь ×1');
  assert.equal(I.ui('Жылқыңа 10 тәжірибе ұпайы'),'10 очков опыта для твоей лошади');
  assert.equal(I.ui('Question about Болат ×1'),'Question about Болат ×1');
  I.setLang('en');
  assert.equal(I.ui('Құрылған жұп: 2 / 3'),'Pairs matched: 2 / 3');
  assert.equal(I.ui('Оқу жолы · 4-деңгей'),'Learning path · level 4');
  assert.equal(I.ui('Тереңірек оқы'),'Read more');
  assert.equal(I.ui('Болат ×1'),'Steel ×1');
});
test('exact UI translation is reversible and never touches skipped user dialogue',()=>{
  const {I,document}=runtime();
  const parent={closest:()=>null,hasAttribute:()=>false};
  const userParent={closest:()=>({matches:true})};
  const title={nodeValue:'Басты бет',parentElement:parent};
  const user={nodeValue:'Басты бет',parentElement:userParent};
  const custom={nodeValue:'My personal history question',parentElement:parent};
  const root={querySelectorAll:()=>[],closest:()=>null,hasAttribute:()=>false};
  document.createTreeWalker=()=>{let n=0;return {nextNode:()=>[title,user,custom][n++]||null};};
  I.setLang('ru');I.translate(root);I.translate(root);
  assert.equal(title.nodeValue,'Главная');
  assert.equal(user.nodeValue,'Басты бет');
  I.setLang('en');I.translate(root);
  assert.equal(title.nodeValue,'Home');
  I.setLang('kk');I.translate(root);
  assert.equal(title.nodeValue,'Басты бет');
  assert.equal(custom.nodeValue,'My personal history question');
});

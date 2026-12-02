import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const source = name => fs.readFileSync(new URL(name,root),'utf8');

function fixture(storage = new Map()) {
  const controls = new Map();
  const control = (key, dataset = {}) => {
    if (!controls.has(key)) controls.set(key,{ dataset, focus() {} });
    return controls.get(key);
  };
  const main = {
    innerHTML:'',
    querySelector(sel) { return control(sel); },
    querySelectorAll(sel) {
      const name=sel.slice(6,-1);
      const matches = [...this.innerHTML.matchAll(new RegExp('data-'+name+'="([0-9]+)"','g'))];
      return matches.map(m=>control(sel+m[1],{[name]:m[1]}));
    }
  };
  let route;
  const window = { SANA_I18N:{lang:'ru'}, TARIH_PLAY:{ register(id,def){route=def;} } };
  const ctx=vm.createContext({window,document:{getElementById:()=>main},localStorage:{
    getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)
  }});
  for(const name of ['forks-data.js','forks.js'])vm.runInContext(source(name),ctx,{filename:name});
  return { main, controls, window, render(id){route.render(id,{esc:s=>String(s),ic:()=>'',crumbs:()=>''});} };
}

test('20 distinct scenarios have working lesson sources, original artwork, and three authored outcomes in each language',()=>{
  const {window}=fixture();
  const ctx=vm.createContext({window:{}});
  for(const file of ['lessons.js','early.js','late.js','culture.js','new-sections.js','activity-bank.js','history-sources.js','curriculum.js'])vm.runInContext(source(file),ctx,{filename:file});
  const lessonIds=new Set(ctx.window.TARIH_CATEGORIES.flatMap(category=>category.lessons.map(lesson=>lesson.id)));
  const scenes=window.SANA_FORKS_SCENES;
  assert.equal(scenes.length,20);
  assert.equal(new Set(scenes.map(s=>s.lesson)).size,20);
  for(const s of scenes){
    assert.ok(lessonIds.has(s.lesson),s.lesson);
    assert.ok(fs.existsSync(new URL('assets/'+s.art+'.webp',root)));
    assert.equal(s.roles.length,2);
    assert.equal(s.choices.length,3);
    for(const row of [s.title,s.setting,...s.roles.flat(),...s.choices.flat(),s.history]) {
      assert.equal(row.length,3);
      assert.ok(row.every(text=>text.trim().length>1));
    }
    for(let language=0;language<3;language++)
      assert.equal(new Set(s.choices.map(([,effect])=>effect[language])).size,3);
  }
});

test('role, proposal and completed paths survive language changes, reloads and replay',()=>{
  const storage=new Map();
  const a=fixture(storage);
  a.render('khanate');
  assert.match(a.main.innerHTML,/Чью роль вы выберете/);
  a.controls.get('[data-role]1').onclick();
  a.controls.get('[data-choice]2').onclick();
  assert.match(a.main.innerHTML,/Возможное последствие/);
  assert.doesNotMatch(a.main.innerHTML,/Как было в действительности/);
  a.window.SANA_I18N.lang='en';
  a.render('khanate');
  assert.match(a.main.innerHTML,/Move in successive groups/);
  a.controls.get('[data-reveal]').onclick();
  assert.match(a.main.innerHTML,/What actually happened/);
  assert.match(a.main.innerHTML,/#lesson\/khanate/);
  const b=fixture(storage);b.render();
  assert.match(b.main.innerHTML,/1 \/ 20/);
  assert.match(b.main.innerHTML,/Как было в действительности/);
  b.controls.get('[data-retry]').onclick();
  assert.match(b.main.innerHTML,/Чью роль вы выберете/);
  assert.match(b.main.innerHTML,/1 \/ 20/);
});

test('all sixty choices lead to source-linked debriefs on all three language routes',()=>{
  for(const language of ['kk','ru','en']){
    const a=fixture();a.window.SANA_I18N.lang=language;
    for(const s of a.window.SANA_FORKS_SCENES){
      for(let choice=0;choice<3;choice++){
        a.render(s.lesson);
        a.controls.get('[data-role]'+(choice%2)).onclick();
        a.controls.get('[data-choice]'+choice).onclick();
        const effect=s.choices[choice][1][['kk','ru','en'].indexOf(language)];
        assert.ok(a.main.innerHTML.includes(effect));
        a.controls.get('[data-reveal]').onclick();
        assert.ok(a.main.innerHTML.includes('#lesson/'+s.lesson));
        a.controls.get('[data-retry]').onclick();
      }
    }
    assert.match(a.main.innerHTML,/20 \/ 20/);
  }
});

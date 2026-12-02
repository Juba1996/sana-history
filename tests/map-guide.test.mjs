import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('all archive sheets render a translated reading guide with an original caption and a valid related page', () => {
  const root=new URL('../',import.meta.url);
  const node={style:{},classList:{toggle(){}},querySelector(){return this;}};
  const main={innerHTML:'',querySelector(){return node;}};
  const window={TARIH_ARCHIVE_PICTURES:[],TARIH_CARD_CAPTIONS:{},TARIH_PORTRAITS_EARLY:{},TARIH_PORTRAITS_MODERN:{}};
  const context=vm.createContext({window,document:{getElementById:()=>main},ResizeObserver:class{observe(){} disconnect(){}}});
  for(const file of ['lessons','early','late','culture','new-sections','activity-bank','history-sources','curriculum','atlas-early','atlas-modern','atlas','map-archive-data','map-archive','locales/corpus','locales/names','locales/maps']){
    vm.runInContext(fs.readFileSync(new URL(file+'.js',root),'utf8'),context,{filename:file});
  }
  const translations=new Map([...window.SANA_CORPUS,...window.SANA_NAME_TRANSLATIONS,...window.SANA_MAP_TRANSLATIONS].map(row=>[row[0],row]));
  const authored=new Set(window.SANA_MAP_TRANSLATIONS.map(row=>row[0]));
  const lessons=new Set(window.TARIH_CATEGORIES.flatMap(c=>c.lessons.map(l=>l.id)));
  const people=new Set(window.TARIH_ATLAS.people.map(person=>person.id));
  const sheets=window.TARIH_MAP_SHEETS;
  const targets={maps:new Set(sheets.map(map=>map.id)),person:people,lesson:lessons};
  assert.equal(sheets.length,141);
  for(const map of sheets){
    assert.ok(authored.has(map.title)&&(!map.note||authored.has(map.note)));
    const prompts=new Set();
    for(const language of [0,1,2]){
      window.SANA_I18N={pick:(...choices)=>choices[language],ui:value=>translations.get(value)?.[language]??value};
      const dispose=window.TARIH_MAP_LIBRARY.render({esc:s=>s,crumbs:()=>''},map.id);
      const guide=main.innerHTML.match(/<section class="mk-note"[^>]*>([\s\S]*?)<\/section>/)?.[1];
      assert.ok(guide,map.id);
      assert.ok(guide.includes('<p lang="kk">'+map.title+'</p>'),map.id);
      assert.ok(main.innerHTML.includes('src="assets/atlasmap-'+map.id+'.webp"'));
      const related=guide.match(/href="#(maps|person|lesson)\/([\w-]+)"/);
      assert.ok(related&&targets[related[1]].has(related[2]),map.id+' reference');
      assert.notEqual(related[2],map.id);
      prompts.add(guide.match(/<p>([^<]+)<\/p>/)[1]);
      dispose();
    }
    assert.equal(prompts.size,3,map.id+' prompt languages');
  }
});

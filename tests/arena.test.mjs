import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

function load() {
  const window = {};
  const context = vm.createContext({window});
  const run = filename => vm.runInContext(readFileSync(new URL('../'+filename,import.meta.url),'utf8'),context,{filename});
  run('early.js');
  run('late.js');
  window.TARIH_COURSE = {tracks:[{units:[...window.TARIH_EARLY,...window.TARIH_LATE]}]};
  window.SANA_I18N = {lang:'kk'};
  run('arena-core.js');
  run('arena-bank.js');
  return window;
}

test('each era supplies three distinct questions with original answer indices and texts in all three languages',()=>{
  const w=load();
  const original=w.TARIH_COURSE.tracks[0].units.flatMap(u=>u.lessons);
  const {topics,question}=w.SANA_ARENA_BANK;
  assert.equal(topics.length,7);
  for(const t of topics) {
    assert.ok(t.lessons.length>=3);
    for(const id of t.lessons) {
      const source=original.find(l=>l.id===id);
      for(const lang of ['kk','ru','en']){
        w.SANA_I18N.lang=lang;
        const q=question(id);
        assert.equal(q.correct,source.correct);
        assert.equal(q.options.length,3);
        assert.equal(new Set(q.options).size,3);
        assert.ok(q.text&&q.explanation&&q.options.every(Boolean));
        if(lang==='kk')assert.equal(q.text,source.question);
        else assert.notEqual(q.text,source.question);
      }
    }
  }
});

test('battle fixes bot selections before player answers and scores the same three questions',()=>{
  const w=load(), bank=w.SANA_ARENA_BANK, rules=w.SANA_ARENA;
  const round=rules.beginRound(bank.topics[3],bank.question,1,()=>0.04);
  assert.equal(new Set(round.ids).size,3);
  assert.equal(round.player.length,0);
  assert.equal(rules.score(round,'bot',bank.question),3);
  round.player=round.ids.map(id=>(bank.question(id).correct+1)%3);
  assert.equal(rules.score(round,'player',bank.question),0);
  assert.equal(rules.score(round,'bot',bank.question),3);
  assert.notEqual(rules.botAnswer(bank.question(round.ids[0]),0,()=>.99),bank.question(round.ids[0]).correct);
});

test('territory moves require adjacency, protect camps and claim at most one district per correct answer',()=>{
  const rules=load().SANA_ARENA, owners=rules.initialOwners();
  assert.equal(owners.length,19);
  const available=rules.targets(owners,0);
  const target=available[0];
  const remote=owners.findIndex((o,i)=>o===-1&&!available.includes(i));
  assert.equal(rules.capture(owners,0,remote,true),false);
  assert.equal(rules.capture(owners,0,target,false),false);
  assert.equal(rules.capture(owners,0,target,true),true);
  assert.equal(owners[target],0);
  assert.equal(rules.capture(owners,0,target,true),false);
  for(const side of [0,1,2]){
    for(const camp of rules.camps) assert.equal(rules.capture(owners,side,camp,true),false);
  }
  for(let turn=0;turn<8;turn++){
    for(const side of [0,1,2]){
      const legal=rules.targets(owners,side),next=rules.botTarget(owners,side);
      if(next===null){assert.equal(legal.length,0);continue;}
      assert.ok(legal.includes(next));
      const prior=rules.points(owners,side);
      assert.ok(rules.capture(owners,side,next,true));
      assert.equal(rules.points(owners,side)-prior,rules.towers.includes(next)?2:1);
    }
  }
  rules.camps.forEach((camp,side)=>assert.equal(owners[camp],side));
});

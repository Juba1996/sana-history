'use strict';

/* Online inference in a two-state Bayesian knowledge tracing model.
   Each skill has its own posterior. Parameters are prototype assumptions;
   they are not estimates fitted to a classroom dataset. */
(() => {
  const skills = {
    order: {name:'Оқиға ретін анықтау', short:'Уақыт реті', icon:'time', art:'era-khanate'},
    match: {name:'Деректерді сәйкестендіру', short:'Сәйкестендіру', icon:'people', art:'portrait-shokan'},
    map: {name:'Картадан орын табу', short:'Тарихи карта', icon:'map', art:'era-medieval'}
  };
  const prior=.35, slip=.12, learn=.08;
  const catalog=window.TARIH_CATEGORIES.flatMap(category=>category.lessons.filter(l=>l.activity).map(l=>({
    id:l.id, name:l.title, category:category.name, task:l.activity
  })));
  const byId=new Map(catalog.map(entry=>[entry.id,entry]));
  const skillIds=Object.keys(skills);
  function localDay(){
    const now=new Date();
    return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  }
  function sanitize(events){
    return Array.isArray(events)?events.filter(e=>e && byId.has(e.id) && typeof e.ok==='boolean' && /^\d{4}-\d{2}-\d{2}$/.test(e.day)).slice(-360):[];
  }
  function chance(task){
    if(task.type==='map')return 1/task.cities.length;
    const n=task.type==='match'?task.pairs.length:task.order.length;
    let ways=1;
    for(let i=2;i<=n;i++)ways*=i;
    return Math.max(.02,1/ways);
  }
  function infer(events){
    const reports=Object.fromEntries(skillIds.map(key=>[key,{p:prior,count:0,right:0}]));
    for(const e of events){
      const q=byId.get(e.id)?.task;
      if(!q)continue;
      const row=reports[q.type];
      const evidenceKnown=row.p*(e.ok?1-slip:slip);
      const evidenceLearning=(1-row.p)*(e.ok?chance(q):1-chance(q));
      const posterior=evidenceKnown/(evidenceKnown+evidenceLearning);
      row.p=Math.min(.995,posterior+(1-posterior)*learn);
      row.count++;
      if(e.ok)row.right++;
    }
    return reports;
  }
  function observe(state,id,ok){
    if(!byId.has(id))return false;
    const day=localDay();
    const events=state.skillHistory;
    if(events.some(e=>e.day===day&&e.id===id))return false;
    events.push({day,id,ok});
    if(events.length>360)events.shift();
    return true;
  }
  function recommend(state,{type,exclude=[]}={}){
    const report=infer(state.skillHistory);
    const candidates=catalog.filter(c=>(!type||c.task.type===type)&&!exclude.includes(c.id));
    const day=localDay();
    const eligible=candidates.filter(c=>!state.skillHistory.some(e=>e.day===day&&e.id===c.id));
    const pool=eligible.length?eligible:candidates;
    if(!pool.length)return null;
    const lastIndex=id=>state.skillHistory.map(e=>e.id).lastIndexOf(id);
    const rank=c=>skillIds.indexOf(c.task.type);
    return [...pool].sort((a,b)=>
      report[a.task.type].p-report[b.task.type].p ||
      lastIndex(a.id)-lastIndex(b.id) ||
      Number(state.completed.includes(b.id))-Number(state.completed.includes(a.id)) ||
      rank(a)-rank(b)
    )[0];
  }
  function reason(state,entry){
    const r=infer(state.skillHistory),item=r[entry.task.type];
    if(!state.skillHistory.length)return 'Алғашқы ұсыныс. Бір тапсырма орындасаң, келесі ұсыныс жауабыңа қарай өзгереді.';
    if(!item.count)return 'Бұл дағды бойынша алғашқы жауабың әлі тіркелмеді. Модель оны байқап көруді ұсынады.';
    if(item.p===Math.min(...Object.values(r).map(s=>s.p)))return 'Алғашқы жауаптарыңа қарағанда, осы дағдыны тағы жаттықтырған пайдалы.';
    return 'Бүгінгі жауаптарың ескерілді. Бұл жаттығу дағдыны басқа дерекпен қайталауға көмектеседі.';
  }
  window.TARIH_TUTOR={skills,skillIds,catalog,byId,sanitize,infer,observe,recommend,reason};
})();

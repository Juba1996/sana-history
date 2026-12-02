'use strict';
(() => {
  const course = window.TARIH_COURSE;
  const pathUrl = (track,unit) => '#path/'+track.id+(unit?'/'+unit.id:'');
  const examUrl = (track,unit) => '#checkpoint/'+track.id+'/'+unit.id;
  const bookUrl = lesson => '#lesson/'+lesson.id;
  const readCount = (unit,state) => unit.lessons.filter(l=>state.completed.includes(l.id)).length;
  const unitLabel = {passed:'Аяқталды',current:'Ашық деңгей',locked:'Әзірге жабық'};

  function homeCards({state,ic,img}) {
    return `<section class="course-pick" aria-labelledby="pick-title">
      <div class="section-head"><div><div class="eyebrow">${ic('compass')} Деңгейлер</div>
        <div class="section-title-row"><h2 id="pick-title">Оқу жолың</h2></div></div></div>
      <div class="track-pair">${course.tracks.map(track=>{
        const passed=track.units.filter(u=>state.passedUnits.includes(u.id)).length;
        const enrolled=track.units.some(u=>readCount(u,state)>0);
        return `<a class="track-tile track-${track.id}" href="${pathUrl(track)}">
          <img class="track-art" src="${img(track.art)}" alt="">
          <div class="track-copy"><div class="track-stat">${ic(track.icon)} ${track.units.length} деңгей · ${track.units.flatMap(u=>u.lessons).length} сабақ</div>
          <h3>${track.name}</h3><p>${track.description}</p>
          <div class="mini-trail" aria-hidden="true">${track.units.map((u,i)=>`<i class="${i<passed?'achieved':i===passed?'next':''}"></i>`).join('')}</div>
          <span class="track-link">${passed===track.units.length?'Қайталау':enrolled?'Жалғастыру':'Бағытты ашу'} ${ic('right')}</span></div>
        </a>`;
      }).join('')}</div></section>`;
  }

  function unitNav(track,unit,state,ic) {
    return `<aside class="unit-sidebar"><h2>Деңгейлер</h2><ol>${track.units.map((u,i)=>{
      const status=course.unitState(track,u,state);
      return `<li><a href="${pathUrl(track,u)}" class="unit-pick ${status} ${u===unit?'selected':''}" ${u===unit?'aria-current="step"':''}>
        <span class="unit-medal">${status==='passed'?ic('check'):status==='locked'?ic('lock'):i+1}</span>
        <span><small>${i+1}-деңгей</small><b>${u.name}</b></span></a></li>`;
    }).join('')}</ol></aside>`;
  }

  function pathPage(track,unit,{state,ic,img,crumbs}) {
    const index=track.units.indexOf(unit);
    const status=course.unitState(track,unit,state);
    const next=unit.lessons.find(l=>!state.completed.includes(l.id));
    const passed=track.units.filter(u=>state.passedUnits.includes(u.id)).length;
    const read=readCount(unit,state);
    const ready=status!=='locked'&&read===unit.lessons.length;
    const links=unit.lessons.map((lesson,i)=>{
      const done=state.completed.includes(lesson.id);
      const open=status!=='locked'&&(done||next===lesson);
      const tone=open?(done?'complete':'playable'):'sealed';
      const body=`<span class="node-coin">${ic(open?(done?'check':'book'):'lock')}</span>
        <span class="node-copy"><small>${i+1}-сабақ</small><strong>${lesson.title}</strong></span>
        <span class="node-state">${open?(done?'Қайталау':'Оқу'):ic('lock')}</span>`;
      return `<li class="node ${tone}">${open?`<a href="${bookUrl(lesson)}">${body}</a>`:`<div aria-disabled="true">${body}</div>`}</li>`;
    });
    document.getElementById('main').innerHTML=`<div class="shell inner path-page">
      ${crumbs([['Оқу жолы']])}<div class="path-heading"><div><div class="eyebrow">${ic('compass')} Деңгей бойынша оқу</div><h1 class="page-title">Оқу жолы</h1></div>
        <div class="track-tabs" aria-label="Оқу бағытын таңдау">${course.tracks.map(t=>`<a href="${pathUrl(t)}" ${track===t?'aria-current="page"':''}>${ic(t.icon)}${t.name}</a>`).join('')}</div></div>
      <div class="path-layout">${unitNav(track,unit,state,ic)}<section class="path-board">
        <div class="unit-cover"><img src="${img(unit.art)}" alt=""><div class="unit-cover-copy"><div class="eyebrow">${track.name} · ${index+1}-деңгей</div><h2>${unit.name}</h2><span>${unit.period}</span></div></div>
        <div class="board-body"><div class="unit-summary"><span class="level-state ${status}">${ic(status==='locked'?'lock':status==='passed'?'check':'compass')}${unitLabel[status]}</span><span>${read}/${unit.lessons.length} сабақ аяқталды</span></div>
          <p class="unit-intro">${unit.intro}</p>${status==='locked'?`<p class="level-hint">Бұл деңгейді ашу үшін <a href="${pathUrl(track,track.units[course.currentIndex(track,state)])}">қазіргі деңгейіңді</a> аяқтап, қорытынды сынақтан өт.</p>`:''}
          <ol class="lesson-nodes">${links.join('')}</ol>
          <div class="checkpoint-row ${ready?'ready':''}"><span class="checkpoint-icon">${ic('award')}</span><div><h3>Деңгей сынағы</h3><p>${status==='passed'?'Бұл деңгейді меңгердің.':ready?'Барлық сабақты аяқтадың. Біліміңді тексер.':'Әуелі осы деңгейдің барлық сабағын аяқта.'}</p></div>
            ${ready?`<a class="btn" href="${examUrl(track,unit)}">${status==='passed'?'Қайталау':'Сынақтан өту'}</a>`:ic('lock')}</div>
        </div></section></div><p class="path-footer">${ic('map')} ${track.name} · ${passed}/${track.units.length} деңгей аяқталды. <a href="#section/${track.id==='history'?'history':'traditions'}">Кітапханада еркін оқу</a></p>
      </div>`;
  }

  function taskSources(q,ic,esc){
    return course.sourcesFor(q).map(s=>`<a class="act-source" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${ic('external')} ${esc(s.label)}</a>`).join('');
  }

  /* Each answer must be checked. The first successful pass owns the award. */
  function exercise(root,{questions,start=0,label,ic,esc,onAdvance,onFinish,onJudge,offset=0,roundSize=questions.length}) {
    let index=Math.max(0,Math.min(start,questions.length-1));
    function draw(moveFocus) {
      const q=questions[index], typed=Boolean(q.type);
      const section=q.context?`<details class="evidence-note"><summary>Тапсырмаға қажет дерек</summary><p>${esc(q.context)}</p></details>`:'';
      const cite=typed?`<div class="act-references">${taskSources(q,ic,esc)}</div>`:'';
      root.innerHTML=`<div class="task-top"><div class="eyebrow">${ic(typed?window.TARIH_TUTOR.skills[q.type].icon:'compass')} ${typed?window.TARIH_TUTOR.skills[q.type].short:label}</div><span>${offset+index+1} / ${roundSize}</span></div>
        <div class="task-meter" aria-hidden="true">${Array.from({length:roundSize},(_,n)=>`<i class="${n<=offset+index?'lit':''}"></i>`).join('')}</div>
        <form id="test-form"><fieldset><legend tabindex="-1">${esc(q.question)}</legend>${section}
          ${typed?'<div class="activity-host"></div>':q.options.map((s,i)=>`<label class="answer"><input type="radio" name="answer" value="${i}"><span>${esc(s)}</span></label>`).join('')}</fieldset>
          <div class="act-actions"><button class="btn" id="submit-answer" disabled>Жауапты тексеру</button>${cite}</div>
          <p class="feedback" id="feedback" role="status"></p></form><div id="result" aria-live="polite"></div>`;
      const form=root.querySelector('form'),submit=root.querySelector('#submit-answer'),feedback=root.querySelector('#feedback');
      let answered=false,observed=false,activity;
      function changed(){
        if(answered)return;
        submit.disabled=typed?!activity.ready():!form.querySelector('input:checked');
        feedback.textContent='';
      }
      if(typed)activity=window.TARIH_ACTIVITIES.mount(form.querySelector('.activity-host'),q,changed);
      else form.onchange=changed;
      if(moveFocus)root.querySelector('legend').focus({preventScroll:true});
      form.onsubmit=e=>{
        e.preventDefault();
        if(answered||submit.disabled)return;
        const correct=typed?activity.check():Number(form.querySelector('input:checked').value)===q.correct;
        if(!observed){onJudge?.(q,correct);observed=true;}
        if(!correct){
          feedback.textContent=typed?[activity.feedback(),q.hint].filter(Boolean).join(' '):'Бұл жауап сәйкес келмейді. Сұрақты қайта оқып, басқа нұсқаны таңда.';
          submit.disabled=true;return;
        }
        answered=true;
        if(typed)activity.freeze();
        if(index===questions.length-1){onFinish(q.explanation);return;}
        onAdvance(index+1);
        form.querySelector('fieldset').disabled=true;submit.hidden=true;
        root.querySelector('#result').innerHTML=`<div class="task-correct"><b>${ic('check')} Дұрыс жауап</b><p>${esc(q.explanation)}</p><button class="btn" type="button">Келесі тапсырма</button></div>`;
        feedback.textContent='';
        const next=root.querySelector('#result button');
        next.onclick=()=>{index++;draw(true);};next.focus({preventScroll:true});
      };
    }
    draw(false);
  }

  function judge(ctx,q,correct){
    if(q.lessonId && window.TARIH_TUTOR.observe(ctx.state,q.lessonId,correct))ctx.save();
  }

  function lessonQuiz(root,lesson,section,ctx,award,material) {
    const {state,save,ic,esc}=ctx;
    const {track,unit}=course.lessonLocation.get(lesson.id);
    const reviewing=state.completed.includes(lesson.id);
    exercise(root,{questions:[lesson,lesson.activity||lesson.practice],onJudge:(q,ok)=>judge(ctx,q,ok),start:reviewing?0:state.exerciseSteps[lesson.id],ic,esc,label:reviewing?'Біліміңді қайтала':'Сабақ тапсырмалары',
      onAdvance(step){if(!reviewing){state.exerciseSteps[lesson.id]=step;save();}},
      onFinish(explanation){
        delete state.exerciseSteps[lesson.id];
        const fresh=award(section,lesson);
        const next=unit.lessons.find(l=>!state.completed.includes(l.id));
        const status=course.unitState(track,unit,state);
        let target=pathUrl(track), action='Оқу жолына өту';
        if(status!=='locked'){
          if(next){target=bookUrl(next);action='Келесі сабақ';}
          else if(status!=='passed'){target=examUrl(track,unit);action='Деңгей сынағына өту';}
        }
        root.innerHTML=`<div class="win earned-screen" tabindex="-1"><div class="eyebrow">${ic('check')} Екі жауап та дұрыс</div><h3>${fresh?'Сабақ аяқталды':'Сабақты қайталадың'}</h3>
          <p>${esc(explanation)}</p><p class="completion-note">${fresh?`Сыйлығың: былғары ×2, ағаш ×1, ${material.toLowerCase()} ×1 және 10 тәжірибе ұпайы.`:'Бұл сабақтың сыйлығын бұрын алғансың.'}</p>
          <div class="win-actions"><a class="btn" href="${target}">${ic('compass')} ${action}</a><a class="outline-btn" href="#collection">${ic('collection')} Менің жинағым</a></div></div>`;
        root.querySelector('.win').focus({preventScroll:true});
      }
    });
  }

  function checkpoint(track,unit,ctx){
    const {state,save,ic,img,crumbs,esc}=ctx;
    if(course.unitState(track,unit,state)==='locked'||readCount(unit,state)<unit.lessons.length){
      pathPage(track,unit,ctx);return;
    }
    const reviewing=state.passedUnits.includes(unit.id);
    const pos=track.units.indexOf(unit);
    const key='checkpoint-'+unit.id;
    const questions=unit.lessons.map((l,i)=>l.activity||(i%2===0?l.practice:l));
    document.getElementById('main').innerHTML=`<div class="shell inner exam-page">${crumbs([['Оқу жолы',pathUrl(track,unit)],['Деңгей сынағы']])}
      <div class="exam-header"><div class="eyebrow">${ic('award')} ${track.name} · ${pos+1}-деңгей</div><h1 class="page-title">${unit.name}</h1>
      <p>Деңгей сынағында ${questions.length} сұрақ бар. Тақырыптарды еске түсіріп, әрқайсысына жауап бер.</p></div><section class="quiz exam-card" id="exam-quiz"></section></div>`;
    const root=document.getElementById('exam-quiz');
    exercise(root,{questions,ic,esc,onJudge:(q,ok)=>judge(ctx,q,ok),label:'Деңгей сынағы',start:reviewing?0:state.exerciseSteps[key],
      onAdvance(step){if(!reviewing){state.exerciseSteps[key]=step;save();}},
      onFinish(explanation){
        const fresh=!state.passedUnits.includes(unit.id), next=track.units[pos+1];
        delete state.exerciseSteps[key];
        if(fresh)state.passedUnits.push(unit.id);
        save();
        root.innerHTML=`<div class="exam-win earned-screen" tabindex="-1"><span class="big-medal">${ic('award')}</span>
          <div class="eyebrow">${fresh?'+20 тәжірибе ұпайы':'Сынақты қайталадың'}</div>
          <h2>${next?'Деңгей аяқталды!':'Бағытты аяқтадың!'}</h2><p>${esc(explanation)}</p>
          <p>${next?`Келесі деңгей: «${next.name}».`:`«${track.name}» бағытының барлық деңгейін меңгердің.`}</p>
          <div class="win-actions"><a class="btn" href="${pathUrl(track,next)}">${next?'Келесі деңгейге өту':'Оқу жолын көру'}</a><a class="outline-btn" href="#home">Басты бет</a></div></div>`;
        root.querySelector('.exam-win').focus({preventScroll:true});
      }
    });
  }
  window.TARIH_JOURNEY={homeCards,pathPage,checkpoint,lessonQuiz,pathUrl,exercise,taskSources};
})();


'use strict';

(() => {
  const tutor=window.TARIH_TUTOR;
  const rounds=3;
  const demoIds=['first-khaganate','abylai','silk-road'];
  const root=()=>document.getElementById('main');
  const modes={
    demo:'Үш тәсілді байқап көр', adaptive:'Жеке қайталау',
    order:'Оқиғалар реті', match:'Сәйкестендіру', map:'Картадан тап'
  };
  const descriptions={
    order:'Оқиғаларды ертеден кейінге қарай орналастыр.',
    match:'Тұлғаны еңбегімен, ұғымды сипаттамасымен жұптастыр.',
    map:'Географиялық дерекке сүйеніп, қаланың орнын белгіле.'
  };

  function nextEntry(mode,state,index,used){
    if(mode==='demo')return tutor.byId.get(demoIds[index]);
    return tutor.recommend(state,{type:tutor.skills[mode]?mode:undefined,exclude:used});
  }
  function start(mode,state,save){
    const first=nextEntry(mode,state,0,[]);
    state.practiceRun={mode,ids:[first.id],first:[],index:0,solved:false,finished:false};
    save();
  }
  function validRun(run,mode){
    return run?.mode===mode && Array.isArray(run.ids) && run.ids.length>0 && run.ids.length<=rounds &&
      run.ids.every(id=>tutor.byId.has(id)) && Array.isArray(run.first) &&
      Number.isInteger(run.index) && run.index>=0 && run.index<run.ids.length;
  }

  function homeLink({ic}){
    return `<a href="#practice" class="lab-strip">
      <span class="lab-strip-icon">${ic('compass')}</span><span><strong>Жаттығу алаңы</strong>
      <small>Оқиғаларды ретте, тарихи тұлғаларды таны және картадан қалаларды тап.</small></span>
      <span class="lab-strip-action">Жаттығуға өту ${ic('right')}</span>
    </a>`;
  }

  function hub({state,img,ic,crumbs}){
    const entry=tutor.recommend(state);
    const report=tutor.infer(state.skillHistory);
    root().innerHTML=`<div class="shell inner practical">${crumbs([['Жаттығу алаңы']])}
      <section class="lab-hero"><img src="${img('era-medieval')}" alt=""><div class="lab-hero-copy">
        <div class="eyebrow">${ic('compass')} Тарихи жаттығулар</div><h1 class="page-title">Жаттығу алаңы</h1>
        <p>Уақытты, адамды және мекенді байланыстырып көр. Бір айналымда үш тапсырма орындайсың.</p>
        <div class="lab-hero-actions"><a class="btn" href="#practice/demo">${ic('compass')} Үш тәсілді байқап көру</a><a class="outline-btn" href="#game">${ic('collection')} Жұптарды табу</a></div></div></section>
      <section class="lab-types"><h2>Жаттығу түрін таңда</h2><div class="lab-types-grid">${tutor.skillIds.map(type=>{
        const skill=tutor.skills[type],count=tutor.catalog.filter(v=>v.task.type===type).length;
        const art=type==='map'?window.TARIH_ACTIVITIES.mapPreview():`<img src="${img(skill.art)}" alt="">`;
        return `<a class="lab-type lab-${type}" href="#practice/${type}"><div class="lab-type-image">${art}<span class="lab-emblem">${ic(skill.icon)}</span></div><div class="lab-type-copy"><small>${count} тапсырма</small><h3>${modes[type]}</h3><p>${descriptions[type]}</p></div></a>`;
      }).join('')}</div></section>${window.TARIH_PLAY.gamesGrid({ic,img},true)}
      ${window.TARIH_DISCOVERY.soundPanel({ic,img})}<section class="coach-panel"><div><div class="eyebrow">${ic('spark')} Бейімделетін жаттығу</div><h2>Жеке қайталау</h2>
      <p>${tutor.reason(state,entry)}</p><p class="coach-pick">Ұсынылған дағды · <b>${tutor.skills[entry.task.type].name}</b></p>
      <a class="btn" href="#practice/adaptive">${ic('book')} ${state.practiceRun?.mode==='adaptive'&&!state.practiceRun.finished?'Қайталауды жалғастыру':'Қайталауды бастау'}</a>
      <a class="coach-method" href="#about">Ұсыныс қалай жасалады?</a></div>
      <div class="skill-profile"><h3>Алғашқы жауаптарың</h3>${tutor.skillIds.map(k=>`<div class="skill-line">${ic(tutor.skills[k].icon)}<span>${tutor.skills[k].short}</span><b>${report[k].count?report[k].right+' / '+report[k].count:'Әлі жауап жоқ'}</b><span class="skill-p" title="Модель бағалаған меңгеру ықтималдығы"><i style="width:${Math.round(report[k].p*100)}%"></i></span><em class="skill-pct">${Math.round(report[k].p*100)}%</em></div>`).join('')}
      <small>Пайыз — байес моделі бағалаған дағдыны меңгеру ықтималдығы. Модель ең төмен дағдыны алдымен ұсынады. Әр тапсырманың бір күндегі алғашқы жауабы есепке алынады.</small></div></section></div>`;
    root().querySelectorAll('a[href^="#practice/"]').forEach(link=>link.addEventListener('click',e=>{
      const mode=link.hash.split('/')[1];
      if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&state.practiceRun?.mode===mode&&state.practiceRun.finished)delete state.practiceRun;
    }));
  }

  function play(mode,ctx){
    const {state,save,ic,esc,crumbs}=ctx;
    if(!validRun(state.practiceRun,mode))start(mode,state,save);
    const run=state.practiceRun,entry=tutor.byId.get(run.ids[run.index]);
    const answerCount=run.first.filter(v=>v===true).length;
    root().innerHTML=`<div class="shell inner lab-play">${crumbs([['Жаттығу алаңы','#practice'],[modes[mode]]])}
      <div class="eyebrow">${ic('compass')} Жаттығу алаңы</div><h1 class="page-title">${modes[mode]}</h1>
      <p class="lab-round-line">${run.finished?'Айналым аяқталды':esc(entry.category)+' · '+esc(entry.name)}</p>
      <section class="quiz lab-task" id="lab-task"></section><div id="lab-caption"></div></div>`;
    const box=document.getElementById('lab-task');
    if(run.finished){
      const next=tutor.recommend(state);
      box.innerHTML=`<div class="exam-win earned-screen" tabindex="-1"><span class="big-medal">${ic('award')}</span><h2>Үш тапсырманы орындадың!</h2>
        <p>Алғашқы талпыныста дұрыс орындалғаны: ${answerCount} / ${rounds}.</p>
        <p>Келесі ұсыныс · ${tutor.skills[next.task.type].name}.</p>
        <div class="win-actions"><button class="btn" id="retrain">Жаңа айналым</button><a class="outline-btn" href="#practice">Алаңға оралу</a></div></div>`;
      document.getElementById('retrain').onclick=()=>{start(mode,state,save);play(mode,ctx);};
      return;
    }
    function solved(focus){
      box.innerHTML=`<div class="task-correct lab-done" tabindex="-1"><b>${ic('check')} Дұрыс жауап · ${run.index+1} / ${rounds}</b>
        <p>${esc(entry.task.explanation)}</p><div class="act-references">${window.TARIH_JOURNEY.taskSources(entry.task,ic,esc)}</div>
        <div><button class="btn" id="lab-next">${run.index===rounds-1?'Қорытындыны көру':'Келесі тапсырма'}</button></div></div>`;
      const button=document.getElementById('lab-next');
      button.onclick=()=>{
        if(run.index===rounds-1)run.finished=true;
        else{
          const chosen=nextEntry(mode,state,run.index+1,run.ids);
          run.ids.push(chosen.id);run.index++;run.solved=false;
        }
        save();play(mode,ctx);
        document.querySelector('#lab-task legend,#lab-task [tabindex="-1"]')?.focus({preventScroll:true});
      };
      if(focus)button.focus({preventScroll:true});
    }
    if(run.solved)solved(false);
    else window.TARIH_JOURNEY.exercise(box,{questions:[entry.task],offset:run.index,roundSize:rounds,label:modes[mode],ic,esc,
      onJudge(q,correct){
        if(typeof run.first[run.index]!=='boolean')run.first[run.index]=correct;
        tutor.observe(state,entry.id,correct);save();
      },
      onFinish(){run.solved=true;save();solved(true);}
    });
    document.getElementById('lab-caption').innerHTML=`<p class="lab-caption"><a href="#lesson/${entry.id}">${ic('book')} Сабақ мәтінін оқу</a><a href="#practice">Жаттығу алаңына оралу</a></p>`;
  }

  const media=[
    ['Абылай хан · 2000 жылғы пошта маркасы','https://commons.wikimedia.org/wiki/File:2000_Stamp_of_Kazakhstan_-_Abylai_Khan_(cropped).jpg'],
    ['Абай Құнанбайұлы · тарихи фотосурет','https://commons.wikimedia.org/wiki/File:Abai_Kunanbaev.jpg'],
    ['Шоқан Уәлиханов · 1860 жылғы фотосурет','https://commons.wikimedia.org/wiki/File:Russian_scientist_and_traveller_Shokan_Valikhanov_during_his_visit_in_Saint-Petersburg_in_1860.jpg'],
    ['Ыбырай Алтынсарин · тарихи фотосурет','https://commons.wikimedia.org/wiki/File:Altynsarin.jpg'],
    ['Дина Нұрпейісова · Қазпошта, 2011 жылғы марка','https://commons.wikimedia.org/wiki/File:Stamps_of_Kazakhstan,_2011-22.jpg']
  ];
  const geography=[
    ['Natural Earth · қазіргі мемлекеттік шекаралар','https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/'],
    ['Natural Earth · елді мекендер','https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/'],
    ['Natural Earth · көлдер','https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-lakes/'],
    ['Natural Earth · пайдалану шарттары','https://www.naturalearthdata.com/about/terms-of-use/'],
    ['ЮНЕСКО · Талғар қалашығы жөніндегі есеп','https://whc.unesco.org/document/139846'],
    ['ЮНЕСКО · Отырар қалашығының координаттары','https://whc.unesco.org/document/226095']
  ];
  function about({ic,esc,crumbs}){
    const external=(label,url)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${ic('external')}</a>`;
    const links=items=>`<ul class="reference-links">${items.map(([label,url])=>`<li>${external(label,url)}</li>`).join('')}</ul>`;
    const categories=window.TARIH_CATEGORIES;
    root().innerHTML=`<div class="shell inner about-page">${crumbs([['Жоба және дереккөздер']])}
      <div class="eyebrow">${ic('book')} SANA History</div><h1 class="page-title">Жоба және дереккөздер</h1>
      <section class="about-block"><h2>Ойын арқылы тарихты үйрену</h2><p>SANA History қазақша оқитын оқушыларға жылды жаттаумен қатар оқиғаны дәуірімен, тұлғаны еңбегімен және қаланы орнымен байланыстыруға көмектеседі. Қате жауаптан кейін оқушы тірек деректі оқып, жауабын қайта құрастырады.</p>
      <p>Жоба ITFest 2026 байқауының 16-тақырыбына — квест, ойын және виртуалды саяхат элементтері бар тарихи білім ойынына — сәйкестендірілді.</p>
      <a class="btn" href="#practice/demo">${ic('compass')} Үш тапсырманы орындап көру</a></section>
      <section class="about-block"><h2>ЖИ оқуға қалай көмектеседі?</h2>
      <p>Браузерде жұмыс істейтін байестік модель реттілік, сәйкестендіру және карта дағдыларын жеке қадағалайды. Мысалы, оқушы тұлғаларды дұрыс жұптап, қала орнынан қателессе, модель картамен жаттығуды қайта ұсына алады.</p>
      <p>Модель әр тапсырманың сол күнгі алғашқы жауабын пайдаланады. Есептеуде дағдыны бастапқы меңгеру, кездейсоқ табу, жаңылу және жаттығу арқылы үйрену ықтималдықтары ескеріледі. Прототиптегі параметрлер сынақ үшін таңдалған. Жауаптар мен прогресс осы браузерде сақталады.</p>
      ${links([['Corbett және Anderson · Knowledge Tracing (1994)','https://doi.org/10.1007/BF01099821']])}</section>
      <section class="about-block"><h2>Тұлғамен сұхбат</h2>
      <p>100 тұлғаның бірін таңдап, өз сұрағыңды қой. Qolda моделі тұлғаның өмірбаянын, атластан табылған үзінділерді және алдыңғы сұрақтарыңды пайдаланып жауап құрастырады. Бұл — оқу үшін жасалған көркем сұхбат. Тарихи мәліметті жауаптың астындағы дереккөзбен салыстыра аласың.</p>
      <p>Модель алғашқы қолданғанда жүктеледі (2,08 ГБ). Дайын GGUF файлын да таңдауға болады. Сұрақ пен жауап осы құрылғыда өңделеді.</p>
      <a class="btn" href="#ask">${ic('spark')} Тұлғамен сөйлесу</a>
      ${links([['ISSAI · Qolda моделі','https://huggingface.co/issai/Qolda'],['wllama · браузерде модельді іске қосу','https://github.com/ngxson/wllama']])}</section>
      <section class="about-block"><h2>Атлас деректерінен іздеу</h2>
      <p>Кітапханашы сұрақтағы сөздердің түбірін 74 сабақ пен 100 тұлғаның өмірбаянындағы үзінділермен салыстырады. BM25 іздеу әдісі сәйкес мәтіндерді реттейді. Нәтижеде атластағы үзінді мен дереккөз көрсетіледі.</p>
      <a class="btn" href="#ask/library">${ic('book')} Дерек іздеу</a>
      <div class="eval-block" id="ask-eval"><h3>Іздеу жүйесі дереккөзді қаншалықты дәл табады?</h3>
      <p>Көмекшіні үш сұрақ жиынтығымен тексердік. Бірінші жиынтық — әр сабақтың өз тест сұрағы. Шекті мәндер тек осы жиынтықта және бөлек жазылған 27 бөгде сұрақта бапталды. Екінші жиынтық — оқушы тілімен жазылған 35 сұрақ, әрқайсысына дұрыс дереккөз алдын ала белгіленген. Үшінші жиынтық — атласқа қатысы жоқ 30 сұрақ, оған көмекші жауап бермеуі керек.</p>
      <div class="eval-table" id="ask-eval-table"><div><b>33 / 35</b><span>Оқушы сұрақтары: дұрыс дереккөз табылды (94%)</span></div><div><b>26 / 30</b><span>Бөгде сұрақтар: көмекші жауап беруден бас тартты (87%)</span></div><div><b>61 / 74</b><span>Сабақ сұрақтары: дұрыс сабақ табылды. Жауап берген жағдайда дәлдік — 92%</span></div></div>
      <p class="eval-note">Шектеулер: бөгде сұрақтардың төртеуіне көмекші әлі де жауап береді. Мысалы, «Рим империясы» сұрағына Аттила туралы үзіндіні ұсынады, себебі атласта Рим сөзі кездеседі. Тексеру жиынтығы әзірлеу барысында бірнеше рет іске қосылды, сондықтан нәтиже аздап асыра бағалануы мүмкін. Алғашқы нұсқаның көрсеткіштері 30 / 35 және 24 / 30 болды.</p>
      <button type="button" class="outline-btn" id="ask-eval-run">${ic('check')} Тексеруді қазір іске қосу</button><div id="ask-eval-live" aria-live="polite"></div></div>
      ${links([['Robertson және Zaragoza · The Probabilistic Relevance Framework: BM25 and Beyond (2009)','https://doi.org/10.1561/1500000019']])}</section>
      <section class="about-block"><h2>Тарихи карталар жинағы</h2><p>Команданың «КАРТА» архивінен 141 жеке карта мен сызба алынды. Картаны ашқанда бастапқы файл атауын және бар болса, бет нөмірін көресің. Жазулар түпнұсқа тілінде сақталған.</p><a class="btn" href="#maps">${ic('map')} Карталарды қарау</a></section>
      <section class="about-block"><h2>Квест, ойындар және токендер</h2>
      <p><b>Жібек жолы саяхаты</b> — бес бекетті виртуалды саяхат. Керуен Талғардан Құлан, Тараз, Отырар арқылы Түркістанға жетеді. Әр бекеттің мәтіні мен сұрағы атластағы сабаққа сүйенеді, дұрыс жауап суреттің бір бөлігін ашады.</p>
      <p><b>Дерек пе, аңыз ба?</b> ойынында оқушы деректі үш түрге ажыратады: сол заманның айғағы, кейінгі баяндау және ауыз әдебиеті мен аңыз. Карточкалар Геродот, Дулати, Орхон жазуы, жыраулар мұрасы сияқты сабақтағы мысалдардан құралған.</p>
      <p><b>Тарихи сайыс</b> бір құрылғыда екі ойыншыға арналған. <b>Уақыт таспасы</b> 100 тұлға мен тарих сабақтарындағы оқиғаларды бір шкалаға орналастырады. <b>Ұлттық киім</b> бөліміндегі кейіпкерлер — шартты сызба, ал киім сипаттамалары «Сәукеле», «Салт аттының киімі» және «Шолпы» сабақтарына сүйенеді.</p>
      <p><b>Тарих токендері.</b> Танылған әр тұлға картасы бірегей нөмірі, шыққан күні және иелерінің тізбегі бар токенге айналады. Оқушылар токенді код арқылы бір-біріне сыйға бере алады. Код бақылау қосындысымен қорғалған: бүлінген не өзгертілген код қабылданбайды, ал бір токенді бір құрылғыға екі рет қосу мүмкін емес. Бұл — блокчейн емес, оқу ойынындағы токен моделі: ол цифрлық мұраның иелік тарихы қалай сақталатынын түсіндіреді.</p>
      <a class="btn" href="#tour">${ic('spark')} Жобамен 2 минутта таныс</a>
      <h3>Әзірлеуде қолданылған құралдар</h3><p>Мәтіндерді дайындау, қазақша редакциялау, бағдарламалау мен автоматты тексеруде OpenAI Codex қолданылды. Дәуір көріністері, мұқабалар мен сырмақ өрнегі ImageGen арқылы жасалған көркем иллюстрациялар. Мұрағат портреттері мен пошта маркалары төменде жеке көрсетілген.</p>
      ${links([['OpenAI Codex','https://openai.com/codex/'],['OpenAI · ChatGPT арқылы кескін жасау','https://help.openai.com/en/articles/8932459-creating-images-in-chatgpt'],['Playwright · браузерде тексеру','https://playwright.dev/']])}</section>
      <section class="about-block"><h2>Сабақтардың дереккөздері</h2><p>Бөлімді ашып, сабақ мәтіні мен тапсырмаға негіз болған жарияланымдарды көр.</p>
      <div class="source-groups">${categories.map(c=>`<details><summary>${esc(c.name)} <small>${c.lessons.length} сабақ</small></summary><div>${c.lessons.map(l=>{
        const sources=window.TARIH_COURSE.sourcesFor(l);
        return `<article><h3><a href="#lesson/${l.id}">${esc(l.title)}</a></h3>${links(sources.map(s=>[s.label,s.url]))}</article>`;
      }).join('')}</div></details>`).join('')}</div></section>
      <section class="about-block"><h2>Карта және бейнелер</h2><p>Картадағы қазіргі шекара бағдар алу үшін берілген. Талғар мен Отырар нүктелері тарихи қалашықтардың орнын көрсетеді.</p>
      ${links(geography)}<h3>Портреттер мен иллюстрациялар</h3>${links(media)}
      <p>Шеберханадағы жылқының құлын, тай және құнан кезіндегі бейнелері осы жобаға арнап ImageGen арқылы салынды.</p>
      <h3>Тұлғалар атласы мен карточкалар</h3><p>Әр өмірбаянның жеке бетінде пайдаланылған тарихи дереккөз берілген. Киіз үйлі ауылдың күнделікті тіршілігін көрсететін панорама ImageGen арқылы жасалған көркем көрініс.</p>
      <p>Атластағы 100 бейненің қатарында фотосурет, мүсін, марка және көркем портрет бар. Дәуірге сүйеніп салынған бейнелер «Көркем бейне» деп белгіленген. Мына тізімнен әр суреттің қайдан алынғанын және оны пайдалану шарттарын көре аласың.</p>
      ${window.TARIH_ATLAS.eras.map((era,i)=>`<details class="ref-era"><summary>${esc(era.short)} · ${era.ids.length} тұлға</summary><ul class="reference-links">${window.TARIH_MEMORY_PEOPLE.filter(p=>window.TARIH_ATLAS.byId.get(p.id).era===i).map(p=>`<li><a href="#person/${p.id}">${esc(p.name)}</a> · ${esc(p.credit)} ${p.source.url.startsWith('#')?'':external(p.source.label,p.source.url)} ${p.license?external(p.license.label,p.license.url):''}</li>`).join('')}</ul></details>`).join('')}
      <h3>Дыбыс және ғарыш суреттері</h3><p>Орындаушылар, лицензиялар мен күй нұсқалары <a class="sound-credit-link" href="#sound/credits">дыбыс дереккөздерінде</a> берілген. Арал теңізін салыстыру үшін NASA Earth Observatory жариялаған 2000 және 2014 жылдардағы Terra/MODIS суреттері пайдаланылды.</p>${links([['NASA Earth Observatory · Арал теңізі','https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/']])}<a class="btn" href="#people/all">Тұлғалар атласын ашу</a></section></div>`;
    const run=document.getElementById('ask-eval-run');
    if(run)run.onclick=()=>{
      const r=window.TARIH_ASK_EVAL.run(),pct=(a,b)=>Math.round(100*a/b)+'%';
      document.getElementById('ask-eval-live').innerHTML=`<p class="eval-note">Қазір есептелді: оқушы сұрақтары ${r.students.right} / ${r.students.n} (${pct(r.students.right,r.students.n)}), бөгде сұрақтардан бас тарту ${r.outside.refused} / ${r.outside.n} (${pct(r.outside.refused,r.outside.n)}), сабақ сұрақтары ${r.lessons.right} / ${r.lessons.n}.</p>${r.leaks.length?`<details><summary>Көмекші жауап берген бөгде сұрақтар (${r.leaks.length})</summary><ul>${r.leaks.map(x=>`<li>${esc(x.q)} → ${esc(x.got)}</li>`).join('')}</ul></details>`:''}`;
    };
  }
  function render(mode,ctx){if(Object.hasOwn(modes,mode))play(mode,ctx);else hub(ctx);}
  window.TARIH_PRACTICE={render,about,homeLink};
})();

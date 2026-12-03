'use strict';
(() => {
  const eras=[
    ['Ежелгі дәуір және түркі кезеңі','Ежелгі және түркі дәуірі','era-turkic','tomiris shyrak attila mode bumyn istemi bilge kultegin tonykok sulu farabi balasaguni kashkari yasawi'],
    ['Қазақ хандығы және жоңғар шапқыншылығы кезеңі','Қазақ хандығы','era-khanate','kerey zhanibek kasym haknazar tauekel esim zhangir tauke abylai abilkhair kenesary tole kazybek aiteke kabanbai bogenbai raiymbek nauryzbai bayan bukhar'],
    ['Ұлт-азаттық қозғалыстар','Ұлт-азаттық қозғалыстар','era-imperial','syrym isatay makhambet zhankozha eset agybai bopai dosan'],
    ['Ағартушылар мен қазақ зиялылары','Ағартушылар мен зиялылар','language','shokan altynsarin abai shakarim akhmet alikhan mirzhakyp magzhan zhusipbek mustafa khalel zhahansha tynyshpaev ermekov sultanmakhmut mashhur'],
    ['Кеңес дәуірі және Екінші дүниежүзілік соғыс','Кеңес дәуірі','era-soviet','turar saken beimbet ilyas auezov satbayev konaev margulan bekmakhanov bauyrzhan aliya manshuk khiuaz koshkarbayev bigeldinov gabdullin kaisenov zhambyl kulyash shamshi'],
    ['Желтоқсан және тәуелсіздік кезеңі','Желтоқсан және тәуелсіздік','era-modern','kairat lazzat sabira shakhanov olzhas abish nazarbayev tokayev nurkadilov sarsenbai'],
    ['Ғылым, өнер, спорт және заманауи Қазақстан','Ғылым, өнер және спорт','sport','aubakirov musabayev aimbetov golovkin sapiyev sattarkhanov ten rypakova smetov zhumadildaev dimash tlendiev']
  ].map(([name,short,art,ids])=>({name,short,art,ids:ids.split(' ')}));
  const groups=[...window.TARIH_ATLAS_EARLY,...window.TARIH_ATLAS_MODERN];
  const people=groups.flatMap((group,era)=>group.map((record,i)=>({...record,era,id:eras[era].ids[i]})));
  const byId=new Map(people.map(p=>[p.id,p]));
  const normalize=s=>s.toLocaleLowerCase('kk').normalize('NFC').replace(/[’'’\s-]+/g,' ').trim();
  function catalogSearch(records, fields) {
    const indexes=new Map();
    const clean=text=>String(text).normalize('NFKC').toLowerCase().replaceAll('ё','е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    return function search(input) {
      const terms=clean(input).split(' ').filter(Boolean);
      if(!terms.length)return records;
      const i18n=window.SANA_I18N,lang=i18n?.lang||'kk';
      if(!indexes.has(lang)){
        indexes.set(lang,records.map(record=>{
          const parts=fields(record).filter(Boolean);
          const localized=lang==='kk'?[]:parts.map(part=>i18n.ui(part));
          return clean([...parts,...localized].join(' '));
        }));
      }
      const index=indexes.get(lang);
      return records.filter((record,i)=>terms.every(term=>index[i].includes(term)));
    };
  }
  const alternate={zhangir:'Салқам Жәңгір',nauryzbai:'Шапырашты Наурызбай Құттымбетұлы',bopai:'Бопай Қасымқызы Бопай ханым',mode:'Модэ Мөде шаньюй',shyrak:'Ширақ',mashhur:'Мәшһүр-Жүсіп',farabi:'Әбу Насыр әл-Фараби',tynyshpaev:'Мұхамеджан Тынышбайұлы Тынышбай',abilkhair:'Әбілқайыр Әбілхайыр',tokayev:'Қасым Жомарт Тоқаев',kashkari:'Махмұт Қашқари',kultegin:'Күлтегін Көлтегін'};
  const originals=new Map(window.TARIH_ARCHIVE_PICTURES.map(p=>[normalize(p.name),p]));
  const searchPeople=catalogSearch(people,p=>[p.id,p.name,p.role,p.period,p.clue,p.bio,alternate[p.id],eras[p.era].short]);
  const artReferences={
    sabira:['«Жайық Пресс» · мұрағаттағы портрет','https://zhaikpress.kz/kk/news/zheltoksan-koterilisinin-kurbany-sabira-muxamedzhanova-zhajly-talaj-dunie-ali-ajtylgan-zhok-tarixshy/'],
    nurkadilov:['Алматы облысының әкімдігі · Кегендегі мүсін','https://www.gov.kz/memleket/entities/almobl/press/news/details/894187?lang=kk'],
    zhumadildaev:['Ұлттық ғылым академиясы · академиктің портреті','https://www.qazscience.gov.kz/academicians/dzhumadildaev-askar-serkulovich']
  };
  const illustrated=Object.fromEntries(Object.entries(artReferences).map(([id,[label,url]])=>[id,{art:'art-'+id,kind:'illustration',credit:'ImageGen арқылы жобаға арнап салынған көркем портрет. Бейнелік дерек: '+label+'.',source:{label,url}}]));
  const additions={...illustrated,...window.TARIH_PORTRAITS_EARLY,...window.TARIH_PORTRAITS_MODERN};
  const imageKinds={photo:'Фотосурет',portrait:'Портрет',stamp:'Пошта маркасы',illustration:'Көркем бейне',memorial:'Мүсін',painting:'Көркем портрет',bust:'Мүсін'};
  const specificLabels={tomiris:'XV ғасырдағы фреска',attila:'Шежіредегі бейне',balasaguni:'Банкноттағы бейне',farabi:'Банкноттағы бейне',yasawi:'Қазіргі миниатюра',abilkhair:'XVIII ғасыр гравюрасы',bekmakhanov:'Монетадағы бейне',auezov:'Пошта конверті'};
  const portraits=new Map();
  for(const p of people){
    const original=originals.get(normalize(p.name));
    const image=original?{...original,kind:['abylai','satbayev'].includes(p.id)?'stamp':'photo'}:additions[p.id];
    if(!image)continue;
    const imageLabel=specificLabels[p.id]||(/пошта маркасы/i.test(image.credit)?'Пошта маркасы':imageKinds[image.kind]||'Портрет');
    portraits.set(p.id,{...image,id:p.id,name:p.name,imageLabel,
      clue:original?.clue||p.clue,caption:original?.caption||window.TARIH_CARD_CAPTIONS[p.id]||p.clue,factSource:original?.factSource||p.source});
  }
  const portrait=p=>portraits.get(p.id);
  window.TARIH_MEMORY_PEOPLE=[...portraits.values()];
  const courseIds={abylai:'abylai',abai:'abai',shokan:'shokan',altynsarin:'altynsarin'};
  const relatedLessons={...courseIds,yasawi:'yasawi',bumyn:'first-khaganate',kerey:'khanate',zhanibek:'khanate'};
  const stateKey='atlasLearned';
  const earned=(p,state)=>state[stateKey]?.includes(p.id) || Boolean(courseIds[p.id]&&state.completed.includes(courseIds[p.id]));
  const initial=s=>s.split(/[\s-]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toLocaleUpperCase('kk');
  const local={query:'',era:'all',page:0,only:false};
  const main=()=>document.getElementById('main');
  const pageSize=12;
  const imageOrSeal=(p,ctx,large=false)=>{
    const photo=portrait(p);
    return photo?`<img class="atlas-portrait" src="${ctx.img(photo.art)}" alt="${large?ctx.esc(p.name+' · '+photo.imageLabel):''}" loading="${large?'eager':'lazy'}">`:
      `<span class="atlas-seal tone-${p.era}" aria-hidden="true"><span>${ctx.esc(initial(p.name))}</span></span>`;
  };
  function card(p,ctx){
    return `<a class="atlas-card" href="#person/${p.id}" data-person="${p.id}"><div class="atlas-thumb">${imageOrSeal(p,ctx)}</div>
      <div class="atlas-card-text"><small>${ctx.esc(p.period)}</small><h3>${ctx.esc(p.name)}</h3><p>${ctx.esc(p.role)}</p></div>
      ${earned(p,ctx.state)?`<span class="atlas-earned" aria-label="Жинақта">${ctx.ic('check')}</span>`:''}
      <span class="atlas-hover">${ctx.esc(p.bio)}</span></a>`;
  }
  function atlasPage(view,ctx){
    if(view==='collected'){Object.assign(local,{only:true,era:'all',query:'',page:0});}
    if(view==='all'){Object.assign(local,{only:false,era:'all',query:'',page:0});}
    const {esc,ic,crumbs}=ctx;
    main().innerHTML=`<div class="shell inner atlas-page">${crumbs([['Тұлғалар']])}
      <section class="atlas-heading"><div><div class="eyebrow">${ic('people')} Тұлғалар атласы</div><h1>Қазақстан тарихындағы <em>100 тұлға</em></h1>
      <p>Жеті кезеңнің кейіпкерлерімен таныс. Өмірбаянды оқып, тұлғаның еңбегін танысаң, картасын жинағыңа қосасың.</p>
      <nav class="atlas-actions" aria-label="Тұлғаларды зерттеу"><a class="btn" href="#game">${ic('collection')} Жұптарды табу</a><a class="outline-btn" href="#timeline">${ic('time')} Уақыт таспасы</a><a class="outline-btn" href="#section/people">${ic('book')} Кітап сөресі</a></nav></div>
      <nav class="atlas-featured" aria-label="Үш тұлғаның өмірбаяны">${['shokan','abai','manshuk'].map(id=>{const p=byId.get(id);return `<a href="#person/${id}">${imageOrSeal(p,ctx)}<span>${esc(p.name)}</span></a>`;}).join('')}</nav></section>
      <div class="atlas-layout"><aside class="atlas-periods"><h2>Тарихи кезеңдер</h2><nav aria-label="Кезең бойынша сүзу">${[['all','Барлық кезең',people.length],...eras.map((e,n)=>[String(n),e.short,e.ids.length])].map(([id,label,n])=>`<button type="button" data-atlas-era="${id}"><span>${esc(label)}</span><small>${n}</small></button>`).join('')}</nav></aside>
      <section class="atlas-results"><div class="atlas-tools"><div class="atlas-search"><label for="atlas-query">Тұлғаны іздеу</label><input type="search" id="atlas-query" maxlength="100" placeholder="Есімі, кәсібі немесе еңбегі" value="${esc(local.query)}"></div>
      <label class="atlas-check"><input type="checkbox" id="atlas-owned" ${local.only?'checked':''}> Жинағымдағы тұлғалар</label></div>
      <div class="atlas-results-heading"><h2 id="atlas-era-title" tabindex="-1"></h2><span id="atlas-count" aria-live="polite"></span></div><div id="atlas-grid" class="atlas-grid"></div><div id="atlas-paging" class="atlas-paging"></div>
      </section></div></div>`;
    const query=document.getElementById('atlas-query'),owned=document.getElementById('atlas-owned');
    function draw(){
      const filtered=searchPeople(local.query).filter(p=>(local.era==='all'||String(p.era)===local.era)&&(!local.only||earned(p,ctx.state)));
      const pages=Math.ceil(filtered.length/pageSize);
      local.page=Math.max(0,Math.min(local.page,pages-1));
      const slice=filtered.slice(local.page*pageSize,(local.page+1)*pageSize);
      document.querySelectorAll('[data-atlas-era]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.atlasEra===local.era)));
      document.getElementById('atlas-era-title').textContent=local.era==='all'?'Барлық тұлға':eras[Number(local.era)].short;
      document.getElementById('atlas-count').textContent=filtered.length+' тұлға';
      document.getElementById('atlas-grid').innerHTML=slice.length?slice.map(p=>card(p,ctx)).join(''):`<div class="atlas-empty"><p>${local.only?'Бұл таңдауда жинаққа қосылған тұлға әзірге жоқ.':'Мұндай тұлға табылмады. Есімнің бір бөлігін жазып көр.'}</p><button type="button" class="outline-btn" id="atlas-clear">Барлығын көрсету</button></div>`;
      document.getElementById('atlas-paging').innerHTML=pages>1?`<button class="outline-btn" data-delta="-1" ${local.page===0?'disabled':''}>Алдыңғы бет</button><span>${local.page+1} / ${pages}</span><button class="outline-btn" data-delta="1" ${local.page+1===pages?'disabled':''}>Келесі бет</button>`:'';
      document.querySelectorAll('[data-delta]').forEach(b=>b.onclick=()=>{local.page+=Number(b.dataset.delta);draw();document.getElementById('atlas-era-title').focus();});
      const clear=document.getElementById('atlas-clear');
      if(clear)clear.onclick=()=>{Object.assign(local,{query:'',era:'all',page:0,only:false});query.value='';owned.checked=false;draw();query.focus();};
    }
    query.oninput=()=>{local.query=query.value;local.page=0;draw();};
    owned.onchange=()=>{local.only=owned.checked;local.page=0;draw();};
    document.querySelectorAll('[data-atlas-era]').forEach(b=>b.onclick=()=>{local.era=b.dataset.atlasEra;local.page=0;draw();});
    draw();return 'Тұлғалар атласы';
  }
  function shuffled(list){const copy=list.slice();for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
  function profile(id,ctx){
    const p=byId.get(id);
    if(!p)return atlasPage(null,ctx);
    const {esc,ic,crumbs,state,save}=ctx,photo=portrait(p);
    const lesson=window.TARIH_COURSE.lessonLocation.has(relatedLessons[id])?relatedLessons[id]:null;
    main().innerHTML=`<div class="shell inner atlas-profile">${crumbs([['Тұлғалар','#people'],[p.name]])}<div class="profile-layout">
      <aside class="profile-art ${photo?'with-portrait':'with-seal'}">${imageOrSeal(p,ctx,true)}<span>${photo?esc(photo.imageLabel)+' · ':''}${esc(p.period)}</span></aside>
      <article class="profile-copy"><div class="eyebrow">${ic('people')} ${esc(eras[p.era].short)}</div><h1>${esc(p.name)}</h1><div class="profile-role">${esc(p.role)}</div><p class="profile-bio">${esc(p.bio)}</p>
      <div class="profile-sources"><a href="${esc(p.source.url)}" target="_blank" rel="noopener noreferrer">${ic('external')} ${esc(p.source.label)}</a>${photo?`<a href="${esc(photo.source.url)}" ${photo.source.url.startsWith('#')?'':'target="_blank" rel="noopener noreferrer"'}>${ic('external')} ${esc(photo.credit)}</a>`:''}${photo?.license?`<a href="${esc(photo.license.url)}" target="_blank" rel="noopener noreferrer">${ic('external')} Портрет лицензиясы · ${esc(photo.license.label)}</a>`:''}</div>
      ${lesson?`<a class="text-link" href="#lesson/${lesson}">${ic('book')} Осы тақырыптағы сабақты оқу</a>`:''}<a class="text-link${lesson?' profile-ask':''}" href="#ask/${p.id}">${ic('spark')} Тұлғадан сұрақ қою</a></article></div>
      <section class="profile-study" id="profile-study"></section><a class="profile-return" href="#people">Тұлғалар атласына оралу</a></div>`;
    const panel=document.getElementById('profile-study');
    function quiz(review=false){
      const complete=earned(p,state);
      if(complete&&!review){
        panel.innerHTML=`<div class="eyebrow">${ic('check')} Жинақта</div><h2>${esc(p.name)} картасы жинағыңда</h2><p>${esc(p.clue)}</p><div class="atlas-actions"><a class="btn" href="#collection">${ic('collection')} Жинақты ашу</a><button type="button" class="outline-btn" id="profile-repeat">Қайталау</button></div>`;
        document.getElementById('profile-repeat').onclick=()=>quiz(true);return;
      }
      const others=shuffled(people.filter(o=>o.era===p.era&&o.id!==id)).slice(0,2);
      const choices=shuffled([p,...others]);
      panel.innerHTML=`<form><fieldset><legend>Осы тұлғаға қай дерек қатысты?</legend>${choices.map(o=>`<label class="answer"><input required type="radio" name="profile-choice" value="${o.id}"><span>${esc(o.clue)}</span></label>`).join('')}</fieldset><button class="btn" disabled>Жауапты тексеру</button><p class="feedback" role="status"></p></form>`;
      const form=panel.querySelector('form'),button=form.querySelector('button'),feedback=form.querySelector('.feedback');
      form.onchange=()=>{button.disabled=false;feedback.textContent='';};
      form.onsubmit=e=>{e.preventDefault();if(button.disabled)return;if(form.elements['profile-choice'].value!==id){feedback.textContent='Бұл дерек басқа тұлғаға қатысты. Өмірбаяндағы еңбегіне назар аудар.';button.disabled=true;return;}
        if(!earned(p,state)){state[stateKey].push(id);save();}quiz();panel.querySelector('a').focus({preventScroll:true});};
    }
    quiz();return p.name;
  }
  const sections={
    history:{title:'Кезеңдерді тұлғалар арқылы оқу',text:'Қағанат, хандық және тәуелсіздік жолындағы күрес туралы деректерді үш тұлғаның өмірімен байланыстыр.',ids:['bumyn','kerey','syrym']},
    music:{title:'Дала үні және сахна',text:'Жыршы, әнші және композитор шығарманы тыңдаушыға қалай жеткізеді? Олардың өнердегі жолын салыстыр.',ids:['zhambyl','kulyash','shamshi','tlendiev','dimash']},
    sport:{title:'Қазақстанның спорт мектебі',text:'Татами, мұз айдыны мен жеңіл атлетика алаңында ел атын шығарған спортшылардың жолымен таныс.',ids:['smetov','ten','rypakova','sapiyev','sattarkhanov']},
    language:{title:'Сөз, жазу және білім',text:'Сөздік құрастыру, әліпби жасау мен оқулық жазу тіл тарихында қандай із қалдырды?',ids:['kashkari','akhmet','altynsarin','abai']},
    traditions:{title:'Ауызша дәстүр сақтаушылары',text:'Жыраудың толғауын, ақын мұрасын және шежіре жинаушының еңбегін салыстыр.',ids:['bukhar','zhambyl','mashhur']},
    life:{title:'Дала тұрмысы зерттеушілер көзімен',text:'Саяхат жазбасы, археологиялық қазба және этнографиялық дерек арқылы елдің күнделікті өмірін зертте.',ids:['shokan','margulan','mashhur']},
    architecture:{title:'Мұраны танытқан тұлғалар',text:'Ясауи мұрасының сәулетпен байланысын және археологияның көне қоныстарды танудағы орнын қарастыр.',ids:['yasawi','margulan']}
  };
  function sectionLinks(id,ctx){
    const s=sections[id];if(!s)return '';
    return `<section class="atlas-related"><div class="eyebrow">${ctx.ic('people')} Тұлғалар атласы</div><h2>${s.title}</h2><p>${s.text}</p><div class="atlas-related-list">${s.ids.map(key=>card(byId.get(key),ctx)).join('')}</div><div class="section-recall"></div></section>`;
  }
  function mountSectionRecall(id,ctx){
    const box=document.querySelector('.section-recall'),section=sections[id];
    if(!box||!section)return;
    let remaining=[];
    function draw(){
      if(!remaining.length)remaining=shuffled(section.ids);
      const target=byId.get(remaining.pop());
      const answers=shuffled([target,...shuffled(section.ids.filter(key=>key!==target.id)).slice(0,2).map(key=>byId.get(key))]);
      box.innerHTML=`<h3>Бұл кім туралы?</h3><p>${ctx.esc(target.clue)}</p><div class="recall-options">${answers.map(p=>`<button type="button" class="outline-btn" data-recall="${p.id}">${ctx.esc(p.name)}</button>`).join('')}</div><div class="recall-status" role="status"></div>`;
      const buttons=[...box.querySelectorAll('[data-recall]')],feedback=box.querySelector('.recall-status');
      buttons.forEach(button=>button.onclick=()=>{
        if(button.dataset.recall!==target.id){button.disabled=true;feedback.textContent='Қайта ойланып көр. Жоғарыдағы тұлғалардың өмірбаяны көмектеседі.';return;}
        buttons.forEach(b=>b.disabled=true);
        feedback.innerHTML=`<strong>${ctx.ic('check')} Дұрыс! ${ctx.esc(target.name)}</strong><div><a href="#person/${target.id}">Өмірбаянын оқу</a> · <a href="${ctx.esc(target.source.url)}" target="_blank" rel="noopener noreferrer">Дереккөз</a></div><button type="button" class="btn">Келесі сұрақ</button>`;
        const next=feedback.querySelector('button');next.onclick=()=>{draw();box.querySelector('[data-recall]').focus({preventScroll:true});};
      });
    }
    draw();
  }
  function collection(ctx){
    const count=people.filter(p=>earned(p,ctx.state)).length;
    return `<div class="atlas-collection"><div><h2>Тұлғалар атласы</h2><p>Жинаққа қосылғаны · ${count} / ${people.length}</p></div><a class="outline-btn" href="#people/${count?'collected':'all'}">${count?'Карталарымды көру':'Алғашқы картаны алу'}</a></div>`;
  }
  function game(ctx){
    main().innerHTML=`<div class="shell inner atlas-game">${ctx.crumbs([['Тұлғалар','#people'],['Жұптарды табу']])}<div class="eyebrow">${ctx.ic('collection')} Есте сақтау ойыны</div><h1 class="page-title">Тұлғаны таны</h1><p class="deck-intro">Тарихи бейнесі сақталған 70 тұлғаның арасынан әр жолы 10 адам кездейсоқ таңдалады. 20 карточканы ашып, бейнелерді тарихи деректермен жұптастыр.</p><div id="atlas-game-start"></div><a class="profile-return" href="#people">Тұлғалар атласына өту</a></div>`;
    window.mountMemory(document.getElementById('atlas-game-start'),{open:true});
  }
  window.TARIH_ATLAS={people,byId,eras,atlasPage,profile,game,collection,sectionLinks,mountSectionRecall,imageOrSeal,searchPeople,catalogSearch};
})();

'use strict';
(() => {
  const drumRecording={
    page:'https://qazaqconcert.kz/artist/dauylpaz',
    audio:'https://qazaqconcert.kz/files/songs/b8d923f69f865c3c432d1cf83277d67c.mp3',
    start:22, end:28,
    live:'«Қазақконцерт» жариялаған дауылпаз жазбасы.',
    local:'Офлайн үлгі. Таяқша соққысы, керілген тері мен ағаш шанақтың тербелісі цифрлық тәсілмен дыбысталды.'
  };
  const instruments=[
    {id:'dombra',name:'Домбыра',kind:'Ішекті аспап',hint:'Қағыстың басында ішектің анық тырс еткен дыбысы бар. Әр қағыстан кейін үн бәсеңдейді.',note:'Екі ішек қатар және кезектесіп қағылады. Мына орындауда қағыс ауысқан сайын екпіннің қалай өзгеретінін тыңда.',origin:'Домбырашының орындауынан алынған жазба.'},
    {id:'jaw',name:'Шаңқобыз',kind:'Тілшелі аспап',hint:'Бір дыбыс қайталанады, бірақ оның реңкі «уау-уау» дегендей құбылады.',note:'Тілшені саусақпен қозғайды. Ауыз қуысының пішіні өзгергенде бір негізгі үннің обертондары алмасады.',origin:'Шаңқобызбен туыстас варганның жазбасы. Мұнда тілшенің үнін салыстырып тыңдайсың.'},
    {id:'kobyz',name:'Қылқобыз',kind:'Ысқылы аспап',hint:'Төмен, қоңыр дыбыс ұзақ созылып, ішекті ысқандағы сәл кедір-бұдыр үн естіледі.',note:'Қылқобыздың қыл ішегін ысқышпен тербетеді. Дыбыс ысқыш жүргенше жалғасады.',origin:'Ысқыш пен ішек үнін бейнелейтін цифрлық оқу үлгісі.'},
    {id:'sybyzgy',name:'Сыбызғы',kind:'Үрмелі аспап',hint:'Ұзақ дыбыстан ауаның лебі естіледі. Тесіктерді ашып-жапқандай әуен биіктігі ауысады.',note:'Сыбызғы түтігіне үрлегенде ауа бағаны тербеледі. Саусақ ойықтары әуен дыбыстарын өзгертуге мүмкіндік береді.',origin:'Үрлегендегі ауа лебі мен әуенді бейнелейтін цифрлық оқу үлгісі.'},
    {id:'dauylpaz',name:'Дауылпаз',kind:'Ұрмалы аспап',hint:'Таяқша тигендегі анық соққыны және одан кейін қалатын төмен жаңғырықты тыңда.',note:'Таяқша керілген теріге тигенде айқын соққы естіледі. Соққыдан кейін шанақпен астасқан қоңыр үн біртіндеп басылады.',origin:'Желіде «Қазақконцерттің» орындау жазбасы ойнатылады. Интернетсіз нұсқада аспап үні цифрлық үлгімен беріледі.'}
  ];
  const article='https://www.logos-verlag.de/PDFS/aemr.17-07.pdf';
  const kuis=[
    {id:'adai',name:'Адай',kind:'Құрманғазы Сағырбайұлы',hint:'Басында екі биіктік алма-кезек қайталанады. Тірек дыбыс бірнеше рет оралады.',note:'Үзінді алғашқы қағыстардан басталады. Ашық ішектің үніне бірде жоғары, бірде төмен қайтатын әуен қосылады.',source:'https://dombyra.kz/kz/songs/adai',reference:'Dombyra.kz · «Адай» табулатурасы'},
    {id:'korogly',name:'Көроғлы',kind:'Дәулеткерей Шығайұлы',hint:'Ашық ішектер бірнеше рет қатар естіледі. Екі ішек те жоғарылап, қайта оралған тұсын байқа.',note:'Бірдей ашық ішек қағыстары әуеннің тірегі болады. Жоғары дыбыстан кейін әндеткендей төменгі ішек қозғалады.',source:'https://dombyra.kz/kz/songs/korogly',reference:'Dombyra.kz · «Көроғлы» табулатурасы'},
    {id:'kelinshek',name:'Келіншек',kind:'Халық күйі',hint:'Үзінді би қимылындай жеңіл тербеледі. Ұзақ-қысқа жұбын «бір-екі-үш» деп санап көр.',note:'Бастапқы әуен 6/8 өлшемінде өрбиді. Бірдей ырғақ сақталған кезде жоғарғы әуеннің біртіндеп көтерілгенін естуге болады.',source:article+'#page=7',reference:'AEMR · халық күйінің домбыра нотасы, 3-сурет'},
    {id:'baizhuma',name:'Байжұма',kind:'Құрманғазы Сағырбайұлы',hint:'Созылыңқы дыбысқа қысқа қағыс жауап береді. Артынша үш тең дыбыс бір деммен өтеді.',note:'Кіріспедегі ұзақ-қысқа қағыс триольге ауысады. Жоғарғы дыбыс тұрақтап тұрғанда төменгі дауыс бөлек қозғалады.',source:article+'#page=10',reference:'AEMR · «Байжұма» күйінің домбыра нотасы, 8-сурет'}
  ];
  const modes={
    instruments:{name:'Аспапты таны',prompt:'Қай аспаптың үні естіледі?',intro:'Қағысты, ысқышты, ауа лебін және ұрмалы үнді тыңдап ажырат.',list:instruments},
    kui:{name:'Күйді тап',prompt:'Қай күйдің үзіндісі орындалды?',intro:'Домбыра күйінің алғашқы әуені мен ырғағын танып көр.',list:kuis}
  };
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ext=(url,label)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
  const archive={
    kobyz:['https://altynqor.com/audio/1804','Сыматай Үмбетбаев орындайтын «Қоңыр» (1971)'],
    sybyzgy:['https://altynqor.com/audio/1257','Бейілхан Қалиақпарұлы орындайтын «Аңшының зары»'],
    adai:['https://altynqor.com/audio/1106','Қали Жантілеуов орындайтын «Адай» (1970)']
  };
  function guideLink(clip){
    if(clip.id==='dauylpaz')return '<p class="snd-archive"><small>Түпнұсқа · «Қазақконцерт»</small>'+ext(drumRecording.page,'Дауылпаздың толық жазбасын тыңдау')+'</p>';
    const track=archive[clip.id];
    return track?'<p class="snd-archive"><small>Алтын қор · желі арқылы тыңдау</small>'+ext(...track)+'</p>':'';
  }
  const license='https://creativecommons.org/licenses/by-sa/4.0/';
  function credits(){
    return `<section class="snd-credits"><h2>Аспап жазбалары</h2><p>${ext('https://commons.wikimedia.org/wiki/File:Moon_and_stars.webm','Rustem4397 · Moon and Stars')} — домбыра, 2023. Бейнежазбаның 18-секундынан басталатын үзінді MP3 пішіміне көшіріліп, басы мен соңы жұмсартылды. Үзіндінің лицензиясы · ${ext(license,'CC BY-SA 4.0')}.</p>
      <p>${ext('https://freesound.org/people/Octorez/sounds/591160/','Octorez · Jaw Harp')} — шаңқобыздың туыстас аспабын салыстыруға арналған варган жазбасы. Бес секундтық үзіндінің дыбыс деңгейі теңестірілді. ${ext('https://creativecommons.org/publicdomain/zero/1.0/','CC0 1.0')}.</p>
      <p>${ext(drumRecording.page,'«Қазақконцерт» · Дауылпаз')} — желідегі ойын мен анықтамалықта «Аспаптың үні» жазбасының 22–28 секунд аралығы ойнатылады. Жазба концерттік ұйымның серверінен беріледі. Интернетсіз тыңдау үшін керілген терінің соққысы мен ағаш шанақтың жаңғырығы осы жобаға арнап цифрлық тәсілмен дыбысталды.</p>
      <p>Қылқобыз бен сыбызғының оқу үлгілері осы жоба үшін дыбыс тербелістерін есептеу арқылы жасалды. Олардың құрылымын ${ext('https://e-history.kz/en/projects/show/23374','Қазақстан тарихы порталының аспаптар шолуынан')} көруге болады.</p>
      <h2>Күйлердің музыкалық мәтіні</h2><p>Төрт күйдің басындағы қысқа әуен екі ішектің цифрлық дыбысымен осы жоба үшін орындалды. Қағыс пен дыбыс биіктігін салыстыру үшін төмендегі ноталар мен табулатуралар пайдаланылды.</p>
      <ul>${kuis.map(k=>'<li>'+ext(k.source,k.reference)+'</li>').join('')}</ul></section>`;
  }
  function shuffle(seq){
    const result=seq.slice();
    for(let n=result.length-1;n>0;n--){const j=Math.floor(Math.random()*(n+1));[result[n],result[j]]=[result[j],result[n]];}
    return result;
  }
  function playIcon(){return '<span aria-hidden="true" class="snd-play-glyph">▶</span>';}
  function render(ctx,mode){
    const root=document.getElementById('main');
    const title=modes[mode]?.name||(mode==='guide'?'Тыңдау анықтамалығы':mode==='credits'?'Дыбыс дереккөздері':'Дала әуендері');
    const path=[['Музыка','#section/music']];if(mode)path.push(['Дала әуендері','#sound']);path.push([title]);
    root.innerHTML=`<div class="shell inner snd-page">${ctx.crumbs(path)}<div id="snd-view"></div></div>`;
    const view=document.getElementById('snd-view');
    let player=null,activeButton=null,clipId=null,disposed=false;
    let loadTimer,drumUnavailable=false,heardDrum='';
    function retirePlayer(){
      clearTimeout(loadTimer);
      if(!player)return;
      player.onplaying=player.onpause=player.onended=player.onerror=player.ontimeupdate=player.onwaiting=player.onloadedmetadata=null;
      player.pause(); player.removeAttribute('src');player.load();
      if(activeButton){activeButton.classList.remove('is-playing');activeButton.setAttribute('aria-pressed','false');activeButton.querySelector('.snd-play-glyph').textContent='▶';}
      player=null;activeButton=null;clipId=null;
    }
    function toggle(clip,btn,onHeard){
      if(player&&clipId===clip.id&&!player.paused){player.pause();return;}
      if(player&&clipId===clip.id&&player.paused&&!player.ended&&!player.dataset.finished&&player.currentTime>0){const pausedPlayer=player;pausedPlayer.play().catch(()=>pausedPlayer.onerror?.());return;}
      retirePlayer();
      const audio=new Audio();
      player=audio;activeButton=btn;clipId=clip.id;
      let stream=clip.id==='dauylpaz'&&!drumUnavailable&&navigator.onLine;
      function startSource(){
        const url=stream?drumRecording.audio+'#t='+drumRecording.start:ctx.media('sound-'+clip.id+'.mp3');
        audio.src=url;
        if(stream)loadTimer=setTimeout(audioError,3200);
        audio.play().catch(err=>{if(audio.getAttribute('src')===url&&err.name!=='AbortError')audioError();});
      }
      function audioError(){
        if(disposed||player!==audio)return;
        clearTimeout(loadTimer);
        if(stream){stream=false;drumUnavailable=true;startSource();return;}
        const info=view.querySelector('.snd-live');
        if(info)info.textContent='Дыбыс ашылмады. Қайта тыңдап көр немесе көмекті аш.';
      }
      function sync(on){btn.classList.toggle('is-playing',on);btn.setAttribute('aria-pressed',String(on));btn.querySelector('.snd-play-glyph').textContent=on?'Ⅱ':'▶';}
      audio.onloadedmetadata=()=>{if(stream&&audio.currentTime<drumRecording.start)audio.currentTime=drumRecording.start;};
      audio.onwaiting=()=>{if(stream&&!audio.paused){clearTimeout(loadTimer);loadTimer=setTimeout(audioError,3200);}};
      audio.onplaying=()=>{
        clearTimeout(loadTimer);sync(true);onHeard?.();
        if(clip.id==='dauylpaz'){
          heardDrum=stream?drumRecording.live:drumRecording.local;
          const label=btn.closest('article')?.querySelector('small')||view.querySelector('[data-drum-origin]');
          if(label)label.textContent=heardDrum;
        }
      };
      audio.onpause=()=>{clearTimeout(loadTimer);sync(false);};
      audio.onended=()=>sync(false);audio.onerror=audioError;
      audio.ontimeupdate=()=>{
        const meter=view.querySelector('.snd-meter');
        const progress=stream?(audio.currentTime-drumRecording.start)/(drumRecording.end-drumRecording.start):audio.currentTime/audio.duration;
        if(meter&&Number.isFinite(progress))meter.value=Math.max(0,Math.min(1,progress));
        if(stream&&audio.currentTime>=drumRecording.end){audio.dataset.finished='yes';audio.pause();}
      };
      startSource();
    }
    function heading(title,desc){return `<header class="snd-heading"><h1 class="page-title">${title}</h1><p class="deck-intro">${desc}</p></header>`;}
    const guides='<nav class="snd-links" aria-label="Тыңдауға көмек"><a href="#sound/guide">Тыңдау анықтамалығы</a><a href="#sound/credits">Дыбыс дереккөздері</a></nav>';
    if(mode==='credits'){view.innerHTML=heading(title,'Орындаушылар, жазба лицензиялары және күй ноталары.')+credits();return;}
    if(mode==='guide'){
      view.innerHTML=heading(title,'Үлгілерді кезекпен тыңдап, дыбыс қалай басталып, қалай аяқталатынын салыстыр.')+
        Object.entries(modes).map(([key,m])=>`<section class="snd-guide"><header><h2>${key==='kui'?'Домбыра күйлері':'Аспап үндері'}</h2><a class="text-link" href="#sound/${key}">Ойынды бастау</a></header><div class="snd-guide-grid">${m.list.map(c=>`<article><button class="snd-sample" type="button" data-sample="${c.id}" aria-pressed="false" aria-label="${c.name} · тыңдау немесе кідірту">${playIcon()}<span>${c.name}</span></button><p>${c.hint}</p><small>${c.origin||'Нота бойынша әзірленген оқу үзіндісі. '+c.kind+'.'}</small>${guideLink(c)}</article>`).join('')}</div></section>`).join('')+'<p class="snd-live" role="status"></p>'+guides;
      const sounds=instruments.concat(kuis);
      view.querySelectorAll('[data-sample]').forEach(button=>button.onclick=()=>toggle(sounds.find(c=>c.id===button.dataset.sample),button));
      return ()=>{disposed=true;retirePlayer();};
    }
    if(!modes[mode]){
      view.innerHTML=`<section class="snd-hero"><img src="${esc(ctx.img('music'))}" alt=""><div>${heading('Дала әуендері','Домбыра қағысын, қылқобыздың созылыңқы үнін тыңда. Таныс әуенді күйдің атауымен байланыстыр.')}<a class="outline-btn" href="#sound/guide">Алдымен үлгілерді тыңдау</a></div></section><div class="snd-cards">${Object.entries(modes).map(([key,m])=>`<article><span class="snd-count">${m.list.length} ${key==='kui'?'күй':'аспап'}</span><h2>${m.name}</h2><p>${m.intro}</p><a class="btn" href="#sound/${key}">Ойынды бастау</a></article>`).join('')}</div>${guides}`;return;
    }
    const game=modes[mode];let deck=[],turn=0,correctFirst=0,wrong=false,lastStart='';
    function round(){
      retirePlayer();
      heardDrum='';
      const clip=deck[turn],choices=shuffle([clip,...shuffle(game.list.filter(x=>x!==clip)).slice(0,2)]);
      let solved=false;
      view.innerHTML=heading(game.name,game.intro)+`<section class="snd-game"><div class="snd-statusline"><span>Тапсырма ${turn+1} / ${deck.length}</span><span>Алғашқы дұрыс жауап · ${correctFirst}</span></div>
      <h2 tabindex="-1">${game.prompt}</h2><div class="snd-console"><button type="button" class="snd-listen" aria-pressed="false" aria-label="Үзіндіні тыңдау немесе кідірту">${playIcon()} Үзіндіні тыңдау</button><progress class="snd-meter" value="0" max="1" aria-label="Үзіндінің ойнатылуы"></progress><button class="snd-replay" type="button" hidden>Басынан</button></div>
      <details class="snd-hint"><summary>Тыңдауға көмек</summary><p>${clip.hint}</p></details><div class="snd-choices" role="group" aria-label="Жауап нұсқалары">${choices.map(c=>'<button type="button" data-sound-choice="'+c.id+'">'+c.name+'</button>').join('')}</div><div class="snd-live" role="status" aria-live="polite"></div><div class="snd-next"></div></section>${guides}`;
      const btn=view.querySelector('.snd-listen'),feedback=view.querySelector('.snd-live'),buttons=[...view.querySelectorAll('[data-sound-choice]')];
      const replay=view.querySelector('.snd-replay');
      const markHeard=()=>{btn.lastChild.textContent=' Тыңдау / кідірту';replay.hidden=false;};
      btn.onclick=()=>toggle(clip,btn,markHeard);
      replay.onclick=()=>{retirePlayer();view.querySelector('.snd-meter').value=0;toggle(clip,btn,markHeard);};
      buttons.forEach(b=>b.onclick=()=>{
        if(solved||b.disabled)return;
        if(b.dataset.soundChoice!==clip.id){wrong=true;b.disabled=true;b.classList.add('snd-wrong');feedback.textContent='Әзірге сәйкес келмеді. Үзіндіні қайта тыңдап, басқа жауапты таңда.';return;}
        solved=true;if(!wrong)correctFirst++;
        buttons.forEach(x=>x.disabled=true);b.classList.add('snd-right');view.querySelector('.snd-statusline span:last-child').textContent='Алғашқы дұрыс жауап · '+correctFirst;
        feedback.innerHTML=`<strong>Дұрыс! ${clip.name}.</strong> <p>${clip.note}</p><small ${clip.id==='dauylpaz'?'data-drum-origin':''}>${clip.id==='dauylpaz'&&heardDrum?heardDrum:clip.origin||clip.kind+' · Нота бойынша әзірленген оқу үзіндісі.'}</small>`;
        const next=view.querySelector('.snd-next');next.innerHTML='<button class="btn" type="button">'+(turn===deck.length-1?'Нәтижені көру':'Келесі үзінді')+'</button>';
        const action=next.firstElementChild;action.focus({preventScroll:true});action.onclick=()=>{turn++;wrong=false;if(turn<deck.length){round();view.querySelector('.snd-game h2').focus({preventScroll:true});}else finish();};
      });
    }
    function finish(){
      retirePlayer();
      view.innerHTML=heading(game.name,'Тыңдау айналымы аяқталды.')+`<section class="snd-game snd-finish"><h2 tabindex="-1">${deck.length} үзіндіні таныдың!</h2><p>Алғашқы талпыныста дұрыс тапқаның · ${correctFirst} / ${deck.length}</p><ul>${deck.map(c=>'<li>'+c.name+' · '+c.kind+'</li>').join('')}</ul><div class="snd-links"><button type="button" class="btn">Қайта ойнау</button><a href="#sound">Ойындарға оралу</a></div></section>`;
      view.querySelector('h2').focus({preventScroll:true});view.querySelector('button').onclick=()=>{start();view.querySelector('.snd-game h2').focus({preventScroll:true});};
    }
    function start(){
      const pool=shuffle(game.list);
      if(pool[0].id===lastStart)pool.push(pool.shift());
      deck=pool.slice(0,3);lastStart=deck[0].id;turn=0;wrong=false;correctFirst=0;round();
    }
    start();
    return ()=>{disposed=true;retirePlayer();};
  }
  window.TARIH_SOUND={render,credits};
})();

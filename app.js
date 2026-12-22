'use strict';

(() => {
  const el = (id) => document.getElementById(id);
  const course=window.TARIH_COURSE;
  const journey=window.TARIH_JOURNEY;
  const cats = window.TARIH_CATEGORIES;
  const category = id => cats.find(c => c.id === id);
  const all = cats.flatMap(c => c.lessons);
  const total = all.length;
  const iconPaths = {
    lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    award:'<path d="m8 14-2 7 6-2 6 2-2-7"/><circle cx="12" cy="9" r="6"/><path d="m12 5.8 1 2.1 2.3.3-1.7 1.7.4 2.4-2-1.1-2 1.1.4-2.4-1.7-1.7 2.3-.3z"/>',
    compass:'<circle cx="12" cy="12" r="9"/><path d="m15.9 8.1-2.3 5.5-5.5 2.3 2.3-5.5z"/>',
    people:'<circle cx="10" cy="8" r="3.2"/><path d="M3 20v-2a7 7 0 0 1 14 0v2M16 5.5a3.2 3.2 0 0 1 0 6M18 14a5.5 5.5 0 0 1 3 5"/>',
    collection:'<rect x="7" y="4" width="12" height="15" rx="2"/><path d="m5 7-1.1.3a1.6 1.6 0 0 0-1.1 1.9l2.7 11a1.6 1.6 0 0 0 1.9 1.1L14 20m-.9-12.5 2.6 3.3-2.6 3.3-2.6-3.3z"/>',
    workshop:'<path d="m3 21 9.6-9.6m2-6.3 4.7 4.7-3 3-5.7-5.7 1-2c2.8-2.9 6.3-3 8.2-2-2.5.1-4 1.1-5.2 2z"/>',
    history:'<path d="m2 9 10-6 10 6H2Zm2 12h16M6 11v7m4-7v7m4-7v7m4-7v7"/>',
    traditions:'<path d="M2 15c1-4 4.6-7 10-9 5.4 2 9 5 10 9M4 14v6h16v-6M2 14h20M10 20v-5h4v5M9 5l3 1 3-1"/>',
    music:'<path d="m12 11 6-8 2 1-5.5 8.8M12.6 10.4c-2.2-.4-3.3 1.3-4.4 2.2-2.6.9-4.8 2.8-4.7 5.3.2 3 3.4 4.5 5.9 3.1 1.6-1 2.6-2.6 3.2-4.6.4-1.2 2.4-2.5 1.9-4M7 17l2 1.4"/>',
    sport:'<path d="M4 20c3.5-4 6.3-7.5 7-11l-1-5 4 3 2-3 1 5 4 5-2 3-5-2-2 5M14.5 10.9h.2"/>',
    language:'<path d="M3 4.5h8v14H4a2 2 0 0 0-2 2v-14a2 2 0 0 1 1-2zM13 4.5h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2h-7M5 9h3m8 0h3"/>',
    life:'<path d="m8 4 4 2 4-2 6 6-3 3-2-2v10H7V11l-2 2-3-3 6-6Zm1 1 4 6m2-6-5 14"/>',
    architecture:'<path d="M3 21h18M5 21V11l7-7 7 7v10M3 11h18M9 21v-5l3-3 3 3v5"/>',
    book:'<path d="M3 4.5c3.2-.6 6.2 0 9 2.1 2.8-2.1 5.8-2.7 9-2.1v14.1c-3.2-.6-6.2 0-9 2.1-2.8-2.1-5.8-2.7-9-2.1zM12 6.6v14.1"/>',
    map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/>',
    diamond:'<path d="m12 2 8.5 10L12 22 3.5 12z"/><path d="m12 7 4 5-4 5-4-5z"/>',
    left:'<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',right:'<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',down:'<path d="m6 9 6 6 6-6"/>',
    check:'<path d="m4 12 5 5L20 6"/>',menu:'<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    box:'<path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10M7.5 5 17 9.1"/>',
    bookmark:'<path d="M6 3h12v18l-6-4-6 4V3z"/>',external:'<path d="M14 3h7v7m0-7L10 14M11 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/>',
    spark:'<path d="m12 2 1.8 6.3L19 11l-5.2 2.7L12 20l-1.8-6.3L5 11l5.2-2.7zM20 16v5m-2.5-2.5h5"/>',
    scroll:'<path d="M5 3h12a3 3 0 0 1 3 3v2h-6V6a3 3 0 0 1 3-3M5 3a3 3 0 0 0-3 3v2h3v10a3 3 0 0 0 3 3h9a3 3 0 0 1-3-3v-2H8m0-5h3"/>'
  };
  const ic = name => `<svg class="i" aria-hidden="true" viewBox="0 0 24 24">${iconPaths[name] || iconPaths.diamond}</svg>`;
  const meta = {
    people:['Хандар мен ойшылдар','Ел тарихында із қалдырған хандар, ақындар мен ғалымдар.','silk'],
    history:['Дәуірлер','Тас дәуірінен тәуелсіз Қазақстанға дейін.','steel'],
    traditions:['Халық мұрасы','Дала халқының әдет-ғұрпы, мерекелері мен қонақжайлығы.','supplies'],
    music:['Күй мен жыр','Домбыраның үні, күйдің сыры мен айтыс өнері.','yew'],
    sport:['Дала сайыстары','Бәйге, қазақ күресі және дала ойындары.','livestock'],
    language:['Сөз өнері','Сөз бен мақал-мәтелде сақталған халық даналығы.','linen'],
    life:['Көшпелі тұрмыс','Дала тұрғындарының киімі, баспанасы мен күнделікті тіршілігі.','silk'],
    architecture:['Тасқа түскен тарих','Күмбездер, көне қалалар мен сәулет ескерткіштері.','iron']
  };
  const materials = {leather:'Былғары',wood:'Ағаш',silk:'Жібек',iron:'Темір',yew:'Тис ағашы',steel:'Болат',linen:'Кенеп',supplies:'Азық-түлік',livestock:'Мал'};
  const keys = Object.keys(meta);
  const storeKey = 'tarih-atlas-v1';
  function readState(){
    let old = {};
    try{old=JSON.parse(localStorage.getItem(storeKey))||{};}catch{}
    const passed = new Set(Array.isArray(old.passedUnits) ? old.passedUnits : []);
    const passedUnits = [];
    for (const track of course.tracks) {
      for (const unit of track.units) {
        if (!passed.has(unit.id)) break;
        passedUnits.push(unit.id);
      }
    }
    const exerciseSteps = Object.fromEntries(Object.entries(old.exerciseSteps || {}).filter(([,n]) => Number.isInteger(n) && n>0 && n<5));
    const atlasLearned=[...new Set((Array.isArray(old.atlasLearned)?old.atlasLearned:[]).filter(id=>window.TARIH_ATLAS.byId.has(id)))];
    return {...old,atlasLearned,skillHistory:window.TARIH_TUTOR.sanitize(old.skillHistory),passedUnits,exerciseSteps,completed:[...new Set((Array.isArray(old.completed)?old.completed:[]).filter(id=>all.some(l=>l.id===id)))],mats:Object.fromEntries(Object.keys(materials).map(id=>[id,Math.max(0,Math.floor(Number(old.mats?.[id])||0))])),crafted:old.crafted||{},puzzlePlaced:Array.isArray(old.puzzlePlaced)?old.puzzlePlaced:[]};
  }
  let state=readState();
  /* Sana-coins: a lesson or unit that becomes finished is claimed once; the server (or the guest wallet) decides how much */
  const coinSeen={lesson:new Set(state.completed),unit:new Set(state.passedUnits)};
  function claimCoins(){
    for(const [reason,list] of [['lesson',state.completed],['unit',state.passedUnits]])
      for(const id of list) if(!coinSeen[reason].has(id)){coinSeen[reason].add(id);window.SANA_COINS?.earn(reason,id);}
  }
  function save(){claimCoins();try{localStorage.setItem(storeKey,JSON.stringify(state));}catch{el('announce').textContent='Браузер нәтижені сақтай алмады. Осы бетті жапқанша оқуды жалғастыра аласың.';}updateUser();}
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const route = () => location.hash.slice(1).split('/');
  const img = (key) => `assets/${key}.webp`;
  /* phones get the small copies (scripts/small-pictures.py) of the pictures on the home page */
  const SMALL = new Set(['auyl-panorama','people','history','traditions','music','sport','language','life','architecture','era-ancient','era-medieval','era-turkic','era-khanate','era-imperial','era-soviet','era-modern']);
  const smallScreen = window.matchMedia('(max-width: 820px)');
  const thumb = key => smallScreen.matches&&SMALL.has(key) ? `assets/sm/${key}.webp` : img(key);
  const smaller = url => {const m=/^assets\/([\w-]+)\.webp$/.exec(url);return m?thumb(m[1]):url;};
  const homeContext = () => ({...context(),img:thumb});
  const themedArt = {rider:'hero', yurt:'traditions', saukele:'life', yasawi:'history', 'silk-road':'architecture', khanate:'hero'};
  const artFor = (c,l) => {
    if(c.id==='people') return img('portrait-'+l.id);
    if(l.id==='aral-from-space') return img('aral-2000');
    if(c.id==='history') return img(l.id==='silk-road'?'era-medieval':course.lessonLocation.get(l.id).unit.art);
    return img(themedArt[l.id] || c.id);
  };
  const lessonUrl = l => '#lesson/'+l.id;
  const done = l => state.completed.includes(l.id);
  const xp = () => state.completed.length*10+state.passedUnits.length*20;
  const media = filename => `assets/${filename}`;
  const context = () => ({state,save,esc,ic,img,media,crumbs});
  let dispose = () => {};
  let heroIndex=0, railPosition=0;
  const booksAt={};
  const preferredTrack = () => course.tracks.find(t=>t.id===state.lastTrack) || course.tracks[0];
  const nextLesson = () => course.nextIn(preferredTrack(),state);
  function updateUser(){
    const coins=window.SANA_COINS?.view().balance||0;
    if(el('user-level')) el('user-level').textContent=levelText();
    const sheetLevel=document.querySelector('#menu-sheet [data-sheet-level]');if(sheetLevel)sheetLevel.textContent=levelText();
    window.SANA_SHOP?.applyLook(state);
    const note=el('coins-note');
    if(note){note.hidden=!(coins>0&&window.SANA_AUTH?.enabled&&!window.SANA_AUTH?.user);note.textContent=tr('Кіргенде монеталарың аккаунтқа бір рет көшеді (ең көбі 500). Одан кейін басқа құрылғыдағы монеталар көшпейді.','При входе монеты переносятся в аккаунт один раз (не больше 500). Монеты с других устройств после этого не переносятся.','On sign-in your coins move to the account once (up to 500). Coins on other devices are not moved after that.');}
    if(el('user-status')) el('user-status').textContent=`Аяқталған сабақтар: ${state.completed.length}/${total}. Тәжірибе ұпайы: ${xp()}.`;
    if(el('reading-unit-count')){
      const unit=course.lessonLocation.get(route()[1])?.unit;
      if(unit){
        const count=unit.lessons.filter(done).length;
        el('reading-unit-count').textContent=`Осы деңгейде ${count}/${unit.lessons.length} сабақ аяқталды.`;
        el('reading-unit-bar').style.width=100*count/unit.lessons.length+'%';
      }
    }
  }
  const tr=(kk,ru,en)=>window.SANA_I18N?.pick(kk,ru,en)||kk;
  /* Main menu in groups: what belongs together sits under one button, so the top row stays short. */
  const navGroups=()=>[
    {id:'home',icon:'compass',label:tr('Басты бет','Главная','Home'),href:'#home',match:['home','about']},
    {id:'learn',icon:'book',label:tr('Оқу','Учёба','Learn'),match:['path','practice','ent'],items:[
      ['#path/'+preferredTrack().id,'map',tr('Оқу жолы','Путь обучения','Learning path'),tr('Деңгейлер, сабақтар және сынақтар','Уровни, уроки и проверки','Levels, lessons and checkpoints')],
      ['#practice','compass',tr('Жаттығу алаңы','Тренировка','Practice'),tr('ЖИ ең әлсіз дағдыңды ұсынады','ИИ подбирает самый слабый навык','AI picks your weakest skill')],
      ['#ent','scroll',tr('ҰБТ-ға дайындық','Подготовка к ЕНТ','UNT preparation'),tr('Сынақ тест және қателер дәптері','Пробный тест и тетрадь ошибок','Mock test and mistake notebook')],
      ['#ent-plan','award',tr('ҰБТ жоспары','План к ЕНТ','UNT plan'),tr('Плюс: күн сайынғы жеке жоспар','Плюс: личный план на каждый день','Plus: a personal daily plan')]]},
    {id:'library',icon:'collection',label:tr('Кітапхана','Библиотека','Library'),match:['people','maps','videos','comics','library'],items:[
      ['#home/catalog','history',tr('Атлас бөлімдері','Разделы атласа','Atlas sections'),tr('Тарих, салт-дәстүр, музыка, тіл…','История, традиции, музыка, язык…','History, traditions, music, language…')],
      ['#people','people',tr('Тұлғалар','Личности','Figures'),tr('100 тұлғаның өмірбаяны','Биографии 100 личностей','Biographies of 100 figures')],
      ['#maps','map',tr('Карталар','Карты','Maps'),tr('141 тарихи карта мен сызба','141 историческая карта и схема','141 historical maps and diagrams')],
      ['#timeline','scroll',tr('Уақыт таспасы','Лента времени','Timeline'),tr('Оқиғалар мен тұлғалар бір шкалада','События и личности на одной шкале','Events and figures on one scale')],
      ['#videos','spark',tr('Бейнелер','Видео','Videos'),tr('Тарих туралы бейнесабақтар','Видеоуроки по истории','History video lessons')],
      ['#comics','book',tr('Комикстер','Комиксы','Comics'),tr('Тарих суреттер арқылы','История в картинках','History in pictures')]]},
    {id:'games',icon:'award',label:window.SANA_GAME_HALL.title(),href:'#games',match:['games']},
    {id:'worlds',icon:'architecture',label:tr('3D әлемдер','3D-миры','3D worlds'),href:'#worlds',match:['worlds']},
    {id:'ask',icon:'spark',label:tr('ЖИ-сұхбат','ИИ-беседа','AI chat'),href:'#ask',match:['ask']}
  ];
  function closeNav(except){document.querySelectorAll('#mast .nav-group').forEach(g=>{if(g===except)return;const b=g.querySelector('.nav-btn'),m=g.querySelector('.nav-menu');if(b&&m&&!m.hidden){m.hidden=true;b.setAttribute('aria-expanded','false');}});}
  function placeNav(group){
    const b=group.querySelector('.nav-btn'),m=group.querySelector('.nav-menu'),r=b.getBoundingClientRect();
    const w=Math.min(320,innerWidth-24);m.style.width=w+'px';
    m.style.left=Math.max(12,Math.min(r.left,innerWidth-w-12))+'px';m.style.top=(r.bottom+8)+'px';
  }
  function openNav(group,open=true){
    closeNav(group);closeMenu();
    const b=group.querySelector('.nav-btn'),m=group.querySelector('.nav-menu');
    m.hidden=!open;b.setAttribute('aria-expanded',String(open));
    if(open)placeNav(group);
  }
  /* ---------- phone (≤650px): the bottom bar and the «Мәзір» sheet; mobile.css shows them only there ---------- */
  const phone=()=>matchMedia('(max-width:650px)').matches;
  const levelText=()=>{const coins=window.SANA_COINS?.view().balance||0,lvl=window.SANA_COINS?.level(xp())||1;return tr(`${lvl}-деңгей · ${xp()} ұпай · ${coins} Сана-коин`,`Ур. ${lvl} · ${xp()} очков · ${coins} Сана-коинов`,`Lv ${lvl} · ${xp()} pts · ${coins} Sana-coins`);};
  const homeworkHref=()=>{const id=window.SANA_HOMEWORK?.active?.(state);return id?'#homework/'+id:'#homework';};
  function tabFor(active){
    if(route()[0]==='homework')return 'homework';
    return navGroups().find(g=>g.match.includes(active))?.id.replace(/^(library|worlds|ask)$/,'menu')||'menu';
  }
  function tabbar(active){
    let bar=el('tabbar'),sheet=el('menu-sheet');
    if(!bar){bar=document.createElement('nav');bar.id='tabbar';bar.setAttribute('data-i18n-skip','');document.body.append(bar);}
    if(!sheet){sheet=document.createElement('div');sheet.id='menu-sheet';sheet.className='menu-sheet';sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('data-i18n-skip','');document.body.append(sheet);}
    bar.setAttribute('aria-label',tr('Төменгі мәзір','Нижнее меню','Bottom menu'));
    const on=tabFor(active),cur=id=>id===on?' aria-current="page"':'';
    const tab=(id,href,icon,text)=>`<a href="${href}" data-tab="${id}"${cur(id)}>${ic(icon)}<span>${text}</span></a>`;
    bar.innerHTML=tab('home','#home','compass',tr('Басты бет','Главная','Home'))+tab('learn','#path/'+preferredTrack().id,'book',tr('Оқу','Учёба','Learn'))
      +tab('games','#games','award',window.SANA_GAME_HALL.title())+tab('homework',homeworkHref(),'check',tr('Тапсырма','Задание','Homework'))
      +`<button type="button" data-tab="menu" aria-controls="menu-sheet" aria-expanded="false"${cur('menu')}>${ic('menu')}<span>${tr('Мәзір','Меню','Menu')}</span></button>`;
    bar.querySelector('[data-tab="menu"]').onclick=()=>sheet.hidden?openSheet():closeSheet();
    const groups=navGroups(),item=(href,icon,text)=>`<a href="${href}">${ic(icon)}<span>${text}</span></a>`;
    const lang=window.SANA_I18N;
    sheet.setAttribute('aria-label',tr('Мәзір','Меню','Menu'));
    sheet.innerHTML=`<div class="sheet-panel"><div class="sheet-head"><b>${tr('Мәзір','Меню','Menu')}</b><button type="button" class="sheet-close" aria-label="${tr('Жабу','Закрыть','Close')}">×</button></div><div class="sheet-body">
      <p class="sheet-level" data-sheet-level>${levelText()}</p>
      ${lang?`<label class="sheet-lang"><span>${lang.t('language')}</span><select>${[['kk','Қазақша'],['ru','Русский'],['en','English']].map(([c,n])=>`<option value="${c}" lang="${c}"${c===lang.lang?' selected':''}>${n}</option>`).join('')}</select></label>`:''}
      <section><h3>${tr('Бөлімдер','Разделы','Sections')}</h3>${groups.filter(g=>!g.items).map(g=>item(g.href,g.icon,g.label)).join('')}</section>
      ${groups.filter(g=>g.items).map(g=>`<section><h3>${g.label}</h3>${g.items.map(([href,icon,title])=>item(href,icon,title)).join('')}</section>`).join('')}
      <section><h3>${tr('Менің парақшам','Моя страница','My page')}</h3>${item('#collection','collection',tr('Жинақ','Коллекция','Collection'))}${item('#shop','box',tr('Дүкен','Магазин','Shop'))}${item('#hero','people',tr('Кейіпкерім','Мой герой','My hero'))}${item('#class','people',tr('Сынып','Класс','Class'))}${item('#teacher-ai','spark',tr('ИИ көмекші','ИИ-помощник','AI helper'))}${window.SANA_AUTH?.user?.admin?item('#admin','lock',tr('Пайдаланушылар (әкімші)','Пользователи (админ)','Users (admin)')):''}${item('#about','scroll',tr('Жоба және дереккөздер','О проекте и источники','About and sources'))}${item('#privacy','lock',tr('Деректерді қорғау','Защита данных','Data protection'))}${item('#pricing','diamond',tr('Тарифтер','Тарифы','Pricing'))}${item('#plus','spark','SANA Плюс')}${item('#certs','award',tr('Сертификаттар','Сертификаты','Certificates'))}<button type="button" class="sheet-guide">${ic('spark')}<span>${tr('Сайт нұсқаулығын қайта көру','Пройти подсказки заново','Replay the site guide')}</span></button></section>
      <div class="sheet-auth"></div></div></div>`;
    sheet.querySelector('.sheet-close').onclick=()=>closeSheet(true);
    sheet.querySelector('.sheet-guide').onclick=()=>{closeSheet();window.SANA_ONBOARD?.tour();};
    sheet.querySelector('select')?.addEventListener('change',e=>{closeSheet();lang.setLang(e.target.value);lang.mount();});
    sheet.onclick=e=>{if(e.target===sheet)closeSheet(true);};
  }
  /* the sign-in block (#auth-slot, filled by auth.js) and the coin note above it move into the sheet while it is open and back into the user menu after */
  function openSheet(){
    const sheet=el('menu-sheet');if(!sheet||document.querySelector('.ob-tour'))return; // the guide is explaining the tabs: the sheet would cover its card
    closeNav();closeMenu();
    sheet.querySelector('.sheet-auth').append(...[el('coins-note'),el('auth-slot')].filter(Boolean));
    sheet.querySelector('[data-sheet-level]').textContent=levelText();
    sheet.hidden=false;document.body.classList.add('sheet-open');
    document.querySelector('#tabbar [data-tab="menu"]')?.setAttribute('aria-expanded','true');
    sheet.querySelector('.sheet-close').focus({preventScroll:true});
  }
  function closeSheet(refocus){
    const sheet=el('menu-sheet');if(!sheet||sheet.hidden)return;
    if(el('user-menu'))el('user-menu').append(...[el('coins-note'),el('auth-slot')].filter(Boolean));
    sheet.hidden=true;document.body.classList.remove('sheet-open');
    const btn=document.querySelector('#tabbar [data-tab="menu"]');btn?.setAttribute('aria-expanded','false');
    if(refocus)btn?.focus({preventScroll:true});
  }
  addEventListener('resize',()=>{if(!phone())closeSheet();});
  /* on window, in capture: before access.js, which stops the click on a locked link and opens the sign-in window */
  addEventListener('click',e=>{if(e.target.closest?.('#menu-sheet a'))closeSheet();},true);
  addEventListener('sana:classhomework',()=>document.querySelector('#tabbar [data-tab="homework"]')?.setAttribute('href',homeworkHref()));
  function header(active){
    closeSheet();
    const groups=navGroups();
    const link=(href,icon,text,cls)=>`<a href="${href}" ${cls?'class="active" aria-current="page"':''}>${ic(icon)}${text}</a>`;
    const navHtml=groups.map(g=>{
      const on=g.match.includes(active);
      if(!g.items)return `<span class="nav-group" data-nav="${g.id}">${link(g.href,g.icon,g.label,on)}</span>`;
      return `<span class="nav-group" data-nav="${g.id}"><button type="button" class="nav-btn${on?' active':''}" aria-expanded="false" aria-controls="nav-${g.id}" ${on?'aria-current="page"':''}>${ic(g.icon)}${g.label}${ic('down')}</button><span class="nav-menu" id="nav-${g.id}" hidden>${g.items.map(([href,icon,title,note])=>`<a href="${href}" class="nav-item"><span class="nav-item-icon">${ic(icon)}</span><span><strong>${title}</strong><small>${note}</small></span></a>`).join('')}</span></span>`;
    }).join('');
    el('mast').innerHTML=`<div class="shell mast-inner"><a class="brand" href="#home" aria-label="SANA History — басты бет"><img src="assets/mark.svg" alt=""><span class="brand-text">SANA History</span></a><nav class="nav nav-grouped" aria-label="${tr('Негізгі мәзір','Главное меню','Main menu')}" data-i18n-skip>${navHtml}</nav><div class="user-wrap"><button class="user" id="user-button" aria-controls="user-menu" aria-expanded="false" aria-label="Менің парақшам"><span class="user-emblem">${ic('diamond')}</span><span class="user-name">Оқушы<small id="user-level"></small></span>${ic('down')}</button><div class="user-menu" id="user-menu" hidden><b>Оқушы күнделігі</b><p id="user-status"></p><a href="#collection">Жинақты ашу</a><a href="#shop" data-i18n-skip>${tr('Дүкен','Магазин','Shop')}</a><a href="#hero" data-i18n-skip>${tr('Кейіпкерім','Мой герой','My hero')}</a><a href="#class" data-i18n-skip>${tr('Сынып · мұғалім мен оқушы','Класс · учитель и ученик','Class · teacher and student')}</a><a href="#teacher-ai" data-i18n-skip>${tr('Мұғалімге: ИИ көмекші','Учителю: ИИ-помощник','For teachers: AI helper')}</a>${window.SANA_AUTH?.user?.admin?`<a href="#admin" data-i18n-skip>${tr('Пайдаланушылар (әкімші)','Пользователи (админ)','Users (admin)')}</a>`:''}<a href="#about">Жоба және дереккөздер</a><a href="#pricing">Тарифтер</a><a href="#plus" data-i18n-skip>SANA Плюс</a><a href="#certs" data-i18n-skip>${tr('Сертификаттар','Сертификаты','Certificates')}</a><button type="button" class="user-menu-guide" data-i18n-skip>${tr('Сайт нұсқаулығын қайта көру','Пройти подсказки заново','Replay the site guide')}</button><p class="coins-note" id="coins-note" data-i18n-skip hidden></p><div id="auth-slot" data-i18n-skip></div></div></div></div>`;
    el('user-button').onclick=()=>{if(phone()){openSheet();return;}closeNav();const menu=el('user-menu');menu.hidden=!menu.hidden;el('user-button').setAttribute('aria-expanded',String(!menu.hidden));};
    el('mast').querySelector('.user-menu-guide').onclick=()=>{closeMenu();window.SANA_ONBOARD?.tour();};
    el('mast').querySelectorAll('.nav-group').forEach(g=>{
      const b=g.querySelector('.nav-btn');if(!b)return;
      b.onclick=()=>openNav(g,g.querySelector('.nav-menu').hidden);
      g.querySelector('.nav-menu').addEventListener('click',e=>{if(e.target.closest('a'))closeNav();});
    });
    el('mast').querySelector('.nav').addEventListener('scroll',()=>closeNav(),{passive:true});
    tabbar(active);
    updateUser();
    window.SANA_AUTH?.mount();
    window.SANA_SHOP?.applyLook(state);
  }
  window.SANA_NAV={open:id=>{const g=document.querySelector(`#mast .nav-group[data-nav="${id}"]`);if(g&&g.querySelector('.nav-menu'))openNav(g,true);},close:()=>closeNav(),place:()=>document.querySelectorAll('#mast .nav-group').forEach(g=>{const m=g.querySelector('.nav-menu');if(m&&!m.hidden)placeNav(g);})};
  addEventListener('resize',()=>window.SANA_NAV.place());
  function closeMenu(){if(el('user-menu')&&!el('user-menu').hidden){el('user-menu').hidden=true;el('user-button').setAttribute('aria-expanded','false');}}
  document.addEventListener('click',e=>{if(!e.target.closest('.user-wrap'))closeMenu();if(!e.composedPath().some(n=>n.classList?.contains('nav-group')||n.classList?.contains('ob-tour')))closeNav();const quiz=el('quiz');if(quiz&&e.composedPath().includes(quiz))queueMicrotask(()=>window.SANA_I18N?.translate(quiz));});
  document.addEventListener('submit',e=>{const quiz=el('quiz');if(quiz&&e.composedPath().includes(quiz))queueMicrotask(()=>window.SANA_I18N?.translate(quiz));});
  document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(el('menu-sheet')&&!el('menu-sheet').hidden){closeSheet(true);return;}const open=document.querySelector('#mast .nav-menu:not([hidden])');if(open){closeNav();open.parentElement.querySelector('.nav-btn').focus();return;}if(el('user-menu')&&!el('user-menu').hidden){closeMenu();el('user-button').focus();}});
  el('foot').innerHTML=`<div class="shell foot-inner"><a class="foot-brand" href="#home"><img src="assets/mark.svg" alt="">SANA History</a><a class="foot-project" href="#about">Жоба және дереккөздер</a><a class="foot-project" href="#pricing">Тарифтер</a><a class="foot-project" href="#privacy">Деректерді қорғау</a><span class="foot-note">${ic('map')} Қазақстан тарихы мен мәдениетінің атласы</span></div>`;
  const slides=[
    {art:'auyl-panorama',title:'Ұлы даланың',em:'мұрасы',copy:'Киіз үйдің керегесінен қала қамалына дейін: Қазақстан тарихы мен мәдениетін сабақтар, тұлғалар және ойындар арқылы таны.',action:'Оқуды бастау',href:'#path/history'},
    {art:'traditions',title:'Шаңырақ',em:'астында',copy:'Киіз үйді қалай тігеді? Көшерде оны қалай жығады? Киіз үйдің құрылысымен таныс.',action:'Киіз үймен танысу',href:'#lesson/yurt'},
    {art:'music',title:'Даланың',em:'әуендері',copy:'Аспаптардың үніне құлақ түр. Шағын үзіндіні тыңдап, күйдің атын тап.',action:'Тыңдап көру',href:'#sound'}
  ];
  function showHero(){
    const s=slides[heroIndex];el('hero').classList.toggle('auyl-hero',heroIndex===0);
    el('hero').innerHTML=`<img class="hero-art" src="${thumb(s.art)}" alt="" fetchpriority="high"><div class="hero-shade"></div><div class="hero-content"><div class="eyebrow hero-kicker">${ic('compass')} Интерактивті атлас</div><h1>${s.title}<br><em>${s.em}</em></h1><p class="hero-copy">${s.copy}</p><div class="hero-actions"><a class="btn" href="${heroIndex===0?'#path/'+preferredTrack().id:s.href}">${ic('book')}${heroIndex===0&&state.completed.length?'Оқуды жалғастыру':s.action}</a><button class="quiet-btn" id="to-catalog">${ic('map')}Кітапхана</button></div></div><div class="hero-pages" aria-label="Атластағы тақырыптар">${slides.map((s,i)=>`<button aria-label="${i+1}-тақырып. ${s.title} ${s.em}" aria-pressed="${i===heroIndex}" data-slide="${i}"></button>`).join('')}</div>`;
    el('to-catalog').onclick=()=>{el('catalog-title').focus({preventScroll:true});el('catalog').scrollIntoView({block:'start'});};
    el('hero').querySelectorAll('[data-slide]').forEach(b=>b.onclick=()=>{heroIndex=+b.dataset.slide;showHero();el('hero').querySelector(`[data-slide="${heroIndex}"]`).focus({preventScroll:true});});
    window.SANA_I18N?.translate(el('hero'));
  }
  function categoryCard(c){
    return `<a class="cat-card" href="${c.id==='people'?'#people/all':'#section/'+c.id}"><div class="cat-art"><img src="${thumb(c.id)}" alt="" loading="lazy" ${c.id==='people'?'style="object-position:50% 26%"':''}><span class="cat-sigil">${ic(c.id)}</span></div><div class="cat-body"><span lang="kk" class="kz">${meta[c.id][0]}</span><h3>${esc(c.name)}</h3><p>${meta[c.id][1]}</p><div class="cat-foot"><span>${ic('book')}${c.id==='people'?'100 тұлға':c.lessons.length+' сабақ'}</span>${ic('right')}</div></div></a>`;
  }
  function home(){
    const next=nextLesson(),review=state.completed.length===total;
    const track=preferredTrack(),unit=track.units[course.currentIndex(track,state)];
    const examReady=!state.passedUnits.includes(unit.id)&&unit.lessons.every(done);
    const featureTarget=examReady?'#checkpoint/'+track.id+'/'+unit.id:lessonUrl(next);
    const head=(icon,eyebrow,title,extra='')=>`<div class="section-head"><div><div class="eyebrow" data-i18n-skip>${ic(icon)}${eyebrow}</div><div class="section-title-row"><h2 data-i18n-skip>${title}</h2></div></div>${extra}</div>`;
    const homeLink=(href,icon,title,note)=>`<a href="${href}" class="atlas-home-link"><span class="atlas-home-icon">${ic(icon)}</span><span><strong>${title}</strong><small>${note}</small></span></a>`;
    const entStrip=`<a href="#ent" class="lab-strip ent-strip" data-i18n-skip><span class="lab-strip-icon">${ic('scroll')}</span><span><strong>${tr('ҰБТ-ға дайындық','Подготовка к ЕНТ','UNT preparation')}</strong><small>${tr('Дәуірлер бойынша 20 сұрақтық сынақ тест, әр қатенің түсіндірмесі және қателер дәптері.','Пробный тест из 20 вопросов по эпохам, разбор каждой ошибки и тетрадь ошибок.','A 20-question mock test across the periods, an explanation for every mistake and a mistake notebook.')}</small></span><span class="lab-strip-action">${tr('Тестті бастау','Начать тест','Start the test')} ${ic('right')}</span></a>`;
    el('main').innerHTML=`<div class="shell home"><section class="hero" id="hero" aria-label="Атластағы тақырыптар"></section>
      <div class="home-group home-learn"><div id="classbattle-banner" data-i18n-skip></div><div id="homework-card" data-i18n-skip></div>${journey.homeCards(homeContext())}<div class="home-lower"><article class="feature"><img alt="" loading="lazy" src="${smaller(artFor(cats.find(c=>c.lessons.includes(next)),next))}"><div><div class="eyebrow">${ic('bookmark')}${state.completed.length?'Оқу бағытың':'Алғашқы кітап'}</div><h2>${examReady?esc(unit.name):esc(next.title)}</h2><p>${examReady?'Деңгей сынағы':esc(next.period)}</p><a class="text-link" href="${featureTarget}">${examReady?'Сынақтан өту':review?'Сабақты қайталау':state.completed.length?'Оқуды жалғастыру':'Кітапты ашу'} ${ic('book')}</a></div></article><article class="diary"><div class="eyebrow">${ic('diamond')}Оқушы күнделігі</div><h2>Оқу нәтижелерің</h2><p>Аяқталған сабақтар: ${state.completed.length}/${total}</p><div class="bar"><span style="width:${100*state.completed.length/total}%"></span></div><a class="text-link" href="#collection">Менің жинағым ${ic('collection')}</a></article></div></div>
      <section class="home-group home-train" aria-labelledby="home-train-title">${head('compass',tr('Жаттығу','Тренировка','Practice'),`<span id="home-train-title">${tr('Жаттығу және ҰБТ','Тренировка и ЕНТ','Practice and the UNT')}</span>`)}${window.TARIH_PRACTICE.homeLink(context())}${entStrip}</section>
      <section class="catalog home-group" id="catalog" aria-labelledby="catalog-title"><div class="section-head"><div><div class="eyebrow">${ic('map')}Кітапхана</div><div class="section-title-row"><h2 id="catalog-title" tabindex="-1">Атлас бөлімдері</h2><span class="count-chip">8</span></div></div><div class="rail-control"><span class="rail-count" id="rail-count"></span><button class="round" id="rail-prev" aria-label="Алдыңғы бөлімдер">${ic('left')}</button><button class="round" id="rail-next" aria-label="Келесі бөлімдер">${ic('right')}</button></div></div><div class="category-rail" id="rail" aria-label="Бөлімдер" tabindex="0">${keys.map(id=>categoryCard(category(id))).join('')}</div><div class="home-atlas home-library">${homeLink('#maps','map','Тарихи карталар','141 карта мен сызбаны дәуір бойынша қара')}${homeLink('#people/all','people','100 тұлға','Томиристен бүгінгі чемпиондарға дейін')}</div></section>
      <section class="home-group home-play">${window.TARIH_PLAY.homeBlock(homeContext())}<div class="home-atlas home-play-links">${homeLink('#game','collection','Тұлғаны таны','Тарихи бейнесі бар 70 тұлғадан 10 жұп')}${homeLink('#sound','music','Дала әуендері','Аспапты немесе күйді тыңдап тап')}</div></section>
      <section class="home-group home-explore" aria-labelledby="home-explore-title">${head('architecture',tr('3D және ЖИ','3D и ИИ','3D and AI'),`<span id="home-explore-title">${tr('Тарихты көзбен көр, тұлғадан сұра','Увидь историю и спроси героя','See history, ask its figures')}</span>`)}<div class="home-explore-slot"></div>${window.TARIH_ASK.homeLink(context())}</section></div>`;
    {const play=el('main').querySelector('.home-play'),banner=play.querySelector('.w3-banner');if(banner)el('main').querySelector('.home-explore-slot').replaceWith(banner);else el('main').querySelector('.home-explore-slot').remove();
     const daily=play.querySelector('#pl-daily');if(daily)play.append(daily);}
    showHero();window.TARIH_PLAY.mountHome(context());
    /* these two need the ЕНТ questions, which come with the later files (later.js) */
    const card=el('homework-card'),banner=el('classbattle-banner');
    card.classList.add('card-wait');
    const afterwards=()=>{if(!card.isConnected)return;card.classList.remove('card-wait');window.SANA_HOMEWORK?.mountCard(card,context(),next);window.SANA_BATTLE?.mountBanner(banner);};
    if(window.SANA_LATER)window.SANA_LATER.whenReady(afterwards);else afterwards();
    const rail=el('rail');
    const gap=()=>rail.children[1].offsetLeft-rail.children[0].offsetLeft;
    function sync(){
      const max=rail.scrollWidth-rail.clientWidth;
      railPosition=Math.round(rail.scrollLeft/gap());
      const visible=Math.max(1,Math.round(rail.clientWidth/gap()));
      el('rail-count').innerHTML=`<b>${String(railPosition+1).padStart(2,'0')}–${String(Math.min(keys.length,railPosition+visible)).padStart(2,'0')}</b> / 08`;
      el('rail-prev').disabled=rail.scrollLeft<=2;
      el('rail-next').disabled=rail.scrollLeft>=max-2;
    }
    rail.scrollLeft=railPosition*gap();sync();
    rail.onscroll=sync;
    function step(n){rail.scrollBy({left:n*gap(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
    el('rail-prev').onclick=()=>step(-1);el('rail-next').onclick=()=>step(1);
    rail.onkeydown=e=>{if(e.target===rail&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();step(e.key==='ArrowRight'?1:-1);}};
    window.addEventListener('resize',sync);
    dispose=()=>window.removeEventListener('resize',sync);
  }
  function crumbs(items){
    const text=value=>esc(window.SANA_I18N?.ui(value)||value);
    return `<nav class="crumbs" aria-label="${text('Атластағы орның')}"><a href="#home">${text('Басты бет')}</a>${items.map(([label,url])=>ic('right')+(url?`<a href="${url}">${text(label)}</a>`:`<span aria-current="page">${text(label)}</span>`)).join('')}</nav>`;
  }
  function row(l){
    return `<a class="lesson-row" href="${lessonUrl(l)}">${ic(done(l)?'check':'book')}<span>${esc(l.title)}</span><small>${done(l)?'Аяқталды':esc(l.period)}</small></a>`;
  }
  function library(c,selectedUnit){
    const groups=c.id==='history'?course.tracks[0].units:
      c.id==='traditions'?[...course.tracks[1].units.slice(0,2),{id:'village-voices',name:'Ауыл дәстүрі',lessons:window.TARIH_SECTION_ADDITIONS.traditions}]:[];
    const group=groups.find(u=>u.id===selectedUnit)||groups[0];
    const lessons=group?group.lessons:c.lessons;
    const shelfKey=group?group.id:c.id;
    let active=booksAt[shelfKey]||0;
    const shelfTabs=groups.length?`<nav class="shelf-tabs" aria-label="Кітап топтары">${groups.map(u=>`<a href="#section/${c.id}/${u.id}" ${u===group?'aria-current="page"':''}>${esc(u.name)}</a>`).join('')}</nav>`:'';
    el('main').innerHTML=`<div class="shell inner">${crumbs([[c.name]])}<div class="eyebrow">${ic(c.id)}<span lang="kk">${meta[c.id][0]}</span></div><h1 class="page-title">${esc(c.name)}</h1><p class="deck-intro">${esc(c.summary)}</p>${c.id==='people'?'<a class="atlas-shelf-link" href="#people/all">100 тұлғаның өмірбаянын ашу</a>':''}${c.id==='music'?window.TARIH_DISCOVERY.soundPanel(context()):''}${c.id==='history'&&!['reading-monuments','reading-archives'].includes(group?.id)?window.TARIH_DISCOVERY.historyPanel(context()):''}${shelfTabs}<div class="library"><div class="shelf" id="shelf" tabindex="0" aria-label="Кітап сөресін айналдыру үшін сол және оң жақ көрсеткі пернелерін бас."><div class="orbit" id="orbit">${lessons.map((l,i)=>`<button class="book" data-book="${i}" aria-label="«${esc(l.title)}» кітабын ашу"><span class="cover"><img src="${artFor(c,l)}" alt=""></span><span class="cover-copy"><small>${esc(l.period)}</small><strong>${esc(l.title)}</strong></span></button>`).join('')}</div><div class="shelf-nav"><button class="round" id="book-prev" aria-label="Алдыңғы кітап">${ic('left')}</button><span id="book-count"></span><button class="round" id="book-next" aria-label="Келесі кітап">${ic('right')}</button></div></div><article class="book-detail" id="book-detail"></article></div><section class="lesson-list"><h2>${group?esc(group.name):'Бөлімдегі кітаптар'}</h2><div class="lesson-rows">${lessons.map(row).join('')}</div></section>${c.id==='people'?'<div id="memory-game"></div>':window.TARIH_ATLAS.sectionLinks(c.id,context())}</div>`;
    const shelf=el('shelf'),bookButtons=[...el('orbit').children],n=lessons.length;
    function preview(i){const l=lessons[i];el('book-detail').innerHTML=`<div class="eyebrow">${ic(c.id==='people'?'people':'book')}${c.id==='people'?'Тұлғамен танысу':'Кітап туралы'}</div><h2>${esc(l.title)}</h2><p>${esc(l.summary)}</p><span class="book-meta">${ic('time')}${esc(l.period)} ${done(l)?' · Аяқталды':''}</span><a class="btn" href="${lessonUrl(l)}">${ic('book')}${done(l)?'Сабақты қайталау':'Кітапты ашу'}</a>`;}
    let spin=active, angleAt=active, frame=0, timer=0;
    const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
    function paint(value){
      angleAt=value;
      bookButtons.forEach((b,i)=>{
        const angle=(i-value)*2*Math.PI/n,x=Math.sin(angle),z=Math.cos(angle);
        b.style.setProperty('--pos',String(x*1.36));b.style.setProperty('--depth',((z-1)*75)+'px');
        b.style.setProperty('--turn',(x*-34-7)+'deg');b.style.setProperty('--light',String(.82+.18*z));b.style.setProperty('--opacity','1');b.style.zIndex=String(10+Math.round(z*5));
      });
    }
    function position(){
      active=(spin%n+n)%n;booksAt[shelfKey]=active;
      el('book-count').textContent=`Кітап: ${active+1}/${n}`;preview(active);
    }
    function turnBy(delta){
      spin+=delta;
      position();
      cancelAnimationFrame(frame);
      if(reducedMotion.matches){paint(spin);return;}
      const from=angleAt,start=performance.now();
      function tick(now){
        const t=Math.min(1,(now-start)/520);
        paint(from+(spin-from)*(1-Math.pow(1-t,3)));
        if(t<1)frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    }
    const play=document.createElement('button');
    play.className='round orbit-play';
    play.setAttribute('aria-pressed','false');
    function setPlaying(on){
      clearInterval(timer);timer=0;
      play.setAttribute('aria-pressed',String(on));
      const label=on?'Айналдыруды тоқтату':'Сөрені айналдыру';
      play.setAttribute('aria-label',label);play.title=label;
      play.innerHTML=on?'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14m8-14v14"/></svg>':'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7z"/></svg>';
      if(on)timer=setInterval(()=>{
        if(!document.hidden&&!el('orbit').matches(':hover, :focus-within'))turnBy(1);
      },3500);
    }
    play.onclick=()=>setPlaying(!timer);
    shelf.querySelector('.shelf-nav').append(play);
    setPlaying(false);
    dispose=()=>{clearInterval(timer);cancelAnimationFrame(frame);};
    let suppressClick=0, startX=null, lastWheel=0;
    for(const [i,b] of bookButtons.entries()){
      b.onmouseenter=()=>preview(i);b.onfocus=()=>preview(i);
      b.onclick=()=>{if(Date.now()>suppressClick){booksAt[shelfKey]=i;location.hash=lessonUrl(lessons[i]);}};
    }
    el('book-prev').onclick=()=>turnBy(-1);el('book-next').onclick=()=>turnBy(1);
    shelf.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turnBy(e.key==='ArrowLeft'?-1:1);}};
    shelf.onpointerdown=e=>{startX=e.clientX;};
    shelf.onpointercancel=()=>{startX=null;};
    shelf.onpointerup=e=>{if(startX!==null&&Math.abs(e.clientX-startX)>35){suppressClick=Date.now()+370;turnBy(e.clientX<startX?1:-1);}startX=null;};
    shelf.addEventListener('wheel',e=>{const d=e.shiftKey?e.deltaY:e.deltaX;if(Math.abs(d)<8)return;e.preventDefault();if(Date.now()-lastWheel>480){turnBy(d>0?1:-1);lastWheel=Date.now();}},{passive:false});
    paint(spin);position();
    if(c.id==='people'&&window.mountMemory)window.mountMemory(el('memory-game'));
    else window.TARIH_ATLAS.mountSectionRecall(c.id,context());
  }
  const narrator={
    abylai:'Даладағы хан ордасын көз алдыңа елестет. Екі империяның елшілері жауабымды күтіп отыр. Қайсысымен сөйлессем де, алдымен бұл шешімнің үш жүздің жұртына қандай ықпалы боларын ойлауым керек.',
    abai:'Біреудің саған айтқан ақылын есіңе түсірші. Оны тыңдап, ой елегінен өткіздің бе? Содан кейін ісіңде бір өзгеріс болды ма? Әңгімемізді осыдан бастар едім.',
    shokan:'Сапарда керуен өткен жерлер жайында елден сұрап жүрдім. Жыршының әңгімесін тыңдағанда, бір жырдың бірнеше ұрпақтың арасын қалай жалғайтынын аңғардым.'
  };
  function wardrobe(){
    return `<section class="wardrobe"><img src="${img('hero')}" alt="Далада ат үстінде отырған, шапан киген адам"><div><div class="eyebrow">${ic('life')}Киім үлгілері</div><h2>Салт атты қалай киінген?</h2><div class="wardrobe-tabs" id="wardrobe-tabs"></div><p id="garment"></p></div></section>`;
  }
  function award(c,l){
    if(done(l))return false;
    state.completed.push(l.id);
    save();
    /* the lesson's finish screen (journey.js) still names the old materials: say what is given now */
    setTimeout(()=>{const note=document.querySelector('.completion-note');if(note)note.textContent=tr('Сыйлығың: 10 Сана-коин және 10 тәжірибе ұпайы.','Награда: 10 Сана-коинов и 10 очков опыта.','Reward: 10 Sana-coins and 10 experience points.');},0);
    return true;
  }
  function lesson(c,l,stage){
    l=window.SANA_I18N?.lesson(l)||l;
    const {track,unit,index}=course.lessonLocation.get(l.id);
    const sourceList=course.sourcesFor(l);
    const usePeriodBanner=unit.id==='modern' || (['reading-monuments','reading-archives'].includes(unit.id)&&l.id!=='aral-from-space');
    const banner=usePeriodBanner?`<div class="year-banner"><span>${esc(unit.name)}</span><strong>${esc(l.period)}</strong></div>`:
      `<img class="reading-art ${c.id==='people'&&l.id!=='abylai'?'reading-portrait':''}" src="${c.id==='people'&&l.id==='abylai'?img('hero'):artFor(c,l)}" alt="${c.id==='people'&&l.id!=='abylai'?esc(l.title):''}">`;
    const sectionUrl='#section/'+c.id+(c.id==='history'||c.id==='traditions'?'/'+unit.id:'');
    const wordCount=l.paragraphs.join(' ').split(/\s+/).length;
    el('main').innerHTML=`<div class="inner shell lesson-page">${crumbs([[c.name,sectionUrl],[l.title]])}
      <div class="lesson-layout"><div><article class="reading">${banner}<div class="reading-content">
        <div class="eyebrow">${ic('book')}${esc(c.name)} · ${esc(l.period)}</div><h1>${esc(l.title)}</h1>
        <p class="lead">${esc(l.summary)}</p><div class="read-meta">${ic('time')} Шамамен ${Math.max(3,Math.ceil(wordCount/110)+2)} минут <span>·</span> 2 тапсырма</div><div id="formats-slot" data-i18n-skip></div>
        <div id="deep-slot" data-lesson="${esc(l.id)}" data-i18n-skip></div><div class="prose" id="reading-text">${l.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}</div><div id="formats-view" data-i18n-skip></div>
        ${window.TARIH_DISCOVERY.continuation(l.id,context())}<div class="source-list">${sourceList.map(source=>`<a class="source" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${ic('external')}${esc(source.label)}</a>`).join('')}</div>
      </div></article>
      ${l.id==='silk-road'?silkRoadRoute():''}${l.id==='aral-from-space'?window.TARIH_DISCOVERY.aralFigures(context()):''}${['dombra','dina','kobyz-sybyzgy','zhetigen'].includes(l.id)?window.TARIH_DISCOVERY.soundPanel(context()):''}
      ${narrator[l.id]?`<section class="narrative"><div class="eyebrow">${ic('people')}Кейіпкер атынан · ${esc(l.title)}</div><blockquote>${narrator[l.id]}</blockquote><small>Сабаққа арнап кейіпкер атынан жазылған көркем мәтін.</small>${window.TARIH_ATLAS.byId.has(l.id)?`<a class="text-link" href="#ask/${l.id}">${ic('spark')} Кейіпкерге сұрақ қою</a>`:''}</section>`:''}
      ${l.id==='rider'||l.id==='abylai'?wardrobe():''}
      <section class="quiz" id="quiz" aria-label="Сабақ тапсырмалары"></section></div>
      <aside class="lesson-aside">${window.SANA_AUTH?.user&&window.SANA_SLIDES?`<a class="outline-btn lesson-slides" href="${window.SANA_SLIDES.href([l.id])}" data-i18n-skip>${ic('book')}${tr('Сабақ презентациясы','Презентация урока','Lesson slides')}</a>`:''}<div class="aside-block lesson-path"><div class="eyebrow">${ic('compass')}Оқу жолы · ${index+1}-деңгей</div>
        <h2>${esc(unit.name)}</h2><p id="reading-unit-count">Осы деңгейде ${unit.lessons.filter(done).length}/${unit.lessons.length} сабақ аяқталды.</p>
        <div class="bar"><span id="reading-unit-bar" style="width:${100*unit.lessons.filter(done).length/unit.lessons.length}%"></span></div>
        <a class="text-link" href="${journey.pathUrl(track,unit)}">Деңгейді көру ${ic('map')}</a></div>
        <div class="aside-block"><div class="eyebrow">${ic('box')}Сабақты аяқтағанда</div><h2>Сабақ сыйы</h2><ul class="reward-list">
          <li>${ic('diamond')}${tr('10 Сана-коин','10 Сана-коинов','10 Sana-coins')}</li>
          <li>${ic('spark')}Жылқыңа 10 тәжірибе ұпайы</li>${c.id==='people'?`<li>${ic('collection')}Тұлға картасы</li>`:''}</ul></div>
        <div class="aside-block"><div class="eyebrow">${ic('book')}Осы деңгейде</div><h2>Басқа кітаптар</h2>${unit.lessons.filter(other=>other.id!==l.id).map(row).join('')}</div>
      </aside></div></div>`;
    window.SANA_DEEP?.mount(l.id,c.id);
    if(l.id==='aral-from-space')window.TARIH_DISCOVERY.mountAral();
    if(l.id==='silk-road') bindSilkRoad();
    if(el('wardrobe-tabs')){
      const parts=[['Шапан','Ұзын шапанды киімнің сыртынан киген. Атқа мінгенде шапанның етегі желбіреп кетпес үшін белін буған.'],['Белдік','Белдікпен киімнің белін буған. Оған жолға қажет ұсақ-түйекті де іліп алған.'],['Етік','Ұзын қонышты етік салт аттының балтырын жауып тұрған. Далада етікті көбіне былғарыдан тіккен.']];
      const tabs=el('wardrobe-tabs');parts.forEach(([name,desc],i)=>{const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed','false');b.onclick=()=>{[...tabs.children].forEach(x=>x.setAttribute('aria-pressed',String(x===b)));el('garment').textContent=desc;};tabs.append(b);if(i===0)b.click();});
    }
    journey.lessonQuiz(el('quiz'),l,c,context(),award,materials[meta[c.id][2]]);window.SANA_LESSON_REVIEW?.attach(el('quiz'),[['main',l],[l.activity?'activity':'practice',l.activity||l.practice]].map(([which,q])=>({which,q,lesson:l})));
    return window.SANA_FORMATS?.mount({lesson:l,image:c.id==='people'&&l.id==='abylai'?img('hero'):artFor(c,l),stage}); // book, fact cards, topic game
  }
  const stops=[
    ['Чанъань','Керуен жолының шығысындағы астана','Чанъань Хань және Таң әулеттерінің астанасы болған. Жібек секілді бағалы тауар бірнеше саудагердің қолынан өтіп, алыс аймақтарға жеткен.'],
    ['Тянь-Шань','Тауды айналып өтетін тармақтар','Жол тау жотасының солтүстігімен де, оңтүстігімен де өткен. Асулар керуендерді Іле, Шу және Талас аңғарларына алып шыққан.'],
    ['Жетісу','Керуенді қарсы алған қалалар','Жетісуда керуен-сарайлар мен бекеттер жолаушыларға аялдайтын орын ұсынған. Қалаларда көшпелі малшылар мен отырықшы егіншілердің тауарлары тоғысқан.']
  ];
  function silkRoadRoute(){
    return `<section class="silk-explorer"><div class="eyebrow">${ic('map')}Бағыт сызбасы</div><h2>Керуен жолымен</h2>
      <p>Чанъаньнан Жетісуға дейінгі үш тұсты таңдап көр.</p>
      <div class="silk-diagram"><div class="caravan-way" aria-hidden="true"><span class="caravan" id="caravan"><svg viewBox="0 0 64 40"><path d="M5 29c3-3 5-5 6-10 1-5 4-8 7-8 2 0 3 3 5 4 3 0 3-7 7-7 5 0 5 8 8 9 2 1 4 0 6-3l4-9 5-2 5 2-2 3-5 1-3 12c-1 3-4 6-8 6l-1 9h-3l-1-10-7-1-4 10h-3l2-11-5 1-5 9H8l4-11-3-1-3 3z"/></svg></span><i></i><i></i><i></i></div>
      <div class="stop-tabs">${stops.map(([name],i)=>`<button data-stop="${i}" aria-pressed="${i===0}">${name}</button>`).join('')}</div></div>
      <div id="stop-info" aria-live="polite"></div><a class="source" href="https://whc.unesco.org/en/list/1442/" target="_blank" rel="noopener">${ic('external')}ЮНЕСКО · Чанъань — Тянь-Шань дәлізі</a></section>`;
  }
  function bindSilkRoad(){
    const buttons=[...document.querySelectorAll('[data-stop]')];
    const select=i=>{
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      el('caravan').style.left=(i*50)+'%';
      el('stop-info').innerHTML=`<h3>${stops[i][1]}</h3><p>${stops[i][2]}</p>`;
    };
    buttons.forEach((b,i)=>b.onclick=()=>select(i));select(0);
  }
  /* Sana-coins: cards bought in the shop join the collection, below its own panels */
  function boughtCards(){
    const draw=()=>{
      const root=el('rewards-root');if(!root||!window.SANA_SHOP)return;
      root.querySelector('.shop-bought')?.remove();
      const have=new Set(window.SANA_COINS?.view().owned||[]);
      const cards=(window.SANA_SHOP_CATALOG||[]).filter(i=>i.kind==='card'&&have.has(i.id));
      if(cards.length)root.insertAdjacentHTML('beforeend',`<section class="shop-bought" data-i18n-skip><h2>${tr('Сатып алынған карталар','Купленные карточки','Bought cards')}</h2><div class="shop-grid">${cards.map(i=>window.SANA_SHOP.cardHtml(i,context())).join('')}</div></section>`);
    };
    draw();window.addEventListener('sana:coinschange',draw);
    return ()=>window.removeEventListener('sana:coinschange',draw);
  }
  /* a page whose files are still on the way (later.js) */
  function waitPage(){
    header(route()[0]);
    el('main').innerHTML=`<div class="boot" role="status" data-i18n-skip><i></i><p>${tr('Жүктелуде…','Загружается…','Loading…')}</p></div>`;
    window.SANA_I18N?.mount();
    const box=el('main').firstElementChild;
    window.SANA_LATER.load().then(()=>{if(box.isConnected)render();},()=>{
      if(!box.isConnected)return;
      box.innerHTML=`<div><p>${tr('Жүктелмеді. Интернетті тексеріңіз.','Не загрузилось. Проверьте интернет.','Not loaded. Check your connection.')}</p><button type="button" class="btn">${tr('Қайталау','Повторить','Try again')}</button></div>`;
      box.querySelector('button').onclick=()=>waitPage();
    });
  }
  function render(rememberTrack=true){
    dispose();dispose=()=>{};
    const [view,id,stage]=route();let title='Басты бет';
    if(view==='workshop'){location.replace('#shop');return;}
    if(window.SANA_ACCESS&&!window.SANA_ACCESS.allowed(view,id,stage)){
      header(view==='person'?'people':view==='sound'||view==='game'?'practice':view);window.SANA_ACCESS.lockPage(context());
      title=tr('Тіркелгеннен кейін ашылады','Откроется после регистрации','Opens after you register');
      document.title=title+' · SANA History';window.SANA_I18N?.mount();window.scrollTo({top:0,behavior:'instant'});return;
    }
    if(window.SANA_LATER&&!window.SANA_LATER.has(view)){waitPage();return;}
    const c=view==='section'?category(id):cats.find(c=>c.lessons.some(l=>l.id===id));
    if(view==='path'||view==='checkpoint'){
      const track=course.tracks.find(t=>t.id===id)||preferredTrack();
      if(rememberTrack && state.lastTrack!==track.id){state.lastTrack=track.id;save();}
      const unit=track.units.find(u=>u.id===stage)||track.units[course.currentIndex(track,state)];
      header('path');title=unit.name;
      if(view==='checkpoint'){journey.checkpoint(track,unit,context());window.SANA_LESSON_REVIEW?.attach(el('exam-quiz'),unit.lessons.map((l,i)=>{const which=l.activity?'activity':i%2===0?'practice':'main';return {which,q:which==='main'?l:l[which],lesson:l};}),{exam:true});}
      else journey.pathPage(track,unit,context());
    }
    else if(view==='people'){header('people');title=window.TARIH_ATLAS.atlasPage(id,context());}
    else if(view==='person'){header('people');title=window.TARIH_ATLAS.profile(id,context());}
    else if(view==='game'){header('practice');window.TARIH_ATLAS.game(context());title='Тұлғаны таны';}
    else if(view==='sound'){header('practice');dispose=window.TARIH_SOUND.render(context(),id)||(()=>{});title=id==='kui'?'Күйді тап':id==='instruments'?'Аспапты таны':'Дала әуендері';}
    else if(view==='practice'){header('practice');window.TARIH_PRACTICE.render(id,context());title='Жаттығу алаңы';}
    else if(view==='ask'){header('ask');title=window.TARIH_ASK.render(id,context());dispose=window.TARIH_INTERVIEW.dispose;}
    else if(view==='maps'){header('maps');dispose=window.TARIH_MAP_LIBRARY.render(context(),id);title='Тарихи карталар';}
    else if(view==='about'){header('about');window.TARIH_PRACTICE.about(context());title='Жоба және дереккөздер';}
    else if(view==='section'&&c){header(c.id==='people'?'people':'library');library(c,stage);title=c.name;}
    else if(view==='lesson'&&c){const l=c.lessons.find(l=>l.id===id);header(c.id==='people'?'people':'path');dispose=lesson(c,l,stage)||(()=>{});title=l.title;}
    else if(view==='collection'){header(view);el('main').innerHTML='<div class="shell inner" id="rewards-root"></div>';const off=window.renderRewards(el('rewards-root'),state,save,view,id,context());const bought=boughtCards();dispose=()=>{bought();off?.();};title='Жинақ';}
    else if(window.TARIH_PLAY.routes[view]){const def=window.TARIH_PLAY.routes[view];header(['battle','territory','chess','forks'].includes(view)?'games':def.nav||'practice');const r=def.render(id,context())||{};title=r.title||'Ойындар';if(r.dispose)dispose=r.dispose;}
    else{header(view==='home'&&id==='catalog'?'library':'home');home();}
    document.title=(window.SANA_I18N?.ui(title)||title)+' · SANA History';window.SANA_I18N?.mount();window.scrollTo({top:0,behavior:'instant'});
    if(view==='home'&&id==='catalog')requestAnimationFrame(()=>el('catalog')?.scrollIntoView({block:'start',behavior:'instant'}));
  }
  window.addEventListener('hashchange',()=>{render();el('main').focus({preventScroll:true});});
  window.addEventListener('sana:languagechange',()=>{const y=window.scrollY;render(false);window.scrollTo({top:y,behavior:'instant'});});
  window.addEventListener('sana:coinschange',updateUser);
  window.addEventListener('sana:coinswelcomed',()=>{state=readState();state.mats=Object.fromEntries(Object.keys(materials).map(id=>[id,0]));state.crafted={};save();});
  window.addEventListener('sana:authchange',()=>{
    /* a guest's phone already in a live battle stays there: drawing the page again would enter the room twice */
    if(!window.SANA_AUTH?.user&&/^#classbattle\/live\b/.test(location.hash)&&document.querySelector('.cbl-phone')){header('ent');window.SANA_I18N?.mount();return;}
    const y=window.scrollY;render(false);window.scrollTo({top:y,behavior:'instant'});});
  document.querySelector('.skip').onclick=e=>{e.preventDefault();el('main').focus();};
  window.addEventListener('storage',e=>{if(e.key===storeKey){state=readState();if(location.hash.startsWith('#slides/'))updateUser();else render(false);}}); // a show keeps its slide
  render();
})();


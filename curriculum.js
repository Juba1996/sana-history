'use strict';

(() => {
  const categories = window.TARIH_CATEGORIES;
  const category = id => categories.find(item => item.id === id);
  const history = [...window.TARIH_EARLY, ...window.TARIH_LATE, ...window.TARIH_SOURCE_UNITS];
  const historyArt = {
    ancient:'era-ancient', turkic:'era-turkic', medieval:'era-medieval',
    'khanate-era':'era-khanate', imperial:'era-imperial', modern:'era-soviet', republic:'era-modern'
  };

  category('history').summary = 'Тас дәуірінің тұрақтарынан тәуелсіз Қазақстанға дейінгі оқиғаларды тарихи кезеңдер бойынша оқы.';
  category('history').lessons = history.flatMap(unit => unit.lessons);
  for (const section of categories) {
    if (section.id === 'history') continue;
    section.lessons.forEach(lesson => Object.assign(lesson, window.TARIH_ENRICH[lesson.id]));
  }
  category('traditions').lessons.push(...window.TARIH_TRADITIONS_MORE);

  const traditions = category('traditions').lessons;
  const culture = [
    {id:'customs', name:'Қонақжайлық пен отбасы', period:'Үй мен дастарқан', art:'traditions', icon:'traditions',
      intro:'Қонақ күту, бата беру мен тұсау кесу кезінде айтылатын сөз бен жасалатын істің мағынасын таны.', lessons:window.TARIH_TRADITIONS_MORE},
    {id:'celebrations', name:'Мереке мен ғұрып', period:'Қауым өмірі', art:'life', icon:'traditions',
      intro:'Наурыз дастарқаны, беташар мен алғашқы қымыз төңірегінде адамдарды жақындастыратын дәстүрлерді салыстыр.', lessons:traditions.slice(0,3)},
    ...[
      ['life','Көшпелі тұрмыс','Киім мен баспана'], ['music','Дала әуендері','Күй мен айтыс'],
      ['sport','Ұлттық ойындар','Ойын мен сайыс'], ['language','Сөз өнері','Тіл және жазу'],
      ['people','Тарихи тұлғалар','Өмір жолы мен мұрасы'], ['architecture','Сәулет мұрасы','Қала мен ескерткіш']
    ].map(([id,name,period])=>({id:'culture-'+id,name,period,art:id,icon:id,intro:category(id).summary,lessons:category(id).lessons.slice()}))
  ];
  const additions=window.TARIH_SECTION_ADDITIONS;
  for(const [id,lessons] of Object.entries(additions)) category(id).lessons.push(...lessons);
  culture.push(
    {id:'village-voices',name:'Ауыл өмірі мен тілі',period:'Қауым мен сөз',art:'traditions',icon:'language',intro:'Сүйінші сұрау мен ерулік беру дәстүрін таны. Жұмбақ пен туыстық атаулардың қалай қолданылатынын зертте.',lessons:[...additions.traditions,...additions.language]},
    {id:'craft-and-towns',name:'Шебер қолы мен көне қала',period:'Қолөнер мен сәулет',art:'architecture',icon:'architecture',intro:'Сырмақтың жасалуынан кесене мен қалашықтың құрылысына дейін шебер еңбегінің ізін оқы.',lessons:[...additions.life,...additions.architecture]},
    {id:'masters-and-music',name:'Ұстаздар мен өнерпаздар',period:'Тұлғалар мен аспаптар',art:'music',icon:'music',intro:'Ыбырайдың ағартушылық еңбегі мен Динаның күйшілік мұрасын таны. Ұлттық аспаптардың үн шығару тәсілдерін салыстыр.',lessons:[...additions.people,...additions.music]},
    {id:'games-and-skill',name:'Ой мен ептілік сайысы',period:'Ұлттық ойындар',art:'sport',icon:'sport',intro:'Тоғызқұмалақ пен теңге ілуде қандай қабілеттер сыналатынын ойын ережелері арқылы талда.',lessons:additions.sport}
  );
  for(const section of categories){
    for(const lesson of section.lessons){
      const activity=lesson.activity || window.TARIH_ACTIVITY_BANK[lesson.id];
      if(activity) lesson.activity={...activity,lessonId:lesson.id};
    }
  }
  const tracks = [
    {id:'history', name:'Қазақстан тарихы', description:'Ежелгі қоныстардан тәуелсіз елге дейін', icon:'history',art:'era-medieval',
      units:history.map(u=>({...u,art:u.art||historyArt[u.id],icon:'history'}))},
    {id:'culture', name:'Дәстүр мен мәдениет', description:'Халықтың тұрмысы, ғұрпы және өнері',icon:'traditions',art:'traditions',units:culture}
  ];
  const units = tracks.flatMap(track=>track.units);
  const lessonLocation = new Map();
  for (const track of tracks) {
    track.units.forEach((unit,index)=>{
      unit.lessons.forEach(lesson=>lessonLocation.set(lesson.id,{track,unit,index}));
    });
  }
  function currentIndex(track,state) {
    const idx=track.units.findIndex(unit=>!state.passedUnits.includes(unit.id));
    return idx<0 ? track.units.length-1 : idx;
  }
  function unitState(track,unit,state) {
    if(state.passedUnits.includes(unit.id)) return 'passed';
    return track.units.indexOf(unit)===currentIndex(track,state) ? 'current' : 'locked';
  }
  function nextIn(track,state) {
    const unit=track.units[currentIndex(track,state)];
    return unit.lessons.find(lesson=>!state.completed.includes(lesson.id)) || unit.lessons[0];
  }
  function sourcesFor(item) {
    const rows=[item.source,...(item.sources||[]),item.activity?.source,...(item.activity?.sources||[])];
    return rows.filter((row,i)=>row?.url && rows.findIndex(other=>other?.url===row.url)===i);
  }
  window.TARIH_COURSE = {tracks,units,lessonLocation,currentIndex,unitState,nextIn,sourcesFor};
})();


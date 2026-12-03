'use strict';
(() => {
  const sheets = window.TARIH_MAP_SHEETS;
  const byId = new Map(sheets.map(map => [map.id, map]));
  const eras = {
    a:'Ежелгі Қазақстан', m:'Орта ғасырлар', h:'Қазақ хандығы',
    i:'Империя кезеңі', s:'ХХ ғасыр', g:'Тарихи география'
  };
  const kinds = {map:'Карта', diagram:'Сызба мен кесте', task:'Карта тапсырмасы'};
  const fileUrl = filename => `assets/${filename}`;
  const pathFor = (id, small=false) => fileUrl('atlasmap-' + id + (small ? '-s.webp' : '.webp'));
  const pageSize = 18;
  const browse = {query:'',era:'',source:'',page:1};
  const search = window.TARIH_ATLAS.catalogSearch(sheets,map=>[map.id,map.title,eras[map.era],kinds[map.item],map.source,map.note,...(map.also||[])]);

  function matches() {
    return search(browse.query).filter(map => (!browse.era || browse.era === map.era) &&
      (!browse.source || browse.source === map.catalog || (browse.source === 'd' && map.also)));
  }
  function reset() { Object.assign(browse,{query:'',era:'',source:'',page:1}); }
  function selectOptions(entries, chosen, esc) {
    return entries.map(([v,title]) => `<option value="${v}"${chosen===v?' selected':''}>${esc(title)}</option>`).join('');
  }
  function catalog(root, ctx) {
    const {esc, crumbs, ic}=ctx;
    root.innerHTML=`<div class="shell inner mk-shell">${crumbs([['Тарихи карталар']])}
      <header class="mk-head"><div><h1 class="page-title">Тарихи карталар</h1><p>Картадан қазақ жеріндегі мемлекеттерді, көші-қон жолдарын және қалалардың орнын зертте.</p></div>
      <div class="mk-total"><strong>${sheets.length}</strong><span>карта мен сызба</span></div></header>
      <form class="mk-tools" role="search"><label class="mk-find"><span>Іздеу</span><input type="search" placeholder="Мысалы, Жібек жолы" value="${esc(browse.query)}"></label>
      <label><span>Кезең</span><select data-mk-era>${selectOptions([['','Барлық кезең'],...Object.entries(eras)],browse.era,esc)}</select></label>
      <label><span>Жинақ</span><select data-mk-source>${selectOptions([['','Барлық материал'],['f','Жеке суреттер'],['p','«Карта.pdf» беттері'],['d','Word құжаттарындағы суреттер']],browse.source,esc)}</select></label>
      </form><div class="mk-list-head"><p data-mk-count role="status"></p><button class="mk-link" type="button" data-mk-reset>Сүзгіні тазарту</button></div>
      <div class="mk-grid" id="mk-list"></div><nav class="mk-pages" aria-label="Карталар тізімінің беттері"></nav>
      <p class="mk-origin">Қор команда ұсынған «КАРТА.rar» архивінен жиналды. Әр парақтың дереккөзі карта ашылғанда көрсетіледі.</p></div>`;
    const form=root.querySelector('.mk-tools'),input=form.querySelector('input'),era=form.querySelector('[data-mk-era]'),source=form.querySelector('[data-mk-source]');
    const grid=root.querySelector('.mk-grid'),pages=root.querySelector('.mk-pages'),count=root.querySelector('[data-mk-count]'),clear=root.querySelector('[data-mk-reset]');
    function draw() {
      const result=matches(),pageCount=Math.max(1,Math.ceil(result.length/pageSize));
      browse.page=Math.min(browse.page,pageCount);
      const first=(browse.page-1)*pageSize,last=Math.min(first+pageSize,result.length);
      count.textContent=result.length ? `Көрсетілгені: ${first+1}–${last} / ${result.length}` : 'Карта табылмады.';
      clear.hidden=!browse.query&&!browse.era&&!browse.source;
      grid.innerHTML=result.slice(first,last).map((map,index) => `<a class="mk-card" href="#maps/${map.id}"><div class="mk-mini"><img ${index>5?'loading="lazy"':''} decoding="async" src="${pathFor(map.id,true)}" alt=""></div><div class="mk-card-body"><small>${eras[map.era]} · ${kinds[map.item]}</small><h2>${esc(map.title)}</h2></div></a>`).join('') || '<p class="mk-empty">Іздеу сөзін қысқартып көр немесе басқа кезеңді таңда.</p>';
      pages.innerHTML=pageCount<2?'':`<button type="button" data-page="${browse.page-1}" ${browse.page===1?'disabled':''}>Алдыңғы бет</button><span>${browse.page} / ${pageCount}</span><button type="button" data-page="${browse.page+1}" ${browse.page===pageCount?'disabled':''}>Келесі бет</button>`;
    }
    function filter() { Object.assign(browse,{query:input.value,era:era.value,source:source.value,page:1}); draw(); }
    form.onsubmit=e=>{ e.preventDefault(); filter(); };
    input.oninput=filter; era.onchange=filter; source.onchange=filter;
    clear.onclick=()=>{reset();input.value=era.value=source.value='';draw();input.focus();};
    pages.onclick=e=>{
      const button=e.target.closest('button[data-page]');
      if(!button||button.disabled) return;
      browse.page=Number(button.dataset.page);draw();
      const first=grid.querySelector('a');
      if(first) first.focus({preventScroll:true});
      grid.scrollIntoView({block:'start'});
    };
    draw();
  }
  // Sheet numbers are stable archive identifiers. Each group shares one reading
  // question and a reference to an existing lesson, biography or companion sheet.
  const guides = [
    [[1,3,25,26,62,129],'lesson/khanate','Шу мен Талас бойындағы бастапқы қоныстарды хандық кейін кеңейген аумақтан ажырат.','Отдели первые поселения у Чу и Таласа от земель, вошедших в ханство позднее.','Distinguish the first settlements along the Chu and Talas from lands incorporated later.'],
    [[2,15,30,59,61],'lesson/ak-orda','Мемлекет атауларын өзендермен және қалалармен салыстыр. Бір өңірдің билеушісі уақыт өте өзгерген.','Сопоставь названия государств с реками и городами. Одной областью в разные периоды могли править разные династии.','Match the states to their rivers and cities. The same region could come under different dynasties over time.'],
    [[4,23,67,131],'lesson/dzungar-diplomacy','Жорықтың бағытын оның басталған және аяқталған жері арқылы оқы. Шабуыл мен кейінгі келіссөздерді бөлек қарастыр.','Проследи поход от исходной точки до его цели. Различай военные события и последовавшие переговоры.','Trace a campaign from its starting point to its destination. Distinguish the military events from the negotiations that followed.'],
    [[5,6,32,72],'lesson/imperial-charters','1822 және 1824 жылдардағы жарғыларды салыстыр. Орта жүз бен Кіші жүздің басқаруы қалай өзгерді?','Сравни уставы 1822 и 1824 годов. Как изменилось управление Средним и Младшим жузами?','Compare the charters of 1822 and 1824. How did government change in the Middle and Junior Zhuzes?'],
    [[7,52,110,125],'lesson/silk-road','Қаланы жеке нүкте ретінде ғана емес, келесі базарға, асуға немесе өзен өткеліне жалғайтын бағытпен бірге қара.','Рассмотри город вместе с дорогами к соседнему рынку, перевалу или переправе.','Follow a city’s connections to the next market, mountain pass or river crossing.'],
    [[8,9,10,49,123],'lesson/karakhan-cities','Қарахан иеліктерін қалаларымен бірге оқы. Шекараның өзгеруі қаланың сауда байланыстары бірден үзілді дегенді білдірмейді.','Сопоставь владения Караханидов с городами. Смена границы сама по себе ещё не говорит о разрыве торговых связей.','Read the Karakhanid territories alongside their cities. A shifting frontier alone does not establish that trade ties were broken.'],
    [[11,48,51,107,121,122],'lesson/oghuz-kimak','Сырдария мен Ертісті бағдар етіп, далалық бірлестіктердің орналасуын және көршілерін салыстыр.','Найди Сырдарью и Иртыш. Возьми реки за ориентиры при сравнении степных объединений и их соседей.','Locate the Syr Darya and Irtysh. Use them as landmarks for comparing the steppe confederations and their neighbours.'],
    [[12,14,31,53,54,56,111,126],'lesson/mongol-ulus','Жорықтардың бағыты мен кейінгі ұлыстардың аумағын ажырат. Екеуі екі түрлі кезеңге қатысты.','Различай направления походов и территорию возникших затем улусов. Они относятся к разным этапам.','Distinguish the direction of the campaigns from the territories of the uluses that followed. They represent different stages.'],
    [[13,16,21,45,46,112,118],'lesson/first-khaganate','Алғашқы Түрік қағанатын кейінгі Батыс және Шығыс қағанаттарымен салыстыр. Датаны тексер.','Сравни Первый Тюркский каганат с более поздними Западным и Восточным каганатами. Проверь дату листа.','Compare the First Turkic Khaganate with the later Western and Eastern khaganates. Check the date of the sheet.'],
    [[17,19],'maps/m028','Өңір атауларын тайпалар мен мемлекеттердің атауларынан ажырат. Табиғи шекара мен саяси шекара әрдайым сәйкес келе бермейді.','Отдели названия областей от названий племён и государств. Природные и политические границы могут проходить по-разному.','Distinguish regions from peoples and states. A geographical boundary need not coincide with a political one.'],
    [[18],'maps/m019','2020 жылғы этностық картаны сол жылдың дерегі ретінде оқы. Қазіргі топтардың таралуын көне дәуірге тікелей көшіруге болмайды.','Этническая карта относится к 2020 году. По современному расселению нельзя напрямую восстановить состав населения древности.','Read this ethnic map as a snapshot of 2020. Modern settlement patterns cannot directly establish the population of an ancient region.'],
    [[20,57,58,127],'lesson/golden-horde','Еділ мен Сыр бойындағы қалаларға назар аудар. Қалалар ұлыстың саудасы мен саяси билігін қалай байланыстырды?','Обрати внимание на города Волги и Сырдарьи. Как они связывали торговлю с политической властью в улусе?','Look for cities on the Volga and Syr Darya. How did they connect trade with the political power of the ulus?'],
    [[22,77,136],'lesson/imperial-charters','Облыс, губерния және округ атауларын кезеңіне сай оқы. Бұлар империялық басқару бірліктері.','Уточни дату и различай область, губернию и округ. Это единицы имперского управления.','Check the period and distinguish an oblast, a governorate and a district. These were units of imperial administration.'],
    [[24,27,29,109],'lesson/steppe-law','Жүз, ру және хандық атауларын шатастырма. Шежірелік сызба туыстық байланысты, аумақтық карта орналасуды көрсетеді.','Различай жуз, род и ханство. Родословная схема передаёт связи между группами, а территориальная карта — их размещение.','Distinguish a zhuz, a clan and a khanate. A genealogical chart shows relationships between groups, while a territorial map shows locations.'],
    [[28,43,108,116],'lesson/usun-kangju','Жетісу мен Сырдария бойын салыстыр. Өзен аңғарлары қоныстарды анықтауға көмектеседі.','Сравни Жетысу и долину Сырдарьи. Речные долины помогают различить области расселения.','Compare Zhetysu with the Syr Darya valley. River valleys help identify different areas of settlement.'],
    [[33,41,103,115],'lesson/saka-issyk','Тайпа атауын археологиялық ескерткішпен салыстыр. Қорған — белгілі бір жерде зерттелген заттай дерек.','Сопоставь название племени с памятником. Курган даёт вещественные свидетельства из конкретного места.','Compare the tribal names with archaeological sites. A burial mound provides material evidence from one specific location.'],
    [[34,39,113,114],'lesson/stone-botai','Тұрақ пен құралдың қай жерде табылғанын салыстыр. Әртүрлі белгі әртүрлі уақыттағы ескерткішке қатысты болуы мүмкін.','Сопоставь стоянки с местами находок орудий. Отдельные знаки могут относиться к разным периодам.','Compare settlement sites with tool findspots. Individual markers may refer to different periods.'],
    [[35,36,37,44,117],'person/attila','Жылдар мен бағыттарды бірге оқы. Еуразиядағы ерте қоныстар мен Еуропадағы V ғасыр оқиғаларын бір мезгіл деп қабылдама.','Сопоставь даты и направления. Древние поселения Евразии и события V века в Европе относятся к разному времени.','Read dates together with directions. Earlier settlements in Eurasia and fifth-century events in Europe belong to different periods.'],
    [[38,87,98,138],'maps/m022','Кеңестік әкімшілік атауларды алдыңғы кезеңнің губернияларымен салыстыр. Парақтағы жылды басқа жылдардан бөлек қарастыр.','Сопоставь советские административные названия с губерниями предшествующего периода. Привязывай каждую границу к указанному году.','Compare the Soviet administrative names with the governorates of the previous period. Read every boundary in the context of the year shown.'],
    [[40],'lesson/bronze-steppe','Қоныс және қорым белгілерін бөлек оқы. Тұрғын үйдің ізі мен жерлеу кешені әртүрлі сұрақтарға жауап береді.','Различай поселения и могильники. Остатки жилища и погребальный комплекс отвечают на разные вопросы.','Distinguish settlements from burial grounds. House remains and graves answer different questions.'],
    [[42],'person/tomiris','Картадағы кеңістікті жазба әңгімемен салыстыр. Томирис туралы мәліметтің қай автордан жеткеніне назар аудар.','Сопоставь пространство карты с письменным рассказом. Обрати внимание, какой автор передал историю Томирис.','Compare the map’s geography with the written account. Notice which writer transmitted the story of Tomyris.'],
    [[47,119,120],'lesson/zhetysu-khaganates','Жетісудағы қалалар мен тау жолдарын салыстыр. Қағанаттың атауы өзгергенде географиялық бағдарлар сақталады.','Найди города и горные пути Жетысу. При смене каганатов географические ориентиры сохранялись.','Compare the towns and mountain routes of Zhetysu. Geographical landmarks remained as the khaganates changed.'],
    [[50,104,105,128],'maps/m051','Көрші иеліктерді бір уақыт кесіндісі бойынша салыстыр. Басқа парақпен салыстырмас бұрын оның ғасырын тексер.','Сравни соседние владения в один и тот же период. Перед сравнением с другим листом проверь век.','Compare neighbouring territories at the same point in time. Check the century before comparing a second sheet.'],
    [[55],'lesson/mongol-ulus','Отырардың қорғаныс сызбасын қала мен өзеннің орналасуынан бастап оқы. Екі сызба бір оқиғаның қандай жақтарын көрсетеді?','Начни со взаимного расположения города и реки. Какие стороны обороны Отрара показывают две схемы?','Start with the relative positions of Otrar and the river. Which aspects of the city’s defence do the two diagrams show?'],
    [[60],'lesson/yasawi','Әмір Темірдің жорықтарының географиясын Ясыдағы құрылысымен салыстыр. Кесене билеушінің өңірмен байланысының басқа дерегін береді.','Сопоставь географию походов Тимура с его строительством в Ясы. Мавзолей служит другим свидетельством связи правителя с регионом.','Compare Timur’s campaigns with his building project at Yasi. The mausoleum offers a different kind of evidence of his involvement in the region.'],
    [[63,64,65,106],'lesson/steppe-cities','Хандықтың әр ғасырдағы аумағын Сыр бойындағы қалалармен салыстыр. Қалаларды бақылау сауда мен билікке әсер етті.','Сопоставь территорию ханства в разные века с городами Сырдарьи. Контроль над городами имел торговое и политическое значение.','Compare the khanate’s territory in successive centuries with the cities on the Syr Darya. Control of these cities mattered for trade and political authority.'],
    [[66,130],'person/zhangir','Орбұлақ шайқасының орнын 1643 жылмен байланыстыр. Жәңгір хан мен Жалаңтөс баһадүрдің рөлін өмірбаяннан салыстыр.','Соотнеси место Орбулакской битвы с 1643 годом. Сверь по биографии роли Жангир-хана и Жалантос-бахадура.','Locate the Battle of Orbulak and connect it with 1643. Compare the roles of Zhangir Khan and Zhalantos Bahadur in the biography.'],
    [[68],'maps/m067','Бір шайқастың сызбасын жалпы соғыс картасымен салыстыр. Шайқастың орны мен тұтас жорықтың бағыты екі түрлі ауқым береді.','Сравни схему одного сражения с общей картой войны. Место боя и направление всей кампании дают разные масштабы.','Compare the battle diagram with a map of the wider war. The battlefield and the whole campaign operate at different scales.'],
    [[69,132],'lesson/abylai','Хандықтың көршілерін анықта. Абылайдың елшіліктері картадағы шекараларды дипломатиялық қатынастармен байланыстырады.','Определи соседей ханства. Посольства Абылая помогают связать политические границы с дипломатическими отношениями.','Identify the khanate’s neighbours. Abylai’s embassies help connect political boundaries to diplomatic relations.'],
    [[70,79],'lesson/yurt','Шаруашылықты маусымдық қозғалыспен бірге қарастыр. Киіз үйді жинап көшіру мүмкіндігі туралы сабақпен салыстыр.','Рассмотри хозяйство с учётом сезонных перемещений. Сопоставь карту с уроком о переносном жилище.','Consider economic life alongside seasonal movement. Compare the sheet with the lesson on transporting and reassembling a yurt.'],
    [[71,102],'person/syrym','Көтерілістің датасын, жетекшісін және өңірін жеке анықта. Кіші жүздегі әр қозғалыстың өз себептері мен уақыты болды.','Определи дату, руководителя и район выступления. У движений в Младшем жузе были разные причины и хронология.','Identify the date, leadership and location of each uprising. Movements in the Junior Zhuz had distinct causes and chronologies.'],
    [[73,133],'person/isatay','Ішкі Орданың географиясын Исатай мен Махамбет қозғалысы өткен өңірмен салыстыр. Орданың құрылуы мен көтеріліс даталарын ажырат.','Сравни географию Внутренней Орды с районом движения Исатая и Махамбета. Различай образование Орды и последующее восстание.','Compare the Inner Horde’s geography with the area of Isatay and Makhambet’s movement. Distinguish the founding of the Horde from the later uprising.'],
    [[74,75,134,135],'lesson/kenesary-movement','Қозғалыстың аумағын бекіністер мен жер пайдалану мәселесі арқылы қарастыр. Кенесары туралы сабақ осы байланыстарды түсіндіреді.','Рассмотри район движения вместе с линиями укреплений и вопросом пользования землёй. Урок о Кенесары объясняет их связь.','Read the movement’s geography alongside the forts and the question of land use. The lesson on Kenesary explains how these were connected.'],
    [[76,78],'person/dosan','Өңір мен датаны салыстыр. XIX ғасырдың ортасындағы және 1870 жылғы Маңғыстаудағы көтерілістерді бір оқиғаға біріктірме.','Сравни регион и дату. Различай выступления середины XIX века и восстание 1870 года на Мангистау.','Compare the region and date. Distinguish the mid-century uprisings from the 1870 uprising in Mangystau.'],
    [[80],'person/altynsarin','Мәдени дамуды нақты мекемемен байланыстыр. Торғайда мектеп ашу ағартушылықтың бір мысалын береді.','Свяжи культурное развитие с конкретным учреждением. Школа в Тургае даёт пример просветительской работы.','Connect cultural development to a specific institution. The school in Turgai offers an example of educational activity.'],
    [[81],'lesson/karkaraly-petition','Оқиғалардың орнын Қоянды жәрмеңкесімен салыстыр. Петициядағы талаптар картаны жазба дерекпен толықтырады.','Сопоставь места событий с Кояндинской ярмаркой. Требования петиции дополняют карту письменным свидетельством.','Compare the locations of the events with the Koyandy fair. The petition’s demands add written testimony to the geographical account.'],
    [[82],'lesson/revolt-1916','1916 жылғы жарлық пен оған өңірлерде берілген жауаптарды ажырат. Қай жерде не болғанын мерзімімен бірге оқы.','Различай указ 1916 года и отклик на него в отдельных регионах. Уточняй место и время каждого события.','Distinguish the decree of 1916 from responses in different regions. Read each location alongside the date of its events.'],
    [[83,84,85,86,137],'lesson/alash-autonomy','1917 жылғы саяси өзгерістерді кейінгі азамат соғысынан ажырат. Алаш туралы сабақ сол дәуірдегі саяси жобалардың бірін сипаттайды.','Различай политические перемены 1917 года и последующую гражданскую войну. Урок об Алаш знакомит с одним из политических проектов эпохи.','Distinguish the political changes of 1917 from the later civil war. The lesson on Alash describes one political project of that era.'],
    [[88,99,139],'person/satbayev','Кен орны мен өндіріс орталығын ажырат. Жезқазған мысын зерттеу туралы өмірбаян геология мен өнеркәсіптің байланысын ашады.','Различай месторождение и промышленный центр. Биография исследователя Жезказганской меди показывает связь геологии и производства.','Distinguish mineral deposits from industrial centres. The biography of the geologist who studied Zhezkazgan copper connects geology with industry.'],
    [[89],'lesson/akmol-archive','Қуғын-сүргін географиясын жеке отбасының құжаттарымен салыстыр. Карта орынды көрсетсе, мұрағат құжаты адамның тәжірибесін ашады.','Сравни географию репрессий с документами одной семьи. Карта указывает место, а архивный источник раскрывает личный опыт.','Compare the geography of repression with a family archive. The map locates a place, while documents reveal individual experience.'],
    [[90],'lesson/wartime-homefront','Майдан мен тылдың географиясын салыстыр. Кәсіпорындар мен адамдардың орын ауыстыруы Қазақстанды соғыс майданымен байланыстырды.','Сравни географию фронта и тыла. Перемещение людей и предприятий связывало Казахстан с фронтом.','Compare the geography of the front and the home front. Movements of people and enterprises linked Kazakhstan with the battlefield.'],
    [[91,141],'lesson/virgin-lands','Тың игерілген аумақты сол кезеңнің басқа экономикалық өзгерістерінен ажырат. Жерді пайдаланудың қысқа және ұзақ мерзімді салдарын салыстыр.','Отдели районы освоения целины от других экономических изменений периода. Сравни краткосрочные и долгосрочные последствия распашки.','Distinguish the Virgin Lands campaign from other economic changes of the period. Compare the short- and long-term effects of ploughing grassland.'],
    [[92,96,97],'lesson/jeltoqsan','1986 жылғы Желтоқсан оқиғасының орнын, датасын және куәліктерін салыстыр. Жалпы кезең мен жеке оқиғаның ауқымын ажырат.','Сопоставь места, даты и свидетельства о Желтоксане 1986 года. Различай целый период и отдельное событие.','Compare locations, dates and testimony concerning Jeltoqsan in 1986. Distinguish a whole period from a single event.'],
    [[93,94],'maps/m099','Өндіріс салаларын шартты белгілер арқылы салыстыр. Отын өндіру, шикізатты өңдеу және дайын өнім шығару әртүрлі қызметтер.','Сопоставь отрасли по условным обозначениям. Добыча топлива, переработка сырья и производство готовых товаров — разные виды деятельности.','Compare industrial sectors using the map key. Fuel extraction, processing raw materials and making finished goods are distinct activities.'],
    [[95],'person/tynyshpaev','Теміржол желісін оның тораптары арқылы оқы. Түрксіб инженері Мұхамеджан Тынышпаевтың өмірбаяны жол салу ісіне мысал береді.','Проследи железную дорогу по её узлам. Биография инженера Турксиба Мухамеджана Тынышпаева даёт пример строительства магистрали.','Trace railway lines through their junctions. The biography of Turksib engineer Mukhamedzhan Tynyshpayev gives an example of railway construction.'],
    [[100,140],'lesson/famine-repression','Ұжымдастыру аумағын ауыл отбасының шаруашылығына тиген салдармен байланыстыр. Карта мен жеке куәлік әртүрлі дерек береді.','Свяжи географию коллективизации с её последствиями для сельских семей. Карта и личное свидетельство дают разные виды сведений.','Connect the geography of collectivisation with its impact on rural families. A map and a personal account provide different kinds of evidence.'],
    [[101],'lesson/imperial-charters','Империяға қосылу кезеңдерін кейінгі әкімшілік реформалардан ажырат. Оқиғалардың датасын ретімен салыстыр.','Различай этапы вхождения в империю и последующие административные реформы. Расположи даты событий по порядку.','Distinguish the stages of incorporation into the empire from subsequent administrative reforms. Compare their dates in sequence.'],
    [[124],'lesson/yasawi','Ескерткішті орналасқан қаласымен және салынған кезеңімен сәйкестендір. Ясауи кесенесі — Түркістандағы бір мысал.','Соотнеси памятник с городом и временем постройки. Мавзолей Ясави в Туркестане даёт один конкретный пример.','Match a monument to its city and construction period. The Yasawi mausoleum in Turkistan offers one specific example.']
  ];
  const guideById = new Map(guides.flatMap(([numbers,...entry]) => numbers.map(number => ['m'+String(number).padStart(3,'0'),entry])));

  function readingGuide(map,esc) {
    const entry=guideById.get(map.id);
    if(!entry)return '';
    const [route,...prompt]=entry, [kind,id]=route.split('/');
    const i18n=window.SANA_I18N;
    const pick=(...forms)=>i18n?.pick(...forms)??forms[0];
    const ui=value=>i18n?.ui(value)??value;
    let title;
    if(kind==='maps')title=byId.get(id)?.title;
    else if(kind==='person')title=window.TARIH_ATLAS.people?.find(person=>person.id===id)?.name;
    else title=window.TARIH_CATEGORIES?.flatMap(section=>section.lessons).find(lesson=>lesson.id===id)?.title;
    const label=kind==='maps'?pick('Салыстыру картасы','Карта для сравнения','Compare maps'):kind==='person'?pick('Тұлғаның өмірбаяны','Биография','Biography'):pick('Қатысты сабақ','Урок по теме','Related lesson');
    const original=pick('Каталогтағы түпнұсқа атау','Исходное название в каталоге','Original catalogue title');
    return `<section class="mk-note" aria-labelledby="mk-reading-title" data-i18n-skip>
      <h2 id="mk-reading-title">${pick('Картаны қалай оқимыз?','Как читать этот лист','Reading this sheet')}</h2>
      <p>${esc(pick(...prompt))}</p>
      ${title?`<p><a class="mk-link" href="#${route}">${label} · ${esc(ui(title))}</a></p>`:''}
      <details><summary>${original}</summary><p lang="kk">${esc(map.title)}</p>${map.note?`<p lang="kk">${esc(map.note)}</p>`:''}</details>
    </section>`;
  }
  function viewer(root,map,ctx) {
    const {esc,crumbs}=ctx;
    let available=matches();
    if(!available.some(m=>m.id===map.id)) available=sheets;
    const index=available.indexOf(map);
    if(available!==sheets || !browse.query&&!browse.era&&!browse.source) browse.page=Math.floor(index/pageSize)+1;
    const adjacent=(offset,label)=>{
      const entry=available[index+offset];
      return entry?`<a href="#maps/${entry.id}" class="mk-navbtn">${label}</a>`:`<span aria-disabled="true" class="mk-navbtn">${label}</span>`;
    };
    const src=map.catalog==='p' ? map.source+' · Intellectual_ik. Түпнұсқа атаулары орыс тілінде.' : map.source;
    root.innerHTML=`<div class="shell inner mk-shell mk-view">${crumbs([['Тарихи карталар','#maps'],[map.title]])}
      <p class="mk-kicker">${eras[map.era]} · ${kinds[map.item]}</p><h1 class="page-title">${esc(map.title)}</h1>
      ${map.note?`<p class="mk-note">${esc(map.note)}</p>`:''}
      <div class="mk-view-nav"><a class="mk-back" href="#maps">Карталар тізімі</a><div>${adjacent(-1,'Алдыңғы карта')}<span class="mk-pos">${index+1} / ${available.length}</span>${adjacent(1,'Келесі карта')}</div></div>
      <section class="mk-paper" aria-label="Картаны оқу"><div class="mk-zoom"><span>Масштаб</span><button type="button" data-zoom="-1" aria-label="Кішірейту">−</button><output>100%</output><button type="button" data-zoom="1" aria-label="Үлкейту">+</button><button type="button" class="mk-fit" data-fit>Бетке сыйдыру</button></div>
      <div class="mk-viewport" tabindex="0" aria-label="Карта. Үлкейткенде жебе пернелерімен немесе саусақпен жылжытуға болады."><img alt="${esc(map.title)}" src="${pathFor(map.id)}" width="${map.w}" height="${map.h}" draggable="false"></div></section>
      ${readingGuide(map,esc)}
      <p class="mk-origin"><strong>Дереккөз</strong> · ${esc(src)}${map.also?`<br>Осы бейне сақталған басқа құжаттар: ${esc(map.also.join(' · '))}.`:''}</p></div>`;
    const box=root.querySelector('.mk-viewport'),img=box.querySelector('img'),out=root.querySelector('output');
    const minus=root.querySelector('[data-zoom="-1"]'),plus=root.querySelector('[data-zoom="1"]'),fit=root.querySelector('[data-fit]');
    const zooms=[1,1.5,2,3,4];
    let step=0,pointer=null;
    function layout(newStep=step) {
      const prevW=img.clientWidth,prevH=img.clientHeight,viewW=box.clientWidth,viewH=box.clientHeight;
      const x=prevW ? (box.scrollLeft+viewW/2)/prevW : .5, y=prevH ? (box.scrollTop+viewH/2)/prevH : .5;
      step=Math.max(0,Math.min(zooms.length-1,newStep));
      const base=Math.min(viewW,viewH*map.w/map.h);
      img.style.width=Math.round(base*zooms[step])+'px';
      box.classList.toggle('mk-enlarged',step>0);
      box.scrollLeft=step?Math.max(0,x*img.clientWidth-viewW/2):0;
      box.scrollTop=step?Math.max(0,y*img.clientHeight-viewH/2):0;
      out.textContent=Math.round(zooms[step]*100)+'%';minus.disabled=fit.disabled=step===0;plus.disabled=step===zooms.length-1;
    }
    minus.onclick=()=>layout(step-1);plus.onclick=()=>layout(step+1);fit.onclick=()=>layout(0);
    box.onpointerdown=e=>{if(step&&e.pointerType==='mouse'&&e.button===0){pointer={id:e.pointerId,x:e.clientX,y:e.clientY,left:box.scrollLeft,top:box.scrollTop};box.setPointerCapture(e.pointerId);}};
    box.onpointermove=e=>{if(pointer&&pointer.id===e.pointerId){box.scrollLeft=pointer.left+pointer.x-e.clientX;box.scrollTop=pointer.top+pointer.y-e.clientY;}};
    box.onlostpointercapture=box.onpointerup=box.onpointercancel=()=>{pointer=null;};
    layout();
    const observer=new ResizeObserver(()=>layout());observer.observe(box);
    return ()=>observer.disconnect();
  }
  function render(ctx,id) {
    const root=document.getElementById('main'),map=byId.get(id);
    if(map) return viewer(root,map,ctx);
    catalog(root,ctx); return ()=>{};
  }
  window.TARIH_MAP_LIBRARY={render,search};
})();

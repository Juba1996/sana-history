'use strict';

/* «3D әлемдер» — тарихи қалалардың интерактивті 3D реконструкциялары.
   #worlds бетін тіркейді (басты мәзірдегі жеке бөлім) және басты бетке баннер қосады.
   Әр қала world3d/ қалтасындағы жеке бетте ашылады (Three.js тек сол жерде жүктеледі).
   Мәтіндер қазақша жазылған; орысша және ағылшынша аудармасы locales/worlds.js файлында —
   сайттың тіл ауыстырғышы (i18n.js) оларды автоматты түрде ауыстырады. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const CITIES = [
    {id: 'otrar', name: 'Отырар', era: '1219 жыл · моңғол қоршауының қарсаңы', href: 'world3d/otrar.html', art: 'era-medieval', store: 'sana-3d-otrar-v1', total: 12, years: '1219 · 1220 · ',
      text: 'Жібек жолындағы сауда қаласы, әл-Фарабидің отаны. Төбедегі шахристан, Қайыр ханның цитаделі, мешіт пен кітапхана, Арыстан баб кесенесі және моңғол қосы.'},
    {id: 'turkestan', name: 'Түркістан', era: 'XVI ғ. соңы — XVII ғ. басы', href: 'world3d/turkestan.html', art: 'architecture', store: 'sana-3d-turkestan-v1', total: 14, years: '1166 · 1600 · ',
      text: 'Қазақ хандығының астанасы. Қожа Ахмет Ясауи кесенесі, цитадель, шығыс базары, керуен-сарай, қолөнершілер мәхәлләсі мен егістіктер.'},
    {id: 'sauran', name: 'Сауран', era: 'XVI ғасыр · Қазақ хандығы', href: 'world3d/sauran.html', art: 'era-khanate', store: 'sana-3d-sauran-v1', total: 10, fresh: true, years: 'XVI · ',
      text: 'Қос қабырғалы бекініс-қала. Медреселер тұрған орталық алаң, жұма мешіті, базар, кәріз құдықтарының тізбегі және қала іргесіндегі ауыл.'}
  ];
  /* 3D museums and 360° tours made by others: they open on their own sites, in a new tab
     (most of them refuse to be embedded). The list was collected by the team. */
  const MUSEUM_GROUPS = [
    {title: 'Қазақстан музейлері', icon: 'architecture', items: [
      ['Қожа Ахмет Ясауи кесенесі', 'Түркістан', 'https://qazaqstan3d.kz/ru/place/view?id=169', 'world3d/turkestan.html'],
      ['Қазақстан Республикасының Орталық мемлекеттік музейі', 'Алматы', 'http://www.csmrk.kz/index.php/mnu-exposition/mnu-virtual-obzor'],
      ['Тұңғыш Президент кітапханасы', 'Астана', 'https://elbasylibrary.gov.kz/3dtour/1/index.html?tour_language=mySecondLang'],
      ['«АЛЖИР» мемориалдық-музей кешені', 'Ақмол ауылы, Астана маңы', 'https://museum-alzhir.kz/vtour/tour.html'],
      ['ҚАРЛАГ: саяси қуғын-сүргін құрбандарын еске алу музейі', 'Долинка, Қарағанды облысы', 'https://3d-maps.kz/kz_place_204-muzey-pamyati-zhertv-politicheskikh-repressiy-p-dolinka'],
      ['Абай музейі, Жидебай', 'Абай облысы', 'https://my.treedis.com/tour/abai'],
      ['Ахмет Байтұрсынұлы мен Міржақып Дулатұлы музейі', 'Қазақстан', 'https://3d-maps.kz/ru_place_395-muzey-imeni-akhmeta-baytursynova-i-mirzhakypa-dulatova'],
      ['Жамбыл Жабаев музейі', 'Алматы облысы', 'https://mir3d.kz/muzej-zhambyla/'],
      ['Алматы қаласының музейі', 'Алматы', 'https://almatymuseum.kz/3d-almaty/'],
      ['Ықылас атындағы халық музыкалық аспаптар музейі', 'Алматы', 'https://almatymuseum.kz/3d-yhlasa/'],
      ['Дәстүрлі музыканың мультимедиялық орталығы', 'Алматы', 'https://almatymuseum.kz/3d-multi/'],
      ['Райымбек батыр музейі', 'Алматы', 'https://almatymuseum.kz/3d-rayimbek/'],
      ['Д. Қонаев музейі', 'Алматы', 'https://almatymuseum.kz/3d-kunaeva/'],
      ['С. Мұқановтың әдеби-мемориалдық музейі', 'Алматы', 'https://almatymuseum.kz/3d-mukanov/'],
      ['Ғ. Мүсіреповтің әдеби-мемориалдық музейі', 'Алматы', 'https://almatymuseum.kz/3d-musirepov/'],
      ['Н. Тілендиевтің мемориалдық пәтері', 'Алматы', 'https://almatymuseum.kz/3d-tlendieva/']
    ]},
    {title: 'Қазақстан қалалары мен өңірлері — 360°', icon: 'map', items: [
      ['Орал 360°', 'Батыс Қазақстан облысы', 'https://uralsk360.com/'],
      ['Жетісу 360°', 'Жетісу облысы', 'https://jetisy360.kz/'],
      ['Семей: театрлар мен мәдени орындар', 'Абай облысы', 'http://3dsemey.kz/catalog/teatry?lang=kz'],
      ['Маңғыстаудың мәдени орындары', 'Маңғыстау облысы', 'https://mangystau.inmap.kz/kz/panorams']
    ]},
    {title: 'Әлем музейлері', icon: 'compass', items: [
      ['Эрмитаж', 'Санкт-Петербург, Ресей', 'https://hermitagemuseum.org/wps/portal/hermitage/!ut/p/z1/04_Sj9CPykssy0xPLMnMz0vMAfIjo8zi_R0dzQyNnQ28_D29zQ0c_UNMPfz9w5yNnE30wwkpiAJKG-AAjgZA_VGElBTkRhikOyoqAgDOvDDP/dz/d5/L2dBISEvZ0FBIS9nQSEh/?lng=ru'],
      ['Мачу-Пикчу музейі (Каса-Конча)', 'Куско, Перу', 'https://artsandculture.google.com/streetview/museo-machupicchu-casa-concha/fwHwKC2e4aYzQA'],
      ['Ғарышкерлік мемориалдық музейі', 'Мәскеу, Ресей', 'https://artsandculture.google.com/streetview/memorial-museum-of-cosmonautics/BgGJTOeH7UXVLQ?sv_lng=37.6398489673511&sv_lat=55.82274925707117&sv_h=63.216393168252466&sv_p=-18.485454989366957&sv_pid=38cTm6A7M-cAAAQfCUkQ2Q&sv_z=1.940309428074566'],
      ['Люксембург сарайы — Франция Сенаты', 'Париж, Франция', 'https://artsandculture.google.com/streetview/le-palais-du-luxembourg-si%C3%A8ge-du-s%C3%A9nat/OAHWxiPKlE8UQA?sv_lng=2.33696721091934&sv_lat=48.84839927663298&sv_h=95.95443538478204&sv_p=-5.071336187544638&sv_pid=tuqN3Uff7CnmlZVzmBS8gQ&sv_z=1.830408299943227'],
      ['Жаңа Оңтүстік Уэльс өнер галереясы', 'Сидней, Австралия', 'https://artsandculture.google.com/streetview/art-gallery-of-new-south-wales-ground-level/QwEgQX3WufHNgQ?sv_lng=151.2170372661839&sv_lat=-33.86881346747855&sv_h=143.6723229129547&sv_p=3.0171830792946963&sv_pid=f1kZTy7Kbz5vwYP5zkv3rQ&sv_z=2'],
      ['Әл-Харам мешіті, Мекке', 'Мекке, Сауд Арабиясы', 'http://www.360tr.net/saudi-arabia/mecca-kaabe-al-masjid/']
    ]}
  ];
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  function museums({ic, esc}) {
    const n = MUSEUM_GROUPS.reduce((a, g) => a + g.items.length, 0);
    return `<section class="w3-mhead"><div class="eyebrow">${ic('architecture')} <span>Виртуалды турлар</span></div>
        <h1>3D музейлер</h1>
        <p>Қазақстан мен әлемнің музейлерін үйден шықпай виртуалды турмен аралап шық. Турлар музейлердің өз сайттарында жаңа бетте ашылады.</p>
        <span class="w3-count"><b>${n}</b> <span>тур</span></span></section>
      ${MUSEUM_GROUPS.map((g, gi) => `<section class="w3-mgroup g${gi}"><h2>${ic(g.icon)} <span>${esc(g.title)}</span> <small>${g.items.length}</small></h2>
        <div class="w3-mgrid">${g.items.map(([name, place, url, ours]) => `<div class="w3-mcard">
          <a class="w3-mlink" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span class="w3-mico">${ic(g.icon)}</span>
            <span class="w3-mcopy"><strong>${esc(name)}</strong><span class="w3-mplace">${esc(place)}</span><span class="w3-mhost">${esc(host(url))}</span></span>
            <span class="w3-mgo"><span>Турды ашу</span> ↗</span></a>
          ${ours ? `<a class="w3-mours" href="${ours}">${ic('compass')} <span>Біздің 3D Түркістанда да бар</span></a>` : ''}</div>`).join('')}</div></section>`).join('')}
      <p class="w3-disc">${ic('book')} <span>Бұл турларды музейлер мен басқа ұйымдар жасаған, олар өз сайттарында ашылады. SANA History олардың мазмұнына жауап бермейді. Кейбір сайттар телефонда баяу ашылуы мүмкін.</span></p>`;
  }
  const TAB_KEY = 'sana-w3-tab';
  const progress = c => { try { const s = JSON.parse(localStorage.getItem(c.store)); return s && Array.isArray(s.learned) ? s.learned.length : 0; } catch (e) { return 0; } };

  /* every phrase sits in its own element, so the site translator can swap it as a whole */
  function card(c, {esc, img, ic}) {
    const n = c.store ? progress(c) : 0, tag = c.soon ? 'Жақында' : c.fresh ? 'Жаңа' : '3D';
    const inner = `<div class="w3-card-art"><img src="${img(c.art)}" alt="" loading="lazy"><span class="w3-tag">${tag}</span></div>
      <div class="w3-card-copy"><span class="w3-era">${esc(c.era)}</span><h3>${esc(c.name)}</h3><p>${esc(c.text)}</p>${c.years ? `<span class="w3-years">${ic('history')} <span>Жылдар:</span> ${esc(c.years)}<span>бүгін</span></span>` : ''}
      ${c.soon ? '' : `<div class="w3-prog"><span class="w3-bar"><i style="width:${Math.round(100 * n / c.total)}%"></i></span><small>${n}/${c.total} орын зерттелді</small></div><span class="w3-go">Қаланы зерттеу →</span>`}</div>`;
    return c.soon ? `<div class="w3-card soon" aria-disabled="true">${inner}</div>` : `<a class="w3-card" href="${c.href}">${inner}</a>`;
  }

  function render(id, ctx) {
    const {ic, crumbs} = ctx, main = document.getElementById('main');
    const [o, t] = CITIES;
    const tab = (() => { try { return sessionStorage.getItem(TAB_KEY) === 'museums' ? 'museums' : 'cities'; } catch (e) { return 'cities'; } })();
    main.innerHTML = `<div class="shell inner w3-hub">${crumbs([['3D әлемдер']])}
      <div class="w3-switch" role="tablist" aria-label="3D әлемдер">
        <button role="tab" id="w3tCities" aria-controls="w3pCities" data-tab="cities">${ic('map')} <span>3D қалалар</span></button>
        <button role="tab" id="w3tMuseums" aria-controls="w3pMuseums" data-tab="museums">${ic('architecture')} <span>3D музейлер</span></button>
      </div>
      <div id="w3pCities" role="tabpanel" aria-labelledby="w3tCities">
      <section class="w3-hero"><img src="${ctx.img(o.art)}" alt="">
        <div class="w3-hero-copy"><div class="eyebrow">${ic('compass')} <span>3D реконструкция</span></div><h1>Тарихи қалаларды аралап көр</h1>
        <p>Ортағасырлық қалаға бірінші адамның көзімен кір: көшелерді аралап, базарға соқ, ескерткіштерді зертте. Әр нысанда — тарихи анықтама, қызықты деректер және шағын сұрақ.</p>
        <div class="w3-actions"><a class="btn" href="${o.href}">${ic('map')} <span>Отырарды зерттеу</span></a><a class="outline-btn" href="${t.href}">${ic('architecture')} <span>Түркістанды зерттеу</span></a><a class="outline-btn" href="${CITIES[2].href}">${ic('compass')} <span>Сауранды зерттеу</span></a><span class="w3-note">Компьютерде: WASD + тышқан · Телефонда: джойстик</span><span class="w3-note">Жаңа: 3D әлемнің жоғарғы жағынан жылды таңда — қала сол жылғыдай қайта құрылады.</span></div></div>
      </section>
      <div class="w3-grid">${CITIES.map(c => card(c, ctx)).join('')}</div>
      <p class="w3-disc">${ic('book')} <span>Реконструкция ғылыми деректерге сүйенеді. Әр нысанның карточкасында нені деректер растайтыны, ал нені суретшілер мен ғалымдар болжамдап қалпына келтіргені бөлек көрсетілген.</span></p>
      </div>
      <div id="w3pMuseums" role="tabpanel" aria-labelledby="w3tMuseums">${museums(ctx)}</div>
    </div>`;
    const tabs = [...main.querySelectorAll('.w3-switch [data-tab]')];
    const show = (t, focus) => {
      tabs.forEach(b => { const on = b.dataset.tab === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
      main.querySelector('#w3pCities').hidden = t !== 'cities'; main.querySelector('#w3pMuseums').hidden = t !== 'museums';
      try { sessionStorage.setItem(TAB_KEY, t); } catch (e) { /* private mode */ }
    };
    tabs.forEach((b, i) => {
      b.onclick = () => show(b.dataset.tab);
      b.onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(tabs[(i + 1) % tabs.length].dataset.tab, true); } };
    });
    show(tab);
    return {title: '3D әлемдер'};
  }
  P.register('worlds', {nav: 'worlds', render});

  /* басты беттегі баннер: бар ойындар блогының алдына қосылады */
  const homeBlock = P.homeBlock;
  P.homeBlock = ctx => {
    const {ic, img} = ctx, c = CITIES[2];
    return `<a class="w3-banner" href="#worlds"><img src="${img(c.art)}" alt="" loading="lazy">
      <span class="w3-banner-copy"><span class="eyebrow">${ic('compass')} <span>Жаңа · 3D әлем</span></span><strong>Сауранды зерттеу</strong>
      <small>Сауран, XVI ғасыр: Қазақ хандығының қос қабырғалы бекініс-қаласы. Медреселер, базар, кәріз және ауыл.</small></span>
      <span class="w3-banner-go">${ic('right')}</span></a>${homeBlock(ctx)}`;
  };
})();

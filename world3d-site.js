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
    {id: 'otrar', name: 'Отырар', era: '1219 жыл · моңғол қоршауының қарсаңы', href: 'world3d/otrar.html', art: 'era-medieval', store: 'sana-3d-otrar-v1', total: 12,
      text: 'Жібек жолындағы сауда қаласы, әл-Фарабидің отаны. Төбедегі шахристан, Қайыр ханның цитаделі, мешіт пен кітапхана, Арыстан баб кесенесі және моңғол қосы.'},
    {id: 'turkestan', name: 'Түркістан', era: 'XVI ғ. соңы — XVII ғ. басы', href: 'world3d/turkestan.html', art: 'architecture', store: 'sana-3d-turkestan-v1', total: 14,
      text: 'Қазақ хандығының астанасы. Қожа Ахмет Ясауи кесенесі, цитадель, шығыс базары, керуен-сарай, қолөнершілер мәхәлләсі мен егістіктер.'},
    {id: 'sauran', name: 'Сауран', era: 'XVI ғасыр · Қазақ хандығы', href: 'world3d/sauran.html', art: 'era-khanate', store: 'sana-3d-sauran-v1', total: 10, fresh: true,
      text: 'Қос қабырғалы бекініс-қала. Медреселер тұрған орталық алаң, жұма мешіті, базар, кәріз құдықтарының тізбегі және қала іргесіндегі ауыл.'}
  ];
  const progress = c => { try { const s = JSON.parse(localStorage.getItem(c.store)); return s && Array.isArray(s.learned) ? s.learned.length : 0; } catch (e) { return 0; } };

  /* every phrase sits in its own element, so the site translator can swap it as a whole */
  function card(c, {esc, img}) {
    const n = c.store ? progress(c) : 0, tag = c.soon ? 'Жақында' : c.fresh ? 'Жаңа' : '3D';
    const inner = `<div class="w3-card-art"><img src="${img(c.art)}" alt="" loading="lazy"><span class="w3-tag">${tag}</span></div>
      <div class="w3-card-copy"><span class="w3-era">${esc(c.era)}</span><h3>${esc(c.name)}</h3><p>${esc(c.text)}</p>
      ${c.soon ? '' : `<div class="w3-prog"><span class="w3-bar"><i style="width:${Math.round(100 * n / c.total)}%"></i></span><small>${n}/${c.total} орын зерттелді</small></div><span class="w3-go">Қаланы зерттеу →</span>`}</div>`;
    return c.soon ? `<div class="w3-card soon" aria-disabled="true">${inner}</div>` : `<a class="w3-card" href="${c.href}">${inner}</a>`;
  }

  function render(id, ctx) {
    const {ic, crumbs} = ctx, main = document.getElementById('main');
    const [o, t] = CITIES;
    main.innerHTML = `<div class="shell inner w3-hub">${crumbs([['3D әлемдер']])}
      <section class="w3-hero"><img src="${ctx.img(o.art)}" alt="">
        <div class="w3-hero-copy"><div class="eyebrow">${ic('compass')} <span>3D реконструкция</span></div><h1>Тарихи қалаларды аралап көр</h1>
        <p>Ортағасырлық қалаға бірінші адамның көзімен кір: көшелерді аралап, базарға соқ, ескерткіштерді зертте. Әр нысанда — тарихи анықтама, қызықты деректер және шағын сұрақ.</p>
        <div class="w3-actions"><a class="btn" href="${o.href}">${ic('map')} <span>Отырарды зерттеу</span></a><a class="outline-btn" href="${t.href}">${ic('architecture')} <span>Түркістанды зерттеу</span></a><a class="outline-btn" href="${CITIES[2].href}">${ic('compass')} <span>Сауранды зерттеу</span></a><span class="w3-note">Компьютерде: WASD + тышқан · Телефонда: джойстик</span></div></div>
      </section>
      <div class="w3-grid">${CITIES.map(c => card(c, ctx)).join('')}</div>
      <p class="w3-disc">${ic('book')} <span>Реконструкция ғылыми деректерге сүйенеді. Әр нысанның карточкасында нені деректер растайтыны, ал нені суретшілер мен ғалымдар болжамдап қалпына келтіргені бөлек көрсетілген.</span></p>
    </div>`;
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

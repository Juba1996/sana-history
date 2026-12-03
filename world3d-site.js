'use strict';

/* «3D әлемдер» — тарихи қалалардың интерактивті 3D реконструкциялары.
   Сайттың қалған бөлігін өзгертпейді: #worlds бетін тіркейді және басты бетке баннер қосады.
   Әр қала world3d/ қалтасындағы жеке бетте ашылады (Three.js тек сол жерде жүктеледі). */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const CITIES = [
    {id: 'turkestan', name: 'Түркістан', era: 'XVI ғ. соңы — XVII ғ. басы', href: 'world3d/turkestan.html', art: 'architecture', store: 'sana-3d-turkestan-v1', total: 14,
      text: 'Қазақ хандығының астанасы. Қожа Ахмет Ясауи кесенесі, цитадель, шығыс базары, керуен-сарай, қолөнершілер мәхәлләсі мен егістіктер.'},
    {id: 'otrar', name: 'Отырар', era: 'XII–XIII ғғ.', art: 'era-medieval', soon: true, text: 'Жібек жолындағы ірі қала мен оның кітапханасы.'},
    {id: 'sauran', name: 'Сауран', era: 'XIV–XVI ғғ.', art: 'era-khanate', soon: true, text: 'Қос қабырғалы бекініс-қала және кәріздер жүйесі.'}
  ];
  const progress = c => { try { const s = JSON.parse(localStorage.getItem(c.store)); return s && Array.isArray(s.learned) ? s.learned.length : 0; } catch (e) { return 0; } };

  function card(c, {esc, img}) {
    const n = c.store ? progress(c) : 0;
    const inner = `<div class="w3-card-art"><img src="${img(c.art)}" alt="" loading="lazy"><span class="w3-tag">${c.soon ? 'Жақында' : '3D'}</span></div>
      <div class="w3-card-copy"><span class="w3-era">${esc(c.era)}</span><h3>${esc(c.name)}</h3><p>${esc(c.text)}</p>
      ${c.soon ? '' : `<div class="w3-prog"><span class="w3-bar"><i style="width:${Math.round(100 * n / c.total)}%"></i></span><small>${n}/${c.total} орын зерттелді</small></div><span class="w3-go">Қаланы зерттеу →</span>`}</div>`;
    return c.soon ? `<div class="w3-card soon" aria-disabled="true">${inner}</div>` : `<a class="w3-card" href="${c.href}">${inner}</a>`;
  }

  function render(id, ctx) {
    const {esc, ic, crumbs} = ctx, main = document.getElementById('main');
    const t = CITIES[0];
    main.innerHTML = `<div class="shell inner w3-hub">${crumbs([['3D әлемдер']])}
      <section class="w3-hero"><img src="${ctx.img('architecture')}" alt="">
        <div class="w3-hero-copy"><div class="eyebrow">${ic('compass')} 3D реконструкция</div><h1>Тарихи қалаларды аралап көр</h1>
        <p>Ортағасырлық қалаға бірінші адамның көзімен кір: көшелерді аралап, базарға соқ, ескерткіштерді зертте. Әр нысанда — тарихи анықтама, қызықты деректер және шағын сұрақ.</p>
        <div class="w3-actions"><a class="btn" href="${t.href}">${ic('map')} Түркістанды зерттеу</a><span class="w3-note">Компьютерде: WASD + тышқан · Телефонда: джойстик</span></div></div>
      </section>
      <div class="w3-grid">${CITIES.map(c => card(c, ctx)).join('')}</div>
      <p class="w3-disc">${ic('book')} Реконструкция ғылыми деректерге сүйенеді. Әр нысанның карточкасында нені деректер растайтыны, ал нені суретшілер мен ғалымдар болжамдап қалпына келтіргені бөлек көрсетілген.</p>
    </div>`;
    return {title: '3D әлемдер'};
  }
  P.register('worlds', {nav: 'practice', render});

  /* басты беттегі баннер: бар ойындар блогының алдына қосылады */
  const homeBlock = P.homeBlock;
  P.homeBlock = ctx => {
    const {ic, img} = ctx, c = CITIES[0], n = progress(c);
    return `<a class="w3-banner" href="#worlds"><img src="${img(c.art)}" alt="" loading="lazy">
      <span class="w3-banner-copy"><span class="eyebrow">${ic('compass')} Жаңа · 3D әлем</span><strong>Түркістанды зерттеу</strong>
      <small>Қазақ хандығы астанасының 3D реконструкциясы: Ясауи кесенесі, базар, керуен-сарай${n ? ` · ${n}/${c.total} зерттелді` : ''}</small></span>
      <span class="w3-banner-go">${ic('right')}</span></a>${homeBlock(ctx)}`;
  };
})();

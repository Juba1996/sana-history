(() => {
  const portraits = [
    { id: 'abylai', name: 'Абылай хан', role: 'Хан, мәмілегер', dates: '1711–1781', rare: 'Аңызға айналған', tone: 'amber',
      art: 'assets/portrait-abylai.webp', source: '2000_Stamp_of_Kazakhstan_-_Abylai_Khan_(cropped).jpg',
      bio: 'Абылай хан XVIII ғасырда ел биледі. Ол көрші державалармен келіссөз жүргізіп, қазақтың беделді билері мен сұлтандарына арқа сүйеді. Бұл саясат хандықтың дербестігін сақтауға көмектесті.' },
    { id: 'abai', name: 'Абай Құнанбайұлы', role: 'Ақын, ойшыл', dates: '1845–1904', rare: 'Бірегей', tone: 'violet',
      art: 'assets/portrait-abai.webp', source: 'Abai_Kunanbaev.jpg',
      bio: 'Абай өлең жазып, әлем әдебиетінің туындыларын қазақшаға аударды. Қара сөздерінде адам мінезі, білімнің пайдасы және адамның ел алдындағы жауапкершілігі туралы ой толғады.' },
    { id: 'shokan', name: 'Шоқан Уәлиханов', role: 'Ғалым, саяхатшы', dates: '1835–1865', rare: 'Сирек', tone: 'jade',
      art: 'assets/portrait-shokan.webp', source: 'Russian_scientist_and_traveller_Shokan_Valikhanov_during_his_visit_in_Saint-Petersburg_in_1860.jpg',
      bio: 'Шоқан Орталық Азияны зерттеп, ондағы халықтардың тұрмыс-тіршілігі мен әдет-ғұрпын сипаттады. Сапарларында аңыздарды жазып алып, көргендерін қағазға сурет етіп түсірді.' },
    { id: 'altynsarin', name: 'Ыбырай Алтынсарин', role: 'Ағартушы, педагог', dates: '1841–1889', rare: 'Бірегей', tone: 'amber',
      art: 'assets/portrait-altynsarin.webp', source: 'Altynsarin.jpg',
      bio: 'Ыбырай Торғайда балаларға мектеп ашып, қазақ тілінде оқуға арналған хрестоматия құрастырды. Оның әңгімелері білім алуды, еңбекті және адамгершілікті жас оқырманға танытты.' },
    { id: 'dina', name: 'Дина Нұрпейісова', role: 'Күйші, композитор', dates: '1861–1955', rare: 'Сирек', tone: 'jade',
      art: 'assets/portrait-dina.webp', source: 'Stamps_of_Kazakhstan,_2011-22.jpg',
      bio: 'Дина Құрманғазының күйшілік дәстүрін жалғастырып, оны жаңа буынға жеткізді. Ол бұрынғы күйлерді орындаумен қатар өз туындыларын шығарып, домбыра өнерін үлкен сахнаға алып шықты.' },
  ];

  const puzzlePeople = portraits.slice(0, 3);
  const fragments = [
    { id: 'khanate', title: 'Қазақ хандығының құрылуы' },
    ...puzzlePeople.map(p => ({ id: p.id, title: p.name })),
  ];
  const titles = [
    { name: 'Дала жолаушысы', count: 1, icon: 'compass' },
    { name: 'Қайсар батыр', count: 3, icon: 'shield' },
    { name: 'Шежіреші', count: 8, icon: 'book' },
    { name: 'Мұра сақтаушы', count: 16, icon: 'sun' },
    { name: 'Халық батыры', count: 24, icon: 'crown' },
  ];
  const materials = {
    wood: {name:'Ағаш', icon:'wood', value:1, reason:'Бұйым жасауға жиналатын қарапайым шикізат. Есеп осыдан басталады.'},
    supplies: {name:'Азық-түлік', icon:'bag', value:2, reason:'Жол азығын жинауға және сақтауға еңбек жұмсалады.'},
    linen: {name:'Кенеп', icon:'fabric', value:3, reason:'Талшықтан жіп иіріп, мата тоқу қажет.'},
    leather: {name:'Былғары', icon:'hide', value:4, reason:'Теріні илеп, өңдегеннен кейін ғана бұйымға жаратады.'},
    iron: {name:'Темір', icon:'ingot', value:6, reason:'Кен өндіру және оны балқыту еңбегі ескерілген.'},
    yew: {name:'Тис ағашы', icon:'branch', value:9, reason:'Шеберханада сирек ағаш ретінде бағаланады.'},
    steel: {name:'Болат', icon:'ingot', value:12, reason:'Темірді қосымша өңдеп, беріктігін арттыру қажет.'},
    silk: {name:'Жібек', icon:'fabric', value:18, reason:'Жібек жібін алу мен нәзік матаны тоқуға көп еңбек кетеді.'},
    livestock: {name:'Мал', icon:'herd', value:36, reason:'Бір бас малды өсіру үшін жемшөп, уақыт және тұрақты күтім керек.'},
  };
  const recipes = [
    { key: 'case', name: 'Жол қабы', icon: 'bag', cost: { leather: 2, wood: 1 } },
    { key: 'box', name: 'Оюлы қобдиша', icon: 'box', cost: { wood: 2, iron: 1 } },
    { key: 'tapestry', name: 'Өрнекті тұскиіз', icon: 'fabric', cost: { silk: 1, linen: 1, yew: 1 } },
    { key: 'caravan', name: 'Жасақталған керуен', icon: 'herd', cost: { livestock: 1, supplies: 2, steel: 1, leather: 2 } },
  ];
  const icons = {
    lock: '<rect x="5.5" y="10" width="13" height="11" rx="2"/><path d="M8.5 10V7.5a3.5 3.5 0 017 0V10m-3.5 4v3"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    book: '<path d="M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-3-1-6 0-9 2-3-2-6-3-9-2zm9 2v15"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.8 7.8-2.3 6-5.4 2.3 2.5-6z"/>',
    shield: '<path d="M12 2 4 5v5c0 5 3.6 9.8 8 12 4.4-2.2 8-7 8-12V5zM12 6v12"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
    crown: '<path d="m3 7 4.5 4L12 4l4.5 7L21 7l-2 11H5zM6 21h12"/>',
    hide: '<path d="m7 2 3 3h4l3-3 4 4-3 3 1 6 2 3-4 3-3-2h-4l-3 2-4-3 2-3 1-6-3-3z"/>',
    fabric: '<path d="m11 3 10 3-8 15-10-3zM8 10l10 3M6 13l10 3"/>',
    ingot: '<path d="m3 13 4-7 13 1 2 7-4 5-16-1zm0 0 14 1 3-7m-3 7 1 5"/>',
    branch: '<path d="M5 21 18 4m-9 11-3-5m6 1 6-1M16 7l-1-5"/>',
    wood: '<path d="m5 11 8-7c3-2 8 1 8 4 0 1-.4 2-1.4 3l-9 8"/><ellipse cx="7.5" cy="15" rx="4" ry="5" transform="rotate(-35 7.5 15)"/><path d="m13 11 4-3"/>',
    bag: '<path d="M7 3h10l-3 5 5 6c3 4 1 7-3 7H8c-4 0-6-3-3-7l5-6zM8 8h8"/>',
    herd: '<path d="M7 7c-2 0-4-2-4-5m14 5c2 0 4-2 4-5M8 7l-5 1 3 4m10-5 5 1-3 4M7 8l2 11 3 2 3-2 2-11-5-2z"/>',
    box: '<path d="m3 8 9-5 9 5v11l-9 3-9-3zm0 0 9 4 9-4m-9 4v10"/>',
    heart: '<path d="M20.3 5.8a5 5 0 0 0-7.1 0L12 7l-1.2-1.2a5 5 0 0 0-7.1 7.1L12 21l8.3-8.1a5 5 0 0 0 0-7.1Z"/>',
    piece: '<path d="M3 4h6c-.5-4 5-4 5 0h6v6c4-1 4 5 0 4v6h-6c.7-4-5-4-5 0H3v-6c4 .6 4-5 0-5z"/>',
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const commons = file => 'https://commons.wikimedia.org/wiki/File:' + file;
  const countOf = (bag, key) => Number.isSafeInteger(bag?.[key]) && bag[key] > 0 ? bag[key] : 0;
  const canPay = (bag, cost) => Object.entries(cost).every(([key, qty]) => countOf(bag, key) >= qty);
  const price = cost => Object.entries(cost).map(([key, qty]) => `${materials[key].name} × ${qty}`).join(' · ');
  const recipeValue = cost => Object.entries(cost).reduce((sum,[key,qty]) => sum + materials[key].value * qty, 0);
  const amountLabel = (key, qty) => key === 'livestock' ? `${qty} бас мал` : `${qty} бірлік ${materials[key].name.toLowerCase()}`;

  function exchangeLot(give, get) {
    if (give === get) return null;
    const from = materials[give].value, to = materials[get].value;
    let a = from, b = to;
    while (b) [a, b] = [b, a % b];
    return {pay:to / a, receive:from / a, value:from * (to / a)};
  }

  function canExchange(bag, give, get, lot) {
    return lot && countOf(bag, give) >= lot.pay &&
      (bag?.[get] === undefined || Number.isSafeInteger(bag[get])) &&
      countOf(bag, get) <= Number.MAX_SAFE_INTEGER - lot.receive;
  }
  const nextLesson = completed => (window.TARIH_CATEGORIES || []).flatMap(c => c.lessons).find(l => !completed.has(l.id));
  const wrapHead = (name, meta = '') => `<div class="rw-section-head"><h2>${name}</h2>${meta ? `<span>${meta}</span>` : ''}</div>`;
  const progress = (current, max, label) => `<progress value="${current}" max="${max}" aria-label="${label}"></progress>`;

  
  function cards(completed) {
    const total = portraits.filter(p => completed.has(p.id)).length;
    return wrapHead('Сабақтардағы тұлға карталары', `Ашылғаны · ${total} / ${portraits.length}`) + `
      <div class="rw-person-grid">${portraits.map(p => {
        const open = completed.has(p.id);
        return `<article class="rw-person rw-${p.tone} ${open ? 'rw-earned' : 'rw-locked'}">
          <div class="rw-portrait">
            <img src="${p.art}" alt="${open ? p.name : ''}">
            <span class="rw-rarity">${icon('sun')}${p.rare}</span>
            <span class="rw-date">${p.dates}</span>
            <div class="rw-bio">${p.bio}</div>
          </div>
          <div class="rw-person-body"><p class="rw-person-role">${p.role}</p><h3>${p.name}</h3>
            <div class="rw-card-foot"><span class="rw-status">${icon(open ? 'check' : 'lock')}${open ? 'Жинақта' : 'Әзірге жабық'}</span>
              <a class="rw-text-link" href="#lesson/${p.id}">${open ? 'Сабақты қайталау' : 'Сабақты бастау'}</a></div>
            <details><summary>Өмірбаяны</summary><p>${p.bio}</p>
              <a class="rw-source" href="${commons(p.source)}" target="_blank" rel="noopener">Портреттің дереккөзі</a>
            </details>
          </div></article>`;
      }).join('')}</div>`;
  }

  function puzzle(completed, placed, chosen) {
    const total = fragments.filter(f => completed.has(f.id)).length;
    const art = `<div class="rw-landscape"></div><div class="rw-puzzle-portraits">${puzzlePeople.map(p => `<img src="${p.art}" alt="">`).join('')}</div>`;
    const places = ['Жоғарғы сол жақ', 'Жоғарғы оң жақ', 'Төменгі сол жақ', 'Төменгі оң жақ'];
    const tray = [2,0,3,1].filter(i => completed.has(fragments[i].id) && !placed.has(fragments[i].id));
    return wrapHead('Дала тұлғалары', `Орнына қойылғаны · ${placed.size} / 4`) + `
      <div class="rw-puzzle-panel"><div class="rw-picture" role="group" aria-label="«Дала тұлғалары» суретін құрастыру алаңы">
        ${art}
        <div class="rw-veil">${fragments.map((f,i) => `<button type="button" class="${placed.has(f.id) ? 'rw-discovered' : 'rw-missing'}" data-slot="${f.id}"
          aria-label="${places[i]}${placed.has(f.id) ? ', бөлік орнына қойылды' : ', бос ұяшық'}" ${placed.has(f.id) || !chosen ? 'disabled' : ''}>${placed.has(f.id) ? '' : icon('piece')}</button>`).join('')}</div>
      </div><div class="rw-puzzle-info"><h3>${placed.size === 4 ? 'Сурет дайын' : 'Суретті құрастыр'}</h3>
        <p>${placed.size === 4 ? 'Абылай, Абай мен Шоқанның портреттері енді жинағыңда қатар тұр.' : 'Осы төрт сабақтың әрқайсысынан суреттің бір бөлігін аласың. Алдымен сол бөлікті, содан кейін суреттегі орнын таңда.'}</p>
        <ul class="rw-lesson-list">${fragments.map(f => `<li><span class="${completed.has(f.id) ? 'rw-done' : ''}">${icon(completed.has(f.id) ? 'check' : 'piece')}</span><a href="#lesson/${f.id}">${f.title}</a></li>`).join('')}</ul>
      </div></div>` + (tray.length ? wrapHead('Қолдағы бөліктер', `Алынғаны · ${total} / 4`) + `<div class="rw-tray">${tray.map(i => {
        const f = fragments[i];
        return `<button type="button" class="rw-tray-piece" data-piece="${f.id}" aria-pressed="${chosen === f.id}" aria-label="«${f.title}» бөлігі. Орны — ${places[i].toLowerCase()}">
          <span class="rw-piece-preview"><span class="rw-piece-art rw-crop-${i}">${art}</span></span>
          <span>${f.title}</span><small>${places[i]}</small></button>`;
      }).join('')}</div>` : '');
  }
  
  function honours(completed) {
    const current = completed.size;
    return wrapHead('Атақтар', `Иеленгенің · ${titles.filter(t => t.count <= current).length} / ${titles.length}`) + `
      <div class="rw-title-list">${titles.map(t => `<div class="rw-title-row ${t.count <= current ? 'rw-active-title' : ''}">
        <div class="rw-medal">${icon(t.icon)}</div><div><h3>${t.name}</h3><p>${t.count} сабақты аяқтау</p></div>
        <div class="rw-title-progress">${progress(Math.min(current,t.count), t.count, t.name)}<span>${t.count <= current ? 'Иелендің' : `${current} / ${t.count}`}</span></div></div>`).join('')}</div>`;
  }
  
  const petStages = [
    { name: 'Құлын', patLabel: 'Құлынды сипау', xp: 0, art: 'assets/pet-kulyn.webp', motion: 'pet-kulyn-pat.mp4', contact: 'pet-kulyn-contact.webp', alt: 'Көгалда аяғын бауырына жинап жатқан құлын.',
      story: 'Құлының көгалда тыныстап жатыр. Маңдайын сипап көр. Алғашқы сабағыңды аяқтағанда ол тай болып өседі.',
      response: 'Құлын құлағын елең еткізіп, тұмсығын саған бұрды.' },
    { name: 'Тай', patLabel: 'Тайды сипау', xp: 10, art: 'assets/pet-tai.webp', motion: 'pet-tai-pat.mp4', contact: 'pet-tai-contact.webp', alt: 'Жайлауда ойнақтап жүрген тай.',
      story: 'Құлының тай болып өсті. Жайлауда ойнақтап жүріп, сипағаныңда басын сәл иеді. Бес түрлі сабақты аяқтағанда құнан болады.',
      response: 'Тай басын сәл иіп, құйрығын бір сермеді.' },
    { name: 'Құнан', patLabel: 'Құнанды сипау', xp: 50, art: 'assets/pet-kunan.webp', motion: 'pet-kunan-pat.mp4', contact: 'pet-kunan-contact.webp', alt: 'Жалы қалың құнан жайлауда тұр.',
      story: 'Тайың құнан болды. Маңдайындағы ақ жұлдызына қарашы. Әр жаңа сабақты аяқтағанда жылқыңа тағы 10 ұпай қосылады.',
      response: 'Құнан кірпігін қағып, басын саған қарай бұрды.' },
  ];

  function pet(completed) {
    const xp = completed.size * 10;
    const level = petStages.findLastIndex(s => xp >= s.xp);
    const stage = petStages[level];
    const goal = petStages[level + 1];
    const next = nextLesson(completed);
    return `<div class="rw-pet-panel"><button type="button" class="rw-pet-art" data-pet-touch aria-label="${stage.alt} ${stage.patLabel}">
      <img class="rw-pet-portrait" src="${stage.art}" alt="${stage.alt}" draggable="false">
      <video class="rw-pet-motion" data-file="${stage.motion}" muted playsinline preload="none" aria-hidden="true" disablepictureinpicture></video>
      <img class="rw-pet-contact" data-file="${stage.contact}" alt="" aria-hidden="true" draggable="false">
      </button>
      <div class="rw-pet-info"><div class="rw-pet-xp">${icon('sun')} ${xp} тәжірибе ұпайы</div>
      <h2>${stage.name}</h2><p>${stage.story}</p>
      <ol class="rw-stages" aria-label="Жылқының өсу кезеңдері">${petStages.map((s,i) => `<li class="${i <= level ? 'rw-reached' : ''}"${i === level ? ' aria-current="step"' : ''}><span></span>${s.name}</li>`).join('')}</ol>
      <div class="rw-pet-goal">${goal ? `<span>Келесі кезеңге дейін</span><b>${xp} / ${goal.xp}</b>${progress(xp, goal.xp, 'Келесі кезеңге қажет тәжірибе ұпайы')}` : 'Жылқының үш өсу кезеңін де аштың.'}</div>
      <div class="rw-pet-actions"><button type="button" class="rw-action rw-pat" data-pat="${stage.response}">${icon('heart')} ${stage.patLabel}</button>
      ${next ? `<a class="rw-text-link" href="#lesson/${encodeURIComponent(next.id)}">Сабаққа өту</a>` : ''}</div>
      <p class="rw-pet-response" role="status"></p></div></div>`;
  }

  function bindPetAnimation(panel) {
    const video = panel.querySelector('.rw-pet-motion');
    const contact = panel.querySelector('.rw-pet-contact');
    const action = panel.querySelector('[data-pat]');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController();
    const options = { signal: events.signal };
    const mediaFile = filename => `assets/${filename}`;
    let timer;

    function rest() {
      clearTimeout(timer);
      delete panel.dataset.petting;
      video.pause();
    }
    function showContact() {
      rest();
      if (!contact.hasAttribute('src')) contact.src = mediaFile(contact.dataset.file);
      panel.dataset.petting = 'still';
      timer = setTimeout(rest, 1800);
    }
    function pat() {
      if (panel.hasAttribute('data-petting')) return;
      panel.querySelector('.rw-pet-response').textContent = action.dataset.pat;
      if (reduceMotion.matches || !video.canPlayType('video/mp4')) {
        showContact();
        return;
      }
      panel.dataset.petting = 'loading';
      if (!video.hasAttribute('src')) video.src = mediaFile(video.dataset.file);
      if (video.currentTime > 0) video.currentTime = 0;
      timer = setTimeout(showContact, 5000);
      video.play().catch(() => {
        if (panel.dataset.petting === 'loading') showContact();
      });
    }
    video.addEventListener('playing', () => {
      if (panel.dataset.petting !== 'loading') return;
      clearTimeout(timer);
      panel.dataset.petting = 'playing';
      const duration = Number.isFinite(video.duration) ? video.duration : 3;
      timer = setTimeout(rest, duration * 1000 + 2500);
    }, options);
    video.addEventListener('ended', rest, options);
    video.addEventListener('error', () => {
      if (panel.hasAttribute('data-petting')) showContact();
    }, options);
    reduceMotion.addEventListener('change', () => {
      if (reduceMotion.matches && panel.hasAttribute('data-petting')) showContact();
    }, options);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) rest();
    }, options);
    action.addEventListener('click', pat, options);
    panel.querySelector('[data-pet-touch]').addEventListener('click', pat, options);
    return () => {
      events.abort();
      rest();
    };
  }

  function inventory(state) {
    return wrapHead('Қолдағы қор') + `<ul class="rw-stock">${Object.entries(materials).map(([key,m]) =>
      `<li>${icon(m.icon)}<span>${m.name}<small>Бірлігінің құны · ${m.value}</small></span><b aria-label="Қолда ${countOf(state.mats,key)} бірлік">${countOf(state.mats,key)}</b></li>`).join('')}</ul>
      <details class="rw-prices"><summary>Материалдар қалай бағаланады?</summary>
      <p>Бұл ойындағы шартты бағалар. Мөлшер дайындауға кететін еңбекке, материалдың сиректігіне және күтіміне қарай белгіленген. Тарихи базардағы баға өңір мен дәуірге қарай өзгерген.</p>
      <dl>${Object.values(materials).map(m => `<div><dt>${m.name}<strong>${m.value} өлшем</strong></dt><dd>${m.reason}</dd></div>`).join('')}</dl></details>`;
  }

  function crafting(state) {
    return inventory(state) + wrapHead('Жасау үлгілері') + `<div class="rw-recipe-grid">${recipes.map(r => {
      const available = canPay(state.mats, r.cost) && countOf(state.crafted,r.key) < Number.MAX_SAFE_INTEGER;
      return `<article class="rw-recipe"><div class="rw-recipe-icon">${icon(r.icon)}</div><h3>${r.name}</h3>
        <p>${price(r.cost)}</p><p class="rw-recipe-value">Материал құны · ${recipeValue(r.cost)} өлшем</p><div class="rw-recipe-bottom"><span>Жасалғаны · ${countOf(state.crafted,r.key)}</span>
        <button class="rw-action" data-craft="${r.key}" ${available ? '' : 'disabled'}>${available ? 'Жасау' : 'Қор жеткіліксіз'}</button></div></article>`;
    }).join('')}</div>`;
  }

  function trading(state, give, get) {
    const lot = exchangeLot(give, get);
    const canTrade = canExchange(state.mats, give, get, lot);
    const held = countOf(state.mats, give);
    const options = selected => Object.entries(materials).map(([key,m]) => `<option value="${key}" ${key === selected ? 'selected' : ''}>${m.name} · ${m.value} өлшем</option>`).join('');
    const shortage = lot && lot.pay > held ? `Тағы ${amountLabel(give, lot.pay - held)} қажет.` : '';
    return wrapHead('Керуен саудасы') + `<section class="rw-market"><h3>Саудагермен айырбас</h3>
      <p>Керуенде бір бірлік ағаштың құны 1 өлшемге тең. Саудагер екі жақтың құнын теңестіріп, материалдарды бүтін санмен айырбастайды.</p>
      <div class="rw-exchange"><label>Беретін материалың<select data-market="give">${options(give)}</select></label>
      <label>Алатын материалың<select data-market="get">${options(get)}</select></label></div>
      ${lot ? `<div class="rw-quote" id="rw-quote">
        <div><span>Бересің</span><strong>${amountLabel(give,lot.pay)}</strong><small>${lot.pay} × ${materials[give].value} = ${lot.value} өлшем</small></div>
        <span class="rw-equals" aria-hidden="true">=</span>
        <div><span>Аласың</span><strong>${amountLabel(get,lot.receive)}</strong><small>${lot.receive} × ${materials[get].value} = ${lot.value} өлшем</small></div>
      </div>` : ''}
      <div class="rw-trade-confirm"><button type="button" class="rw-action" data-trade aria-describedby="rw-trade-hint" ${canTrade ? '' : 'disabled'}>Айырбастау</button>
      <p id="rw-trade-hint" class="rw-trade-hint">${lot ? `Қолыңда ${amountLabel(give,held)} бар. ${shortage || (!canTrade ? 'Қорға қосу шегіне жеттің.' : '')}` : 'Айырбастау үшін екі түрлі материалды таңда.'}</p></div>
      </section>` + inventory(state);
  }

  window.renderRewards = (root, state, save, section = 'collection', initial = null, ctx = null) => {
    const workshop = section === 'workshop';
    const tabs = workshop ? [['pet','Жылқы'],['craft','Бұйым жасау'],['trade','Айырбас']] : [['cards','Тұлға карталары'],['tokens','Токендер'],['puzzle','Құрастырма сурет'],['titles','Атақтар']];
    let active = tabs.some(([k]) => k === initial) ? initial : tabs[0][0], give = 'wood', get = 'livestock', chosen = null;
    let lastTradeTime = -Infinity;
    const completed = new Set(state.completed || []);
    const placed = new Set((Array.isArray(state.puzzlePlaced) ? state.puzzlePlaced : []).filter(id => completed.has(id) && fragments.some(f => f.id === id)));
    const headline = workshop ? 'Шеберхана' : 'Жинақ';
    root.innerHTML = `<div class="rw-shell"><header class="rw-heading"><h1>${headline}</h1>
      <p>${workshop ? 'Жылқыңды бапта. Сабақтан алған материалдарыңнан бұйым жаса немесе оларды саудагермен айырбаста.' : 'Сабақтарды аяқтаған сайын жинағыңа тұлға карталары, сурет бөліктері мен жаңа атақтар қосылады.'}</p></header>
      <div role="tablist" aria-label="${headline}" class="rw-tabs">${tabs.map(([key,label]) => `<button id="rw-tab-${key}" role="tab" aria-controls="rw-content" data-rw-tab="${key}">${label}</button>`).join('')}</div>
      <div class="rw-announcement" role="status" aria-live="polite"></div>
      <div id="rw-content" class="rw-content" role="tabpanel"></div></div>`;
    const shell = root.querySelector('.rw-shell');
    const content = shell.querySelector('.rw-content');
    const announce = shell.querySelector('.rw-announcement');
    let disposePanel = () => {};
    function draw(message = '') {
      disposePanel();
      shell.querySelectorAll('[data-rw-tab]').forEach(btn => {
        const selected = btn.dataset.rwTab === active;
        btn.setAttribute('aria-selected', String(selected));
        btn.tabIndex = selected ? 0 : -1;
      });
      content.setAttribute('aria-labelledby', 'rw-tab-' + active);
      const pages = { cards: () => window.TARIH_ATLAS.collection({state})+cards(completed), puzzle: () => puzzle(completed,placed,chosen), titles: () => honours(completed) + (ctx ? window.TARIH_PLAY.badgesHtml(state, ctx.ic) : ''), tokens: () => '',
        pet: () => pet(completed), craft: () => crafting(state), trade: () => trading(state,give,get) };
      content.innerHTML = pages[active]();
      disposePanel = active === 'pet' ? bindPetAnimation(content.querySelector('.rw-pet-panel')) : active === 'tokens' && ctx ? window.TARIH_PLAY.mountTokens(content, ctx) : () => {};
      announce.textContent = message;
    }
    shell.addEventListener('keydown', e => {
      const b = e.target.closest('[data-rw-tab]');
      if (!b || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const keys = tabs.map(([k]) => k);
      const i = e.key === 'Home' ? 0 : e.key === 'End' ? keys.length-1 : (keys.indexOf(active) + (e.key === 'ArrowRight' ? 1 : -1) + keys.length) % keys.length;
      active = keys[i];
      draw();
      shell.querySelector(`[data-rw-tab="${active}"]`).focus();
    });
    shell.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.rwTab) {
        active = b.dataset.rwTab;
        draw();
      } else if (b.dataset.piece) {
        chosen = b.dataset.piece;
        draw('Суреттегі бос ұяшықты таңда.');
        content.querySelector('[data-slot]:not(:disabled)')?.focus();
      } else if (b.dataset.slot && chosen) {
        if (chosen !== b.dataset.slot) {
          announce.textContent = 'Бұл бөліктің орны басқа. Бөліктің астындағы нұсқауға қара.';
          return;
        }
        placed.add(chosen);
        state.puzzlePlaced = [...placed];
        chosen = null;
        save();
        draw(placed.size === 4 ? '«Дала тұлғалары» суретін құрастырып бітірдің!' : 'Бөлікті орнына қойдың.');
        (content.querySelector('[data-piece]') || content.querySelector('.rw-lesson-list a'))?.focus({ preventScroll: true });
      } else if (b.dataset.craft) {
        const r = recipes.find(item => item.key === b.dataset.craft);
        if (!r || !canPay(state.mats,r.cost) || countOf(state.crafted,r.key) >= Number.MAX_SAFE_INTEGER) return;
        for (const [key,qty] of Object.entries(r.cost)) state.mats[key] -= qty;
        state.crafted ||= {};
        state.crafted[r.key] = countOf(state.crafted,r.key) + 1;
        save();
        draw(`«${r.name}» дайын. Оны шеберханаңнан табасың.`);
        shell.querySelector(`[data-craft="${r.key}"]:not(:disabled)`)?.focus();
      } else if (b.hasAttribute('data-trade')) {
        const lot = exchangeLot(give,get);
        const now = performance.now();
        if (!canExchange(state.mats,give,get,lot) || now - lastTradeTime < 350) return;
        lastTradeTime = now;
        state.mats[give] = countOf(state.mats,give) - lot.pay;
        state.mats[get] = countOf(state.mats,get) + lot.receive;
        save();
        draw(`${amountLabel(give,lot.pay)} бердің, ${amountLabel(get,lot.receive)} алдың.`);
        (shell.querySelector('[data-trade]:not(:disabled)') || shell.querySelector('[data-market="give"]')).focus({preventScroll:true});
      }
    });
    shell.addEventListener('change', e => {
      const field = e.target.dataset.market;
      if (!field || !Object.hasOwn(materials,e.target.value)) return;
      if (field === 'give') give = e.target.value;
      else get = e.target.value;
      lastTradeTime = -Infinity;
      draw();
      shell.querySelector(`[data-market="${field}"]`).focus();
    });
    draw();
    return () => disposePanel();
  };
})();

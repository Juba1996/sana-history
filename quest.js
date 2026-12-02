'use strict';

/* «Жібек жолы саяхаты» — бес бекетті квест. Мазмұны атластағы сабақтарға сүйенеді. */
(() => {
  const P = window.TARIH_PLAY;
  const A = () => window.TARIH_ACTIVITIES;
  const caravanIcon = '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M5 29c3-3 5-5 6-10 1-5 4-8 7-8 2 0 3 3 5 4 3 0 3-7 7-7 5 0 5 8 8 9 2 1 4 0 6-3l4-9 5-2 5 2-2 3-5 1-3 12c-1 3-4 6-8 6l-1 9h-3l-1-10-7-1-4 10h-3l2-11-5 1-5 9H8l4-11-3-1-3 3z"/></svg>';
  const stops = [
    {id: 'talgar', name: 'Талғар', where: 'Іле Алатауының етегі', coord: () => A().places.talgar,
      story: ['Керуен Тянь-Шань асуларынан түсіп, Жетісуға жетті. Іле Алатауының солтүстік беткейіндегі Талғар қаласының орны бүгін ЮНЕСКО-ның «Жібек жолы: Чанъань — Тянь-Шань дәлізі» нысандарының қатарында.',
        'Жібек алыс базарға жеткенше бірнеше саудагердің қолынан өтуі мүмкін еді. Сол жолдармен діни нанымдар, қолөнер тәсілдері мен білім де тарады.'],
      q: 'Жібек жолын картада қалай бейнелеген дұрыс?', options: ['Бір базардан екіншісіне тартылған түзу сызықпен', 'Қалалар мен асуларды жалғайтын жолдар желісімен', 'Бір қаланы қоршаған шеңбермен'], correct: 1,
      explain: 'Жібек жолының құрлықтағы бірнеше тармағы көптеген елді мекенді байланыстырған. Сондықтан оны бір сызық емес, желі ретінде көрсетеміз.', lesson: 'silk-road', reward: {silk: 1, linen: 1}},
    {id: 'kulan', name: 'Құлан', where: 'Талғар мен Тараздың арасы', coord: () => [72.74, 42.92],
      story: ['Батысқа қарай жол Құлан қаласына жетеді. Құлан да Қойлық пен Талғар сияқты Тянь-Шань дәлізінің құрамына енген көне қалалардың бірі.',
        'Керуенбасы әр күнгі сапарды алдын ала есептеуі керек еді: жүк артылған түйе мен адамдар келесі қонаққа аман жетуі тиіс.'],
      q: 'Керуенбасы таулы және құрғақ өңірде ең алдымен нені ескерді?', options: ['Тек жолдың ең қысқа болуын', 'Жол бойындағы қалалардың санын', 'Таулы жерде асуды, құрғақ өңірде келесі су көзін'], correct: 2,
      explain: 'Сабақта айтылғандай, таулы жерде керуен асу іздеді, құрғақ өңірде келесі су көзін есептеді. Жолды таңдау табиғатқа байланысты болды.', lesson: 'silk-road', reward: {supplies: 1, livestock: 1}},
    {id: 'taraz', name: 'Тараз', where: 'Талас өзенінің бойы', coord: () => A().places.taraz,
      story: ['Талас бойындағы Тараз — Жетісудың ежелгі қалаларының бірі. VIII ғасырда түргеш билеушісі Сұлу қаған тұсында оның маңызы артты, кейін қала қарлұқтардың иелігінде де маңызды орын алды.',
        'Тараз маңында Айша бибі кесенесі мен Ақыртас кешені сақталған.'],
      q: '751 жылы Талас өңірінде кімдердің күштері қақтығысты?', options: ['Моңғолдар мен Хорезмнің', 'Таң империясы мен Аббас әулетінің', 'Жоңғарлар мен Қазақ хандығының'], correct: 1,
      explain: 'Талас шайқасына қарлұқтар да қатысты. Ол аймақтағы саяси ықпалдың өзгеруін түсіндіруге көмектеседі, бірақ тұрғындардың сенімі мен тұрмысы бір жылда өзгеріп кеткен жоқ.', lesson: 'zhetysu-khaganates', reward: {iron: 1, wood: 1}},
    {id: 'otyrar', name: 'Отырар', where: 'Арыс пен Сырдарияның тоғысы', coord: () => A().places.otyrar,
      story: ['Отырар Сырдария мен Арыс өзендері түйісетін өңірдегі ірі қала болды. Оны айнала егіншілер мекендеген, егістікке су арықтар арқылы жеткізілген.',
        'Қазба кезінде мұнда Қытайда соғылған теңге табылды. Ол Отырардың алыс өлкелермен байланысын айғақтайды.'],
      q: '1218 жылы Отырарда сауда керуенінің адамдары өлтірілген оқиға неге әкелді?', options: ['Қазақ хандығы құрылды', 'Хорезммен шиеленіс тереңдеп, 1219 жылы моңғол жорығы басталды', 'Отырар Жібек жолынан шет қалды'], correct: 1,
      explain: '1218 жылғы оқиға Шыңғыс хан мен Хорезм билігі арасындағы шиеленісті тереңдетті. 1219 жылы Отырар қоршауға түсті. Археология кейін қалада тіршіліктің қайта жанданғанын көрсетеді.', lesson: 'mongol-ulus', reward: {silk: 1, supplies: 1}},
    {id: 'turkistan', name: 'Түркістан', where: 'Ясы қаласы', coord: () => A().places.turkistan,
      story: ['Сапардың соңғы бекеті — Ясы, бүгінгі Түркістан. XII ғасырда мұнда Қожа Ахмет Ясауи түркі тілінде хикметтер жазып, сопылық ілім таратты.',
        'Кейінірек ақынның қабірі үстіне үлкен кесене салына бастады. Бас күмбездің астында Қазандық залы орналасқан.'],
      q: 'Ясауи кесенесі қашан салына бастады?', options: ['XII ғасырда, Ясауи тірі кезінде', 'XIX ғасырда', 'XIV ғасырдың соңында, Әмір Темірдің бұйрығымен'], correct: 2,
      explain: 'Кесенені зерттегенде Ясауи өмір сүрген XII ғасыр мен ғимарат тұрғызылған кейінгі дәуірді ажыратқан жөн.', lesson: 'yasawi', reward: {steel: 1, yew: 1}}
  ];

  function questState(state) {
    const q = state.quest && typeof state.quest === 'object' ? state.quest : {};
    state.quest = {done: Array.isArray(q.done) ? q.done.filter(id => stops.some(s => s.id === id)) : [], finished: q.finished === true, rewarded: q.rewarded === true || q.finished === true};
    return state.quest;
  }
  const point = s => A().projectedPoint(...s.coord());

  function render(id, ctx) {
    const {state, save, esc, ic, img, crumbs} = ctx;
    const q = questState(state);
    let current = Math.min(q.done.length, stops.length - 1);
    let wrong = new Set();
    const main = document.getElementById('main');
    main.innerHTML = `<div class="shell inner pl-quest">${crumbs([['Жаттығу алаңы', '#practice'], ['Жібек жолы саяхаты']])}
      <div class="eyebrow">${ic('map')} Квест · виртуалды саяхат</div><h1 class="page-title">Жібек жолы саяхаты</h1>
      <p class="pl-lead">Керуенмен Жетісудан Сыр бойына дейін бес қаланы арала. Әр бекетте қала туралы оқып, бір сұраққа жауап бер. Дұрыс жауап керуенді әрі қарай бастайды және суреттің бір бөлігін ашады.</p>
      <div class="pl-quest-layout"><div class="pl-map-card"><svg class="pl-map" viewBox="345 262 230 105" role="img" aria-label="Оңтүстік Қазақстан картасындағы керуен жолы">${A().mapShapes}
        <polyline class="pl-route" points="${stops.map(s => point(s).join(',')).join(' ')}"/><polyline class="pl-route-done" id="pl-route-done" points=""/>
        <g id="pl-stops">${stops.map((s, i) => { const [x, y] = point(s); return `<g class="pl-stop" data-i="${i}" transform="translate(${x} ${y})"><circle r="5.5"/><text y="2.2" text-anchor="middle">${i + 1}</text><text class="pl-stop-name" y="${i % 2 ? 14 : -9}" text-anchor="middle">${s.name}</text></g>`; }).join('')}</g>
        <g id="pl-caravan" class="pl-caravan">${caravanIcon.replace('<svg', '<svg x="-24" y="-6" width="16" height="10.4"')}</g></svg>
        <div class="pl-puzzle" aria-label="Құрастырылатын сурет"><img src="${img('era-medieval')}" alt="Ортағасырлық керуен қаласы">${stops.map((s, i) => `<span class="pl-veil" data-veil="${i}"></span>`).join('')}</div>
        <p class="pl-note">Оңтүстік Қазақстан. Карта: Natural Earth. Құланның орны шамамен белгіленген.</p></div>
      <section class="pl-stop-panel" id="pl-panel" aria-live="polite"></section></div></div>`;
    const panel = document.getElementById('pl-panel');
    function paintMap() {
      const doneCount = q.done.length;
      document.querySelectorAll('.pl-stop').forEach(g => {
        const i = +g.dataset.i;
        g.classList.toggle('done', q.done.includes(stops[i].id));
        g.classList.toggle('active', i === current && !q.finished);
      });
      document.querySelectorAll('[data-veil]').forEach(v => v.classList.toggle('open', q.done.includes(stops[+v.dataset.veil].id)));
      const pts = stops.slice(0, Math.max(1, Math.min(doneCount + (q.finished ? 0 : 1), stops.length))).map(s => point(s).join(','));
      document.getElementById('pl-route-done').setAttribute('points', pts.join(' '));
      const [x, y] = point(stops[q.finished ? stops.length - 1 : current]);
      document.getElementById('pl-caravan').style.transform = `translate(${x}px, ${y}px)`;
    }
    function finale(message = '') {
      panel.innerHTML = `<div class="eyebrow">${ic('award')} Саяхат аяқталды</div><h2>Керуен Түркістанға жетті!</h2>
        <p>Сен Жетісудан Сыр бойына дейінгі бес қаланы араладың. Сурет толық ашылды: Жібек жолы бір сызық емес, қалалар мен асуларды жалғаған желі болғанын енді картадан көресің.</p>
        ${message ? `<p class="pl-good">${ic('check')} ${esc(message)}</p>` : ''}
        <ul class="pl-recap">${stops.map(s => `<li><b>${s.name}</b> · <a href="#lesson/${s.lesson}">Сабақты оқу</a></li>`).join('')}</ul>
        <div class="pl-row"><a class="btn" href="#collection/tokens">${ic('collection')} Токендерді ашу</a><button type="button" class="outline-btn" id="pl-restart">Саяхатты қайталау</button></div>`;
      document.getElementById('pl-restart').onclick = () => { q.done = []; q.finished = false; current = 0; save(); paintMap(); stopView(); };
    }
    function stopView() {
      const s = stops[current];
      const solved = q.done.includes(s.id);
      wrong = new Set();
      panel.innerHTML = `<div class="pl-stop-head"><span class="pl-stop-num">${current + 1}/${stops.length}</span><div><div class="eyebrow">${ic('map')} ${esc(s.where)}</div><h2>${esc(s.name)}</h2></div></div>
        ${s.story.map(t => `<p>${esc(t)}</p>`).join('')}
        <div class="pl-q"><h3>${esc(s.q)}</h3><div class="pl-answers">${s.options.map((o, i) => `<button type="button" class="pl-answer" data-a="${i}" ${solved ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
        <div class="pl-feedback" role="status"></div></div>
        <div class="pl-row pl-stop-foot"><a class="text-link" href="#lesson/${s.lesson}">${ic('book')} Сабақты толық оқу</a>${current > 0 ? `<button type="button" class="outline-btn pl-small" id="pl-prev">${ic('left')} Алдыңғы бекет</button>` : ''}</div>`;
      if (solved) showResult(true, true);
      panel.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
        const i = +b.dataset.a;
        if (i !== s.correct) { wrong.add(i); b.classList.add('wrong'); b.disabled = true; panel.querySelector('.pl-feedback').innerHTML = `<p class="pl-bad">Керуен кідірді. Жоғарыдағы мәтінге тағы бір рет зер сал.</p>`; return; }
        b.classList.add('right');
        q.done.push(s.id);
        const got = P.addMats(state, s.reward);
        save();
        paintMap();
        showResult(false, false, got);
      });
      document.getElementById('pl-prev')?.addEventListener('click', () => { current--; paintMap(); stopView(); });
    }
    function showResult(already, silent, got = '') {
      const s = stops[current];
      panel.querySelectorAll('[data-a]').forEach(b => { b.disabled = true; if (+b.dataset.a === s.correct) b.classList.add('right'); });
      const last = current === stops.length - 1;
      panel.querySelector('.pl-feedback').innerHTML = `<p class="pl-good">${ic('check')} ${already ? 'Бұл бекет өтілген.' : 'Дұрыс!'}</p><p>${esc(s.explain)}</p>${got ? `<p class="pl-reward">${ic('box')} Сыйлық: ${esc(got)} · суреттің бір бөлігі ашылды</p>` : ''}
        <button type="button" class="btn" id="pl-next">${last ? ic('award') + ' Саяхатты аяқтау' : ic('right') + ' Келесі бекетке аттану'}</button>`;
      document.getElementById('pl-next').onclick = () => {
        if (last) {
          let message = '';
          q.finished = true;
          if (!q.rewarded) {
            q.rewarded = true;
            const token = P.mint(state, 'farabi', 'Жібек жолы квесті үшін', 'quest');
            message = `Әл-Фараби токенін алдың (${token.t}). ${P.award(state, 'caravan')}`;
          }
          save(); paintMap(); finale(message); return;
        }
        current++; paintMap(); stopView();
        panel.scrollIntoView({block: 'nearest'});
      };
      if (!silent) document.getElementById('pl-next').focus({preventScroll: true});
    }
    document.querySelectorAll('.pl-stop').forEach(g => g.addEventListener('click', () => {
      const i = +g.dataset.i;
      if (i <= q.done.length && i < stops.length) { current = i; paintMap(); stopView(); }
    }));
    paintMap();
    if (q.finished && q.done.length === stops.length && id !== 'replay') finale(); else stopView();
    return {title: 'Жібек жолы саяхаты'};
  }
  P.register('quest', {nav: 'practice', render});
})();

'use strict';

/* «Жобамен таныс» — қазыларға және жаңа пайдаланушыға арналған қадамдық шолу.
   Replaces the original tour.js (kept unchanged as an original file): the same steps with authored
   Russian and English text, and a card that keeps its width on phones. Loaded right after tour.js. */
(() => {
  const P = window.TARIH_PLAY;
  const T3 = (kk, ru, en) => ({kk, ru, en});
  const STEPS = [
    ['#home', '.hm-hero', T3('SANA History', 'SANA History', 'SANA History'),
      T3('Қазақстан тарихы мен мәдениеті бойынша 74 сабақ, 100 тұлға, 141 карта мен сызба бар. Сабақтарды, карталарды және ойындарды интернетсіз ашуға болады.',
        'Здесь 74 урока по истории и культуре Казахстана, 100 исторических личностей, 141 карта и схема. Уроки, карты и игры открываются и без интернета.',
        'There are 74 lessons on the history and culture of Kazakhstan, 100 historical figures and 141 maps and diagrams. Lessons, maps and games also work offline.')],
    ['#lesson/aral-from-space', '.reading', T3('Дерекке сүйенген сабақ', 'Урок с опорой на источники', 'Lessons built on sources'),
      T3('Әр сабақтың дереккөзі көрсетіледі. Мысалы, бұл жерде NASA түсірген 2000 және 2014 жылғы суреттер арқылы Арал теңізінің өзгерісін салыстырамыз.',
        'У каждого урока указан источник. Например, здесь мы сравниваем, как изменилось Аральское море, по снимкам NASA 2000 и 2014 годов.',
        'Every lesson names its source. Here, for example, NASA images from 2000 and 2014 show how the Aral Sea has changed.')],
    ['#practice', '.coach-panel', T3('ЖИ · Жеке қайталау', 'ИИ · Личное повторение', 'AI · Personal review'),
      T3('Байестік модель уақыт реті, сәйкестендіру және карта дағдыларын жеке бағалайды. Пайыз — меңгеру ықтималдығы. Модель ең әлсіз дағдыны алдымен ұсынады.',
        'Байесовская модель отдельно оценивает три навыка: хронологию, сопоставление и работу с картой. Процент — вероятность того, что навык освоен. Сначала модель предлагает самый слабый навык.',
        'A Bayesian model tracks three skills separately: chronology, matching and map work. The percentage is the probability that a skill is mastered. The weakest skill comes first.')],
    ['#ask/abylai', '.ask-chat', T3('ЖИ · Тұлғадан сұра', 'ИИ · Спроси у личности', 'AI · Ask a historical figure'),
      T3('Тұлғаға өз сөзіңмен сұрақ қой. Qolda моделі өмірбаян мен атлас деректеріне сүйеніп, сол тұлғаның атынан жауап құрастырады. Жауаптағы тарихи мәліметті қоса берілген дереккөзбен салыстыра аласың.',
        'Задай вопрос своими словами. Модель Qolda отвечает от имени этой личности, опираясь на биографию и данные атласа. Исторические сведения из ответа можно сверить с приложенным источником.',
        'Ask a question in your own words. The Qolda model answers in the figure’s voice, based on the biography and the atlas. You can check the facts in the answer against the source shown with it.')],
    ['#quest', '.pl-map-card', T3('Квест · Жібек жолы', 'Квест · Шёлковый путь', 'Quest · The Silk Road'),
      T3('Виртуалды саяхат: керуен Талғардан Түркістанға дейін бес қаланы аралайды. Әр бекетте сұрақ бар, дұрыс жауап суреттің бір бөлігін ашады.',
        'Виртуальное путешествие: караван проходит пять городов от Талгара до Туркестана. На каждой остановке — вопрос, правильный ответ открывает часть картины.',
        'A virtual journey: a caravan travels through five cities from Talgar to Turkestan. Each stop has a question, and a right answer reveals part of a picture.')],
    ['#legend', '.pl-card-stage', T3('Дерек пе, аңыз ба?', 'Источник или легенда?', 'Source or legend?'),
      T3('Тарихшының басты дағдысы: жазба, жыр мен олжаның қайсысы сол заманның айғағы, қайсысы кейінгі баяндау не аңыз екенін ажырату.',
        'Главный навык историка: отличать, какие записи, песни и находки — свидетельства своей эпохи, а какие — позднейший пересказ или легенда.',
        'A historian’s key skill: telling which records, songs and finds are evidence from their own time and which are later retellings or legends.')],
    ['#timeline', '.pl-tl-scroll', T3('Уақыт таспасы', 'Лента времени', 'Timeline'),
      T3('100 тұлға мен тарих сабақтарындағы оқиғалар бір шкалада. Дәуір бойынша сүзуге, тұлғаны іздеуге және масштабты өзгертуге болады.',
        '100 личностей и события из уроков истории на одной шкале. Можно выбрать эпоху, найти человека и изменить масштаб.',
        '100 historical figures and the events from the history lessons on one scale. Filter by era, search for a person and zoom in or out.')],
    ['#collection/tokens', '.pl-token-intro', T3('Тарих токендері', 'Токены истории', 'History tokens'),
      T3('Танылған әр тұлға — нөмірі мен иелерінің тізбегі бар токен. Оны досыңа код арқылы сыйға беруге болады. Бақылау қосындысы кодтың бүтіндігін тексереді.',
        'Каждая узнанная личность — токен с номером и цепочкой владельцев. Его можно подарить другу по коду. Контрольная сумма проверяет, что код не повреждён.',
        'Every figure you recognise becomes a token with a number and a chain of owners. You can give it to a friend with a code. A checksum makes sure the code is intact.')],
    ['#duel', '.pl-duel-setup', T3('Тарихи сайыс', 'Историческое состязание', 'History duel'),
      T3('Бір құрылғыда екі ойыншы кезекпен жауап береді. Сыныпта не қазылармен бірге ойнауға ыңғайлы.',
        'Два игрока по очереди отвечают на одном устройстве. Удобно играть в классе или вместе с жюри.',
        'Two players take turns answering on one device: handy in class or together with the jury.')],
    ['#workshop', '.rw-pet-panel', T3('Шеберхана', 'Мастерская', 'Workshop'),
      T3('Сабақтан алған материалдардан бұйым жаса, жылқыңды бапта. Ол сабақтарды аяқтаған сайын өседі.',
        'Создавай вещи из материалов, полученных на уроках, и ухаживай за своим конём — он растёт с каждым пройденным уроком.',
        'Craft items from the materials you earn in lessons and look after your horse: it grows with every lesson you finish.')]
  ];
  const L = o => { const l = window.SANA_I18N?.lang; return (o && (o[l] || o.kk)) || ''; };
  const B = {prev: T3('Артқа', 'Назад', 'Back'), next: T3('Келесі', 'Далее', 'Next'), end: T3('Аяқтау', 'Готово', 'Finish'), close: T3('Шолуды жабу', 'Закрыть обзор', 'Close the tour'), done: T3('Шолу аяқталды.', 'Обзор завершён.', 'Tour finished.')};
  let i = 0, layer = null, watcher = null, ticker = null;
  function close() {
    layer?.remove(); layer = null;
    clearTimeout(watcher); clearInterval(ticker);
    window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true);
    document.removeEventListener('keydown', keys);
  }
  function keys(e) {
    if (!layer) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') go(i + 1);
    if (e.key === 'ArrowLeft') go(i - 1);
  }
  function place() {
    if (!layer) return;
    const el = document.querySelector(STEPS[i][1]);
    const hole = layer.querySelector('.pl-tour-hole'), card = layer.querySelector('.pl-tour-card');
    if (!el) { hole.style.cssText = 'left:50%;top:40%;width:0;height:0'; card.style.cssText = `left:50%;top:40%;transform:translate(-50%,0);width:${Math.min(380, innerWidth - 32)}px`; return; }
    const r = el.getBoundingClientRect(), pad = 8;
    const top = Math.max(6, r.top - pad), h = Math.min(innerHeight - 12, r.height + pad * 2);
    hole.style.cssText = `left:${r.left - pad}px;top:${top}px;width:${r.width + pad * 2}px;height:${h}px`;
    const cw = Math.min(380, innerWidth - 32);
    const below = top + h + 14, above = top - 14;
    const ch = card.offsetHeight || 200;
    let y = below + ch + 12 < innerHeight ? below : above - ch > 12 ? above - ch : innerHeight - ch - 16;
    y = Math.min(Math.max(12, y), innerHeight - ch - 12);
    const x = Math.min(Math.max(16, r.left), innerWidth - cw - 16);
    card.style.cssText = `left:${x}px;top:${y}px;width:${cw}px`;
  }
  function go(n) {
    if (n < 0) return;
    if (n >= STEPS.length) { close(); location.hash = '#home'; P.announce(L(B.done)); return; }
    i = n;
    const [hash, sel, title, text] = STEPS[i];
    const mainEl = document.getElementById('main'), before = mainEl.firstElementChild, needRender = location.hash !== hash;
    if (needRender) location.hash = hash;
    layer.querySelector('.pl-tour-card').innerHTML = `<div class="pl-tour-step">${i + 1} / ${STEPS.length}</div><h2>${L(title)}</h2><p>${L(text)}</p>
      <div class="pl-row"><button type="button" class="outline-btn pl-small" data-t="prev" ${i ? '' : 'disabled'}>${L(B.prev)}</button><button type="button" class="btn pl-small" data-t="next">${L(i + 1 < STEPS.length ? B.next : B.end)}</button><button type="button" class="pl-tour-x" data-t="close" aria-label="${L(B.close)}">×</button></div>`;
    layer.querySelectorAll('[data-t]').forEach(b => b.onclick = () => b.dataset.t === 'next' ? go(i + 1) : b.dataset.t === 'prev' ? go(i - 1) : close());
    const started = performance.now();
    clearTimeout(watcher);
    const wait = () => {
      const el = needRender && mainEl.firstElementChild === before ? null : document.querySelector(sel);
      if (el) {
        const big = el.getBoundingClientRect().height > innerHeight * .6;
        el.scrollIntoView({block: big ? 'start' : 'center', behavior: 'instant'});
        if (big) window.scrollBy({top: -90, behavior: 'instant'});
        layer?.querySelector('[data-t="next"]')?.focus({preventScroll: true});
        return;
      }
      if (performance.now() - started < 2500) watcher = setTimeout(wait, 40); else place();
    };
    watcher = setTimeout(wait, 0);
  }
  function start() {
    close();
    layer = document.createElement('div');
    layer.className = 'pl-tour';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-label', L(T3('Жобамен таныстыру', 'Знакомство с проектом', 'Project tour')));
    layer.innerHTML = '<div class="pl-tour-hole"></div><div class="pl-tour-card" tabindex="-1"></div>';
    document.body.append(layer);
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    document.addEventListener('keydown', keys);
    ticker = setInterval(place, 120);
    go(0);
  }
  P.register('tour', {nav: 'home', render: () => { setTimeout(start, 0); return {title: 'Жобамен таныс', redirect: '#home'}; }});
  window.TARIH_TOUR = {start, close};
})();

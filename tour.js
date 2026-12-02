'use strict';

/* «Жобамен таныс» — қазыларға және жаңа пайдаланушыға арналған қадамдық шолу. */
(() => {
  const P = window.TARIH_PLAY;
  const STEPS = [
    ['#home', '.hero', 'SANA History', 'Қазақстан тарихы мен мәдениеті бойынша 74 сабақ, 100 тұлға, 141 карта мен сызба бар. Сабақтарды, карталарды және ойындарды интернетсіз ашуға болады.'],
    ['#lesson/aral-from-space', '.reading', 'Дерекке сүйенген сабақ', 'Әр сабақтың дереккөзі көрсетіледі. Мысалы, бұл жерде NASA түсірген 2000 және 2014 жылғы суреттер арқылы Арал теңізінің өзгерісін салыстырамыз.'],
    ['#practice', '.coach-panel', 'ЖИ · Жеке қайталау', 'Байестік модель уақыт реті, сәйкестендіру және карта дағдыларын жеке бағалайды. Пайыз — меңгеру ықтималдығы. Модель ең әлсіз дағдыны алдымен ұсынады.'],
    ['#ask/abylai', '.ask-chat', 'ЖИ · Тұлғадан сұра', 'Тұлғаға өз сөзіңмен сұрақ қой. Qolda моделі өмірбаян мен атлас деректеріне сүйеніп, сол тұлғаның атынан жауап құрастырады. Жауаптағы тарихи мәліметті қоса берілген дереккөзбен салыстыра аласың.'],
    ['#quest', '.pl-map-card', 'Квест · Жібек жолы', 'Виртуалды саяхат: керуен Талғардан Түркістанға дейін бес қаланы аралайды. Әр бекетте сұрақ бар, дұрыс жауап суреттің бір бөлігін ашады.'],
    ['#legend', '.pl-card-stage', 'Дерек пе, аңыз ба?', 'Тарихшының басты дағдысы: жазба, жыр мен олжаның қайсысы сол заманның айғағы, қайсысы кейінгі баяндау не аңыз екенін ажырату.'],
    ['#timeline', '.pl-tl-scroll', 'Уақыт таспасы', '100 тұлға мен тарих сабақтарындағы оқиғалар бір шкалада. Дәуір бойынша сүзуге, тұлғаны іздеуге және масштабты өзгертуге болады.'],
    ['#collection/tokens', '.pl-token-intro', 'Тарих токендері', 'Танылған әр тұлға — нөмірі мен иелерінің тізбегі бар токен. Оны досыңа код арқылы сыйға беруге болады. Бақылау қосындысы кодтың бүтіндігін тексереді.'],
    ['#duel', '.pl-duel-setup', 'Тарихи сайыс', 'Бір құрылғыда екі ойыншы кезекпен жауап береді. Сыныпта не қазылармен бірге ойнауға ыңғайлы.'],
    ['#workshop', '.rw-pet-panel', 'Шеберхана', 'Сабақтан алған материалдардан бұйым жаса, жылқыңды бапта. Ол сабақтарды аяқтаған сайын өседі.']
  ];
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
    if (!el) { hole.style.cssText = 'left:50%;top:40%;width:0;height:0'; card.style.cssText = 'left:50%;top:40%;transform:translate(-50%,0)'; return; }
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
    if (n >= STEPS.length) { close(); location.hash = '#home'; P.announce('Шолу аяқталды.'); return; }
    i = n;
    const [hash, sel, title, text] = STEPS[i];
    const mainEl = document.getElementById('main'), before = mainEl.firstElementChild, needRender = location.hash !== hash;
    if (needRender) location.hash = hash;
    layer.querySelector('.pl-tour-card').innerHTML = `<div class="pl-tour-step">${i + 1} / ${STEPS.length}</div><h2>${title}</h2><p>${text}</p>
      <div class="pl-row"><button type="button" class="outline-btn pl-small" data-t="prev" ${i ? '' : 'disabled'}>Артқа</button><button type="button" class="btn pl-small" data-t="next">${i + 1 < STEPS.length ? 'Келесі' : 'Аяқтау'}</button><button type="button" class="pl-tour-x" data-t="close" aria-label="Шолуды жабу">×</button></div>`;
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
    layer.setAttribute('aria-label', 'Жобамен таныстыру');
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

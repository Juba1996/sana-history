'use strict';

/* Demo and full access.
   Before registration the site runs as a demo: the first history level (4 lessons and its checkpoint), the yurt
   lesson, one ЕНТ mock test (ent.js counts it), 3D Sauran, the Silk Road quest and «Тұлғаны таны». Catalogue pages can be browsed. Everything else
   shows a lock and asks to register. Full access: signed in with Google and the short questionnaire filled in,
   or joined a class with a teacher's code. If sign-in is not set up on the server, everything is open.
   This is a guide for visitors, not a paywall: the material itself is public. A paid plan will need the
   server to hand out the material. sana-auth-full is a hint for the 3D pages (never synced). */
(() => {
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const DEMO_LESSONS = new Set(['stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju', 'yurt']);
  const DEMO_CHECKPOINT = 'ancient', DEMO_CITY = 'sauran';
  const LOCKED = new Set(['people', 'person', 'maps', 'timeline', 'videos', 'comics', 'ask', 'sound',
    'chess', 'forks', 'legend', 'duel', 'costume', 'battle', 'territory', 'arena']);
  const FLAG = 'sana-auth-full';

  function full() {
    const A = window.SANA_AUTH;
    if (!A || !A.known) return false;
    if (!A.enabled) return true;
    if (A.user && A.user.profile) return true;
    return Boolean(window.SANA_CLASS?.joined());
  }
  function allowed(view, id, stage) {
    if (full()) return true;
    if (view === 'lesson') return DEMO_LESSONS.has(id);
    if (view === 'checkpoint') return stage === DEMO_CHECKPOINT;
    if (view === 'ent') return !id || id === 'test';
    if (view === 'practice') return !id; // the page of «Жаттығу» itself: what is on it has its own locks
    if (view === 'admin') return true; // the admin page checks its own rights
    return !LOCKED.has(view);
  }
  function allowedHref(href) {
    if (!href) return true;
    const city = /world3d\/(\w+)\.html/.exec(href);
    if (city) return full() || city[1] === DEMO_CITY;
    if (!href.startsWith('#')) return true;
    const [view, id, stage] = href.slice(1).split('/');
    return allowed(view, id, stage);
  }
  function syncFlag() { try { full() ? localStorage.setItem(FLAG, '1') : localStorage.removeItem(FLAG); } catch {} }

  /* lock marks on links in the menu and the page */
  const LOCK = '<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>';
  function decorate(root = document) {
    const open = full();
    let isOpen = null;
    root.querySelectorAll('a[href]').forEach(a => {
      const href = a.getAttribute('href'), locked = !open && !allowedHref(href);
      const lesson = /^#lesson\/([\w-]+)/.exec(href)?.[1];
      if (lesson) { if (locked) closedMark(a, false); else closedMark(a, !(isOpen ||= window.TARIH_COURSE.openNow())(lesson)); }
      if (locked === a.classList.contains('acc-locked')) return;
      a.classList.toggle('acc-locked', locked);
      if (locked) {
        const inline = getComputedStyle(a).display.startsWith('inline') || !!a.closest('#mast, .crumbs, p, li');
        a.classList.toggle('acc-locked-card', !inline);
        a.insertAdjacentHTML('beforeend', `<span class="acc-lock" data-i18n-skip title="${pick('Тіркелгеннен кейін ашылады', 'Откроется после регистрации', 'Opens after you register')}">${LOCK}</span>`);
      } else {
        a.classList.remove('acc-locked-card');
        a.querySelectorAll(':scope > .acc-lock').forEach(n => n.remove());
      }
    });
  }
  /* a lesson that is not open yet by the order (route.js): the same mark, but the link leads to its page, which says what comes first */
  function closedMark(a, closed) {
    if (closed === a.classList.contains('acc-closed')) return;
    a.classList.toggle('acc-closed', closed);
    if (closed) a.insertAdjacentHTML('beforeend', `<span class="acc-lock" data-i18n-skip title="${pick('Әзірге жабық', 'Пока закрыт', 'Still closed')}">${LOCK}</span>`);
    else a.querySelectorAll(':scope > .acc-lock').forEach(n => n.remove());
  }
  let queued = false;
  const later = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; decorate(); }); };
  for (const id of ['main', 'mast']) { const el = document.getElementById(id); if (el) new MutationObserver(later).observe(el, {childList: true, subtree: true}); }
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a.acc-locked');
    if (!a || full()) return;
    e.preventDefault(); e.stopPropagation();
    window.SANA_ONBOARD?.openAuth(true);
  }, true);

  const DEMO_LIST = () => [
    pick('«Ежелгі Қазақстан» деңгейі: 4 сабақ және деңгей сынағы', 'Уровень «Древний Казахстан»: 4 урока и проверка', 'The “Ancient Kazakhstan” level: 4 lessons and a checkpoint'),
    pick('«Киіз үйдің құрылысы» сабағы', 'Урок «Устройство юрты»', 'The “How a yurt is built” lesson'),
    pick('ҰБТ-ның бір сынақ тесті, қателерді талдауымен', 'Один пробный тест ЕНТ с разбором ошибок', 'One UNT mock test with a review of mistakes'),
    pick('3D Сауран қаласы', '3D-город Сауран', 'The 3D city of Sauran'),
    pick('«Жібек жолы саяхаты» квесі және «Тұлғаны таны» ойыны', 'Квест «Шёлковый путь» и игра «Узнай личность»', 'The Silk Road quest and the “Who is it?” game')
  ];
  function lockPage({ic}) {
    const main = document.getElementById('main');
    main.innerHTML = `<div class="shell inner"><section class="acc-page" data-i18n-skip>
      <span class="acc-page-icon">${LOCK}</span>
      <h1>${pick('Бұл бөлім тіркелгеннен кейін ашылады', 'Этот раздел откроется после регистрации', 'This section opens after you register')}</h1>
      <p>${pick('Тіркелу тегін және бір минут алады: Google арқылы кіріп, қысқа сауалнаманы толтырыңыз. Оқушы мұғалім берген сынып кодымен де кіре алады.', 'Регистрация бесплатная и занимает минуту: войдите через Google и ответьте на короткую анкету. Ученик может войти и по коду класса от учителя.', 'Registration is free and takes a minute: sign in with Google and answer a short questionnaire. Students can also join with a class code from their teacher.')}</p>
      <div class="acc-actions"><button type="button" class="btn acc-register">${ic('people')}${pick('Тіркелу', 'Зарегистрироваться', 'Register')}</button><a class="outline-btn" href="#home">${pick('Демоға оралу', 'Вернуться к демо', 'Back to the demo')}</a></div>
      <div class="acc-demo"><b>${pick('Демо режимде ашық:', 'В демо-режиме открыто:', 'Open in the demo:')}</b><ul>${DEMO_LIST().map(s => `<li>${s}</li>`).join('')}</ul></div>
    </section></div>`;
    main.querySelector('.acc-register').onclick = () => window.SANA_ONBOARD?.openAuth(false);
  }

  /* the strip under the menu while the demo runs */
  function bar() {
    let el = document.getElementById('demo-bar');
    const show = window.SANA_AUTH?.known && !full();
    if (!show) { el?.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'demo-bar'; el.className = 'demo-bar'; el.setAttribute('data-i18n-skip', '');
      document.getElementById('mast')?.after(el);
    }
    el.innerHTML = `<div class="shell demo-bar-inner"><span><b>${pick('Демо режим', 'Демо-режим', 'Demo mode')}</b> · ${pick('5 сабақ, ҰБТ тесті, 3D Сауран және 2 ойын ашық.', 'Открыты 5 уроков, тест ЕНТ, 3D Сауран и 2 игры.', '5 lessons, a UNT mock test, 3D Sauran and 2 games are open.')} ${pick('Қалғаны — тіркелгеннен кейін.', 'Остальное — после регистрации.', 'The rest opens after you register.')}</span><button type="button" class="btn pl-small">${pick('Тіркелу', 'Зарегистрироваться', 'Register')}</button></div>`;
    el.querySelector('button').onclick = () => window.SANA_ONBOARD?.openAuth(false);
  }
  function refresh() { syncFlag(); bar(); decorate(); }
  addEventListener('sana:authchange', refresh);
  addEventListener('sana:languagechange', () => setTimeout(bar, 0));
  addEventListener('hashchange', () => setTimeout(refresh, 0));
  for (const name of ['sana:classhomework', 'sana:entplan']) addEventListener(name, later);

  window.SANA_ACCESS = {full, allowed, allowedHref, decorate, lockPage, refresh, DEMO_LESSONS};
  /* the sign-in check can finish before this deferred file runs: catch up once the page is ready */
  if (window.SANA_AUTH?.known) setTimeout(refresh, 0);
  addEventListener('DOMContentLoaded', () => setTimeout(refresh, 0));
})();

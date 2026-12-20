'use strict';
/* A lesson as a book, fact cards and a topic game: the switcher «Мәтін · Кітап · Карточкалар · Ойын» on a lesson page and
   its three views. The pages, cards and rounds come from lesson-formats-core.js; app.js calls mount() from lesson()
   and calls the dispose it returns when the page is left. */
(() => {
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const lang = () => window.SANA_I18N?.lang || 'kk';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const core = () => window.SANA_FORMATS_CORE;
  const full = () => window.SANA_ACCESS ? window.SANA_ACCESS.full() : true;
  const VIEWS = ['book', 'cards', 'game'];
  const files = new Map();
  /* the cards come from deep/<id>.json on a history lesson and from facts/<id>.json on the others, each file once a page */
  let factsIndex = null;
  const factsList = () => factsIndex ||= fetch('facts/index.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : []).catch(() => { factsIndex = null; return []; });
  const folders = new Map();
  function entryOf(id) {
    const folder = folders.get(id) || 'deep';
    if (!files.has(id)) files.set(id, fetch(`${folder}/${encodeURIComponent(id)}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .catch(e => { files.delete(id); throw e; }));
    return files.get(id);
  }
  /* the lesson's people from «Терең» that have a portrait, with their names in the site language */
  function peopleOf(entry) {
    const faces = new Map((window.TARIH_MEMORY_PEOPLE || []).map(p => [p.id, p]));
    return (entry?.people || []).map(id => faces.get(id)).filter(p => p?.art)
      .map(p => ({id: p.id, name: window.SANA_I18N?.ui ? window.SANA_I18N.ui(p.name) : p.name, image: `assets/${p.art}.webp`}));
  }
  /* keys for one view: no modifier keys, never while typing */
  const typing = e => e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input,select,textarea,[contenteditable="true"]');

  function switcher(id, view, rich) {
    const items = [['', pick('Мәтін', 'Текст', 'Text')], ['book', pick('Кітап', 'Книга', 'Book')],
      ...(rich ? [['cards', pick('Карточкалар', 'Карточки', 'Cards')], ['game', pick('Ойын', 'Игра', 'Game')]] : [])];
    return `<nav class="formats-switch" aria-label="${pick('Сабақ түрі', 'Вид урока', 'Lesson view')}">${items.map(([v, label]) =>
      `<a href="#lesson/${esc(id)}${v ? '/' + v : ''}"${v === view ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('')}</nav>`;
  }

  /* ---------- the book ---------- */
  const phone = () => matchMedia('(max-width: 650px), (max-height: 500px)').matches; // a phone held either way
  const endText = () => pick('Кітап бітті', 'Книга прочитана', 'The end of the book');
  const toQuestions = () => pick('Сабақ сұрақтарына өту', 'К вопросам урока', 'To the lesson questions');

  /* the book: pages with buttons on a computer, a reader over the whole screen on a phone */
  function book(ctx) {
    const {lesson, image, box, listen, alive, later} = ctx;
    let at = 0, pages = [], screens = 1, reader = null, onPhone = phone();
    const questions = () => {
      location.hash = '#lesson/' + lesson.id;
      setTimeout(() => document.getElementById('quiz')?.scrollIntoView({block: 'start'}), 60);
    };
    const closeReader = () => { reader?.remove(); reader = null; document.documentElement.classList.remove('reader-open'); };
    later(closeReader);

    /* ---- a computer: one page at a time ---- */
    const draw = () => {
      const pg = pages[at], last = at === pages.length - 1;
      const body = pg.kind === 'cover'
        ? `<figure class="book-cover">${image ? `<img src="${esc(image)}" alt="">` : ''}<figcaption><h2>${esc(pg.title)}</h2><p>${esc(pg.sub || '')}</p></figcaption></figure>`
        : `<article class="book-page">${pg.person ? `<figure class="book-person"><img src="${esc(pg.person.image)}" alt=""><figcaption>${esc(pg.person.name)}</figcaption></figure>` : ''}
            ${pg.h ? `<h2>${esc(pg.h)}</h2>` : ''}${pg.p.map(p => `<p>${esc(p)}</p>`).join('')}</article>`;
      box.innerHTML = `<div class="lbook">${body}
        ${last ? `<div class="book-end"><p>${endText()}</p><button type="button" class="btn">${toQuestions()}</button></div>` : ''}
        <div class="book-nav"><button type="button" class="outline-btn book-prev" ${at ? '' : 'disabled'}>← ${pick('Алдыңғы бет', 'Назад', 'Back')}</button>
        <span class="book-count" aria-live="polite">${at + 1} / ${pages.length}</span>
        <button type="button" class="btn book-next" ${last ? 'disabled' : ''}>${pick('Келесі бет', 'Дальше', 'Next')} →</button></div></div>`;
      box.querySelector('.book-prev').onclick = () => go(at - 1);
      box.querySelector('.book-next').onclick = () => go(at + 1);
      box.querySelector('.book-end button')?.addEventListener('click', questions);
    };

    /* ---- a phone: the text flows into columns as wide as the screen, one column is one page ---- */
    function drawReader() {
      document.documentElement.classList.add('reader-open');
      box.innerHTML = '';
      if (!reader) { reader = document.createElement('div'); document.body.append(reader); }
      const modes = ctx.rich && lang() !== 'en' && window.SANA_DEEP
        ? `<span class="reader-modes">${[['light', pick('Жеңіл', 'Кратко', 'Light')], ['deep', pick('Терең', 'Подробно', 'In depth')]].map(([m, label]) =>
          `<button type="button" data-mode="${m}" aria-pressed="${window.SANA_DEEP.mode() === m}">${label}</button>`).join('')}</span>` : '';
      const flow = pages.map(pg => pg.kind === 'cover'
        ? `<section class="reader-cover">${image ? `<img src="${esc(image)}" alt="">` : ''}<div><h1>${esc(pg.title)}</h1><p>${esc(pg.sub || '')}</p></div></section>`
        : `${pg.h ? `<h2>${esc(pg.h)}</h2>` : ''}${pg.person ? `<figure class="reader-person"><img src="${esc(pg.person.image)}" alt=""><figcaption>${esc(pg.person.name)}</figcaption></figure>` : ''}${pg.p.map(p => `<p>${esc(p)}</p>`).join('')}`).join('');
      reader.className = 'reader';
      reader.setAttribute('role', 'dialog');
      reader.setAttribute('aria-label', lesson.title);
      reader.setAttribute('data-i18n-skip', '');
      reader.innerHTML = `<div class="reader-top"><button type="button" class="reader-close" aria-label="${pick('Жабу', 'Закрыть', 'Close')}">✕</button>
          <span class="reader-title">${esc(lesson.title)}</span>${modes}</div>
        <div class="reader-progress"><span></span></div>
        <div class="reader-viewport"><div class="reader-flow">${flow}<section class="reader-end"><p>${endText()}</p><button type="button" class="btn">${toQuestions()}</button></section></div></div>
        <div class="reader-bottom"><button type="button" class="book-prev" aria-label="${pick('Алдыңғы бет', 'Назад', 'Back')}">←</button>
          <span class="book-count" aria-live="polite"></span><button type="button" class="book-next" aria-label="${pick('Келесі бет', 'Дальше', 'Next')}">→</button></div>`;
      reader.querySelector('.reader-close').onclick = () => { location.hash = '#lesson/' + lesson.id; };
      reader.querySelector('.book-prev').onclick = () => go(at - 1);
      reader.querySelector('.book-next').onclick = () => go(at + 1);
      reader.querySelector('.reader-end button').onclick = questions;
      reader.querySelectorAll('.reader-modes button').forEach(b => b.onclick = () => {
        window.SANA_DEEP.setMode(b.dataset.mode);
        window.SANA_DEEP.mount(lesson.id);
        dispatchEvent(new CustomEvent('sana:deepmode', {detail: {mode: b.dataset.mode}}));
      });
      const view = reader.querySelector('.reader-viewport');
      let touch = null, swiped = false;
      view.addEventListener('touchstart', e => { touch = e.touches[0].clientX; swiped = false; }, {passive: true});
      view.addEventListener('touchend', e => {
        if (touch === null) return;
        const dx = e.changedTouches[0].clientX - touch; touch = null;
        if (Math.abs(dx) > 40) { swiped = true; go(at + (dx < 0 ? 1 : -1)); }
      });
      view.addEventListener('click', e => {
        if (swiped) { swiped = false; return; }
        if (e.target.closest('button,a')) return;
        const r = view.getBoundingClientRect();
        go(at + (e.clientX - r.left < r.width / 3 ? -1 : 1));
      });
      measure(0);
    }
    /* columns are counted again after a resize; the reader keeps its share of the book */
    function measure(share) {
      const flow = reader?.querySelector('.reader-flow');
      if (!flow) return;
      const w = reader.querySelector('.reader-viewport').clientWidth;
      flow.style.columnWidth = w + 'px';
      flow.style.width = w + 'px';
      screens = Math.max(1, Math.round(flow.scrollWidth / w));
      at = Math.max(0, Math.min(screens - 1, Math.round(share * (screens - 1))));
      place();
    }
    function place() {
      const flow = reader.querySelector('.reader-flow'), w = flow.clientWidth;
      flow.style.transform = `translateX(${-at * w}px)`;
      reader.querySelector('.book-count').textContent = `${at + 1} / ${screens}`;
      reader.querySelector('.reader-progress span').style.width = `${100 * (at + 1) / screens}%`;
      reader.querySelector('.book-prev').disabled = at === 0;
      reader.querySelector('.book-next').disabled = at === screens - 1;
    }

    const go = n => {
      if (reader) { const next = Math.max(0, Math.min(screens - 1, n)); if (next !== at) { at = next; place(); } return; }
      const next = Math.max(0, Math.min(pages.length - 1, n));
      if (next === at) return;
      at = next; draw();
      box.querySelector('.lbook').scrollIntoView({block: 'nearest'});
    };
    const show = () => {
      if (!alive() || !pages.length) return;
      if (onPhone) drawReader();
      else { closeReader(); at = Math.min(at, pages.length - 1); draw(); }
    };
    async function build() {
      const deep = window.SANA_DEEP?.mode() === 'deep';
      let entry = null;
      if (ctx.rich) entry = await entryOf(lesson.id).catch(() => null);
      if (!alive()) return;
      pages = core().pages({lesson, entry, lang: lang(), deep, full: full(), people: peopleOf(entry)});
      at = 0;
      show();
    }
    listen(document, 'keydown', e => {
      if (typing(e) || !pages.length) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
      else if (e.key === 'Escape' && reader) location.hash = '#lesson/' + lesson.id;
    });
    listen(window, 'resize', () => {
      if (phone() !== onPhone) { onPhone = phone(); at = 0; show(); return; }
      if (reader) measure(screens > 1 ? at / (screens - 1) : 0);
    });
    listen(window, 'sana:deepmode', () => build());
    box.innerHTML = `<p class="formats-loading">…</p>`;
    build();
  }

  /* cards and the game need the «Терең» file and a registered student */
  async function withEntry(ctx, failText, then) {
    const {lesson, box, alive} = ctx;
    if (!full()) {
      box.innerHTML = `<div class="formats-register"><p>${pick('Карточкалар мен ойын тіркелгеннен кейін ашылады.', 'Карточки и игра откроются после регистрации.', 'Cards and the game open after you register.')}</p>
        <button type="button" class="btn">${pick('Тіркелу', 'Зарегистрироваться', 'Register')}</button></div>`;
      box.querySelector('.formats-register button').onclick = () => window.SANA_ONBOARD?.openAuth(true);
      return;
    }
    box.innerHTML = `<p class="formats-loading">…</p>`;
    let entry;
    try { entry = await entryOf(lesson.id); } catch { if (alive()) box.innerHTML = `<p class="formats-note">${failText}</p>`; return; }
    if (alive()) then(entry);
  }
  const earn = ref => window.SANA_COINS?.earn('game', ref);

  /* ---------- fact cards ---------- */
  function cardsView(ctx) {
    const {lesson, box, listen} = ctx;
    withEntry(ctx, pick('Карточкалар жүктелмеді. Интернетті тексеріп, бетті жаңартыңыз.', 'Карточки не загрузились. Проверьте интернет и обновите страницу.', 'The cards did not load.'), entry => {
      const L = lang() === 'ru' ? 'ru' : 'kk', deck = core().cards(entry, L);
      const KIND = {term: pick('Термин', 'Термин', 'Term'), date: pick('Дата', 'Дата', 'Date'), trap: pick('Есте сақта', 'Запомни', 'Remember')};
      let queue, shown, known, again, turned;
      const start = () => { queue = deck.map((_, i) => i); shown = 0; known = 0; again = new Set(); turned = false; draw(); };
      const size = t => t.length > 90 ? ' is-long' : t.length > 40 ? ' is-mid' : '';
      function draw() {
        if (!queue.length) return result();
        const c = deck[queue[0]], text = turned ? c.back : c.front;
        box.innerHTML = `<div class="cards"><div class="cards-top"><span class="card-count">${shown + 1} / ${shown + queue.length}</span></div>
          <button type="button" class="fact-card fact-${c.kind}${turned ? ' is-back' : ''}" aria-pressed="${turned}">
            <span class="fact-kind">${esc(KIND[c.kind])}</span><span class="fact-text${size(text)}">${esc(text)}</span>
            <span class="fact-hint">${turned ? '' : pick('Аудару үшін бас', 'Нажми, чтобы перевернуть', 'Tap to turn')}</span></button>
          <div class="cards-marks"><button type="button" class="outline-btn card-no">${pick('Білмеймін', 'Не знаю', 'I don\'t know')}</button>
          <button type="button" class="btn card-yes">${pick('Білемін', 'Знаю', 'I know')}</button></div></div>`;
        box.querySelector('.fact-card').onclick = flip;
        box.querySelector('.card-no').onclick = () => mark(false);
        box.querySelector('.card-yes').onclick = () => mark(true);
      }
      function flip() { turned = !turned; draw(); box.querySelector('.fact-card')?.focus({preventScroll: true}); }
      function mark(ok) {
        if (!queue.length) return;
        const i = queue.shift(), c = deck[i];
        shown++; turned = false;
        if (ok && !again.has(i)) known++;
        if (!ok && !again.has(i)) {
          again.add(i); queue.push(i);
          if (c.kind === 'term') window.SANA_MISTAKES?.addTerm(lesson.id, c.n, entry);
        }
        draw();
      }
      function result() {
        earn('cards');
        box.innerHTML = `<div class="cards-result"><h2>${pick('Білдің', 'Знаешь', 'You knew')}: ${known} / ${deck.length}</h2>
          <p>${pick('Білмеген терминдерді күнделікті тапсырма қайта сұрайды.', 'Незнакомые термины повторит ежедневное задание.', 'The daily homework will ask the terms you did not know.')}</p>
          <div class="cards-marks"><button type="button" class="outline-btn cards-again">${pick('Қайтадан', 'Ещё раз', 'Again')}</button>
          <a class="btn" href="#lesson/${esc(lesson.id)}/game">${pick('Ойынға өту', 'К игре', 'To the game')}</a></div></div>`;
        box.querySelector('.cards-again').onclick = start;
      }
      listen(document, 'keydown', e => {
        if (typing(e) || !queue.length) return;
        if (e.key === ' ' && !(e.target.closest?.('button,a') && !e.target.closest('.fact-card'))) { e.preventDefault(); flip(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); mark(false); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); mark(true); }
      });
      start();
    });
  }

  /* ---------- the topic game: «Ретімен қой», then «Сәйкестендір» ---------- */
  function gameView(ctx) {
    const {box} = ctx;
    withEntry(ctx, pick('Ойын жүктелмеді. Интернетті тексеріп, бетті жаңартыңыз.', 'Игра не загрузилась. Проверьте интернет и обновите страницу.', 'The game did not load.'), entry => {
      const L = lang() === 'ru' ? 'ru' : 'kk';
      let score, total;
      function start() {
        score = 0;
        const order = core().orderRound(entry.timeline, L);
        total = (order ? 4 : 0) + 4;
        order ? orderRound(order) : matchRound();
      }
      function orderRound(items) {
        let shown = core().shuffle(items.map((_, i) => i));
        while (shown.every((v, k) => v === k)) shown = core().shuffle(shown);
        const li = i => `<li data-i="${i}"><span class="order-text">${esc(items[i].text)}</span><span class="order-year" hidden>${esc(L === 'ru' ? core().ruDate(items[i].y) : items[i].y)}</span>
          <span class="order-moves"><button type="button" class="order-up" aria-label="${pick('Жоғары', 'Выше', 'Up')}">↑</button><button type="button" class="order-down" aria-label="${pick('Төмен', 'Ниже', 'Down')}">↓</button></span></li>`;
        box.innerHTML = `<div class="game"><h2>${pick('Ретімен қой', 'Расставь по порядку', 'Put in order')}</h2><p class="game-hint">${pick('Ерте болғаннан кейінгіге қарай орналастыр.', 'От самого раннего к самому позднему.', 'From the earliest to the latest.')}</p>
          <ol class="order-list">${shown.map(li).join('')}</ol><button type="button" class="btn order-check">${pick('Тексеру', 'Проверить', 'Check')}</button></div>`;
        const list = box.querySelector('.order-list');
        list.onclick = e => {
          const b = e.target.closest('.order-up,.order-down'), row = b?.closest('li');
          if (!row || list.classList.contains('is-checked')) return;
          if (b.classList.contains('order-up') && row.previousElementSibling) list.insertBefore(row, row.previousElementSibling);
          if (b.classList.contains('order-down') && row.nextElementSibling) list.insertBefore(row.nextElementSibling, row);
          b.focus();
        };
        box.querySelector('.order-check').onclick = () => {
          list.classList.add('is-checked');
          [...list.children].forEach((row, k) => { const ok = +row.dataset.i === k; if (ok) score++; row.classList.add(ok ? 'is-right' : 'is-wrong'); row.querySelector('.order-year').hidden = false; row.querySelectorAll('button').forEach(b => { b.disabled = true; }); });
          const next = document.createElement('button');
          next.type = 'button'; next.className = 'btn game-next'; next.textContent = pick('Келесі', 'Дальше', 'Next');
          next.onclick = matchRound;
          box.querySelector('.order-check').replaceWith(next);
          next.focus();
        };
      }
      function matchRound() {
        const pairs = core().matchRound(entry[L].terms), defs = core().shuffle(pairs.map((_, k) => k));
        box.innerHTML = `<div class="game"><h2>${pick('Сәйкестендір', 'Найди пару', 'Match')}</h2><p class="game-hint">${pick('Терминді, содан кейін оның мағынасын бас.', 'Нажми термин, затем его значение.', 'Tap a term, then its meaning.')}</p>
          <div class="match"><div class="match-col">${pairs.map(([t], k) => `<button type="button" class="match-term" data-k="${k}">${esc(t)}</button>`).join('')}</div>
          <div class="match-col">${defs.map(k => `<button type="button" class="match-def" data-k="${k}">${esc(pairs[k][1])}</button>`).join('')}</div></div></div>`;
        let picked = null, done = 0;
        const missed = new Set();
        box.querySelectorAll('.match-term').forEach(b => b.onclick = () => {
          box.querySelectorAll('.match-term').forEach(x => x.classList.toggle('is-picked', x === b));
          picked = b;
        });
        box.querySelectorAll('.match-def').forEach(b => b.onclick = () => {
          if (!picked) return;
          const k = picked.dataset.k;
          if (b.dataset.k === k) {
            if (!missed.has(k)) score++;
            [picked, b].forEach(x => { x.disabled = true; x.classList.remove('is-picked'); x.classList.add('is-done'); });
            picked = null;
            if (++done === pairs.length) result();
          } else {
            missed.add(k);
            b.classList.add('is-wrong');
            setTimeout(() => b.classList.remove('is-wrong'), 700);
          }
        });
      }
      function result() {
        earn('topic');
        const r = document.createElement('div');
        r.className = 'game-result';
        r.innerHTML = `<h2>${pick('Дұрыс', 'Верно', 'Right')}: ${score} / ${total}</h2><button type="button" class="btn game-again">${pick('Қайтадан ойнау', 'Сыграть ещё', 'Play again')}</button>`;
        box.querySelector('.game').append(r);
        r.querySelector('.game-again').onclick = start;
        r.scrollIntoView({block: 'nearest'});
      }
      start();
    });
  }

  const DRAW = {book, cards: cardsView, game: gameView};

  /* the switcher and the chosen view; returns what undoes it */
  function mount({lesson, image, stage}) {
    const slot = document.getElementById('formats-slot'), box = document.getElementById('formats-view');
    if (!slot || !box || !lesson) return () => {};
    let on = true;
    const cleanup = [];
    const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); cleanup.push(() => target.removeEventListener(type, fn, opts)); };
    const page = slot.closest('.lesson-page');
    const ask = VIEWS.includes(stage) ? stage : '';
    slot.innerHTML = switcher(lesson.id, ask === 'book' ? 'book' : '', false);
    const show = (view, rich) => {
      slot.innerHTML = switcher(lesson.id, view, rich);
      page?.classList.toggle('is-format', !!view);
      if (view) page?.setAttribute('data-format', view); else page?.removeAttribute('data-format');
      if (view) DRAW[view]?.({lesson, image, box, listen, alive: () => on, rich: rich === 'deep', later: f => cleanup.push(f)});
      else box.innerHTML = '';
    };
    /* 'deep' (a «Терең» file: the richer book, cards and the game), 'facts' (cards and the game) or '' (text and the book) */
    const kind = async () => {
      if (lang() === 'en') return '';
      if (window.SANA_DEEP && await window.SANA_DEEP.has(lesson.id)) return 'deep';
      return (await factsList()).includes(lesson.id) ? 'facts' : '';
    };
    if (ask) { page?.classList.add('is-format'); box.innerHTML = `<p class="formats-loading">…</p>`; } // no flash of the text
    kind().catch(() => '').then(rich => {
      if (!on) return;
      if (rich) folders.set(lesson.id, rich);
      show(ask === 'book' || (rich && DRAW[ask]) ? ask : '', rich);
    });
    return () => { on = false; cleanup.forEach(f => f()); };
  }

  window.SANA_FORMATS = {mount};
})();

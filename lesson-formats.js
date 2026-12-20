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
  /* deep/<id>.json, once a page */
  function entryOf(id) {
    if (!files.has(id)) files.set(id, fetch(`deep/${encodeURIComponent(id)}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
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
  function book(ctx) {
    const {lesson, image, box, listen, alive} = ctx;
    let at = 0, pages = [];
    const draw = () => {
      const pg = pages[at], last = at === pages.length - 1;
      const body = pg.kind === 'cover'
        ? `<figure class="book-cover">${image ? `<img src="${esc(image)}" alt="">` : ''}<figcaption><h2>${esc(pg.title)}</h2><p>${esc(pg.sub || '')}</p></figcaption></figure>`
        : `<article class="book-page">${pg.person ? `<figure class="book-person"><img src="${esc(pg.person.image)}" alt=""><figcaption>${esc(pg.person.name)}</figcaption></figure>` : ''}
            ${pg.h ? `<h2>${esc(pg.h)}</h2>` : ''}${pg.p.map(p => `<p>${esc(p)}</p>`).join('')}</article>`;
      box.innerHTML = `<div class="lbook">${body}
        ${last ? `<div class="book-end"><p>${pick('Кітап бітті', 'Книга прочитана', 'The end of the book')}</p><button type="button" class="btn">${pick('Сабақ сұрақтарына өту', 'К вопросам урока', 'To the lesson questions')}</button></div>` : ''}
        <div class="book-nav"><button type="button" class="outline-btn book-prev" ${at ? '' : 'disabled'}>← ${pick('Алдыңғы бет', 'Назад', 'Back')}</button>
        <span class="book-count" aria-live="polite">${at + 1} / ${pages.length}</span>
        <button type="button" class="btn book-next" ${last ? 'disabled' : ''}>${pick('Келесі бет', 'Дальше', 'Next')} →</button></div></div>`;
      box.querySelector('.book-prev').onclick = () => go(at - 1);
      box.querySelector('.book-next').onclick = () => go(at + 1);
      box.querySelector('.book-end button')?.addEventListener('click', () => {
        location.hash = '#lesson/' + lesson.id;
        setTimeout(() => document.getElementById('quiz')?.scrollIntoView({block: 'start'}), 60);
      });
      let touch = null;
      const page = box.querySelector('.book-cover, .book-page');
      page.addEventListener('touchstart', e => { touch = e.touches[0].clientX; }, {passive: true});
      page.addEventListener('touchend', e => { if (touch === null) return; const dx = e.changedTouches[0].clientX - touch; touch = null; if (Math.abs(dx) > 50) go(at + (dx < 0 ? 1 : -1)); });
    };
    const go = n => {
      const next = Math.max(0, Math.min(pages.length - 1, n));
      if (next === at) return;
      at = next; draw();
      box.querySelector('.lbook').scrollIntoView({block: 'nearest'});
    };
    async function build() {
      const deep = window.SANA_DEEP?.mode() === 'deep';
      let entry = null;
      if (ctx.rich) entry = await entryOf(lesson.id).catch(() => null);
      if (!alive()) return;
      pages = core().pages({lesson, entry, lang: lang(), deep, full: full(), people: peopleOf(entry)});
      at = Math.min(at, pages.length - 1);
      draw();
    }
    listen(document, 'keydown', e => {
      if (typing(e) || !pages.length) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
    });
    listen(window, 'sana:deepmode', () => { at = 0; build(); });
    box.innerHTML = `<p class="formats-loading">…</p>`;
    build();
  }

  const DRAW = {book};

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
      if (view) DRAW[view]?.({lesson, image, box, listen, alive: () => on, rich});
      else box.innerHTML = '';
    };
    const hasDeep = lang() !== 'en' && window.SANA_DEEP ? window.SANA_DEEP.has(lesson.id) : Promise.resolve(false);
    if (ask) { page?.classList.add('is-format'); box.innerHTML = `<p class="formats-loading">…</p>`; } // no flash of the text
    hasDeep.catch(() => false).then(rich => {
      if (!on) return;
      show(ask === 'book' || (rich && DRAW[ask]) ? ask : '', rich);
    });
    return () => { on = false; cleanup.forEach(f => f()); };
  }

  window.SANA_FORMATS = {mount};
})();

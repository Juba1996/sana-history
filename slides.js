'use strict';
/* Teacher slides: #slides/<id>[,<id>,<id>]/<kk|ru|en> shows 1–3 lessons as 16:9 slides (keys, clicks, swipes, full screen).
   The slides come from slides-core.js; slides-pptx.js puts the same list into a PowerPoint file.
   For anyone signed in with Google. The language is in the address: when it is not the site's, the site switches to it,
   because lesson translations work in the site's current language. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const LANGS = ['kk', 'ru', 'en'];
  const lessonById = id => (window.TARIH_CATEGORIES || []).flatMap(c => c.lessons).find(l => l.id === id);
  const inCourse = id => Boolean(window.TARIH_COURSE?.lessonLocation.get(id));
  const href = (ids, lang) => `#slides/${ids.join(',')}/${LANGS.includes(lang) ? lang : window.SANA_I18N?.lang || 'kk'}`;

  let deepIndex = null;
  const deepFiles = new Map();
  const deepOf = async id => {
    deepIndex ||= fetch('deep/index.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : []).catch(() => { deepIndex = null; return []; });
    if (!(await deepIndex).includes(id)) return null;
    if (!deepFiles.has(id)) deepFiles.set(id, fetch(`deep/${encodeURIComponent(id)}.json`).then(r => r.ok ? r.json() : null).catch(() => { deepFiles.delete(id); return null; }));
    return deepFiles.get(id);
  };
  /* the slides of these lessons in this language (the site must already be in it) */
  async function gather(ids, lang) {
    const items = [];
    for (const id of ids) {
      const original = lessonById(id);
      if (!original || !inCourse(id)) continue;
      const lesson = window.SANA_I18N?.lesson ? window.SANA_I18N.lesson(original) : original;
      const unit = window.TARIH_COURSE.lessonLocation.get(id).unit;
      const file = lang === 'en' ? null : await deepOf(id);
      const deep = file?.[lang]?.sections?.length ? {sections: file[lang].sections, terms: file[lang].terms || [], sources: file.sources || []} : null;
      const faces = new Map((window.TARIH_MEMORY_PEOPLE || []).map(p => [p.id, p]));
      const people = (file?.people || []).map(pid => faces.get(pid)).filter(p => p?.art)
        .map(p => ({name: window.SANA_I18N?.ui ? window.SANA_I18N.ui(p.name) : p.name, image: `assets/${p.art}.webp`}));
      items.push({lesson, art: `assets/${unit.art || 'history'}.webp`, deep, people});
    }
    return window.SANA_SLIDES_CORE.build(items, lang);
  }

  /* one slide into a .slides-stage */
  function draw(s, stage) {
    const list = xs => `<ul class="slide-bullets">${xs.map(b => `<li>${esc(b)}</li>`).join('')}</ul>`;
    const options = (s, reveal) => `<ol class="slide-options">${s.options.map((o, i) => `<li class="slide-option${reveal && i === s.correct ? ' is-right' : ''}">${esc(o)}</li>`).join('')}</ol>`;
    const body = {
      title: () => `<h1>${esc(s.title)}</h1><p class="slide-sub">${esc(s.sub)}</p>`,
      hook: () => `<h2>${esc(s.title)}</h2><p class="slide-hook">${esc(s.sub)}</p>`,
      text: () => `<h2>${esc(s.title)}</h2>${list(s.bullets)}`,
      people: () => `<h2>${esc(s.title)}</h2><div class="slide-people">${s.people.map(p => `<figure><img src="${esc(p.image)}" alt=""><figcaption>${esc(p.name)}</figcaption></figure>`).join('')}</div>`,
      terms: () => `<h2>${esc(s.title)}</h2><dl class="slide-terms">${s.terms.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>`,
      question: () => `<h2>${esc(s.title)}</h2><p class="slide-q">${esc(s.sub)}</p>${options(s, false)}`,
      answer: () => `<h2>${esc(s.title)}</h2><p class="slide-q">${esc(s.sub)}</p>${options(s, true)}<p class="slide-explain">${esc(s.explanation)}</p>`,
      sources: () => `<h2>${esc(s.title)}</h2><ul class="slide-sources">${s.sources.map(x => `<li>${esc(x.label)}${x.url ? `<small>${esc(x.url)}</small>` : ''}</li>`).join('')}</ul>`
    }[s.kind]();
    stage.innerHTML = `<article class="slide slide-${s.kind}" data-kind="${s.kind}">${s.kind === 'title' && s.image ? `<img class="slide-art" src="${esc(s.image)}" alt="">` : ''}
      <div class="slide-body">${body}</div><span class="slide-brand">SANA History</span></article>`;
  }

  let left = null; // the show just closed ({ids, lang, at, t}), so a re-render or a language change goes on from the same slide
  function render() {
    const main = document.getElementById('main');
    const [, idPart = '', langPart] = location.hash.slice(1).split('/');
    const ids = [...new Set(idPart.split(',').filter(Boolean))].slice(0, 3);
    const lang = LANGS.includes(langPart) ? langPart : window.SANA_I18N?.lang || 'kk';
    const title = pick('Презентация', 'Презентация', 'Slides');
    const back = ids.length === 1 && lessonById(ids[0]) ? '#lesson/' + ids[0] : '#class/-/slides';
    main.innerHTML = `<div class="slides-page" data-i18n-skip><p class="slides-msg">${pick('Жүктелуде…', 'Загрузка…', 'Loading…')}</p></div>`;
    const page = main.firstElementChild;
    let alive = true, at = 0, slides = [];
    const cleanup = [];
    const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); cleanup.push(() => target.removeEventListener(type, fn, opts)); };

    if (window.SANA_I18N && lang !== window.SANA_I18N.lang) {
      if (left?.ids === ids.join(',') && left.lang === lang && Date.now() - left.t < 1000) {
        // the site language was changed while this show was open: the show follows it, at the same slide
        left.t = Date.now();
        location.replace('#slides/' + ids.join(',') + '/' + window.SANA_I18N.lang);
        return {title, dispose: () => { alive = false; }};
      }
      setTimeout(() => { if (alive) window.SANA_I18N.setLang(lang); }, 0); // the site re-renders this page in that language
      return {title, dispose: () => { alive = false; }};
    }
    const resume = left?.ids === ids.join(',') && Date.now() - left.t < 1000 ? left.at : 0;
    left = null;
    const message = html => { page.innerHTML = `<div class="shell inner slides-note">${html}<p><a class="outline-btn" href="${back}">${pick('Артқа', 'Назад', 'Back')}</a></p></div>`; };
    (async () => {
      await window.SANA_AUTH?.ready;
      if (!alive) return;
      if (!window.SANA_AUTH?.user) {
        message(`<section class="slides-signin"><h1>${pick('Кіріңіз', 'Войдите', 'Please sign in')}</h1><p>${pick('Презентация Google арқылы кірген мұғалімге ашылады.', 'Презентация открывается учителю, вошедшему через Google.', 'Slides open for a teacher signed in with Google.')}</p>
          <button type="button" class="btn">${pick('Google арқылы кіру', 'Войти через Google', 'Sign in with Google')}</button></section>`);
        page.querySelector('.slides-signin button').onclick = () => window.SANA_AUTH?.signIn();
        return;
      }
      slides = await gather(ids, lang);
      if (!alive) return;
      if (!slides.length) { message(`<h1>${pick('Сабақ табылмады', 'Урок не найден', 'Lesson not found')}</h1>`); return; }
      page.innerHTML = `<div class="slides-bar"><a class="quiet-btn" href="${back}">← ${pick('Шығу', 'Выйти', 'Exit')}</a><span class="slide-count" aria-live="polite"></span>
        <span class="slides-tools"><button type="button" class="outline-btn" id="slides-full">${pick('Толық экран', 'Во весь экран', 'Full screen')}</button>
        <button type="button" class="btn" id="slides-download" ${window.SANA_SLIDES_PPTX ? '' : 'hidden'}>${pick('PowerPoint жүктеу', 'Скачать PowerPoint', 'Download PowerPoint')}</button></span></div>
        <div class="slides-stage" tabindex="-1"></div><p class="slides-hint">${pick('← → пернелері, басу немесе саусақпен сырғыту', 'Клавиши ← →, нажатие или свайп', 'Keys ← →, a click or a swipe')}</p><p class="slides-status" role="status"></p>`;
      const stage = page.querySelector('.slides-stage');
      const show = n => { at = Math.max(0, Math.min(slides.length - 1, n)); draw(slides[at], stage); page.querySelector('.slide-count').textContent = `${at + 1} / ${slides.length}`; };
      show(resume);
      listen(document, 'keydown', e => {
        if (e.target.closest?.('input,select,textarea')) return;
        if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); show(at + 1); }
        else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); show(at - 1); }
        else if (e.key === 'Home') show(0);
        else if (e.key === 'End') show(slides.length - 1);
      });
      stage.addEventListener('click', e => { const r = stage.getBoundingClientRect(); show(at + (e.clientX - r.left < r.width / 3 ? -1 : 1)); });
      let touch = null;
      stage.addEventListener('touchstart', e => { touch = e.touches[0].clientX; }, {passive: true});
      stage.addEventListener('touchend', e => { if (touch === null) return; const dx = e.changedTouches[0].clientX - touch; touch = null; if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1)); });
      page.querySelector('#slides-full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : page.requestFullscreen?.().catch(() => {});
      page.querySelector('#slides-download').onclick = e => window.SANA_SLIDES_PPTX?.download(slides, e.currentTarget, page.querySelector('.slides-status'));
      stage.focus({preventScroll: true});
      if (window.SANA_SLIDES_PPTX?.wanted(location.hash)) page.querySelector('#slides-download').click(); // opened from the teacher block to make a file
    })();
    return {title, dispose: () => { alive = false; if (slides.length) left = {ids: ids.join(','), lang, at, t: Date.now()}; cleanup.forEach(f => f()); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }};
  }

  P.register('slides', {nav: 'path', render});
  window.SANA_SLIDES = {gather, draw, href};
})();

'use strict';

/* Certificates for passed levels (SANA Плюс, server/certs.mjs).
   #certs       — every level of both tracks and each whole track: passed ones can be taken (Plus), issued ones opened;
                  the name is typed once; a form to check a number.
   #cert/<CODE> — the certificate itself, checked by the server, printable; opens for anyone, no sign-in. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const course = () => window.TARIH_COURSE;
  const CODE = /^SANA-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
  const dateOf = t => {
    const day = new Date(t + 5 * 3600e3).toISOString().slice(0, 10), lang = window.SANA_I18N?.lang || 'kk';
    return `${window.SANA_HOMEWORK_CORE?.dayText(day, lang) || day} ${day.slice(0, 4)}`;
  };
  const NOTE = () => pick('SANA History платформасының сертификаты. Мемлекеттік құжат емес.', 'Сертификат платформы SANA History. Не является государственным документом.', 'A SANA History platform certificate. Not a state document.');

  /* passed levels as the site counts them: in track order, up to the first gap (app.js readState) */
  function passedLocal() {
    let state = {};
    try { state = JSON.parse(localStorage.getItem('tarih-atlas-v1')) || {}; } catch {}
    const have = new Set(Array.isArray(state.passedUnits) ? state.passedUnits : []), out = new Set();
    for (const track of course()?.tracks || []) for (const u of track.units) { if (!have.has(u.id)) break; out.add(u.id); }
    return out;
  }
  function describe(ref) {
    const tracks = course()?.tracks || [];
    if (String(ref).startsWith('track:')) {
      const track = tracks.find(t => t.id === ref.slice(6));
      return {track: track?.name || ref, unit: null};
    }
    const track = tracks.find(t => t.units.some(u => u.id === ref));
    return {track: track?.name || '', unit: track?.units.find(u => u.id === ref)?.name || ref};
  }

  function sheet(cert, sample = false) {
    const {track, unit} = describe(cert.ref), link = `${location.origin}${location.pathname}#cert/${cert.code}`;
    return `<article class="cert-sheet${sample ? ' cert-sample' : ''}" aria-label="${esc(pick('Сертификат', 'Сертификат', 'Certificate'))}">
      <div class="cert-frame">
        <header class="cert-brand"><img src="assets/mark.svg" alt=""><span>SANA History</span></header>
        <p class="cert-kind">СЕРТИФИКАТ</p>
        <p class="cert-given">Осы сертификат беріледі</p>
        <p class="cert-name">${esc(cert.name)}</p>
        <p class="cert-for">${unit ? `«${esc(track)}» бағыты бойынша <b>«${esc(unit)}»</b> деңгейін сәтті аяқтағаны үшін`
          : `<b>«${esc(track)}»</b> бағытының барлық деңгейін сәтті аяқтағаны үшін`}</p>
        <dl class="cert-meta"><div><dt>Берілген күні</dt><dd>${esc(dateOf(cert.at))}</dd></div><div><dt>Нөмірі</dt><dd class="cert-code">${esc(cert.code)}</dd></div>
          <div class="cert-link"><dt>Тексеру</dt><dd>${esc(link)}</dd></div></dl>
        <p class="cert-note">SANA History платформасының сертификаты. Мемлекеттік құжат емес.</p>
      </div></article>`;
  }

  async function api(path, options) {
    const r = await fetch(path, {cache: 'no-store', credentials: 'same-origin', ...options});
    let body = {};
    try { body = await r.json(); } catch {}
    return {status: r.status, body};
  }

  const checkForm = () => `<form class="cert-check" novalidate><h2>${pick('Сертификатты тексеру', 'Проверить сертификат', 'Check a certificate')}</h2>
    <p>${pick('Сертификаттағы нөмірді енгізіңіз.', 'Введите номер с сертификата.', 'Type the number from the certificate.')}</p>
    <div class="cert-check-row"><input name="code" placeholder="SANA-XXXX-XXXX" autocomplete="off" aria-label="${esc(pick('Сертификат нөмірі', 'Номер сертификата', 'Certificate number'))}">
    <button type="submit" class="outline-btn">${pick('Тексеру', 'Проверить', 'Check')}</button></div></form>`;

  /* ---------- #certs ---------- */
  function renderList(_, ctx) {
    const {ic, crumbs} = ctx, main = document.getElementById('main');
    const title = pick('Сертификаттар', 'Сертификаты', 'Certificates');
    let alive = true, data = null, asking = null, msg = '', busy = false, typed = '';

    function rows(passed) {
      const issued = new Map((data.certs || []).map(c => [c.ref, c])), plus = data.plus > Date.now();
      const row = (ref, name, ok) => {
        const have = issued.get(ref);
        const action = have ? `<a class="btn" href="#cert/${esc(have.code)}">${pick('Ашу', 'Открыть', 'Open')}</a>`
          : ok && plus ? `<button type="button" class="btn" data-ref="${esc(ref)}"${busy ? ' disabled' : ''}>${pick('Алу', 'Получить', 'Get')}</button>`
          : ok ? `<span class="cert-state">${pick('Өтілді', 'Пройден', 'Passed')}</span>` : `<span class="cert-state">${pick('Әлі өтілмеген', 'Ещё не пройден', 'Not passed yet')}</span>`;
        return `<li class="cert-row${have ? ' cert-have' : ok ? ' cert-ready' : ' cert-locked'}"><span class="cert-row-icon">${ic(have ? 'award' : ok ? 'check' : 'lock')}</span>
          <span class="cert-row-name">${esc(name)}</span>${action}
          ${asking === ref ? nameForm() : ''}</li>`;
      };
      return (course()?.tracks || []).map(track => `<section class="cert-track"><h2>${esc(track.name)}</h2><ol class="cert-rows">
        ${track.units.map((u, i) => row(u.id, `${i + 1}. ${u.name}`, passed.has(u.id))).join('')}
        ${row('track:' + track.id, pick('Толық бағыт — барлық деңгей', 'Весь курс — все уровни', 'Whole track — every level'), track.units.every(u => passed.has(u.id)))}</ol></section>`).join('');
    }
    const nameForm = () => `<form class="cert-name-form" novalidate><label><span>${pick('Сертификатқа жазылатын аты-жөнің (бір рет жазылады, кейін өзгермейді)',
        'Имя и фамилия для сертификата (пишется один раз, потом не меняется)', 'Your full name for the certificate (written once, cannot change later)')}</span>
      <input name="name" maxlength="60" autocomplete="name" placeholder="${esc(pick('Мысалы: Айгерім Серікқызы', 'Например: Айгерим Сериккызы', 'For example: Aigerim Serikkyzy'))}"></label>
      <button type="submit" class="btn"${busy ? ' disabled' : ''}>${pick('Сертификат алу', 'Получить сертификат', 'Get the certificate')}</button></form>`;

    function body() {
      if (!data) return `<p class="cert-lead">${pick('Жүктеліп жатыр…', 'Загрузка…', 'Loading…')}</p>`;
      if (data.error === 'signed_out') return `<p class="cert-signin">${pick('Сертификат аккаунтқа беріледі. Алдымен мәзірдегі «Google арқылы кіру» батырмасымен кіріңіз.',
        'Сертификат выдаётся на аккаунт. Сначала войдите через Google в меню.', 'Certificates go to an account. Sign in with Google from the menu first.')}</p>${preview()}`;
      if (data.error) return `<p class="cert-lead">${pick('Қазір байланыс жоқ. Кейінірек қайталаңыз.', 'Нет связи. Попробуйте позже.', 'No connection right now. Try again later.')}</p>`;
      const plus = data.plus > Date.now();
      if (!plus && !(data.certs || []).length) return preview();
      return `<p class="cert-lead">${pick('Деңгей сынағын тапсырған әр деңгейге нөмірлі сертификат алуға болады. Мұғалім немесе мектеп оны нөмірі бойынша тексере алады.',
          'За каждый уровень со сданной проверкой можно получить сертификат с номером. Учитель или школа может проверить его по номеру.',
          'Get a numbered certificate for every level whose checkpoint you passed. A teacher or a school can check it by its number.')}</p>
        ${plus ? '' : `<p class="cert-lead">${pick('Плюс аяқталды: бұрынғы сертификаттар сақталады, жаңасын алу үшін Плюсты жаңартыңыз.', 'Плюс закончился: прежние сертификаты остаются, для новых продлите Плюс.', 'Plus has ended: earlier certificates stay; renew Plus for new ones.')} <a class="text-link" href="#plus">SANA Плюс</a></p>`}
        <p class="cert-msg" role="status">${esc(msg)}</p>${rows(passedLocal())}`;
    }
    function preview() {
      return `<section class="cert-preview"><p class="cert-lead">${pick('Деңгейді аяқтағанда — нөмірлі сертификат. Оны басып шығаруға немесе PDF етіп сақтауға болады, ал мұғалім нөмірі бойынша тексереді. Бұл — SANA Плюс мүмкіндігі.',
          'Закончил уровень — получи сертификат с номером. Его можно распечатать или сохранить в PDF, а учитель проверит по номеру. Это возможность SANA Плюс.',
          'Finish a level and get a numbered certificate. Print it or save it as PDF; a teacher checks it by number. Part of SANA Plus.')}</p>
        ${sheet({code: 'SANA-XXXX-XXXX', name: pick('Айгерім Серікқызы', 'Айгерим Сериккызы', 'Aigerim Serikkyzy'), ref: 'ancient', at: Date.now()}, true)}
        <div class="cert-actions"><a class="btn" href="#plus">${pick('SANA Плюс туралы', 'О SANA Плюс', 'About SANA Plus')}</a></div></section>`;
    }
    function draw() {
      if (!alive) return;
      main.innerHTML = `<div class="shell inner cert-page" data-i18n-skip>${crumbs([[pick('SANA Плюс', 'SANA Плюс', 'SANA Plus'), '#plus'], [title]])}
        <div class="eyebrow">${ic('award')} ${pick('SANA Плюс', 'SANA Плюс', 'SANA Plus')}</div><h1 class="page-title">${title}</h1>${body()}${checkForm()}</div>`;
      const input = main.querySelector('.cert-name-form input');
      if (input) { input.value = typed; input.focus({preventScroll: true}); }
    }
    async function load() {
      try {
        const r = await api('/api/certs');
        data = r.status === 401 ? {error: 'signed_out'} : r.status === 200 ? r.body : {error: 'unavailable'};
      } catch { data = {error: 'unavailable'}; }
      draw();
    }
    const ERRORS = {
      bad_name: () => pick('Аты-жөніңді әріптермен жаз: 2–60 таңба.', 'Напиши имя буквами: 2–60 символов.', 'Write your name in letters: 2–60 characters.'),
      name_required: () => pick('Аты-жөніңді жаз.', 'Напиши имя.', 'Write your name.'),
      not_passed: () => pick('Прогресс әлі сақталып жатыр. Бір минуттан соң қайталап көр.', 'Прогресс ещё сохраняется. Попробуй через минуту.', 'Your progress is still saving. Try again in a minute.'),
      plus_required: () => pick('Жаңа сертификат үшін SANA Плюс керек.', 'Для нового сертификата нужен SANA Плюс.', 'A new certificate needs SANA Plus.'),
      signed_out: () => pick('Алдымен аккаунтқа кіріңіз.', 'Сначала войдите в аккаунт.', 'Sign in first.')};
    async function issue(ref, name) {
      busy = true; msg = ''; draw();
      try { await window.SANA_AUTH?.flush?.(); } catch {}
      let r;
      try { r = await api('/api/certs', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(name === undefined ? {ref} : {ref, name})}); }
      catch { r = {status: 0, body: {}}; }
      busy = false;
      if (!alive) return;
      if (r.status === 200 && r.body.code) { location.hash = '#cert/' + r.body.code; return; }
      if (r.body.error === 'name_required') { asking = ref; msg = ''; draw(); return; }
      msg = (ERRORS[r.body.error] || (() => pick('Қазір байланыс жоқ. Кейінірек қайталаңыз.', 'Нет связи. Попробуйте позже.', 'No connection right now. Try again later.')))();
      draw();
    }
    function onClick(e) {
      const b = e.target.closest('button[data-ref]');
      if (!b || !main.contains(b) || busy) return;
      const ref = b.dataset.ref;
      if (!data.name) { asking = ref; msg = ''; draw(); return; }
      issue(ref);
    }
    function onSubmit(e) {
      const form = e.target.closest('form');
      if (!form || !main.contains(form)) return;
      e.preventDefault();
      if (form.matches('.cert-check')) { const code = form.elements.namedItem('code').value.trim().toUpperCase(); if (code) location.hash = '#cert/' + code; return; }
      if (form.matches('.cert-name-form') && asking && !busy) { typed = form.elements.namedItem('name').value; issue(asking, typed); }
    }
    main.addEventListener('click', onClick);
    main.addEventListener('submit', onSubmit);
    const onAuth = () => load();
    addEventListener('sana:authchange', onAuth);
    draw(); load();
    return {title, dispose: () => { alive = false; main.removeEventListener('click', onClick); main.removeEventListener('submit', onSubmit); removeEventListener('sana:authchange', onAuth); }};
  }

  /* ---------- #cert/<CODE> ---------- */
  function renderOne(id, ctx) {
    const {ic, crumbs} = ctx, main = document.getElementById('main');
    const code = String(id || '').trim().toUpperCase(), title = pick('Сертификат', 'Сертификат', 'Certificate');
    let alive = true, cert = null, state = 'loading';
    function draw() {
      if (!alive) return;
      let body;
      if (state === 'loading') body = `<p class="cert-lead">${pick('Тексеріліп жатыр…', 'Проверяем…', 'Checking…')}</p>`;
      else if (state === 'missing') body = `<p class="cert-missing">${pick(`«${esc(code)}» нөмірлі сертификат табылмады. Нөмірді тексеріңіз.`, `Сертификат с номером «${esc(code)}» не найден. Проверьте номер.`, `No certificate numbered «${esc(code)}» was found. Check the number.`)}</p>${checkForm()}`;
      else if (state === 'error') body = `<p class="cert-lead">${pick('Қазір байланыс жоқ. Кейінірек қайталаңыз.', 'Нет связи. Попробуйте позже.', 'No connection right now. Try again later.')}</p>`;
      else body = `<p class="cert-ok">${ic('check')} ${pick('Тексерілді: бұл сертификатты SANA History берген.', 'Проверено: этот сертификат выдан SANA History.', 'Checked: SANA History issued this certificate.')}</p>
        ${sheet(cert)}<div class="cert-actions"><button type="button" class="btn" data-act="print">${pick('Басып шығару / PDF', 'Печать / PDF', 'Print / PDF')}</button>
        <a class="outline-btn" href="#certs">${pick('Барлық сертификаттар', 'Все сертификаты', 'All certificates')}</a></div>
        <p class="cert-hint">${pick('PDF керек болса, басып шығару терезесінде «PDF ретінде сақтау» таңдаңыз.', 'Для PDF выберите «Сохранить как PDF» в окне печати.', 'For a PDF, choose «Save as PDF» in the print window.')} ${NOTE()}</p>`;
      main.innerHTML = `<div class="shell inner cert-page cert-one" data-i18n-skip>${crumbs([[pick('Сертификаттар', 'Сертификаты', 'Certificates'), '#certs'], [code || title]])}
        <h1 class="page-title cert-title">${title}</h1>${body}</div>`;
    }
    async function load() {
      if (!CODE.test(code)) { state = 'missing'; return draw(); }
      try {
        const r = await api('/api/certs/' + encodeURIComponent(code));
        if (r.status === 200 && r.body.code) { cert = r.body; state = 'ok'; } else state = r.status === 404 ? 'missing' : 'error';
      } catch { state = 'error'; }
      draw();
    }
    function onClick(e) { if (e.target.closest('[data-act="print"]')) window.print(); }
    function onSubmit(e) {
      const form = e.target.closest('form.cert-check');
      if (!form) return;
      e.preventDefault();
      const next = form.elements.namedItem('code').value.trim().toUpperCase();
      if (next) location.hash = '#cert/' + next;
    }
    main.addEventListener('click', onClick);
    main.addEventListener('submit', onSubmit);
    draw(); load();
    return {title, dispose: () => { alive = false; main.removeEventListener('click', onClick); main.removeEventListener('submit', onSubmit); }};
  }

  P.register('certs', {nav: 'pricing', render: renderList});
  P.register('cert', {nav: 'pricing', render: renderOne});
})();

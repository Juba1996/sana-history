'use strict';

/* #admin — registered users and their questionnaire answers (server/users.mjs).
   The server answers only for an email listed in the ADMIN_EMAILS secret; everyone else sees a short notice. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const day = t => t ? new Date(t).toLocaleDateString({kk: 'kk-KZ', ru: 'ru-RU', en: 'en-GB'}[window.SANA_I18N?.lang] || 'ru-RU', {day: '2-digit', month: '2-digit', year: 'numeric'}) : '—';
  let users = null, filter = '', plusText = null, plusMsg = '', who = null, whoMsg = '';

  function labels() {
    const q = window.SANA_ONBOARD?.choices?.() || {};
    const map = {};
    for (const [f, [, list]] of Object.entries(q)) map[f] = Object.fromEntries(list);
    return map;
  }
  function counts(list, field, L) {
    const c = {};
    for (const u of list) { const k = u[field] || '—'; c[k] = (c[k] || 0) + 1; }
    return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span class="adm-chip">${esc(L[field]?.[k] || k)} <b>${n}</b></span>`).join('');
  }
  function csv(L) {
    const head = ['name', 'email', 'registered', 'last_seen', 'role', 'grade', 'goal', 'region', 'source'];
    const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = users.map(u => [u.name, u.email, day(u.created), day(u.lastSeen), L.role?.[u.role] || u.role, u.grade, L.goal?.[u.goal] || u.goal, L.region?.[u.region] || u.region, L.source?.[u.source] || u.source].map(cell).join(','));
    const blob = new Blob(['\ufeff' + [head.join(','), ...rows].join('\r\n')], {type: 'text/csv;charset=utf-8'});
    const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: `sana-users-${new Date().toISOString().slice(0, 10)}.csv`});
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function draw(root, ic) {
    const L = labels(), f = filter.trim().toLowerCase();
    const list = f ? users.filter(u => `${u.name} ${u.email} ${L.region?.[u.region] || ''}`.toLowerCase().includes(f)) : users;
    const done = users.filter(u => u.role).length, week = users.filter(u => Date.now() - u.created < 7 * 864e5).length;
    const active = users.filter(u => Date.now() - u.lastSeen < 7 * 864e5).length, blocked = users.filter(u => u.blocked).length;
    root.innerHTML = `<div class="adm-stats"><div><b>${users.length}</b><span>${pick('тіркелген', 'зарегистрировано', 'registered')}</span></div><div><b>${done}</b><span>${pick('сауалнама толтырды', 'заполнили анкету', 'filled in the questionnaire')}</span></div><div><b>${week}</b><span>${pick('соңғы 7 күнде тіркелді', 'новых за 7 дней', 'new in the last 7 days')}</span></div><div><b>${active}</b><span>${pick('7 күнде кірді', 'заходили за 7 дней', 'active in the last 7 days')}</span></div><div><b>${blocked}</b><span>${pick('бұғатталған', 'заблокировано', 'blocked')}</span></div></div>
      <div class="adm-groups"><div><h3>${pick('Кім', 'Кто', 'Who')}</h3>${counts(users, 'role', L)}</div><div><h3>${pick('Мақсат', 'Цель', 'Goal')}</h3>${counts(users, 'goal', L)}</div><div><h3>${pick('Сынып', 'Класс', 'Grade')}</h3>${counts(users.filter(u => u.role === 'student'), 'grade', L)}</div>${users.some(u => u.region) ? `<div><h3>${pick('Өңір', 'Регион', 'Region')}</h3>${counts(users, 'region', L)}</div>` : ''}${users.some(u => u.source) ? `<div><h3>${pick('Қайдан білді', 'Откуда узнали', 'Heard from')}</h3>${counts(users, 'source', L)}</div>` : ''}</div>
      ${endingBox()}${oldAnswersBox()}${whoBox()}${plusBox()}
      <div class="adm-tools"><input type="search" class="adm-search" value="${esc(filter)}" placeholder="${pick('Аты, пошта немесе өңір', 'Имя, почта или регион', 'Name, email or region')}" aria-label="${pick('Іздеу', 'Поиск', 'Search')}"><button type="button" class="outline-btn adm-csv">${ic('collection')}${pick('CSV жүктеу', 'Скачать CSV', 'Download CSV')}</button><button type="button" class="outline-btn adm-reload">${pick('Жаңарту', 'Обновить', 'Refresh')}</button></div>
      <div class="adm-wrap"><table class="adm-table"><thead><tr><th>${pick('Аты', 'Имя', 'Name')}</th><th>Email</th><th>${pick('Тіркелді', 'Регистрация', 'Registered')}</th><th>${pick('Соңғы кіру', 'Последний вход', 'Last seen')}</th><th>${pick('Кім', 'Кто', 'Who')}</th><th>${pick('Сынып', 'Класс', 'Grade')}</th><th>${pick('Мақсат', 'Цель', 'Goal')}</th><th>${pick('Өңір', 'Регион', 'Region')}</th><th>${pick('Қайдан', 'Откуда', 'Source')}</th><th>${pick('Әрекет', 'Действия', 'Actions')}</th></tr></thead>
      <tbody>${list.map(u => `<tr${u.blocked ? ' class="adm-blocked"' : ''}><td>${esc(u.name || '—')}${u.admin ? ` <span class="adm-tag">${pick('әкімші', 'админ', 'admin')}</span>` : ''}${u.blocked ? ` <span class="adm-tag adm-tag-off">${pick('бұғатталған', 'заблокирован', 'blocked')}</span>` : ''}${u.plus > Date.now() ? ` <span class="adm-tag adm-tag-plus">${pick(`Плюс · ${day(u.plus)} дейін`, `Плюс до ${day(u.plus)}`, `Plus until ${day(u.plus)}`)}</span>` : ''}</td><td>${esc(u.email)}</td><td>${day(u.created)}</td><td>${day(u.lastSeen)}</td><td>${u.role ? esc(L.role?.[u.role] || u.role) : `<span class="adm-none">${pick('сауалнама жоқ', 'нет анкеты', 'no answers')}</span>`}</td><td>${esc(u.grade || '')}</td><td>${esc(L.goal?.[u.goal] || u.goal || '')}</td><td>${esc(L.region?.[u.region] || u.region || '')}</td><td>${esc(L.source?.[u.source] || u.source || '')}</td><td class="adm-act">${actions(u)}</td></tr>`).join('') || `<tr><td colspan="10">${pick('Ешкім табылмады', 'Никого не найдено', 'Nobody found')}</td></tr>`}</tbody></table></div>`;
    const search = root.querySelector('.adm-search');
    search.oninput = () => { filter = search.value; const pos = search.selectionStart; draw(root, ic); const s2 = root.querySelector('.adm-search'); s2.focus(); s2.setSelectionRange(pos, pos); };
    root.querySelector('.adm-csv').onclick = () => csv(L);
    root.querySelectorAll('.adm-act button').forEach(b => b.onclick = () => act(root, ic, b.dataset.id, b.dataset.do));
    root.querySelectorAll('select[data-do="plus"]').forEach(s => s.onchange = () => givePlus(root, ic, s.dataset.id, s.value));
    const text = root.querySelector('#adm-plus-text');
    if (text) {
      text.oninput = () => { plusText = text.value; };
      root.querySelector('.adm-plus-save').onclick = () => savePlusText(root);
    }
    const whoForm = root.querySelector('.adm-who');
    if (whoForm) {
      whoForm.oninput = () => { who = {operator: whoForm.elements.namedItem('operator').value, contact: whoForm.elements.namedItem('contact').value}; };
      whoForm.onsubmit = e => { e.preventDefault(); saveWho(root); };
    }
    const old = root.querySelector('.adm-old-drop');
    if (old) old.onclick = () => dropOld(root, ic, old);
    root.querySelector('.adm-reload').onclick = () => { users = null; load(root, ic); };
  }
  /* who answers for the data: shown on #privacy; typed here, never kept in the repository */
  function whoBox() {
    return `<form class="adm-plus-box adm-who"><h3>${pick('Деректерге жауапты тұлға', 'Ответственный за данные', 'Responsible for the data')}</h3>
      <p class="adm-note">${pick('«Деректерді қорғау» бетінде және ата-ананың келісім парағында барлығына көрінеді.', 'Это видят все на странице «Защита данных» и на листе согласия родителя.', 'Everyone sees this on the Data protection page and the parent’s consent sheet.')}</p>
      <label>${pick('Аты-жөні немесе ұйым', 'ФИО или организация', 'Name or organisation')}<input name="operator" maxlength="200" value="${esc(who?.operator || '')}"></label>
      <label>${pick('Хабарласу: пошта немесе Telegram', 'Связь: почта или Telegram', 'Contact: email or Telegram')}<input name="contact" maxlength="200" value="${esc(who?.contact || '')}"></label>
      <div class="adm-plus-row"><button class="btn">${pick('Сақтау', 'Сохранить', 'Save')}</button><span class="adm-who-msg" role="status">${esc(whoMsg)}</span></div></form>`;
  }
  async function saveWho(root) {
    const msg = root.querySelector('.adm-who-msg'), say = t => { whoMsg = t; msg.textContent = t; };
    try {
      const r = await fetch('/api/admin/privacy', {method: 'POST', cache: 'no-store', headers: {'content-type': 'application/json'}, body: JSON.stringify({operator: who?.operator || '', contact: who?.contact || ''})});
      if (!r.ok) throw new Error(String(r.status));
      who = await r.json();
      say(pick('Сақталды.', 'Сохранено.', 'Saved.'));
    } catch { say(pick('Сақталмады. Қайталап көріңіз.', 'Не сохранилось. Попробуйте ещё раз.', 'Not saved. Please try again.')); }
  }
  /* region and «how did you hear» are no longer asked; the owner removes the old answers after taking the CSV */
  function oldAnswersBox() {
    const n = users.filter(u => u.region || u.source).length;
    if (!n) return '';
    return `<section class="adm-plus-box adm-old"><h3>${pick('Ескі жауаптар', 'Старые ответы', 'Old answers')} <b>${n}</b></h3>
      <p class="adm-note">${pick('Өңір мен «қайдан білдіңіз» енді сұралмайды. Статистика керек болса, алдымен төмендегі CSV-ді жүктеп алыңыз, содан кейін өшіріңіз.', 'Регион и «откуда узнали» больше не спрашиваем. Если нужна статистика, сначала скачайте CSV ниже, потом удалите.', 'Region and “how did you hear” are no longer asked. If you need the statistics, download the CSV below first, then delete.')}</p>
      <button type="button" class="outline-btn adm-old-drop">${pick('Ескі жауаптарды өшіру', 'Удалить старые ответы', 'Delete the old answers')}</button></section>`;
  }
  async function dropOld(root, ic, button) {
    if (!confirm(pick('Барлық пайдаланушының өңірі мен «қайдан білді» жауабы өшіріледі. Қайтару мүмкін емес. CSV жүктеп алдыңыз ба?', 'У всех пользователей удалятся регион и «откуда узнали». Вернуть нельзя. CSV уже скачали?', 'The region and “how did you hear” answers of all users are deleted for good. Have you downloaded the CSV?'))) return;
    button.disabled = true;
    try {
      for (let i = 0; i < 30; i++) {
        const r = await fetch('/api/admin/old-answers', {method: 'DELETE', cache: 'no-store'});
        if (!r.ok) throw new Error(String(r.status));
        if (!(await r.json()).left) break;
      }
      for (const u of users) { u.region = null; u.source = null; }
    } catch { alert(pick('Әрекет орындалмады. Қайталап көріңіз.', 'Не получилось. Попробуйте ещё раз.', 'That did not work. Please try again.')); }
    draw(root, ic);
  }
  /* whose Plus ends within a week or ended in the last week: nobody else reminds them to pay */
  function endingBox() {
    const now = Date.now(), end = u => u.plus || u.plusEnded || 0;
    const list = users.filter(u => u.plusEnded || (u.plus > now && u.plus - now < 7 * 864e5)).sort((a, b) => end(a) - end(b));
    if (!list.length) return '';
    return `<section class="adm-plus-box adm-ending"><h3>${pick('Плюс аяқталуда', 'Плюс заканчивается', 'Plus is ending')} <b>${list.length}</b></h3>
      <ul>${list.map(u => `<li><b>${esc(u.name || '—')}</b> <span>${esc(u.email)}</span> <em${u.plusEnded ? ' class="adm-ended"' : ''}>${u.plusEnded ? pick(`${day(u.plusEnded)} аяқталды`, `закончился ${day(u.plusEnded)}`, `ended ${day(u.plusEnded)}`) : pick(`${day(u.plus)} дейін`, `до ${day(u.plus)}`, `until ${day(u.plus)}`)}</em></li>`).join('')}</ul></section>`;
  }
  /* a typo in the name a student typed for their certificates (server/certs.mjs) */
  async function certName(u) {
    const url = `/api/admin/users/${encodeURIComponent(u.id)}/cert-name`;
    try {
      const r = await fetch(url, {cache: 'no-store'});
      if (r.status === 404) { alert(pick('Бұл оқушыда әзірге сертификат жоқ.', 'У этого ученика пока нет сертификатов.', 'This student has no certificates yet.')); return; }
      if (!r.ok) throw new Error(String(r.status));
      const now = await r.json();
      const name = prompt(pick(`Сертификаттағы аты-жөні (сертификат саны: ${now.count}). Барлығында өзгереді, нөмірлері қалады.`, `Имя в сертификатах (их: ${now.count}). Изменится во всех, номера останутся.`, `Name on the certificates (${now.count}). It changes on all of them; the numbers stay.`), now.name);
      if (name === null || name.trim() === now.name) return;
      const w = await fetch(url, {method: 'POST', cache: 'no-store', headers: {'content-type': 'application/json'}, body: JSON.stringify({name})});
      if (w.status === 400) { alert(pick('Аты-жөнін әріптермен жазыңыз: 2–60 таңба.', 'Напишите имя буквами: 2–60 символов.', 'Write the name in letters: 2–60 characters.')); return; }
      if (!w.ok) throw new Error(String(w.status));
      const done = await w.json();
      alert(pick(`Өзгертілді: ${done.name}`, `Исправлено: ${done.name}`, `Changed: ${done.name}`));
    } catch { alert(pick('Әрекет орындалмады. Қайталап көріңіз.', 'Не получилось. Попробуйте ещё раз.', 'That did not work. Please try again.')); }
  }
  /* SANA Плюс is paid by hand for now: the admin writes how to pay (shown on #plus) and switches Plus on per user */
  function plusBox() {
    return `<section class="adm-plus-box"><h3>${pick('SANA Плюс: қалай төлеу керек', 'SANA Плюс: как оплатить', 'SANA Plus: how to pay')}</h3>
      <p class="adm-note">${pick('Бұл мәтін «Плюс» бетінде көрінеді: аударым нөмірі, сома, түсініктемеге не жазу керек.', 'Этот текст видят на странице «Плюс»: номер для перевода, сумма, что написать в комментарии.', 'Shown on the Plus page: where to transfer, the amount, what to write in the comment.')}</p>
      <textarea id="adm-plus-text" rows="3" maxlength="1500" aria-label="${pick('Төлем мәтіні', 'Текст об оплате', 'Payment text')}">${esc(plusText ?? '')}</textarea>
      <div class="adm-plus-row"><button type="button" class="btn adm-plus-save">${pick('Сақтау', 'Сохранить', 'Save')}</button><span class="adm-plus-msg" role="status">${esc(plusMsg)}</span></div></section>`;
  }
  async function savePlusText(root) {
    const msg = root.querySelector('.adm-plus-msg'), say = t => { plusMsg = t; msg.textContent = t; };
    try {
      const r = await fetch('/api/admin/plus-text', {method: 'POST', cache: 'no-store', headers: {'content-type': 'application/json'}, body: JSON.stringify({text: plusText ?? ''})});
      if (!r.ok) throw new Error(String(r.status));
      plusText = (await r.json()).text;
      say(pick('Сақталды.', 'Сохранено.', 'Saved.'));
    } catch { say(pick('Сақталмады. Қайталап көріңіз.', 'Не сохранилось. Попробуйте ещё раз.', 'Not saved. Please try again.')); }
  }
  async function givePlus(root, ic, id, value) {
    const u = users.find(x => x.id === id), months = Number(value);
    if (!u || value === '') return;
    if (!months && !confirm(pick(`${u.name || u.email}: Плюсты өшіру керек пе?`, `Отключить Плюс у ${u.name || u.email}?`, `Switch Plus off for ${u.name || u.email}?`))) { draw(root, ic); return; }
    try {
      const r = await fetch(`/api/admin/users/${encodeURIComponent(id)}/plus`, {method: 'POST', cache: 'no-store', headers: {'content-type': 'application/json'}, body: JSON.stringify({months})});
      if (!r.ok) throw new Error(String(r.status));
      u.plus = (await r.json()).plus;
      u.plusEnded = 0;
    } catch { alert(pick('Әрекет орындалмады. Қайталап көріңіз.', 'Не получилось. Попробуйте ещё раз.', 'That did not work. Please try again.')); }
    draw(root, ic);
  }
  function actions(u) {
    if (!u.id) return '';
    const id = esc(u.id);
    const plus = `<select class="adm-plus" data-id="${id}" data-do="plus" aria-label="SANA Плюс"><option value="">${pick('Плюс…', 'Плюс…', 'Plus…')}</option>
      ${[1, 3, 12].map(m => `<option value="${m}">+${m} ${pick('ай', m === 1 ? 'месяц' : m === 3 ? 'месяца' : 'месяцев', m === 1 ? 'month' : 'months')}</option>`).join('')}
      ${u.plus > Date.now() ? `<option value="0">${pick('Плюсты өшіру', 'Отключить Плюс', 'Switch Plus off')}</option>` : ''}</select>`;
    /* a checked teacher gets weekly teacher coins for the AI helpers (#teacher-ai); an admin may mark themselves too */
    const teacher = `<button type="button" class="adm-btn${u.teacher ? ' adm-btn-on' : ''}" data-id="${id}" data-do="teacher" aria-pressed="${Boolean(u.teacher)}" title="${pick('Тексерілген мұғалім: ИИ көмекшісіне апта сайын 200 монета', 'Проверенный учитель: 200 монет в неделю на ИИ-помощника', 'Checked teacher: 200 coins a week for the AI helper')}">${pick('Мұғалім', 'Учитель', 'Teacher')} ${u.teacher ? '✓' : '+'}</button>`;
    const cert = `<button type="button" class="adm-btn" data-id="${id}" data-do="cert-name">${pick('Сертификат аты', 'Имя в сертификате', 'Certificate name')}</button>`;
    if (u.admin) return plus + teacher + cert;
    return plus + teacher + cert + `<button type="button" class="adm-btn" data-id="${id}" data-do="${u.blocked ? 'unblock' : 'block'}">${u.blocked ? pick('Ашу', 'Разблокировать', 'Unblock') : pick('Бұғаттау', 'Заблокировать', 'Block')}</button><button type="button" class="adm-btn adm-btn-danger" data-id="${id}" data-do="delete">${pick('Жою', 'Удалить', 'Delete')}</button>`;
  }
  async function act(root, ic, id, what) {
    const u = users.find(x => x.id === id);
    if (!u) return;
    if (what === 'cert-name') return certName(u);
    if (what === 'teacher') {
      try {
        const r = await fetch(`/api/admin/users/${encodeURIComponent(id)}/teacher`, {method: 'POST', cache: 'no-store', headers: {'content-type': 'application/json'}, body: JSON.stringify({verified: !u.teacher})});
        if (!r.ok) throw new Error(String(r.status));
        u.teacher = (await r.json()).teacher;
        draw(root, ic);
      } catch { alert(pick('Әрекет орындалмады. Қайталап көріңіз.', 'Не получилось. Попробуйте ещё раз.', 'That did not work. Please try again.')); }
      return;
    }
    const who = `${u.name || '—'} (${u.email})`;
    const ask = {
      block: pick(`${who} бұғаттау керек пе? Ол сайттан шығарылады және қайта кіре алмайды.`, `Заблокировать ${who}? Пользователь выйдет из аккаунта и не сможет войти снова.`, `Block ${who}? They are signed out and cannot sign in again.`),
      unblock: pick(`${who} бұғаттан шығару керек пе?`, `Разблокировать ${who}?`, `Unblock ${who}?`),
      delete: pick(`${who} жою керек пе? Аккаунт, сауалнама, прогресс, монеталар, сертификаттар және (мұғалім болса) сыныптары оқушылардың нәтижелерімен бірге өшіріледі. Ол қайта тіркеле алады.`, `Удалить ${who}? Удалятся запись, анкета, прогресс, монеты, сертификаты и (если это учитель) его классы с результатами учеников. Пользователь сможет зарегистрироваться заново.`, `Delete ${who}? Their record, answers, progress, coins, certificates and (for a teacher) their classes with the students’ results are removed. They can register again.`)
    }[what];
    if (!ask || !confirm(ask)) return;
    try {
      const r = await fetch(`/api/admin/users/${encodeURIComponent(id)}${what === 'delete' ? '' : '/block'}`, what === 'delete'
        ? {method: 'DELETE', cache: 'no-store'}
        : {method: 'POST', cache: 'no-store', headers: {'content-type': 'application/json'}, body: JSON.stringify({blocked: what === 'block'})});
      if (!r.ok) throw new Error(String(r.status));
      if (what === 'delete') users = users.filter(x => x.id !== id); else u.blocked = what === 'block';
      draw(root, ic);
    } catch { alert(pick('Әрекет орындалмады. Қайталап көріңіз.', 'Не получилось. Попробуйте ещё раз.', 'That did not work. Please try again.')); }
  }
  async function load(root, ic) {
    root.innerHTML = `<p class="adm-note">…</p>`;
    try {
      const r = await fetch('/api/admin/users', {cache: 'no-store'});
      if (r.status === 401) { root.innerHTML = `<p class="adm-note">${pick('Алдымен Google арқылы кіріңіз.', 'Сначала войдите через Google.', 'Sign in with Google first.')}</p>`; return; }
      if (r.status === 403) { root.innerHTML = `<p class="adm-note">${pick('Бұл бет тек әкімшіге ашық.', 'Эта страница доступна только администратору.', 'This page is for administrators only.')}</p>`; return; }
      if (!r.ok) throw new Error(String(r.status));
      users = (await r.json()).users || [];
      if (!who) who = await fetch('/api/privacy', {cache: 'no-store'}).then(x => x.ok ? x.json() : null).catch(() => null);
      if (plusText === null) plusText = await fetch('/api/plus', {cache: 'no-store'}).then(x => x.ok ? x.json() : {}).then(x => x.text || '').catch(() => '');
      draw(root, ic);
    } catch { root.innerHTML = `<p class="adm-note">${pick('Тізімді жүктеу мүмкін болмады.', 'Не удалось загрузить список.', 'Could not load the list.')}</p>`; }
  }
  function render(_, ctx) {
    const main = document.getElementById('main');
    main.innerHTML = `<div class="shell inner adm" data-i18n-skip>${ctx.crumbs([[pick('Пайдаланушылар', 'Пользователи', 'Users')]])}<h1 class="page-title">${pick('Тіркелген пайдаланушылар', 'Зарегистрированные пользователи', 'Registered users')}</h1><p class="adm-note"><a class="text-link" href="#comics-admin">${pick('Комикстер редакторы', 'Редактор комиксов', 'Comics editor')}</a></p><div id="adm-root"></div></div>`;
    const root = main.querySelector('#adm-root');
    users ? draw(root, ctx.ic) : load(root, ctx.ic);
    return {title: pick('Пайдаланушылар', 'Пользователи', 'Users')};
  }
  P.register('admin', {nav: 'home', render});
})();

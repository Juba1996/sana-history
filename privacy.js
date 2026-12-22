'use strict';

/* #privacy        — «Деректерді қорғау»: what the site keeps about a person, why, where, who sees it; download and erase (server/privacy.mjs).
   #privacy/parent — a consent sheet for a parent to print and sign.
   The texts must stay true: change them together with what the server stores, and raise CONSENT_VERSION in server/users.mjs. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  let who = null;
  const loadWho = async () => { if (who) return who; try { const r = await fetch('/api/privacy', {cache: 'no-store'}); if (r.ok) who = await r.json(); } catch {} return who || {}; };

  /* what, why, how long */
  const KEPT = () => [
    [pick('Google аккаунтынан: аты-жөні, пошта, сурет', 'Из Google-аккаунта: имя, почта, фото', 'From your Google account: name, email, picture'),
      pick('Аккаунтқа кіру үшін', 'Чтобы войти в аккаунт', 'To sign you in'), pick('Аты мен пошта — аккаунт өшірілгенше; сурет — кіру мерзімі біткенше (30 күн)', 'Имя и почта — пока не удалён аккаунт; фото — пока действует вход (30 дней)', 'Name and email until the account is deleted; the picture while you are signed in (30 days)')],
    [pick('Қысқа сауалнама: кім екеніңіз, сынып, мақсат', 'Короткая анкета: кто вы, класс, цель', 'Short questionnaire: who you are, grade, goal'),
      pick('Сабақты деңгейге сай көрсету, сайтты жақсарту', 'Чтобы показать уроки по уровню и улучшать сайт', 'To show lessons at your level and improve the site'), pick('Аккаунт өшірілгенше', 'Пока не удалён аккаунт', 'Until the account is deleted')],
    [pick('Оқу барысы: өткен сабақтар, тест жауаптары, ұпайлар, Сана-коин, сатып алынған заттар', 'Учёба: пройденные уроки, ответы в тестах, очки, Сана-коины, покупки в магазине', 'Learning: finished lessons, test answers, points, Sana-coins, shop items'),
      pick('Прогресс жоғалмай, басқа құрылғыда да ашылуы үшін', 'Чтобы прогресс не пропал и открывался на другом устройстве', 'So progress is not lost and opens on another device'), pick('Аккаунт өшірілгенше', 'Пока не удалён аккаунт', 'Until the account is deleted')],
    [pick('Сынып: оқушы жазған аты, сынақ, үй тапсырмасы және сайыс нәтижелері', 'Класс: имя, которое ввёл ученик, результаты тестов, домашних заданий и битв', 'Class: the name the student typed, results of tests, homework and battles'),
      pick('Мұғалім нәтижені көруі үшін', 'Чтобы учитель видел результаты', 'So the teacher can see the results'), pick('Оқушы сыныптан шыққанша немесе мұғалім сыныпты өшіргенше; аяқталған сайыстар кестесі — сынып өшірілгенше', 'Пока ученик не вышел из класса или учитель не удалил класс; таблицы прошедших битв — пока не удалён класс', 'Until the student leaves or the teacher deletes the class; tables of finished battles until the class is deleted')],
    [pick('Сертификат: аты-жөні, деңгей, күні, нөмірі', 'Сертификат: имя, уровень, дата, номер', 'Certificate: name, level, date, number'),
      pick('Сертификатты тексеру үшін. Нөмірін білетін кез келген адам аты-жөнін көреді', 'Чтобы сертификат можно было проверить. Имя видит любой, кто знает номер', 'So it can be checked. Anyone who knows the number sees the name'), pick('Аккаунт өшірілгенше', 'Пока не удалён аккаунт', 'Until the account is deleted')],
    [pick('SANA Плюс мерзімі', 'Срок SANA Плюс', 'SANA Plus end date'),
      pick('Қосымша мүмкіндіктерді ашу үшін. Карта деректерін сайт сұрамайды және сақтамайды', 'Чтобы открыть доп. возможности. Данные карты сайт не спрашивает и не хранит', 'To open the extra features. The site never asks for or keeps card details'), pick('Аккаунт өшірілгенше', 'Пока не удалён аккаунт', 'Until the account is deleted')],
    [pick('Кіру белгісі (cookie) және ЖИ-ге қойылған сұрақтар саны', 'Метка входа (cookie) и число вопросов к ИИ за день', 'Sign-in cookie and the number of AI questions per day'),
      pick('Аккаунтта қалу және күндік шекті санау үшін. Сұрақтың мәтінін біз сақтамаймыз', 'Чтобы не входить заново и считать дневной лимит. Текст вопросов мы не храним', 'To keep you signed in and count the daily limit. We do not keep the text of the questions'), pick('Cookie — 30 күн, сан — 2 күн', 'Cookie — 30 дней, число — 2 дня', 'Cookie 30 days, the number 2 days')]
  ];
  const SHARED = () => [
    ['Google', pick('Аккаунтқа кіруді тексереді.', 'Проверяет вход в аккаунт.', 'Checks your sign-in.')],
    ['Cloudflare', pick('Сайт пен деректер осы компанияның серверлерінде тұр. Серверлер Қазақстаннан тыс жерде.', 'Сайт и данные лежат на серверах этой компании. Серверы находятся за пределами Казахстана.', 'The site and the data are on this company’s servers, outside Kazakhstan.')],
    ['Google Gemini', pick('Gemini арқылы ЖИ-сұхбатта немесе қатені талдауда жазғаныңыз Google-ге жіберіледі: атыңыз бен поштаңызды біз қоспаймыз. Тегін кілт қолданылса, Google мәтінді өз қызметін жақсартуға пайдалана алады. Ол жерге аты-жөні, мекенжай, телефон сияқты жеке мәлімет жазбаңыз.', 'То, что вы пишете в ИИ-беседе или разборе ошибок через Gemini, уходит в Google; ваше имя и почту мы не добавляем. Если ключ бесплатный, Google может использовать текст для улучшения своих сервисов. Не пишите туда личное: имя, адрес, телефон.', 'What you write in the AI chat or mistake review through Gemini goes to Google; we do not add your name or email. With a free key Google may use the text to improve its services. Do not write anything personal there: name, address, phone.')],
    ['Hugging Face', pick('Qolda көмекшісін таңдасаңыз, модель файлы осы сайттан жүктеледі. Сұрақтарыңыз құрылғыдан шықпайды.', 'Если выбрать помощника Qolda, файл модели скачивается с этого сайта. Вопросы не покидают устройство.', 'If you choose the Qolda helper, its model file is downloaded from this site. Your questions stay on the device.')],
    [pick('Мұғалім', 'Учитель', 'Teacher'), pick('Сыныбына қосылған оқушының жазған атын және нәтижелерін көреді. Поштасын көрмейді.', 'Видит имя, которое ввёл ученик своего класса, и его результаты. Почту не видит.', 'Sees the name a student of the class typed and their results, not the email.')],
    [pick('Сайт иесі', 'Владелец сайта', 'Site owner'), pick('Тіркелгендердің тізімін көреді: аты, пошта, сауалнама, кірген күні, Плюс мерзімі.', 'Видит список зарегистрированных: имя, почта, анкета, дата входа, срок Плюса.', 'Sees the list of registered users: name, email, questionnaire, last visit, Plus end date.')]
  ];

  const whoHtml = w => `<dl class="prv-who"><div><dt>${pick('Жауапты тұлға', 'Ответственный', 'Responsible')}</dt><dd>${w.operator ? esc(w.operator) : pick('жақында жазылады', 'скоро укажем', 'to be added soon')}</dd></div>
    <div><dt>${pick('Хабарласу', 'Связаться', 'Contact')}</dt><dd>${w.contact ? esc(w.contact) : pick('жақында жазылады', 'скоро укажем', 'to be added soon')}</dd></div></dl>`;

  function mine() {
    const user = window.SANA_AUTH?.user, inClass = window.SANA_CLASS?.joined?.();
    const cls = inClass ? `<p>${pick('Сіз сыныпқа код арқылы қосылғансыз. Сыныптан шықсаңыз, атыңыз бен нәтижелеріңіз мұғалім тізімінен өшіріледі.', 'Вы вошли в класс по коду. Если выйти из класса, ваше имя и результаты удалятся из списка учителя.', 'You joined a class with a code. If you leave it, your name and results are removed from the teacher’s list.')} <button type="button" class="outline-btn" data-class-act="leave">${pick('Сыныптан шығу', 'Выйти из класса', 'Leave the class')}</button></p>` : '';
    if (!user) return `<p>${pick('Аккаунтқа кірмесеңіз, прогресс тек осы браузерде сақталады. Деректерді жүктеу немесе өшіру үшін аккаунтқа кіріңіз.', 'Без входа прогресс хранится только в этом браузере. Чтобы скачать или удалить данные аккаунта, войдите в него.', 'Without signing in, progress stays only in this browser. Sign in to download or delete your account data.')}</p>${cls}`;
    return `<p>${pick('Аккаунт', 'Аккаунт', 'Account')}: <b>${esc(user.email)}</b></p>
      <div class="prv-actions"><button type="button" class="btn" data-prv="download">${pick('Деректерімді жүктеу', 'Скачать мои данные', 'Download my data')}</button>
      <button type="button" class="outline-btn prv-danger" data-prv="erase">${pick('Аккаунтты өшіру', 'Удалить аккаунт', 'Delete my account')}</button></div>
      <p class="prv-msg" role="status"></p>${cls}`;
  }
  async function download(msg) {
    msg.textContent = '…';
    try {
      const r = await fetch('/api/account/data', {cache: 'no-store'});
      if (!r.ok) throw new Error(String(r.status));
      const blob = new Blob([JSON.stringify(await r.json(), null, 2)], {type: 'application/json'});
      const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: 'sana-history-my-data.json'});
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      msg.textContent = pick('Файл жүктелді.', 'Файл скачан.', 'The file is downloaded.');
    } catch { msg.textContent = pick('Жүктелмеді. Кейінірек қайталап көріңіз.', 'Не получилось скачать. Попробуйте позже.', 'Could not download. Please try later.'); }
  }
  async function erase(msg, button) {
    if (!confirm(pick('Аккаунт толық өшіріледі: прогресс, Сана-коин, сертификаттар, Плюс, ал мұғалім болсаңыз — сыныптарыңыз бен оқушылардың нәтижелері. Қайтару мүмкін емес. Өшіру керек пе?',
      'Аккаунт удалится полностью: прогресс, Сана-коины, сертификаты, Плюс, а если вы учитель — ваши классы и результаты учеников. Вернуть нельзя. Удалить?',
      'The account is deleted completely: progress, Sana-coins, certificates, Plus and, if you are a teacher, your classes with the students’ results. This cannot be undone. Delete?'))) return;
    button.disabled = true; msg.textContent = '…';
    if (await window.SANA_AUTH.erase()) {
      alert(pick('Аккаунт пен барлық дерек өшірілді.', 'Аккаунт и все данные удалены.', 'The account and all its data are deleted.'));
      location.hash = '#home'; location.reload(); return;
    }
    button.disabled = false;
    msg.textContent = pick('Өшірілмеді. Қайталап көріңіз.', 'Не удалилось. Попробуйте ещё раз.', 'Not deleted. Please try again.');
  }

  function page(ctx) {
    const main = document.getElementById('main'), title = pick('Деректерді қорғау', 'Защита данных', 'Data protection');
    main.innerHTML = `<div class="shell inner prv" data-i18n-skip>${ctx.crumbs([[pick('Жоба және дереккөздер', 'О проекте', 'About'), '#about'], [title]])}<h1 class="page-title">${title}</h1>
      <p class="prv-lead">${pick('SANA History сіз туралы не сақтайды, не үшін және оны қалай өшіруге болады — қарапайым тілмен.', 'Что SANA History хранит о вас, зачем и как это удалить — простыми словами.', 'What SANA History keeps about you, why, and how to delete it — in plain words.')}</p>
      <ul class="prv-short"><li>${pick('Жарнама да, жарнамалық бақылау да жоқ. Деректерді сатпаймыз.', 'Нет рекламы и рекламной слежки. Данные не продаём.', 'No ads and no ad tracking. We do not sell data.')}</li>
        <li>${pick('Мекенжай, телефон, мектеп, ЖСН сұрамаймыз.', 'Не спрашиваем адрес, телефон, школу и ИИН.', 'We do not ask for an address, phone, school or national ID.')}</li>
        <li>${pick('Барлығын осы бетте өзіңіз жүктеп, өшіре аласыз.', 'Всё можно самому скачать и удалить на этой странице.', 'You can download and delete everything yourself on this page.')}</li></ul>
      <section class="prv-box prv-mine"><h2>${pick('Менің деректерім', 'Мои данные', 'My data')}</h2><div data-mine>${mine()}</div></section>
      <section class="prv-box"><h2>${pick('Не сақтаймыз', 'Что храним', 'What we keep')}</h2><div class="prv-list">${KEPT().map(([what, why, time]) => `<article><h3>${what}</h3><p>${why}.</p><small>${pick('Мерзімі', 'Срок', 'How long')}: ${time}.</small></article>`).join('')}</div>
        <p class="prv-note">${pick('2026 жылғы 22 желтоқсанға дейін тіркелгендерден өңір мен сайт туралы қайдан білгені де сұралған. Қазір ол сұралмайды, ескі жауаптарды өшіріп жатырмыз.', 'У тех, кто зарегистрировался до 22 декабря 2026 года, спрашивали ещё регион и откуда узнали о сайте. Теперь не спрашиваем, старые ответы удаляем.', 'Those who registered before 22 December 2026 were also asked for their region and how they heard about the site. We no longer ask; the old answers are being removed.')}</p></section>
      <section class="prv-box"><h2>${pick('Кім көреді және кімге беріледі', 'Кто видит и кому передаём', 'Who sees it and who receives it')}</h2><dl class="prv-shared">${SHARED().map(([n, t]) => `<div><dt>${n}</dt><dd>${t}</dd></div>`).join('')}</dl></section>
      <section class="prv-box"><h2>${pick('18-ге толмағандар', 'Если вам нет 18', 'If you are under 18')}</h2>
        <p>${pick('Аккаунт ашу немесе сыныпқа қосылу үшін ата-анаңыздың не қамқоршыңыздың келісімі керек. Осы бетті бірге оқып шығыңыз.', 'Чтобы завести аккаунт или войти в класс, нужно согласие родителя или опекуна. Прочитайте эту страницу вместе.', 'To open an account or join a class you need a parent’s or guardian’s consent. Read this page together.')}</p>
        <p><a class="outline-btn" href="#privacy/parent">${pick('Ата-анаға арналған келісім парағы', 'Лист согласия для родителя', 'Consent sheet for a parent')}</a></p></section>
      <section class="prv-box"><h2>${pick('Сіздің құқықтарыңыз', 'Ваши права', 'Your rights')}</h2><p>${pick('Деректеріңізді көре аласыз, түзетуді сұрай аласыз, келісімді кез келген уақытта қайтарып алып, бәрін өшіре аласыз. Аккаунтты осы беттен бірден өшіруге болады. Өзіңіз істей алмасаңыз, бізге жазыңыз — 15 жұмыс күні ішінде орындаймыз.', 'Вы можете посмотреть свои данные, попросить исправить их, в любой момент отозвать согласие и всё удалить. Аккаунт удаляется сразу с этой страницы. Если не получается самому, напишите нам — сделаем в течение 15 рабочих дней.', 'You can see your data, ask to correct it, withdraw consent at any time and delete everything. The account is deleted at once from this page. If you cannot do it yourself, write to us and we will do it within 15 working days.')}</p>
        <div data-who>${whoHtml({})}</div></section>
      <p class="prv-note">${pick('Жаңартылған күні: 2026 жылғы 22 желтоқсан. Маңызды өзгеріс болса, келісімді қайта сұраймыз.', 'Обновлено 22 декабря 2026 года. При важных изменениях спросим согласие заново.', 'Updated 22 December 2026. If anything important changes, we will ask for consent again.')}</p></div>`;
    let alive = true;
    const box = main.querySelector('[data-mine]');
    const refresh = () => { box.innerHTML = mine(); };
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-prv]'), msg = box.querySelector('.prv-msg');
      if (b?.dataset.prv === 'download') download(msg);
      if (b?.dataset.prv === 'erase') erase(msg, b);
    });
    let shown = window.SANA_AUTH?.user?.email;
    const onAuth = () => { const now = window.SANA_AUTH?.user?.email; if (now !== shown) { shown = now; refresh(); } };
    addEventListener('sana:authchange', onAuth);
    loadWho().then(w => { if (alive) main.querySelector('[data-who]').innerHTML = whoHtml(w); });
    return {title, dispose() { alive = false; removeEventListener('sana:authchange', onAuth); }};
  }

  function parentSheet(ctx) {
    const main = document.getElementById('main'), title = pick('Ата-ананың келісімі', 'Согласие родителя', 'Parent’s consent');
    const line = label => `<p class="prv-line"><span></span><small>${label}</small></p>`;
    const draw = w => `<h1>${pick('Баланың дербес деректерін жинауға және өңдеуге келісім', 'Согласие на сбор и обработку персональных данных ребёнка', 'Consent to collecting and processing a child’s personal data')}</h1>
      ${line(pick('Ата-ананың немесе қамқоршының аты-жөні', 'ФИО родителя или опекуна', 'Full name of the parent or guardian'))}${line(pick('Баланың аты-жөні, сыныбы', 'ФИО ребёнка, класс', 'Child’s full name and grade'))}
      <p>${pick('Балам SANA History (', 'Я согласен (согласна), чтобы мой ребёнок пользовался учебным сайтом SANA History (', 'I agree that my child uses the SANA History learning site (')}${esc(location.host)}${pick(') оқу сайтын қолданғанына және сайттың мына деректерді сақтап, өңдегеніне келісемін:', ') и чтобы сайт хранил и обрабатывал такие данные:', ') and that the site keeps and processes this data:')}</p>
      <ul><li>${pick('аты-жөні, Google поштасы мен суреті (аккаунтпен кірсе) немесе сыныпқа кіргенде жазған аты;', 'имя, почта и фото Google (если входит через аккаунт) или имя, введённое при входе в класс;', 'name, Google email and picture (with an account) or the name typed when joining a class;')}</li>
        <li>${pick('сыныбы және оқу мақсаты;', 'класс и цель учёбы;', 'grade and learning goal;')}</li><li>${pick('оқу барысы, тест, үй тапсырмасы және сайыс нәтижелері;', 'прогресс, результаты тестов, домашних заданий и битв;', 'progress, results of tests, homework and battles;')}</li>
        <li>${pick('сертификаттағы аты-жөні (нөмірін білетін адамға көрінеді).', 'имя на сертификате (видно тем, кто знает номер).', 'the name on a certificate (visible to anyone who knows its number).')}</li></ul>
      <p>${pick('<b>Мақсаты:</b> оқыту, прогресті сақтау, нәтижені мұғалімге көрсету.', '<b>Цель:</b> обучение, сохранение прогресса, показ результатов учителю.', '<b>Purpose:</b> learning, keeping progress, showing results to the teacher.')}
        ${pick('<b>Мерзімі:</b> аккаунт өшірілгенше немесе келісім қайтарылғанша.', '<b>Срок:</b> до удаления аккаунта или отзыва согласия.', '<b>Term:</b> until the account is deleted or consent is withdrawn.')}</p>
      <p>${pick('Деректердің Қазақстаннан тыс Cloudflare серверлерінде сақталатынын, ал бала Gemini көмекшісіне жазған мәтіннің Google-ге жіберілетінін білемін. Деректер көпшілікке жарияланбайды және сатылмайды.', 'Я знаю, что данные хранятся на серверах Cloudflare за пределами Казахстана, а текст, который ребёнок пишет помощнику Gemini, уходит в Google. Данные не публикуются для всех и не продаются.', 'I know that the data is kept on Cloudflare servers outside Kazakhstan and that text the child writes to the Gemini helper goes to Google. The data is not published to everyone or sold.')}</p>
      <p>${pick('Келісімді кез келген уақытта қайтарып алып, деректерді өшіруді талап ете аламын.', 'Я могу в любой момент отозвать согласие и потребовать удалить данные.', 'I can withdraw this consent at any time and ask for the data to be deleted.')}</p>
      ${whoHtml(w)}<div class="prv-sign">${line(pick('Күні', 'Дата', 'Date'))}${line(pick('Қолы', 'Подпись', 'Signature'))}</div>`;
    main.innerHTML = `<div class="shell inner prv prv-parent" data-i18n-skip>${ctx.crumbs([[pick('Деректерді қорғау', 'Защита данных', 'Data protection'), '#privacy'], [title]])}
      <p class="prv-tools"><button type="button" class="btn" data-print>${pick('Басып шығару', 'Распечатать', 'Print')}</button> <span>${pick('Мұғалім сыныпқа таратып, қол қойылған парақтарды өзінде сақтай алады.', 'Учитель может раздать листы классу и хранить подписанные у себя.', 'A teacher can hand these out and keep the signed sheets.')}</span></p>
      <article class="prv-sheet">${draw({})}</article></div>`;
    main.querySelector('[data-print]').onclick = () => print();
    let alive = true;
    loadWho().then(w => { if (alive) main.querySelector('.prv-sheet').innerHTML = draw(w); });
    return {title, dispose() { alive = false; }};
  }
  P.register('privacy', {nav: 'home', render: (id, ctx) => id === 'parent' ? parentSheet(ctx) : page(ctx)});
})();

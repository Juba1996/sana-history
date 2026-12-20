'use strict';

/* «Тарифтер» — how SANA History is funded. Students use everything free; paid plans are for families, schools and museums.
   Nothing is locked: paid plans are announced (pilot / coming soon), applications go to a Google Form. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const p = arr => pick(...arr);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  /* Google Form for school / museum applications; the buttons stay hidden while it is empty. */
  const LEAD_FORM_URL = 'https://docs.google.com/forms/d/1pOIhF3XUvU-g9de4dJYGq90NnsQ1iuuqLk2BIAYT2Hk/viewform';

  const PLANS = [
    {id: 'student', icon: 'diamond', featured: true,
      name: ['Оқушы', 'Ученик', 'Student'], who: ['Мектеп оқушылары', 'Школьники', 'School students'],
      price: ['0 ₸', '0 ₸', '0 ₸'], per: ['әрқашан', 'навсегда', 'forever'],
      badge: ['Қазір қолжетімді', 'Доступно сейчас', 'Available now'],
      items: [['Барлық сабақтар, карталар, уақыт сызығы', 'Все уроки, карты и лента времени', 'All lessons, maps and the timeline'],
        ['Ойындар, викториналар, комикстер', 'Игры, викторины, комиксы', 'Games, quizzes and comics'],
        ['Бейнероликтер үш тілде', 'Видео на трёх языках', 'Videos in three languages'],
        ['3D қалалар: Түркістан, Отырар, Сауран', '3D-города: Туркестан, Отрар, Сауран', '3D cities: Turkestan, Otrar, Sauran'],
        ['ҰБТ режимі: сынақ тест, қателерді талдау, даталар тренажёры', 'Режим ЕНТ: пробный тест, разбор ошибок, тренажёр дат', 'UNT mode: mock tests, review of mistakes, a dates trainer'],
        ['Тұлғамен ЖИ-сұхбат (өз Gemini кілтіңмен)', 'ИИ-интервью с личностью (со своим ключом Gemini)', 'AI interviews with historical figures (with your own Gemini key)'],
        ['Google арқылы кіру: прогресс кез келген құрылғыда', 'Вход через Google: прогресс на любом устройстве', 'Sign in with Google: progress on any device']]},
    {id: 'plus', icon: 'spark', link: '#plus',
      name: ['Плюс', 'Плюс', 'Plus'], who: ['Оқушы немесе отбасы', 'Ученик или семья', 'A student or a family'],
      price: ['990 ₸', '990 ₸', '990 ₸'], per: ['айына', 'в месяц', 'per month'],
      badge: ['Қазір қолжетімді', 'Доступно сейчас', 'Available now'],
      items: [['Тегін жоспардағының бәрі', 'Всё из бесплатного плана', 'Everything in the free plan'],
        ['ЖИ-сұхбат өз кілтісіз — күніне 30 жауап', 'ИИ-интервью без своего ключа — 30 ответов в день', 'AI interviews without your own key — 30 answers a day'],
        ['ҰБТ-ға жеке дайындық жоспары: күн сайынғы тапсырма, апта сайын жаңарады', 'Личный план подготовки к ЕНТ: задание на каждый день, обновляется каждую неделю', 'A personal UNT study plan: a task every day, renewed every week'],
        ['Аяқталған деңгейлерге нөмірлі сертификат', 'Сертификаты с номером за пройденные уровни', 'Numbered certificates for completed levels'],
        ['Жақында: жаңа 3D қалаларға ерте қолжетімділік', 'Скоро: ранний доступ к новым 3D-городам', 'Soon: early access to new 3D cities']]},
    {id: 'center', icon: 'scroll', lead: true, try: '#ent',
      name: ['ҰБТ оқу орталығы', 'Учебный центр ЕНТ', 'UNT tutoring centre'], who: ['ҰБТ-ға дайындайтын орталықтар мен репетиторлар', 'Центры подготовки к ЕНТ и репетиторы', 'UNT prep centres and tutors'],
      price: ['500 ₸', '500 ₸', '500 ₸'], per: ['оқушыға / айына', 'за ученика в месяц', 'per student a month'],
      badge: ['Пилот — тегін', 'Пилот — бесплатно', 'Pilot — free'],
      items: [['Топтың барлық оқушыларына Плюс', 'Плюс для всех учеников группы', 'Plus for every student in the group'],
        ['Тарихтан ҰБТ сынақ тесттері мен даталар тренажёры', 'Пробные тесты ЕНТ по истории и тренажёр дат', 'UNT history mock tests and the dates trainer'],
        ['Оқытушыға: топтың нәтижелері мен әлсіз тақырыптары', 'Для преподавателя: результаты группы и слабые темы', 'For the teacher: group results and weak topics'],
        ['Бір айлық пилот: тарих балын пилотқа дейін және кейін өлшейміз', 'Месячный пилот: замеряем балл по истории до и после', 'A one-month pilot: history scores measured before and after']]},
    {id: 'school', icon: 'people', lead: true,
      name: ['Мектеп', 'Школа', 'School'], who: ['Мектептер мен тарих мұғалімдері', 'Школы и учителя истории', 'Schools and history teachers'],
      price: ['1 000 ₸', '1 000 ₸', '1 000 ₸'], per: ['оқушыға / жылына', 'за ученика в год', 'per student a year'],
      badge: ['Пилот — тегін', 'Пилот — бесплатно', 'Pilot — free'],
      items: [['Сыныптағы оқушылардың бәріне Плюс', 'Плюс для всех учеников класса', 'Plus for every student in the class'],
        ['Мұғалім кабинеті: сыныптар мен тапсырмалар', 'Кабинет учителя: классы и задания', 'Teacher dashboard: classes and assignments'],
        ['Әр оқушы мен сынып бойынша есептер', 'Отчёты по каждому ученику и классу', 'Reports for each student and class'],
        ['Сабаққа дайын материалдар мен жоспарлар', 'Готовые материалы и планы к урокам', 'Ready-made lesson materials and plans']]},
    {id: 'museum', icon: 'architecture', lead: true,
      name: ['Мұражай және туризм', 'Музей и туризм', 'Museums & tourism'], who: ['Мұражайлар, қорықтар, туроператорлар', 'Музеи, заповедники, туроператоры', 'Museums, heritage sites, tour operators'],
      price: ['Келісім бойынша', 'По договорённости', 'By agreement'], per: ['', '', ''],
      badge: ['Серіктестік', 'Партнёрство', 'Partnership'],
      items: [['Сіздің брендіңіздегі 3D экскурсиялар', '3D-экскурсии под вашим брендом', '3D tours under your brand'],
        ['Нысандардағы QR-гидтер', 'QR-гиды на объектах', 'QR guides on site'],
        ['Қазақ, орыс, ағылшын тілдері', 'Казахский, русский, английский', 'Kazakh, Russian and English'],
        ['Жаңа нысандардың реконструкциясы', 'Реконструкция новых объектов', 'Reconstructions of new sites']]}
  ];

  function render(_, ctx) {
    const {ic, crumbs} = ctx, main = document.getElementById('main');
    const title = pick('Тарифтер', 'Тарифы', 'Plans');
    const apply = plan => (plan.lead && LEAD_FORM_URL
      ? `<a class="btn plan-cta" href="${esc(LEAD_FORM_URL)}" target="_blank" rel="noopener noreferrer">${ic('external')} ${pick('Өтінім қалдыру', 'Оставить заявку', 'Apply')}</a>` : '')
      + (plan.link ? `<a class="btn plan-cta" href="${esc(plan.link)}">${pick('Толығырақ', 'Подробнее', 'Learn more')}</a>` : '')
      + (plan.try ? `<a class="outline-btn plan-try" href="${esc(plan.try)}">${pick('ҰБТ режимін көру', 'Посмотреть режим ЕНТ', 'See the UNT mode')}</a>` : '');
    main.innerHTML = `<div class="shell inner pricing-page" data-i18n-skip>${crumbs([[pick('Жоба және дереккөздер', 'О проекте', 'About'), '#about'], [title]])}
      <div class="eyebrow">${ic('award')} SANA History</div><h1 class="page-title">${title}</h1>
      <p class="pricing-lead"><strong>${pick('Оқушыларға — әрқашан тегін.', 'Для учеников — бесплатно навсегда.', 'Free for students, forever.')}</strong>
        ${pick('Жобаны мектептер, отбасылар мен серіктестер қолдайды: олар оқушылардың тегін қолжетімділігін сақтауға көмектеседі.', 'Проект поддерживают школы, семьи и партнёры — так доступ для учеников остаётся бесплатным.', 'Schools, families and partners support the project, which keeps it free for students.')}</p>
      <div class="plan-grid">${PLANS.map(plan => `<article class="plan${plan.featured ? ' plan-featured' : ''}">
        <span class="plan-badge">${esc(p(plan.badge))}</span>
        <div class="plan-head"><span class="plan-icon">${ic(plan.icon)}</span><div><h2>${esc(p(plan.name))}</h2><small>${esc(p(plan.who))}</small></div></div>
        <div class="plan-price${p(plan.per) ? '' : ' plan-price-text'}"><strong>${esc(p(plan.price))}</strong>${p(plan.per) ? `<span>${esc(p(plan.per))}</span>` : ''}</div>
        <ul>${plan.items.map(item => `<li>${esc(p(item))}</li>`).join('')}</ul>${apply(plan)}</article>`).join('')}</div>
      <section class="pricing-more pricing-unt"><h2>${pick('Неге алдымен ҰБТ орталықтары?', 'Почему сначала центры подготовки к ЕНТ?', 'Why UNT tutoring centres first?')}</h2>
        <p>${pick('«Қазақстан тарихы» — ҰБТ-дағы міндетті пән, оны жыл сайын 200 мыңнан астам талапкер тапсырады. Орталықтар шешімді тез қабылдайды, ал нәтижені тарих балы арқылы өлшеуге болады.', '«История Казахстана» — обязательный предмет ЕНТ, его каждый год сдают более 200 тысяч абитуриентов. Центры решают быстро, а результат можно измерить баллом по истории.', 'History of Kazakhstan is a compulsory UNT subject taken by more than 200,000 applicants a year. Centres decide quickly, and the result can be measured by the history score.')}</p></section>
      <section class="pricing-more"><h2>${pick('Тағы қаржыландыру көздері', 'Другие источники финансирования', 'Other funding')}</h2>
        <p>${pick('Білім беру гранттары мен мемлекеттік бағдарламалар, тарих пен мәдениетті қолдайтын компаниялардың демеушілігі.', 'Образовательные гранты и государственные программы, спонсорство компаний, которые поддерживают историю и культуру.', 'Education grants and public programmes, and sponsorship from companies that support history and culture.')}</p></section>
      <p class="pricing-note">${pick('Ақылы жоспарлар әлі іске қосылған жоқ, бағалар пилот кезінде нақтыланады. Қазір сайттағының бәрі тегін.', 'Платные планы ещё не запущены, цены уточняются во время пилота. Сейчас всё на сайте бесплатно.', 'Paid plans have not launched yet; prices will be set during the pilot. Everything on the site is free today.')}</p></div>`;
    return {title};
  }
  P.register('pricing', {nav: 'pricing', render});
  window.SANA_PRICING = {PLANS, LEAD_FORM_URL};
})();

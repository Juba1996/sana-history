'use strict';

/* «Жоба және дереккөздер» page: mission, target audience, survey results and team.
   Texts are written in all three languages here (pick), so the site-wide translator skips them. */
(() => {
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  /* Link to the Google Form. Leave empty to hide the button. */
  const SURVEY_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSdgBRwnw42Zv8nOrh5GBfzjNDZXptz-QU0fM2xBeFStlpFzuw/viewform';
  /* Team members: {name, role: [kk, ru, en], photo?: 'assets/…', link?: 'https://…'}. Leave empty to hide the block. */
  const TEAM = [
    {name: 'Шәкен Санжар', role: ['Негізін қалаушы, команда капитаны, негізгі спикер', 'Основатель, капитан команды, главный спикер', 'Founder, Team Captain & Lead Speaker']},
    {name: 'Мейрамбек Зере', role: ['Креативті стратег, қосалқы спикер', 'Креативный стратег, со-спикер', 'Creative Strategist & Co-Speaker']},
    {name: 'Қайрлы Жубаныш', role: ['Академиялық тәлімгер', 'Академический наставник', 'Academic Mentor']},
    {name: 'Тулемисова Айдана', role: ['Тең негізін қалаушы, креативті стратег', 'Сооснователь, креативный стратег', 'Co-Founder & Creative Strategist']},
    {name: 'Сакіш Әлихан', role: ['Техникалық жетекші, бас әзірлеуші', 'Технический лидер, ведущий разработчик', 'Technical Lead & Lead Developer']}
  ];

  /* Survey of school students, 116 answers, 10–11 December 2026. Asks are counted from the closed answers:
     visual and game = preferred format (q9), videos, figures and maps = wanted functions (q8), dates = difficulties (q4). */
  const SURVEY = {total: 116, dates: ['2026 жылғы желтоқсан', 'декабрь 2026', 'December 2026'],
    grades: ['5–11 сынып оқушылары: 9–10 сынып — 51, 11 сынып — 27, 5–6 сынып — 27, 7–8 сынып — 11', 'ученики 5–11 классов: 9–10 класс — 51, 11 класс — 27, 5–6 класс — 27, 7–8 класс — 11', 'students in grades 5–11: grades 9–10 — 51, grade 11 — 27, grades 5–6 — 27, grades 7–8 — 11'],
    stats: [
      [91, ['Қазақстан тарихын интерактивті форматта оқығысы келеді', 'хотят изучать историю Казахстана в интерактивном формате', 'want to learn Kazakhstan’s history in an interactive format']],
      [106, ['интерактивті платформа тарихты жақсырақ түсінуге көмектеседі деп санайды', 'считают, что интерактивная платформа поможет лучше понять историю', 'believe an interactive platform would help them understand history better']],
      [99, ['мұндай платформаны аптасына кемінде бір рет қолданар еді', 'пользовались бы такой платформой хотя бы раз в неделю', 'would use such a platform at least once a week']],
      [67, ['басты қиындық — ақпараттың көптігі мен даталарды жаттау', 'главная трудность — большой объём информации и запоминание дат', 'say the main difficulty is the sheer amount of information and memorising dates']]
    ],
    /* what students asked for → where SANA History answers it */
    asks: [
      [['Көбірек көрнекі материал (23 оқушы)', 'Больше визуальных материалов (23 ученика)', 'More visual materials (23 students)'],
        ['Әр сабақта иллюстрация, 141 тарихи карта, Отырар, Түркістан және Сауранның 3D әлемдері', 'Иллюстрации в каждом уроке, 141 историческая карта, 3D-миры Отрара, Туркестана и Саурана', 'Illustrations in every lesson, 141 historical maps, 3D worlds of Otrar, Turkestan and Sauran'], '#worlds'],
      [['Тарихи бейнелер мен анимация (9)', 'Исторические видео и анимации (9)', 'Historical videos and animations (9)'],
        ['Тарихи оқиғалар туралы қысқа бейнероликтер', 'Короткие видеоролики об исторических событиях', 'Short videos about historical events'], '#videos'],
      [['Ойын түріндегі сабақ (36)', 'Обучение в игровом формате (36)', 'Learning through games (36)'],
        ['Квест «Жібек жолы саяхаты», тарихи сайыс, дәуірлер шахматы, деңгейлер мен марапаттар', 'Квест «Путешествие по Шёлковому пути», исторические дуэли, шахматы эпох, уровни и награды', 'The “Silk Road journey” quest, history duels, chess of the eras, levels and rewards'], '#games'],
      [['Тарихи тұлғалар туралы мәлімет (25)', 'Информация об исторических личностях (25)', 'Information about historical figures (25)'],
        ['100 тұлғаның атласы және ЖИ арқылы тұлғамен сұхбат', 'Атлас 100 личностей и диалог с исторической личностью через ИИ', 'An atlas of 100 figures and AI conversations with historical figures'], '#ask'],
      [['Даталарды жаттау қиын (39)', 'Трудно запоминать даты (39)', 'Dates are hard to remember (39)'],
        ['Уақыт таспасы және оқиғаларды ретке қоятын тапсырмалар: дата оқиғамен және тұлғамен бірге есте қалады', 'Лента времени и задания на порядок событий: дата запоминается вместе с событием и личностью', 'A timeline and sequencing tasks: a date is remembered together with its event and people'], '#timeline'],
      [['Интерактивті карталар (20)', 'Интерактивные карты (20)', 'Interactive maps (20)'],
        ['Тарихи карталар мұрағаты және «Дала бекіністері» ойыны', 'Архив исторических карт и игра «Степные крепости»', 'The historical map archive and the “Steppe fortresses” game'], '#maps']
    ]};

  const AUDIENCE = [
    ['🎒', ['7–11 сынып оқушылары', 'Ученики 7–11 классов', 'Students in grades 7–11'],
      ['Сабаққа дайындалу, ҰБТ алдында қайталау, тарихты жаттамай-ақ ойын мен квест арқылы есте сақтау.', 'Подготовка к урокам, повторение перед ЕНТ, запоминание истории через игры и квесты, а не зубрёжку.', 'Preparing for lessons, revising before the national exam (UNT), remembering history through games and quests instead of rote learning.']],
    ['🧑‍🏫', ['Тарих мұғалімдері', 'Учителя истории', 'History teachers'],
      ['Сабақтағы көрнекі құрал: 3D саяхат, карталар, тұлғалар атласы, дайын тапсырмалар мен сайыстар.', 'Наглядное пособие на уроке: 3D-путешествия, карты, атлас личностей, готовые задания и состязания.', 'A visual aid in class: 3D journeys, maps, an atlas of historical figures, ready-made tasks and contests.']],
    ['👨‍👩‍👧', ['Ата-аналар мен отбасылар', 'Родители и семьи', 'Parents and families'],
      ['Балалармен бірге салт-дәстүрді, ұлттық ойындарды, күй мен жырды тану.', 'Вместе с детьми узнавать традиции, национальные игры, кюи и песни.', 'Discovering traditions, national games, kuis and songs together with children.']],
    ['🏛️', ['Музейлер, туристер және тарих сүйер қауым', 'Музеи, туристы и все, кто любит историю', 'Museums, tourists and history lovers'],
      ['Отырар, Түркістан және Сауранға виртуалды саяхат. Ағылшын тілі арқылы Қазақстан тарихын әлемге таныстыру.', 'Виртуальные путешествия в Отрар, Туркестан и Сауран. Английская версия знакомит с историей Казахстана весь мир.', 'Virtual journeys to Otrar, Turkestan and Sauran. The English version introduces Kazakhstan’s history to the world.']]
  ];

  const p = arr => pick(...arr);
  function mission() {
    return `<p data-i18n-skip>${pick(
      'SANA History — Қазақстан тарихы мен мәдениетін кеңінен таныстыруға арналған ашық білім жобасы. Біздің мақсатымыз — тарихты жаттау емес, оны сезіну: оқушы ойын, квест, 3D саяхат және тарихи тұлғалармен сұхбат арқылы өз елінің өткенін ашады. Сайт тегін, тіркеусіз, қазақ, орыс және ағылшын тілдерінде жұмыс істейді.',
      'SANA History — открытый образовательный проект для популяризации истории и культуры Казахстана. Наша цель — не зубрить историю, а прочувствовать её: ученик открывает прошлое своей страны через игры, квесты, 3D-путешествия и диалоги с историческими личностями. Сайт бесплатный, работает без регистрации на казахском, русском и английском языках.',
      'SANA History is an open educational project that brings the history and culture of Kazakhstan to a wide audience. Our aim is not to memorise history but to experience it: students discover their country’s past through games, quests, 3D journeys and conversations with historical figures. The site is free, needs no sign-up and works in Kazakh, Russian and English.')}</p>`;
  }
  function sections(ic) {
    const percent = n => Math.round(100 * n / SURVEY.total);
    const audience = `<section class="about-block about-audience" data-i18n-skip><h2>${pick('Жоба кімге арналған?', 'Для кого этот проект?', 'Who is it for?')}</h2>
      <div class="aud-grid">${AUDIENCE.map(([icon, title, text]) => `<article><span class="aud-icon" aria-hidden="true">${icon}</span><h3>${esc(p(title))}</h3><p>${esc(p(text))}</p></article>`).join('')}</div></section>`;
    const survey = `<section class="about-block about-survey" data-i18n-skip><h2>${pick('Оқушылар не дейді?', 'Что говорят ученики?', 'What do students say?')}</h2>
      <p>${pick(`Жобаны жасау кезінде оқушылар арасында сауалнама жүргіздік: ${SURVEY.total} жауап`, `Во время работы над проектом мы провели опрос среди школьников: ${SURVEY.total} ответов`, `While building the project we surveyed school students: ${SURVEY.total} responses`)} · ${esc(p(SURVEY.dates))} · ${esc(p(SURVEY.grades))}.</p>
      <div class="survey-stats">${SURVEY.stats.map(([n, label]) => `<div class="survey-stat"><strong>${percent(n)}%</strong><span>${esc(p(label))}</span><small>${n} / ${SURVEY.total}</small></div>`).join('')}</div>
      <h3>${pick('Оқушылар не сұрады және SANA History оған қалай жауап береді', 'О чём просили ученики и как на это отвечает SANA History', 'What students asked for and how SANA History answers')}</h3>
      <ul class="survey-asks">${SURVEY.asks.map(([ask, answer, href]) => `<li><span class="ask-need">${esc(p(ask))}</span><span class="ask-arrow" aria-hidden="true">→</span><a href="${href}">${esc(p(answer))}</a></li>`).join('')}</ul>
      <p class="survey-note">${pick('Сауалнама жалғасып жатыр, нәтижелер жаңартылады.', 'Опрос продолжается, результаты будут обновляться.', 'The survey is ongoing; results will be updated.')}</p>
      ${SURVEY_URL ? `<a class="btn" href="${esc(SURVEY_URL)}" target="_blank" rel="noopener noreferrer">${ic('external')} ${pick('Сауалнамаға қатысу', 'Пройти опрос', 'Take the survey')}</a>` : ''}</section>`;
    const team = TEAM.length ? `<section class="about-block about-team" data-i18n-skip><h2>${pick('Команда', 'Команда', 'Team')}</h2><div class="team-grid">${TEAM.map(m => `<article>${m.photo ? `<img src="${esc(m.photo)}" alt="" loading="lazy">` : `<span class="team-initial" aria-hidden="true">${esc(m.name[0] || '')}</span>`}<h3>${esc(m.name)}</h3><p>${esc(p(m.role))}</p>${m.link ? `<a href="${esc(m.link)}" target="_blank" rel="noopener noreferrer">${ic('external')}</a>` : ''}</article>`).join('')}</div></section>` : '';
    const plans = `<section class="about-block about-plans" data-i18n-skip><div class="about-plans-link"><div><h2>${pick('Жоба қалай өмір сүреді?', 'Как живёт проект?', 'How is the project funded?')}</h2>
      <p>${pick('Оқушыларға — әрқашан тегін. Жобаның дамуын ҰБТ-ға дайындайтын оқу орталықтары, мектептер, отбасылар мен мұражайларға арналған ақылы жоспарлар қамтамасыз етеді.', 'Для учеников — бесплатно навсегда. Развитие проекта обеспечивают платные планы для центров подготовки к ЕНТ, школ, семей и музеев.', 'Free for students, forever. Paid plans for UNT tutoring centres, schools, families and museums fund its growth.')}</p></div>
      <a class="btn" href="#pricing">${ic('award')} ${pick('Тарифтерді көру', 'Смотреть тарифы', 'See the plans')}</a></div></section>`;
    return audience + survey + plans + team;
  }
  window.SANA_ABOUT = {mission, sections};
})();

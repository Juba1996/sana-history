'use strict';
/* Two of the five places of the menu: «Жаттығу» (#practice) — where a student checks himself, and «Атлас» (#library) — where one looks around. */
(() => {
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const main = () => document.getElementById('main');
  const names = {practice: () => pick('Жаттығу', 'Тренировка', 'Practice'), atlas: () => pick('Атлас', 'Атлас', 'Atlas')};

  function practice(ctx) {
    const {ic} = ctx, H = window.SANA_HOME, n = window.SANA_MISTAKES?.lessonKeys().length || 0;
    const row = (href, icon, name, note) => `<a class="pc-row" href="${href}"><span class="pc-icon">${ic(icon)}</span><span><b>${name}</b><small>${note}</small></span>${ic('right')}</a>`;
    main().innerHTML = `<div class="shell inner pc"><h1 class="page-title" data-i18n-skip>${names.practice()}</h1><p class="deck-intro" data-i18n-skip>${pick('Мұнда өзіңді тексересің.', 'Здесь проверяешь себя.', 'Here you test yourself.')}</p>
      <div class="pc-cols hm"><section class="hm-paper hm-ent" data-i18n-skip></section>
      <section class="hm-paper pc-rows" data-i18n-skip>
        ${row('#homework', 'scroll', pick('Қатемен жұмыс', 'Работа над ошибками', 'Work on mistakes'), n ? pick(`Қайталауды күтіп тұр: ${n}`, `Ждут повтора: ${n}`, `Waiting for a review: ${n}`) : pick('Қайталайтын қате жоқ', 'Ошибок на повтор нет', 'No mistakes to review'))}
        ${row('#ent/dates', 'time', pick('Даталар', 'Даты', 'Dates'), pick('56 басты дата', '56 главных дат', '56 key dates'))}
        ${row('#practice/tasks', 'map', pick('Тапсырмалар', 'Задания', 'Tasks'), pick('Ретімен қою, жұп табу, карта', 'Расставить по порядку, найти пару, показать на карте', 'Put in order, match, find on the map'))}
        ${row('#games', 'award', pick('Ойындар', 'Игры', 'Games'), pick('Сайыс, шахмат, жұмбақ', 'Битвы, шахматы, загадки', 'Battles, chess, riddles'))}
      </section><section class="hm-paper hm-daily" id="pl-daily"></section></div></div>`;
    const box = main().querySelector('.hm-ent');
    H.mountEnt(box);
    const daily = document.getElementById('pl-daily'); window.TARIH_PLAY.mountDaily(daily, ctx); window.SANA_I18N?.translate(daily);
    return names.practice();
  }

  const TILES = [
    ['#worlds', 'home-cities', ['3D-қалалар', '3D-города', '3D cities'], ['Қалалар мен музейлерді арала', 'Гуляй по городам и музеям', 'Walk through cities and museums'], '40% 50%'],
    ['#people/all', 'people', ['Тұлғалар', 'Личности', 'Figures'], ['100 өмірбаян', '100 биографий', '100 biographies'], '50% 26%'],
    ['#maps', 'era-khanate', ['Карталар', 'Карты', 'Maps'], ['141 карта мен сызба', '141 карта и схема', '141 maps and diagrams'], '50% 60%'],
    ['#timeline', 'era-turkic', ['Уақыт таспасы', 'Лента времени', 'Timeline'], ['Оқиғалар мен тұлғалар', 'События и люди', 'Events and people'], '20% 50%'],
    ['#videos', 'architecture', ['Бейнелер', 'Видео', 'Videos'], ['Қысқа бейнесабақтар', 'Короткие видеоуроки', 'Short video lessons'], '50% 60%'],
    ['#comics', 'home-lessons', ['Комикстер', 'Комиксы', 'Comics'], ['Тарих суреттермен', 'История в картинках', 'History in pictures'], '50% 60%']];
  function atlas(ctx, cats) {
    /* comics.js keeps the mark: the link appears by itself with the first published issue */
    let comics = false; try { comics = localStorage.getItem('comics-ready') === '1'; } catch {}
    const {img, ic, esc} = ctx, ui = s => esc(window.SANA_I18N?.ui(s) || s), list = TILES.filter(t => comics || t[0] !== '#comics');
    main().innerHTML = `<div class="shell inner library-page at"><h1 class="page-title" data-i18n-skip>${names.atlas()}</h1><p class="deck-intro" data-i18n-skip>${pick('Мұнда қарайсың және саяхаттайсың.', 'Здесь смотришь и гуляешь.', 'Here you look around and explore.')}</p>
      <div class="hm-tiles library-links" data-i18n-skip>${list.map(([href, art, name, note, at]) => `<a class="hm-tile" href="${href}"><img src="${img(art)}" alt="" style="object-position:${at}"><span><b>${pick(...name)}</b><small>${pick(...note)}</small></span></a>`).join('')}</div>
      ${window.TARIH_ASK.homeLink(ctx)}
      <section class="at-topics" data-i18n-skip><h2>${pick('Тақырып бойынша кітаптар', 'Книги по темам', 'Books by topic')}</h2><p>${cats.map(c => `<a href="${c.id === 'people' ? '#section/people' : '#section/' + c.id}">${ic(c.id)}${ui(c.name)}</a>`).join('')}</p></section></div>`;
    return names.atlas();
  }
  window.SANA_PLACES = {practice, atlas, names};
})();

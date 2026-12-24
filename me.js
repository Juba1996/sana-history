'use strict';
/* «Мен» (#me): the person's own page. Everything that is not lessons, practice or the atlas lives here, in place of the old
   phone menu and the drop-down of the profile. app.js draws the header and gives {total, teacher}.
   Progress is lessons and the level in each track (docs/superpowers/specs/2026-12-23-one-count-design.md). */
(() => {
  const pick = (...text) => window.SANA_I18N?.pick(...text) || text[0];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
  const title = () => pick('Менің парақшам', 'Моя страница', 'My page');
  const coins = () => window.SANA_COINS?.view().balance || 0;
  const coinsText = () => pick(`${coins()} Сана-коин`, `Сана-коинов: ${coins()}`, `Sana-coins: ${coins()}`);
  /* where the student is in each track */
  function tracks(state) {
    const C = window.TARIH_COURSE, ui = s => esc(window.SANA_I18N?.ui ? window.SANA_I18N.ui(s) : s);
    return `<ul class="me-tracks">${C.tracks.map(t => {
      const all = t.units.length, unit = t.units.find(u => !state.passedUnits.includes(u.id)), n = t.units.indexOf(unit) + 1, name = ui(t.name);
      return `<li><a href="#path/${t.id}${unit ? '/' + unit.id : ''}"><b>${unit ? pick(`${name}: ${n}-деңгей, барлығы ${all}`, `${name}: уровень ${n} из ${all}`, `${name}: level ${n} of ${all}`)
        : pick(`${name}: барлық деңгей өтілді`, `${name}: все уровни пройдены`, `${name}: all levels passed`)}</b>${unit ? `<small>${ui(unit.name)}</small>` : ''}</a></li>`;
    }).join('')}</ul>`;
  }

  function groups({teacher}) {
    const m = window.SANA_CLASS?.member?.(), admin = window.SANA_AUTH?.user?.admin;
    const own = [
      ['#hero', 'people', pick('Кейіпкерім', 'Мой герой', 'My hero'), pick('Киім мен заттар', 'Одежда и вещи', 'Clothes and things')],
      ['#collection', 'collection', pick('Жинақ', 'Коллекция', 'Collection'), pick('Тапқан карточкаларың', 'Найденные карточки', 'The cards you have found')],
      ['#shop', 'box', pick('Дүкен', 'Магазин', 'Shop'), pick('Сана-коинге безендіру', 'Оформление за Сана-коины', 'Looks for Sana-coins')]];
    const first = teacher
      ? [pick('Сабаққа материал', 'Материалы к уроку', 'For your lessons'), [
        ['#home', 'compass', pick('Басты бет', 'Главная', 'Home'), pick('Сыныптар мен соңғы тапсырма', 'Классы и последнее задание', 'Your classes and the latest homework')],
        ['#teacher-ai', 'spark', pick('ИИ көмекші', 'ИИ-помощник', 'AI helper'), pick('Сабақ жоспары мен сұрақтар', 'План урока и вопросы', 'A lesson plan and questions')],
        ['#library', 'globe', pick('Атлас', 'Атлас', 'Atlas'), pick('Тұлғалар, карталар, 3D әлемдер', 'Личности, карты, 3D-миры', 'Figures, maps, 3D worlds')],
        ['#ent', 'scroll', pick('ҰБТ-ға дайындық', 'Подготовка к ЕНТ', 'UNT preparation'), pick('Сынақ тест', 'Пробный тест', 'Mock test')],
        ['#games', 'award', pick('Ойындар', 'Игры', 'Games'), pick('Сыныппен ойнауға болады', 'Можно сыграть с классом', 'You can play with the class')]]]
      : [pick('Оқуым', 'Моя учёба', 'My learning'), [
        ['#class', 'people', pick('Менің сыныбым', 'Мой класс', 'My class'), m ? `${esc(m.className)}${m.teacher ? ', ' + esc(m.teacher) : ''}` : pick('Мұғалімнің кодын енгізу', 'Ввести код от учителя', 'Enter the code from your teacher')],
        ['#homework', 'check', pick('Күн жоспары', 'План на день', 'Plan for today'), window.SANA_HOME.goal() === 'ent' ? pick('Сабақ, қателер, ҰБТ сұрақтары', 'Урок, ошибки, вопросы ЕНТ', 'A lesson, mistakes, UNT questions') : pick('Сабақ, қателер, қайталау', 'Урок, ошибки, повторение', 'A lesson, mistakes, a review')],
        ['#certs', 'award', pick('Сертификаттар', 'Сертификаты', 'Certificates'), pick('Өткен деңгейлер үшін', 'За пройденные уровни', 'For the levels you have passed')]]];
    return [first,
      [teacher ? pick('Ойын бөлігі', 'Игровая часть', 'The game side') : pick('Марапаттарым', 'Мои награды', 'My rewards'), own],
      [pick('Сайт', 'Сайт', 'The site'), [
        ...(admin ? [['#admin', 'lock', pick('Пайдаланушылар', 'Пользователи', 'Users'), pick('Тек әкімшіге', 'Только для админа', 'For the administrator only')]] : []),
        ['#plus', 'spark', pick('SANA Плюс', 'SANA Плюс', 'SANA Plus'), pick('Жазылым не береді', 'Что даёт подписка', 'What the subscription gives')],
        ['#privacy', 'lock', pick('Менің деректерім', 'Мои данные', 'My data'), pick('Жүктеп алу немесе өшіру', 'Скачать или удалить', 'Download or delete them')],
        ['#about', 'scroll', pick('Жоба туралы', 'О проекте', 'About the project'), pick('Дереккөздер мен команда', 'Источники и команда', 'Sources and the team')],
        ['#tour', 'compass', pick('Жобамен танысу', 'Знакомство с проектом', 'See the project'), pick('2 минут', '2 минуты', '2 minutes')]]]];
  }

  const moving = () => window.SANA_LIVING ? window.SANA_LIVING.wanted() : Boolean(window.SANA_BARS?.isMoving);

  function render(ctx) {
    const {ic, state, total, teacher} = ctx, user = window.SANA_AUTH?.user, m = window.SANA_CLASS?.member?.();
    const name = user?.name || m?.name || '', done = state.completed.length, lang = window.SANA_I18N;
    const row = ([href, icon, text, note]) => `<a class="me-row" href="${esc(href)}"><span class="me-icon">${ic(icon)}</span><span><b>${text}</b><small>${note}</small></span>${ic('right')}</a>`;
    const account = `<section class="me-account"><h2>${user ? pick('Аккаунт', 'Аккаунт', 'Account') : pick('Кіру', 'Вход', 'Sign in')}</h2><p class="coins-note" id="coins-note" hidden></p><div id="auth-slot"></div></section>`;
    document.getElementById('main').innerHTML = `<div class="shell inner me" data-i18n-skip>
      <div class="me-top"><section class="hm-blue me-card"><h1>${name ? esc(name) : title()}</h1>
        ${teacher ? '' : `<div class="me-done"><span>${pick(`${total} сабақтан ${done} өтілді`, `Пройдено уроков: ${done} из ${total}`, `${done} of ${total} lessons done`)}</span><progress value="${done}" max="${total}"></progress></div>${tracks(state)}<p data-me-coins>${coinsText()}</p>`}</section>${teacher ? '' : '<section class="me-gallery"></section>'}</div>
      ${user || !window.SANA_AUTH?.enabled ? '' : account}
      <div class="me-groups">${groups(ctx).map(([head, rows]) => `<section><h2>${head}</h2>${rows.map(row).join('')}</section>`).join('')}
        <section><h2>${pick('Баптаулар', 'Настройки', 'Settings')}</h2>
          ${lang ? `<label class="me-row"><span class="me-icon">${ic('language')}</span><span><b>${lang.t('language')}</b></span><select data-me-lang>${[['kk', 'Қазақша'], ['ru', 'Русский'], ['en', 'English']].map(([c, n]) => `<option value="${c}" lang="${c}"${c === lang.lang ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
          <button type="button" class="me-row" role="switch" aria-checked="${moving()}" data-me-motion><span class="me-icon">${ic('spark')}</span><span><b>${pick('Анимация', 'Анимация', 'Animation')}</b><small>${pick('Барыс тыныс алады, сурет қозғалады', 'Барс дышит, картина движется', 'The leopard breathes, the picture moves')}</small></span><i class="me-switch"></i></button>
          <button type="button" class="me-row" data-me-guide><span class="me-icon">${ic('spark')}</span><span><b>${pick('Сайт нұсқаулығы', 'Подсказки по сайту', 'Site guide')}</b><small>${pick('Қайтадан қарау', 'Показать заново', 'Show it again')}</small></span>${ic('right')}</button></section></div>
      ${user ? account : ''}</div>`;
    const main = document.getElementById('main');
    const gallery = main.querySelector('.me-gallery'); if (gallery) window.SANA_GALLERY.current(gallery, state);
    main.querySelector('[data-me-motion]').onclick = e => { const b = e.currentTarget, on = b.getAttribute('aria-checked') !== 'true';
      const set = () => { window.SANA_LIVING.set(on); if (b.isConnected) b.setAttribute('aria-checked', String(window.SANA_LIVING.wanted())); };
      window.SANA_LATER ? window.SANA_LATER.whenReady(set) : set(); };
    main.querySelector('[data-me-guide]').onclick = () => window.SANA_ONBOARD?.tour();
    main.querySelector('[data-me-lang]')?.addEventListener('change', e => { lang.setLang(e.target.value); lang.mount(); });
    window.SANA_AUTH?.mount();
    return title();
  }
  const update = () => { const p = document.querySelector('[data-me-coins]'); if (p) p.textContent = coinsText(); };
  window.SANA_ME = {render, update};
})();

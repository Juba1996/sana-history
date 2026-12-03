'use strict';

(() => {
  const scenes = window.SANA_FORKS_SCENES;
  const saveKey = 'sana-history-forks-v1';
  const languages = ['kk', 'ru', 'en'];
  const phrases = {
    name: ['Тарих тоғысында', 'На развилке истории', 'History at a crossroads'],
    practice: ['Жаттығу', 'Практика', 'Practice'],
    events: ['Оқиғалар', 'События', 'Events'],
    visited: ['Аяқталған оқиға', 'Пройдено событий', 'Events completed'],
    chooseEvent: ['Оқиғаны таңдау', 'Выбрать событие', 'Choose an event'],
    opening: ['Оқиға алдындағы жағдай', 'Накануне решения', 'Before the decision'],
    role: ['Кімнің атынан сөйлейсіз?', 'Чью роль вы выберете?', 'Whose role will you take?'],
    you: ['Сіздің рөліңіз', 'Ваша роль', 'Your role'],
    decision: ['Не ұсынасыз?', 'Что вы предложите?', 'What will you propose?'],
    choice: ['Сіздің ұсынысыңыз', 'Ваше предложение', 'Your proposal'],
    possible: ['Болжамды салдар', 'Возможное последствие', 'Possible consequence'],
    historical: ['Шын мәнінде не болды?', 'Как было в действительности?', 'What actually happened?'],
    source: ['Сабақ пен дереккөздер', 'Урок и источники', 'Lesson and sources'],
    review: ['Нақты тарихпен салыстыру', 'Сравнить с историей', 'Compare with the historical record'],
    again: ['Басқа жолды қарау', 'Попробовать другой путь', 'Explore another path'],
    next: ['Келесі оқиға', 'Следующее событие', 'Next event'],
    first: ['Бірінші оқиғаға оралу', 'Вернуться к первому событию', 'Return to the first event'],
    complete: ['Барлық жиырма оқиғаны зерттедіңіз.', 'Вы исследовали все двадцать событий.', 'You have explored all twenty events.'],
    completed: ['Аяқталды', 'Пройдено', 'Completed'],
    method: ['Рөлдер мен диалогтар оқу үшін құрастырылған. Таңдаудан кейін ықтимал салдарды тарихи дерекпен салыстырыңыз.', 'Роли и диалоги созданы для учебной игры. Сделав выбор, сравните возможное последствие с историческими сведениями.', 'The roles and dialogue are written for this exercise. After choosing, compare a possible consequence with the historical record.']
  };

  function initialProgress(raw) {
    const result = { current: scenes[0].lesson, stories: {} };
    if (!raw || typeof raw !== 'object') return result;
    for (const scene of scenes) {
      if (scene.lesson === raw.current) result.current = raw.current;
      const saved = raw.stories?.[scene.lesson];
      if (!saved || typeof saved !== 'object') continue;
      const role = Number.isInteger(saved.role) && scene.roles[saved.role] ? saved.role : null;
      const choice = role !== null && Number.isInteger(saved.choice) && scene.choices[saved.choice] ? saved.choice : null;
      result.stories[scene.lesson] = { role, choice, reveal: choice !== null && saved.reveal === true, done: saved.done === true };
    }
    return result;
  }

  let raw;
  try { raw = JSON.parse(localStorage.getItem(saveKey)); } catch {}
  const progress = initialProgress(raw);
  function save() { try { localStorage.setItem(saveKey, JSON.stringify(progress)); } catch {} }

  function render(id, ctx) {
    const { esc, crumbs, ic } = ctx;
    const index = Math.max(0, scenes.findIndex(scene => scene.lesson === (id || progress.current)));
    const scene = scenes[index];
    const main = document.getElementById('main');
    const tr = row => row[Math.max(0, languages.indexOf(window.SANA_I18N?.lang))];
    const t = key => tr(phrases[key]);
    const dates = {
      'XI': ['XI ғасыр', 'XI век', '11th century'],
      'XV': ['XV ғасыр', 'XV век', '15th century'],
      'XIV–XV': ['XIV–XV ғасырлар', 'XIV–XV века', '14th–15th centuries'],
      'XVII–XVIII': ['XVII–XVIII ғасырлар', 'XVII–XVIII века', '17th–18th centuries']
    };
    const date = item => dates[item.date] ? tr(dates[item.date]) : item.date;
    const record = progress.stories[scene.lesson] ||= { role: null, choice: null, reveal: false, done: false };
    progress.current = scene.lesson;
    save();

    function eventLinks() {
      return scenes.map((item, i) => {
        const done = progress.stories[item.lesson]?.done;
        return '<a class="forks-entry" href="#forks/' + item.lesson + '"' +
          (i === index ? ' aria-current="page"' : '') + '><span class="forks-entry-date">' +
          esc(date(item)) + '</span><span>' + esc(tr(item.title)) + '</span>' +
          (done ? '<span class="forks-done" aria-label="' + t('completed') + '">✓</span>' : '') + '</a>';
      }).join('');
    }
    function card(label, content, style = '') {
      return '<section class="forks-bubble ' + style + '"><h3>' + label + '</h3><p>' + esc(content) + '</p></section>';
    }
    function buttons(items, action) {
      return '<div class="forks-options">' + items.map((item,i) =>
        '<button type="button" data-' + action + '="' + i + '">' +
        (action === 'role' ? ic('people') : ic('scroll')) + '<span>' + esc(tr(item[0])) + '</span>' + ic('right') + '</button>'
      ).join('') + '</div>';
    }
    function panel() {
      let output = card(t('opening'), tr(scene.setting), 'forks-setting');
      if (record.role === null) {
        return output + '<h3 class="forks-prompt" tabindex="-1">' + t('role') + '</h3>' + buttons(scene.roles,'role');
      }
      const role = scene.roles[record.role];
      output += card(esc(tr(role[0])), tr(role[1]), 'forks-person');
      if (record.choice === null) {
        return output + '<h3 class="forks-prompt" tabindex="-1">' + t('decision') + '</h3>' + buttons(scene.choices,'choice') + retry();
      }
      const selected = scene.choices[record.choice];
      output += card(t('choice'), tr(selected[0]), 'forks-proposal') + card(t('possible'), tr(selected[1]), 'forks-possible');
      if (!record.reveal) {
        return output + '<div class="forks-buttons"><button type="button" class="btn" data-reveal>' + ic('book') + t('review') + '</button>' + retry() + '</div>';
      }
      const next = scenes[(index+1) % scenes.length];
      return output + '<section class="forks-fact" tabindex="-1"><h3>' + ic('history') + t('historical') + '</h3><p>' +
        esc(tr(scene.history)) + '</p><a class="text-link" href="#lesson/' + scene.lesson + '">' + ic('book') + t('source') +
        '</a></section><div class="forks-buttons">' + retry() + '<a class="btn" href="#forks/' + next.lesson + '">' +
        t(index === scenes.length - 1 ? 'first' : 'next') + ic('right') + '</a></div>';
    }
    function retry() { return '<button type="button" class="text-link" data-retry>' + t('again') + '</button>'; }

    function paint(target) {
      const count = Object.values(progress.stories).filter(item => item.done).length;
      main.innerHTML = '<div class="shell inner forks-page" data-i18n-skip>' + crumbs([[t('practice'),'#practice'],[t('name')]]) +
        '<header class="forks-head"><div><h1>' + t('name') + '</h1><p>' + t('method') + '</p></div>' +
        '<div class="forks-count"><b>' + count + ' / ' + scenes.length + '</b><span>' + t('visited') +
        '</span><progress value="' + count + '" max="' + scenes.length + '" aria-label="' + t('visited') + '"></progress></div></header>' +
        (count === scenes.length ? '<p class="forks-complete">' + ic('award') + t('complete') + '</p>' : '') +
        '<div class="forks-layout"><aside class="forks-index"><h2>' + t('events') + '</h2><nav aria-label="' + t('chooseEvent') + '">' + eventLinks() +
        '</nav></aside><article class="forks-story"><label class="forks-picker">' + t('chooseEvent') + '<select>' + scenes.map((s,i) =>
          '<option value="' + s.lesson + '"' + (i===index?' selected':'') + '>' + esc(date(s)+' · '+tr(s.title)) + '</option>'
        ).join('') + '</select></label><header class="forks-banner" style="--forks-art:url(assets/' + scene.art +
        '.webp)"><span>' + esc(date(scene)) + '</span><h2>' + esc(tr(scene.title)) + '</h2></header><div class="forks-chat">' +
        panel() + '</div></article></div></div>';
      main.querySelector('.forks-picker select').onchange = event => { location.hash = '#forks/' + event.target.value; };
      main.querySelectorAll('[data-role]').forEach(button => { button.onclick = () => {
        record.role = Number(button.dataset.role); save(); paint('.forks-prompt');
      }; });
      main.querySelectorAll('[data-choice]').forEach(button => { button.onclick = () => {
        record.choice = Number(button.dataset.choice); save(); paint('[data-reveal]');
      }; });
      const reveal = main.querySelector('[data-reveal]');
      if (reveal) reveal.onclick = () => {
        record.reveal = true; record.done = true; save(); paint('.forks-fact');
      };
      const restart = main.querySelector('[data-retry]');
      if (restart) restart.onclick = () => { record.role = null; record.choice = null; record.reveal = false; save(); paint('.forks-prompt'); };
      if (target) main.querySelector(target)?.focus();
    }
    paint();
    return { title: t('name') };
  }
  window.TARIH_PLAY.register('forks',{ nav:'practice',render });
})();

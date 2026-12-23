'use strict';
/* Lessons by school class (docs/superpowers/specs/2026-12-23-lessons-by-class-design.md): the teacher's page #grade[/5–11].
   LIST: the lessons of a grade in the order of the textbook, each with its paragraphs. Only what the text of the paragraph is about;
   the rest is «К любому классу». The list was made from the textbooks, not by a history teacher: the page says so. */
(() => {
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const KEY = 'sana-grade';
  const book = (id, year, kk, ru, en) => ({url: `https://okulyk.kz/istorija-kazahstana/${id}/`, year, name: [kk, ru, en]});
  const BOOKS = {
    5: book(155, 2017, 'Б. Көмеков және т.б.', 'Б. Кумеков и др.', 'B. Kumekov et al.'),
    6: book(900, 2018, 'Т. Омарбеков және т.б.', 'Т. Омарбеков и др.', 'T. Omarbekov et al.'),
    7: book(1526, 2025, 'Т. Омарбеков және т.б.', 'Т. Омарбеков и др.', 'T. Omarbekov et al.'),
    8: book(1533, 2025, 'З. Қабылдинов және т.б.', 'З. Кабульдинов и др.', 'Z. Kabuldinov et al.'),
    9: book(1183, 2024, 'Б. Аяған және т.б.', 'Б. Аяган и др.', 'B. Ayagan et al.'),
    10: book(1443, 2020, 'З. Жандосова', 'З. Джандосова', 'Z. Zhandossova'),
    11: book(691, 2019, 'З. Жандосова және т.б.', 'З. Джандосова и др.', 'Z. Zhandossova et al.')};
  const rows = text => text.split('; ').map(r => { const at = r.indexOf(' '); return [r.slice(0, at), r.slice(at + 1)]; });
  const LIST = {
    5: rows('stone-botai 5–13; bronze-steppe 14–17; tamgaly-landscape 18–19, 50–51; saka-issyk 22–28, 50–51; usun-kangju 36–40, 45–47'),
    6: rows('first-khaganate 2–4; zhetysu-khaganates 5–6, 9; orkhon-witness 7–8; oghuz-kimak 10–11, 19; karakhan-cities 17–18, 27–29; silk-road 22–23; akyrtas 23; otrar 25; sauran 25; otrar-water 25, 60; aisha-bibi 26; mongol-ulus 30–33; golden-horde 34–36; ak-orda 37–41; yasawi 46; khanate 47–49; dulati-chronicle 48–49; steppe-cities 50–53; steppe-law 56–57'),
    7: rows('dzungar-diplomacy 1–6, 11–14; abylai 12–14; nauryz 16; first-kumys 16; syrmak 17; silver-jewelry 17; yurt 17; rider 18; saukele 18; imperial-charters 23, 25–26, 31–34; kenesary-movement 27–28; konakasy 46; erulik 46; bata 46; tusaukeser 46; betashar 46; baige 47; asyk 47; kures 47; togyzqumalaq 47; tenge-ilu 47; aitys 48; proverbs 48; dombra 52; kobyz-sybyzgy 52; zhetigen 52; shokan 56; altynsarin 57; abai 58–59'),
    8: rows('karkaraly-petition 1–2; revolt-1916 3; alash-autonomy 6–7, 12; famine-repression 18–21; akmol-archive 20–21; script 22; wartime-homefront 29–32'),
    9: rows('semey-closure 2, 19; virgin-lands 5; baikonur-orbits 6; jeltoqsan 14; independence 16, 18; national-currency 20; aral-from-space 25; capital-relocation 26'),
    10: rows('silk-road 5–6; stone-botai 8; bronze-steppe 9; saka-issyk 10; tamgaly-landscape 15–16; usun-kangju 27; first-khaganate 28–29; zhetysu-khaganates 30; oghuz-kimak 30; karakhan-cities 30; mongol-ulus 31–32; golden-horde 32–34; ak-orda 35; khanate 35; steppe-cities 36; steppe-law 37–38; dzungar-diplomacy 39–40; imperial-charters 41; kenesary-movement 42–43; revolt-1916 44–45; alash-autonomy 46–47; independence 50; capital-relocation 51–52; yurt 53; syrmak 53; silver-jewelry 53; konakasy 54–55; dombra 56; kobyz-sybyzgy 56; zhetigen 56; yasawi 57'),
    11: rows('yurt 2.1–2.2; syrmak 2.1; silver-jewelry 2.1; silk-road 3.1–3.3; otrar 3.2–3.3; sauran 3.2–3.3; wartime-homefront 5.1; famine-repression 5.2; national-currency 6.1; virgin-lands 8.1; karakhan-cities 12.2–12.4; steppe-law 13.3; shokan 15.1; altynsarin 15.2; abai 15.3; alash-autonomy 16.1, 17.1; script 23.1')};
  const GRADES = Object.keys(LIST).map(Number);

  /* «9 А», «11 «Б»»: the number a class name begins with */
  const gradeOf = name => { const n = Number(/^\s*(\d{1,2})(?!\d)/.exec(name || '')?.[1]); return GRADES.includes(n) ? n : null; };
  const last = () => { try { return gradeOf(localStorage.getItem(KEY)); } catch { return null; } };
  const word = g => pick(`${g}-сынып`, `${g} класс`, `Grade ${g}`);

  /* the groups of a lesson list (class.js): the lessons of these grades first, then the others by level; no lesson twice */
  const lessonOf = id => window.TARIH_COURSE.units.flatMap(u => u.lessons).find(l => l.id === id);
  function groups(grades = []) {
    const C = window.TARIH_COURSE, by = lessonOf, used = new Set(), out = [];
    for (const g of [...new Set(grades)].filter(g => LIST[g]).sort((a, b) => a - b)) {
      const lessons = LIST[g].map(([id]) => id).filter(id => by(id) && !used.has(id));
      lessons.forEach(id => used.add(id));
      if (lessons.length) out.push({name: pick(`${g}-сынып, оқулық бойынша`, `${g} класс, по учебнику`, `Grade ${g}, by the textbook`), lessons: lessons.map(by)});
    }
    for (const unit of C.units) {
      const lessons = unit.lessons.filter(l => !used.has(l.id));
      if (lessons.length) out.push({name: window.SANA_I18N?.ui ? window.SANA_I18N.ui(unit.name) : unit.name, lessons});
    }
    return out;
  }

  function render(id, {teacher}) {
    const main = document.getElementById('main'), C = window.TARIH_COURSE;
    const title = pick('Сабақтар', 'Уроки', 'Lessons');
    if (!teacher) {
      main.innerHTML = `<div class="shell inner gr-page" data-i18n-skip><h1>${title}</h1><p>${pick('Бұл бет мұғалімге арналған.', 'Эта страница для учителя.', 'This page is for teachers.')}</p>
        <a class="btn" href="#path/history">${pick('Сабақтарға өту', 'Перейти к урокам', 'Go to the lessons')}</a></div>`;
      return title;
    }
    const g = id === undefined || id === '' ? last() : gradeOf(id);
    if (g) try { localStorage.setItem(KEY, String(g)); } catch {}
    const row = ([lessonId, para]) => {
      const raw = lessonOf(lessonId), l = window.SANA_I18N?.lesson?.(raw) || raw;
      return `<li class="gr-row" data-lesson="${esc(lessonId)}">${para ? `<span class="gr-para">§ ${esc(para)}</span>` : ''}
        <a class="gr-name" href="#lesson/${esc(lessonId)}">${esc(l.title)}</a>
        <span class="gr-acts"><a class="outline-btn" href="#class/-/homework/${esc(lessonId)}">${pick('Сыныпқа беру', 'Задать классу', 'Set to a class')}</a>${window.SANA_SLIDES ? `<a class="text-link" href="${window.SANA_SLIDES.href([lessonId])}">${pick('Слайдтар', 'Презентация', 'Slides')}</a>` : ''}</span></li>`;
    };
    const named = new Set(Object.values(LIST).flat().map(r => r[0]));
    const any = [...C.lessonLocation.keys()].filter(x => !named.has(x));
    const b = g && BOOKS[g];
    const p3 = v => pick(...v);
    main.innerHTML = `<div class="shell inner gr-page" data-i18n-skip><h1>${title}</h1>
      <p class="gr-lead">${pick('Қай сыныпқа сабақ беретініңізді таңдаңыз.', 'Выберите, какой класс вы учите.', 'Choose the grade you teach.')}</p>
      <nav class="gr-pick" aria-label="${pick('Сынып', 'Класс', 'Grade')}">${GRADES.map(n => `<a href="#grade/${n}" aria-label="${word(n)}"${n === g ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
      ${g ? `<section class="gr-list by-book"><h2>${word(g)}</h2>
        <p>${g > 9 ? pick('Бұл сынып бүкіл тарихты тақырып бойынша қайталайды. Сабақтар оқулықтың ретімен тұр.', 'Этот класс повторяет всю историю по темам. Уроки стоят в порядке учебника.', 'This grade goes over the whole history by theme. The lessons follow the textbook.')
          : pick('Сабақтар оқулықтың ретімен тұр.', 'Уроки стоят в порядке учебника.', 'The lessons follow the textbook.')}
          ${pick('Берілген сабақ оқушыларға бірден ашылады.', 'Заданный урок сразу откроется ученикам.', 'A lesson you set opens for your students at once.')}</p>
        <ol>${LIST[g].map(row).join('')}</ol>
        <p class="gr-source">${pick(`Тізім <a class="text-link" href="${b.url}" target="_blank" rel="noopener">${g}-сынып оқулығы</a> (${p3(b.name)}, ${b.year}) бойынша жасалды. Оны тарих мұғалімі әлі тексерген жоқ. Өз бағдарламаңызбен салыстырып алыңыз: басқа оқулықта параграф нөмірлері өзгеше болады.`,
          `Список составлен по этому изданию: <a class="text-link" href="${b.url}" target="_blank" rel="noopener">учебник для ${g} класса</a> (${p3(b.name)}, ${b.year}). Учитель истории его ещё не смотрел. Проверьте по своей программе: в другом учебнике номера параграфов будут другими.`,
          `The list follows <a class="text-link" href="${b.url}" target="_blank" rel="noopener">the grade ${g} textbook</a> (${p3(b.name)}, ${b.year}). No history teacher has checked it yet. Compare it with your own programme: another textbook numbers its paragraphs differently.`)}</p></section>
      ${any.length ? `<details class="gr-list gr-any"><summary>${pick('Кез келген сыныпқа', 'К любому классу', 'For any grade')} <span>${any.length}</span></summary>
        <p>${pick('Бұл сабақтарға біз қараған жеті оқулықтан сәйкес параграф табылмады.', 'Для этих уроков мы не нашли параграфа в семи учебниках.', 'We found no paragraph for these lessons in the seven textbooks.')}</p><ol>${any.map(x => row([x, ''])).join('')}</ol></details>` : ''}` : ''}
      <p class="gr-course">${pick('Курстың барлық сабағы:', 'Все уроки курса:', 'All lessons of the course:')} ${C.tracks.map(t => `<a class="text-link" href="#path/${t.id}">${esc(window.SANA_I18N?.ui ? window.SANA_I18N.ui(t.name) : t.name)}</a>`).join(' ')}</p></div>`;
    return g ? `${word(g)}: ${title.toLowerCase()}` : title;
  }

  window.SANA_GRADES = {LIST, BOOKS, gradeOf, last, groups, render};
})();

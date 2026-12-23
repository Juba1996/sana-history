'use strict';

/* The teacher's class report as an Excel file, made in the browser from what the class page already shows
   (class.js): summary, homework register, ЕНТ mock tests, periods, mistakes. */
(() => {
  const fileName = (name, now = Date.now()) => `SANA-${window.SANA_XLSX.latin(name, 40) || 'class'}-${new Date(now + 5 * 3600e3).toISOString().slice(0, 10)}.xlsx`;
  const T = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const mean = list => list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;
  const WEAK = 0.5;

  /* a homework cell keeps a number the teacher can count with; the words after it come from the number format */
  const styles = () => ({
    late: {fmt: `0%" · ${T('кеш', 'поздно', 'late')}"`, fill: 'F6DDB0', line: true, center: true},
    unread: {fmt: `0%" · ${T('сабақ оқылмаған', 'без урока', 'lesson unread')}"`, fill: 'DCE6F2', line: true, center: true},
    lateUnread: {fmt: `0%" · ${T('кеш, сабақсыз', 'поздно, без урока', 'late, lesson unread')}"`, fill: 'F6DDB0', line: true, center: true},
    none: {fill: 'F9D9D4', line: true, center: true}, wait: {color: '6B6B6B', line: true, center: true}, foot: {bold: true, fill: 'EDEDED', line: true, center: true}, footText: {bold: true, fill: 'EDEDED', line: true}
  });

  function sheets({data, ent, lessonTitle, now = Date.now()}) {
    const X = window.SANA_XLSX, C = globalThis.SANA_HOMEWORK_CORE, lang = {kk: 0, ru: 1, en: 2}[window.SANA_I18N?.lang] || 0;
    const {class: cls, students} = data, L = arr => arr[lang], homework = [...(data.homework || [])].sort((a, b) => a.due.localeCompare(b.due) || a.created - b.created);
    const eras = Object.keys(ent.ERAS), byId = new Map(ent.QUESTIONS.map(q => [q.id, q])), reports = homework.map(hw => C.report(hw, students));
    const head = list => list.map(v => ({v, s: 'head'})), name = s => ({v: s.name, s: 'bold'}), pct = v => ({v, s: v !== null && v < WEAK ? 'low' : 'pct'}), day = t => ({v: t ? X.day(t) : null, s: 'date'}), num = v => ({v, s: 'center'});
    const empty = text => [[], [{v: text, s: 'note'}]];
    const none = T('Сыныпта әзірге оқушы жоқ.', 'В классе пока нет учеников.', 'There are no students in the class yet.');

    /* what one homework is for one student: done, answered without the lesson, not handed in, still open, or set before they joined */
    const cell = (h, s) => {
      const hw = homework[h], r = reports[h].rows.find(x => x.id === s.id), over = now > C.dueEnd(hw.due);
      if (r.state === 'none') return s.joined > C.dueEnd(hw.due) ? 'away' : over ? 'debt' : 'open';
      return r;
    };
    const facts = students.map(s => {
      const cells = homework.map((_, h) => cell(h, s)), sent = cells.filter(c => typeof c === 'object'), own = {};
      s.results.forEach(r => Object.entries(r.eras || {}).forEach(([e, [ok, n]]) => { own[e] ||= [0, 0]; own[e][0] += ok; own[e][1] += n; }));
      const weak = eras.filter(e => own[e]?.[1] >= 2).sort((a, b) => own[a][0] / own[a][1] - own[b][0] / own[b][1])[0];
      return {s, cells, own, weak, set: cells.filter(c => c !== 'away').length, done: sent.filter(c => c.state === 'done').length, late: sent.filter(c => c.late).length, debt: cells.filter(c => c === 'debt').length,
        hw: mean(sent.map(c => c.score / c.total)), tests: s.results.map(r => r.score / r.total), last: Math.max(0, ...s.results.map(r => r.t), ...Object.values(s.homework || {}).map(r => r.t || 0))};
    });
    /* the average under a column: a formula, so it follows when the teacher deletes a row */
    const average = (col, first, values) => { const v = mean(values.filter(x => x !== null)); return v === null ? {v: null, s: 'foot'} : {v, s: 'average', f: `AVERAGE(${X.letter(col)}${first}:${X.letter(col)}${first + students.length - 1})`}; };
    const classRow = T('Сынып бойынша орташа', 'В среднем по классу', 'Class average');

    /* 1. summary */
    const top = 5, titles = [T('№', '№', 'No.'), T('Оқушы', 'Ученик', 'Student'), T('Сыныпқа қосылды', 'В классе с', 'Joined'), T('Берілді', 'Задано', 'Set'), T('Орындады', 'Сделано', 'Done'), T('Кеш тапсырды', 'Сдано поздно', 'Handed in late'), T('Қарыз', 'Долги', 'Overdue'),
      T('Тапсырма нәтижесі', 'Балл за задания', 'Homework score'), T('ҰБТ тесттері', 'Тестов ЕНТ', 'UNT tests'), T('Тест нәтижесі', 'Балл за тесты', 'Test score'), T('Үздік тест', 'Лучший тест', 'Best test'), T('Соңғы тест', 'Последний тест', 'Last test'), T('Әлсіз кезең', 'Слабый период', 'Weakest period'), T('Соңғы белсенділік', 'Последняя активность', 'Last active')];
    const summary = {name: T('Қорытынды', 'Сводка', 'Summary'), cols: [6, 28, 14, 12, 13, 13, 11, 14, 12, 14, 13, 14, 36, 15], rows: [
      [{v: `${T('Сынып есебі', 'Отчёт по классу', 'Class report')}: ${cls.name}`, s: 'title'}],
      [{v: `${T('Есеп күні', 'Дата отчёта', 'Report date')}: ${new Date(now + 5 * 3600e3).toISOString().slice(0, 10).split('-').reverse().join('.')} · SANA History`, s: 'note'}],
      [{v: T('Нәтиже — дұрыс жауаптардың үлесі. Қызғылт ұяшық — 50%-дан төмен. «Орындады» — сабақ та, сұрақтар да біткен.', 'Балл — доля верных ответов. Розовая клетка — ниже 50%. «Сделано» — пройден и урок, и вопросы.', 'A score is the share of right answers. A pink cell is below 50%. “Done” means both the lesson and the questions.'), s: 'note'}],
      ...(students.length ? [head(titles), ...facts.map((f, i) => [num(i + 1), name(f.s), day(f.s.joined), num(f.set), num(f.done), num(f.late), {v: f.debt, s: f.debt ? 'none' : 'center'}, pct(f.hw), num(f.tests.length),
        pct(mean(f.tests)), pct(f.tests.length ? Math.max(...f.tests) : null), pct(f.tests.at(-1) ?? null), {v: f.weak ? `${L(ent.ERAS[f.weak])} — ${Math.round(f.own[f.weak][0] / f.own[f.weak][1] * 100)}%` : null, s: 'text'}, day(f.last)]),
        [{v: null, s: 'footText'}, {v: classRow, s: 'footText'}, ...[2, 3, 4, 5, 6].map(() => ({v: null, s: 'foot'})), average(7, top, facts.map(f => f.hw)), {v: null, s: 'foot'}, average(9, top, facts.map(f => mean(f.tests))), average(10, top, facts.map(f => f.tests.length ? Math.max(...f.tests) : null)), average(11, top, facts.map(f => f.tests.at(-1) ?? null)), {v: null, s: 'foot'}, {v: null, s: 'foot'}]] : empty(none))]};
    if (students.length) Object.assign(summary, {freeze: [2, 4], filter: [4, 4 + students.length], heights: {1: 24, 4: 32}});

    /* 2. the register: a row for a student, a column for a homework */
    const WORD = {debt: {v: T('тапсырмады', 'не сдано', 'missing'), s: 'none'}, open: {v: T('әлі уақыт бар', 'ещё есть время', 'still open'), s: 'wait'}, away: {v: T('сыныпта болмаған', 'не был в классе', 'not in class yet'), s: 'wait'}};
    const register = {name: T('Тапсырмалар', 'Задания', 'Homework'), cols: [5, 28, ...homework.map(() => 25)], rows: homework.length && students.length ? [
      [{v: null, s: 'head'}, {v: T('Оқушы', 'Ученик', 'Student'), s: 'head'}, ...head(homework.map(hw => hw.lessons.map(lessonTitle).join(' + ')))],
      [{v: null, s: 'footText'}, {v: T('Мерзімі', 'Срок', 'Due'), s: 'footText'}, ...homework.map(hw => ({v: X.day(Date.parse(hw.due + 'T00:00:00Z')), s: 'date'}))],
      ...facts.map((f, i) => [num(i + 1), name(f.s), ...f.cells.map(c => typeof c === 'string' ? WORD[c] : {v: c.score / c.total, s: c.state !== 'done' ? c.late ? 'lateUnread' : 'unread' : c.late ? 'late' : 'pct'})]),
      [{v: null, s: 'footText'}, {v: T('Орындады', 'Сделали', 'Done'), s: 'footText'}, ...reports.map((r, h) => ({v: `${r.done} ${T('/', 'из', 'of')} ${facts.filter(f => f.cells[h] !== 'away').length}`, s: 'foot'}))],
      [], [{v: T('Пайыз — дұрыс жауаптардың үлесі. «Кеш» — мерзімнен кейін тапсырды. «Сабақ оқылмаған» — сұрақтарға жауап берді, бірақ сабақтың өзін аяқтамады.', 'Процент — доля верных ответов. «Поздно» — сдал после срока. «Без урока» — ответил на вопросы, но сам урок не прошёл.', 'The percentage is the share of right answers. “Late” means after the due day. “Lesson unread” means the questions were answered but the lesson was not finished.'), s: 'note'}]]
      : empty(students.length ? T('Әзірге тапсырма жоқ.', 'Заданий пока нет.', 'No homework yet.') : none)};
    if (homework.length && students.length) Object.assign(register, {freeze: [2, 2], heights: {1: 62}});

    /* 3. every mock test */
    const taken = students.flatMap(s => [...s.results].sort((a, b) => a.t - b.t).map(r => [name(s), day(r.t), num(r.score), num(r.total), pct(r.score / r.total)]));
    const tests = {name: T('ҰБТ тесттері', 'Тесты ЕНТ', 'UNT tests'), cols: [28, 14, 12, 12, 12], rows: taken.length ? [head([T('Оқушы', 'Ученик', 'Student'), T('Күні', 'Дата', 'Date'), T('Дұрыс', 'Верно', 'Right'), T('Барлығы', 'Всего', 'Out of'), T('Нәтиже', 'Результат', 'Score')]), ...taken]
      : empty(T('Сынақ тест әзірге тапсырылған жоқ.', 'Пробных тестов пока нет.', 'No mock tests yet.'))};
    if (taken.length) Object.assign(tests, {freeze: [1, 1], filter: [1, taken.length + 1]});

    /* 4. periods, from the mock tests */
    const all = {}; facts.forEach(f => Object.entries(f.own).forEach(([e, [ok, n]]) => { all[e] ||= [0, 0]; all[e][0] += ok; all[e][1] += n; }));
    const share = pair => pct(pair?.[1] ? pair[0] / pair[1] : null);
    const periods = {name: T('Кезеңдер', 'Периоды', 'Periods'), cols: [28, ...eras.map(() => 17)], rows: taken.length ? [head([T('Оқушы', 'Ученик', 'Student'), ...eras.map(e => L(ent.ERAS[e]))]),
      ...facts.filter(f => f.tests.length).map(f => [name(f.s), ...eras.map(e => share(f.own[e]))]), [{v: T('Бүкіл сынып', 'Весь класс', 'Whole class'), s: 'footText'}, ...eras.map(e => ({v: all[e]?.[1] ? all[e][0] / all[e][1] : null, s: 'average'}))],
      [], [{v: T('Сынақ тесттері бойынша. Қызғылт ұяшық — 50%-дан төмен.', 'По пробным тестам. Розовая клетка — ниже 50%.', 'From the mock tests. A pink cell is below 50%.'), s: 'note'}]]
      : empty(T('Кезеңдер сынақ тесттен кейін шығады.', 'Периоды появятся после пробных тестов.', 'Periods appear after a mock test.'))};
    if (taken.length) Object.assign(periods, {freeze: [1, 1], heights: {1: 48}});

    /* 5. mistakes: the ЕНТ questions of tests and homework, and the teacher's own questions */
    const missed = new Map();
    const miss = (key, q, where) => { if (!missed.has(key)) missed.set(key, {...q, test: 0, hw: 0}); missed.get(key)[where]++; };
    const bank = (id, where) => { const q = byId.get(id); if (q) miss(id, {q: L(q.q), a: L(q.a[0]), era: L(ent.ERAS[q.era])}, where); };
    students.forEach(s => {
      s.results.forEach(r => (r.wrong || []).forEach(id => bank(id, 'test')));
      homework.forEach(hw => (s.homework?.[hw.id]?.wrong || []).forEach(id => {
        const own = Array.isArray(hw.custom) ? hw.custom[hw.questions.indexOf(id)] : null;
        if (own) miss(hw.id + id, {q: own.q, a: own.options[own.answer], era: T('Мұғалім сұрағы', 'Вопрос учителя', 'Teacher’s question')}, 'hw'); else if (!hw.custom) bank(id, 'hw');
      }));
    });
    const worst = [...missed.values()].sort((a, b) => b.test + b.hw - a.test - a.hw || a.q.localeCompare(b.q)).slice(0, 50);
    const mistakes = {name: T('Қателер', 'Ошибки', 'Mistakes'), cols: [60, 42, 30, 10, 11, 12], rows: worst.length ? [head([T('Сұрақ', 'Вопрос', 'Question'), T('Дұрыс жауап', 'Верный ответ', 'Right answer'), T('Кезең', 'Период', 'Period'), T('Барлығы', 'Всего', 'Total'), T('Тестте', 'В тестах', 'In tests'), T('Тапсырмада', 'В заданиях', 'In homework')]),
      ...worst.map(m => [{v: m.q, s: 'wrap'}, {v: m.a, s: 'wrap'}, {v: m.era, s: 'wrap'}, num(m.test + m.hw), num(m.test), num(m.hw)])] : empty(T('Әзірге қате жоқ.', 'Ошибок пока нет.', 'No mistakes yet.'))};
    if (worst.length) Object.assign(mistakes, {freeze: [0, 1], filter: [1, worst.length + 1]});
    return [summary, register, tests, periods, mistakes];
  }

  function download(data, lessonTitle) {
    const bytes = window.SANA_XLSX.build(sheets({data, ent: window.SANA_ENT_DATA, lessonTitle}), styles());
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([bytes], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    a.href = url; a.download = fileName(data.class.name); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  window.SANA_CLASS_EXCEL = {sheets, styles, fileName, download};
})();

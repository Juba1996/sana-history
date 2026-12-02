'use strict';

/* «Тұлғадан сұра» көмекшісін тексеру жиынтығы.
   1) Сабақ сұрақтары — әр сабақтың өз тест сұрағы (күтілетін дереккөз — сол сабақ).
   2) Оқушы сұрақтары — оқушы тілімен қайта жазылған 35 сұрақ (күтілетін дереккөздер көрсетілген).
   3) Атласқа қатысы жоқ 30 сұрақ — көмекші бұларға жауап беруден бас тартуы керек.
   Шекті мәндер тек 1-жиынтықта баптауға пайдаланылды, 2 және 3-жиынтық бақылау үшін бөлек сақталды. */
(() => {
  const student = [
    ['Ботай мәдениеті туралы айтшы', ['#lesson/stone-botai']],
    ['Есік қорғанынан не табылды?', ['#lesson/saka-issyk']],
    ['Түрік қағанатын кім құрды?', ['#lesson/first-khaganate', '#person/bumyn']],
    ['Талас шайқасы қашан болды?', ['#lesson/zhetysu-khaganates']],
    ['Отырар неге қоршауға түсті?', ['#lesson/mongol-ulus', '#lesson/otrar', '#lesson/otrar-water']],
    ['Қазақ хандығын кімдер құрды?', ['#lesson/khanate', '#person/kerey', '#person/zhanibek', '#lesson/dulati-chronicle', '#lesson/ak-orda']],
    ['Жеті жарғы деген не?', ['#lesson/steppe-law', '#person/tauke']],
    ['Ақтабан шұбырынды қашан болды?', ['#lesson/dzungar-diplomacy']],
    ['Кенесары қозғалысы туралы айтшы', ['#lesson/kenesary-movement', '#person/kenesary']],
    ['1916 жылғы көтеріліс неге басталды?', ['#lesson/revolt-1916']],
    ['Алашорда үкіметін кім басқарды?', ['#person/alikhan', '#lesson/alash-autonomy']],
    ['Желтоқсан оқиғасы қай жылы болды?', ['#lesson/jeltoqsan', '#person/kairat', '#person/lazzat', '#person/sabira']],
    ['Семей полигоны қашан жабылды?', ['#lesson/semey-closure']],
    ['Теңге қашан енгізілді?', ['#lesson/national-currency']],
    ['Астана Ақмолаға қашан көшті?', ['#lesson/capital-relocation']],
    ['Байқоңырдан ғарышқа ұшу туралы айтшы', ['#lesson/baikonur-orbits', '#person/aubakirov', '#person/musabayev', '#person/aimbetov']],
    ['Арал теңізі неге тартылды?', ['#lesson/aral-from-space']],
    ['Абай кімнің шығармаларын аударды?', ['#person/abai', '#lesson/abai']],
    ['Шоқан Қашғарияға қашан барды?', ['#lesson/shokan', '#person/shokan']],
    ['Ыбырай Алтынсарин балаларға не істеді?', ['#lesson/altynsarin', '#person/altynsarin']],
    ['Сәукеле деген не?', ['#lesson/saukele']],
    ['Шолпы қайда тағылады?', ['#lesson/silver-jewelry']],
    ['Ясауи кесенесін кім салдырды?', ['#lesson/yasawi', '#person/yasawi']],
    ['Айша бибі кесенесі неден жасалған?', ['#lesson/aisha-bibi']],
    ['Қазақ күресі туралы айтшы', ['#lesson/kures']],
    ['Домбыраның ішектері туралы айтшы', ['#lesson/dombra']],
    ['Айтыс деген не?', ['#lesson/aitys']],
    ['Бата қашан беріледі?', ['#lesson/bata']],
    ['Сүйінші деген не?', ['#lesson/suyinshi']],
    ['Әлия Молдағұлова қайда қаза болды?', ['#person/aliya']],
    ['Қаныш Сәтбаев қандай кенді зерттеді?', ['#person/satbayev']],
    ['Томирис кімге қарсы шықты?', ['#person/tomiris']],
    ['Әл-Фараби қай өңірмен байланысты?', ['#person/farabi']],
    ['Күлтегін ескерткіші қашан қойылды?', ['#person/kultegin', '#lesson/orkhon-witness', '#person/bilge']],
    ['Мұстафа Шоқай қандай журнал шығарды?', ['#person/mustafa']]
  ];
  const outside = [
    'Айфон қашан шықты?', 'Футболдан әлем чемпионатын кім жеңді?', 'Наполеон қай жылы туды?', 'Python бағдарламалау тілі не үшін керек?',
    'Ай мен Жердің арақашықтығы қанша?', 'Эйфель мұнарасының биіктігі қанша?', 'Фотосинтез дегеніміз не?', 'Пицца қалай пісіріледі?',
    'Ньютонның үшінші заңы не туралы?', 'Америка Құрама Штаттарының президенті кім?', 'Шахматта ат қалай жүреді?', 'Марс планетасында су бар ма?',
    'Бетховен қандай симфония жазды?', 'Компьютердің процессоры қалай жұмыс істейді?', 'Ертең ауа райы қандай болады?', 'Динозаврлар қашан жойылды?',
    'Интернетті кім ойлап тапты?', 'Лондон метросы қашан ашылды?', 'Химиялық элементтер кестесін кім жасады?', 'Ежелгі Грециядағы Олимпиада ойындары қашан басталды?',
    'Ресей империясының бірінші императоры кім болды?', 'Ұлы Қытай қорғанын кім салдырды?', 'Рим империясы қашан құлады?', 'Шекспир қандай пьесалар жазды?',
    'Леонардо да Винчи қандай сурет салды?', 'Жапонияның астанасы қай қала?', 'Сталинград шайқасы қашан болды?', 'Африкадағы ең ұзын өзен қайсы?',
    'Ұялы телефон қашан пайда болды?', 'Мысыр пирамидаларын кім салдырды?'
  ];

  function run() {
    const A = window.TARIH_ASK, i18n=window.SANA_I18N;
    const language=i18n?.lang||'kk', localize=q=>i18n?.ui(q)??q;
    const lessonSet = window.TARIH_CATEGORIES.flatMap(c => c.lessons).filter(l => l.question).map(l => [language==='kk'?l.question:i18n.lesson(l).question, ['#lesson/' + l.id]]);
    const judge = set => set.map(([q, expected]) => {
      const r = A.ask(q, null);
      const top3 = (r.ranking || []).map(x => x.doc.href);
      return {q, answered: r.kind === 'answer', right: r.kind === 'answer' && expected.includes(r.doc?.href), inTop3: top3.some(h => expected.includes(h)), got: r.doc?.title || ''};
    });
    const summary = rows => {
      const n = rows.length, answered = rows.filter(x => x.answered).length, right = rows.filter(x => x.right).length;
      return {n, answered, right, top3: rows.filter(x => x.inTop3).length, precision: answered ? right / answered : 0};
    };
    const lessons = judge(lessonSet), students = judge(student.map(([q,expected])=>[localize(q),expected]));
    const out = outside.map(localize).map(q => {
      const answer=A.ask(q,null);
      return {q,answered:answer.kind==='answer',got:answer.doc?.title||''};
    });
    return {language,lessons: summary(lessons), students: summary(students), outside: {n: out.length, refused: out.filter(x => !x.answered).length},
      misses: [...students.filter(x => !x.right), ...lessons.filter(x => !x.right)], leaks: out.filter(x => x.answered)};
  }
  window.TARIH_ASK_EVAL = {student, outside, run};
})();

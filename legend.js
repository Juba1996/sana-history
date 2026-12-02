'use strict';

/* «Дерек пе, аңыз ба?» — дерек түрін ажырату ойыны. Әр карточка атластағы сабақ не өмірбаян мәтініне сүйенеді. */
(() => {
  const P = window.TARIH_PLAY;
  const KINDS = [
    ['witness', 'Сол заманның айғағы', 'Оқиға кезінде жасалған жазу, құжат, күнделік, зат немесе түсірілім', 'scroll'],
    ['later', 'Кейінгі баяндау', 'Оқиғадан кейін өзге автор жазған шежіре, тарих немесе зерттеу', 'book'],
    ['oral', 'Ауыз әдебиеті мен аңыз', 'Жыр, толғау, аңыз: ел жадында сақталып, ауыздан ауызға жеткен', 'music']
  ];
  const ITEMS = [
    {text: 'Орхон өзені бойында 732 жылы Күлтегінге арналған кешенде қойылған көне түркі жазуы', kind: 'witness',
      why: 'Тас жазу Күлтегін мен Білге қаған заманында қойылған. Бірақ ондағы Бумын заманы туралы бөлік VI ғасырдан кейін жазылғанын да ескер.', href: '#lesson/orkhon-witness'},
    {text: 'Геродоттың «Тарихындағы» массагет патшайымы Томирис пен парсы патшасы Кир туралы әңгіме', kind: 'later',
      why: 'Бізге жеткен әңгіме оқиғадан шамамен бір ғасыр кейін қағазға түскен. Автор оқиғаны көзімен көрмеген.', href: '#person/tomiris'},
    {text: 'Полиэннің парсы қолын сусыз далаға бастап кеткен сақ Шырақ туралы баяндауы', kind: 'later',
      why: 'Полиэн оқиғаны бірнеше ғасыр кейін жазған. Сондықтан Шырақ туралы мәліметті аңыздық дәстүр арқылы танимыз.', href: '#person/shyrak'},
    {text: 'Мұхаммед Хайдар Дулатидың XVI ғасырда жазған «Тарих-и Рашиди» еңбегіндегі Керей мен Жәнібектің көші туралы хабар', kind: 'later',
      why: 'Дулати өзі өмір сүрген уақыттан бұрын болған оқиғаны баяндайды. Хабар маңызды, бірақ оның жазылған кезін ескеріп оқимыз.', href: '#lesson/dulati-chronicle'},
    {text: 'Жыраудың Абылай ханның мінезі мен беделін жырлаған толғауы', kind: 'oral',
      why: 'Жырау елдің басына түскен күнді, ханның мінезі мен беделін жырға қосады. Толғау жұрттың оқиғаны қалай есте сақтағанын көрсетеді.', href: '#lesson/abylai'},
    {text: 'Көрші елдің шенеунігі жазған құжат: келіссөздің күні мен елшінің не сұрағаны көрсетілген', kind: 'witness',
      why: 'Шенеунік келіссөз кезінде оның күнін және елшінің талабын қағазға түсіреді. Бірақ бұл да бір тараптың көзқарасы екенін ұмытпа.', href: '#lesson/abylai'},
    {text: 'Шоқан Уәлихановтың 1858–1859 жылдардағы Қашғария сапарында жазған күнделігі', kind: 'witness',
      why: 'Зерттеуші көрген мекені мен кездескен адамын сапар кезінде белгілеген. Кейбір мәліметті ол жергілікті әңгімешіден де алған.', href: '#lesson/shokan'},
    {text: 'Шоқан жыршының айтуынан жазып алған «Манас» жырының «Көкетай ханның асы» бөлімі', kind: 'oral',
      why: 'Мәтінді Шоқан қағазға түсірсе де, оның мазмұны — жыршылар ауыздан ауызға жеткізген эпос. Жырдағы оқиғаны болған күйінде қабылдамаймыз.', href: '#lesson/shokan'},
    {text: 'Тараз маңындағы Айша бибі туралы ел аузындағы махаббат хикаясы', kind: 'oral',
      why: 'Аңыз адамдардың ескерткішті қалай есте сақтағанын көрсетеді. Ал кесененің жасалуын тану үшін оның тақташаларын, өлшемін және музей сипаттамасын зерттейміз.', href: '#lesson/aisha-bibi'},
    {text: 'Отырардағы қазба кезінде табылған, Қытайда соғылған теңге', kind: 'witness',
      why: 'Олжа сол заманнан қалған зат. Ол Отырардың алыс өлкелермен байланысын айғақтайды, бірақ оны кім әкелгенін өзі айтпайды.', href: '#lesson/otrar'},
    {text: 'NASA спутнигі 2000 және 2014 жылдары түсірген Арал теңізінің суреттері', kind: 'witness',
      why: 'Түсірілім сол сәттегі жағдайды тіркейді. Екі жылдың суретін салыстырып, судың қай тұста шегінгенін көрсетуге болады.', href: '#lesson/aral-from-space'},
    {text: 'Күйші күй тартар алдында айтатын оның шығу тарихы туралы әңгіме', kind: 'oral',
      why: 'Күйдің аңызы әуенді қалай тыңдау керегін түсіндіреді. Бұл — ауызша дәстүр, оқиғаның құжаты емес.', href: '#lesson/dombra'},
    {text: 'Балуанның қайратын әсірелеп суреттейтін жыр', kind: 'oral',
      why: 'Жыршы күш иесінің қайратын әсірелеп суреттеуі мүмкін. Жарыс нәтижесін анықтау үшін жарыстың өз хаттамасына жүгінеміз.', href: '#lesson/kures'},
    {text: 'Жарыс хаттамасы: кімнің кіммен белдесіп, қай орын алғаны тіркелген', kind: 'witness',
      why: 'Хаттама жарыс кезінде толтырылады. Ол жыр сияқты адамның қай қасиетін қадірлегенін емес, нәтижені көрсетеді.', href: '#lesson/kures'}
  ];
  const ROUND = 8;

  function render(id, ctx) {
    const {state, save, esc, ic, crumbs} = ctx;
    const main = document.getElementById('main');
    const valid = new Set(window.TARIH_CATEGORIES.flatMap(c => c.lessons.map(l => l.id)));
    const link = href => href.startsWith('#lesson/') && !valid.has(href.slice(8)) ? '' : href;
    let deck = [], index = 0, score = 0, answered = false, mistakes = [];
    function start() {
      const byKind = KINDS.map(([k]) => P.shuffle(ITEMS.filter(x => x.kind === k)));
      deck = P.shuffle([...byKind[0].slice(0, 3), ...byKind[1].slice(0, 2), ...byKind[2].slice(0, 3)]).slice(0, ROUND);
      index = 0; score = 0; mistakes = [];
      card();
    }
    function shell(inner) {
      main.innerHTML = `<div class="shell inner pl-sources">${crumbs([['Жаттығу алаңы', '#practice'], ['Дерек пе, аңыз ба?']])}
        <div class="eyebrow">${ic('book')} Тарихшының шеберханасы</div><h1 class="page-title">Дерек пе, аңыз ба?</h1>
        <p class="pl-lead">Тарихшы әр деректен алдымен оның қашан және кімнің қолымен жасалғанын сұрайды. Карточкадағы дерекке қарап, оның түрін анықта.</p>
        <div class="pl-kinds">${KINDS.map(([k, name, text, icon]) => `<div class="pl-kind-key"><span>${ic(icon)}</span><div><b>${name}</b><small>${text}</small></div></div>`).join('')}</div>${inner}</div>`;
    }
    function card() {
      const item = deck[index];
      answered = false;
      shell(`<section class="pl-card-stage"><div class="pl-progress"><span>${index + 1} / ${deck.length}</span><i style="--w:${100 * index / deck.length}%"></i><b>${ic('check')} ${score}</b></div>
        <article class="pl-source-card"><div class="eyebrow">${ic('scroll')} Дерек</div><p>${esc(item.text)}</p></article>
        <div class="pl-kind-buttons">${KINDS.map(([k, name, , icon]) => `<button type="button" class="pl-kind" data-k="${k}">${ic(icon)}<span>${name}</span></button>`).join('')}</div>
        <div class="pl-feedback" role="status"></div></section>`);
      main.querySelectorAll('[data-k]').forEach(b => b.onclick = () => choose(b));
    }
    function choose(btn) {
      if (answered) return;
      answered = true;
      const item = deck[index];
      const ok = btn.dataset.k === item.kind;
      if (ok) score++; else mistakes.push(item);
      main.querySelector('.pl-progress b').innerHTML = `${ic('check')} ${score}`;
      main.querySelectorAll('[data-k]').forEach(b => { b.disabled = true; if (b.dataset.k === item.kind) b.classList.add('right'); });
      if (!ok) btn.classList.add('wrong');
      const kindName = KINDS.find(([k]) => k === item.kind)[1];
      const href = link(item.href);
      main.querySelector('.pl-feedback').innerHTML = `<p class="${ok ? 'pl-good' : 'pl-bad'}">${ok ? ic('check') + ' Дұрыс!' : 'Бұл жолы басқа: '} <b>${kindName}</b></p><p>${esc(item.why)}</p>
        <div class="pl-row">${href ? `<a class="text-link" href="${href}">${ic('book')} Дерекке оралу</a>` : ''}<button type="button" class="btn" id="pl-next">${index + 1 < deck.length ? ic('right') + ' Келесі дерек' : ic('award') + ' Нәтижені көру'}</button></div>`;
      document.getElementById('pl-next').onclick = () => { index++; index < deck.length ? card() : finish(); };
      document.getElementById('pl-next').focus({preventScroll: true});
    }
    function finish() {
      const got = P.addMats(state, score >= 6 ? {linen: 1, yew: 1, supplies: 1} : {linen: 1});
      const best = Math.max(Number.isSafeInteger(state.legendBest) ? state.legendBest : 0, score);
      state.legendBest = best;
      const extra = score === deck.length ? P.award(state, 'sources') : '';
      save();
      shell(`<section class="pl-card-stage pl-result"><div class="eyebrow">${ic('award')} Нәтиже</div><h2>${score} / ${deck.length}</h2>
        <p>${score === deck.length ? 'Керемет! Сен деректі тарихшыша саралайсың.' : score >= 6 ? 'Жақсы нәтиже. Қателескен деректерге тағы бір рет қара.' : 'Дерек түрін ажырату дағдыны қажет етеді. Тағы бір айналым ойнап көр.'}</p>
        <p class="pl-reward">${ic('box')} Сыйлық: ${esc(got)}${extra ? ' · ' + esc(extra) : ''}</p><p class="pl-note">Ең жақсы нәтижең: ${best} / ${deck.length}</p>
        ${mistakes.length ? `<h3>Қайта қара</h3><ul class="pl-recap">${mistakes.map(m => `<li>${esc(m.text)} — <b>${KINDS.find(([k]) => k === m.kind)[1]}</b></li>`).join('')}</ul>` : ''}
        <div class="pl-row"><button type="button" class="btn" id="pl-again">${ic('right')} Жаңа айналым</button><a class="outline-btn" href="#practice">Жаттығу алаңы</a></div></section>`);
      document.getElementById('pl-again').onclick = start;
    }
    start();
    return {title: 'Дерек пе, аңыз ба?'};
  }
  P.register('legend', {nav: 'practice', render});
})();

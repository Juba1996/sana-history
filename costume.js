'use strict';

/* «Ұлттық киім» — кейіпкерді дәстүрге сай киіндіру ойыны. Сипаттамалар атластағы сабақтарға сүйенеді. */
(() => {
  const P = window.TARIH_PLAY;
  const SLOTS = [['head', 'Бас киім'], ['body', 'Сырт киім'], ['feet', 'Аяқ киім мен шалбар'], ['extra', 'Әшекей не жарақ']];
  const ITEMS = {
    saukele: {slot: 'head', who: 'bride', name: 'Сәукеле', text: 'Қазақ қызының ұзатылғанда киетін биік бас киімі. Ұшы сүйір, екі жағында салпыншағы бар. Оны асыл тастармен, салпыншақтармен, кестемен әшекейлеген.', lesson: 'saukele',
      svg: '<path class="c-gold" d="M86 52 100 6l14 46z"/><path class="c-line" d="M90 40h20M93 28h14M96 17h8"/><circle class="c-gem" cx="100" cy="46" r="3"/><path class="c-line" d="M86 52 80 112M114 52l6 60"/><circle class="c-gem" cx="80" cy="114" r="2.5"/><circle class="c-gem" cx="120" cy="114" r="2.5"/>'},
    dulyga: {slot: 'head', who: 'batyr', name: 'Дулыға', text: 'Жауынгердің басын соғыста қорғайтын металл бас киім.', lesson: null, general: true,
      svg: '<path class="c-steel" d="M77 62c0-18 10-28 23-28s23 10 23 28z"/><path class="c-line" d="M100 34V18"/><path class="c-steel" d="M77 62c-2 12 0 22 6 28l5-2c-3-8-4-16-3-26zM123 62c2 12 0 22-6 28l-5-2c3-8 4-16 3-26z"/><path class="c-line" d="M100 62v12"/>'},
    tymak: {slot: 'head', who: 'rider', name: 'Тымақ', text: 'Аң терісінен тігілетін жылы қысқы бас киім. Құлақшыны құлақ пен желкені суықтан қорғайды.', lesson: null, general: true,
      svg: '<path class="c-fur" d="M76 60c0-16 10-26 24-26s24 10 24 26z"/><path class="c-fur" d="M76 58c-6 10-6 24 0 32l8-2V60zM124 58c6 10 6 24 0 32l-8-2V60z"/><path class="c-line" d="M82 46c10-6 26-6 36 0"/>'},
    kamzol: {slot: 'body', who: 'bride', name: 'Ұзын көйлек пен камзол', text: 'Ұзын көйлектің сыртынан киілетін жеңсіз, қонымды киім. Мерекелік камзолды кестемен әшекейлеген.', lesson: null, general: true,
      svg: '<path class="c-sleeve-red" d="M80 110 65 174M120 110l15 64"/><path class="c-red" d="M80 104q20-6 40 0l24 186H56z"/><path class="c-gold" d="M80 104h40l4 64H76z"/><path class="c-line" d="M100 106v60M92 120h-6M92 136h-6M108 120h6M108 136h6"/>'},
    sauyt: {slot: 'body', who: 'batyr', name: 'Сауыт', text: 'Жауынгердің денесін қорғайтын киім. Ол темір шығыршықтардан не тақташалардан жасалған.', lesson: null, general: true,
      svg: '<path class="c-sleeve-mail" d="M79 110 71 142M121 110l8 32"/><path class="c-mail" d="M76 104q24-7 48 0l8 106H68z"/><path class="c-line" d="M72 150h56M70 180h60"/>'},
    shapan: {slot: 'body', who: 'rider', name: 'Шапан', text: 'Көйлектің сыртынан киетін ұзын сырт киім. Оны шұға, барқыт сияқты матадан тіккен. Сыйлы қонақтың иығына шапан жабу — ерекше құрметтің белгісі.', lesson: 'rider',
      svg: '<path class="c-blue" d="M74 104h52l14 140H60z"/><path class="c-blue" d="M74 106 54 176l12 4 14-52M126 106l20 70-12 4-14-52"/><path class="c-line" d="M100 106v138M86 106l14 30 14-30"/><path class="c-gold-line" d="M60 244h80"/>'},
    heels: {slot: 'feet', who: 'bride', name: 'Өкшелі етік', text: 'Әйелдердің мерекелік етігі. Ұзын көйлектің етегінен көбіне тек ұшы көрінеді.', lesson: null, general: true,
      svg: '<path class="c-red" d="M78 284h18l4 14H74zM104 284h18l4 14h-26z"/><path class="c-gold" d="M76 298h6v8h-6zM118 298h6v8h-6z"/>'},
    boots: {slot: 'feet', who: 'batyr', name: 'Қонышты етік', text: 'Былғарыдан тігілген биік қонышты етік. Ат үстінде жүруге ыңғайлы.', lesson: null, general: true,
      svg: '<path class="c-leather" d="M80 228h18v66l6 8H74l6-8zM102 228h18v66l6 8h-30l6-8z"/>'},
    trousers: {slot: 'feet', who: 'rider', name: 'Кең шалбар', text: 'Салт атты ат үстінде отыруға ыңғайлы кең шалбар киген.', lesson: 'rider',
      svg: '<path class="c-cloth" d="M76 200h48l4 84h-22l-6-60-6 60H72z"/><path class="c-leather" d="M72 274h22l2 22H70zM106 274h22l2 22h-26z"/>'},
    sholpy: {slot: 'extra', who: 'bride', name: 'Шолпы', text: 'Шашқа, көбіне бұрымға тағылатын әшекей. Оның салпыншақ бөлшектері адам қозғалғанда бірге қозғалып, сыңғырлайды.', lesson: 'silver-jewelry',
      svg: '<path class="c-line" d="M82 74c-6 20-6 44-2 66M118 74c6 20 6 44 2 66"/><circle class="c-silver" cx="80" cy="146" r="5"/><circle class="c-silver" cx="120" cy="146" r="5"/><path class="c-line" d="M76 151v8M80 151v10M84 151v8M116 151v8M120 151v10M124 151v8"/>'},
    bow: {slot: 'extra', who: 'batyr', name: 'Садақ пен қорамсақ', text: 'Садақ пен жебе — дала жауынгерінің қаруы. Жебені қорамсаққа салып алып жүрген.', lesson: null, general: true,
      svg: '<path class="c-leather-line" d="M136 92c22 30 22 90 0 120"/><path class="c-line" d="M136 92v120"/><path class="c-leather" d="M56 120l12-4 10 60-12 4z"/><path class="c-line" d="M60 118l-4-14M64 116l-2-14M68 115v-13"/>'},
    belt: {slot: 'extra', who: 'rider', name: 'Белбеу', text: 'Атқа мінгенде шапанның етегі желбіреп кетпес үшін белді буған.', lesson: 'rider',
      svg: '<path class="c-leather" d="M68 168h64v12H68z"/><rect class="c-gold" x="94" y="166" width="12" height="16" rx="2"/><path class="c-leather" d="M118 180l4 26h-6l-4-26z"/>'}
  };
  const HEROES = [
    {id: 'bride', name: 'Қалыңдық', text: 'Ұзату тойына дайындалған қыз', ic: 'traditions'},
    {id: 'batyr', name: 'Батыр', text: 'Жорыққа аттанған жауынгер', ic: 'award'},
    {id: 'rider', name: 'Салт атты', text: 'Қысқы жолға шыққан жолаушы', ic: 'compass'}
  ];
  const base = '<g class="c-base"><path class="c-arm" d="M80 110 65 176M120 110l15 66"/><circle cx="65" cy="180" r="5"/><circle cx="135" cy="180" r="5"/><path d="M82 204h15l-2 92H84zM103 204h15l-1 92h-12z"/><path d="M80 104q20-6 40 0l8 100H72z"/><path d="M93 86h14v18H93z"/><circle cx="100" cy="70" r="19"/><circle class="c-eye" cx="93" cy="70" r="1.7"/><circle class="c-eye" cx="107" cy="70" r="1.7"/><path class="c-mouth" d="M95 79q5 3 10 0"/></g>';

  function render(id, ctx) {
    const {state, save, esc, ic, crumbs} = ctx;
    const main = document.getElementById('main');
    const valid = new Set(window.TARIH_CATEGORIES.flatMap(c => c.lessons.map(l => l.id)));
    const solved = new Set(Array.isArray(state.costumeDone) ? state.costumeDone : []);
    let hero = HEROES.find(h => h.id === id) || HEROES.find(h => !solved.has(h.id)) || HEROES[0];
    let worn = {}, checked = false;
    function figure() {
      const order = ['feet', 'body', 'extra', 'head'];
      return `<svg class="pl-figure" viewBox="0 0 200 320" role="img" aria-label="${esc(hero.name)} кейіпкері">${base}${order.map(s => worn[s] ? `<g class="c-item ${checked ? (ITEMS[worn[s]].who === hero.id ? 'ok' : 'bad') : ''}">${ITEMS[worn[s]].svg}</g>` : '').join('')}</svg>`;
    }
    function draw(message = '') {
      const complete = SLOTS.every(([s]) => worn[s]);
      main.innerHTML = `<div class="shell inner pl-costume">${crumbs([['Жаттығу алаңы', '#practice'], ['Ұлттық киім']])}
        <div class="eyebrow">${ic('life')} Киім және дәстүр</div><h1 class="page-title">Ұлттық киім</h1>
        <p class="pl-lead">Кейіпкерді таңда да, оны дәстүрге сай киіндір. Әр бөлікке бір зат керек. Затты басқанда оның сипаттамасы ашылады. Барлығын таңдағаннан кейін «Тексеру» батырмасын бас.</p>
        <div class="pl-heroes">${HEROES.map(h => `<button type="button" class="pl-hero ${h.id === hero.id ? 'on' : ''}" data-hero="${h.id}">${ic(h.ic)}<span><b>${h.name}</b><small>${h.text}</small></span>${solved.has(h.id) ? `<em>${ic('check')}</em>` : ''}</button>`).join('')}</div>
        <div class="pl-costume-layout"><div class="pl-figure-card">${figure()}<p class="pl-note">Сызба — жобаға арналған шартты бейне, нақты бұйымның көшірмесі емес.</p></div>
        <div class="pl-wardrobe">${SLOTS.map(([s, title]) => `<div class="pl-slot"><h3>${title}</h3><div class="pl-slot-items">${Object.entries(ITEMS).filter(([, it]) => it.slot === s).map(([k, it]) => `<button type="button" class="pl-item ${worn[s] === k ? 'on' : ''} ${checked && worn[s] === k ? (it.who === hero.id ? 'ok' : 'bad') : ''}" data-slot="${s}" data-item="${k}" aria-pressed="${worn[s] === k}">${esc(it.name)}</button>`).join('')}</div></div>`).join('')}
          <div class="pl-item-info" id="pl-info" aria-live="polite">${message}</div>
          <div class="pl-row"><button type="button" class="btn" id="pl-check" ${complete ? '' : 'disabled'}>${ic('check')} Тексеру</button><button type="button" class="outline-btn" id="pl-reset">Шешіндіру</button></div></div></div></div>`;
      main.querySelectorAll('[data-hero]').forEach(b => b.onclick = () => { hero = HEROES.find(h => h.id === b.dataset.hero); worn = {}; checked = false; draw(); });
      main.querySelectorAll('[data-item]').forEach(b => b.onclick = () => {
        worn[b.dataset.slot] = b.dataset.item; checked = false;
        const it = ITEMS[b.dataset.item];
        draw(`<h3>${esc(it.name)}</h3><p>${esc(it.text)}</p>${it.lesson && valid.has(it.lesson) ? `<a class="text-link" href="#lesson/${it.lesson}">${ic('book')} Сабақта толығырақ</a>` : ''}${it.general ? '<p class="pl-note">Жалпы анықтама. Атласта бұл бұйымға арналған жеке сабақ әлі жоқ.</p>' : ''}`);
      });
      document.getElementById('pl-reset').onclick = () => { worn = {}; checked = false; draw(); };
      document.getElementById('pl-check').onclick = check;
    }
    function check() {
      checked = true;
      const wrong = SLOTS.filter(([s]) => ITEMS[worn[s]].who !== hero.id);
      if (wrong.length) {
        draw(`<p class="pl-bad">Әзірге дәл емес: ${wrong.map(([s, t]) => `${t.toLocaleLowerCase('kk')} (${esc(ITEMS[worn[s]].name)})`).join(', ')}.</p><p>${wrong.map(([s]) => { const it = ITEMS[worn[s]]; return `«${esc(it.name)}» — ${esc(HEROES.find(h => h.id === it.who).name.toLocaleLowerCase('kk'))} киімі.`; }).join(' ')} Қызыл белгіленген затты ауыстырып көр.</p>`);
        return;
      }
      let msg = `<p class="pl-good">${ic('check')} Керемет! ${esc(hero.name)} дәстүрге сай киінді.</p>`;
      if (!solved.has(hero.id)) {
        solved.add(hero.id); state.costumeDone = [...solved];
        const got = P.addMats(state, {linen: 1, silk: 1, leather: 1});
        msg += `<p class="pl-reward">${ic('box')} Сыйлық: ${esc(got)}</p>`;
        if (solved.size === HEROES.length) msg += `<p class="pl-good">${esc(P.award(state, 'costume'))}</p>`;
        save();
      }
      const next = HEROES.find(h => !solved.has(h.id));
      draw(msg + (next ? `<button type="button" class="outline-btn" data-next="${next.id}">${ic('right')} Келесі кейіпкер: ${next.name}</button>` : '<p>Үш кейіпкер де дайын!</p>'));
      main.querySelector('[data-next]')?.addEventListener('click', e => { hero = HEROES.find(h => h.id === e.currentTarget.dataset.next); worn = {}; checked = false; draw(); });
    }
    draw(`<p>Алдымен ${esc(hero.name.toLocaleLowerCase('kk'))} үшін бас киімді таңда.</p>`);
    return {title: 'Ұлттық киім'};
  }
  P.register('costume', {nav: 'practice', render});
})();

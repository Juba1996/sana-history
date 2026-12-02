'use strict';

/* «Тарихи сайыс» — бір құрылғыдағы екі ойыншыға арналған кезекті викторина. */
(() => {
  const P = window.TARIH_PLAY;
  const ROUNDS = 10, SECONDS = 20;

  function buildQuestions() {
    const lessons = window.TARIH_CATEGORIES.flatMap(c => c.lessons)
      .filter(l => l.question && Array.isArray(l.options) && l.options.length === 3 && Number.isInteger(l.correct))
      .map(l => ({q: l.question, options: l.options, correct: l.correct, explain: l.explanation || '', href: '#lesson/' + l.id, tag: l.title}));
    const people = window.TARIH_ATLAS.people.filter(P.playable);
    const persons = P.shuffle(people).slice(0, 12).map(p => {
      const others = P.shuffle(people.filter(o => o.era === p.era && o.id !== p.id)).slice(0, 2);
      const options = P.shuffle([p, ...others]);
      return {q: 'Бұл кім туралы? ' + p.clue, options: options.map(o => o.name), correct: options.indexOf(p), explain: p.name + ' · ' + p.role + ', ' + p.period + '.', href: '#person/' + p.id, tag: 'Тұлғалар атласы'};
    });
    const pick = [...P.shuffle(lessons).slice(0, ROUNDS / 2), ...persons.slice(0, ROUNDS / 2)];
    return P.shuffle(pick);
  }

  function render(id, ctx) {
    const {state, save, esc, ic, crumbs} = ctx;
    const main = document.getElementById('main');
    let names = Array.isArray(state.duelNames) && state.duelNames.length === 2 ? state.duelNames : ['1-ойыншы', '2-ойыншы'];
    let qs = [], i = 0, scores = [0, 0], fifty = [true, true], timer = null, left = SECONDS, locked = false, log = [];
    const stop = () => { clearInterval(timer); timer = null; };
    function frame(inner) {
      main.innerHTML = `<div class="shell inner pl-duel">${crumbs([['Жаттығу алаңы', '#practice'], ['Тарихи сайыс']])}
        <div class="eyebrow">${ic('award')} Екі ойыншы · бір құрылғы</div><h1 class="page-title">Тарихи сайыс</h1>${inner}</div>`;
    }
    function setup() {
      stop();
      frame(`<p class="pl-lead">Ойыншылар кезекпен ${ROUNDS} сұраққа жауап береді. Әр сұраққа ${SECONDS} секунд. Дұрыс жауап 10 ұпай әкеледі, жылдам жауапқа 5 ұпайға дейін қосылады. Әр ойыншы «50/50» көмегін бір рет пайдалана алады.</p>
        <form class="pl-duel-setup" id="pl-setup"><label class="pl-field"><span>Бірінші ойыншы</span><input name="a" maxlength="18" value="${esc(names[0])}" required></label>
        <span class="pl-vs">VS</span><label class="pl-field"><span>Екінші ойыншы</span><input name="b" maxlength="18" value="${esc(names[1])}" required></label>
        <button class="btn" type="submit">${ic('right')} Сайысты бастау</button></form>
        <p class="pl-note">Сұрақтар атластағы сабақтар мен тұлғалардың өмірбаянынан алынады. Пернетақтада 1, 2, 3 сандарымен жауап беруге болады.</p>`);
      document.getElementById('pl-setup').onsubmit = e => {
        e.preventDefault();
        const f = e.target;
        names = [f.a.value.trim() || '1-ойыншы', f.b.value.trim() || '2-ойыншы'];
        state.duelNames = names; save();
        qs = buildQuestions(); i = 0; scores = [0, 0]; fifty = [true, true]; log = [];
        handover();
      };
    }
    const player = () => i % 2;
    function scoreboard() {
      return `<div class="pl-score">${names.map((n, k) => `<div class="${k === player() ? 'turn' : ''}"><span>${esc(n)}</span><b>${scores[k]}</b></div>`).join('<em>:</em>')}</div>`;
    }
    function handover() {
      stop();
      frame(`${scoreboard()}<section class="pl-handover"><p>${i + 1}-сұрақ · ${ROUNDS} сұрақтың</p><h2>Кезек: ${esc(names[player()])}</h2><p>Құрылғыны ${esc(names[player()])} ойыншысына бер.</p>
        <button type="button" class="btn" id="pl-go">${ic('right')} Дайынмын</button></section>`);
      document.getElementById('pl-go').onclick = ask;
      document.getElementById('pl-go').focus();
    }
    function ask() {
      const q = qs[i];
      locked = false; left = SECONDS;
      frame(`${scoreboard()}<section class="pl-duel-q"><div class="pl-timer"><i id="pl-time" style="--w:100%"></i><span id="pl-sec">${SECONDS}</span></div>
        <div class="eyebrow">${ic('book')} ${esc(q.tag)} · ${esc(names[player()])}</div><h2>${esc(q.q)}</h2>
        <div class="pl-answers">${q.options.map((o, k) => `<button type="button" class="pl-answer" data-a="${k}"><kbd>${k + 1}</kbd>${esc(o)}</button>`).join('')}</div>
        <div class="pl-row"><button type="button" class="outline-btn pl-small" id="pl-fifty" ${fifty[player()] ? '' : 'disabled'}>50/50</button></div>
        <div class="pl-feedback" role="status"></div></section>`);
      main.querySelectorAll('[data-a]').forEach(b => b.onclick = () => answer(+b.dataset.a));
      document.getElementById('pl-fifty').onclick = () => {
        if (!fifty[player()] || locked) return;
        fifty[player()] = false;
        const wrong = q.options.map((_, k) => k).filter(k => k !== q.correct);
        const drop = wrong[Math.floor(Math.random() * wrong.length)];
        const btn = main.querySelector(`[data-a="${drop}"]`);
        btn.disabled = true; btn.classList.add('gone');
        document.getElementById('pl-fifty').disabled = true;
      };
      timer = setInterval(() => {
        left--;
        const bar = document.getElementById('pl-time'), sec = document.getElementById('pl-sec');
        if (!bar) { stop(); return; }
        bar.style.setProperty('--w', (100 * left / SECONDS) + '%'); sec.textContent = left;
        if (left <= 0) answer(-1);
      }, 1000);
    }
    function answer(k) {
      if (locked) return;
      locked = true; stop();
      const q = qs[i], ok = k === q.correct;
      const gained = ok ? 10 + Math.min(5, Math.floor(left / 4)) : 0;
      scores[player()] += gained;
      log.push({q, ok, who: player()});
      main.querySelectorAll('[data-a]').forEach(b => { b.disabled = true; if (+b.dataset.a === q.correct) b.classList.add('right'); if (+b.dataset.a === k && !ok) b.classList.add('wrong'); });
      main.querySelector('.pl-score').outerHTML = scoreboard();
      main.querySelector('.pl-feedback').innerHTML = `<p class="${ok ? 'pl-good' : 'pl-bad'}">${ok ? `${ic('check')} Дұрыс! +${gained} ұпай` : k < 0 ? 'Уақыт бітті.' : 'Қате.'}</p>${q.explain ? `<p>${esc(q.explain)}</p>` : ''}
        <button type="button" class="btn" id="pl-next">${i + 1 < qs.length ? ic('right') + ' Келесі ойыншы' : ic('award') + ' Нәтиже'}</button>`;
      document.getElementById('pl-next').onclick = () => { i++; i < qs.length ? handover() : finish(); };
      document.getElementById('pl-next').focus({preventScroll: true});
    }
    function finish() {
      stop();
      const [a, b] = scores, tie = a === b, win = a > b ? 0 : 1;
      const got = P.addMats(state, {steel: 1, leather: 1});
      const extra = tie ? '' : P.award(state, 'duel');
      save();
      frame(`<section class="pl-handover pl-result"><div class="eyebrow">${ic('award')} Сайыс аяқталды</div>
        <h2>${tie ? 'Тең түсті!' : `Жеңімпаз: ${esc(names[win])}`}</h2><div class="pl-score big">${names.map((n, k) => `<div class="${!tie && k === win ? 'turn' : ''}"><span>${esc(n)}</span><b>${scores[k]}</b></div>`).join('<em>:</em>')}</div>
        <p class="pl-reward">${ic('box')} Шеберханаға: ${esc(got)}${extra ? ' · ' + esc(extra) : ''}</p>
        ${log.some(x => !x.ok) ? `<h3>Қайталауға тұрарлық сұрақтар</h3><ul class="pl-recap">${log.filter(x => !x.ok).map(x => `<li>${esc(x.q.q)} — <b>${esc(x.q.options[x.q.correct])}</b> · <a href="${x.q.href}">Оқу</a></li>`).join('')}</ul>` : '<p>Екеуің де бірде-бір қателеспедіңдер!</p>'}
        <div class="pl-row"><button type="button" class="btn" id="pl-again">${ic('right')} Қайта ойнау</button><a class="outline-btn" href="#practice">Жаттығу алаңы</a></div></section>`);
      document.getElementById('pl-again').onclick = setup;
    }
    const keys = e => {
      if (!main.querySelector('.pl-duel-q') || locked || /input|textarea/i.test(e.target.tagName)) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 3) { const b = main.querySelector(`[data-a="${n - 1}"]`); if (b && !b.disabled) answer(n - 1); }
    };
    document.addEventListener('keydown', keys);
    setup();
    return {title: 'Тарихи сайыс', dispose: () => { stop(); document.removeEventListener('keydown', keys); }};
  }
  P.register('duel', {nav: 'practice', render});
})();

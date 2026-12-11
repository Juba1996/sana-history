'use strict';
/* SANA 3D · ui — HUD, interaction prompt, POI markers, info panels with mini-quizzes,
   compass, minimap, full map with explored-area fog, progress, pause and start screens.
   Content comes from S.cityData[city]; everything here is city-agnostic. */
(() => {
  const S = window.SANA3D, {T, clamp} = S.kit;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  const STR = {
    kk: {start: 'Қаланы зерттеу', resume: 'Жалғастыру', paused: 'Үзіліс', map: 'Карта', exit: 'Сайтқа оралу', explore: 'зерттеу', learnedToast: 'Жаңа білім', progress: 'Зерттелді', stars: 'Дұрыс жауап',
      fact: 'Дерек', mixed: 'Ішінара реконструкция', recon: 'Реконструкция', history: 'Тарихи анықтама', meaning: 'Маңызы', facts: 'Қызықты деректер', events: 'Байланысты оқиғалар', quiz: 'Ойлан', reconT: 'Дерек пен реконструкция', lessons: 'Атластағы сабақ',
      correct: 'Дұрыс!', wrong: 'Қате.', close: 'Жабу', mapTitle: 'Түркістан картасы', explored: 'зерттелген аумақ', setTarget: 'Бағыт алу', openCard: 'Карточканы ашу', unknown: 'Әлі табылмаған орын', target: 'Мақсат', m: 'м',
      sources: 'Дереккөздер', sound: 'Дыбыс', quality: 'Графика', lang: 'Тіл', hide: 'Кеңестерді жасыру',
      ctrlMove: 'Жүру', ctrlLook: 'Жан-жаққа қарау', ctrlRun: 'Жүгіру', ctrlJump: 'Секіру', ctrlAct: 'Зерттеу', ctrlMap: 'Карта', ctrlEsc: 'Үзіліс / курсор',
      mouse: 'Тышқан', touchMove: 'Сол жақтағы джойстик — жүру', touchLook: 'Экранды тартып — жан-жаққа қарау', touchAct: '«Зерттеу» батырмасы — нысанды ашу',
      lockFail: 'Тышқанмен тартып жан-жаққа қара', clickToPlay: 'Жалғастыру үшін экранды бас', done: 'Құттықтаймыз!', doneText: 'Сен Түркістанның барлық тарихи орнын зерттедің. Енді атластағы сабақтарды оқып, біліміңді тереңдете аласың.', toLessons: 'Атласқа өту', keepWalking: 'Қаланы аралауды жалғастыру',
      seen: 'көрген', learned: 'зерттелді', next: 'Келесі нысан', go: 'Сонда бару', fly: 'Ұшу', view: 'Камера', flyOn: 'Ұшу режимі: Space — көтерілу, C — түсу, Shift — жылдам. F — қону', flyOff: 'Жерге қондың', tpOn: 'Үшінші жақтан көрініс · тышқан дөңгелегі — қашықтық', fpOn: 'Бірінші жақтан көрініс', ctrlFly: 'Ұшу', ctrlView: 'Камера', allDone: 'Барлық нысан зерттелді!', clickOpen: 'басып аш', loading: 'Қала салынып жатыр…', near: 'Жақын маңда', lessonNames: {yasawi: 'Түркістанның күмбезі', khanate: 'Қазақ хандығының құрылуы', 'silk-road': 'Жібек жолының тораптары', otrar: 'Отырардың тұрғын орамдары'}, dirs: ['С', 'СШ', 'Ш', 'ОШ', 'О', 'ОБ', 'Б', 'СБ'], legend: ['Құжатталған нысан', 'Ішінара реконструкция', 'Реконструкция', 'Сен']},
    en: {start: 'Explore the city', resume: 'Continue', paused: 'Paused', map: 'Map', exit: 'Back to the site', explore: 'explore', learnedToast: 'New knowledge', progress: 'Explored', stars: 'Correct answers',
      fact: 'Fact', mixed: 'Partly reconstructed', recon: 'Reconstruction', history: 'Historical background', meaning: 'Why it matters', facts: 'Interesting facts', events: 'Related events', quiz: 'Think about it', reconT: 'Fact and reconstruction', lessons: 'Atlas lesson',
      correct: 'Correct!', wrong: 'Not quite.', close: 'Close', mapTitle: 'City map', explored: 'area explored', setTarget: 'Set as target', openCard: 'Open card', unknown: 'Place not found yet', target: 'Target', m: 'm',
      sources: 'Sources', sound: 'Sound', quality: 'Graphics', lang: 'Language', hide: 'Hide hints',
      ctrlMove: 'Walk', ctrlLook: 'Look around', ctrlRun: 'Run', ctrlJump: 'Jump', ctrlAct: 'Explore', ctrlMap: 'Map', ctrlEsc: 'Pause / cursor',
      mouse: 'Mouse', touchMove: 'Left joystick — walk', touchLook: 'Drag the screen — look around', touchAct: '“Explore” button — open a place',
      lockFail: 'Drag with the mouse to look around', clickToPlay: 'Click the screen to continue', done: 'Congratulations!', doneText: 'You have explored every historical place in the city. Now read the atlas lessons to learn even more.', toLessons: 'Go to the atlas', keepWalking: 'Keep exploring',
      seen: 'found', learned: 'explored', next: 'Next place', go: 'Travel there', fly: 'Fly', view: 'Camera', flyOn: 'Flying: Space — up, C — down, Shift — faster. F — land', flyOff: 'You have landed', tpOn: 'Third-person view · mouse wheel — distance', fpOn: 'First-person view', ctrlFly: 'Fly', ctrlView: 'Camera', allDone: 'Every place explored!', clickOpen: 'click to open', loading: 'Building the city…', near: 'Nearby', lessonNames: {yasawi: 'The dome of Turkestan', khanate: 'The founding of the Kazakh Khanate', 'silk-road': 'Crossroads of the Silk Road', otrar: 'The residential quarters of Otrar'}, dirs: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], legend: ['Documented place', 'Partly reconstructed', 'Reconstruction', 'You']},
    ru: {start: 'Исследовать город', resume: 'Продолжить', paused: 'Пауза', map: 'Карта', exit: 'Вернуться на сайт', explore: 'изучить', learnedToast: 'Новое знание', progress: 'Изучено', stars: 'Верные ответы',
      fact: 'Факт', mixed: 'Частично реконструкция', recon: 'Реконструкция', history: 'Историческая справка', meaning: 'Значение', facts: 'Интересные факты', events: 'Связанные события', quiz: 'Подумай', reconT: 'Факт и реконструкция', lessons: 'Урок в атласе',
      correct: 'Верно!', wrong: 'Неверно.', close: 'Закрыть', mapTitle: 'Карта Туркестана', explored: 'исследованная территория', setTarget: 'Проложить путь', openCard: 'Открыть карточку', unknown: 'Место ещё не найдено', target: 'Цель', m: 'м',
      sources: 'Источники', sound: 'Звук', quality: 'Графика', lang: 'Язык', hide: 'Скрыть подсказки',
      ctrlMove: 'Идти', ctrlLook: 'Осмотреться', ctrlRun: 'Бежать', ctrlJump: 'Прыжок', ctrlAct: 'Изучить', ctrlMap: 'Карта', ctrlEsc: 'Пауза / курсор',
      mouse: 'Мышь', touchMove: 'Джойстик слева — идти', touchLook: 'Тяни по экрану — осмотреться', touchAct: 'Кнопка «Изучить» — открыть объект',
      lockFail: 'Тяни мышью, чтобы осмотреться', clickToPlay: 'Нажми на экран, чтобы продолжить', done: 'Поздравляем!', doneText: 'Ты изучил все исторические места Туркестана. Теперь можно прочитать уроки атласа и углубить знания.', toLessons: 'Перейти в атлас', keepWalking: 'Гулять дальше',
      seen: 'найдено', learned: 'изучено', next: 'Следующий объект', go: 'Перенестись туда', fly: 'Полёт', view: 'Камера', flyOn: 'Режим полёта: Space — вверх, C — вниз, Shift — быстрее. F — приземлиться', flyOff: 'Ты приземлился', tpOn: 'Вид от третьего лица · колесо мыши — расстояние', fpOn: 'Вид от первого лица', ctrlFly: 'Полёт', ctrlView: 'Камера', allDone: 'Все объекты изучены!', clickOpen: 'нажми', loading: 'Строим город…', near: 'Рядом', lessonNames: {yasawi: 'Купол Туркестана', khanate: 'Образование Казахского ханства', 'silk-road': 'Узлы Шёлкового пути', otrar: 'Жилые кварталы Отрара'}, dirs: ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'], legend: ['Задокументированный объект', 'Частично реконструкция', 'Реконструкция', 'Ты']}
  };
  const ICONS = {
    dome: '<path d="M4 20h16M6 20v-6h12v6M7 14a5 5 0 0 1 10 0M12 4v3"/>', cauldron: '<path d="M4 9h16l-1.5 7a4 4 0 0 1-4 3h-5a4 4 0 0 1-4-3zM3 9h18M8 5c0 1 1 1 1 2M12 4c0 1 1 1 1 2M16 5c0 1 1 1 1 2"/>',
    stairs: '<path d="M3 20h5v-4h4v-4h4V8h5M3 20V8l9-5 9 5"/>', tower: '<path d="M6 21V8h12v13M5 8V4h2v2h2V4h2v2h2V4h2v2h2V4h2v4M10 21v-4a2 2 0 0 1 4 0v4"/>', scales: '<path d="M12 4v16M8 20h8M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
    camel: '<path d="M3 18c1-4 2-6 4-6l2-4 2 3 2-3 2 4h2l2-3 2 1-1 3-2 1v4M7 12v6M15 12v6"/>', pot: '<path d="M9 4h6M10 4v2a6 6 0 1 0 4 0V4M7 20h10"/>', anvil: '<path d="M3 8h13a4 4 0 0 0 4 4H15l-1 3h2v3H8v-3h2l-1-3H3z"/>', loom: '<path d="M4 4v16M20 4v16M4 6h16M4 18h16M8 6v12M12 6v12M16 6v12"/>',
    house: '<path d="M3 20h18M5 20V10h14v10M9 20v-5h6v5M3 10l9-6 9 6"/>', bath: '<path d="M3 18h18M5 18a3 3 0 0 1 6 0M11 18a3 3 0 0 1 6 0M8 10c0-2 1-2 1-4M12 10c0-2 1-2 1-4M16 10c0-2 1-2 1-4"/>', yurt: '<path d="M3 20V13l9-7 9 7v7zM10 20v-4h4v4M12 6V4"/>', wheat: '<path d="M12 21V8M12 8c-3-1-4-4-4-6 3 1 4 3 4 6zM12 8c3-1 4-4 4-6-3 1-4 3-4 6zM12 14c-3-1-4-3-4-5 3 1 4 2 4 5zM12 14c3-1 4-3 4-5-3 1-4 2-4 5z"/>'
  };
  const ico = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.dome}</svg>`;

  class UI {
    constructor(o) {
      Object.assign(this, o); /* engine, player, data, audio, life */
      const d = this.data;
      this.store = this.load();
      /* the language follows the main site (sana-language), so a learner who reads the atlas in Russian or
         English lands in the 3D world in the same language */
      let ls = null; try { ls = localStorage.getItem('sana-language') || localStorage.getItem('sana-3d-lang'); } catch (e) {}
      this.lang = ls || this.store.lang || 'kk';
      if (!STR[this.lang]) this.lang = 'kk';
      this.state = {panel: null, map: false, started: false, target: null, near: null, zone: null};
      /* explored-area grid, 10 m cells over the map rectangle */
      const r = d.mapRect; this.cell = 10; this.gw = Math.ceil((r[1] - r[0]) / this.cell); this.gh = Math.ceil((r[3] - r[2]) / this.cell);
      this.explored = new Uint8Array(this.gw * this.gh);
      if (this.store.explored) try { const b = atob(this.store.explored); for (let i = 0; i < Math.min(b.length, this.explored.length); i++) this.explored[i] = b.charCodeAt(i); } catch (e) {}
      this.labels = []; this.v = new T.Vector3(); this.saveT = 0; this.exploreT = 0;
      this.wire(); this.buildLabels();
      this.talk = S.talkUI && this.life ? S.talkUI(this) : null;
      this.applyLang();
    }
    /* a city may override any string (map title, completion text …) in data.strings[key] = {kk, ru, en} */
    t(k) { const o = this.data.strings && this.data.strings[k]; if (o) return this.L(o); return STR[this.lang][k] ?? STR.kk[k]; }
    L(o) { return o ? (o[this.lang] ?? o.ru ?? o.kk) : ''; }
    load() { try { return JSON.parse(localStorage.getItem(this.data.storeKey)) || {}; } catch (e) { return {}; } }
    save() {
      let s = ''; for (let i = 0; i < this.explored.length; i++) s += String.fromCharCode(this.explored[i]);
      const st = {learned: this.learned(), quiz: this.store.quiz || {}, seen: this.store.seen || [], lang: this.lang, explored: btoa(s), visits: (this.store.visits || 0), last: Date.now()};
      this.store = Object.assign(this.store, st);
      try { localStorage.setItem(this.data.storeKey, JSON.stringify(this.store)); localStorage.setItem('sana-3d-lang', this.lang); localStorage.setItem('sana-language', this.lang); } catch (e) {}
    }
    learned() { return Array.isArray(this.store.learned) ? this.store.learned : (this.store.learned = []); }
    seen() { if (!Array.isArray(this.store.seen)) this.store.seen = []; if (!this.store.seen.includes(this.data.pois[0].id)) this.store.seen.push(this.data.pois[0].id); return this.store.seen; }

    /* ---------------- wiring ---------------- */
    wire() {
      const P = this.player, E = this.engine;
      document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { this.lang = b.dataset.lang; this.applyLang(); this.save(); });
      $('#bStart').onclick = () => this.begin();
      $('#bResume').onclick = () => this.resume();
      $('#bPMap').onclick = () => { $('#pause').hidden = true; this.openMap(); };
      $('#bSources').onclick = () => { const s = $('#sources'); s.hidden = !s.hidden; };
      $('#bMap').onclick = () => this.openMap(); $('#tMap').onclick = () => this.openMap();
      $('#mini').onclick = () => this.openMap();
      $('#mClose').onclick = () => this.closeMap();
      $('#pClose').onclick = () => this.closePanel();
      $('#bSound').onclick = () => { this.audio.setMuted(!this.audio.muted); $('#bSound').setAttribute('aria-pressed', String(!this.audio.muted)); };
      $('#bQuality').onclick = () => { E.setQuality(!E.hq); $('#bQuality').setAttribute('aria-pressed', String(E.hq)); };
      $('#bLang').onclick = () => { const order = ['kk', 'ru', 'en']; this.lang = order[(order.indexOf(this.lang) + 1) % order.length]; this.applyLang(); this.save(); };
      $('#tAct').onclick = () => this.interact(); $('#tJump').onpointerdown = e => { e.preventDefault(); P.jump(); };
      $('#targetX').onclick = () => { this.state.target = null; };
      $('#doneKeep').onclick = () => { $('#done').hidden = true; this.resume(); };
      P.joystick($('#joy'), $('#knob'));
      P.onMode = () => this.modeChanged();
      $('#bFly').onclick = () => P.setFly(!P.flying); $('#bView').onclick = () => P.setThird(!P.third);
      $('#tFly').onclick = () => P.setFly(!P.flying); $('#tView').onclick = () => P.setThird(!P.third);
      const hold = (el, key) => { el.onpointerdown = e => { e.preventDefault(); P[key] = true; }; el.onpointerup = el.onpointercancel = el.onpointerleave = () => { P[key] = false; }; };
      hold($('#tUp'), 'touchUp'); hold($('#tDown'), 'touchDown');
      $('#prompt').onclick = () => this.interact();
      P.onLockChange = (locked, failed) => {
        document.body.classList.toggle('locked', locked);
        if (failed) { document.body.classList.add('nolock'); return; }
        if (!locked && this.state.started && !this.state.panel && !this.state.map && $('#done').hidden && !E.isTouch && !P.lockFailed) this.pause();
      };
      E.canvas.addEventListener('click', () => { if (this.state.started && !this.state.panel && !this.state.map && !P.locked && !E.isTouch && !P.lockFailed) this.resume(); });
      addEventListener('keydown', e => {
        if (!this.state.started) { if (e.code === 'Enter') this.begin(); return; }
        if (e.code === 'KeyM' && !e.repeat) { this.state.map ? this.closeMap() : this.openMap(); }
        else if (e.code === 'Escape') { if (this.state.panel) this.closePanel(); else if (this.state.map) this.closeMap(); }
        else if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); if (this.state.panel) this.closePanel(); else if (!this.state.map) this.interact(); }
        else if (e.code === 'KeyH') document.body.classList.toggle('nohint');
      });
      $('#c').setAttribute('aria-label', this.L(this.data.name));
      if (E.isTouch) document.body.classList.add('touch');
    }
    applyLang() {
      const d = this.data, l = this.lang;
      document.documentElement.lang = l;
      document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
      document.querySelectorAll('[data-t]').forEach(el => el.textContent = this.t(el.dataset.t));
      document.querySelectorAll('[data-tt]').forEach(el => { el.title = this.t(el.dataset.tt); el.setAttribute('aria-label', this.t(el.dataset.tt)); });
      $('#sCity').textContent = this.L(d.name); $('#sEra').textContent = this.L(d.era); $('#sIntro').textContent = this.L(d.intro); $('#sDisc').textContent = this.L(d.disclaimer);
      $('#locEra').textContent = this.L(d.era);
      $('#bLang').textContent = {kk: 'ҚАЗ', ru: 'РУС', en: 'ENG'}[l];
      $('#sources').innerHTML = d.sources.map(([n0, u]) => { const n = typeof n0 === 'string' ? n0 : this.L(n0); return u ? `<a href="${esc(u)}" ${u.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''}>${esc(n)}</a>` : `<span>${esc(n)}</span>`; }).join('');
      this.labels.forEach(o => o.name.textContent = this.L(o.poi.title));
      const lg = this.t('legend'); $('#legend').innerHTML = `<span><i class="dot fact"></i>${esc(lg[0])}</span><span><i class="dot mixed"></i>${esc(lg[1])}</span><span><i class="dot recon"></i>${esc(lg[2])}</span><span><i class="dot" style="background:#e6b767"></i>${esc(lg[3])}</span>`;
      $('#pCity').textContent = this.L(d.name);
      this.state.zone = null; this.progress();
      if (this.talk) this.talk.lang();
      if (this.era) this.era.lang();
      if (this.state.panel) this.fillPanel(this.state.panel);
      if (this.state.map) this.drawMapList();
      document.title = this.L(d.name) + ' 3D · SANA History';
    }

    /* ---------------- flow ---------------- */
    begin() {
      if (this.state.started) return;
      this.state.started = true; $('#start').hidden = true; document.body.classList.add('playing');
      this.audio.start(); this.player.enabled = true; this.player.lock();
      this.store.visits = (this.store.visits || 0) + 1; this.save();
      setTimeout(() => document.body.classList.add('nohint-fade'), 16000);
    }
    pause() { $('#pause').hidden = false; $('#sources').hidden = true; this.player.enabled = false; }
    resume() { $('#pause').hidden = true; this.player.enabled = true; this.player.lock(); this.audio.start(); }
    interact() {
      if (!this.state.started) return;
      if (this.state.panel) { this.closePanel(); return; }
      if (this.state.near) this.state.near.talk ? this.talk.open(this.state.near) : this.openPanel(this.state.near);
    }

    /* ---------------- info panel ---------------- */
    openPanel(poi) {
      this.state.panel = poi; this.player.enabled = false; this.player.unlock();
      $('#pause').hidden = true;
      const first = !this.learned().includes(poi.id);
      if (first) { this.learned().push(poi.id); this.save(); this.audio.chime('learn'); this.toast(`${this.t('learnedToast')}: ${this.L(poi.title)}`); }
      this.fillPanel(poi);
      const p = $('#panel'); p.hidden = false; requestAnimationFrame(() => p.classList.add('on'));
      $('#pClose').focus({preventScroll: true});
      this.progress();
    }
    fillPanel(poi) {
      if (poi.talk) return this.talk.fill(poi);
      const quiz = poi.q && this.L(poi.q), answered = (this.store.quiz || {})[poi.id];
      const img = poi.img ? `<figure class="p-fig"><img src="../assets/${poi.img[0]}.webp" alt=""><figcaption>${esc(this.L(poi.img[1]))}</figcaption></figure>` : '';
      const facts = this.L(poi.facts) || [], events = this.L(poi.events) || [];
      $('#pBody').innerHTML = `${img}
        <div class="p-head"><span class="badge ${poi.status}">${esc(this.t(poi.status))}</span><span class="p-period">${esc(this.L(poi.period))}</span></div>
        <h2 id="pTitle">${esc(this.L(poi.title))}</h2><p class="p-lead">${esc(this.L(poi.lead))}</p>
        <section><h3>${ico('stairs')}${this.t('history')}</h3><p>${esc(this.L(poi.history))}</p></section>
        <section><h3>${ico('dome')}${this.t('meaning')}</h3><p>${esc(this.L(poi.meaning))}</p></section>
        ${facts.length ? `<section class="p-facts"><h3>${ico('scales')}${this.t('facts')}</h3><ul>${facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul></section>` : ''}
        ${events.length ? `<section><h3>${ico('tower')}${this.t('events')}</h3><ol class="p-time">${events.map(([y, e]) => `<li><b>${esc(y)}</b><span>${esc(e)}</span></li>`).join('')}</ol></section>` : ''}
        ${quiz ? `<section class="p-quiz"><h3>${ico('wheat')}${this.t('quiz')}</h3><p class="q">${esc(quiz.q)}</p><div class="opts">${quiz.a.map((a, i) => `<button data-opt="${i}" ${answered ? 'disabled' : ''} class="${answered && i === quiz.c ? 'ok' : ''}">${esc(a)}</button>`).join('')}</div><p class="q-ex" ${answered ? '' : 'hidden'}>${answered ? '<b>' + this.t('correct') + '</b> ' : ''}${esc(quiz.ex)}</p></section>` : ''}
        <section class="p-recon"><h3>${this.t('reconT')}</h3><p>${esc(this.L(poi.recon))}</p></section>
        <div class="p-next"><button class="btn-gold" id="pNext"></button></div>
        ${poi.lessons && poi.lessons.length ? `<div class="p-links">${poi.lessons.map(id => `<a href="../#lesson/${id}" target="_top">${ico('stairs')}${this.t('lessons')}: «${esc(this.t('lessonNames')[id] || id)}»</a>`).join('')}</div>` : ''}`;
      $('#pBody').scrollTop = 0;
      const nx = this.data.pois.find(q => q !== poi && !this.learned().includes(q.id));
      $('#pNext').parentNode.hidden = !nx; if (nx) { $('#pNext').textContent = `${this.t('next')}: ${this.L(nx.title)} →`; $('#pNext').onclick = () => { this.state.target = nx; this.closePanel(); }; }
      $('#panel').setAttribute('aria-labelledby', 'pTitle');
      $('#pBody').querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
        const i = +b.dataset.opt, ok = i === quiz.c, ex = $('#pBody .q-ex');
        if (ok) {
          this.store.quiz = this.store.quiz || {}; this.store.quiz[poi.id] = true; this.save(); this.audio.chime('learn');
          $('#pBody').querySelectorAll('[data-opt]').forEach(x => { x.disabled = true; if (+x.dataset.opt === quiz.c) x.classList.add('ok'); });
          ex.innerHTML = `<b>${this.t('correct')}</b> ${esc(quiz.ex)}`; ex.hidden = false; this.progress();
        } else { b.classList.add('no'); b.disabled = true; this.audio.chime('wrong'); ex.innerHTML = `<b>${this.t('wrong')}</b>`; ex.hidden = false; }
      });
    }
    closePanel() {
      if (!this.state.panel) return;
      const p = $('#panel'); p.classList.remove('on'); setTimeout(() => { if (!this.state.panel) p.hidden = true; }, 220);
      if (this.state.panel.talk) this.talk.close(this.state.panel);
      this.state.panel = null;
      if (this.learned().length === this.data.pois.length && !this.store.doneShown) { this.store.doneShown = true; this.save(); $('#done').hidden = false; return; }
      this.player.enabled = true; this.player.lock();
    }

    /* ---------------- HUD per frame ---------------- */
    update(dt) {
      const P = this.player.pos, d = this.data;
      /* location */
      const z = d.zones.find(q => q.test(P.x, P.z));
      if (z && z.id !== this.state.zone) { this.state.zone = z.id; $('#locName').textContent = this.L(d.zoneNames[z.id]); const el = $('#loc'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
      /* nearest POI within reach and roughly in front */
      let best = null, bd = 1e9;
      const fx = -Math.sin(this.player.yaw), fz = -Math.cos(this.player.yaw);
      for (const poi of d.pois) {
        const dx = poi.x - P.x, dz = poi.z - P.z, dist = Math.hypot(dx, dz);
        if (dist < 55 && !this.seen().includes(poi.id)) { this.seen().push(poi.id); this.audio.chime('discover'); }
        const reach = poi.r * 1.35 + (this.player.flying ? 6 : 0);
        if (dist > reach || P.y > 16) continue;
        const inK = d.zones[0].test(P.x, P.z);
        if (poi.id === d.indoorParent && inK) continue;
        if (poi.indoor && !inK) continue;
        const facing = dist < 4 ? 1 : (dx * fx + dz * fz) / dist;
        const score = dist / reach - facing * .35;
        if (score < bd) { bd = score; best = poi; }
      }
      /* a resident in front of the player is closer than any building: talking comes first */
      const who = this.talk && this.talk.nearest(); if (who) best = who;
      if (this.state.panel || this.state.map) best = null;
      if (best !== this.state.near) {
        this.state.near = best;
        const pr = $('#prompt');
        if (best && best.talk) { this.talk.prompt(best); pr.hidden = false; }
        else if (best) { if (this.talk) this.talk.unprompt(); $('#promptName').textContent = this.L(best.title); pr.classList.toggle('done', this.learned().includes(best.id)); pr.hidden = false; }
        else pr.hidden = true;
        $('#tAct').hidden = !best;
      }
      /* explored area */
      this.exploreT -= dt;
      if (this.exploreT <= 0) {
        this.exploreT = .4; const r = d.mapRect, R0 = 4, cx = Math.floor((P.x - r[0]) / this.cell), cz = Math.floor((P.z - r[2]) / this.cell);
        for (let i = -R0; i <= R0; i++) for (let j = -R0; j <= R0; j++) { if (i * i + j * j > R0 * R0) continue; const x = cx + i, y = cz + j; if (x < 0 || y < 0 || x >= this.gw || y >= this.gh) continue; const k = y * this.gw + x; if (!this.explored[k]) { this.explored[k] = 1; this.fogDirty = true; } }
      }
      this.saveT -= dt; if (this.saveT <= 0) { this.saveT = 6; this.save(); }
      /* target arrival */
      this.guide();
      this.compass(); this.drawLabels(); this.drawMini(); if (this.talk) this.talk.draw();
      if (this.state.map) this.drawMap();
    }
    /* the next unlearned place, nearest first: shown on the compass, the map and as a golden beacon */
    guide() {
      const P = this.player.pos, L = this.learned(), t = this.state.target;
      if (t && !t.auto) { if (L.includes(t.id) && Math.hypot(t.x - P.x, t.z - P.z) < t.r) this.state.target = null; else return; }
      this.guideT = (this.guideT || 0) - 1; if (t && t.auto && !L.includes(t.id) && this.guideT > 0) return;
      this.guideT = 30;
      let best = null, bd = 1e9;
      for (const p of this.data.pois) { if (L.includes(p.id)) continue; const dd = Math.hypot(p.x - P.x, p.z - P.z); if (dd < bd) { bd = dd; best = p; } }
      this.state.target = best ? Object.assign(Object.create(best), {auto: true, base: best}) : null;
    }
    tgt() { const t = this.state.target; return t && (t.base || t); }
    modeChanged() {
      const P = this.player;
      ['#bFly', '#tFly'].forEach(q => $(q).setAttribute('aria-pressed', String(P.flying)));
      ['#bView', '#tView'].forEach(q => $(q).setAttribute('aria-pressed', String(P.third)));
      document.body.classList.toggle('flying', P.flying); document.body.classList.toggle('third', P.third);
      const msg = P._lastFly !== P.flying ? (P.flying ? 'flyOn' : 'flyOff') : (P.third ? 'tpOn' : 'fpOn');
      P._lastFly = P.flying; this.toast(this.t(msg));
    }
    progress() {
      const n = this.learned().length, N = this.data.pois.length, q = Object.keys(this.store.quiz || {}).length, Q = this.data.pois.filter(p => p.q).length;
      $('#progN').textContent = `${n}/${N}`; $('#progBar').style.width = (100 * n / N) + '%'; $('#progStars').textContent = `★ ${q}/${Q}`;
      $('#progStars').title = this.t('stars');
      this.labels.forEach(o => o.el.classList.toggle('done', this.learned().includes(o.poi.id)));
    }
    toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => el.classList.remove('on'), 3200); }

    /* ---------------- compass (bearing measured from true north) ---------------- */
    bearingOf(dx, dz) { const N = this.data.north, Ex = -N[1], Ez = N[0]; return Math.atan2(dx * Ex + dz * Ez, dx * N[0] + dz * N[1]); }
    compass() {
      const yaw = this.player.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), h = this.bearingOf(fx, fz);
      const W = 360, strip = $('#cmpStrip'), P = this.player.pos;
      let html = '';
      const put = (b, label, cls) => { let a = b - h; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > 1.2) return; html += `<span class="${cls}" style="transform:translateX(${(a / 1.2 * W / 2).toFixed(1)}px)">${label}</span>`; };
      this.t('dirs').forEach((n, i) => put(i * Math.PI / 4, n, i % 2 ? 'c-minor' : 'c-major'));
      const m = this.data.pois[0]; put(this.bearingOf(m.x - P.x, m.z - P.z), ico('dome', 'c-ico'), 'c-lm');
      const tg = this.state.target;
      if (tg) {
        put(this.bearingOf(tg.x - P.x, tg.z - P.z), '▼', 'c-target'); $('#target').hidden = false;
        const name = (tg.auto ? this.t('next') + ': ' : '') + this.L(tg.title), dist = Math.round(Math.hypot(tg.x - P.x, tg.z - P.z)) + ' ' + this.t('m');
        if (name !== this._tn) { this._tn = name; $('#targetName').textContent = name; }
        if (dist !== this._td) { this._td = dist; $('#targetDist').textContent = dist; }
        $('#targetX').hidden = !!tg.auto;
      } else $('#target').hidden = true;
      if (html !== this._cmp) { this._cmp = html; strip.innerHTML = html; }
    }

    /* ---------------- floating POI markers ---------------- */
    buildLabels() {
      const box = $('#labels');
      this.data.pois.forEach(poi => {
        const el = document.createElement('div'); el.className = 'lbl ' + poi.status;
        el.innerHTML = `<span class="lbl-ic">${ico(poi.icon)}</span><span class="lbl-n"></span><span class="lbl-d"></span>`;
        box.appendChild(el); this.labels.push({poi, el, name: el.querySelector('.lbl-n'), dist: el.querySelector('.lbl-d')});
      });
    }
    drawLabels() {
      const cam = this.engine.camera, W = innerWidth, H = innerHeight, P = this.player.pos, inside = this.data.zones[0].test(P.x, P.z);
      this.labels.forEach(o => {
        const poi = o.poi, d = Math.hypot(poi.x - P.x, poi.z - P.z);
        const max = poi.indoor ? (inside ? 16 : 0) : (poi.id === 'mausoleum' || poi === this.tgt() ? 700 : this.player.flying || this.player.pos.y > 10 ? 400 : 150);
        const hidden = d > max || (inside && !poi.indoor) || (this.state.panel || this.state.map);
        if (hidden) { if (o.vis) { o.el.style.opacity = 0; o.vis = false; } return; }
        this.v.set(poi.x, poi.h + (poi.indoor ? 0 : 0), poi.z).project(cam);
        if (this.v.z > 1 || Math.abs(this.v.x) > 1.15 || Math.abs(this.v.y) > 1.15) { if (o.vis) { o.el.style.opacity = 0; o.vis = false; } return; }
        const op = clamp(1.3 - d / max, .25, 1);
        o.el.style.opacity = op; o.vis = true;
        o.el.style.transform = `translate(${((this.v.x * .5 + .5) * W).toFixed(1)}px,${((-this.v.y * .5 + .5) * H).toFixed(1)}px) translate(-50%,-100%)`;
        o.el.classList.toggle('near', poi === this.state.near); o.el.classList.toggle('target', poi === this.tgt());
        o.dist.textContent = d > 30 ? Math.round(d) + ' ' + this.t('m') : '';
      });
    }

    /* ---------------- maps ---------------- */
    mapBase() {
      if (this.base) return this.base;
      const d = this.data, r = d.mapRect, S0 = 1400, k = S0 / Math.max(r[1] - r[0], r[3] - r[2]), Wd = Math.ceil((r[1] - r[0]) * k), Hd = Math.ceil((r[3] - r[2]) * k);
      const c = document.createElement('canvas'); c.width = Wd; c.height = Hd; const g = c.getContext('2d');
      const X = x => (x - r[0]) * k, Z = z => (z - r[2]) * k, L = this.layers;
      g.fillStyle = '#d8c5a0'; g.fillRect(0, 0, Wd, Hd);
      for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(120,90,50,${Math.random() * .06})`; g.fillRect(Math.random() * Wd, Math.random() * Hd, 3, 3); }
      const fcol = {fieldGreen: '#a9b276', fieldGold: '#d6bf7a', fieldMelon: '#b5b57e', grass: '#b8b88a'};
      L.fields.forEach(f => { g.fillStyle = fcol[f[4]] || '#b8b88a'; g.fillRect(X(f[0]), Z(f[2]), (f[1] - f[0]) * k, (f[3] - f[2]) * k); });
      g.fillStyle = '#6f9fb0'; L.water.forEach(w => g.fillRect(X(w[0]), Z(w[2]), (w[1] - w[0]) * k, Math.max(1.5, (w[3] - w[2]) * k)));
      g.strokeStyle = '#efe3c8'; g.lineCap = 'round';
      (L.outRoads || []).concat(L.streets).forEach(s => { g.lineWidth = Math.max(2, s[4] * k); g.beginPath(); g.moveTo(X(s[0]), Z(s[1])); g.lineTo(X(s[2]), Z(s[3])); g.stroke(); });
      g.fillStyle = 'rgba(239,227,200,.9)'; const bz = L.bazaar; if (bz) g.fillRect(X(bz[0]), Z(bz[2]), (bz[1] - bz[0]) * k, (bz[3] - bz[2]) * k);
      if (L.mounds) L.mounds.forEach(m => { g.fillStyle = m[4] || 'rgba(176,140,98,.55)'; g.fillRect(X(m[0]), Z(m[2]), (m[1] - m[0]) * k, (m[3] - m[2]) * k); });
      if (L.river) { g.strokeStyle = '#6f9fb0'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = L.river.w * k; g.beginPath(); L.river.pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke(); }
      g.fillStyle = '#b08d66'; L.blocks.forEach(b => g.fillRect(X(b[0] - b[2] / 2), Z(b[1] - b[3] / 2), b[2] * k, b[3] * k));
      g.fillStyle = '#7a5a3c'; L.landmarks.forEach(b => g.fillRect(X(b[0] - b[2] / 2), Z(b[1] - b[3] / 2), b[2] * k, b[3] * k));
      (d.mapDomes || []).forEach(([x, z, rr, col]) => { g.fillStyle = col || '#2f8f8c'; g.beginPath(); g.arc(X(x), Z(z), rr * k, 0, 7); g.fill(); });
      g.fillStyle = '#f3ede0'; g.strokeStyle = '#7a5a3c'; g.lineWidth = 1; (L.yurts || []).forEach(([x, z]) => { g.beginPath(); g.arc(X(x), Z(z), 3.5 * k, 0, 7); g.fill(); g.stroke(); });
      g.strokeStyle = '#6b4a2c'; L.walls.forEach((w, i) => { g.lineWidth = (i ? 3 : 4) * k + 1; g.strokeRect(X(w[0]), Z(w[2]), (w[1] - w[0]) * k, (w[3] - w[2]) * k); });
      this.base = {c, k, W: Wd, H: Hd, X, Z};
      this.fog = document.createElement('canvas'); this.fog.width = Wd; this.fog.height = Hd; this.fogDirty = true;
      return this.base;
    }
    paintFog() {
      const b = this.base, g = this.fog.getContext('2d'), cs = this.cell * b.k;
      g.clearRect(0, 0, b.W, b.H); g.fillStyle = 'rgba(28,38,40,.78)'; g.fillRect(0, 0, b.W, b.H);
      g.globalCompositeOperation = 'destination-out';
      for (let y = 0; y < this.gh; y++) for (let x = 0; x < this.gw; x++) if (this.explored[y * this.gw + x]) { g.beginPath(); g.arc((x + .5) * cs, (y + .5) * cs, cs * 1.1, 0, 7); g.fill(); }
      g.globalCompositeOperation = 'source-over'; this.fogDirty = false;
    }
    drawMarkers(g, X, Z, s, small) {
      const learned = this.learned(), seen = this.seen();
      this.data.pois.forEach((p, i) => {
        if (p.indoor && small) return;
        const x = X(p.x), z = Z(p.z), known = seen.includes(p.id) || learned.includes(p.id);
        g.beginPath(); g.arc(x, z, (small ? 4 : 9) * s, 0, 7);
        g.fillStyle = learned.includes(p.id) ? '#e6b767' : known ? '#f7f1e5' : 'rgba(247,241,229,.45)'; g.fill();
        g.lineWidth = 2 * s; g.strokeStyle = p.status === 'fact' ? '#2f8f8c' : p.status === 'mixed' ? '#8a6a3a' : '#7a3a2a'; g.stroke();
        if (!small) { g.fillStyle = '#1d2a2e'; g.font = `600 ${10 * s}px "Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(learned.includes(p.id) ? '✓' : String(i + 1), x, z + .5); }
        if (this.tgt() === p) { g.beginPath(); g.arc(x, z, (small ? 7 : 15) * s, 0, 7); g.strokeStyle = '#e6b767'; g.lineWidth = 2.5 * s; g.stroke(); }
      });
    }
    drawPlayer(g, x, z, s) {
      const yaw = this.player.yaw; g.save(); g.translate(x, z); g.rotate(-yaw + Math.PI);
      g.fillStyle = 'rgba(230,183,103,.25)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 38 * s, -Math.PI / 2 - .5, -Math.PI / 2 + .5); g.fill();
      g.fillStyle = '#e6b767'; g.strokeStyle = '#1d2a2e'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(0, 9 * s); g.lineTo(6 * s, -7 * s); g.lineTo(0, -3 * s); g.lineTo(-6 * s, -7 * s); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    drawMini() {
      const c = $('#mini'); if (!c || !c.clientWidth) return;
      const b = this.mapBase(); if (this.fogDirty) this.paintFog();
      const dpr = Math.min(devicePixelRatio || 1, 2), sz = c.clientWidth * dpr; if (c.width !== sz) { c.width = c.height = sz; }
      const g = c.getContext('2d'), P = this.player.pos, view = 220 * b.k, sc = sz / view;
      g.save(); g.clearRect(0, 0, sz, sz); g.beginPath(); g.arc(sz / 2, sz / 2, sz / 2, 0, 7); g.clip();
      g.fillStyle = '#c9b48e'; g.fillRect(0, 0, sz, sz);
      g.translate(sz / 2, sz / 2); g.scale(sc, sc); g.translate(-b.X(P.x), -b.Z(P.z));
      g.drawImage(b.c, 0, 0); g.drawImage(this.fog, 0, 0);
      this.drawMarkers(g, b.X, b.Z, 1 / sc * dpr * .9, true);
      g.restore();
      g.save(); this.drawPlayer(g, sz / 2, sz / 2, dpr * .8);
      /* north tick */
      const N = this.data.north, a = Math.atan2(N[0], -N[1]); g.translate(sz / 2, sz / 2); g.rotate(a); g.fillStyle = '#e6b767'; g.font = `700 ${11 * dpr}px "Segoe UI",sans-serif`; g.textAlign = 'center'; g.fillText(this.t('dirs')[0], 0, -sz / 2 + 13 * dpr); g.restore();
    }
    openMap() {
      if (!this.state.started) return;
      this.state.map = true; this.player.enabled = false; this.player.unlock(); $('#pause').hidden = true;
      $('#map').hidden = false; this.drawMapList(); this.drawMap();
      const c = $('#mapc');
      c.onclick = e => { const hit = this.mapHit(e); if (hit) this.selectOnMap(hit); };
    }
    closeMap() { this.state.map = false; $('#map').hidden = true; this.player.enabled = true; this.player.lock(); }
    mapGeom() {
      const c = $('#mapc'), b = this.mapBase(), dpr = Math.min(devicePixelRatio || 1, 2);
      const w = c.clientWidth * dpr, h = c.clientHeight * dpr; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const s = Math.min(w / b.W, h / b.H), ox = (w - b.W * s) / 2, oy = (h - b.H * s) / 2;
      return {c, b, dpr, s, ox, oy, X: x => ox + b.X(x) * s, Z: z => oy + b.Z(z) * s};
    }
    mapHit(e) { const G = this.mapGeom(), r = G.c.getBoundingClientRect(), mx = (e.clientX - r.left) * G.dpr, my = (e.clientY - r.top) * G.dpr; let best = null, bd = 18 * G.dpr; this.data.pois.forEach(p => { const d = Math.hypot(G.X(p.x) - mx, G.Z(p.z) - my); if (d < bd) { bd = d; best = p; } }); return best; }
    drawMap() {
      const G = this.mapGeom(), g = G.c.getContext('2d'), b = G.b; if (this.fogDirty) this.paintFog();
      g.clearRect(0, 0, G.c.width, G.c.height);
      g.drawImage(b.c, G.ox, G.oy, b.W * G.s, b.H * G.s); g.drawImage(this.fog, G.ox, G.oy, b.W * G.s, b.H * G.s);
      this.drawMarkers(g, G.X, G.Z, G.dpr, false);
      const P = this.player.pos; this.drawPlayer(g, G.X(P.x), G.Z(P.z), G.dpr);
      /* compass rose */
      const N = this.data.north, a = Math.atan2(N[0], -N[1]), cx = G.c.width - 50 * G.dpr, cy = 56 * G.dpr;
      g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = '#1d2a2e'; g.beginPath(); g.moveTo(0, -26 * G.dpr); g.lineTo(7 * G.dpr, 0); g.lineTo(0, 6 * G.dpr); g.lineTo(-7 * G.dpr, 0); g.closePath(); g.fill();
      g.fillStyle = '#7a5a3c'; g.beginPath(); g.moveTo(0, 26 * G.dpr); g.lineTo(7 * G.dpr, 0); g.lineTo(-7 * G.dpr, 0); g.closePath(); g.fill();
      g.fillStyle = '#1d2a2e'; g.font = `700 ${13 * G.dpr}px Georgia,serif`; g.textAlign = 'center'; g.fillText(this.t('dirs')[0], 0, -32 * G.dpr); g.restore();
    }
    drawMapList() {
      const learned = this.learned(), seen = this.seen();
      $('#mapList').innerHTML = this.data.pois.map((p, i) => {
        const known = learned.includes(p.id) || seen.includes(p.id);
        return `<li class="${learned.includes(p.id) ? 'done' : known ? 'seen' : 'unknown'} ${this.tgt() === p ? 'tg' : ''}"><button data-poi="${p.id}"><span class="n">${learned.includes(p.id) ? '✓' : i + 1}</span><span class="t">${known ? esc(this.L(p.title)) : esc(this.t('unknown'))}<small>${learned.includes(p.id) ? this.t('learned') : known ? this.t('seen') : ''}</small></span><i class="dot ${p.status}"></i></button></li>`;
      }).join('');
      $('#mapList').querySelectorAll('[data-poi]').forEach(b => b.onclick = () => this.selectOnMap(this.data.pois.find(p => p.id === b.dataset.poi)));
      $('#mapExplored').textContent = `${Math.round(100 * this.explored.reduce((a, v) => a + v, 0) / this.explored.length)}% · ${this.t('explored')}`;
      $('#mapProg').textContent = `${learned.length}/${this.data.pois.length}`;
    }
    selectOnMap(p) {
      const known = this.learned().includes(p.id);
      $('#mapSel').hidden = false;
      $('#mapSel').innerHTML = `<b>${esc(this.learned().includes(p.id) || this.seen().includes(p.id) ? this.L(p.title) : this.t('unknown'))}</b><span class="badge ${p.status}">${esc(this.t(p.status))}</span><div class="ms-acts"><button class="btn-gold" id="msTp">${this.t('go')}</button><button class="btn-ghost" id="msGo">${this.t('setTarget')}</button>${known ? `<button class="btn-ghost" id="msOpen">${this.t('openCard')}</button>` : ''}</div>`;
      $('#msGo').onclick = () => { this.state.target = p; this.drawMapList(); this.closeMap(); };
      $('#msTp').onclick = () => { this.travel(p); this.closeMap(); };
      if (known) $('#msOpen').onclick = () => { this.state.map = false; $('#map').hidden = true; this.openPanel(p); };
    }
  }
  /* fast travel: land on free ground near the place, facing it */
  UI.prototype.travel = function (p) {
    const C = this.player.col, inside = p.indoor;
    let spot = null;
    for (let r = inside ? 3.5 : Math.max(5, p.r * .6); r < p.r * 2 + 14 && !spot; r += 2) for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + .2, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      if (inside && !this.data.zones[0].test(x, z)) continue;
      const gy = C.terrainAt(x, z);
      if (!C.solidAt(x, gy + 1, z, .6) && !C.solidAt(x, gy + .45, z, .6)) { spot = [x, z]; break; }
    }
    if (!spot) spot = [p.x, p.z + p.r];
    if (this.player.flying) this.player.setFly(false);
    this.player.teleport(spot[0], spot[1], Math.atan2(spot[0] - p.x, spot[1] - p.z));
    this.player.pitch = -.05; this.exploreT = 0;
  };
  S.UI = UI;
})();

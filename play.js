'use strict';

/* Ойын модульдерінің ортақ өзегі: маршруттар, материалдар, атақтар,
   «Тарих токендері» (айырбасталатын тұлға карталары) және «Күн тұлғасы». */
(() => {
  const atlas = () => window.TARIH_ATLAS;
  const routes = {};
  const register = (view, def) => { routes[view] = def; };

  /* ---------- Ортақ құралдар ---------- */
  const pad = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
  function hash(str, seed = 0) { // cyrb53
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }
  const rng = seed => { let a = hash(String(seed)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (list, rand = Math.random) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const MATS = {leather: 'Былғары', wood: 'Ағаш', silk: 'Жібек', iron: 'Темір', yew: 'Тис ағашы', steel: 'Болат', linen: 'Кенеп', supplies: 'Азық-түлік', livestock: 'Мал'};
  /* Games used to hand out materials; they now earn Sana-coins for the game whose page is open. */
  function addMats(state, bag) {
    const game = location.hash.slice(1).split('/')[0];
    if (window.SANA_COIN_RULES?.GAMES.includes(game)) window.SANA_COINS?.earn('game', game);
    return '+5 Сана-коин';
  }
  function announce(text) { const box = document.getElementById('announce'); if (box) box.textContent = text; }

  /* ---------- Атақтар ---------- */
  const BADGES = {
    caravan: ['Керуенбасы', 'Жібек жолы квестін соңына дейін өтті', 'compass'],
    sources: ['Дерек сарапшысы', '«Дерек пе, аңыз ба?» ойынында қатесіз нәтиже көрсетті', 'book'],
    duel: ['Шебер мерген', 'Тарихи сайыста жеңіске жетті', 'award'],
    costume: ['Киім білгірі', 'Үш кейіпкерді дәстүрге сай киіндірді', 'life'],
    streak: ['Тұрақты шәкірт', '«Күн тұлғасы» тапсырмасын қатарынан 7 күн орындады', 'time'],
    trader: ['Адал саудагер', 'Алғашқы токенді сыйға берді немесе қабылдады', 'collection'],
    timeline: ['Уақыт саяхатшысы', 'Уақыт таспасында 10 тұлғаның карточкасын ашты', 'map']
  };
  function award(state, key) {
    state.badges = Array.isArray(state.badges) ? state.badges : [];
    if (!BADGES[key] || state.badges.includes(key)) return '';
    state.badges.push(key);
    return `«${BADGES[key][0]}» атағын алдың!`;
  }
  function badgesHtml(state, ic) {
    const own = new Set(Array.isArray(state.badges) ? state.badges : []);
    return `<div class="rw-section-head"><h2>Ойын атақтары</h2><span>Иеленгенің · ${own.size} / ${Object.keys(BADGES).length}</span></div>
      <div class="pl-badges">${Object.entries(BADGES).map(([k, [name, how, icon]]) => `<div class="pl-badge ${own.has(k) ? 'on' : ''}"><span class="pl-badge-icon">${ic(icon)}</span><div><h3>${name}</h3><p>${how}</p></div><b>${own.has(k) ? 'Иелендің' : 'Әлі жабық'}</b></div>`).join('')}</div>`;
  }

  /* ---------- Тарих токендері ---------- */
  /* Сиректік тұлғаға емес, токеннің қалай алынғанына байланысты: квест — аңызға айналған, «Күн тұлғасы» сериясы — бірегей, сабақ — сирек. */
  const RARITY = [['Аңызға айналған', 'legend'], ['Бірегей', 'epic'], ['Сирек', 'rare']];
  const TIER = {quest: 0, streak: 1, card: 2};
  /* Қазіргі саяси қайраткерлер ойын токендері мен «Күн тұлғасына» қосылмайды. */
  const EXCLUDED = new Set(['nazarbayev', 'tokayev']);
  const playable = p => !EXCLUDED.has(p.id);
  const courseCards = ['abylai', 'abai', 'shokan', 'altynsarin'];
  const SALT = 'tarih-atlas-token-v1';
  const b64 = {
    enc: s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    dec: s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))
  };
  const checksum = s => hash(s + SALT).toString(36).toUpperCase().padStart(8, '0').slice(-8);
  const playerName = state => (typeof state.playerName === 'string' && state.playerName.trim()) ? state.playerName.trim().slice(0, 24) : 'Оқушы';
  function wallet(state) {
    state.tokens = Array.isArray(state.tokens) ? state.tokens.filter(t => t && typeof t.t === 'string' && atlas().byId.has(t.p)) : [];
    state.tokensSpent = Array.isArray(state.tokensSpent) ? state.tokensSpent : [];
    state.mintedFor = Array.isArray(state.mintedFor) ? state.mintedFor : [];
    return state.tokens;
  }
  function newId(pid) {
    const raw = hash(pid + Date.now() + Math.random(), 7).toString(16).toUpperCase().padStart(13, '0');
    return `TRH-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
  }
  function mint(state, pid, how, tier = 'card') {
    wallet(state);
    const today = dayKey();
    const token = {t: newId(pid), p: pid, r: TIER[tier] ?? 2, b: today, how, c: [[playerName(state), today]]};
    state.tokens.push(token);
    return token;
  }
  const earned = (state, id) => (Array.isArray(state.atlasLearned) && state.atlasLearned.includes(id)) || (courseCards.includes(id) && Array.isArray(state.completed) && state.completed.includes(id));
  function syncMints(state) {
    wallet(state);
    const fresh = [];
    for (const p of atlas().people) {
      if (playable(p) && earned(state, p.id) && !state.mintedFor.includes(p.id)) { state.mintedFor.push(p.id); fresh.push(mint(state, p.id, 'Білім картасы үшін', 'card')); }
    }
    return fresh;
  }
  function randomPerson(rand = Math.random, era = null) {
    const pool = atlas().people.filter(p => playable(p) && (era === null || p.era === era));
    return pool[Math.floor(rand() * pool.length)];
  }
  function encode(token, to) {
    const body = JSON.stringify({v: 1, t: token.t, p: token.p, r: token.r, b: token.b, c: token.c.slice(-8), to: to || ''});
    const payload = b64.enc(body);
    return `TARIH1.${payload}.${checksum(payload)}`;
  }
  function decode(code) {
    const clean = String(code).trim().replace(/\s+/g, '');
    const m = /^TARIH1\.([A-Za-z0-9_-]+)\.([0-9A-Z]{8})$/.exec(clean);
    if (!m) return {error: 'Код пішімі танылмады. Ол «TARIH1.» деп басталуы керек.'};
    if (checksum(m[1]) !== m[2]) return {error: 'Бақылау қосындысы сәйкес келмеді. Код толық көшірілмеген немесе өзгертілген.'};
    let data;
    try { data = JSON.parse(b64.dec(m[1])); } catch { return {error: 'Кодтың ішін оқу мүмкін болмады.'}; }
    if (data.v !== 1 || !/^TRH-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/.test(data.t) || !atlas().byId.has(data.p) || !Array.isArray(data.c)) return {error: 'Токеннің деректері толық емес.'};
    if (![0, 1, 2].includes(data.r) || EXCLUDED.has(data.p)) return {error: 'Токеннің деректері ойын ережесіне сәйкес келмейді.'};
    return {token: {t: data.t, p: data.p, r: data.r, b: String(data.b).slice(0, 10), c: data.c.filter(x => Array.isArray(x)).map(([o, d]) => [String(o).slice(0, 24), String(d).slice(0, 10)]).slice(-8)}, to: String(data.to || '').slice(0, 24)};
  }

  function tokenCard(token, ctx, actions = '') {
    const {esc} = ctx;
    const p = atlas().byId.get(token.p);
    const [label, cls] = RARITY[token.r] || RARITY[2];
    const owners = token.c.map(([o]) => esc(o)).join(' → ');
    const art = (window.TARIH_MEMORY_PEOPLE || []).find(m => m.id === p.id);
    return `<article class="pl-token pl-${cls}"><div class="pl-token-art">${atlas().imageOrSeal(p, ctx)}<span class="pl-rarity">${label}</span>${art?.kind === 'illustration' ? '<span class="pl-art-note">Көркем бейне · ImageGen</span>' : ''}</div>
      <div class="pl-token-body"><h3>${esc(p.name)}</h3><p class="pl-token-role">${esc(p.role)} · ${esc(p.period)}</p>
      <dl><div><dt>Токен</dt><dd class="pl-mono">${esc(token.t)}</dd></div><div><dt>Шыққан күні</dt><dd>${esc(token.b)}</dd></div><div><dt>Иелері</dt><dd>${owners}</dd></div></dl>${actions}</div></article>`;
  }

  function mountTokens(root, ctx) {
    const {state, save, esc, ic} = ctx;
    let mode = null, sendId = null, preview = null, lastCode = '';
    const fresh = syncMints(state);
    if (fresh.length) save();
    function draw(message = fresh.length ? `Жаңа токен: ${fresh.map(t => atlas().byId.get(t.p).name).join(', ')}.` : '') {
      const list = wallet(state);
      const counts = RARITY.map((_, i) => list.filter(t => t.r === i).length);
      root.innerHTML = `<div class="pl-tokens">
        <section class="pl-token-intro"><div><div class="eyebrow">${ic('collection')} Токендеу</div><h2>Тарих токендері</h2>
          <p>Тұлғаны таныған сайын оның картасы бірегей нөмірі бар токенге айналады. Токенде шыққан күні мен иелерінің тізбегі сақталады. Оны досыңа код арқылы сыйға беріп, одан басқа токен ала аласың.</p>
          <p class="pl-note">Бұл — оқу ойынындағы токен моделі. Токен блокчейнде емес, осы құрылғыда сақталады. Кодтағы бақылау қосындысы оның толық көшірілгенін және өзгертілмегенін тексереді. Сиректік тұлғаға емес, токенді қалай алғаныңа байланысты: сабақтан — «Сирек», «Күн тұлғасы» сериясынан — «Бірегей», Жібек жолы квестінен — «Аңызға айналған». Ол тұлғаның тарихтағы орнына баға бермейді. Қазіргі саяси қайраткерлер ойын токендеріне қосылмайды.</p></div>
          <div class="pl-token-side"><label class="pl-field"><span>Сенің атың</span><input id="pl-name" maxlength="24" value="${esc(playerName(state))}"></label>
          <ul class="pl-counts">${RARITY.map(([n, c], i) => `<li class="pl-${c}"><b>${counts[i]}</b>${n}</li>`).join('')}</ul>
          </div></section>
        ${mode === 'receive' ? receivePanel() : ''}${mode === 'send' ? sendPanel() : ''}
        <p class="pl-status" role="status">${esc(message)}</p>
        ${list.length ? `<div class="pl-token-grid">${list.slice().reverse().map(t => tokenCard(t, ctx)).join('')}</div>`
          : `<div class="pl-empty">${ic('people')}<p>Әзірге токен жоқ. Тұлға бейінінде тапсырма орында, «Күн тұлғасын» тап немесе Жібек жолы квестін өт.</p><div class="pl-row"><a class="btn" href="#people/all">Тұлғалар атласы</a><a class="outline-btn" href="#quest">Квестті бастау</a></div></div>`}
      </div>`;
      bind();
    }
    function receivePanel() {
      return `<section class="pl-panel"><h3>Токен қабылдау</h3><p>Досың берген кодты осында қой. Алдымен код тексеріледі, содан кейін ғана әмиянға қосылады.</p>
        <textarea id="pl-code" rows="3" spellcheck="false" placeholder="TARIH1.…">${esc(preview?.code || '')}</textarea>
        <div class="pl-row"><button type="button" class="btn" data-act="check">${ic('check')} Тексеру</button><button type="button" class="outline-btn" data-act="close">Жабу</button></div>
        ${preview?.error ? `<p class="pl-bad">${esc(preview.error)}</p>` : ''}
        ${preview?.token ? `<ul class="pl-checks"><li class="ok">${ic('check')} Код бүтін, бақылау қосындысы дұрыс</li><li class="${preview.dupe ? 'bad' : 'ok'}">${ic(preview.dupe ? 'lock' : 'check')} ${preview.dupe ? 'Бұл токен осы құрылғыда бұрын болған' : 'Бұл токен осы құрылғыда бұрын болмаған'}</li>${preview.to ? `<li class="ok">${ic('people')} Алушы: ${esc(preview.to)}</li>` : ''}</ul>${tokenCard(preview.token, ctx)}
          ${preview.dupe ? '' : `<button type="button" class="btn" data-act="accept">${ic('collection')} Әмиянға қосу</button>`}` : ''}</section>`;
    }
    function sendPanel() {
      const token = wallet(state).find(t => t.t === sendId);
      if (lastCode) return `<section class="pl-panel"><h3>Код дайын</h3><p>Осы кодты досыңа жібер. Ол «Токен қабылдау» батырмасы арқылы оны әмиянына қосады. Токен сенің әмияныңнан шықты.</p>
        <textarea rows="3" readonly id="pl-out">${esc(lastCode)}</textarea><div class="pl-row"><button type="button" class="btn" data-act="copy">${ic('collection')} Көшіру</button><button type="button" class="outline-btn" data-act="close">Дайын</button></div></section>`;
      if (!token) return '';
      return `<section class="pl-panel"><h3>${esc(atlas().byId.get(token.p).name)} токенін сыйға беру</h3>
        <label class="pl-field"><span>Кімге береміз?</span><input id="pl-to" maxlength="24" placeholder="Досыңның аты"></label>
        <p class="pl-note">Код жасалғанда токен әмияныңнан шығады. Бір токенді екі адамға беру мүмкін емес. Білім картасы жинағыңда қалады.</p>
        <div class="pl-row"><button type="button" class="btn" data-act="make">${ic('external')} Код жасау</button><button type="button" class="outline-btn" data-act="close">Бас тарту</button></div></section>`;
    }
    function bind() {
      const name = root.querySelector('#pl-name');
      name.onchange = () => { state.playerName = name.value.trim().slice(0, 24); save(); draw('Атың сақталды.'); };
      root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; preview = null; lastCode = ''; draw(); root.querySelector('#pl-code')?.focus(); });
      root.querySelectorAll('[data-send]').forEach(b => b.onclick = () => { mode = 'send'; sendId = b.dataset.send; lastCode = ''; draw(); root.querySelector('#pl-to')?.focus(); root.querySelector('.pl-panel')?.scrollIntoView({block: 'center'}); });
      root.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
        const act = b.dataset.act;
        if (act === 'close') { mode = null; preview = null; lastCode = ''; draw(); return; }
        if (act === 'check') {
          const code = root.querySelector('#pl-code').value;
          const r = decode(code);
          preview = {code, ...r};
          if (r.token) preview.dupe = wallet(state).some(t => t.t === r.token.t) || state.tokensSpent.includes(r.token.t);
          draw(r.error ? 'Код қабылданбады.' : 'Код тексерілді.');
          return;
        }
        if (act === 'accept' && preview?.token && !preview.dupe) {
          const token = {...preview.token, c: [...preview.token.c, [playerName(state), dayKey()]], how: 'Сыйға алынды'};
          state.tokens.push(token);
          const extra = award(state, 'trader');
          save(); mode = null; preview = null;
          draw(`${atlas().byId.get(token.p).name} токені әмиянға қосылды. ${extra}`);
          return;
        }
        if (act === 'make') {
          const list = wallet(state);
          const i = list.findIndex(t => t.t === sendId);
          if (i < 0) return;
          const to = (root.querySelector('#pl-to').value || '').trim().slice(0, 24);
          if (!to) { root.querySelector('#pl-to').focus(); announce('Алдымен досыңның атын жаз.'); return; }
          const token = {...list[i]};
          lastCode = encode(token, to);
          list.splice(i, 1);
          state.tokensSpent.push(token.t);
          const extra = award(state, 'trader');
          save(); draw(`Код жасалды. ${extra}`);
          root.querySelector('#pl-out')?.select();
          return;
        }
        if (act === 'copy') {
          const out = root.querySelector('#pl-out');
          out.select();
          (navigator.clipboard?.writeText(out.value) || Promise.reject()).then(() => announce('Код көшірілді.'), () => { document.execCommand?.('copy'); announce('Код белгіленді. Оны көшіріп ал.'); });
        }
      });
    }
    draw();
    return () => {};
  }

  /* ---------- Күн тұлғасы ---------- */
  function dailyState(state) {
    const d = state.daily && typeof state.daily === 'object' ? state.daily : {};
    state.daily = {last: typeof d.last === 'string' ? d.last : '', streak: Number.isSafeInteger(d.streak) ? d.streak : 0, best: Number.isSafeInteger(d.best) ? d.best : 0};
    if (state.daily.last && dayDiff(state.daily.last, dayKey()) > 1) state.daily.streak = 0;
    return state.daily;
  }
  function dailyPick(day = dayKey()) {
    const people = atlas().people.filter(playable);
    const rand = rng('daily-' + day);
    const target = people[Math.floor(rand() * people.length)];
    const others = shuffle(people.filter(p => p.era === target.era && p.id !== target.id), rand).slice(0, 2);
    return {target, options: shuffle([target, ...others], rand)};
  }
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  function mountDaily(box, ctx) {
    const {state, save, esc, ic} = ctx;
    const d = dailyState(state);
    const today = dayKey();
    const {target, options} = dailyPick(today);
    const solved = d.last === today;
    /* a run of days is worth a line only once it has begun */
    const streakLine = d.streak > 1 || d.best > 1 ? `<div class="pl-streak">${pick(`Қатарынан <b>${d.streak}</b> күн, ең ұзағы <b>${d.best}</b>`, `Дней подряд: <b>${d.streak}</b>, рекорд: <b>${d.best}</b>`, `Days in a row: <b>${d.streak}</b>, best: <b>${d.best}</b>`)}</div>` : '';
    const title = `<h2>${pick('Күн тұлғасы', 'Личность дня', 'Figure of the day')}</h2>`;
    if (solved) {
      box.innerHTML = `${title}<p class="pl-name">${esc(target.name)}</p><p>${esc(target.clue)}</p>
        <div class="pl-row"><a class="text-link" href="#person/${target.id}">${ic('people')} ${pick('Өмірбаяны', 'Биография', 'Biography')}</a><a class="text-link" href="#ask/${target.id}">${ic('spark')} ${pick('Сұрақ қою', 'Задать вопрос', 'Ask a question')}</a></div>${streakLine}<p class="pl-note">${pick('Ертең жаңа тұлға ашылады.', 'Завтра здесь будет новая личность.', 'A new figure comes tomorrow.')}</p>`;
      return;
    }
    box.innerHTML = `${title}<p class="pl-clue">${esc(target.clue)}</p><p class="pl-ask">${pick('Бұл кім туралы?', 'О ком это?', 'Who is this about?')}</p>
      <div class="pl-options">${options.map(p => `<button type="button" class="outline-btn" data-daily="${p.id}">${esc(p.name)}</button>`).join('')}</div><p class="pl-status" role="status"></p>${streakLine}`;
    box.querySelectorAll('[data-daily]').forEach(b => b.onclick = () => {
      const status = box.querySelector('.pl-status');
      if (b.dataset.daily !== target.id) { b.disabled = true; status.textContent = pick('Ол емес. Тағы бір рет байқап көр.', 'Нет, это не тот ответ. Попробуй ещё раз.', 'Not this one. Try again.'); return; }
      d.streak = d.last && dayDiff(d.last, today) === 1 ? d.streak + 1 : 1;
      d.best = Math.max(d.best, d.streak);
      d.last = today;
      const coins = window.SANA_COINS?.earn('game', 'daily');
      let extra = '';
      if (d.streak % 3 === 0) { mint(state, target.id, `«Күн тұлғасы» сериясы үшін`, 'streak'); extra = pick(` ${target.name} токенін алдың!`, ' И токен этой личности!', ' And this figure’s token!'); }
      if (d.streak >= 7) extra += ' ' + award(state, 'streak');
      save();
      mountDaily(box, ctx);
      box.insertAdjacentHTML('beforeend', `<p class="pl-good">${ic('check')} ${pick('Дұрыс! +5 Сана-коин.', 'Верно! +5 Сана-коинов.', 'Correct! +5 Sana-coins.')}${extra}</p>`);
      coins?.then(r => { if (r?.bonus) box.insertAdjacentHTML('beforeend', `<p class="pl-good">${ic('award')} ${pick(`${d.streak} күн қатарынан! Бонус: +${r.bonus} Сана-коин.`, `Дней подряд: ${d.streak}! Бонус: +${r.bonus} Сана-коинов.`, `${d.streak} days in a row! Bonus: +${r.bonus} Sana-coins.`)}</p>`); });
    });
  }

  /* ---------- Ойындар тізімі ---------- */
  const GAMES = [
    ['quest', 'Жібек жолы саяхаты', 'Керуенмен Талғардан Түркістанға дейін бес қаланы аралап, суретті құрастыр.', 'map', 'era-medieval'],
    ['legend', 'Дерек пе, аңыз ба?', 'Жазба, жыр мен олжаны тарихшыша сарала: қайсысы сол заманның айғағы?', 'book', 'era-turkic'],
    ['duel', 'Тарихи сайыс', 'Бір құрылғыда екі ойыншы: кім көбірек біледі?', 'award', 'era-khanate'],
    ['timeline', 'Уақыт таспасы', '100 тұлға мен 30-дан астам оқиға бір таспада.', 'time', 'history'],
    ['costume', 'Ұлттық киім', 'Қалыңдықты, батырды және салт аттыны дәстүрге сай киіндір.', 'life', 'life']
  ];
  function gamesGrid({ic, img}, heading = true, classicsOnly = false) {
    return `<section class="pl-games">${heading ? `<div class="pl-games-head"><div><div class="eyebrow">${ic('compass')} Квест және ойындар</div><h2>Ойнап үйрен</h2></div><a class="outline-btn" href="#tour">${ic('spark')} Жобамен 2 минутта таныс</a></div>` : ''}
      <div class="pl-game-grid">${classicsOnly ? '' : window.SANA_GAME_HALL?.cards({ic,img}) || ''}${GAMES.map(([id, title, text, icon, art]) => `<a class="pl-game" href="#${id}"><div class="pl-game-art"><img src="${img(art)}" alt="" loading="lazy"><span>${ic(icon)}</span></div><div class="pl-game-copy"><h3>${title}</h3><p>${text}</p></div></a>`).join('')}</div></section>`;
  }

  window.TARIH_PLAY = {routes, register, dayKey, hash, rng, shuffle, addMats, award, announce, BADGES, badgesHtml, RARITY, playable, mint, syncMints, randomPerson,
    encode, decode, tokenCard, mountTokens, mountDaily, gamesGrid, playerName};
})();

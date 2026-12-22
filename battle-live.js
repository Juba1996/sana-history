'use strict';
/* «Тірі сайыс» — the live class battle (spec: docs/superpowers/specs/2026-12-20-class-battle-design.md, part А).
   The board (#classbattle/host/<CODE>, the teacher's computer on the projector): the code and a QR to join, the players,
   the settings and «Бастау»; then each question with its timer, the reveal with the counts and the top five, the podium.
   The phone (#classbattle/live/<CODE>, a class member): waits, answers with four big buttons, sees «Дұрыс! +870» or «Қате».
   Both talk to the class's Durable Object (server/battle-live.mjs) over a WebSocket; a student first gets a one-time ticket.
   The server sends each screen its own view (battle-core.js live.view); this file only draws it and sends taps.
   battle.js routes here: window.SANA_BATTLE_LIVE = {host(code, box), play(code, box)}, each returning a dispose function. */
(() => {
  const B = () => globalThis.SANA_BATTLE_CORE;
  const C = () => window.SANA_CLASS;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const p = arr => pick(...arr);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ent = () => window.SANA_ENT_DATA;
  const byId = () => new Map((ent()?.QUESTIONS || []).map(q => [q.id, q]));
  const SHAPES = ['▲', '◆', '●', '■'];
  const NOTEBOOK = 'sana-ent-mistakes';
  const paid = new Set();   // rounds this page already paid coins for
  const noted = new Set();  // questions already written to the notebook

  const socketUrl = (code, ticket) => {
    const u = new URL(`/api/class/${code}/battle/live`, location.href);
    u.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    if (ticket) u.searchParams.set('ticket', ticket);
    return u.href;
  };

  /* A socket that comes back after a drop (a sleeping phone, a lost Wi-Fi), but not after «kicked», «ended» or «replaced».
     where(): {url} to connect, {wait: ms, why} to try later, {stop: why} to give up. */
  function connector({where, on}) {
    let ws = null, alive = true, timer = 0, ping = 0, opened = false;
    const over = why => { alive = false; clearTimeout(timer); clearInterval(ping); on.over(why); };
    const later = ms => { clearTimeout(timer); timer = setTimeout(go, ms); };
    async function go() {
      if (!alive) return;
      let w;
      try { w = await where(); } catch { w = {wait: 3000, why: 'offline'}; }
      if (!alive) return;
      if (w.stop) return over(w.stop);
      if (w.wait) { on.waiting(w.why); return later(w.wait); }
      const sock = ws = new WebSocket(w.url);
      let heard = false;
      sock.onmessage = e => {
        if (sock !== ws || e.data === 'pong') return;
        let msg;
        try { msg = JSON.parse(e.data); } catch { return; }
        if (msg.type === 'kicked' || msg.type === 'ended') return over(msg.type);
        heard = opened = true;
        on.message(msg);
      };
      sock.onopen = () => { clearInterval(ping); ping = setInterval(() => { try { sock.send('ping'); } catch {} }, 25000); };
      sock.onclose = e => {
        if (sock !== ws || !alive) return;
        clearInterval(ping);
        if (e.code === 4001) return over('kicked');
        if (e.code === 4002) return over('replaced');
        if (!heard && !opened && on.refused) return on.refused();
        on.lost();
        later(1500);
      };
    }
    go();
    return {
      send: msg => { try { ws?.readyState === 1 && ws.send(JSON.stringify(msg)); } catch {} },
      dispose: () => { alive = false; clearTimeout(timer); clearInterval(ping); try { ws?.close(1000); } catch {} }
    };
  }

  /* a countdown for one question: the server tells how many milliseconds are left */
  function countdown(box, left) {
    const end = Date.now() + left, clock = box.querySelector('.cbl-clock'), bar = box.querySelector('.cb-bar i');
    const tick = () => {
      const ms = Math.max(0, end - Date.now());
      if (clock) clock.textContent = Math.ceil(ms / 1000);
      if (bar) bar.style.width = `${100 * ms / (B().SECONDS * 1000)}%`;
    };
    tick();
    const t = setInterval(tick, 200);
    return () => clearInterval(t);
  }
  const optionHtml = (item, order, {tag = 'div', counts, right, chosen} = {}) => `<div class="cb-options cbl-options">${order.map((o, pos) => {
    const cls = `cb-option cb-o${pos}${right === pos ? ' is-right' : ''}${right !== undefined && right !== pos ? ' is-dim' : ''}${chosen === pos ? ' is-chosen' : ''}`;
    const inner = `<span aria-hidden="true">${SHAPES[pos]}</span><em>${esc(p(item.a[o]))}</em>${counts ? `<b class="cbl-count">${counts[pos]}</b>` : ''}`;
    return tag === 'button' ? `<button type="button" class="${cls}" data-pos="${pos}">${inner}</button>` : `<div class="${cls}" data-pos="${pos}">${inner}</div>`;
  }).join('')}</div>`;
  const head = (v, extra = '') => `<div class="cbl-head"><span>${pick('Сұрақ', 'Вопрос', 'Question')} ${v.k + 1} / ${v.total}</span>${extra}<span class="cbl-clock">${v.phase === 'question' ? Math.ceil(v.left / 1000) : ''}</span></div>
    <div class="cb-bar"><i style="width:${v.phase === 'question' ? 100 * v.left / (B().SECONDS * 1000) : 0}%"></i></div>`;
  const pts = n => `${n} ${pick('ұпай', 'очк.', 'pts')}`;
  const missing = `<p>${pick('Бұл сұрақ сайтта жоқ. Бетті жаңартыңыз.', 'Этого вопроса нет на сайте. Обновите страницу.', 'This question is missing. Reload the page.')}</p>`;

  /* ---------- the board ---------- */
  function host(code, box) {
    let last = null, stopClock = () => {}, settings = {eras: [], count: 10}, qrSvg = '';
    const joinUrl = `${location.origin}${location.pathname}#classbattle/live/${code}`;
    const say = (html, cls = '') => { stopClock(); box.innerHTML = `<div class="cbl-board ${cls}">${html}</div>`; };
    const endBtn = `<button type="button" class="outline-btn cbl-end">${pick('Аяқтау', 'Завершить', 'End')}</button>`;
    const link = connector({
      where: async () => ({url: socketUrl(code)}),
      on: {
        message: draw,
        waiting: () => {},
        lost: () => box.querySelector('.cbl-status')?.replaceChildren(pick('Байланыс үзілді, қайта қосылуда…', 'Связь прервалась, переподключаемся…', 'Connection lost, reconnecting…')),
        refused: () => say(`<h2>${pick('Сайысты ашу мүмкін болмады', 'Не удалось открыть битву', 'Could not open the battle')}</h2>
          <p>${pick('Тірі сайысты осы сыныптың мұғалімі ғана ашады: Google арқылы кіріп, сынып бетінен ашыңыз.', 'Живую битву открывает только учитель этого класса: войдите через Google и откройте её со страницы класса.', 'Only this class’s teacher can open the live battle: sign in with Google and open it from the class page.')}</p>
          <a class="btn" href="#class/${code}">${pick('Сынып беті', 'Страница класса', 'Class page')}</a>`),
        over: why => say(`<h2>${why === 'ended' ? pick('Сайыс аяқталды', 'Битва завершена', 'The battle is over') : pick('Сайыс басқа бетте ашылды', 'Битва открыта на другой странице', 'The battle was opened elsewhere')}</h2>
          <a class="btn" href="#class/${code}">${pick('Сынып беті', 'Страница класса', 'Class page')}</a>`)
      }
    });
    function qr() {
      if (qrSvg) return Promise.resolve(qrSvg);
      return new Promise(resolve => {
        const make = () => { try { const q = window.qrcode(0, 'M'); q.addData(joinUrl); q.make(); qrSvg = q.createSvgTag({cellSize: 6, margin: 2, scalable: true}); } catch {} resolve(qrSvg); };
        if (window.qrcode) return make();
        const s = document.createElement('script');
        s.src = 'vendor/qrcode-generator.js'; s.onload = make; s.onerror = () => resolve('');
        document.head.append(s);
      });
    }
    const playersHtml = v => v.list.length
      ? v.list.map(x => `<li>${esc(x.name)}<button type="button" class="cbl-kick" data-id="${esc(x.id)}" data-name="${esc(x.name)}" aria-label="${pick('Шығару', 'Убрать', 'Remove')}: ${esc(x.name)}">×</button></li>`).join('')
      : `<li class="cbl-none">${pick('Әзірге ешкім жоқ', 'Пока никого', 'Nobody yet')}</li>`;
    function start(eras, count) {
      const msg = box.querySelector('.cls-msg');
      const qs = B().pick({eras, count, bank: ent().QUESTIONS.map(({id, era}) => ({id, era}))});
      if (qs.length < 5) { if (msg) msg.textContent = pick('Бұл дәуірлерде сұрақ аз. Тағы бір дәуір қосыңыз.', 'В этих эпохах мало вопросов. Добавьте эпоху.', 'Too few questions in these periods. Add one.'); return; }
      settings = {eras, count};
      link.send({t: 'start', questions: qs.slice(0, [15, 10, 5].find(n => n <= qs.length))});
    }
    function lobby(v) {
      if (box.querySelector('.cbl-lobby')) {
        box.querySelector('.cbl-players').innerHTML = playersHtml(v);
        box.querySelector('.cbl-joined').textContent = v.players;
        return;
      }
      const D = ent();
      say(`<div class="cbl-lobby"><section class="cbl-join-card">
          <p>${pick('Телефоннан QR-кодты оқы немесе сайтта «ҰБТ» → «Сынып» бөліміне кіріп, кодты тер:', 'Отсканируй QR-код телефоном или открой на сайте «ЕНТ» → «Класс» и введи код:', 'Scan the QR code, or open UNT → Class on the site and enter the code:')}</p>
          <strong class="cbl-code">${code}</strong><div class="cbl-qr"></div><small class="cbl-url">${esc(joinUrl)}</small></section>
        <section class="cbl-side"><h2>${pick('Қосылды', 'Подключились', 'Joined')}: <b class="cbl-joined">${v.players}</b></h2><ul class="cbl-players">${playersHtml(v)}</ul>
          <form class="cbl-setup"><fieldset class="cb-eras"><legend>${pick('Дәуірлер (ешқайсысы таңдалмаса — барлығы)', 'Эпохи (если не выбрать — все)', 'Periods (none chosen means all)')}</legend>
            ${B().ERAS.map(e => `<label><input type="checkbox" name="era" value="${e}"${settings.eras.includes(e) ? ' checked' : ''}> ${esc(p(D.ERAS[e]))}</label>`).join('')}</fieldset>
            <label>${pick('Сұрақ саны', 'Вопросов', 'Questions')} <select name="count">${[5, 10, 15].map(n => `<option${n === settings.count ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
            <button type="submit" class="btn cbl-start">${pick('Бастау', 'Начать', 'Start')}</button><p class="cls-msg" role="status"></p></form></section></div>
        <p class="cbl-foot"><span class="cbl-status" role="status"></span>${endBtn}</p>`);
      qr().then(svg => { const el = box.querySelector('.cbl-qr'); if (el && svg) el.innerHTML = svg; });
      box.querySelector('.cbl-setup').onsubmit = e => {
        e.preventDefault();
        if (!last?.players) { box.querySelector('.cls-msg').textContent = pick('Әзірге ешкім қосылмады.', 'Пока никто не подключился.', 'Nobody has joined yet.'); return; }
        const f = e.target;
        start([...f.querySelectorAll('input[name="era"]:checked')].map(x => x.value), Number(f.elements.namedItem('count').value));
      };
    }
    function question(v) {
      const item = byId().get(v.q.id), reveal = v.phase === 'reveal';
      if (!item) return say(missing);
      const nextText = !reveal ? pick('Жауапты көрсету', 'Показать ответ', 'Show the answer')
        : v.k + 1 < v.total ? pick('Келесі сұрақ', 'Следующий вопрос', 'Next question') : pick('Нәтиже', 'Итоги', 'Results');
      say(`${head(v, `<span class="cbl-answered">${pick('Жауап берді', 'Ответили', 'Answered')}: ${v.answered} / ${v.players}</span>`)}
        <h2 class="cbl-q">${esc(p(item.q))}</h2>${optionHtml(item, v.q.order, reveal ? {counts: v.counts, right: v.right} : {})}
        ${reveal ? `<div class="cbl-after"><p class="cbl-explain">${esc(p(item.x || ['', '', '']))}</p>
          <div><h3>${pick('Үздік бестік', 'Лучшие пять', 'Top five')}</h3><ol class="cbl-top">${v.top.map(r => `<li value="${r.place}"><span>${esc(r.name)}</span><b>${pts(r.score)}</b></li>`).join('')}</ol></div></div>` : ''}
        <p class="cbl-foot"><span class="cbl-status" role="status"></span><button type="button" class="btn cbl-next">${nextText}</button>${endBtn}</p>`, 'is-play');
      if (!reveal) stopClock = countdown(box, v.left);
    }
    function final(v) {
      const Q = byId(), [first, second, third] = v.top;
      const place = (r, n) => `<div class="cbl-p${n}">${r ? `<span class="cbl-medal">${n}</span><b>${esc(r.name)}</b><small>${pts(r.score)}</small>` : ''}</div>`;
      const hard = (v.hardest || []).filter(h => Q.has(h.id));
      say(`<h2 class="cbl-title">${pick('Сайыс нәтижесі', 'Итоги битвы', 'Battle results')}</h2>
        <div class="cbl-podium">${place(second, 2)}${place(first, 1)}${place(third, 3)}</div>
        <div class="cls-table-wrap"><table class="cls-table cbl-rows"><thead><tr><th>#</th><th>${pick('Оқушы', 'Ученик', 'Student')}</th><th>${pick('Ұпай', 'Очки', 'Points')}</th><th>${pick('Дұрыс', 'Верно', 'Right')}</th></tr></thead>
          <tbody>${(v.rows || []).map(r => `<tr><td>${r.place}</td><th scope="row">${esc(r.name)}</th><td>${r.score}</td><td>${r.right}/${v.total}</td></tr>`).join('')}</tbody></table></div>
        ${hard.length ? `<h3>${pick('Сынып қиналған сұрақтар', 'Где класс ошибся', 'Where the class went wrong')}</h3><ol class="cls-missed">${hard.map(h => { const q = Q.get(h.id);
          return `<li><b>${esc(p(q.q))}</b><span>✓ ${esc(p(q.a[0]))}</span><small>${pick(`${h.wrong} / ${h.n} қате`, `ошибок: ${h.wrong} из ${h.n}`, `${h.wrong} of ${h.n} wrong`)}</small>${q.link ? `<a href="${esc(q.link)}">${pick('Сабақ', 'Урок', 'Lesson')}</a>` : ''}</li>`; }).join('')}</ol>` : ''}
        <p class="cbl-foot"><span class="cbl-status" role="status"></span><button type="button" class="btn cbl-again">${pick('Тағы бір', 'Ещё раз', 'One more')}</button>${endBtn}</p>`, 'is-final');
    }
    function draw(v) {
      if (v.type === 'error') { const m = box.querySelector('.cls-msg, .cbl-status'); if (m) m.textContent = pick('Сұрақтар қабылданбады. Қайталап көріңіз.', 'Вопросы не приняты. Попробуйте ещё раз.', 'The questions were not accepted. Try again.'); return; }
      if (v.type !== 'state') return;
      last = v;
      if (v.phase === 'lobby') lobby(v); else if (v.phase === 'final') final(v); else question(v);
    }
    box.onclick = e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.classList.contains('cbl-next')) link.send({t: 'next'});
      else if (t.classList.contains('cbl-again')) start(settings.eras, settings.count);
      else if (t.classList.contains('cbl-kick')) { if (confirm(pick(`${t.dataset.name} сайыстан шығарылсын ба?`, `Убрать ${t.dataset.name} из битвы?`, `Remove ${t.dataset.name} from the battle?`))) link.send({t: 'kick', id: t.dataset.id}); }
      else if (t.classList.contains('cbl-end')) { if (confirm(pick('Сайысты аяқтау керек пе?', 'Завершить битву?', 'End the battle?'))) link.send({t: 'end'}); }
    };
    say(`<p class="cls-loading">${pick('Қосылуда…', 'Подключение…', 'Connecting…')}</p>`);
    return () => { stopClock(); link.dispose(); box.onclick = null; };
  }

  /* ---------- the phone ---------- */
  function keepMistake(id, wrong) {
    let book = {};
    try { book = JSON.parse(localStorage.getItem(NOTEBOOK) || '{}') || {}; } catch {}
    if (wrong) book[id] = (book[id] || 0) + 1; else delete book[id];
    try { localStorage.setItem(NOTEBOOK, JSON.stringify(book)); } catch {}
  }
  function play(code, box) {
    let stopClock = () => {};
    const say = html => { stopClock(); box.innerHTML = `<div class="cbl-phone">${html}</div>`; };
    const m = C()?.member?.();
    if (!m || m.code !== code) {
      say(`<span class="cb-big" aria-hidden="true">⚔</span><h2>${pick('Сынып сайысы', 'Битва класса', 'Class battle')}</h2>
        ${m ? `<p>${pick(`Сен басқа сыныптасың («${esc(m.className)}»). Осы сыныпқа кірсең, ол сыныптан шығасың.`, `Ты в другом классе («${esc(m.className)}»). Если войдёшь в этот, выйдешь из того.`, `You are in another class («${esc(m.className)}»). Joining this one leaves it.`)}</p>` : ''}
        <p>${pick('Сайысқа қатысу үшін атыңды жазып, сыныпқа кір.', 'Чтобы участвовать, напиши имя и войди в класс.', 'Write your name and join the class to play.')}</p>
        <div><form class="cls-join"><input name="code" maxlength="6" autocomplete="off" spellcheck="false" value="${code}" aria-label="${pick('Сынып коды', 'Код класса', 'Class code')}" required>
          <input name="student" maxlength="40" autocomplete="off" placeholder="${pick('Атың және тегіңнің бірінші әрпі', 'Имя и первая буква фамилии', 'First name and last initial')}" aria-label="${pick('Атың', 'Твоё имя', 'Your name')}" required>
          ${window.SANA_CLASS?.agree?.() || ''}<button class="btn">${pick('Кіру', 'Войти', 'Join')}</button></form><p class="cls-msg" role="status"></p></div>`);
      return () => {};
    }
    let answered = null; // {round, k, choice}: shown until the server's view arrives
    const link = connector({
      where: async () => {
        const r = await C().api(`/${code}/battle/ticket`, 'POST', {studentId: m.studentId, token: m.token});
        if (r.ok && r.data.ticket) return {url: socketUrl(code, r.data.ticket)};
        if (r.status === 404) return {wait: 5000, why: 'closed'};
        if (r.status === 403) return {stop: r.data.error === 'kicked' ? 'kicked' : 'member'};
        if (r.status === 409) return {stop: 'full'};
        return {wait: 5000, why: 'error'};
      },
      on: {
        message: draw,
        waiting: why => say(`<div class="cbl-wait"><span class="cb-big" aria-hidden="true">⚔</span>
          <h2>${why === 'closed' ? pick('Мұғалім сайысты әлі ашқан жоқ', 'Учитель ещё не открыл битву', 'The teacher has not opened the battle yet') : pick('Байланыс жоқ', 'Нет связи', 'No connection')}</h2>
          <p>${pick('Бет өзі жаңарады.', 'Страница обновится сама.', 'This page will update by itself.')}</p></div>`),
        lost: () => box.querySelector('.cbl-status')?.replaceChildren(pick('Байланыс үзілді, қайта қосылуда…', 'Связь прервалась, переподключаемся…', 'Connection lost, reconnecting…')),
        over: why => say(`<div class="cbl-over"><span class="cb-big" aria-hidden="true">⚔</span><h2>${{
          kicked: pick('Мұғалім сені сайыстан шығарды.', 'Учитель убрал тебя из битвы.', 'The teacher removed you from the battle.'),
          ended: pick('Сайыс аяқталды. Рақмет!', 'Битва завершена. Спасибо!', 'The battle is over. Thank you!'),
          replaced: pick('Сайыс басқа бетте ашылды.', 'Битва открыта на другой странице.', 'The battle is open on another page.'),
          full: pick('Сайыс толы.', 'В битве нет мест.', 'The battle is full.'),
          member: pick('Сен бұл сыныпта жоқсың.', 'Тебя нет в этом классе.', 'You are not in this class.')}[why] || ''}</h2>
          <a class="outline-btn" href="#ent">${pick('ҰБТ бетіне', 'На страницу ЕНТ', 'To the UNT page')}</a></div>`)
      }
    });
    const status = `<p class="cbl-status" role="status"></p>`;
    function draw(v) {
      if (v.type !== 'state' || !v.me) return;
      const me = v.me;
      if (v.phase === 'lobby') return say(`<div class="cbl-wait"><span class="cb-big" aria-hidden="true">⚔</span><h2>${pick(`Сен сайыстасың, ${esc(me.name)}!`, `Ты в битве, ${esc(me.name)}!`, `You are in, ${esc(me.name)}!`)}</h2>
        <p>${pick('Мұғалім бастауын күт.', 'Жди, когда учитель начнёт.', 'Wait for the teacher to start.')} ${pick('Қосылды', 'Подключились', 'Joined')}: ${v.players}</p>${status}</div>`);
      if (v.phase === 'final') {
        if (!paid.has(code + ':' + v.round)) { paid.add(code + ':' + v.round); window.SANA_COINS?.earn('game', 'battle-live'); }
        return say(`<div class="cbl-final"><span class="cb-big" aria-hidden="true">${me.place <= 3 ? ['🥇', '🥈', '🥉'][me.place - 1] : '⚔'}</span>
          <h2>${pick('Орның', 'Твоё место', 'Your place')}: ${me.place} / ${me.of}</h2>
          <p>${pts(me.score)} · ${pick('Дұрыс', 'Верно', 'Right')}: ${me.right} / ${v.total}</p>
          <ol class="cbl-top">${v.top.map(r => `<li value="${r.place}"><span>${esc(r.name)}</span><b>${pts(r.score)}</b></li>`).join('')}</ol>
          <a class="outline-btn" href="#ent">${pick('ҰБТ қателер дәптері', 'Тетрадь ошибок ЕНТ', 'UNT mistakes notebook')}</a>${status}</div>`);
      }
      const item = byId().get(v.q.id);
      if (!item) return say(missing);
      if (v.phase === 'reveal') {
        const right = v.right, ok = me.choice === right, key = `${code}:${v.round}:${v.k}`;
        if (!noted.has(key)) { noted.add(key); keepMistake(v.q.id, !ok); }
        const text = ok ? `${pick('Дұрыс!', 'Верно!', 'Right!')} +${me.points}` : me.choice === -1 ? pick('Уақыт бітті', 'Время вышло', 'Time is up') : pick('Қате', 'Неверно', 'Wrong');
        return say(`${head(v)}<p class="cbl-result ${ok ? 'is-ok' : 'is-bad'}"><b>${text}</b>${ok ? '' : `<span>${pick('Дұрыс жауап', 'Верный ответ', 'Right answer')}: ${esc(p(item.a[0]))}</span>`}</p>
          <p class="cbl-place">${pick('Орның', 'Место', 'Place')}: <b>${me.place} / ${me.of}</b> · ${pts(me.score)}</p>
          ${optionHtml(item, v.q.order, {right, chosen: me.choice >= 0 ? me.choice : undefined})}${status}`);
      }
      const mine = me.choice ?? (answered && answered.round === v.round && answered.k === v.k ? answered.choice : null);
      say(`${head(v)}<h2 class="cbl-q">${esc(p(item.q))}</h2>${optionHtml(item, v.q.order, {tag: 'button', chosen: mine ?? undefined})}
        ${mine !== null ? `<p class="cbl-sent">${pick('Жауап қабылданды. Басқаларды күтеміз…', 'Ответ принят. Ждём остальных…', 'Answer received. Waiting for the others…')}</p>` : ''}${status}`);
      box.querySelectorAll('.cb-option').forEach(b => {
        b.disabled = mine !== null;
        b.onclick = () => {
          const choice = Number(b.dataset.pos);
          answered = {round: v.round, k: v.k, choice};
          link.send({t: 'answer', k: v.k, choice});
          draw({...v, me: {...me, choice}});
        };
      });
      stopClock = countdown(box, v.left);
    }
    say(`<p class="cls-loading">${pick('Қосылуда…', 'Подключение…', 'Connecting…')}</p>`);
    return () => { stopClock(); link.dispose(); };
  }

  window.SANA_BATTLE_LIVE = {host, play};
})();

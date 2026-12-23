'use strict';

/* #plus — SANA Плюс, paid by hand for now (server/plus.mjs): what it gives, the price and how to pay. The admin writes the
   payment text on #admin and switches Plus on after the payment arrives. Everything free on the site stays free. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  /* «20 қаңтар 2027»: browsers do not know Kazakh month names, homework-core.js writes them */
  const date = t => {
    const day = new Date(t + 5 * 3600e3).toISOString().slice(0, 10), lang = window.SANA_I18N?.lang || 'kk';
    const text = window.SANA_HOMEWORK_CORE?.dayText(day, lang) || day;
    return `${text} ${day.slice(0, 4)}`;
  };

  const SOON = 7 * 864e5, CLOSED = 'sana-plus-notice';

  /* A strip under the header in the last week of Plus and the week after it. Closing it holds for that end date and stage. */
  function notice() {
    /* the sign-in answer may come before every file has loaded: DOMContentLoaded draws it then */
    if (document.readyState === 'loading' || !window.SANA_HOMEWORK_CORE) return;
    const user = window.SANA_AUTH?.user, now = Date.now();
    const soon = user?.plus > now && user.plus - now < SOON, end = soon ? user.plus : user?.plusEnded || 0;
    const key = `${soon ? 'soon' : 'ended'}:${end}`;
    let closed = null;
    try { closed = localStorage.getItem(CLOSED); } catch {}
    document.getElementById('plus-notice')?.remove();
    if (!end || closed === key) return;
    const box = Object.assign(document.createElement('div'), {id: 'plus-notice'});
    box.setAttribute('role', 'status');
    box.setAttribute('data-i18n-skip', '');
    box.innerHTML = `<span>${soon ? pick(`SANA Плюс жақында аяқталады: ${date(end)}.`, `SANA Плюс скоро закончится: ${date(end)}.`, `SANA Plus ends soon: ${date(end)}.`)
      : pick(`SANA Плюс аяқталды: ${date(end)}.`, `SANA Плюс закончился: ${date(end)}.`, `SANA Plus ended: ${date(end)}.`)} <a href="#plus">${pick('Ұзарту', 'Продлить', 'Renew')}</a></span><button type="button" aria-label="${pick('Жабу', 'Закрыть', 'Close')}">×</button>`;
    box.querySelector('button').onclick = () => { try { localStorage.setItem(CLOSED, key); } catch {} box.remove(); };
    document.getElementById('main')?.before(box);
  }
  addEventListener('sana:authchange', notice);
  document.addEventListener('DOMContentLoaded', notice);

  function payHtml(data, renew) {
    return `<section class="plus-pay"><h2>${renew ? pick('Қалай ұзартуға болады', 'Как продлить', 'How to renew') : pick('Қалай қосуға болады', 'Как подключить', 'How to get it')}</h2>
      ${renew ? `<p>${pick('Жаңа мерзім қазіргісінің соңынан қосылады — күндер жоғалмайды.', 'Новый срок прибавится к концу текущего — дни не пропадут.', 'The new period is added after the current end, so no days are lost.')}</p>` : ''}<ol>
        <li><b>${pick('Төлеңіз', 'Оплатите', 'Pay')}</b><p class="plus-pay-text">${data.text ? esc(data.text) : pick('Төлем тәсілін сайт иесі жақында жазады.', 'Способ оплаты владелец сайта скоро добавит.', 'The site owner will add the way to pay soon.')}</p></li>
        <li>${pick('Төлемнің түсініктемесіне аккаунт поштасын жазыңыз:', 'В комментарии к платежу укажите почту аккаунта:', 'Write the account email in the payment comment:')} <b class="plus-email">${esc(data.email)}</b></li>
        <li>${pick('Сайт иесі төлемді тексеріп, Плюсты бір күн ішінде қосады. Содан кейін бетті жаңартыңыз.', 'Владелец сайта проверит оплату и включит Плюс в течение дня. Потом обновите страницу.', 'The site owner checks the payment and switches Plus on within a day. Then reload the page.')}</li></ol></section>`;
  }
  function statusHtml(data) {
    if (!data) return `<p class="plus-status">${pick('Жүктеліп жатыр…', 'Загрузка…', 'Loading…')}</p>`;
    if (data.error) return `<p class="plus-status">${pick('Қазір байланыс жоқ. Кейінірек қайталаңыз.', 'Нет связи. Попробуйте позже.', 'No connection right now. Try again later.')}</p>`;
    if (!data.signedIn) return `<p class="plus-status">${pick('Плюс аккаунтқа қосылады. Алдымен мәзірдегі «Google арқылы кіру» батырмасымен кіріңіз.',
      'Плюс подключается к аккаунту. Сначала войдите через Google в меню.', 'Plus is added to an account. Sign in with Google from the menu first.')}</p>`;
    if (data.until > Date.now()) return `<p class="plus-status plus-on">✓ ${pick(`Сізде Плюс бар: ${date(data.until)} дейін.`, `У вас Плюс до ${date(data.until)}.`, `You have Plus until ${date(data.until)}.`)}</p>${data.until - Date.now() < SOON ? payHtml(data, true) : ''}`;
    return `<p class="plus-status">${pick('Плюс әлі қосылмаған.', 'Плюс пока не подключён.', 'Plus is not on yet.')}</p>${payHtml(data)}`;
  }

  function render(_, ctx) {
    const {ic, crumbs} = ctx, main = document.getElementById('main');
    const title = pick('SANA Плюс', 'SANA Плюс', 'SANA Plus');
    let alive = true, data = null;
    const draw = () => {
      if (!alive) return;
      main.innerHTML = `<div class="shell inner plus-page" data-i18n-skip>${crumbs([[pick('Тарифтер', 'Тарифы', 'Plans'), '#pricing'], [title]])}
        <div class="eyebrow">${ic('spark')} ${pick('Жазылым', 'Подписка', 'Subscription')}</div><h1 class="page-title">${title}</h1>
        <p class="plus-lead">${pick('Сайттағы оқу бәрі тегін қалады. Плюс — қосымша мүмкіндіктер және жобаға қолдау: оның арқасында оқушыларға тегін қолжетімділік сақталады.',
          'Всё обучение на сайте остаётся бесплатным. Плюс — дополнительные возможности и поддержка проекта: благодаря ей доступ для учеников остаётся бесплатным.',
          'All learning on the site stays free. Plus adds extras and supports the project, which keeps access free for students.')}</p>
        <div class="plus-grid"><article class="plus-card"><div class="plus-price"><strong>${data?.price || 990} ₸</strong><span>${pick('айына', 'в месяц', 'a month')}</span></div>
          <h2>${pick('Қазір', 'Уже сейчас', 'Now')}</h2><ul>
            <li>${pick('Тарихи тұлғалармен ЖИ-сұхбат сайттың кілтімен — өз кілтіңсіз. Күніне 30 жауап.', 'ИИ-беседа с историческими личностями на ключе сайта — без своего ключа. 30 ответов в день.', 'AI talks with historical figures on the site key — no key of your own. 30 answers a day.')} <a class="text-link" href="#ask/abai">${pick('Сұхбатқа өту', 'К беседе', 'Go to the talk')}</a></li>
            <li>${pick('ҰБТ-ға жеке жоспар: күн сайын бір кезеңнің сабағы, сұрақтары мен даталары; апта сайын әлсіз кезеңдерге қарай жаңарады.', 'Личный план к ЕНТ: каждый день урок, вопросы и даты одного периода; каждую неделю перестраивается под слабые периоды.', 'A personal UNT plan: each day a lesson, questions and dates of one period; rebuilt every week around the weak periods.')} <a class="text-link" href="#ent-plan">${pick('Жоспарға өту', 'К плану', 'Open the plan')}</a></li>
            <li>${pick('Аяқталған деңгейлерге нөмірлі сертификат: басып шығаруға болады, мұғалім нөмірі бойынша тексереді.', 'Сертификаты с номером за пройденные уровни: можно распечатать, учитель проверит по номеру.', 'Numbered certificates for completed levels: print them; a teacher checks them by number.')} <a class="text-link" href="#certs">${pick('Сертификаттар', 'Сертификаты', 'Certificates')}</a></li>
            <li>${pick('Мәзірде «Плюс» белгісі', 'Значок «Плюс» в меню', 'A «Plus» badge in the menu')}</li></ul>
</article>
          <div class="plus-side">${statusHtml(data)}</div></div>
        <p class="plus-note">${pick('Өз Gemini кілтіңмен ЖИ-сұхбат бұрынғыдай тегін. Мектептер мен оқу орталықтарына — «Тарифтер» бетіндегі өтінім.', 'ИИ-беседа со своим ключом Gemini по-прежнему бесплатна. Для школ и учебных центров — заявка на странице «Тарифы».', 'AI talks with your own Gemini key stay free. Schools and tutoring centres apply on the Plans page.')}</p></div>`;
    };
    async function load() {
      try {
        const r = await fetch('/api/plus', {cache: 'no-store', credentials: 'same-origin'});
        data = r.ok ? await r.json() : {error: true};
      } catch { data = {error: true}; }
      draw();
    }
    const onAuth = () => load();
    addEventListener('sana:authchange', onAuth);
    draw(); load();
    return {title, dispose: () => { alive = false; removeEventListener('sana:authchange', onAuth); }};
  }
  P.register('plus', {nav: 'pricing', render});
})();

'use strict';

/* «Кейіпкерім» — the student's own hero: boy or girl, skin tone, name and national clothes bought with Sana-coins.
   The chosen look is kept in state.look.hero; what is shown is always normalized, so an item not bought shows as the
   starter one while the choice itself is kept (it comes back once the wallet has loaded). Clothes are looks only. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const lang = () => window.SANA_I18N?.lang || 'kk';
  const tx = o => o[lang()] || o.kk;
  const SLOT_NAMES = {head: ['Бас киім', 'Головной убор', 'Headwear'], body: ['Сырт киім', 'Верхняя одежда', 'Outer clothes'],
    feet: ['Аяқ киім', 'Обувь', 'Footwear'], extra: ['Әшекей не жарақ', 'Украшение или оружие', 'Ornament or weapon']};
  const SKIN_NAMES = [['Ашық', 'Светлая', 'Light'], ['Бидай өңді', 'Смуглая', 'Wheat'], ['Қараторы', 'Тёмная', 'Dark']];

  function render(id, ctx) {
    const H = window.SANA_HERO_CORE;
    if (!H) return;
    const {state, save, ic, crumbs} = ctx;
    const main = document.getElementById('main');
    const title = pick('Кейіпкерім', 'Мой герой', 'My hero');
    const lessons = window.TARIH_COURSE?.lessonLocation;
    let chosen = '', busy = false, status = '';

    const wallet = () => window.SANA_COINS?.view() || {balance: 0, owned: []};
    const owned = () => new Set(wallet().owned || []);
    const mine = (item, have) => item.starter || have.has(item.id);
    /* the stored hero, with its choices kept even where the wallet does not show them yet */
    function stored() {
      const raw = state.look?.hero;
      const h = H.normalize(raw, H.ITEMS.map(i => i.id));
      return {...h, outfit: {...h.outfit}};
    }
    function keep(hero) {
      state.look = {...(state.look || {}), hero};
      save();
      window.SANA_SHOP?.applyLook(state);
    }
    function setSex(sex) {
      const h = stored(), before = H.starter(h.sex), after = H.starter(sex);
      for (const s of H.SLOTS) if (h.outfit[s] === before[s]) h.outfit[s] = after[s];
      keep({...h, sex});
    }
    function wear(itemId) {
      const item = H.item(itemId), h = stored();
      const worn = H.normalize(state.look?.hero, owned()).outfit[item.slot];
      h.outfit[item.slot] = item.slot === 'extra' && worn === itemId ? '' : itemId; /* an ornament comes off on a second tap */
      keep(h);
    }

    function infoHtml(have, balance) {
      const item = H.item(chosen);
      if (!item) return `<p class="hero-hint">${pick('Затты бассаң, оның сипаттамасы осында ашылады.', 'Нажми на вещь — здесь появится её описание.', 'Tap an item to read about it here.')}</p>`;
      const link = item.lesson && lessons?.has(item.lesson)
        ? `<a class="text-link" href="#lesson/${item.lesson}">${ic('book')} ${pick('Сабақта толығырақ', 'Подробнее в уроке', 'More in the lesson')}</a>` : '';
      let foot = '';
      if (!mine(item, have)) {
        const short = balance < item.price;
        foot = `<div class="hero-buy-row"><button type="button" class="btn hero-buy" ${short || busy ? 'disabled' : ''}>${pick('Сатып алу', 'Купить', 'Buy')} · ${item.price}</button>
          ${short ? `<span class="hero-short">${pick('Монета жетпейді', 'Не хватает монет', 'Not enough coins')}: ${balance} / ${item.price}</span>` : ''}</div>`;
      }
      return `<h3>${esc(tx(item.name))}</h3><p>${esc(tx(item.text))}</p>${link}${foot}`;
    }

    function draw() {
      const v = wallet(), have = owned(), raw = stored(), shown = H.normalize(state.look?.hero, have);
      const focus = document.activeElement?.id;
      /* the note about the chosen item sits right under its row, so it is in sight on a phone too */
      const info = `<div class="hero-info" aria-live="polite">${infoHtml(have, v.balance)}</div>`;
      main.innerHTML = `<div class="shell inner hero-page" data-i18n-skip>${crumbs([[pick('Дүкен', 'Магазин', 'Shop'), '#shop'], [title]])}
        <header class="shop-head"><div><div class="eyebrow">${ic('people')} ${pick('Сана-коин', 'Сана-коины', 'Sana-coins')}</div><h1 class="page-title">${title}</h1>
          <p>${pick('Өз кейіпкеріңді жаса да, оны ұлттық киіммен киіндір. Киімді монетаға аласың — бұл тек безендіру, білім әрқашан тегін.',
            'Создай своего героя и одень его в национальную одежду. Одежда покупается за монеты — это только оформление, знания всегда бесплатны.',
            'Make your own hero and dress it in national clothes. Clothes cost coins — they are looks only; knowledge is always free.')}</p></div>
          <div class="shop-wallet"><strong>${v.balance}</strong><span>${pick('Сана-коин', 'Сана-коинов', 'Sana-coins')}</span></div></header>
        <div class="hero-layout">
          <div class="hero-figure-card">${H.figureSvg(shown)}<b class="hero-name-show">${esc(shown.name)}</b>
            <a class="btn hero-walk" href="#worlds">${ic('compass')} ${pick('3D қалада серуендеу', 'Гулять по 3D-городу', 'Walk a 3D city')}</a></div>
          <div class="hero-panel">
            <label class="hero-field"><span>${pick('Есімі', 'Имя', 'Name')}</span><input id="hero-name" maxlength="${H.NAME_MAX}" autocomplete="off" value="${esc(raw.name)}" placeholder="${pick('Мысалы, Айым', 'Например, Айым', 'For example, Aiym')}"></label>
            <div class="hero-choice" role="group" aria-label="${pick('Кейіпкер', 'Герой', 'Hero')}">${[['boy', 'Ұл', 'Мальчик', 'Boy'], ['girl', 'Қыз', 'Девочка', 'Girl']].map(([s, ...t]) =>
              `<button type="button" class="outline-btn" data-sex="${s}" aria-pressed="${shown.sex === s}">${pick(...t)}</button>`).join('')}</div>
            <div class="hero-choice" role="group" aria-label="${pick('Тері түсі', 'Цвет кожи', 'Skin tone')}">${H.SKINS.map((c, i) =>
              `<button type="button" class="hero-skin" data-skin="${i}" aria-pressed="${shown.skin === i}" title="${pick(...SKIN_NAMES[i])}" aria-label="${pick(...SKIN_NAMES[i])}" style="--skin:${c}"></button>`).join('')}</div>
            ${H.item(chosen) ? '' : info}
            ${H.SLOTS.map(slot => `<section class="hero-slot" data-slot="${slot}"><h3>${pick(...SLOT_NAMES[slot])}</h3><div class="hero-items">${H.ITEMS.filter(i => i.slot === slot).map(item => {
              const has = mine(item, have), on = shown.outfit[slot] === item.id;
              return `<button type="button" class="hero-item ${has ? '' : 'is-locked'} ${chosen === item.id ? 'is-open' : ''}" data-item="${item.id}" aria-pressed="${on}">${H.itemSvg(item.id)}
                <span>${esc(tx(item.name))}</span><small>${has ? (item.starter ? pick('Тегін', 'Бесплатно', 'Free') : pick('Сенде бар', 'Есть', 'Owned')) : `${item.price} ${ic('diamond')}`}</small></button>`;
            }).join('')}</div>${H.item(chosen)?.slot === slot ? info : ''}</section>`).join('')}
            <p class="hero-status" role="status">${esc(status)}</p>
          </div></div></div>`;
      const name = main.querySelector('#hero-name');
      /* no redraw here: a redraw on blur would swallow the tap that caused it */
      const show = main.querySelector('.hero-name-show');
      name.oninput = () => { show.textContent = H.normalize({name: name.value}).name; };
      name.onchange = () => keep({...stored(), name: name.value});
      if (focus === 'hero-name') name.focus();
      main.querySelectorAll('[data-sex]').forEach(b => b.onclick = () => { setSex(b.dataset.sex); draw(); });
      main.querySelectorAll('[data-skin]').forEach(b => b.onclick = () => { keep({...stored(), skin: Number(b.dataset.skin)}); draw(); });
      main.querySelectorAll('.hero-item').forEach(b => b.onclick = () => {
        const item = H.item(b.dataset.item);
        chosen = item.id; status = '';
        if (mine(item, owned())) wear(item.id);
        draw();
      });
      main.querySelector('.hero-buy')?.addEventListener('click', buy);
    }
    async function buy() {
      const item = H.item(chosen);
      if (!item || busy) return;
      busy = true; draw();
      const r = await window.SANA_COINS.buy(item.id);
      busy = false;
      const name = tx(item.name);
      if (r.ok) { status = pick(`«${name}» сенікі! Кейіпкерің киіп алды.`, `«${name}» теперь твой! Герой уже надел.`, `“${name}” is yours! Your hero has put it on.`); wear(item.id); }
      else status = r.error === 'not_enough' ? pick('Монета жетпейді.', 'Не хватает монет.', 'Not enough coins.')
        : pick('Қазір сатып алу мүмкін болмады. Кейінірек қайтала.', 'Сейчас купить не получилось. Попробуй позже.', 'Could not buy right now. Try again later.');
      draw();
    }
    const onChange = () => draw();
    addEventListener('sana:coinschange', onChange);
    draw();
    return {title, dispose: () => removeEventListener('sana:coinschange', onChange)};
  }

  P.register('hero', {nav: 'collection', render});
})();

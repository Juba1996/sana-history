'use strict';

/* «Дүкен» — the Sana-coin shop. It replaces the workshop: the horse (pet) lives here now, next to the things
   bought for it. Coins buy looks only — cards for the collection, pet items, profile frames and titles. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const lang = () => window.SANA_I18N?.lang || 'kk';
  const nameOf = item => item.name[lang()] || item.name.kk;
  const catalog = () => window.SANA_SHOP_CATALOG || [];

  const SHELVES = [
    ['card', ['Тұлға карталары', 'Карточки личностей', 'Figure cards'], ['Сабақпен ашылмайтын сирек карталар.', 'Редкие карточки, которые не открываются уроками.', 'Rare cards that lessons do not unlock.']],
    ['wear', ['Киім', 'Одежда героя', 'Hero clothes'], ['Кейіпкеріңе ұлттық киім. Әр заттың өз тарихы бар.', 'Национальная одежда для твоего героя. У каждой вещи своя история.', 'National clothes for your hero. Every item has its own story.']],
    ['pet', ['Жылқыға', 'Для коня', 'For your horse'], ['Сатып алған бұйымдар жылқыңда көрінеді.', 'Купленные вещи видны на коне.', 'Bought items show on your horse.']],
    ['frame', ['Белгі жиегі', 'Рамки значка', 'Badge frames'], ['Жоғарғы мәзірдегі белгіңе жиек.', 'Рамка для значка в шапке сайта.', 'A frame for the badge in the header.']],
    ['title', ['Атақтар', 'Титулы', 'Titles'], ['Атыңның астында көрінеді.', 'Показывается под именем.', 'Shown under your name.']],
  ];
  /* Simple drawings until the real art comes with the new design. */
  const ART = {
    'pet-tumar': '<path d="M12 3 7 12l5 9 5-9z"/><path d="M12 7v10M9.5 12h5"/>',
    'pet-zhabu': '<path d="M3 8c3-2 15-2 18 0l-2 9c-4 2-10 2-14 0z"/><path d="M6 11h12M8 14h8"/>',
    'pet-kora': '<path d="M3 11 12 4l9 7v9H3z"/><path d="M9 20v-6h6v6"/>',
    'pet-er': '<path d="M4 12c2-4 14-4 16 0-2 3-14 3-16 0z"/><path d="M8 12v6M16 12v6M12 8V5"/>',
  };
  const svg = body => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const owned = () => new Set(window.SANA_COINS?.view().owned || []);

  function cardHtml(item, ctx) {
    const person = window.TARIH_ATLAS?.byId.get(item.person);
    return `<article class="shop-item shop-${item.kind === 'wear' ? 'clothes' : item.kind}" data-item="${item.id}"><div class="shop-art">${item.kind === 'card' && person ? window.TARIH_ATLAS.imageOrSeal(person, ctx) :
      item.kind === 'pet' ? svg(ART[item.id] || '') : item.kind === 'wear' ? window.SANA_HERO_CORE?.itemSvg(item.id) || '' : item.kind === 'frame' ? `<span class="shop-frame-demo ${item.id}"></span>` : `<span class="shop-title-demo">${esc(nameOf(item))}</span>`}</div>
      <div class="shop-body"><h3>${esc(nameOf(item))}</h3>${person ? `<p>${esc(window.SANA_I18N?.ui(person.role) || person.role || '')}</p>` : ''}</div></article>`;
  }
  /* The items bought for the horse, drawn over its picture. */
  function petOverlay(have) {
    const items = catalog().filter(i => i.kind === 'pet' && have.has(i.id));
    return items.length ? `<span class="shop-wear-row">${items.map(i => `<span class="shop-wear" data-wear="${i.id}" title="${esc(nameOf(i))}">${svg(ART[i.id] || '')}</span>`).join('')}</span>` : '';
  }
  function wearPet(root) {
    const art = root.querySelector('.rw-pet-art');
    if (!art) return;
    art.querySelector('.shop-wear-row')?.remove();
    art.insertAdjacentHTML('beforeend', petOverlay(owned()));
  }
  /* rewards.js (an original file) counts the horse's growth in experience points, ten for a lesson: say it in lessons */
  function petLessons(root) {
    const old = root.querySelector('.rw-pet-xp:not([data-i18n-skip])'), goal = root.querySelector('.rw-pet-goal'), bar = goal?.querySelector('progress');
    if (!old) return;
    const set = (el, text) => { el.setAttribute('data-i18n-skip', ''); el.textContent = text; };
    const lessons = parseInt(old.textContent.trim(), 10) / 10;
    old.setAttribute('data-i18n-skip', '');
    old.lastChild.textContent = ' ' + pick(`Өтілген сабақ: ${lessons}`, `Пройдено уроков: ${lessons}`, `Lessons done: ${lessons}`);
    if (bar) {
      const left = bar.max / 10 - lessons;
      goal.setAttribute('data-i18n-skip', '');
      goal.innerHTML = `<span>${pick(`Келесі кезеңге дейін қалған сабақ: ${left}`, `До следующего этапа осталось уроков: ${left}`, `Lessons left until the next stage: ${left}`)}</span><progress max="${bar.max / 10}" value="${lessons}" aria-hidden="true"></progress>`;
    } else set(root.querySelector('.rw-pet-info > p:not(.rw-pet-response)'), pick('Тайың құнан болды. Маңдайындағы ақ жұлдызына қарашы.', 'Твой стригунок стал кунаном. Посмотри на белую звёздочку у него на лбу.', 'Your yearling is now a kunan. Look at the white star on its forehead.'));
  }
  /* Header badge frame and title, from state.look; only what the student owns is shown. */
  function applyLook(state) {
    const have = owned(), look = state?.look || {};
    const emblem = document.querySelector('.user-emblem');
    if (emblem) {
      emblem.classList.forEach(c => c.startsWith('frame-') && emblem.classList.remove(c));
      if (look.frame && have.has(look.frame)) emblem.classList.add(look.frame);
    }
    document.querySelector('.user-title')?.remove();
    const H = window.SANA_HERO_CORE;
    if (emblem && !emblem.classList.contains('has-hero')) emblem.dataset.plain = emblem.innerHTML;
    if (emblem && H && look.hero && typeof look.hero === 'object') {
      emblem.classList.add('has-hero');
      emblem.innerHTML = H.bustSvg(H.normalize(look.hero, have));
    } else if (emblem?.classList.contains('has-hero')) {
      emblem.classList.remove('has-hero');
      emblem.innerHTML = emblem.dataset.plain || '';
    }
    const item = look.title && have.has(look.title) && catalog().find(i => i.id === look.title);
    if (item) document.querySelector('.user-name')?.insertAdjacentHTML('beforeend', `<em class="user-title">${esc(nameOf(item))}</em>`);
  }

  function render(id, ctx) {
    const {state, save, ic, crumbs} = ctx;
    const main = document.getElementById('main');
    const title = pick('Дүкен', 'Магазин', 'Shop');
    main.innerHTML = `<div class="shell inner shop-page"><div data-i18n-skip>${crumbs([[title]])}</div>
      <header class="shop-head" data-i18n-skip><div><div class="eyebrow">${ic('diamond')} ${pick('Сана-коин', 'Сана-коины', 'Sana-coins')}</div><h1 class="page-title">${title}</h1>
        <p>${pick('Монеталар сабақ, сынақ пен ойын үшін беріледі. Оларға тек безендіру алуға болады — білім әрқашан тегін.',
          'Монеты даются за уроки, тесты и игры. На них покупается только оформление — знания всегда бесплатны.',
          'Coins come from lessons, tests and games. They buy looks only — knowledge is always free.')}</p></div>
        <div class="shop-wallet" id="shop-wallet"></div></header>
      <section class="shop-pet" id="shop-pet"></section>
      <p class="shop-status" data-i18n-skip role="status" aria-live="polite"></p>
      <div id="shop-shelves" data-i18n-skip></div></div>`;
    const petRoot = main.querySelector('#shop-pet');
    const disposePet = window.renderRewards ? window.renderRewards(petRoot, state, save, 'workshop', 'pet', ctx) || (() => {}) : () => {};
    petRoot.querySelectorAll('.rw-heading, [role="tablist"]').forEach(n => n.remove());
    petLessons(petRoot);
    const watch = new MutationObserver(() => { petLessons(petRoot); if (petRoot.querySelector('.rw-pet-art') && !petRoot.querySelector('.rw-pet-art .shop-wear-row') && owned().size) wearPet(petRoot); });
    watch.observe(petRoot, {childList: true, subtree: true});
    const status = main.querySelector('.shop-status');
    let busy = new Set();

    function draw() {
      const v = window.SANA_COINS?.view() || {balance: 0, today: {earned: 0, cap: 100}, owned: []};
      const have = new Set(v.owned), look = state.look || {};
      main.querySelector('#shop-wallet').innerHTML = `<strong id="shop-balance">${v.balance}</strong><span>${pick('Сана-коин', 'Сана-коинов', 'Sana-coins')}</span>
        <small>${pick('Бүгін', 'Сегодня', 'Today')}: ${v.today?.earned || 0} / ${v.today?.cap || 100}</small>`;
      main.querySelector('#shop-shelves').innerHTML = SHELVES.map(([kind, name, lead]) => `<section class="shop-shelf" data-kind="${kind}">
        <h2>${esc(pick(...name))}</h2><p>${esc(pick(...lead))}${kind === 'wear' ? ` <a class="text-link" href="#hero">${pick('Кейіпкерім', 'Мой герой', 'My hero')} →</a>` : ''}</p><div class="shop-grid">${catalog().filter(i => i.kind === kind).map(item => {
          const mine = have.has(item.id);
          const wearable = mine && (kind === 'frame' || kind === 'title');
          const chosen = wearable && look[kind] === item.id;
          const dress = mine && kind === 'wear' ? `<a class="outline-btn shop-choose" href="#hero">${pick('Кию', 'Надеть', 'Wear')}</a>` : '';
          const action = mine
            ? `<span class="shop-owned">${ic('check')} ${pick('Сенде бар', 'Уже есть', 'Owned')}</span>${dress}${wearable ? `<button type="button" class="outline-btn shop-choose" data-wear-choose="${item.id}" aria-pressed="${chosen}">${chosen ? pick('Таңдалды', 'Выбрано', 'Chosen') : pick('Таңдау', 'Выбрать', 'Choose')}</button>` : ''}`
            : `<button type="button" class="btn shop-buy" data-buy="${item.id}" ${v.balance < item.price || busy.has(item.id) ? 'disabled' : ''}>${pick('Сатып алу', 'Купить', 'Buy')} · ${item.price}</button>`;
          return cardHtml(item, ctx).replace('</div></article>', `</div><div class="shop-foot"><span class="shop-price">${item.price} ${pick('Сана-коин', 'Сана-коинов', 'Sana-coins')}</span>${action}</div></article>`);
        }).join('')}</div></section>`).join('');
      main.querySelectorAll('[data-buy]').forEach(b => b.onclick = async () => {
        const item = b.dataset.buy;
        if (busy.has(item)) return;
        busy.add(item); b.disabled = true;
        const r = await window.SANA_COINS.buy(item);
        busy.delete(item);
        const name = nameOf(catalog().find(i => i.id === item));
        status.textContent = r.ok ? pick(`«${name}» сенікі!`, `«${name}» теперь твой!`, `“${name}” is yours!`)
          : r.error === 'not_enough' ? pick('Монета жетпейді.', 'Не хватает монет.', 'Not enough coins.')
          : pick('Қазір сатып алу мүмкін болмады. Кейінірек қайтала.', 'Сейчас купить не получилось. Попробуй позже.', 'Could not buy right now. Try again later.');
        draw(); wearPet(petRoot); applyLook(state);
      });
      main.querySelectorAll('[data-wear-choose]').forEach(b => b.onclick = () => {
        const item = catalog().find(i => i.id === b.dataset.wearChoose);
        state.look = {...(state.look || {})};
        state.look[item.kind] = state.look[item.kind] === item.id ? '' : item.id;
        save(); draw(); applyLook(state);
      });
    }
    const onChange = () => { draw(); wearPet(petRoot); };
    addEventListener('sana:coinschange', onChange);
    draw(); wearPet(petRoot);
    return {title, dispose: () => { removeEventListener('sana:coinschange', onChange); watch.disconnect(); disposePet(); }};
  }

  P.register('shop', {nav: 'collection', render});
  window.SANA_SHOP = {cardHtml, petOverlay, applyLook};
})();

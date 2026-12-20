'use strict';
/* The student's own hero: who it is, what it wears, how it is drawn. One file for the site, the shop, the tests and the
   3D cities, with no page or network in it. Clothes are looks only: an item that was not bought is never shown —
   normalize() puts the free starter item in its place. The drawings of the sold clothes follow the «Ұлттық киім» game. */
(() => {
  const n = (kk, ru, en) => ({kk, ru, en});
  const SLOTS = Object.freeze(['head', 'body', 'feet', 'extra']);
  const SKINS = Object.freeze(['#f1c9a5', '#d5a27a', '#a86f4c']);
  const SEXES = Object.freeze(['boy', 'girl']);
  const NAME_MAX = 20;
  const MODEL_KEYS = Object.freeze(['kalpak', 'takiya', 'saukele', 'helmet', 'tymak', 'borik', 'robe', 'dress', 'kamzol', 'armor',
    'boots', 'tallboots', 'heels', 'bow', 'sholpy', 'belt']);

  /* paints: fill, stroke and extra attributes, written into the drawings so they need no stylesheet */
  const PAINT = {
    gold: 'fill="#c8963e" stroke="#ffe2ad"', gem: 'fill="#d94d55" stroke="#ffe2ad"', line: 'fill="none" stroke="#ffe2ad"',
    'gold-line': 'fill="none" stroke="#e6b767" stroke-width="3"', steel: 'fill="#7d8b92" stroke="#d7e0e3"', fur: 'fill="#8a6a48" stroke="#e5cfa5"',
    red: 'fill="#9e2f37" stroke="#f2b8a8"', mail: 'fill="#6b777c" stroke="#d7e0e3" stroke-dasharray="3 2"', blue: 'fill="#2e4f73" stroke="#a9c6e8"',
    leather: 'fill="#6a4429" stroke="#d9b48a"', 'leather-line': 'fill="none" stroke="#d9b48a" stroke-width="3"', silver: 'fill="#c9d1d6" stroke="#fff"',
    'sleeve-red': 'fill="none" stroke="#9e2f37" stroke-width="9" stroke-linecap="round"',
    'sleeve-mail': 'fill="none" stroke="#6b777c" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 1.4"',
    'sleeve-brown': 'fill="none" stroke="#7a5a3a" stroke-width="9" stroke-linecap="round"',
    'sleeve-green': 'fill="none" stroke="#2f6b55" stroke-width="9" stroke-linecap="round"',
    'sleeve-blue': 'fill="none" stroke="#2e4f73" stroke-width="9" stroke-linecap="round"',
    felt: 'fill="#f1ece0" stroke="#b9ad94"', dark: 'fill="#2a2522" stroke="#6d625a"', brown: 'fill="#7a5a3a" stroke="#d8bf98"',
    green: 'fill="#2f6b55" stroke="#bfe0cf"', 'dark-line': 'fill="none" stroke="#6d625a"'
  };
  const paint = svg => svg.replace(/class="c-([\w-]+)"/g, (m, k) => PAINT[k] || m);

  const ITEMS = [
    /* free starter clothes */
    {id: 'start-kalpak', slot: 'head', starter: true, name: n('Ақ қалпақ', 'Белый калпак', 'White kalpak'),
      text: n('Киізден басылған ақ бас киім. Жазда күннен, көктемде желден қорғайды.', 'Белая шапка из войлока. Летом защищает от солнца, весной — от ветра.', 'A white felt hat. It shields from the sun in summer and from the wind in spring.'),
      lesson: null, model: {key: 'kalpak', color: 0xf1ece0, trim: 0x2a2522},
      svg: '<path class="c-felt" d="M80 60 88 30q12-7 24 0l8 30z"/><path class="c-dark" d="M79 60q21-9 42 0l-2-8q-19-7-38 0z"/>'},
    {id: 'start-takiya', slot: 'head', starter: true, name: n('Тақия', 'Тюбетейка', 'Takiya cap'),
      text: n('Төбеге киетін жеңіл, кестелі кішкене бас киім.', 'Лёгкая маленькая шапочка с вышивкой.', 'A light little cap with embroidery.'),
      lesson: null, model: {key: 'takiya', color: 0x9e2f37, trim: 0xc8963e},
      svg: '<path class="c-red" d="M83 58q17-20 34 0z"/><path class="c-line" d="M88 54q12-8 24 0M100 44v10"/>'},
    {id: 'start-shapan', slot: 'body', starter: true, name: n('Қарапайым шапан', 'Простой чапан', 'Plain shapan'),
      text: n('Күнделікті киетін жеңіл сырт киім.', 'Лёгкая верхняя одежда на каждый день.', 'A light everyday robe.'),
      lesson: null, model: {key: 'robe', color: 0x7a5a3a},
      svg: '<path class="c-sleeve-brown" d="M80 110 65 174M120 110l15 64"/><path class="c-brown" d="M76 104h48l10 118H66z"/><path class="c-dark-line" d="M100 106v116M88 106l12 26 12-26"/>'},
    {id: 'start-koilek', slot: 'body', starter: true, name: n('Ұзын көйлек', 'Длинное платье', 'Long dress'),
      text: n('Етегі кең, ұзын көйлек. Қыздар оны күнделікті де, мерекеде де киген.', 'Длинное платье с широким подолом. Девушки носили его и в будни, и в праздник.', 'A long dress with a wide hem, worn on ordinary days and holidays.'),
      lesson: null, model: {key: 'dress', color: 0x2f6b55},
      svg: '<path class="c-sleeve-green" d="M80 110 65 174M120 110l15 64"/><path class="c-green" d="M80 104q20-6 40 0l20 180H60z"/><path class="c-line" d="M92 104q8 10 16 0M64 270h72"/>'},
    {id: 'start-etik', slot: 'feet', starter: true, name: n('Етік', 'Сапожки', 'Boots'),
      text: n('Былғарыдан тігілген қысқа етік.', 'Короткие сапожки из кожи.', 'Short leather boots.'),
      lesson: null, model: {key: 'boots', color: 0x3a2618},
      svg: '<path class="c-dark" d="M82 278h15v16l5 6H78l4-6zM103 278h15v16l5 6H99l4-6z"/>'},
    /* sold for coins */
    {id: 'wear-saukele', slot: 'head', price: 200, name: n('Сәукеле', 'Саукеле', 'Saukele'),
      text: n('Қыз ұзатылғанда киетін биік бас киім. Оны асыл тастармен, салпыншақтармен әшекейлеген.', 'Высокий головной убор невесты. Его украшали камнями и подвесками.', 'The tall headdress of a bride, decorated with stones and pendants.'),
      lesson: 'saukele', model: {key: 'saukele', color: 0xc8963e, trim: 0xd94d55},
      svg: '<path class="c-gold" d="M86 52 100 6l14 46z"/><path class="c-line" d="M90 40h20M93 28h14M96 17h8"/><circle class="c-gem" cx="100" cy="46" r="3"/><path class="c-line" d="M86 52 80 112M114 52l6 60"/><circle class="c-gem" cx="80" cy="114" r="2.5"/><circle class="c-gem" cx="120" cy="114" r="2.5"/>'},
    {id: 'wear-dulyga', slot: 'head', price: 150, name: n('Дулыға', 'Шлем', 'Helmet'),
      text: n('Жауынгердің басын соғыста қорғаған металл бас киім.', 'Металлический головной убор, защищавший голову воина в бою.', 'A metal helmet that protected a warrior in battle.'),
      lesson: null, model: {key: 'helmet', color: 0x7d8b92},
      svg: '<path class="c-steel" d="M77 62c0-18 10-28 23-28s23 10 23 28z"/><path class="c-line" d="M100 34V18"/><path class="c-steel" d="M77 62c-2 12 0 22 6 28l5-2c-3-8-4-16-3-26zM123 62c2 12 0 22-6 28l-5-2c3-8 4-16 3-26z"/><path class="c-line" d="M100 62v12"/>'},
    {id: 'wear-tymak', slot: 'head', price: 100, name: n('Тымақ', 'Тымак', 'Tymak'),
      text: n('Аң терісінен тігілген жылы қысқы бас киім. Құлақшыны құлақ пен желкені суықтан қорғайды.', 'Тёплая зимняя шапка из меха. Длинные уши закрывают уши и шею от холода.', 'A warm fur winter hat; its flaps keep the ears and neck from the cold.'),
      lesson: null, model: {key: 'tymak', color: 0x8a6a48},
      svg: '<path class="c-fur" d="M76 60c0-16 10-26 24-26s24 10 24 26z"/><path class="c-fur" d="M76 58c-6 10-6 24 0 32l8-2V60zM124 58c6 10 6 24 0 32l-8-2V60z"/><path class="c-line" d="M82 46c10-6 26-6 36 0"/>'},
    {id: 'wear-borik', slot: 'head', price: 80, name: n('Бөрік', 'Борик', 'Borik'),
      text: n('Шеті аң терісімен көмкерілген, төбесі матадан тігілген жылы бас киім.', 'Тёплая шапка: верх из ткани, край отделан мехом.', 'A warm hat with a cloth top and a fur band.'),
      lesson: null, model: {key: 'borik', color: 0x9e2f37, trim: 0x8a6a48},
      svg: '<path class="c-red" d="M84 52q16-26 32 0z"/><path class="c-fur" d="M79 60q21-12 42 0v-9q-21-10-42 0z"/><circle class="c-gold" cx="100" cy="34" r="3"/>'},
    {id: 'wear-sauyt', slot: 'body', price: 200, name: n('Сауыт', 'Кольчуга', 'Mail armour'),
      text: n('Жауынгердің денесін қорғаған киім. Темір шығыршықтардан не тақташалардан жасалған.', 'Защита тела воина из железных колец или пластин.', 'Body armour of iron rings or plates worn by warriors.'),
      lesson: null, model: {key: 'armor', color: 0x6b777c},
      svg: '<path class="c-sleeve-mail" d="M79 110 71 142M121 110l8 32"/><path class="c-mail" d="M76 104q24-7 48 0l8 106H68z"/><path class="c-line" d="M72 150h56M70 180h60"/>'},
    {id: 'wear-kamzol', slot: 'body', price: 150, name: n('Камзол', 'Камзол', 'Kamzol'),
      text: n('Ұзын көйлектің сыртынан киетін жеңсіз, қонымды киім. Мерекелік камзолды кестемен әшекейлеген.', 'Приталенная безрукавка поверх длинного платья; праздничную украшали вышивкой.', 'A fitted sleeveless vest worn over a long dress, embroidered for holidays.'),
      lesson: null, model: {key: 'kamzol', color: 0x9e2f37, trim: 0xc8963e},
      svg: '<path class="c-sleeve-red" d="M80 110 65 174M120 110l15 64"/><path class="c-red" d="M80 104q20-6 40 0l24 186H56z"/><path class="c-gold" d="M80 104h40l4 64H76z"/><path class="c-line" d="M100 106v60M92 120h-6M92 136h-6M108 120h6M108 136h6"/>'},
    {id: 'wear-shapan', slot: 'body', price: 120, name: n('Барқыт шапан', 'Бархатный чапан', 'Velvet shapan'),
      text: n('Барқыттан тігілген, жиегі алтын жіппен әшекейленген шапан. Сыйлы қонақтың иығына шапан жабу — құрмет белгісі.', 'Чапан из бархата с золотой каймой. Накинуть чапан на плечи гостя — знак уважения.', 'A velvet robe with gold trim; placing a shapan on a guest’s shoulders is a sign of respect.'),
      lesson: 'rider', model: {key: 'robe', color: 0x2e4f73, trim: 0xe6b767},
      svg: '<path class="c-blue" d="M74 104h52l14 140H60z"/><path class="c-blue" d="M74 106 54 176l12 4 14-52M126 106l20 70-12 4-14-52"/><path class="c-line" d="M100 106v138M86 106l14 30 14-30"/><path class="c-gold-line" d="M60 244h80"/>'},
    {id: 'wear-heels', slot: 'feet', price: 80, name: n('Өкшелі етік', 'Сапожки на каблуке', 'Heeled boots'),
      text: n('Әйелдердің мерекелік етігі. Ұзын көйлектің етегінен көбіне тек ұшы көрінеді.', 'Праздничные женские сапожки; из-под длинного платья виден только носок.', 'Festive women’s boots; usually only the toe shows under a long dress.'),
      lesson: null, model: {key: 'heels', color: 0x9e2f37, trim: 0xc8963e},
      svg: '<path class="c-red" d="M78 284h18l4 14H74zM104 284h18l4 14h-26z"/><path class="c-gold" d="M76 298h6v8h-6zM118 298h6v8h-6z"/>'},
    {id: 'wear-boots', slot: 'feet', price: 60, name: n('Қонышты етік', 'Высокие сапоги', 'Tall boots'),
      text: n('Былғарыдан тігілген биік қонышты етік. Ат үстінде жүруге ыңғайлы.', 'Кожаные сапоги с высоким голенищем, удобные для верховой езды.', 'Tall leather riding boots.'),
      lesson: null, model: {key: 'tallboots', color: 0x6a4429},
      svg: '<path class="c-leather" d="M80 228h18v66l6 8H74l6-8zM102 228h18v66l6 8h-30l6-8z"/>'},
    {id: 'wear-bow', slot: 'extra', price: 150, name: n('Садақ пен қорамсақ', 'Лук и колчан', 'Bow and quiver'),
      text: n('Садақ пен жебе — дала жауынгерінің қаруы. Жебені қорамсаққа салып алып жүрген.', 'Лук и стрелы — оружие степного воина; стрелы носили в колчане.', 'The bow and arrows of a steppe warrior, the arrows kept in a quiver.'),
      lesson: null, model: {key: 'bow', color: 0x6a4429},
      svg: '<path class="c-leather-line" d="M136 92c22 30 22 90 0 120"/><path class="c-line" d="M136 92v120"/><path class="c-leather" d="M56 120l12-4 10 60-12 4z"/><path class="c-line" d="M60 118l-4-14M64 116l-2-14M68 115v-13"/>'},
    {id: 'wear-sholpy', slot: 'extra', price: 100, name: n('Шолпы', 'Шолпы', 'Sholpy'),
      text: n('Бұрымға тағылатын күміс әшекей. Адам қозғалғанда салпыншақтары сыңғырлайды.', 'Серебряное украшение для кос; подвески звенят при ходьбе.', 'A silver ornament for braids; its pendants chime as you move.'),
      lesson: 'silver-jewelry', model: {key: 'sholpy', color: 0xc9d1d6},
      svg: '<path class="c-line" d="M82 74c-6 20-6 44-2 66M118 74c6 20 6 44 2 66"/><circle class="c-silver" cx="80" cy="146" r="5"/><circle class="c-silver" cx="120" cy="146" r="5"/><path class="c-line" d="M76 151v8M80 151v10M84 151v8M116 151v8M120 151v10M124 151v8"/>'},
    {id: 'wear-belt', slot: 'extra', price: 60, name: n('Белбеу', 'Пояс', 'Belt'),
      text: n('Атқа мінгенде шапанның етегі желбіреп кетпес үшін белді буған.', 'Пояс, чтобы полы чапана не развевались в седле.', 'A belt that kept the robe’s skirts in place on horseback.'),
      lesson: 'rider', model: {key: 'belt', color: 0x6a4429, trim: 0xc8963e},
      svg: '<path class="c-leather" d="M68 168h64v12H68z"/><rect class="c-gold" x="94" y="166" width="12" height="16" rx="2"/><path class="c-leather" d="M118 180l4 26h-6l-4-26z"/>'}
  ].map(i => Object.freeze({price: 0, starter: false, ...i, svg: paint(i.svg), model: Object.freeze(i.model)}));
  const BY_ID = new Map(ITEMS.map(i => [i.id, i]));
  const STARTER = {
    boy: {head: 'start-kalpak', body: 'start-shapan', feet: 'start-etik', extra: ''},
    girl: {head: 'start-takiya', body: 'start-koilek', feet: 'start-etik', extra: ''}
  };
  const starter = sex => ({...(STARTER[sex] || STARTER.boy)});

  const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  function ownedSet(owned) { try { return new Set(owned || []); } catch { return new Set(); } }
  function cleanName(v) {
    if (typeof v !== 'string') return '';
    return [...v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim()].slice(0, NAME_MAX).join('').trim();
  }
  /* a hero that is safe to draw: unknown values become defaults, an item not owned becomes the starter one */
  function normalize(hero, owned) {
    const h = plain(hero) ? hero : {};
    const sex = SEXES.includes(h.sex) ? h.sex : 'boy';
    const skin = [0, 1, 2].includes(h.skin) ? h.skin : 1;
    const have = ownedSet(owned), want = plain(h.outfit) ? h.outfit : {}, base = starter(sex), outfit = {};
    for (const slot of SLOTS) {
      const id = want[slot], item = BY_ID.get(id);
      outfit[slot] = slot === 'extra' && id === '' ? '' : item && item.slot === slot && (item.starter || have.has(id)) ? id : base[slot];
    }
    return {sex, skin, name: cleanName(h.name), outfit};
  }

  function body(hero) {
    const skin = SKINS[hero.skin], line = 'stroke="rgba(0,0,0,.28)" stroke-width="1.2"';
    return `<g class="hero-base"><path d="M80 110 65 176M120 110l15 66" fill="none" stroke="#d9d0bd" stroke-width="9" stroke-linecap="round"/>
<circle cx="65" cy="180" r="5" fill="${skin}" ${line}/><circle cx="135" cy="180" r="5" fill="${skin}" ${line}/>
<path d="M82 204h15l-2 92H84zM103 204h15l-1 92h-12z" fill="#3a3f46"/><path d="M80 104q20-6 40 0l8 100H72z" fill="#e9e0cc" stroke="#b9ad94"/>
<path d="M93 86h14v18H93z" fill="${skin}"/><circle cx="100" cy="70" r="19" fill="${skin}" ${line}/>
<path d="M81 68q1-19 19-19t19 19q-7-9-19-9t-19 9z" fill="#2b1d14"/>
<circle cx="93" cy="71" r="1.8" fill="#2b1d14"/><circle cx="107" cy="71" r="1.8" fill="#2b1d14"/><path d="M95 80q5 3 10 0" fill="none" stroke="#8a4b3a" stroke-width="1.3"/></g>`;
  }
  const braids = '<path class="hero-braids" d="M83 66c-6 20-6 44-2 66M117 66c6 20 6 44 2 66" fill="none" stroke="#2b1d14" stroke-width="5" stroke-linecap="round"/>';
  /* back to front: body, boots, robe, braids, ornaments, hat */
  function layers(hero) {
    const o = hero.outfit, it = s => o[s] ? `<g class="hero-item" data-item="${o[s]}">${BY_ID.get(o[s]).svg}</g>` : '';
    return body(hero) + it('feet') + it('body') + (hero.sex === 'girl' ? braids : '') + it('extra') + it('head');
  }
  const figureSvg = hero => `<svg class="hero-figure" viewBox="0 0 200 320" role="img" aria-hidden="true">${layers(hero)}</svg>`;
  const bustSvg = hero => `<svg class="hero-bust" viewBox="58 4 84 84" aria-hidden="true">${layers(hero)}</svg>`;
  const VIEW = {head: '60 0 80 100', body: '40 90 120 210', feet: '60 196 80 112', extra: '40 60 120 160'};
  function itemSvg(id) {
    const item = BY_ID.get(id);
    if (!item) return '';
    const ghost = `<g opacity=".28">${body({skin: 1})}</g>`;
    return `<svg class="hero-item-art" viewBox="${VIEW[item.slot]}" aria-hidden="true">${ghost}${item.svg}</svg>`;
  }

  /* the 3D pages: the hero from the saved progress, dressed only in what this browser knows was bought */
  function fromStorage(storage) {
    try {
      const read = k => JSON.parse(storage.getItem(k));
      const hero = read('tarih-atlas-v1')?.look?.hero;
      if (!plain(hero)) return null;
      const account = read('sana-coins-owned');
      const owned = Array.isArray(account) ? account : (read('sana-coins-v1')?.owned || []);
      return normalize(hero, Array.isArray(owned) ? owned : []);
    } catch { return null; }
  }

  globalThis.SANA_HERO_CORE = Object.freeze({SLOTS, SKINS, SEXES, NAME_MAX, MODEL_KEYS, ITEMS: Object.freeze(ITEMS),
    item: id => BY_ID.get(id) || null, starter, normalize, figureSvg, bustSvg, itemSvg, fromStorage});
})();

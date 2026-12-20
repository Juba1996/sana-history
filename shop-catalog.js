'use strict';
/* Sana-coin shop. Add an item here and it appears in the shop; prices follow the coins design
   (cards 60/100/150 by rarity, pet items 80–200, frames 100, titles 50, clothes for the hero 60–200; hero-core.js draws them). Coins buy looks, never knowledge. */
(() => {
  const n = (kk, ru, en) => ({kk, ru, en});
  globalThis.SANA_SHOP_CATALOG = Object.freeze([
    {id: 'card-tomiris', kind: 'card', person: 'tomiris', price: 150, name: n('Томирис', 'Томирис', 'Tomyris')},
    {id: 'card-kultegin', kind: 'card', person: 'kultegin', price: 150, name: n('Күлтегін', 'Кюль-тегин', 'Kul Tigin')},
    {id: 'card-farabi', kind: 'card', person: 'farabi', price: 150, name: n('Әл-Фараби', 'Аль-Фараби', 'Al-Farabi')},
    {id: 'card-kerey', kind: 'card', person: 'kerey', price: 100, name: n('Керей хан', 'Керей-хан', 'Kerey Khan')},
    {id: 'card-zhanibek', kind: 'card', person: 'zhanibek', price: 100, name: n('Жәнібек хан', 'Жанибек-хан', 'Zhanibek Khan')},
    {id: 'card-kenesary', kind: 'card', person: 'kenesary', price: 100, name: n('Кенесары хан', 'Кенесары-хан', 'Kenesary Khan')},
    {id: 'card-tole', kind: 'card', person: 'tole', price: 60, name: n('Төле би', 'Толе би', 'Tole Bi')},
    {id: 'card-kazybek', kind: 'card', person: 'kazybek', price: 60, name: n('Қазыбек би', 'Казыбек би', 'Kazybek Bi')},
    {id: 'pet-tumar', kind: 'pet', price: 80, name: n('Тұмар', 'Тумар-оберег', 'Tumar amulet')},
    {id: 'pet-zhabu', kind: 'pet', price: 120, name: n('Ат жабу', 'Попона', 'Horse blanket')},
    {id: 'pet-kora', kind: 'pet', price: 150, name: n('Ат қора', 'Конюшня', 'Stable')},
    {id: 'pet-er', kind: 'pet', price: 200, name: n('Ер-тұрман', 'Седло с убранством', 'Saddle')},
    {id: 'frame-gold-oyu', kind: 'frame', price: 100, name: n('Алтын ою', 'Золотой орнамент', 'Golden ornament')},
    {id: 'frame-silver', kind: 'frame', price: 100, name: n('Күміс жиек', 'Серебряная рамка', 'Silver frame')},
    {id: 'frame-sky', kind: 'frame', price: 100, name: n('Көк аспан', 'Синее небо', 'Blue sky')},
    {id: 'title-shezhireshi', kind: 'title', price: 50, name: n('Шежіреші', 'Знаток родословных', 'Genealogist')},
    {id: 'title-zhyrau', kind: 'title', price: 50, name: n('Жырау', 'Жырау', 'Zhyrau bard')},
    {id: 'title-batyr', kind: 'title', price: 50, name: n('Батыр', 'Батыр', 'Batyr')},
    {id: 'title-dana', kind: 'title', price: 50, name: n('Дана', 'Мудрец', 'Sage')},
    {id: 'wear-saukele', kind: 'wear', price: 200, name: n('Сәукеле', 'Саукеле', 'Saukele')},
    {id: 'wear-dulyga', kind: 'wear', price: 150, name: n('Дулыға', 'Шлем', 'Helmet')},
    {id: 'wear-tymak', kind: 'wear', price: 100, name: n('Тымақ', 'Тымак', 'Tymak')},
    {id: 'wear-borik', kind: 'wear', price: 80, name: n('Бөрік', 'Борик', 'Borik')},
    {id: 'wear-sauyt', kind: 'wear', price: 200, name: n('Сауыт', 'Кольчуга', 'Mail armour')},
    {id: 'wear-kamzol', kind: 'wear', price: 150, name: n('Камзол', 'Камзол', 'Kamzol')},
    {id: 'wear-shapan', kind: 'wear', price: 120, name: n('Барқыт шапан', 'Бархатный чапан', 'Velvet shapan')},
    {id: 'wear-heels', kind: 'wear', price: 80, name: n('Өкшелі етік', 'Сапожки на каблуке', 'Heeled boots')},
    {id: 'wear-boots', kind: 'wear', price: 60, name: n('Қонышты етік', 'Высокие сапоги', 'Tall boots')},
    {id: 'wear-bow', kind: 'wear', price: 150, name: n('Садақ пен қорамсақ', 'Лук и колчан', 'Bow and quiver')},
    {id: 'wear-sholpy', kind: 'wear', price: 100, name: n('Шолпы', 'Шолпы', 'Sholpy')},
    {id: 'wear-belt', kind: 'wear', price: 60, name: n('Белбеу', 'Пояс', 'Belt')},
  ]);
})();

'use strict';
/* Sana-coin shop. Add an item here and it appears in the shop; prices follow the coins design
   (cards 60/100/150 by rarity, pet items 80–200, frames 100, titles 50). Coins buy looks, never knowledge. */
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
  ]);
})();

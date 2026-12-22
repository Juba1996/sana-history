'use strict';
/* Coins for the games that have no reward code of their own (battle, territory, chess, forks, practice, sound, «Тұлғаны таны»).
   A game counts when its closing screen appears while the page is open and the player has touched it: a finished game
   that is only shown again after a reload gives nothing. The amounts and the daily limit are in coin-rules.js. */
(() => {
  const END = {battle: '.ar-finish', territory: '.ar-finish', chess: '.ce-status.is-over', forks: '.forks-fact', practice: '#lab-task .earned-screen',
    sound: '.snd-finish', game: '.memory-finish:not([hidden])'};
  const pick = (...text) => window.SANA_I18N?.pick(...text) || text[0];
  let view = '', ended = true, played = false, hide = 0;

  function say(text) {
    document.querySelector('.gc-say')?.remove();
    const box = Object.assign(document.createElement('p'), {className: 'gc-say', textContent: text});
    box.setAttribute('role', 'status'); box.setAttribute('data-i18n-skip', '');
    document.body.append(box);
    clearTimeout(hide); hide = setTimeout(() => box.remove(), 4500);
  }
  async function pay(game) {
    const got = await window.SANA_COINS?.earn('game', game);
    if (!got) return;
    say(got.added ? pick(`+${got.added} Сана-коин`, `+${got.added} Сана-коинов`, `+${got.added} Sana-coins`)
      : pick('Бүгінгі ойын монеталарын жинап алдың. Ертең жалғастыр!', 'Монеты за игры на сегодня собраны. Приходи завтра!', 'You have today’s coins for games. Come back tomorrow!'));
  }
  function look() {
    const now = Boolean(document.querySelector(END[view]));
    if (now && !ended && played) { played = false; pay(view); }
    ended = now;
  }
  const watch = new MutationObserver(look);
  function enter() {
    watch.disconnect();
    view = location.hash.slice(1).split('/')[0]; played = false; ended = true;
    if (!END[view]) return;
    watch.observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class']});
    look();
  }
  for (const type of ['click', 'keydown']) document.addEventListener(type, () => { played = true; }, true);
  addEventListener('hashchange', enter);
  enter();
})();

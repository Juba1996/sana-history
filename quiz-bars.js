'use strict';
/* The snow leopard next to the questions of a lesson: it thinks along after a wrong answer and is glad about a right one. */
(() => {
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const card = (pose, word) => {
    const box = document.createElement('div');
    box.className = 'qb is-' + pose; box.setAttribute('data-i18n-skip', '');
    box.innerHTML = `<div class="qb-bars"></div><p>${word}</p>`;
    new window.SANA_BARS(box.firstChild, pose);
    return box;
  };
  function attach(root) {
    if (!root || !window.SANA_BARS) return;
    const clear = () => root.querySelectorAll('.qb').forEach(n => n.remove());
    root.addEventListener('change', clear);
    root.addEventListener('submit', () => setTimeout(() => {
      clear();
      const right = root.querySelector('#result .task-correct'), said = root.querySelector('#feedback');
      if (right) right.before(card('happy', pick('Дәл солай!', 'Точно!', 'That’s right!')));
      else if (said?.textContent.trim() && !root.querySelector('.earned-screen')) said.before(card('think', pick('Кел, бірге талдайық.', 'Давай разберём.', 'Let’s work it out.')));
    }), true);
  }
  window.SANA_QUIZ_BARS = {attach};
})();

'use strict';
/* «Тірі сурет»: every level is one painting, and a finished lesson paints its next piece, with a finger or by itself. What is painted is read
   from the finished lessons, so nothing is stored here. gallery-data.js says which picture belongs to a level. #gallery shows all of them. */
(() => {
  const C = window.TARIH_COURSE, W = 1000, H = 666;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ui = s => window.SANA_I18N?.ui ? window.SANA_I18N.ui(s) : s;
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sheet = () => Object.assign(document.createElement('canvas'), {width: W, height: H});
  const calm = () => window.SANA_BARS ? !window.SANA_BARS.isMoving : matchMedia('(prefers-reduced-motion: reduce)').matches;

  class Painting {
    /* done: which pieces are painted already */
    constructor(box, unit, done) {
      const [art, fx, fy] = window.SANA_PAINTINGS[unit.id];
      this.n = done.length; this.el = sheet(); this.el.setAttribute('role', 'img');
      this.el.setAttribute('aria-label', pick(`«${ui(unit.name)}» суреті: ${this.n} бөліктен ${done.filter(Boolean).length} дайын`, `Картина «${ui(unit.name)}»: готово частей ${done.filter(Boolean).length} из ${this.n}`, `The painting “${ui(unit.name)}”: ${done.filter(Boolean).length} of ${this.n} pieces are done`));
      box.append(this.el);
      this.mask = sheet(); this.tmp = sheet(); this.m = this.mask.getContext('2d'); this.m.lineCap = 'round';
      this.ready = Promise.all([load(`assets/sketch/${unit.id}.webp`), load(`assets/${art}.webp`)]).then(([pencil, paint]) => {
        const k = Math.max(W / paint.width, H / paint.height), w = W / k, h = H / k; // the same cut as in scripts/sketches.py
        this.pencil = pencil; this.paint = sheet(); this.paint.getContext('2d').drawImage(paint, (paint.width - w) * fx, (paint.height - h) * fy, w, h, 0, 0, W, H);
        done.forEach((on, i) => on && this.strokes(i).forEach(s => this.line(...s)));
        this.show();
      }, () => {});
    }
    /* the brush strokes of one piece, from its top to its bottom */
    strokes(i) {
      const r = rnd(97 + i * 31), x0 = i * W / this.n - 45, x1 = i === this.n - 1 ? W + 30 : (i + 1) * W / this.n, out = [];
      for (let y = -10; y < H + 20; y += 11) for (let x = x0; x < x1 - 20; x += 85) { const e = Math.min(x + 125, x1 - 10 + (r() - .5) * 70); out.push([x + (r() - .5) * 20, y + (r() - .5) * 8, Math.max(x + 12, e), y + (r() - .6) * 16, 19]); }
      return out;
    }
    line(x, y, x2, y2, w) { const m = this.m; m.lineWidth = w; m.beginPath(); m.moveTo(x, y); m.lineTo(x2, y2); m.stroke(); }
    show() {
      if (!this.paint) return;
      const c = this.el.getContext('2d'), t = this.tmp.getContext('2d');
      t.globalCompositeOperation = 'copy'; t.drawImage(this.mask, 0, 0); t.globalCompositeOperation = 'source-in'; t.drawImage(this.paint, 0, 0);
      c.drawImage(this.pencil, 0, 0, W, H); c.drawImage(this.tmp, 0, 0);
    }
    /* paints piece i by itself */
    fill(i, onDone) {
      if (this.busy) return; this.busy = true;
      const s = this.strokes(i), per = calm() ? s.length : Math.ceil(s.length / 75); let k = 0;
      const step = () => { for (let j = 0; j < per && k < s.length; j++, k++) this.line(...s[k]); this.show(); if (k < s.length) requestAnimationFrame(step); else { this.el.classList.remove('is-open'); this.el.onpointerdown = this.el.onpointermove = null; onDone?.(); } };
      this.ready.then(step);
    }
    /* lets a finger paint piece i; when half of it is covered the brush finishes the rest */
    finger(i, onDone) {
      const part = W / this.n, x0 = i * part, x1 = x0 + part, cells = new Set(), enough = .56 * (part / 50) * (H / 55); let last = null;
      this.el.classList.add('is-open');
      const at = e => { const r = this.el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
      const lim = x => Math.max(x0 - 30, Math.min(x1 - 8, x));
      const go = e => {
        if (!last || this.busy || !this.paint) return;
        const [x, y] = at(e), [a, b] = last; last = [x, y];
        if (Math.max(x, a) < x0 - 60 || Math.min(x, a) > x1 + 60) return;
        for (const [dx, dy, w] of [[0, 0, 62], [-9, -24, 24], [8, 25, 22]]) this.line(lim(a) + dx, b + dy, lim(x) + dx + .1, y + dy, w);
        for (let k = 0; k <= 6; k++) { const px = lim(a + (x - a) * k / 6), py = b + (y - b) * k / 6; for (const q of [-28, 0, 28]) cells.add(Math.floor((px - x0) / 50) + ':' + Math.floor((py + q) / 55)); }
        this.show();
        if (cells.size > enough) this.fill(i, onDone);
      };
      this.el.onpointerdown = e => { last = at(e); this.el.setPointerCapture?.(e.pointerId); go(e); };
      this.el.onpointermove = go;
      this.el.onpointerup = this.el.onpointercancel = () => { last = null; };
    }
  }

  const pieces = (unit, state) => unit.lessons.map(l => state.completed.includes(l.id));
  const whole = (unit, state) => pieces(unit, state).every(Boolean);
  const frame = (unit, state) => { const box = document.createElement('div'); box.className = 'pt-frame'; const p = new Painting(box, unit, pieces(unit, state)); return {box, p}; };

  /* the finish screen of a lesson that has just been done: paint its piece */
  function finish(win, lesson, {state}) {
    const at = C.lessonLocation.get(lesson.id), unit = at?.unit, i = unit?.lessons.findIndex(l => l.id === lesson.id), head = win?.querySelector('h3');
    if (!head || !window.SANA_PAINTINGS?.[unit.id] || win.querySelector('.pt-frame')) return;
    const box = document.createElement('div'), done = pieces(unit, state); done[i] = false;
    box.className = 'pt-finish'; box.setAttribute('data-i18n-skip', '');
    box.innerHTML = `<div class="pt-frame"></div><div class="pt-word" role="status"><b>${pick('Суреттің жаңа бөлігін боя', 'Закрась новый кусок картины', 'Paint the next piece of the picture')}</b><p>${pick('Боялған жердің жанындағы сұр суретті саусағыңмен сүрт.', 'Води пальцем по серому рисунку рядом с красками.', 'Rub the grey drawing next to the paint with your finger.')}</p><button type="button" class="pt-auto">${pick('Менің орныма боя', 'Закрасить за меня', 'Paint it for me')}</button></div>`;
    win.prepend(box);
    const p = new Painting(box.firstElementChild, unit, done), left = unit.lessons.length - pieces(unit, state).filter(Boolean).length;
    const ready = () => {
      const word = box.querySelector('.pt-word'); if (!word) return;
      word.innerHTML = `<div class="pt-bars"></div><div><b>${left ? pick('Бөлік дайын!', 'Кусок готов!', 'The piece is done!') : pick('Сурет дайын!', 'Картина готова!', 'The painting is done!')}</b><p>${left ? pick(`Сурет біткенше тағы ${left} сабақ.`, left === 1 ? 'Остался один урок, и картина твоя.' : `До готовой картины осталось уроков: ${left}.`, `${left} more lesson${left === 1 ? '' : 's'} and the painting is yours.`)
        : pick(`«${esc(ui(unit.name))}» енді галереяңда тұр.`, `«${esc(ui(unit.name))}» теперь висит в твоей галерее.`, `“${esc(ui(unit.name))}” now hangs in your gallery.`)}</p></div>`;
      if (window.SANA_BARS) new SANA_BARS(word.querySelector('.pt-bars'), 'happy');
      const on = win.querySelector('.win-actions'); if (on) box.append(on); // the way on is right under the painting now
    };
    p.finger(i, ready);
    box.querySelector('.pt-auto').onclick = () => p.fill(i, ready);
  }

  const words = (unit, state) => { const n = pieces(unit, state).filter(Boolean).length, all = unit.lessons.length;
    return `<b>${esc(ui(unit.name))}</b><small>${n === all ? pick('Дайын', 'Готова', 'Finished') : n ? pick(`${all} бөліктен ${n} дайын`, `Написано частей: ${n} из ${all}`, `${n} of ${all} pieces painted`) : pick('Әзірге қарындаш суреті', 'Пока только набросок', 'Only a sketch so far')}</small>`; };
  /* the painting that is being painted now, for «Мен» */
  function current(box, state) {
    const unit = C.planUnit(state), all = C.units.filter(u => whole(u, state)).length, {box: f} = frame(unit, state);
    box.innerHTML = `<h2>${pick('Менің галереям', 'Моя галерея', 'My gallery')}</h2><a class="pt-now" href="${window.TARIH_JOURNEY.pathUrl(C.lessonLocation.get(unit.lessons[0].id).track, unit)}"><span>${words(unit, state)}</span></a>
      <a class="text-link" href="#gallery">${pick(`Барлық сурет: ${C.units.length} ішінен ${all} дайын`, `Все картины: готово ${all} из ${C.units.length}`, `All paintings: ${all} of ${C.units.length} finished`)}</a>`;
    box.querySelector('.pt-now').prepend(f);
  }
  /* #gallery: a started painting is drawn, the others hang as pencil sketches */
  function page({state, crumbs}) {
    const name = pick('Менің галереям', 'Моя галерея', 'My gallery');
    document.getElementById('main').innerHTML = `<div class="shell inner pt-page">${crumbs([[pick('Мен', 'Я', 'Me'), '#me'], [name]])}<h1 class="page-title" data-i18n-skip>${name}</h1><p class="deck-intro" data-i18n-skip>${pick('Әр деңгей — бір сурет. Оны сен саласың: бір сабақ, бір бөлік.', 'Каждый уровень — одна картина. Её пишешь ты: один урок, один кусок.', 'Every level is one painting. You paint it: one lesson, one piece.')}</p>
      ${C.tracks.map(t => `<section data-i18n-skip><h2>${esc(ui(t.name))}</h2><div class="pt-wall">${t.units.map(u => `<a href="${window.TARIH_JOURNEY.pathUrl(t, u)}" data-paint="${u.id}">${pieces(u, state).some(Boolean) ? '' : `<div class="pt-frame"><img src="assets/sketch/${u.id}.webp" alt="" loading="lazy" width="800" height="533"></div>`}<span>${words(u, state)}</span></a>`).join('')}</div></section>`).join('')}</div>`;
    for (const unit of C.units) { const a = document.querySelector(`[data-paint="${unit.id}"]`); if (a && !a.querySelector('.pt-frame')) a.prepend(frame(unit, state).box); }
    return name;
  }
  window.SANA_GALLERY = {finish, current, page, Painting};
})();

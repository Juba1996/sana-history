'use strict';

/* «Жеңіл / Терең» on history lessons.
   Жеңіл is the lesson as it was. Терең loads deep/<lessonId>.json (written from school textbooks, see docs/content-audit.md)
   only when it is opened. deep/index.json, made by scripts/build.mjs, lists the lessons that have one.
   Терең is written in Kazakh and Russian; in English the page keeps Жеңіл and says so.
   Before registration (SANA_ACCESS) only the opening of Терең is shown. */
(() => {
  const MODE = 'sana-deep-mode', DEFAULT = 'sana-deep-default';
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const lang = () => window.SANA_I18N?.lang || 'kk';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  let index = null, seq = 0;
  const files = new Map();

  function mode() { const m = read(MODE) || read(DEFAULT); return m === 'deep' ? 'deep' : 'light'; }
  function setMode(m) { try { localStorage.setItem(MODE, m === 'deep' ? 'deep' : 'light'); } catch {} }
  function list() {
    index ||= fetch('deep/index.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : []).catch(() => { index = null; return []; });
    return index;
  }
  function load(id) {
    if (!files.has(id)) files.set(id, fetch(`deep/${encodeURIComponent(id)}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .catch(e => { files.delete(id); throw e; }));
    return files.get(id);
  }

  const slot = () => document.getElementById('deep-slot');
  const reading = () => document.getElementById('reading-text');
  const current = (id, n) => n === seq && slot()?.dataset.lesson === id;

  function toggle(m) {
    const b = (v, label) => `<button type="button" data-mode="${v}" aria-pressed="${m === v}">${label}</button>`;
    return `<div class="deep-toggle" role="group" aria-label="${pick('Оқу режимі', 'Режим чтения', 'Reading mode')}">${b('light', pick('Жеңіл', 'Кратко', 'Light'))}${b('deep', pick('Терең', 'Подробно', 'In depth'))}</div>`;
  }

  const ENT_SHOWN = 6; // the test itself asks the rest
  function entItems(entry, L) {
    const links = new Set(['#lesson/' + entry.id, ...entry.people.map(p => '#person/' + p)]);
    return (window.SANA_ENT_DATA?.QUESTIONS || []).filter(q => links.has(q.link)).slice(0, ENT_SHOWN).map(q =>
      `<li><b>${esc(q.q[L])}</b><span>${esc(q.a[0][L])}</span><small>${esc(q.x[L])}</small></li>`).join('');
  }

  function body(entry, full) {
    const code = lang(), L = code === 'ru' ? 1 : 0, text = entry[code === 'ru' ? 'ru' : 'kk'];
    if (!full) {
      const first = text.sections[0];
      return `<h2>${esc(first.h)}</h2>${first.p.slice(0, 2).map(p => `<p>${esc(p)}</p>`).join('')}
        <div class="deep-register"><span>${pick('Толық терең нұсқасы — хронология, терминдер, ҰБТ сұрақтары — тіркелгеннен кейін ашылады.', 'Полная версия — хронология, термины, вопросы ЕНТ — откроется после регистрации.', 'The full version opens after you register.')}</span><button type="button" class="btn pl-small">${pick('Тіркелу', 'Зарегистрироваться', 'Register')}</button></div>`;
    }
    const people = entry.people.map(id => window.TARIH_ATLAS?.byId.get(id)).filter(Boolean);
    const ent = entItems(entry, L);
    const textbooks = entry.sources.filter(s => s.kind === 'textbook').map(s => esc(s.label)).join('; ');
    return text.sections.map(s => `<h2>${esc(s.h)}</h2>${s.p.map(p => `<p>${esc(p)}</p>`).join('')}`).join('') +
      (entry.timeline.length ? `<section class="deep-block deep-timeline"><h3>${pick('Хронология', 'Хронология', 'Timeline')}</h3><ol>${entry.timeline.map(t => `<li><b>${esc(t.y)}</b><span>${esc(t[code === 'ru' ? 'ru' : 'kk'])}</span></li>`).join('')}</ol></section>` : '') +
      (text.terms?.length ? `<section class="deep-block deep-terms"><h3>${pick('Терминдер', 'Термины', 'Terms')}</h3><dl>${text.terms.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></section>` : '') +
      (people.length ? `<section class="deep-block deep-people"><h3>${pick('Тұлғалар', 'Личности', 'People')}</h3><div>${people.map(p => `<a href="#person/${esc(p.id)}">${esc(p.name)}</a>`).join('')}</div></section>` : '') +
      (entry.disputed?.length ? `<section class="deep-block deep-disputed"><h3>${pick('Даулы даталар', 'Спорные даты', 'Disputed dates')}</h3><ul>${entry.disputed.map(d => `<li>${esc(d[code === 'ru' ? 'ru' : 'kk'])}</li>`).join('')}</ul></section>` : '') +
      (ent || text.traps?.length ? `<section class="deep-block deep-ent"><h3>${pick('ҰБТ-да не сұралады', 'Что спрашивают на ЕНТ', 'What the UNT asks')}</h3>${ent ? `<ul class="deep-ent-list">${ent}</ul>` : ''}${text.traps?.length ? `<ul class="deep-traps">${text.traps.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<a class="text-link" href="#ent/test">${pick('Сынақ тестін тапсыру', 'Пройти пробный тест', 'Take a mock test')}</a></section>` : '') +
      `<section class="deep-block deep-sources"><h3>${pick('Дереккөздер', 'Источники', 'Sources')}</h3><ul>${entry.sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a></li>`).join('')}</ul>${textbooks ? `<small class="deep-checked">${pick('Оқулықтар бойынша тексерілді', 'Сверено с учебниками', 'Checked against textbooks')}: ${textbooks}</small>` : ''}</section>`;
  }

  async function mount(id) {
    const n = ++seq, el = slot();
    if (!el || el.dataset.lesson !== id) return;
    const ids = await list();
    if (!current(id, n)) return;
    if (!ids.includes(id)) { el.innerHTML = ''; reading()?.removeAttribute('hidden'); return; }
    if (lang() === 'en') {
      el.innerHTML = `<p class="deep-en-note">${pick('', '', 'The in-depth version of this lesson is available in Kazakh and Russian.')}</p>`;
      reading()?.removeAttribute('hidden');
      return;
    }
    const m = mode();
    el.innerHTML = toggle(m) + (m === 'deep' ? `<div class="deep-body" aria-busy="true"><p class="deep-loading">…</p></div>` : '');
    el.querySelectorAll('.deep-toggle button').forEach(b => b.onclick = () => { setMode(b.dataset.mode); mount(id); dispatchEvent(new CustomEvent('sana:deepmode', {detail: {mode: b.dataset.mode}})); });
    if (m === 'light') { reading()?.removeAttribute('hidden'); return; }
    reading()?.setAttribute('hidden', '');
    let entry;
    try { entry = await load(id); }
    catch {
      if (!current(id, n)) return;
      el.querySelector('.deep-body').outerHTML = `<p class="deep-error">${pick('Терең нұсқасы жүктелмеді. Төменде қысқа нұсқасы.', 'Подробная версия не загрузилась. Ниже — краткая.', 'The in-depth version did not load.')}</p>`;
      reading()?.removeAttribute('hidden');
      return;
    }
    if (!current(id, n)) return;
    const full = window.SANA_ACCESS ? window.SANA_ACCESS.full() : true;
    const box = el.querySelector('.deep-body');
    box.removeAttribute('aria-busy');
    box.innerHTML = body(entry, full);
    box.querySelector('.deep-register button')?.addEventListener('click', () => window.SANA_ONBOARD?.openAuth(true));
  }

  addEventListener('sana:languagechange', () => setTimeout(() => { const el = slot(); if (el) mount(el.dataset.lesson); }, 0));
  addEventListener('sana:authchange', () => setTimeout(() => { const el = slot(); if (el) mount(el.dataset.lesson); }, 0));

  window.SANA_DEEP = {mount, mode, setMode, has: async id => (await list()).includes(id)};
})();

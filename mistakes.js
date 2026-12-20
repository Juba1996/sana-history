'use strict';
/* The notebook of lesson mistakes: a wrong answer in a lesson or a level test is kept here until it is fixed
   in the daily homework. ЕНТ mistakes stay in their own notebook (sana-ent-mistakes, kept by ent.js). */
(() => {
  const KEY = 'sana-mistakes-v1', ENT_KEY = 'sana-ent-mistakes';
  const read = k => { try { const v = JSON.parse(localStorage.getItem(k) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  function add(key) {
    const all = read(KEY);
    if (Object.prototype.hasOwnProperty.call(all, key)) return;
    all[key] = Date.now();
    write(KEY, all);
  }
  function remove(key) {
    const ent = /^ent:(.+)$/.exec(key);
    const k = ent ? ENT_KEY : KEY, all = read(k);
    delete all[ent ? ent[1] : key];
    write(k, all);
  }
  /* a term the student did not know on a fact card: the key, and the lesson's terms in kk and ru so the homework can ask it */
  const TERMS = 'sana-term-cache';
  function addTerm(lessonId, n, entry) {
    const cache = read(TERMS);
    cache[lessonId] = {kk: entry?.kk?.terms || [], ru: entry?.ru?.terms || []};
    write(TERMS, cache);
    add(`term:${lessonId}:${n}`);
  }
  const terms = lessonId => { const t = read(TERMS)[lessonId]; return t && Array.isArray(t.kk) && Array.isArray(t.ru) ? t : null; };
  const lessonKeys = () => Object.entries(read(KEY)).sort((a, b) => (Number(a[1]) || 0) - (Number(b[1]) || 0)).map(([k]) => k);

  window.SANA_MISTAKES = {add, addTerm, terms, remove, lessonKeys};
})();

'use strict';

/* What this page has already received (scripts/bundle.mjs). The first file draws the home page; the rest and the long
   dictionary come after it, or at once when another page is opened. Without a build every file is in index.html, so nothing waits. */
(() => {
  const B = window.SANA_BUILD;
  const got = new Map();
  let ready = !B, started = null;
  const waiting = [];

  function script(src) {
    if (!got.has(src)) got.set(src, new Promise((done, fail) => {
      const s = Object.assign(document.createElement('script'), {src, async: false});
      s.onload = () => done();
      s.onerror = () => { s.remove(); got.delete(src); /* a kept «not found» would answer every retry */ fetch(src, {cache: 'reload'}).catch(() => {}).then(() => fail(new Error('not loaded: ' + src))); };
      document.head.append(s);
    }));
    return got.get(src);
  }
  /* both halves of one language; the first one of the saved language is already in the page */
  function dict(code) {
    const parts = B?.dict[code];
    if (!parts) return Promise.resolve();
    if (B.lang === code) got.set(parts[0], Promise.resolve());
    return Promise.all(parts.map(script)).then(() => {});
  }
  function load() {
    if (ready) return Promise.resolve();
    if (!started) started = Promise.all([script(B.later), dict(window.SANA_I18N?.lang)]).then(() => {
      ready = true;
      try { sessionStorage.removeItem('sana-reloaded'); sessionStorage.removeItem('sana-again'); } catch {}
      window.SANA_I18N?.mount();
      for (const f of waiting.splice(0)) f();
    }, error => {
      started = null;
      /* a tab from before a deploy asks for a file that is gone: a fresh page has the new names */
      try { if (navigator.onLine !== false && !sessionStorage.getItem('sana-reloaded')) { sessionStorage.setItem('sana-reloaded', '1'); location.reload(); } } catch {}
      throw error;
    });
    return started;
  }

  window.SANA_LATER = {load, dict, get ready() { return ready; },
    has: view => ready || B.core.includes(view || 'home'),
    whenReady: f => { if (ready) f(); else waiting.push(f); }};

  if (B) {
    const quietly = () => load().catch(() => {});
    if (document.readyState === 'complete') setTimeout(quietly, 0);
    else { addEventListener('load', () => setTimeout(quietly, 200)); addEventListener('DOMContentLoaded', () => setTimeout(quietly, 4000)); }
  }
})();

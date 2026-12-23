'use strict';

/* Sign in with Google and keep progress in the account (server/accounts.mjs).
   Progress is every localStorage entry named sana-… or tarih-…, except the Gemini key and sync bookkeeping.
   The browser copy stays the working copy; the account copy follows it and is restored on other devices. */
(() => {
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const KEY = /^(sana|tarih)-[\w.:-]{1,120}$/, PRIVATE = /^sana-(gemini-key|sync-|auth-|coins-)/;
  const META = 'sana-sync-meta', PENDING = 'sana-auth-pending';
  const state = {enabled: false, clientId: null, user: null, sync: 'idle', known: false};
  const store = window.localStorage;
  const rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  let timer = 0, dirty = false, applying = false;

  const syncable = k => KEY.test(k) && !PRIVATE.test(k);
  function snapshot() {
    const data = {};
    for (let i = 0; i < store.length; i++) { const k = store.key(i); if (syncable(k)) data[k] = store.getItem(k); }
    return data;
  }
  const readMeta = () => { try { return JSON.parse(store.getItem(META)) || null; } catch { return null; } };
  const writeMeta = meta => rawSet.call(store, META, JSON.stringify(meta));
  const same = (a, b) => JSON.stringify(Object.entries(a || {}).sort()) === JSON.stringify(Object.entries(b || {}).sort());
  const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(v => v.toString(16).padStart(2, '0')).join('');

  function setSync(value) { state.sync = value; mount(); }

  async function push(beacon = false) {
    if (!state.user || state.user.consent === false) return; // nothing is saved before consent (server/privacy.mjs)
    clearTimeout(timer); dirty = false;
    const body = JSON.stringify({data: snapshot(), updatedAt: Date.now()});
    if (beacon && navigator.sendBeacon) { navigator.sendBeacon('/api/progress', new Blob([body], {type: 'text/plain'})); return; }
    setSync('saving');
    try {
      const r = await fetch('/api/progress', {method: 'PUT', headers: {'content-type': 'application/json'}, body, cache: 'no-store'});
      if (r.status === 401) { state.user = null; setSync('idle'); return; }
      if (!r.ok) throw new Error(String(r.status));
      const {updatedAt} = await r.json();
      writeMeta({email: state.user.email, at: updatedAt});
      setSync('saved');
    } catch { dirty = true; setSync('error'); }
  }
  function schedule() { if (!state.user || state.user.consent === false || applying) return; dirty = true; clearTimeout(timer); timer = setTimeout(() => push(), 4000); }

  // Watch the site's own writes; nothing else in the page needs to know about sync.
  Storage.prototype.setItem = function (k, v) { rawSet.call(this, k, v); if (this === store && syncable(String(k))) schedule(); };
  Storage.prototype.removeItem = function (k) { rawRemove.call(this, k); if (this === store && syncable(String(k))) schedule(); };
  addEventListener('pagehide', () => { if (dirty) push(true); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && dirty) push(true); });

  function apply(data, replace) {
    applying = true;
    if (replace) for (const k of Object.keys(snapshot())) if (!(k in data)) rawRemove.call(store, k);
    for (const [k, v] of Object.entries(data)) if (syncable(k)) rawSet.call(store, k, v);
    applying = false;
  }

  async function firstSync() {
    if (state.user.consent === false) return 'none';
    setSync('saving');
    try {
      const r = await fetch('/api/progress', {cache: 'no-store'});
      if (r.status === 401) { state.user = null; setSync('idle'); return; }
      if (!r.ok) throw new Error(String(r.status));
      const server = await r.json(), meta = readMeta(), local = snapshot();
      if (server.data && meta?.email !== state.user.email) {
        // First time this browser meets this account: keep both, the account wins where they differ.
        const merged = {...local, ...server.data};
        apply(merged, false);
        writeMeta({email: state.user.email, at: server.updatedAt});
        if (!same(merged, server.data)) await push();
        if (!same(merged, local)) { location.reload(); return 'reload'; }
      } else if (server.data && server.updatedAt > (meta?.at || 0)) {
        // Another device saved later: take the account copy.
        apply(server.data, true);
        writeMeta({email: state.user.email, at: server.updatedAt});
        if (!same(server.data, local)) { location.reload(); return 'reload'; }
      } else if (!same(local, server.data)) {
        return push();
      }
      setSync('saved');
    } catch { setSync('error'); }
  }

  function signIn() {
    if (!state.clientId) return;
    const pending = {state: hex(16), nonce: hex(16), back: location.hash || '#home'};
    sessionStorage.setItem(PENDING, JSON.stringify(pending));
    const q = new URLSearchParams({client_id: state.clientId, redirect_uri: location.origin + '/auth-callback.html', response_type: 'id_token',
      scope: 'openid email profile', nonce: pending.nonce, state: pending.state, prompt: 'select_account'});
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + q);
  }
  async function signOut() {
    if (dirty) await push();
    try { await fetch('/api/auth/session', {method: 'DELETE', cache: 'no-store'}); } catch {}
    state.user = null; rawRemove.call(store, META); setSync('idle');
    dispatchEvent(new CustomEvent('sana:authchange'));
  }

  /* consent once per account (onboarding.js); then the sync that was waiting for it starts */
  async function consent(by) {
    try {
      const r = await fetch('/api/account/consent', {method: 'POST', cache: 'no-store', headers: {'content-type': 'application/json'}, body: JSON.stringify({by})});
      if (!r.ok) return false;
    } catch { return false; }
    state.user.consent = true;
    dispatchEvent(new CustomEvent('sana:authchange'));
    firstSync();
    return true;
  }
  /* the goal of the questionnaire decides the plan for the day (homework.js) and how long the lessons are at first (deep.js) */
  function useGoal(goal) {
    state.user.goal = goal;
    try { store.setItem('sana-deep-default', goal === 'ent' ? 'deep' : 'light'); } catch {}
    dispatchEvent(new CustomEvent('sana:authchange'));
  }
  async function setGoal(goal) {
    try {
      const r = await fetch('/api/profile', {method: 'PATCH', cache: 'no-store', headers: {'content-type': 'application/json'}, body: JSON.stringify({goal})});
      if (!r.ok || !state.user) return false;
    } catch { return false; }
    useGoal(goal);
    return true;
  }
  /* erases the account on the server; the browser copy goes too, or the next sign-in would bring it back */
  async function erase({keepLocal = false} = {}) {
    clearTimeout(timer); dirty = false; applying = true;
    try {
      const r = await fetch('/api/account', {method: 'DELETE', cache: 'no-store'});
      if (!r.ok) return false;
    } catch { return false; } finally { applying = false; }
    state.user = null;
    if (!keepLocal) {
      await window.SANA_CLASS?.leave?.();
      for (const k of Object.keys(store)) if (/^(sana|tarih)-/.test(k) && k !== 'sana-language') rawRemove.call(store, k);
    }
    rawRemove.call(store, META); setSync('idle');
    dispatchEvent(new CustomEvent('sana:authchange'));
    return true;
  }

  const SYNC_TEXT = {
    saving: ['Сақталып жатыр…', 'Сохраняю…', 'Saving…'],
    saved: ['Прогресс аккаунтта сақталған', 'Прогресс сохранён в аккаунте', 'Progress saved to your account'],
    error: ['Байланыс жоқ — прогресс осы құрылғыда сақталды', 'Нет связи — прогресс сохранён на этом устройстве', 'Offline — progress kept on this device'],
    idle: ['', '', '']};
  function mount() {
    const slot = document.getElementById('auth-slot');
    const nameEl = document.querySelector('#user-button .user-name');
    const emblem = document.querySelector('#user-button .user-emblem');
    if (emblem && state.user?.picture && !emblem.querySelector('img')) emblem.innerHTML = `<img src="${esc(state.user.picture)}" alt="" referrerpolicy="no-referrer">`;
    if (nameEl && state.user?.name && nameEl.firstChild?.nodeType === 3) nameEl.firstChild.textContent = state.user.name.split(' ')[0];
    /* SANA Плюс (server/plus.mjs): a small badge by the name while it lasts */
    if (nameEl) {
      const on = state.user?.plus > Date.now(), badge = nameEl.querySelector('.plus-badge');
      if (on && !badge) nameEl.firstChild?.after(Object.assign(document.createElement('em'), {className: 'plus-badge', textContent: 'Плюс'}));
      if (!on && badge) badge.remove();
    }
    if (!slot) return;
    if (!state.enabled) { slot.innerHTML = ''; return; }
    slot.innerHTML = state.user
      ? `<div class="auth-box"><div class="auth-user">${state.user.picture ? `<img src="${esc(state.user.picture)}" alt="" referrerpolicy="no-referrer">` : ''}<span><b>${esc(state.user.name)}</b><small>${esc(state.user.email)}</small></span></div>
         <p class="auth-sync auth-${state.sync}">${esc(pick(...SYNC_TEXT[state.sync]))}</p><button type="button" class="auth-out">${esc(pick('Шығу', 'Выйти', 'Sign out'))}</button></div>`
      : `<div class="auth-box"><button type="button" class="auth-google"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>${esc(pick('Google арқылы кіру', 'Войти через Google', 'Sign in with Google'))}</button>
         <p class="auth-note">${esc(pick('Прогресс аккаунтта сақталып, кез келген құрылғыда ашылады.', 'Прогресс сохранится в аккаунте и откроется на любом устройстве.', 'Your progress is saved to your account and opens on any device.'))}</p></div>`;
    slot.querySelector('.auth-google')?.addEventListener('click', signIn);
    slot.querySelector('.auth-out')?.addEventListener('click', signOut);
  }

  async function start() {
    try {
      const r = await fetch('/api/auth/me', {cache: 'no-store'});
      if (r.ok) Object.assign(state, await r.json());
    } catch {}
    state.known = true;
    mount();
    dispatchEvent(new CustomEvent('sana:authchange'));
    if (state.user) firstSync().then(syncDone, () => syncDone('error')); else syncDone('none');
  }
  /* settles when the first progress sync after page load is over: 'reload' if the page is about to reload */
  let syncDone;
  const synced = new Promise(resolve => { syncDone = resolve; });
  const ready = start();
  window.SANA_AUTH = {mount, signIn, signOut, consent, erase, ready, synced, flush: () => push(), get user() { return state.user; }, get enabled() { return state.enabled; }, get known() { return state.known; },
    setGoal,
    setProfile(role, goal) { if (state.user) { state.user.profile = true; state.user.role = role; useGoal(goal); } }};
})();

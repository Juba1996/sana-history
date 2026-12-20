'use strict';
/* Sana-coins in the browser: one place the site asks for the balance, earns and buys.
   Signed in: the server keeps the wallet (/api/coins). Guest: the wallet lives in localStorage under the same
   rules (coin-rules.js), and on the first sign-in it moves to the account once (at most 500 coins). */
(() => {
  const R = window.SANA_COIN_RULES, catalog = window.SANA_SHOP_CATALOG;
  if (!R || !catalog) return;
  const KEY = 'sana-coins-v1', ATLAS = 'tarih-atlas-v1', OWNED = 'sana-coins-owned';
  let remote = null, welcoming = false;
  const pending = new Map(); // item -> purchase id, reused if the first try never got an answer

  const signedIn = () => Boolean(window.SANA_AUTH?.user);
  const changed = () => dispatchEvent(new CustomEvent('sana:coinschange'));
  const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  function loadLocal() {
    const w = read(KEY);
    return w && typeof w === 'object' && !Array.isArray(w) ? {...R.emptyWallet(), ...w} : R.emptyWallet();
  }
  const saveLocal = w => { try { localStorage.setItem(KEY, JSON.stringify(w)); } catch {} };
  function ids() {
    const c = window.TARIH_COURSE;
    return {lessonIds: new Set(c ? c.lessonLocation.keys() : []), unitIds: new Set(c ? c.units.map(u => u.id) : [])};
  }
  const newId = () => window.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);

  function view() {
    if (signedIn()) return {...(remote || R.view(R.emptyWallet(), Date.now())), signedIn: true, loaded: Boolean(remote)};
    return {...R.view(loadLocal(), Date.now()), signedIn: false, loaded: true};
  }
  async function api(path, body) {
    const r = await fetch('/api/coins' + path, body
      ? {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body), cache: 'no-store'}
      : {cache: 'no-store'});
    let data = null;
    try { data = await r.json(); } catch {}
    return {status: r.status, data};
  }
  function setRemote(d) {
    if (!d || typeof d.balance !== 'number') return;
    remote = {balance: d.balance, today: d.today, streak: d.streak || 0, owned: Array.isArray(d.owned) ? d.owned : [], log: d.log || [], welcomed: Boolean(d.welcomed)};
    /* the 3D city pages dress the hero from this list (never synced: sana-coins-… stays on the device) */
    try { localStorage.setItem(OWNED, JSON.stringify(remote.owned)); } catch {}
    changed();
  }
  async function refresh() {
    try { const {status, data} = await api(''); if (status === 200) setRemote(data); } catch {}
  }

  /* reason: 'lesson' | 'unit' | 'game' | 'homework' | 'mistake'. Never throws: null when nothing was added (offline, refused,
     unknown); {added: 0, already: true} when it had been claimed before. */
  const ALREADY = () => ({added: 0, bonus: 0, capped: false, already: true});
  async function earn(reason, ref) {
    try {
      if (signedIn()) {
        const {status, data} = await api('/earn', {reason, ref});
        if (status === 409 && data?.error === 'already_claimed') return ALREADY();
        if (status !== 200) return null;
        setRemote(data);
        return {added: data.added, bonus: data.bonus, capped: data.capped};
      }
      const r = R.earn(loadLocal(), {reason, ref}, {now: Date.now(), ...ids()});
      if (!r.ok) return r.error === 'already_claimed' ? ALREADY() : null;
      saveLocal(r.wallet); changed();
      return {added: r.added, bonus: r.bonus, capped: r.capped};
    } catch { return null; }
  }

  async function buy(item) {
    const id = pending.get(item) || newId();
    pending.set(item, id);
    try {
      if (signedIn()) {
        const {status, data} = await api('/buy', {item, id});
        if (status === 200) { pending.delete(item); setRemote(data); return {ok: true}; }
        if (status >= 400 && status < 500) pending.delete(item);
        return {ok: false, error: data?.error || 'unavailable'};
      }
      pending.delete(item);
      const r = R.buy(loadLocal(), {item, id}, {catalog});
      if (!r.ok) return {ok: false, error: r.error};
      saveLocal(r.wallet); changed();
      return {ok: true};
    } catch { return {ok: false, error: 'unavailable'}; }
  }

  function legacy() {
    const s = read(ATLAS) || {};
    const w = loadLocal();
    return {coins: w.balance, owned: w.owned, mats: s.mats && typeof s.mats === 'object' ? s.mats : {}, crafted: s.crafted && typeof s.crafted === 'object' ? s.crafted : {}};
  }
  const positive = o => Object.values(o).some(v => Number(v) > 0);
  const hasLegacy = l => l.coins > 0 || l.owned.length > 0 || positive(l.mats) || positive(l.crafted);

  async function onAuth() {
    if (!signedIn()) { remote = null; try { localStorage.removeItem(OWNED); } catch {} changed(); return; }
    await refresh();
    /* wait until the account's progress is merged into this browser, so clearing old materials cannot
       overwrite it with this device's older copy; if the page reloads for the merge, the move happens after */
    if (await window.SANA_AUTH?.synced === 'reload') return;
    const l = legacy();
    if (welcoming || !hasLegacy(l)) return;
    welcoming = true;
    try {
      const {status, data} = await api('/welcome', l);
      if (status === 200 || status === 409) {
        try { localStorage.removeItem(KEY); } catch {}
        if (status === 200) setRemote(data); else await refresh();
        dispatchEvent(new CustomEvent('sana:coinswelcomed', {detail: {added: status === 200 ? data.added : 0}}));
      }
    } catch {} finally { welcoming = false; }
  }

  addEventListener('sana:authchange', onAuth);
  window.SANA_COINS = {view, earn, buy, refresh, level: R.level, catalog};
  if (window.SANA_AUTH?.known && signedIn()) onAuth();
})();

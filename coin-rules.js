'use strict';
/* Sana-coin rules. One file for both sides: the browser keeps a guest wallet with it, the server keeps the account
   wallet with it, so the numbers can never drift apart. Pure functions: a wallet goes in, a new wallet comes out. */
(() => {
  const RULES = Object.freeze({lesson: 10, unit: 30, game: 5, gameDailyMax: 20, dailyCap: 100, streakBonus: 50, streakEvery: 7, welcomeCap: 500, logSize: 20,
    homework: 15, mistake: 3, mistakeDailyMax: 15});
  const GAMES = Object.freeze(['daily', 'quest', 'legend', 'duel', 'costume', 'ask', 'interview', 'cards', 'topic', 'battle-day', 'battle-live',
    'battle', 'territory', 'chess', 'forks', 'practice', 'sound', 'game']);
  const MATERIAL_VALUE = Object.freeze({wood: 1, supplies: 2, linen: 3, leather: 4, iron: 6, yew: 9, steel: 12, silk: 18, livestock: 36});
  const RECIPE_COST = Object.freeze({
    case: {leather: 2, wood: 1}, box: {wood: 2, iron: 1}, tapestry: {silk: 1, linen: 1, yew: 1},
    caravan: {livestock: 1, supplies: 2, steel: 1, leather: 2}
  });
  const DAY = 86400e3;
  const KZ_OFFSET = 5 * 3600e3; // Kazakhstan: UTC+5
  const PURCHASE_ID = /^[\w-]{8,64}$/;
  const MISTAKE = /^(lesson:([\w-]+):(main|practice)|term:([\w-]+):\d{1,2}|ent:(ancient|medieval|khanate|colonial|soviet|independent)-\d{1,3})$/;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  const dayKey = now => new Date(now + KZ_OFFSET).toISOString().slice(0, 10);
  const level = xp => Math.floor(Math.max(0, Number(xp) || 0) / 50) + 1;
  const count = v => typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  const nextDay = d => new Date(Date.parse(d + 'T00:00:00Z') + DAY).toISOString().slice(0, 10);

  function emptyWallet() {
    return {balance: 0, day: '', earnedToday: 0, gamesToday: 0, claimed: {lesson: [], unit: []}, lastDaily: '', streakCount: 0,
      lastHomework: '', mistakesToday: [], mistakeCoinsToday: 0, owned: [], purchases: [], log: [], welcomed: false};
  }
  /* A copy of the wallet with today's counters reset when the day has changed. */
  function current(w, now) {
    const base = {...emptyWallet(), ...w, claimed: {lesson: [...(w.claimed?.lesson || [])], unit: [...(w.claimed?.unit || [])]},
      mistakesToday: [...(w.mistakesToday || [])], owned: [...(w.owned || [])], purchases: [...(w.purchases || [])], log: [...(w.log || [])]};
    const today = dayKey(now);
    if (base.day !== today) Object.assign(base, {day: today, earnedToday: 0, gamesToday: 0, mistakesToday: [], mistakeCoinsToday: 0});
    return base;
  }
  const logged = (w, now, reason, ref, amount) => [{at: now, reason, ref, amount}, ...w.log].slice(0, RULES.logSize);

  function known(reason, ref, now, lessonIds, unitIds) {
    if (reason === 'lesson') return lessonIds.has(ref);
    if (reason === 'unit') return unitIds.has(ref);
    if (reason === 'game') return GAMES.includes(ref);
    if (reason === 'homework') return ref === dayKey(now);
    const m = MISTAKE.exec(ref);
    const lesson = m && (m[2] || m[4]);
    return !!m && (!lesson || lessonIds.has(lesson));
  }
  /* homework of the day, or a mistake fixed today: both count toward the daily cap */
  function task(w, reason, ref, now) {
    if (reason === 'homework' ? w.lastHomework === w.day : w.mistakesToday.includes(ref)) return {ok: false, error: 'already_claimed'};
    let amount = RULES[reason];
    if (reason === 'mistake') amount = Math.min(amount, Math.max(0, RULES.mistakeDailyMax - (w.mistakeCoinsToday || 0)));
    const added = Math.max(0, Math.min(amount, RULES.dailyCap - w.earnedToday));
    if (reason === 'homework') w.lastHomework = w.day;
    else { w.mistakesToday.push(ref); w.mistakeCoinsToday = (w.mistakeCoinsToday || 0) + added; }
    w.earnedToday += added;
    w.balance += added;
    w.log = logged(w, now, reason, ref, added);
    return {ok: true, wallet: w, added, bonus: 0, capped: added < RULES[reason]};
  }

  function earn(wallet, {reason, ref} = {}, {now, lessonIds, unitIds}) {
    if (!['lesson', 'unit', 'game', 'homework', 'mistake'].includes(reason)) return {ok: false, error: 'unknown_reason'};
    if (typeof ref !== 'string' || !known(reason, ref, now, lessonIds, unitIds)) return {ok: false, error: 'unknown_ref'};
    const w = current(wallet, now);
    const today = w.day;
    if (reason === 'homework' || reason === 'mistake') return task(w, reason, ref, now);
    if (reason !== 'game' && w.claimed[reason].includes(ref)) return {ok: false, error: 'already_claimed'};
    if (ref === 'daily' && w.lastDaily === today) return {ok: false, error: 'already_claimed'};
    let amount = RULES[reason];
    if (reason === 'game') amount = Math.min(amount, Math.max(0, RULES.gameDailyMax - w.gamesToday));
    const added = Math.max(0, Math.min(amount, RULES.dailyCap - w.earnedToday));
    let bonus = 0;
    if (reason !== 'game') w.claimed[reason].push(ref);
    if (reason === 'game') w.gamesToday += added;
    if (ref === 'daily') {
      w.streakCount = w.lastDaily && nextDay(w.lastDaily) === today ? (w.streakCount || 0) + 1 : 1;
      w.lastDaily = today;
      if (w.streakCount % RULES.streakEvery === 0) bonus = RULES.streakBonus;
    }
    w.earnedToday += added;
    w.balance += added + bonus;
    w.log = logged(w, now, reason, ref, added + bonus);
    return {ok: true, wallet: w, added, bonus, capped: added < RULES[reason]};
  }

  function buy(wallet, {item, id} = {}, {catalog}) {
    if (typeof id !== 'string' || !PURCHASE_ID.test(id) || typeof item !== 'string') return {ok: false, error: 'invalid_request'};
    const w = {...wallet, owned: [...(wallet.owned || [])], purchases: [...(wallet.purchases || [])], log: [...(wallet.log || [])]};
    if (w.purchases.includes(id)) return {ok: true, wallet: w, repeat: true};
    const product = catalog.find(p => p.id === item);
    if (!product) return {ok: false, error: 'unknown_item'};
    if (w.owned.includes(item)) return {ok: false, error: 'owned'};
    if (w.balance < product.price) return {ok: false, error: 'not_enough'};
    w.balance -= product.price;
    w.owned.push(item);
    w.purchases = [...w.purchases, id].slice(-200);
    w.log = [{at: Date.now(), reason: 'buy', ref: item, amount: -product.price}, ...w.log].slice(0, RULES.logSize);
    return {ok: true, wallet: w, repeat: false};
  }

  const plain = v => v && typeof v === 'object' && !Array.isArray(v);
  const ownedItems = (legacy, catalog) => Array.isArray(legacy?.owned)
    ? [...new Set(legacy.owned)].map(id => catalog.find(p => p.id === id)).filter(Boolean) : [];

  function legacyValue(legacy = {}, {catalog}) {
    let sum = count(legacy?.coins);
    if (plain(legacy?.mats)) for (const [k, v] of Object.entries(legacy.mats)) if (own(MATERIAL_VALUE, k)) sum += count(v) * MATERIAL_VALUE[k];
    if (plain(legacy?.crafted)) for (const [k, v] of Object.entries(legacy.crafted)) {
      if (!own(RECIPE_COST, k)) continue;
      sum += count(v) * Object.entries(RECIPE_COST[k]).reduce((s, [m, q]) => s + MATERIAL_VALUE[m] * q, 0);
    }
    return sum;
  }

  function welcome(wallet, legacy, {catalog}) {
    if (wallet.welcomed) return {ok: false, error: 'already_welcomed'};
    /* things a guest bought come along at their price, cheapest first, and share the 500 with the coins */
    let room = RULES.welcomeCap;
    const granted = [];
    for (const p of ownedItems(legacy, catalog).sort((a, b) => a.price - b.price)) if (p.price <= room) { granted.push(p.id); room -= p.price; }
    const added = Math.min(legacyValue(legacy, {catalog}), room);
    const owned = [...new Set([...(wallet.owned || []), ...granted])];
    const w = {...wallet, owned, welcomed: true, balance: (wallet.balance || 0) + added,
      log: [{at: Date.now(), reason: 'welcome', ref: '', amount: added}, ...(wallet.log || [])].slice(0, RULES.logSize)};
    return {ok: true, wallet: w, added};
  }

  function view(wallet, now) {
    const w = current(wallet, now);
    const last = w.lastDaily;
    const streak = last && (last === w.day || nextDay(last) === w.day) ? w.streakCount || 0 : 0;
    return {balance: w.balance, today: {earned: w.earnedToday, cap: RULES.dailyCap, games: w.gamesToday, gamesCap: RULES.gameDailyMax},
      streak, owned: w.owned, log: w.log, welcomed: w.welcomed};
  }

  globalThis.SANA_COIN_RULES = Object.freeze({RULES, GAMES, MATERIAL_VALUE, RECIPE_COST, dayKey, level, emptyWallet, earn, buy, legacyValue, welcome, view});
})();

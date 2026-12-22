/* Sana-coin rules shared by the browser (guest wallet) and the server (account wallet). */
import test from 'node:test';
import assert from 'node:assert/strict';
import '../coin-rules.js';
import '../shop-catalog.js';

const R = globalThis.SANA_COIN_RULES;
const catalog = globalThis.SANA_SHOP_CATALOG;
const DAY = 86400e3;
const T0 = Date.UTC(2026, 11, 19, 6, 0); // 11:00 in Kazakhstan
const lessonIds = new Set(['stone-botai', 'bronze-steppe', 'saka-issyk', 'usun-kangju', 'l5', 'l6', 'l7', 'l8', 'l9', 'l10', 'l11']);
const unitIds = new Set(['ancient', 'turkic']);
const ctx = (now = T0) => ({now, lessonIds, unitIds});
const lessons = [...lessonIds];

function run(wallet, steps, now = T0) {
  const out = [];
  for (const s of steps) {
    const r = R.earn(wallet, s, ctx(now));
    out.push(r);
    if (r.ok) wallet = r.wallet;
  }
  return {wallet, out};
}
function deepFreeze(o) { Object.values(o).forEach(v => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o); }

test('lesson gives 10 once', () => {
  const a = R.earn(R.emptyWallet(), {reason: 'lesson', ref: 'stone-botai'}, ctx());
  assert.equal(a.ok, true); assert.equal(a.added, 10); assert.equal(a.wallet.balance, 10);
  const b = R.earn(a.wallet, {reason: 'lesson', ref: 'stone-botai'}, ctx());
  assert.deepEqual([b.ok, b.error], [false, 'already_claimed']);
});

test('unknown reason or ref is refused', () => {
  const w = R.emptyWallet();
  assert.equal(R.earn(w, {reason: 'gift', ref: 'x'}, ctx()).error, 'unknown_reason');
  assert.equal(R.earn(w, {reason: 'lesson', ref: 'nope'}, ctx()).error, 'unknown_ref');
  assert.equal(R.earn(w, {reason: 'game', ref: 'poker'}, ctx()).error, 'unknown_ref');
  assert.equal(R.earn(w, {reason: 'unit', ref: 'stone-botai'}, ctx()).error, 'unknown_ref');
});

test('daily cap is 100 and the last award is cut to what is left', () => {
  const {wallet, out} = run(R.emptyWallet(), [...lessons.slice(0, 9).map(ref => ({reason: 'lesson', ref})), {reason: 'unit', ref: 'ancient'}]);
  const last = out.at(-1);
  assert.equal(last.added, 10); assert.equal(last.capped, true); assert.equal(wallet.balance, 100);
  const more = R.earn(wallet, {reason: 'lesson', ref: lessons[9]}, ctx());
  assert.equal(more.ok, true); assert.equal(more.added, 0); assert.equal(more.wallet.balance, 100);
  assert.equal(R.earn(more.wallet, {reason: 'lesson', ref: lessons[9]}, ctx()).error, 'already_claimed');
});

test('games give at most 20 a day', () => {
  const {out} = run(R.emptyWallet(), ['quest', 'legend', 'duel', 'costume', 'ask'].map(ref => ({reason: 'game', ref})));
  assert.deepEqual(out.map(r => r.added), [5, 5, 5, 5, 0]);
});

test('daily figure counts once a day and every 7th day in a row adds 50 over the cap', () => {
  let w = R.emptyWallet();
  const bonuses = [];
  for (let d = 0; d < 7; d++) {
    const now = T0 + d * DAY;
    if (d === 6) w = run(w, lessons.slice(0, 10).map(ref => ({reason: 'lesson', ref})), now).wallet; // cap reached first
    const r = R.earn(w, {reason: 'game', ref: 'daily'}, ctx(now));
    assert.equal(r.ok, true);
    bonuses.push(r.bonus); w = r.wallet;
    if (d === 0) assert.equal(R.earn(w, {reason: 'game', ref: 'daily'}, ctx(now)).error, 'already_claimed');
  }
  assert.deepEqual(bonuses, [0, 0, 0, 0, 0, 0, 50]);
  assert.equal(R.view(w, T0 + 6 * DAY).today.earned, 100);
  assert.equal(w.balance, 6 * 5 + 100 + 50);
  assert.equal(R.view(w, T0 + 6 * DAY).streak, 7);
  // a missed day resets the streak
  const gap = R.earn(w, {reason: 'game', ref: 'daily'}, ctx(T0 + 8 * DAY));
  assert.equal(gap.bonus, 0);
  assert.equal(R.view(gap.wallet, T0 + 8 * DAY).streak, 1);
});

test('the day turns at midnight in Kazakhstan', () => {
  assert.equal(R.dayKey(Date.UTC(2026, 11, 19, 18, 59)), '2026-12-19');
  assert.equal(R.dayKey(Date.UTC(2026, 11, 19, 19, 0)), '2026-12-20');
  const late = Date.UTC(2026, 11, 19, 18, 30);
  const {wallet} = run(R.emptyWallet(), lessons.slice(0, 10).map(ref => ({reason: 'lesson', ref})), late);
  assert.equal(R.view(wallet, late).today.earned, 100);
  const next = Date.UTC(2026, 11, 19, 19, 30);
  assert.equal(R.view(wallet, next).today.earned, 0);
  assert.equal(R.earn(wallet, {reason: 'unit', ref: 'ancient'}, ctx(next)).added, 30);
});

test('buy spends once even when the same purchase repeats', () => {
  const w = {...R.emptyWallet(), balance: 300};
  const a = R.buy(w, {item: 'pet-kora', id: 'p1-abcdef'}, {catalog});
  assert.equal(a.ok, true); assert.equal(a.wallet.balance, 150); assert.ok(a.wallet.owned.includes('pet-kora'));
  const again = R.buy(a.wallet, {item: 'pet-kora', id: 'p1-abcdef'}, {catalog});
  assert.equal(again.ok, true); assert.equal(again.repeat, true); assert.equal(again.wallet.balance, 150);
  assert.equal(R.buy(a.wallet, {item: 'pet-kora', id: 'p2-abcdef'}, {catalog}).error, 'owned');
  assert.equal(R.buy(a.wallet, {item: 'pet-er', id: 'p3-abcdef'}, {catalog}).error, 'not_enough');
  assert.equal(R.buy(a.wallet, {item: 'nope', id: 'p4-abcdef'}, {catalog}).error, 'unknown_item');
  assert.equal(R.buy(a.wallet, {item: 'title-batyr', id: ''}, {catalog}).error, 'invalid_request');
});

test('welcome moves at most 500 once and ignores junk', () => {
  const legacy = {coins: 40, mats: {wood: 3, livestock: 2, gold: 99, silk: -5, iron: 1.7, linen: '7'}, crafted: {case: 1}, owned: ['title-batyr', 'nope']};
  assert.equal(R.legacyValue(legacy, {catalog}), 130, 'coins + materials + crafted things; bought items are not turned into coins');
  const a = R.welcome(R.emptyWallet(), legacy, {catalog});
  assert.equal(a.ok, true); assert.equal(a.added, 130); assert.equal(a.wallet.balance, 130);
  assert.ok(a.wallet.owned.includes('title-batyr')); assert.ok(!a.wallet.owned.includes('nope'));
  assert.equal(R.welcome(R.emptyWallet(), {mats: {livestock: 1e9}}, {catalog}).added, 500);
  assert.equal(R.welcome(R.emptyWallet(), {coins: -1, mats: 'x', crafted: null, owned: 'title-batyr'}, {catalog}).added, 0);
  assert.equal(R.welcome(a.wallet, legacy, {catalog}).error, 'already_welcomed');
});

test('items brought by a guest count toward the 500 at their price', () => {
  const price = id => catalog.find(i => i.id === id).price;
  const all = R.welcome(R.emptyWallet(), {coins: 500, owned: catalog.map(i => i.id)}, {catalog});
  const value = all.wallet.owned.reduce((s, id) => s + price(id), 0);
  assert.ok(value + all.added <= 500, `items ${value} + coins ${all.added} stay within 500`);
  assert.ok(all.wallet.owned.length < catalog.length);
  const saddle = R.welcome(R.emptyWallet(), {coins: 50, owned: ['pet-er']}, {catalog});
  assert.deepEqual([saddle.wallet.owned, saddle.added], [['pet-er'], 50]);
  const full = R.welcome(R.emptyWallet(), {coins: 450, owned: ['pet-er']}, {catalog});
  assert.deepEqual([full.wallet.owned, full.added], [['pet-er'], 300]);
});

test('the streak bonus keeps coming after many weeks', () => {
  let w = R.emptyWallet(), bonuses = 0;
  for (let d = 0; d < 70; d++) {
    const r = R.earn(w, {reason: 'game', ref: 'daily'}, ctx(T0 + d * DAY));
    bonuses += r.bonus ? 1 : 0; w = r.wallet;
  }
  assert.equal(bonuses, 10);
  assert.equal(R.view(w, T0 + 69 * DAY).streak, 70);
});

test('rules never change the wallet passed in', () => {
  const w = deepFreeze({...R.emptyWallet(), balance: 500});
  assert.doesNotThrow(() => {
    R.earn(w, {reason: 'lesson', ref: 'stone-botai'}, ctx());
    R.earn(w, {reason: 'game', ref: 'daily'}, ctx());
    R.buy(w, {item: 'pet-kora', id: 'frozen-1'}, {catalog});
    R.welcome(w, {coins: 5}, {catalog});
    R.view(w, T0 + 3 * DAY);
  });
  assert.equal(w.balance, 500);
});

test('catalog ids are unique and prices follow the spec', () => {
  const ids = catalog.map(i => i.id);
  assert.equal(new Set(ids).size, ids.length);
  const kinds = {card: p => [60, 100, 150].includes(p), pet: p => p >= 80 && p <= 200, frame: p => p === 100, title: p => p === 50,
    wear: p => p >= 60 && p <= 200};
  for (const item of catalog) {
    assert.ok(kinds[item.kind]?.(item.price), item.id);
    for (const l of ['kk', 'ru', 'en']) assert.ok(item.name[l], item.id + ' ' + l);
  }
  for (const k of Object.keys(kinds)) assert.ok(catalog.some(i => i.kind === k), k);
  assert.equal(catalog.filter(i => i.kind === 'card').length, 8);
  assert.ok(catalog.filter(i => i.kind === 'card').every(i => typeof i.person === 'string'));
});

test('level grows every 50 points', () => {
  assert.deepEqual([0, 49, 50, 260].map(R.level), [1, 1, 2, 6]);
});

test('homework gives 15 once a day and only for today', () => {
  const today = R.dayKey(T0), yesterday = R.dayKey(T0 - DAY), tomorrow = R.dayKey(T0 + DAY);
  const a = R.earn(R.emptyWallet(), {reason: 'homework', ref: today}, ctx());
  assert.equal(a.ok, true); assert.equal(a.added, 15);
  assert.equal(R.earn(a.wallet, {reason: 'homework', ref: today}, ctx()).error, 'already_claimed');
  assert.equal(R.earn(a.wallet, {reason: 'homework', ref: yesterday}, ctx()).error, 'unknown_ref');
  assert.equal(R.earn(R.emptyWallet(), {reason: 'homework', ref: tomorrow}, ctx()).error, 'unknown_ref');
  const b = R.earn(a.wallet, {reason: 'homework', ref: tomorrow}, ctx(T0 + DAY));
  assert.equal(b.ok, true); assert.equal(b.added, 15); assert.equal(b.wallet.balance, 30);
});

test('a homework started before midnight cannot be paid after it', () => {
  const before = R.dayKey(T0);
  const late = Date.UTC(2026, 11, 19, 19, 30); // 00:30 next day in Kazakhstan
  assert.equal(R.earn(R.emptyWallet(), {reason: 'homework', ref: before}, ctx(late)).error, 'unknown_ref');
});

test('a fixed mistake gives 3, once a day, at most 15 a day', () => {
  const keys = ['lesson:stone-botai:main', 'lesson:stone-botai:practice', 'ent:soviet-12', 'ent:ancient-1', 'lesson:saka-issyk:main', 'ent:khanate-3'];
  const {wallet, out} = run(R.emptyWallet(), keys.map(ref => ({reason: 'mistake', ref})));
  assert.deepEqual(out.map(r => r.added), [3, 3, 3, 3, 3, 0]);
  assert.equal(R.earn(wallet, {reason: 'mistake', ref: keys[0]}, ctx()).error, 'already_claimed');
  const next = R.earn(wallet, {reason: 'mistake', ref: keys[0]}, ctx(T0 + DAY));
  assert.equal(next.ok, true); assert.equal(next.added, 3);
});

test('mistake keys must look right', () => {
  const w = R.emptyWallet();
  for (const ref of ['lesson:nope:main', 'lesson:stone-botai:activity', 'ent:mars-1', 'ent:soviet-1234', 'soviet-1', '', 5])
    assert.equal(R.earn(w, {reason: 'mistake', ref}, ctx()).error, 'unknown_ref', String(ref));
  assert.equal(R.earn(w, {reason: 'mistake', ref: 'ent:soviet-12'}, ctx()).ok, true);
});

test('homework and mistakes share the daily cap of 100', () => {
  const {wallet} = run(R.emptyWallet(), lessons.slice(0, 9).map(ref => ({reason: 'lesson', ref})));
  const h = R.earn(wallet, {reason: 'homework', ref: R.dayKey(T0)}, ctx());
  assert.equal(h.added, 10); assert.equal(h.capped, true);
  const m = R.earn(h.wallet, {reason: 'mistake', ref: 'ent:soviet-12'}, ctx());
  assert.equal(m.ok, true); assert.equal(m.added, 0);
});

test('fact cards and the topic game are games; a term from the cards is a mistake key', () => {
  const w = R.emptyWallet();
  assert.equal(R.earn(w, {reason: 'game', ref: 'cards'}, ctx()).added, 5);
  assert.equal(R.earn(w, {reason: 'game', ref: 'topic'}, ctx()).added, 5);
  assert.equal(R.earn(w, {reason: 'mistake', ref: 'term:saka-issyk:2'}, ctx()).added, 3);
  for (const ref of ['term:nope:2', 'term:saka-issyk:x', 'term:saka-issyk:', 'term:saka-issyk:100'])
    assert.equal(R.earn(w, {reason: 'mistake', ref}, ctx()).error, 'unknown_ref', ref);
});

test('the class battle pays game coins', () => {
  for (const ref of ['battle-day', 'battle-live']) assert.equal(R.earn(R.emptyWallet(), {reason: 'game', ref}, {now: T0, lessonIds, unitIds}).ok, true, ref);
});

test('clothes for the hero are bought like any other look', () => {
  const r = R.buy({...R.emptyWallet(), balance: 150}, {item: 'wear-tymak', id: 'buy-tymak-1'}, {catalog});
  assert.equal(r.ok, true);
  assert.equal(r.wallet.balance, 50);
  assert.deepEqual(r.wallet.owned, ['wear-tymak']);
});

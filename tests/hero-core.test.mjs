/* The student's hero: one description of the clothes for the site, the shop, the server and the 3D cities. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import '../shop-catalog.js';
import '../hero-core.js';

const H = globalThis.SANA_HERO_CORE;
const catalog = globalThis.SANA_SHOP_CATALOG;
const PRICES = {'wear-saukele': 200, 'wear-dulyga': 150, 'wear-tymak': 100, 'wear-borik': 80, 'wear-sauyt': 200, 'wear-kamzol': 150,
  'wear-shapan': 120, 'wear-heels': 80, 'wear-boots': 60, 'wear-bow': 150, 'wear-sholpy': 100, 'wear-belt': 60};
const store = data => ({getItem: k => k in data ? data[k] : null});

test('twelve clothes are sold, each at its price and in the shop catalog', () => {
  const sold = H.ITEMS.filter(i => !i.starter);
  assert.deepEqual(Object.fromEntries(sold.map(i => [i.id, i.price])), PRICES);
  for (const item of sold) {
    const entry = catalog.find(c => c.id === item.id);
    assert.ok(entry, item.id);
    assert.equal(entry.kind, 'wear');
    assert.equal(entry.price, item.price);
  }
  assert.equal(catalog.filter(c => c.kind === 'wear').length, 12);
});

test('starter clothes are free and dress a boy and a girl', () => {
  assert.deepEqual(H.starter('boy'), {head: 'start-kalpak', body: 'start-shapan', feet: 'start-etik', extra: ''});
  assert.deepEqual(H.starter('girl'), {head: 'start-takiya', body: 'start-koilek', feet: 'start-etik', extra: ''});
  assert.ok(H.ITEMS.filter(i => i.starter).every(i => i.price === 0));
});

test('every item has a slot, three languages and a 3D model', () => {
  for (const i of H.ITEMS) {
    assert.ok(H.SLOTS.includes(i.slot), i.id);
    for (const l of ['kk', 'ru', 'en']) { assert.ok(i.name[l], i.id + ' name ' + l); assert.ok(i.text[l], i.id + ' text ' + l); }
    assert.ok(H.MODEL_KEYS.includes(i.model.key), i.id);
    assert.equal(typeof i.model.color, 'number', i.id);
    assert.match(i.svg, /^<(path|g|circle|rect)/, i.id);
  }
});

test('an item not bought is replaced by the starter one', () => {
  const look = {sex: 'girl', outfit: {head: 'wear-saukele', body: 'wear-kamzol', feet: 'start-etik', extra: 'wear-sholpy'}};
  assert.deepEqual(H.normalize(look, []).outfit, {head: 'start-takiya', body: 'start-koilek', feet: 'start-etik', extra: ''});
  assert.deepEqual(H.normalize(look, ['wear-saukele', 'wear-sholpy']).outfit,
    {head: 'wear-saukele', body: 'start-koilek', feet: 'start-etik', extra: 'wear-sholpy'});
});

test('an item in the wrong slot or unknown is replaced', () => {
  const h = H.normalize({sex: 'boy', outfit: {head: 'wear-sauyt', body: 'nope', feet: 'start-kalpak', extra: 'wear-belt'}}, ['wear-sauyt', 'wear-belt']);
  assert.deepEqual(h.outfit, {head: 'start-kalpak', body: 'start-shapan', feet: 'start-etik', extra: 'wear-belt'});
});

test('any hero may wear any item', () => {
  assert.equal(H.normalize({sex: 'boy', outfit: {head: 'start-takiya'}}, []).outfit.head, 'start-takiya');
  assert.equal(H.normalize({sex: 'girl', outfit: {body: 'wear-sauyt'}}, ['wear-sauyt']).outfit.body, 'wear-sauyt');
});

test('broken data gives a safe hero', () => {
  for (const bad of [null, undefined, 'x', 7, [], {sex: 'x', skin: 9, outfit: 'y'}]) {
    const h = H.normalize(bad, null);
    assert.equal(h.sex, 'boy');
    assert.equal(h.skin, 1);
    assert.equal(h.name, '');
    assert.deepEqual(h.outfit, H.starter('boy'));
  }
  assert.equal(H.normalize({skin: 2}).skin, 2);
  const long = H.normalize({name: '  <b>' + 'я'.repeat(40) + '\u0000 '}).name;
  assert.ok(long.length <= H.NAME_MAX);
  assert.ok(!/[\u0000]/.test(long));
});

test('the drawing holds every worn item and never the name', () => {
  const h = H.normalize({sex: 'girl', name: 'Айым', outfit: {head: 'wear-tymak', extra: 'wear-bow'}}, ['wear-tymak', 'wear-bow']);
  const svg = H.figureSvg(h);
  assert.match(svg, /^<svg[^>]*viewBox="0 0 200 320"/);
  for (const id of Object.values(h.outfit).filter(Boolean)) assert.ok(svg.includes(H.ITEMS.find(i => i.id === id).svg), id);
  assert.ok(!svg.includes('Айым'));
  assert.ok(svg.includes(H.SKINS[1]));
  assert.match(H.bustSvg(h), /^<svg[^>]*class="hero-bust"/);
  assert.match(H.itemSvg('wear-boots'), /^<svg/);
  assert.equal(H.itemSvg('nope'), '');
});

test('fromStorage reads the hero and what was bought', () => {
  const hero = {sex: 'girl', skin: 0, outfit: {head: 'wear-saukele', extra: 'wear-bow'}};
  const atlas = JSON.stringify({look: {hero}});
  assert.equal(H.fromStorage(store({})), null);
  assert.equal(H.fromStorage(store({'tarih-atlas-v1': '{bad'})), null);
  assert.equal(H.fromStorage(store({'tarih-atlas-v1': JSON.stringify({look: {}})})), null);
  const guest = H.fromStorage(store({'tarih-atlas-v1': atlas, 'sana-coins-v1': JSON.stringify({owned: ['wear-saukele']})}));
  assert.equal(guest.outfit.head, 'wear-saukele');
  assert.equal(guest.outfit.extra, '');
  const account = H.fromStorage(store({'tarih-atlas-v1': atlas, 'sana-coins-v1': JSON.stringify({owned: ['wear-saukele']}),
    'sana-coins-owned': JSON.stringify(['wear-bow'])}));
  assert.equal(account.outfit.head, 'start-takiya');
  assert.equal(account.outfit.extra, 'wear-bow');
  assert.equal(H.fromStorage({getItem() { throw new Error('blocked'); }}), null);
});

test('lesson links point to real lessons', () => {
  const window = {};
  const ctx = vm.createContext({window});
  for (const n of ['lessons', 'early', 'late', 'culture', 'new-sections', 'activity-bank', 'history-sources', 'curriculum'])
    vm.runInContext(fs.readFileSync(new URL(`../${n}.js`, import.meta.url), 'utf8'), ctx);
  for (const i of H.ITEMS) if (i.lesson) assert.ok(window.TARIH_COURSE.lessonLocation.has(i.lesson), i.id + ' → ' + i.lesson);
});

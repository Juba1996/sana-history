/* The living picture (living.js): what may move in the painted night, read from pixels. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const window = {}, page = {querySelector: () => null, querySelectorAll: () => [], documentElement: {classList: {toggle() {}}}};
vm.runInNewContext(fs.readFileSync(new URL('../living.js', import.meta.url), 'utf8'), {window, document: page, navigator: {}, localStorage: {getItem: () => null, setItem() {}}, matchMedia: () => ({matches: false})});

test('the sky flows along its strokes, a star and the ground stand still, the star glows', () => {
  const w = 60, h = 50, px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, star = (x - 45) ** 2 + (y - 10) ** 2 <= 9, stroke = Math.floor(y / 3) % 2;
    px.set(star ? [250, 220, 90, 255] : y < 21 ? [20, 60 + stroke * 70, 160, 255] : [150, 120, 110, 255], i);
  }
  const out = window.SANA_LIVING.map(px, w, h), at = (x, y) => [...out.slice((y * w + x) * 4, (y * w + x) * 4 + 4)], speed = p => Math.hypot(p[0] - 128, p[1] - 128);
  const sky = at(15, 9);
  assert.ok(speed(sky) > 90, `sky ${sky}`);
  assert.ok(Math.abs(sky[0] - 128) > 5 * Math.abs(sky[1] - 128), 'level strokes flow sideways');
  for (const [x, y] of [[45, 10], [41, 10], [45, 14]]) assert.ok(speed(at(x, y)) < 8, `star ${x} ${y}: ${at(x, y)}`);
  assert.ok(at(45, 10)[2] > 200 && sky[2] < 5);
  assert.ok(speed(at(15, 40)) < 3);
});

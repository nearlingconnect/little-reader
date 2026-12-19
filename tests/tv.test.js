import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ITEMS, findRound, gesture, tvLines } from '../src/tv/data.js';
import { seeded } from '../src/scheduler.js';
import { voiceKey } from '../src/voicekeys.js';

test('TV items have unique ids and enough movers and hiders', () => {
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
  assert.ok(ITEMS.filter((i) => i.move).length >= 8);
  assert.ok(ITEMS.filter((i) => i.hides).length >= 6);
});

test('a find round has the target and three other pictures', () => {
  const rng = seeded(3);
  for (const t of ITEMS) {
    const round = findRound(t, rng);
    assert.equal(round.length, 4);
    assert.equal(new Set(round.map((i) => i.id)).size, 4);
    assert.ok(round.includes(t));
  }
});

test('gestures: tap, sideways, up, down, and swipes from the screen edge are ignored', () => {
  const at = (x, y) => ({ x, y });
  assert.equal(gesture(at(300, 200), at(305, 204), 844), 'tap');
  assert.equal(gesture(at(500, 200), at(300, 210), 844), 'next');
  assert.equal(gesture(at(300, 200), at(500, 210), 844), 'next');
  assert.equal(gesture(at(300, 300), at(310, 150), 844), 'again');
  assert.equal(gesture(at(300, 100), at(310, 260), 844), 'reveal');
  assert.equal(gesture(at(5, 200), at(300, 200), 844), null);
  assert.equal(gesture(at(840, 200), at(500, 200), 844), null);
});

test('every TV line has a recorded clip', () => {
  const index = JSON.parse(fs.readFileSync(new URL('../assets/voice/index.json', import.meta.url)));
  const missing = tvLines().filter((l) => !index.lines[voiceKey(l)]);
  assert.deepEqual(missing, []);
});

test('every TV item has a picture', () => {
  const missing = ITEMS.filter((i) => !fs.existsSync(new URL(`../assets/tv/${i.id}.webp`, import.meta.url))).map((i) => i.id);
  assert.deepEqual(missing, []);
});

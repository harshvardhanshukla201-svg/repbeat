import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlaylist } from '../src/services/playlistBuilder.js';

const song = (title, energy, fields = {}) => ({ title, energy, durationSec: 180, proven: true, ...fields });
const block = (type, minutes, label = type) => ({ type, minutes, label });
const first = () => 0; // always picks the first option
const titles = (result) => result.entries.map((entry) => entry.song.title);

describe('buildPlaylist', () => {
  test('matches song energy to each block', () => {
    const songs = [song('soft', 1), song('mid', 3), song('hype', 5)];
    const result = buildPlaylist([block('warmup', 3), block('heavy', 3), block('light', 3), block('cooldown', 3)], songs, { random: first });
    assert.deepEqual(titles(result), ['soft', 'hype', 'mid', 'soft']);
  });

  test('never plays a new song in a heavy block, even at energy 5', () => {
    const songs = [song('new', 5, { proven: false }), song('known', 4)];
    for (let i = 0; i < 20; i += 1) {
      assert.ok(!titles(buildPlaylist([block('heavy', 30)], songs)).includes('new'));
    }
  });

  test('allows new songs in other blocks', () => {
    const result = buildPlaylist([block('warmup', 3)], [song('new', 1, { proven: false })], { random: first });
    assert.deepEqual(titles(result), ['new']);
  });

  test('repeats hype songs instead of using softer ones, never twice in a row', () => {
    const songs = [song('a', 5), song('b', 4), song('soft', 2)];
    const result = buildPlaylist([block('heavy', 15)], songs, { random: first });
    assert.deepEqual(titles(result), ['a', 'b', 'a', 'b', 'a']);
    assert.deepEqual(result.entries.map((e) => e.isRepeat), [false, false, true, true, true]);
    assert.match(result.warnings[0], /9 min of repeats/);
  });

  test('plays every matching song once before repeating any', () => {
    const songs = ['a', 'b', 'c', 'd'].map((t) => song(t, 5));
    const played = titles(buildPlaylist([block('heavy', 12)], songs));
    assert.equal(new Set(played).size, 4);
  });

  test('repeats back to back only when there is a single choice', () => {
    assert.deepEqual(titles(buildPlaylist([block('heavy', 6)], [song('only', 5)], { random: first })), ['only', 'only']);
  });

  test('ends a block with the best-fitting song', () => {
    const songs = [song('long', 5, { durationSec: 400 }), song('fits', 5, { durationSec: 120 })];
    assert.deepEqual(titles(buildPlaylist([block('heavy', 2)], songs, { random: first })), ['fits']);
  });

  test('an overrun does not push later blocks out of step', () => {
    const songs = [song('soft', 1, { durationSec: 200 }), song('hype', 5, { durationSec: 100 })];
    const { entries } = buildPlaylist([block('warmup', 3), block('heavy', 5)], songs, { random: first });
    const last = entries.at(-1);
    // Planned total is 480 seconds.
    assert.ok(Math.abs(last.startSec + last.song.durationSec - 480) <= 45);
  });

  test('starts heavy music a little early rather than a lot late', () => {
    const songs = [
      song('soft a', 1, { durationSec: 200 }),
      song('soft b', 1, { durationSec: 200 }),
      song('soft c', 1, { durationSec: 200 }),
      song('hype', 5),
    ];
    // 80 of 480 seconds are left after two songs. A third would run 120 over.
    const { entries } = buildPlaylist([block('warmup', 8), block('heavy', 3)], songs, { random: first });
    const heavy = entries.find((entry) => entry.blockIndex === 1);
    assert.equal(heavy.startSec, 400);
  });

  test('gives every block at least one song, even a very short block', () => {
    const songs = [song('soft', 1, { durationSec: 600 }), song('hype', 5)];
    const { entries } = buildPlaylist([block('warmup', 1), block('heavy', 1)], songs, { random: first });
    assert.deepEqual(entries.map((entry) => entry.blockIndex), [0, 1]);
  });

  test('uses the closest energy when nothing matches, and says so', () => {
    const result = buildPlaylist([block('warmup', 3)], [song('hype', 5), song('mid', 3)], { random: first });
    assert.deepEqual(titles(result), ['mid']);
    assert.match(result.warnings[0], /closest/);
  });

  test('leaves a heavy block silent without proven songs, and keeps later times right', () => {
    const result = buildPlaylist([block('heavy', 10), block('cooldown', 3)], [song('new', 1, { proven: false })], { random: first });
    assert.equal(result.entries[0].blockIndex, 1);
    assert.equal(result.entries[0].startSec, 600);
    assert.match(result.warnings[0], /no music.*proven/);
  });

  test('plays the songs picked for a workout first, then fills up from the library', () => {
    const songs = [song('a', 5), song('b', 5), song('mine', 5)];
    const result = buildPlaylist([block('heavy', 9)], songs, { random: () => 0, picks: [songs[2]] });
    assert.deepEqual(titles(result), ['mine', 'a', 'b']);
    assert.match(result.entries[0].reason, /^You picked this one/);
  });

  test('a pick still has to follow the rules, and says so when it cannot play', () => {
    const songs = [song('known', 5), song('new pick', 5, { proven: false })];
    const result = buildPlaylist([block('heavy', 3)], songs, { picks: [songs[1]] });
    assert.deepEqual(titles(result), ['known']);
    assert.match(result.warnings.at(-1), /new pick/);
  });
});

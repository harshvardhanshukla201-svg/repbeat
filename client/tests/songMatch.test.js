import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickMatch } from '../src/songMatch.js';

const song = { title: 'Part of Me (Hardstyle)', durationSec: 180 };

test('picks the version whose length is closest', () => {
  const results = [
    { id: 'original', title: 'Part Of Me', durationSec: 194 },
    { id: 'hardstyle', title: 'PART OF ME - Hardstyle', durationSec: 181 },
  ];
  assert.equal(pickMatch(song, results).id, 'hardstyle');
});

test('refuses a song with the right title but a very different length', () => {
  assert.equal(pickMatch(song, [{ title: 'Part of Me', durationSec: 216 }]), null);
});

test('refuses a different title, even if the length is the same', () => {
  assert.equal(pickMatch(song, [{ title: 'Firework', durationSec: 180 }]), null);
  assert.equal(pickMatch(song, []), null);
});

test('works for titles that are not in English letters', () => {
  assert.equal(pickMatch({ title: '紅蓮華', durationSec: 238 }, [{ title: '紅蓮華', durationSec: 237 }]).title, '紅蓮華');
  assert.equal(pickMatch({ title: '!!!', durationSec: 238 }, [{ title: 'Anything', durationSec: 238 }]), null);
});

import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp();
const MISSING_ID = '000000000000000000000000';
const SONG = { title: 'Iron Kick', artist: 'Sample', durationSec: 200, energy: 5, proven: true };
const WORKOUT = { name: 'Leg day', blocks: [{ label: 'Squats', type: 'heavy', minutes: 10 }] };
let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});
beforeEach(() => Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany())));

const post = async (path, body) => (await request(app).post(path).send(body).expect(201)).body;

describe('songs', () => {
  test('create, list, update and delete', async () => {
    const song = await post('/api/songs', { ...SONG, title: '  Iron Kick ', proven: undefined });
    assert.equal(song.title, 'Iron Kick');
    assert.equal(song.proven, false);

    const updated = await request(app).patch(`/api/songs/${song._id}`).send({ proven: true }).expect(200);
    assert.equal(updated.body.proven, true);
    assert.equal(updated.body.title, 'Iron Kick');

    await request(app).delete(`/api/songs/${song._id}`).expect(204);
    assert.deepEqual((await request(app).get('/api/songs').expect(200)).body, []);
  });

  test('rejects invalid songs with a message for each field', async () => {
    const res = await request(app).post('/api/songs').send({ title: ' ', durationSec: 5, energy: 6 }).expect(400);
    assert.deepEqual(Object.keys(res.body.error.fields).sort(), ['durationSec', 'energy', 'title']);
    await request(app).post('/api/songs').send({ ...SONG, energy: 4.5 }).expect(400);
    await request(app).post('/api/songs').send({ ...SONG, durationSec: 'long' }).expect(400);
  });
});

test('a song can remember its Spotify track, but nothing else', async () => {
  const spotifyUri = 'spotify:track:4uLU6hMCjMI75M1A2tKUQC';
  const song = await post('/api/songs', SONG);
  assert.equal(song.spotifyUri, '');
  const updated = await request(app).patch(`/api/songs/${song._id}`).send({ spotifyUri }).expect(200);
  assert.equal(updated.body.spotifyUri, spotifyUri);
  await request(app).patch(`/api/songs/${song._id}`).send({ spotifyUri: 'https://example.com' }).expect(400);
  await request(app).patch(`/api/songs/${song._id}`).send({ spotifyUri: '' }).expect(200);
});

test('a song keeps its album cover, and only accepts https links', async () => {
  const song = await post('/api/songs', { ...SONG, artworkUrl: 'https://a.test/cover.jpg' });
  assert.equal(song.artworkUrl, 'https://a.test/cover.jpg');
  await request(app).patch(`/api/songs/${song._id}`).send({ artworkUrl: 'javascript:alert(1)' }).expect(400);
});

describe('song search', () => {
  // Replaces the call to Apple, so tests never depend on the internet.
  const fakeApple = (t, reply) => {
    const fake = t.mock.method(globalThis, 'fetch', reply);
    t.mock.method(console, 'error', () => {});
    return fake;
  };

  test('returns only the details RepBeat needs', async (t) => {
    const track = { trackId: 1, trackName: 'Goku Hardstyle', artistName: 'Sample', trackTimeMillis: 214600, price: 9, artworkUrl100: 'https://a.test/100x100bb.jpg' };
    const tooLong = { ...track, trackId: 2, trackTimeMillis: 9_000_000 };
    const fake = fakeApple(t, async () => Response.json({ results: [track, tooLong] }));
    const res = await request(app).get('/api/songs/search').query({ term: 'goku & vegeta' }).expect(200);
    assert.deepEqual(res.body, [{ id: 1, title: 'Goku Hardstyle', artist: 'Sample', durationSec: 215, artworkUrl: 'https://a.test/600x600bb.jpg' }]);
    assert.equal(new URL(fake.mock.calls[0].arguments[0]).searchParams.get('term'), 'goku & vegeta');
  });

  test('returns an empty list when nothing matches', async (t) => {
    fakeApple(t, async () => Response.json({ results: [] }));
    assert.deepEqual((await request(app).get('/api/songs/search?term=zzzz').expect(200)).body, []);
  });

  test('explains when Apple is unreachable or refuses', async (t) => {
    fakeApple(t, async () => { throw new Error('offline'); });
    const res = await request(app).get('/api/songs/search?term=goku').expect(502);
    assert.match(res.body.error.message, /type the details yourself/);
    globalThis.fetch.mock.mockImplementation(async () => new Response('', { status: 403 }));
    await request(app).get('/api/songs/search?term=goku').expect(502);
  });

  test('rejects an empty search without calling Apple', async (t) => {
    const fake = fakeApple(t, async () => Response.json({ results: [] }));
    await request(app).get('/api/songs/search?term=%20').expect(400);
    assert.equal(fake.mock.callCount(), 0);
  });
});

describe('workouts', () => {
  test('create, update and delete with embedded blocks', async () => {
    const workout = await post('/api/workouts', WORKOUT);
    const blocks = [{ label: 'Walk', type: 'warmup', minutes: 5 }, ...WORKOUT.blocks];
    const res = await request(app).patch(`/api/workouts/${workout._id}`).send({ blocks }).expect(200);
    assert.deepEqual(res.body.blocks, blocks);
    await request(app).delete(`/api/workouts/${workout._id}`).expect(204);
  });

  test('rejects missing or invalid blocks', async () => {
    await request(app).post('/api/workouts').send({ name: 'Empty' }).expect(400);
    const res = await request(app)
      .post('/api/workouts')
      .send({ name: 'Bad', blocks: [{ label: 'X', type: 'dance', minutes: 0 }] })
      .expect(400);
    assert.deepEqual(Object.keys(res.body.error.fields).sort(), ['blocks.0.minutes', 'blocks.0.type']);
  });

  test('copy workout returns 201 with new name and different id', async () => {
    const workout = await post('/api/workouts', WORKOUT);

    const copyRes = await request(app)
      .post(`/api/workouts/${workout._id}/copy`)
      .expect(201);

    assert.equal(copyRes.body.name, 'Leg day (copy)');
    assert.deepEqual(copyRes.body.blocks, WORKOUT.blocks);
    assert.notEqual(copyRes.body._id, workout._id);
  });

  test('editing the copy does not affect the original', async () => {
    const workout = await post('/api/workouts', WORKOUT);
    const copyRes = await request(app)
      .post(`/api/workouts/${workout._id}/copy`)
      .expect(201);
    const copyId = copyRes.body._id;

    await request(app)
      .patch(`/api/workouts/${copyId}`)
      .send({ name: 'Edited copy', blocks: [{ label: 'Running', type: 'light', minutes: 30 }] })
      .expect(200);

    const list = await request(app).get('/api/workouts').expect(200);
    const original = list.body.find((w) => w._id === workout._id);
    const copy = list.body.find((w) => w._id === copyId);

    assert.equal(original.name, 'Leg day');
    assert.deepEqual(original.blocks, WORKOUT.blocks);
    assert.equal(copy.name, 'Edited copy');
    assert.deepEqual(copy.blocks, [{ label: 'Running', type: 'light', minutes: 30 }]);
  });

  test('copying non-existent workout id returns 404 and creates nothing', async () => {
    await request(app).post(`/api/workouts/${MISSING_ID}/copy`).expect(404);

    const allWorkouts = await request(app).get('/api/workouts').expect(200);
    assert.equal(allWorkouts.body.length, 0);
  });
});

describe('playlists', () => {
  test('generates and saves a playlist', async () => {
    await post('/api/songs', SONG);
    const workout = await post('/api/workouts', WORKOUT);
    const playlist = await post(`/api/workouts/${workout._id}/playlists`);
    assert.equal(playlist.entries.length, 3);
    assert.equal(playlist.entries[0].title, 'Iron Kick');
    const saved = await request(app).get(`/api/playlists/${playlist._id}`).expect(200);
    assert.deepEqual(saved.body, playlist);
    await request(app).delete(`/api/playlists/${playlist._id}`).expect(204);
  });

  test('keeps its snapshot after the song and workout are changed or deleted', async () => {
    const song = await post('/api/songs', SONG);
    const workout = await post('/api/workouts', WORKOUT);
    const playlist = await post(`/api/workouts/${workout._id}/playlists`);
    await request(app).delete(`/api/songs/${song._id}`).expect(204);
    await request(app).patch(`/api/workouts/${workout._id}`).send({ name: 'Arms' }).expect(200);
    const list = await request(app).get('/api/playlists').expect(200);
    assert.deepEqual(list.body, [playlist]);
  });

  test('explains when no song can be used', async () => {
    await post('/api/songs', { ...SONG, proven: false });
    const workout = await post('/api/workouts', WORKOUT);
    await request(app).post(`/api/workouts/${workout._id}/playlists`).expect(409);
    await request(app).post(`/api/workouts/${MISSING_ID}/playlists`).expect(404);
  });
});

describe('weekly splits', () => {
  test('every split has a source and valid days', async () => {
    const splits = (await request(app).get('/api/splits').expect(200)).body;
    assert.ok(splits.length >= 5);
    for (const split of splits) {
      assert.match(split.source.url, /^https:/);
      await post(`/api/splits/${split.id}/workouts`); // saving checks every block
    }
  });

  test('adds the training days in order, once, and puts back a missing day', async () => {
    const days = await post('/api/splits/ppl/workouts');
    assert.deepEqual(days.map((d) => d.day), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(days[0].blocks[1], { label: 'Barbell bench press', type: 'heavy', minutes: 12, detail: '4 × 5' });

    await request(app).patch(`/api/workouts/${days[1]._id}`).send({ name: 'My pull' }).expect(200);
    await request(app).delete(`/api/workouts/${days[0]._id}`).expect(204);
    const again = await post('/api/splits/ppl/workouts');
    assert.deepEqual(again.map((d) => d.name).slice(0, 2), ['Push A', 'My pull']);
    assert.equal((await request(app).get('/api/workouts')).body.length, 6);
  });

  test('removing a split keeps other workouts', async () => {
    await post('/api/workouts', WORKOUT);
    await post('/api/splits/ppl/workouts');
    await request(app).delete('/api/splits/ppl/workouts').expect(204);
    assert.deepEqual((await request(app).get('/api/workouts')).body.map((w) => w.name), ['Leg day']);
    await request(app).post('/api/splits/nope/workouts').expect(404);
  });

  test('songs picked for a day play first, and leave the day when deleted', async () => {
    for (const title of ['One', 'Two', 'Three']) await post('/api/songs', { ...SONG, title });
    const mine = await post('/api/songs', { ...SONG, title: 'Mine' });
    const workout = await post('/api/workouts', { ...WORKOUT, songs: [mine._id] });
    const playlist = await post(`/api/workouts/${workout._id}/playlists`);
    assert.equal(playlist.entries[0].title, 'Mine');
    await request(app).delete(`/api/songs/${mine._id}`).expect(204);
    assert.deepEqual((await request(app).get('/api/workouts')).body[0].songs, []);
  });
});

describe('errors', () => {
  test('bad ids, unknown routes and broken JSON', async () => {
    await request(app).get('/api/playlists/nope').expect(400);
    await request(app).get(`/api/playlists/${MISSING_ID}`).expect(404);
    await request(app).get('/api/nope').expect(404);
    const res = await request(app).post('/api/songs').set('Content-Type', 'application/json').send('{oops').expect(400);
    assert.equal(res.body.error.message, 'Request body is not valid JSON');
  });
});

import { Song } from '../models/Song.js';
import { Workout } from '../models/Workout.js';
import { findOrFail, pick } from '../helpers.js';

const FIELDS = ['title', 'artist', 'durationSec', 'energy', 'proven', 'spotifyUri', 'artworkUrl'];

export async function listSongs(req, res) {
  res.json(await Song.find().sort({ energy: -1, title: 1 }));
}

export async function createSong(req, res) {
  res.status(201).json(await Song.create(pick(req.body, FIELDS)));
}

export async function updateSong(req, res) {
  const song = await findOrFail(Song, req.params.id);
  song.set(pick(req.body, FIELDS));
  res.json(await song.save());
}

// Old playlists keep their own copy of the song, so nothing else changes.
export async function deleteSong(req, res) {
  const song = await findOrFail(Song, req.params.id);
  await song.deleteOne();
  await Workout.updateMany({ songs: song._id }, { $pull: { songs: song._id } });
  res.status(204).end();
}

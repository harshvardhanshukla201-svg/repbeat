import { Playlist } from '../models/Playlist.js';
import { Song } from '../models/Song.js';
import { Workout } from '../models/Workout.js';
import { ApiError } from '../middleware/errors.js';
import { findOrFail } from '../helpers.js';
import { buildPlaylist } from '../services/playlistBuilder.js';

export async function createPlaylist(req, res) {
  const workout = await findOrFail(Workout, req.params.id);
  const songs = await Song.find().lean();
  const { blocks, name } = workout.toObject();
  const picks = songs.filter((song) => workout.songs.some((id) => id.equals(song._id)));

  const { entries, warnings } = buildPlaylist(blocks, songs, { picks });
  if (entries.length === 0) {
    throw new ApiError(409, 'None of your songs can be used for this workout yet. Add some songs first.');
  }

  const playlist = await Playlist.create({
    workout: workout._id,
    workoutName: name,
    blocks,
    warnings,
    // Copy the song details instead of only linking to the song.
    entries: entries.map(({ song, ...entry }) => ({
      ...entry,
      song: song._id,
      title: song.title,
      artist: song.artist,
      durationSec: song.durationSec,
      energy: song.energy,
      proven: song.proven,
    })),
  });
  res.status(201).json(playlist);
}

export async function listPlaylists(req, res) {
  res.json(await Playlist.find().sort({ createdAt: -1 }).limit(50));
}

export async function getPlaylist(req, res) {
  res.json(await findOrFail(Playlist, req.params.id));
}

export async function deletePlaylist(req, res) {
  const playlist = await findOrFail(Playlist, req.params.id);
  await playlist.deleteOne();
  res.status(204).end();
}

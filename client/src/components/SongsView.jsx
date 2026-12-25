import { useCallback, useEffect, useState } from 'react';
import { songsApi } from '../api.js';
import { deleteAudio, listAudioIds, saveAudio } from '../audioStore.js';
import { ENERGY_NAMES, formatTime } from '../format.js';
import { findOnSpotify, spotifyLink, useSpotifyConnected } from '../spotify.js';
import Dialog from './Dialog.jsx';
import EnergyPlate from './EnergyPlate.jsx';
import SongForm from './SongForm.jsx';

export default function SongsView({ songs, reload, runAction }) {
  const [editing, setEditing] = useState(null); // a song, 'new', or null
  const [audioIds, setAudioIds] = useState([]);

  const loadAudioIds = useCallback(() => listAudioIds().then(setAudioIds, () => setAudioIds([])), []);
  useEffect(() => {
    loadAudioIds();
  }, [loadAudioIds]);

  const connected = useSpotifyConnected();
  const [matchNote, setMatchNote] = useState('');
  const unmatched = songs.filter((song) => !song.spotifyUri);
  const isNew = editing === 'new';
  const levels = [5, 4, 3, 2, 1].filter((level) => songs.some((song) => song.energy === level));

  async function saveSong(values, file) {
    const saved = isNew ? await songsApi.create(values) : await songsApi.update(editing._id, values);
    // From here on, saving again must update this song, not create a second one.
    setEditing(saved);
    if (file) {
      await saveAudio(saved._id, file).catch(() => {
        throw new Error('The song was saved, but this browser could not store the audio file.');
      });
    }
    await Promise.all([reload(), loadAudioIds()]);
    setEditing(null);
  }

  async function matchSongs() {
    let found = 0;
    await runAction(async () => {
      for (const [index, song] of unmatched.entries()) {
        setMatchNote(`Looking for song ${index + 1} of ${unmatched.length}…`);
        const spotifyUri = await findOnSpotify(song);
        if (spotifyUri) {
          await songsApi.update(song._id, { spotifyUri });
          found += 1;
        }
      }
    });
    setMatchNote(`Found ${found} of ${unmatched.length}. For the rest, select Edit and search.`);
  }

  function removeSong(song) {
    if (!window.confirm(`Delete "${song.title}"? Playlists you already made will keep it.`)) return;
    runAction(async () => {
      await songsApi.remove(song._id);
      await deleteAudio(song._id).catch(() => {});
    });
  }

  return (
    <section>
      <div className="section-header">
        <h2 className="page-title">Songs</h2>
        <button className="primary" onClick={() => setEditing('new')}>Add song</button>
      </div>

      {connected && (unmatched.length > 0 || matchNote) && (
        <div className="match-bar">
          <p role="status">{matchNote || `${unmatched.length} of your songs are not linked to Spotify yet.`}</p>
          {!matchNote && <button onClick={matchSongs}>Find them on Spotify</button>}
        </div>
      )}

      {songs.length === 0 && <p className="empty">No songs yet. Start with one you always lift to.</p>}

      {levels.map((level) => (
        <section key={level} className="shelf">
          <h3 className="shelf-title">{ENERGY_NAMES[level]}</h3>
          <ul className="records">
            {songs.filter((song) => song.energy === level).map((song) => (
              <li key={song._id} className="record" style={{ viewTransitionName: `song-${song._id}` }}>
                <EnergyPlate energy={song.energy} className="plate-big" />
                <div className="record-text">
                  <h4>{song.title}</h4>
                  <p className="muted">
                    {[song.artist, formatTime(song.durationSec), audioIds.includes(song._id) && 'has audio']
                      .filter(Boolean)
                      .join(', ')}
                    {connected && song.spotifyUri && <> <a href={spotifyLink(song.spotifyUri)} target="_blank" rel="noreferrer">Spotify</a></>}
                  </p>
                </div>
                <div className="actions">
                  <button
                    aria-pressed={song.proven}
                    title={song.proven ? 'Can play during heavy sets' : 'Will not play during heavy sets'}
                    onClick={() => runAction(() => songsApi.update(song._id, { proven: !song.proven }))}
                  >
                    {song.proven ? 'Proven' : 'New'}
                  </button>
                  <button onClick={() => setEditing(song)}>Edit</button>
                  <button onClick={() => removeSong(song)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {editing && (
        <Dialog title={isNew ? 'Add song' : 'Edit song'} onClose={() => { setEditing(null); reload(); }}>
          <SongForm
            song={isNew ? null : editing}
            hasAudio={audioIds.includes(editing._id)}
            onSubmit={saveSong}
          />
        </Dialog>
      )}
    </section>
  );
}

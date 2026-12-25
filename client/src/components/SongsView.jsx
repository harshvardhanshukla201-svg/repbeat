import { useCallback, useEffect, useState } from 'react';
import { PencilSimpleIcon, PlusIcon, SealCheckIcon } from '@phosphor-icons/react';
import { songsApi } from '../api.js';
import { deleteAudio, listAudioIds, saveAudio } from '../audioStore.js';
import { ENERGY_NAMES, formatTime } from '../format.js';
import { findOnSpotify, spotifyLink, useSpotifyConnected } from '../spotify.js';
import Cover from './Cover.jsx';
import DeleteButton from './DeleteButton.jsx';
import Dialog from './Dialog.jsx';
import EnergyPlate from './EnergyPlate.jsx';
import PageHeader from './PageHeader.jsx';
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

  // What the list shows, after the search box and the energy filter.
  const [search, setSearch] = useState('');
  const [energy, setEnergy] = useState(null); // null shows every energy
  const wanted = search.trim().toLowerCase();
  const shown = songs.filter((song) =>
    (energy === null || song.energy === energy) && `${song.title} ${song.artist}`.toLowerCase().includes(wanted));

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
    runAction(async () => {
      await songsApi.remove(song._id);
      await deleteAudio(song._id).catch(() => {});
    });
  }

  return (
    <section>
      <PageHeader title="Songs" meta="Only proven songs play in heavy sets.">
        <button className="primary" onClick={() => setEditing('new')}><PlusIcon weight="bold" aria-hidden="true" />Add song</button>
      </PageHeader>

      {connected && (unmatched.length > 0 || matchNote) && (
        <div className="match-bar">
          <p role="status">{matchNote || `${unmatched.length} of your songs are not linked to Spotify yet.`}</p>
          {!matchNote && <button onClick={matchSongs}>Find them on Spotify</button>}
        </div>
      )}

      {songs.length === 0 && <p className="empty">No songs yet. Start with one you always lift to.</p>}

      {songs.length > 0 && (
        <div className="filters">
          <input
            type="search"
            aria-label="Search your songs"
            placeholder="Search your songs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="chips" role="group" aria-label="Filter by energy">
            <button aria-pressed={energy === null} onClick={() => setEnergy(null)}>All</button>
            {[5, 4, 3, 2, 1].map((level) => (
              <button key={level} aria-pressed={energy === level} onClick={() => setEnergy(level)}>
                <span className={`dot energy-${level}`} />{ENERGY_NAMES[level]}
              </button>
            ))}
          </div>
        </div>
      )}
      {songs.length > 0 && shown.length === 0 && <p className="empty">No songs match.</p>}

      <ul className="rows">
        {shown.map((song) => (
          <li key={song._id} className="row" style={{ viewTransitionName: `song-${song._id}` }}>
            <EnergyPlate energy={song.energy} />
            <Cover url={song.artworkUrl} />
            <div className="row-main">
              <h3>{song.title}</h3>
              <p className="muted">
                {[song.artist, audioIds.includes(song._id) && 'has audio'].filter(Boolean).join(', ')}
                {connected && song.spotifyUri && <> <a href={spotifyLink(song.spotifyUri)} target="_blank" rel="noreferrer">Open in Spotify</a></>}
              </p>
            </div>
            <span className="row-time">{formatTime(song.durationSec)}</span>
            <div className="actions">
              <button
                className="proven"
                aria-pressed={song.proven}
                title={song.proven ? 'Can play during heavy sets' : 'Will not play during heavy sets'}
                onClick={() => runAction(() => songsApi.update(song._id, { proven: !song.proven }))}
              >
                {song.proven && <SealCheckIcon weight="fill" aria-hidden="true" />}{song.proven ? 'Proven' : 'New'}
              </button>
              <button className="icon-button" aria-label={`Edit ${song.title}`} title="Edit" onClick={() => setEditing(song)}>
                <PencilSimpleIcon weight="bold" aria-hidden="true" />
              </button>
              <DeleteButton
                compact
                name={song.title}
                note="Playlists you already made will keep it."
                onDelete={() => removeSong(song)}
              />
            </div>
          </li>
        ))}
      </ul>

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

import { useState } from 'react';
import { ArrowLeftIcon, PlusIcon } from '@phosphor-icons/react';
import { songsApi, workoutsApi } from '../api.js';
import { saveAudio } from '../audioStore.js';
import { formatTime } from '../format.js';
import Cover from './Cover.jsx';
import Dialog from './Dialog.jsx';
import EnergyPlate from './EnergyPlate.jsx';
import SongForm from './SongForm.jsx';

/** Chooses the songs for one workout, from the library or by adding a new one. */
export default function DaySongs({ workout, songs, reload, onClose }) {
  const [picked, setPicked] = useState(workout.songs);
  const [addingNew, setAddingNew] = useState(songs.length === 0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const toggle = (id) =>
    setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  async function addSong(values, file) {
    const song = await songsApi.create(values);
    setPicked((current) => [...current, song._id]);
    setAddingNew(false);
    if (file) await saveAudio(song._id, file).catch(() => setError('The song was added, but this browser could not store the audio file.'));
    await reload();
  }

  async function save() {
    setSaving(true);
    try {
      await workoutsApi.update(workout._id, { songs: picked });
      await reload();
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (addingNew) {
    return (
      <Dialog key="new" title={`New song for ${workout.name}`} onClose={onClose}>
        {songs.length > 0 && (
          <button className="choose-back" onClick={() => setAddingNew(false)}>
            <ArrowLeftIcon weight="bold" aria-hidden="true" />Choose from my songs
          </button>
        )}
        <SongForm song={null} hasAudio={false} onSubmit={addSong} />
      </Dialog>
    );
  }

  return (
    <Dialog key="choose" title={`Songs for ${workout.name}`} onClose={onClose}>
      <p className="muted">These play first. Your other songs fill the time that is left.</p>
      <button className="choose-new" onClick={() => setAddingNew(true)}>
        <PlusIcon weight="bold" aria-hidden="true" />Add a new song
      </button>
      <ul className="rows song-picker">
        {songs.map((song) => (
          <li key={song._id}>
            <label className="row">
              <input type="checkbox" checked={picked.includes(song._id)} onChange={() => toggle(song._id)} />
              <EnergyPlate energy={song.energy} />
              <Cover url={song.artworkUrl} />
              <span className="row-main">
                <strong>{song.title}</strong>
                <span className="muted">
                  {[song.artist, song.energy >= 4 && !song.proven && 'not proven yet, so not in heavy sets'].filter(Boolean).join(', ')}
                </span>
              </span>
              <span className="row-time">{formatTime(song.durationSec)}</span>
            </label>
          </li>
        ))}
      </ul>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="actions dialog-actions">
        <button className="primary" disabled={saving} onClick={save}>
          {saving ? 'Saving…' : `Save ${picked.length} ${picked.length === 1 ? 'song' : 'songs'}`}
        </button>
      </div>
    </Dialog>
  );
}

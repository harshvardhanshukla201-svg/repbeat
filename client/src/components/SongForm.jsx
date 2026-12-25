import { useState } from 'react';
import { readDuration } from '../audioStore.js';
import { ENERGY_NAMES, formatTime, parseTime } from '../format.js';
import { RequestError } from '../api.js';
import { useSpotifyConnected } from '../spotify.js';
import { useForm } from '../useForm.js';
import EnergyPlate from './EnergyPlate.jsx';
import Field from './Field.jsx';
import SongSearch from './SongSearch.jsx';

export default function SongForm({ song, hasAudio, onSubmit }) {
  const connected = useSpotifyConnected();
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');

  const { values, error, saving, setValue, handleSubmit } = useForm(
    {
      title: song?.title ?? '',
      artist: song?.artist ?? '',
      length: song ? formatTime(song.durationSec) : '',
      energy: song?.energy ?? 3,
      proven: song?.proven ?? false,
      spotifyUri: song?.spotifyUri ?? '',
      artworkUrl: song?.artworkUrl ?? '',
    },
    ({ length, ...rest }) => {
      const durationSec = parseTime(length);
      if (durationSec === null) {
        const message = 'Enter the length as minutes and seconds, such as 3:45';
        throw new RequestError(message, { durationSec: message });
      }
      return onSubmit({ ...rest, durationSec }, file);
    },
  );

  async function handleFile(event) {
    const chosen = event.target.files[0];
    setFile(null);
    setFileError('');
    if (!chosen) return;
    try {
      setValue('length', formatTime(await readDuration(chosen)));
      if (!values.title) setValue('title', chosen.name.replace(/\.[^.]+$/, ''));
      setFile(chosen);
    } catch (err) {
      setFileError(err.message);
    }
  }

  function fillFromSearch(found) {
    setValue('title', found.title);
    setValue('artist', found.artist);
    setValue('length', formatTime(found.durationSec));
    setValue('spotifyUri', found.spotifyUri ?? '');
    setValue('artworkUrl', found.artworkUrl ?? '');
  }

  return (
    <>
      {/* Searching again while editing also fixes a wrong Spotify match. */}
      {(!song || connected) && <SongSearch onPick={fillFromSearch} />}
      <form onSubmit={handleSubmit}>
        <Field label="Title" error={error?.fields?.title}>
          <input value={values.title} onChange={(e) => setValue('title', e.target.value)} required maxLength={120} />
        </Field>
        <Field label="Artist (optional)" error={error?.fields?.artist}>
          <input value={values.artist} onChange={(e) => setValue('artist', e.target.value)} maxLength={120} />
        </Field>
        <Field
          label="Audio file (optional)"
          hint={hasAudio ? 'This song already has a file. Choose another to replace it.' : 'Stays in this browser and plays in live mode.'}
          error={fileError}
        >
          <input type="file" accept="audio/*" onChange={handleFile} />
        </Field>
        <Field label="Length" error={error?.fields?.durationSec}>
          <input
            value={values.length}
            onChange={(e) => setValue('length', e.target.value)}
            placeholder="3:45"
            required
          />
        </Field>
        <fieldset className="field">
          <legend className="field-label">Energy</legend>
          <div className="energy-options">
            {[1, 2, 3, 4, 5].map((level) => (
              <label key={level} title={ENERGY_NAMES[level]}>
                <input
                  type="radio"
                  name="energy"
                  checked={values.energy === level}
                  onChange={() => setValue('energy', level)}
                />
                <EnergyPlate energy={level} />
              </label>
            ))}
            <span className="muted">{ENERGY_NAMES[values.energy]}</span>
          </div>
        </fieldset>
        <label className="checkbox">
          <input type="checkbox" checked={values.proven} onChange={(e) => setValue('proven', e.target.checked)} />
          <span>
            I know this song and it works for me
            <span className="muted">Only proven songs play during heavy sets.</span>
          </span>
        </label>
        {error && !Object.keys(error.fields ?? {}).length && <p className="field-error" role="alert">{error.message}</p>}
        <button className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save song'}</button>
      </form>
    </>
  );
}

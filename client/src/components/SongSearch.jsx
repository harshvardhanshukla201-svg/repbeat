import { useState } from 'react';
import { searchSongs } from '../api.js';
import { formatTime } from '../format.js';
import { searchSpotify, useSpotifyConnected } from '../spotify.js';
import { useForm } from '../useForm.js';
import Cover from './Cover.jsx';
import Field from './Field.jsx';

/** Finds a song online so its details do not have to be typed. */
export default function SongSearch({ onPick }) {
  const connected = useSpotifyConnected();
  const [results, setResults] = useState(null); // null until the first search
  const { values, error, saving: searching, setValue, handleSubmit } = useForm(
    { term: '' },
    async ({ term }) => setResults(await (connected ? searchSpotify(term) : searchSongs(term))),
  );

  return (
    <div className="song-search">
      <form onSubmit={handleSubmit}>
        <Field label={connected ? 'Find a song on Spotify' : 'Find a song'} error={error?.message}>
          <input
            type="search"
            value={values.term}
            onChange={(e) => setValue('term', e.target.value)}
            placeholder="Goku hardstyle"
            required
            minLength={2}
            maxLength={100}
          />
        </Field>
        <button disabled={searching}>{searching ? 'Searching…' : 'Search'}</button>
      </form>

      {results?.length === 0 && <p className="muted" role="status">No songs found. Type the details below instead.</p>}
      {results?.length > 0 && (
        <ul className="search-results" aria-label="Search results">
          {results.map((song) => (
            <li key={song.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(song);
                  setResults(null);
                }}
              >
                <Cover url={song.artworkUrl} />
                <span className="row-main"><strong>{song.title}</strong> {song.artist}</span>
                <span>{formatTime(song.durationSec)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

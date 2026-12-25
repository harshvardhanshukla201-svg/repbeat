import { useEffect, useState } from 'react';
import { SpotifyLogoIcon } from '@phosphor-icons/react';
import { connectSpotify, disconnectSpotify, loginFinished, useSpotifyConnected } from '../spotify.js';

/** Shows where the music comes from, and lets the user connect Spotify. */
export default function SpotifyBar() {
  const connected = useSpotifyConnected();
  const [error, setError] = useState('');

  useEffect(() => {
    loginFinished.catch((err) => setError(err.message));
  }, []);

  return (
    <footer className="spotify-bar">
      <p>
        <strong>{connected ? 'Spotify connected' : 'Spotify is optional'}</strong>
        <span className="muted">
          {connected
            ? 'Live sessions play the full songs.'
            : 'Connect Premium to play the full songs.'}
        </span>
        {error && <span className="field-error" role="alert">{error}</span>}
      </p>
      {connected ? (
        <button onClick={disconnectSpotify}>Disconnect</button>
      ) : (
        <button onClick={() => connectSpotify().catch((err) => setError(err.message))}><SpotifyLogoIcon weight="fill" aria-hidden="true" />Connect Spotify</button>
      )}
    </footer>
  );
}

import { useEffect, useState } from 'react';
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
        <strong>{connected ? 'Playing from Spotify' : 'Playing without Spotify'}</strong>
        <span className="muted">
          {connected
            ? 'Live sessions play the full songs from your account.'
            : 'Optional. Connect a Premium account to play the full songs.'}
        </span>
        {error && <span className="field-error" role="alert">{error}</span>}
      </p>
      {connected ? (
        <button onClick={disconnectSpotify}>Disconnect</button>
      ) : (
        <button onClick={() => connectSpotify().catch((err) => setError(err.message))}>Connect Spotify</button>
      )}
    </footer>
  );
}

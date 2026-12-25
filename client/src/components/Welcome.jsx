import { useEffect, useState } from 'react';
import { SpotifyLogoIcon, WaveformIcon } from '@phosphor-icons/react';
import { connectSpotify, isConnected, loginFinished, spotifyAvailable } from '../spotify.js';
import Dialog from './Dialog.jsx';
import Intro from './Intro.jsx';

const INTRO_KEY = 'repbeat-seen-intro';
const CHOICE_KEY = 'repbeat-chose-free';

/** What to show next: the introduction, the choice of music, or nothing. */
function nextStep() {
  if (!localStorage.getItem(INTRO_KEY)) return 'intro';
  if (!isConnected() && !localStorage.getItem(CHOICE_KEY)) return 'choice';
  return null;
}

/** Greets new visitors, then asks how they want to listen. Both are remembered. */
export default function Welcome() {
  const [step, setStep] = useState(null);
  const [error, setError] = useState('');

  // Wait for any login in progress, so the choice never appears to someone just connected.
  useEffect(() => {
    loginFinished
      .catch((err) => setError(err.message))
      .then(() => setStep(nextStep()));
  }, []);

  function finish(key) {
    localStorage.setItem(key, 'yes');
    setStep(nextStep());
  }
  const chooseFree = () => finish(CHOICE_KEY);

  if (step === null) return null;
  if (step === 'intro') return <Intro onDone={() => finish(INTRO_KEY)} />;

  return (
    <Dialog title="How do you want to listen?" onClose={chooseFree}>
      <div className="choices">
        <section>
          <span className="tile energy-2"><SpotifyLogoIcon weight="fill" aria-hidden="true" /></span>
          <h3>Spotify</h3>
          <p>Plays the full songs, matched to every set.</p>
          <p className="muted">
            {spotifyAvailable
              ? 'Needs a Spotify Premium account that has been given access to this app.'
              : 'Not set up on this copy of RepBeat. The README explains how to add it.'}
          </p>
          <button
            className="primary"
            disabled={!spotifyAvailable}
            onClick={() => connectSpotify().catch((err) => setError(err.message))}
          >
            Connect Spotify
          </button>
        </section>
        <section>
          <span className="tile energy-3"><WaveformIcon weight="bold" aria-hidden="true" /></span>
          <h3>Free</h3>
          <p>Search for songs and build playlists. No account needed.</p>
          <p className="muted">The songs themselves don't play, but RepBeat can make a beat, or you can add your own audio files.</p>
          <button className={spotifyAvailable ? undefined : 'primary'} onClick={chooseFree}>Try it free</button>
        </section>
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
      {spotifyAvailable && <p className="muted">You can connect or disconnect Spotify whenever you like.</p>}
    </Dialog>
  );
}

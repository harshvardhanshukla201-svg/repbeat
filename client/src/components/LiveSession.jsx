import { useEffect, useState } from 'react';
import { formatTime } from '../format.js';
import { startBeat, TEMPO } from '../sound.js';
import { usePlayer } from '../usePlayer.js';
import EnergyPlate from './EnergyPlate.jsx';
import EnergyTimeline from './EnergyTimeline.jsx';
import SoundBars from './SoundBars.jsx';

/** The next heavy song after this one, going back to the first if needed. */
function findHeavySong({ entries, blocks }, currentIndex) {
  const isHeavy = (entry) => blocks[entry.blockIndex].type === 'heavy';
  const later = entries.findIndex((entry, index) => index > currentIndex && isHeavy(entry));
  return later !== -1 ? later : entries.findIndex(isHeavy);
}

export default function LiveSession({ playlist, songs, onProve, onExit }) {
  const player = usePlayer(playlist.entries);
  const { entry, index, elapsed, playing } = player;
  const [beatOn, setBeatOn] = useState(false);
  const beatPlaying = beatOn && playing && player.hasAudio === false;

  // startBeat returns its own stop function, which React calls as the clean-up.
  useEffect(() => (beatPlaying ? startBeat(entry.energy) : undefined), [beatPlaying, entry.energy]);

  function toggleBeat() {
    setBeatOn(!beatOn);
    if (!beatOn) player.setPlaying(true);
  }

  const heavyIndex = findHeavySong(playlist, index);
  const upNext = playlist.entries[index + 1];

  const jumpTo = (nextIndex) => {
    player.goTo(nextIndex);
    player.setPlaying(true);
  };

  if (player.finished) {
    // Offer to approve the new songs from this session.
    const inSession = new Set(playlist.entries.map((item) => item.song));
    const newSongs = songs.filter((song) => inSession.has(song._id) && !song.proven);
    return (
      <main className="page">
        <h1 className="done-title">Session done</h1>
        <EnergyTimeline playlist={playlist} />
        {newSongs.length > 0 ? (
          <>
            <p className="lead">Did any of these new songs work for you? Proven songs can play in heavy sets.</p>
            <ul className="rows">
              {newSongs.map((song) => (
                <li key={song._id} className="row">
                  <div className="row-main"><h3>{song.title}</h3></div>
                  <button onClick={() => onProve(song._id)}>Mark as proven</button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="lead">{playlist.workoutName} is finished. Good work.</p>
        )}
        <button className="primary" onClick={onExit}>Back to playlists</button>
      </main>
    );
  }

  return (
    <main
      className={`live energy-${entry.energy} ${playing ? 'is-playing' : ''}`}
      style={{ '--beat': `${60 / TEMPO[entry.energy]}s` }}
    >
      <div className="live-top">
        <span>{playlist.workoutName}</span>
        <button onClick={onExit}>End session</button>
      </div>

      {/* A circle of the new colour spreads from the plate over the old one. */}
      <span className={`live-flood energy-${entry.energy}`} key={`flood-${index}`} />

      {/* The key restarts the entrance animation for every new song. */}
      <div className="live-now" key={index}>
        {(beatPlaying || (playing && player.hasAudio)) && <SoundBars />}
        <div>
          <p className="live-block">{playlist.blocks[entry.blockIndex].label}</p>
          <h1>{entry.title}</h1>
          {entry.artist && <p>{entry.artist}</p>}
          <p className="live-clock">{formatTime(elapsed)} / {formatTime(entry.durationSec)}</p>
          <progress max={entry.durationSec} value={Math.min(elapsed, entry.durationSec)} aria-label="Song progress" />
          {player.hasAudio === false && (
            <p>No audio file for this song. Play it in your music app, or let RepBeat make a beat.</p>
          )}
        </div>
        <EnergyPlate energy={entry.energy} className="plate-live" />
      </div>

      <div className="live-deck">
        <div className="live-controls">
          <button className="primary" onClick={() => player.setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
          <button onClick={player.next}>Skip song</button>
          {player.hasAudio === false && <button onClick={toggleBeat}>{beatOn ? 'Stop beat' : 'Make a beat'}</button>}
          {heavyIndex !== -1 && <button className="heavy-button" onClick={() => jumpTo(heavyIndex)}>Heavy set now</button>}
          <p className="muted">{upNext ? `Next: ${upNext.title}` : 'This is the last song.'}</p>
        </div>
        <EnergyTimeline playlist={playlist} currentIndex={index} onSelect={jumpTo} />
      </div>
    </main>
  );
}

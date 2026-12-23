import { formatTime } from '../format.js';
import { usePlayer } from '../usePlayer.js';
import EnergyTimeline from './EnergyTimeline.jsx';

/** The next heavy song after this one, going back to the first if needed. */
function findHeavySong({ entries, blocks }, currentIndex) {
  const isHeavy = (entry) => blocks[entry.blockIndex].type === 'heavy';
  const later = entries.findIndex((entry, index) => index > currentIndex && isHeavy(entry));
  return later !== -1 ? later : entries.findIndex(isHeavy);
}

export default function LiveSession({ playlist, songs, onProve, onExit }) {
  const player = usePlayer(playlist.entries);
  const { entry, index, elapsed, playing } = player;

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
        <h1>Session done</h1>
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
    <main className={`live live-energy-${entry.energy}`}>
      <div className="live-top">
        <span>{playlist.workoutName}</span>
        <button onClick={onExit}>End session</button>
      </div>

      <div className="live-now">
        <p className="live-block">{playlist.blocks[entry.blockIndex].label}</p>
        <h1>{entry.title}</h1>
        {entry.artist && <p>{entry.artist}</p>}
        <p className="live-clock">
          {formatTime(elapsed)} <span>/ {formatTime(entry.durationSec)}</span>
        </p>
        <progress max={entry.durationSec} value={Math.min(elapsed, entry.durationSec)} aria-label="Song progress" />
        {player.hasAudio === false && (
          <p className="muted">No audio file for this song. Play it in your music app and RepBeat keeps time.</p>
        )}
      </div>

      <div className="live-controls">
        <button className="primary" onClick={() => player.setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
        <button onClick={player.next}>Skip song</button>
        {heavyIndex !== -1 && <button className="heavy-button" onClick={() => jumpTo(heavyIndex)}>Heavy set now</button>}
      </div>

      <p className="muted">{upNext ? `Next: ${upNext.title}` : 'This is the last song.'}</p>
      <EnergyTimeline playlist={playlist} currentIndex={index} onSelect={jumpTo} />
    </main>
  );
}

import { playlistsApi } from '../api.js';
import { BLOCK_ENERGY, BLOCK_TYPES, formatDateTime, formatTime } from '../format.js';
import { navigate } from '../route.js';
import EnergyPlate from './EnergyPlate.jsx';
import EnergyTimeline from './EnergyTimeline.jsx';

/** One playlist: its barbell, and its songs under each workout block. */
export default function PlaylistPage({ playlist, workouts, onGenerate, runAction }) {
  const workoutExists = workouts.some((workout) => workout._id === playlist.workout);

  function removePlaylist() {
    if (window.confirm('Delete this playlist?')) {
      navigate('playlists');
      runAction(() => playlistsApi.remove(playlist._id));
    }
  }

  return (
    <section>
      <a className="back" href="#/playlists">← All playlists</a>
      <div className="stage-title">
        <h2>{playlist.workoutName}</h2>
        <p className="stage-date">{formatDateTime(playlist.createdAt)}</p>
      </div>

      <EnergyTimeline playlist={playlist} />

      <div className="actions playlist-actions">
        <a className="button primary big" href={`#/live/${playlist._id}`}>Start session</a>
        {workoutExists && <button onClick={() => onGenerate(playlist.workout)}>Build a new mix</button>}
        {workoutExists && <a className="button" href={`#/workouts/${playlist.workout}`}>Open workout</a>}
        <button onClick={removePlaylist}>Delete</button>
      </div>

      {playlist.warnings.length > 0 && (
        <ul className="warnings">
          {playlist.warnings.map((warning) => <li key={warning}>{warning}</li>)}
        </ul>
      )}

      {playlist.blocks.map((block, blockIndex) => (
        <section key={blockIndex} className={`setlist energy-edge-${BLOCK_ENERGY[block.type]}`}>
          <h3>{block.label} <span className="muted">{BLOCK_TYPES[block.type]}, {block.minutes} min</span></h3>
          <ol>
            {playlist.entries.filter((entry) => entry.blockIndex === blockIndex).map((entry) => (
              <li key={entry.startSec} className="row">
                <span className="start-time">{formatTime(entry.startSec)}</span>
                <EnergyPlate energy={entry.energy} />
                <div className="row-main">
                  <h4>{entry.title}</h4>
                  <p className="muted">{entry.reason}</p>
                </div>
                <span className="muted">{formatTime(entry.durationSec)}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </section>
  );
}

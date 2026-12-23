import { playlistsApi } from '../api.js';
import { formatDateTime, formatTime } from '../format.js';
import EnergyPlate from './EnergyPlate.jsx';
import EnergyTimeline from './EnergyTimeline.jsx';

export default function PlaylistsView({ playlists, workouts, openId, onOpen, onGenerate, onStart, runAction }) {
  if (playlists.length === 0) {
    return <p className="empty">No playlists yet. Go to Workouts and select Build playlist.</p>;
  }

  const open = playlists.find((playlist) => playlist._id === openId) ?? playlists[0];
  const workoutExists = workouts.some((workout) => workout._id === open.workout);

  function removePlaylist() {
    if (window.confirm('Delete this playlist?')) runAction(() => playlistsApi.remove(open._id));
  }

  return (
    <section>
      <div className="section-header">
        <h2>{open.workoutName}</h2>
        <select aria-label="Choose a playlist" value={open._id} onChange={(e) => onOpen(e.target.value)}>
          {playlists.map((playlist) => (
            <option key={playlist._id} value={playlist._id}>
              {playlist.workoutName}, {formatDateTime(playlist.createdAt)}
            </option>
          ))}
        </select>
      </div>

      <EnergyTimeline playlist={open} />

      <div className="actions playlist-actions">
        <button className="primary" onClick={() => onStart(open)}>Start session</button>
        {workoutExists && <button onClick={() => onGenerate(open.workout)}>Build a new mix</button>}
        <button onClick={removePlaylist}>Delete</button>
      </div>

      {open.warnings.length > 0 && (
        <ul className="warnings">
          {open.warnings.map((warning) => <li key={warning}>{warning}</li>)}
        </ul>
      )}

      <ol className="rows">
        {open.entries.map((entry) => (
          <li key={entry.startSec} className="row">
            <span className="start-time">{formatTime(entry.startSec)}</span>
            <EnergyPlate energy={entry.energy} />
            <div className="row-main">
              <h3>{entry.title}</h3>
              <p className="muted">{entry.reason}</p>
            </div>
            <span className="muted">{formatTime(entry.durationSec)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

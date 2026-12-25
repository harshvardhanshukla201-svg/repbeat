import { formatDateTime, totalMinutes } from '../format.js';
import EnergyTimeline from './EnergyTimeline.jsx';
import WorkoutBarbell from './WorkoutBarbell.jsx';

const count = (items, word) => `${items.length} ${word}${items.length === 1 ? '' : 's'}`;

/** The first page: the newest workout, the newest playlist, and what is saved. */
export default function HomeView({ songs, workouts, playlists, onGenerate }) {
  const workout = workouts.at(-1); // workouts are listed oldest first
  const playlist = playlists[0]; // playlists are listed newest first
  const proven = songs.filter((song) => song.proven).length;

  return (
    <>
      {workout ? (
        <section className="stage">
          <div className="stage-title">
            <h2>{workout.name}</h2>
            <p className="stage-minutes">{totalMinutes(workout.blocks)} min</p>
          </div>
          <WorkoutBarbell blocks={workout.blocks} />
          <div className="actions stage-actions">
            <button className="primary big" onClick={() => onGenerate(workout._id)}>Build playlist</button>
            <a className="button" href={`#/workouts/${workout._id}`}>Open workout</a>
          </div>
        </section>
      ) : (
        <section className="stage">
          <div className="stage-title"><h2>Start with a workout</h2></div>
          <p className="lead">Add its blocks, then RepBeat builds a playlist to match.</p>
          <a className="button primary" href="#/workouts">Go to workouts</a>
        </section>
      )}

      <ul className="rack">
        {playlist && (
          <li>
            <a href={`#/playlists/${playlist._id}`}>
              <span className="rack-name">Latest playlist</span>
              <span className="muted">{playlist.workoutName}, {formatDateTime(playlist.createdAt)}</span>
              <EnergyTimeline playlist={playlist} />
            </a>
          </li>
        )}
        <li>
          <a href="#/songs">
            <span className="rack-name">{count(songs, 'song')}</span>
            <span className="muted">{proven} proven for heavy sets</span>
          </a>
        </li>
        <li>
          <a href="#/workouts">
            <span className="rack-name">{count(workouts, 'workout')}</span>
            <span className="muted">See them all or add one</span>
          </a>
        </li>
      </ul>
    </>
  );
}

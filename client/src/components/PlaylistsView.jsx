import { formatDateTime } from '../format.js';
import EnergyTimeline from './EnergyTimeline.jsx';
import PageHeader from './PageHeader.jsx';

/** Every playlist, newest first. Each one opens its own page. */
export default function PlaylistsView({ playlists }) {
  return (
    <section>
      <PageHeader title="Playlists" meta="Each plate is a song. Taller means more energy.">
        <a className="button" href="#/workouts">Build from a workout</a>
      </PageHeader>

      {playlists.length === 0 && <p className="empty">No playlists yet. Open a workout and select Build playlist.</p>}

      <ul className="rack">
        {playlists.map((playlist) => (
          <li key={playlist._id} style={{ viewTransitionName: `playlist-${playlist._id}` }}>
            <a href={`#/playlists/${playlist._id}`}>
              <span className="rack-name">{playlist.workoutName}</span>
              <span className="muted">{formatDateTime(playlist.createdAt)}</span>
              <EnergyTimeline playlist={playlist} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

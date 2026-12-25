import { BarbellIcon, MusicNotesIcon, PlaylistIcon, SealCheckIcon } from '@phosphor-icons/react';
import { ENERGY_NAMES, formatDateTime, totalMinutes } from '../format.js';
import { nextWorkout } from '../week.js';
import EnergyPlate from './EnergyPlate.jsx';
import EnergyTimeline from './EnergyTimeline.jsx';
import PageHeader from './PageHeader.jsx';
import WorkoutBarbell from './WorkoutBarbell.jsx';

/** The first page: the newest workout, recent playlists, and the song library. */
export default function HomeView({ songs, workouts, playlists, splits, onGenerate }) {
  const workout = nextWorkout(workouts, playlists);
  const split = splits.find((item) => item.id === workout?.splitId);
  const recent = playlists.slice(0, 3); // playlists are listed newest first
  const proven = songs.filter((song) => song.proven).length;
  const levels = [5, 4, 3, 2, 1].map((level) => ({
    level,
    count: songs.filter((song) => song.energy === level).length,
  }));
  // Each stat is a block in one of the plate colours, and opens its page.
  const stats = [
    { label: 'Workout', value: workouts.length, page: 'workouts', energy: 5, Icon: BarbellIcon },
    { label: 'Song', value: songs.length, page: 'songs', energy: 4, Icon: MusicNotesIcon },
    { label: 'Proven song', value: proven, page: 'songs', energy: 3, Icon: SealCheckIcon },
    { label: 'Playlist', value: playlists.length, page: 'playlists', energy: 2, Icon: PlaylistIcon },
  ];
  const mostSongs = Math.max(1, ...levels.map(({ count }) => count));

  return (
    <>
      {workout ? (
        <section>
          <PageHeader title={workout.name} meta={`${split ? `Next up: day ${workout.day} of ${split.name}. ` : ''}${totalMinutes(workout.blocks)} min, ${workout.blocks.length} blocks`}>
            <button className="primary" onClick={() => onGenerate(workout._id)}>
              <PlaylistIcon weight="fill" aria-hidden="true" />Build playlist
            </button>
            <a className="button" href={`#/workouts/${workout._id}`}>Open workout</a>
          </PageHeader>
          <div className="stage"><WorkoutBarbell blocks={workout.blocks} /></div>
        </section>
      ) : (
        <PageHeader title="Start with your training week" meta="Pick a split, or add your own workout. RepBeat builds the playlists to match.">
          <a className="button primary" href="#/splits">Pick a split</a>
          <a className="button" href="#/workouts">Add my own</a>
        </PageHeader>
      )}

      <ul className="stats">
        {stats.map(({ label, value, page, energy, Icon }) => (
          <li key={label}>
            <a className={`energy-${energy}`} href={`#/${page}`}>
              <strong>{value}</strong>
              {label}{value === 1 ? '' : 's'}
              <Icon weight="fill" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>

      <div className="home-columns">
        <section>
          <div className="section-header">
            <h2>Recent playlists</h2>
            {playlists.length > 0 && <a href="#/playlists">See all</a>}
          </div>
          {recent.length === 0 && <p className="muted">Build a playlist and it will show up here.</p>}
          <ul className="recent">
            {recent.map((playlist) => (
              <li key={playlist._id}>
                <a href={`#/playlists/${playlist._id}`}>
                  <strong>{playlist.workoutName}</strong>
                  <span className="muted">{formatDateTime(playlist.createdAt)}</span>
                  <EnergyTimeline playlist={playlist} />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <div className="section-header">
            <h2>Your songs</h2>
            <a href="#/songs">See all</a>
          </div>
          <ul className="energy-mix">
            {levels.map(({ level, count }) => (
              <li key={level}>
                <EnergyPlate energy={level} />
                <span>{ENERGY_NAMES[level]}</span>
                <span className="mix-track">
                  <span className={`energy-${level}`} style={{ width: `${(count / mostSongs) * 100}%` }} />
                </span>
                <span className="mix-count">{count}</span>
              </li>
            ))}
          </ul>
          <p className="muted">Only proven songs play in heavy sets.</p>
        </section>
      </div>
    </>
  );
}

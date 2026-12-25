import { ArrowsClockwiseIcon, PlayIcon } from '@phosphor-icons/react';
import { playlistsApi } from '../api.js';
import { BLOCK_TYPES, formatDateTime, formatTime } from '../format.js';
import { navigate } from '../route.js';
import BlockIcon from './BlockIcon.jsx';
import Cover from './Cover.jsx';
import DeleteButton from './DeleteButton.jsx';
import EnergyPlate from './EnergyPlate.jsx';
import EnergyTimeline from './EnergyTimeline.jsx';
import PageHeader from './PageHeader.jsx';

/** One playlist: its barbell, and its songs under each workout block. */
export default function PlaylistPage({ playlist, songs, workouts, onGenerate, runAction }) {
  const workoutExists = workouts.some((workout) => workout._id === playlist.workout);

  const coverOf = (entry) => songs.find((song) => song._id === entry.song)?.artworkUrl;

  function removePlaylist() {
    navigate('playlists');
    runAction(() => playlistsApi.remove(playlist._id));
  }

  return (
    <section>
      <PageHeader
        title={playlist.workoutName}
        meta={`${playlist.entries.length} songs, made ${formatDateTime(playlist.createdAt)}`}
        back={{ href: '#/playlists', label: 'All playlists' }}
      >
        <a className="button primary" href={`#/live/${playlist._id}`}><PlayIcon weight="fill" aria-hidden="true" />Start session</a>
        {workoutExists && (
          <button onClick={() => onGenerate(playlist.workout)}><ArrowsClockwiseIcon weight="bold" aria-hidden="true" />Build a new mix</button>
        )}
        {workoutExists && <a className="button" href={`#/workouts/${playlist.workout}`}>Open workout</a>}
        <DeleteButton name="this playlist" note="The workout and its songs will stay." onDelete={removePlaylist} />
      </PageHeader>

      <div className="stage"><EnergyTimeline playlist={playlist} /></div>

      {playlist.warnings.length > 0 && (
        <details className="warnings" open={playlist.warnings.length <= 2}>
          <summary>{playlist.warnings.length === 1 ? '1 tip' : `${playlist.warnings.length} tips`} for a better mix</summary>
          <ul>{playlist.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
        </details>
      )}

      {playlist.blocks.map((block, blockIndex) => (
        <section key={blockIndex} className="setlist">
          <h2>
            <BlockIcon type={block.type} />
            {block.label}
            <span className="muted">{block.detail ?? BLOCK_TYPES[block.type]}, {block.minutes} min</span>
          </h2>
          <ol className="rows">
            {playlist.entries.filter((entry) => entry.blockIndex === blockIndex).map((entry) => (
              <li key={entry.startSec} className="row">
                <span className="start-time">{formatTime(entry.startSec)}</span>
                <EnergyPlate energy={entry.energy} />
                <Cover url={coverOf(entry)} />
                <div className="row-main">
                  <h3>{entry.title}</h3>
                  <p className="muted">{entry.reason}</p>
                </div>
                <span className="row-time">{formatTime(entry.durationSec)}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </section>
  );
}

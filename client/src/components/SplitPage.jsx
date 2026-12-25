import { useState } from 'react';
import { MusicNotesPlusIcon, PlaylistIcon } from '@phosphor-icons/react';
import { splitsApi } from '../api.js';
import { totalMinutes } from '../format.js';
import { navigate } from '../route.js';
import DaySongs from './DaySongs.jsx';
import DeleteButton from './DeleteButton.jsx';
import PageHeader from './PageHeader.jsx';
import WeekStrip from './WeekStrip.jsx';
import WorkoutBarbell from './WorkoutBarbell.jsx';

const isExercise = (block) => block.type === 'heavy' || block.type === 'light';

/** One saved week: every training day, with its exercises and its songs. */
export default function SplitPage({ split, days, songs, reload, runAction, onGenerate }) {
  const [choosingFor, setChoosingFor] = useState(null); // the id of a day

  function removeSplit() {
    navigate('splits');
    runAction(() => splitsApi.remove(split.id));
  }

  return (
    <section>
      <PageHeader
        title={split.name}
        meta={`${days.length} training days. Add songs to a day, then build its playlist.`}
        back={{ href: '#/splits', label: 'All splits' }}
      >
        <DeleteButton
          name={`your ${split.name} week`}
          note="This deletes its days and any changes you made to them. Songs and playlists will stay."
          onDelete={removeSplit}
        />
      </PageHeader>
      <WeekStrip days={days} />

      <ol className="days">
        {days.map((day) => (
          <li key={day._id}>
            <div className="day-number"><span>Day</span>{day.day}</div>
            <div className="day-main">
              <h2><a href={`#/workouts/${day._id}`}>{day.name}</a></h2>
              <p className="muted">About {totalMinutes(day.blocks)} min</p>
              <ul className="exercises">
                {day.blocks.filter(isExercise).map((block, index) => (
                  <li key={index}>{block.label} <span className="muted">{block.detail}</span></li>
                ))}
              </ul>
            </div>
            <div className="day-side">
              <WorkoutBarbell blocks={day.blocks} />
              <div className="actions">
                <button onClick={() => setChoosingFor(day._id)}>
                  <MusicNotesPlusIcon weight="fill" aria-hidden="true" />
                  {day.songs.length === 0 ? 'Add songs' : `Songs (${day.songs.length})`}
                </button>
                <button className="primary" onClick={() => onGenerate(day._id)}>
                  <PlaylistIcon weight="fill" aria-hidden="true" />Build playlist
                </button>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <p className="muted">
        Exercises, sets and reps come from <a href={split.source.url} target="_blank" rel="noreferrer">{split.source.name}</a>.
        The times are RepBeat's estimates, so change them to suit you.
      </p>

      {choosingFor && (
        <DaySongs
          workout={days.find((day) => day._id === choosingFor)}
          songs={songs}
          reload={reload}
          onClose={() => setChoosingFor(null)}
        />
      )}
    </section>
  );
}

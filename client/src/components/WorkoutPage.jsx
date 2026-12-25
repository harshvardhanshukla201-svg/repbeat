import { useState } from 'react';
import { workoutsApi } from '../api.js';
import { BLOCK_ENERGY, BLOCK_TYPES, totalMinutes } from '../format.js';
import { navigate } from '../route.js';
import Dialog from './Dialog.jsx';
import WorkoutBarbell from './WorkoutBarbell.jsx';
import WorkoutForm from './WorkoutForm.jsx';

/** Compares the heavy minutes in a workout with the hype songs ready for them. */
function hypeNote(blocks, songs) {
  const heavyMin = totalMinutes(blocks.filter((block) => block.type === 'heavy'));
  if (heavyMin === 0) return 'No heavy blocks in this one.';

  const hypeSongs = songs.filter((song) => song.proven && song.energy >= 4);
  const hypeMin = Math.round(hypeSongs.reduce((sum, song) => sum + song.durationSec, 0) / 60);
  if (hypeMin === 0) return `${heavyMin} min heavy, but no proven hype songs yet.`;
  if (hypeMin >= heavyMin) return `${heavyMin} min heavy, and enough proven hype to fill it.`;
  return `${heavyMin} min heavy, with ${hypeMin} min of proven hype. Some songs will repeat.`;
}

/** One workout, with everything you can do to it. */
export default function WorkoutPage({ workout, songs, reload, runAction, onGenerate }) {
  const [editing, setEditing] = useState(false);

  async function saveWorkout(values) {
    await workoutsApi.update(workout._id, values);
    await reload();
    setEditing(false);
  }

  async function copyWorkout() {
    const copy = await runAction(() => workoutsApi.copy(workout._id));
    if (copy) navigate(`workouts/${copy._id}`);
  }

  function removeWorkout() {
    if (window.confirm(`Delete "${workout.name}"? Playlists you already made will stay.`)) {
      navigate('workouts'); // leave first, because this page is about to have nothing to show
      runAction(() => workoutsApi.remove(workout._id));
    }
  }

  return (
    <article className="stage">
      <a className="back" href="#/workouts">← All workouts</a>
      <div className="stage-title">
        <h2>{workout.name}</h2>
        <p className="stage-minutes">{totalMinutes(workout.blocks)} min</p>
      </div>

      <WorkoutBarbell blocks={workout.blocks} />

      <ol className="block-legend">
        {workout.blocks.map((block, index) => (
          <li key={index}>
            <span className={`swatch energy-${BLOCK_ENERGY[block.type]}`} />
            <strong>{block.label}</strong>
            <span className="muted">{BLOCK_TYPES[block.type]}, {block.minutes} min</span>
          </li>
        ))}
      </ol>

      <p className="lead">{hypeNote(workout.blocks, songs)}</p>
      <div className="actions">
        <button className="primary big" onClick={() => onGenerate(workout._id)}>Build playlist</button>
        <button onClick={() => setEditing(true)}>Edit</button>
        <button onClick={copyWorkout}>Copy</button>
        <button onClick={removeWorkout}>Delete</button>
      </div>

      {editing && (
        <Dialog title="Edit workout" onClose={() => setEditing(false)}>
          <WorkoutForm workout={workout} onSubmit={saveWorkout} />
        </Dialog>
      )}
    </article>
  );
}

import { useState } from 'react';
import { workoutsApi } from '../api.js';
import { BLOCK_TYPES, totalMinutes } from '../format.js';
import Dialog from './Dialog.jsx';
import WorkoutForm from './WorkoutForm.jsx';

export default function WorkoutsView({ workouts, reload, runAction, onGenerate }) {
  const [editing, setEditing] = useState(null); // a workout, 'new', or null
  const isNew = editing === 'new';

  async function saveWorkout(values) {
    await (isNew ? workoutsApi.create(values) : workoutsApi.update(editing._id, values));
    await reload();
    setEditing(null);
  }

  function removeWorkout(workout) {
    if (window.confirm(`Delete "${workout.name}"? Playlists you already made will stay.`)) {
      runAction(() => workoutsApi.remove(workout._id));
    }
  }

  function copyWorkout(workout) {
    runAction(() => workoutsApi.copy(workout._id));
  }

  return (
    <section>
      <div className="section-header">
        <h2>Workouts</h2>
        <button className="primary" onClick={() => setEditing('new')}>Add workout</button>
      </div>

      {workouts.length === 0 && <p className="empty">No workouts yet. Add the one you are doing next.</p>}

      <ul className="rows">
        {workouts.map((workout) => (
          <li key={workout._id} className="workout">
            <div className="row">
              <div className="row-main">
                <h3>{workout.name}</h3>
                <p className="muted">{totalMinutes(workout.blocks)} min</p>
              </div>
              <div className="actions">
                <button className="primary" onClick={() => onGenerate(workout._id)}>Build playlist</button>
                <button onClick={() => setEditing(workout)}>Edit</button>
                <button onClick={() => copyWorkout(workout)}>Copy</button>
                <button onClick={() => removeWorkout(workout)}>Delete</button>
              </div>
            </div>
            <ol className="block-strip">
              {workout.blocks.map((block, index) => (
                <li key={index} className={`block-${block.type}`} style={{ flexGrow: block.minutes }}>
                  <strong>{block.label}</strong>
                  <span>{BLOCK_TYPES[block.type]}, {block.minutes} min</span>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ul>

      {editing && (
        <Dialog title={isNew ? 'Add workout' : 'Edit workout'} onClose={() => setEditing(null)}>
          <WorkoutForm workout={isNew ? null : editing} onSubmit={saveWorkout} />
        </Dialog>
      )}
    </section>
  );
}

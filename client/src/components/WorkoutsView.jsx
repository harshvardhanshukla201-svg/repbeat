import { useState } from 'react';
import { workoutsApi } from '../api.js';
import { totalMinutes } from '../format.js';
import { navigate } from '../route.js';
import Dialog from './Dialog.jsx';
import WorkoutBarbell from './WorkoutBarbell.jsx';
import WorkoutForm from './WorkoutForm.jsx';

/** Every workout. Each one opens its own page. */
export default function WorkoutsView({ workouts, reload }) {
  const [adding, setAdding] = useState(false);

  async function addWorkout(values) {
    const workout = await workoutsApi.create(values);
    await reload();
    navigate(`workouts/${workout._id}`);
  }

  return (
    <section>
      <div className="section-header">
        <h2 className="page-title">Workouts</h2>
        <button className="primary" onClick={() => setAdding(true)}>Add workout</button>
      </div>

      {workouts.length === 0 && <p className="empty">No workouts yet. Add the one you are doing next.</p>}

      <ul className="rack">
        {workouts.map((workout) => (
          <li key={workout._id} style={{ viewTransitionName: `workout-${workout._id}` }}>
            <a href={`#/workouts/${workout._id}`}>
              <span className="rack-name">{workout.name}</span>
              <span className="muted">{totalMinutes(workout.blocks)} min</span>
              <WorkoutBarbell blocks={workout.blocks} />
            </a>
          </li>
        ))}
      </ul>

      {adding && (
        <Dialog title="Add workout" onClose={() => setAdding(false)}>
          <WorkoutForm workout={null} onSubmit={addWorkout} />
        </Dialog>
      )}
    </section>
  );
}

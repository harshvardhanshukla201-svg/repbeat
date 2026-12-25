import { useState } from 'react';
import { PlusIcon } from '@phosphor-icons/react';
import { workoutsApi } from '../api.js';
import { totalMinutes } from '../format.js';
import { navigate } from '../route.js';
import { daysOf } from '../week.js';
import Dialog from './Dialog.jsx';
import PageHeader from './PageHeader.jsx';
import WorkoutBarbell from './WorkoutBarbell.jsx';
import WorkoutForm from './WorkoutForm.jsx';

/** Every workout. Each one opens its own page. */
export default function WorkoutsView({ workouts, splits, reload }) {
  const [adding, setAdding] = useState(false);

  // Your own workouts first, then the days of each split you use.
  const groups = [
    { id: 'own', title: 'Your own', items: workouts.filter((workout) => !workout.splitId) },
    ...splits.map(({ id, name }) => ({ id, title: name, href: `#/splits/${id}`, items: daysOf(workouts, id) })),
  ].filter((group) => group.items.length > 0);

  async function addWorkout(values) {
    const workout = await workoutsApi.create(values);
    await reload();
    navigate(`workouts/${workout._id}`);
  }

  return (
    <section>
      <PageHeader title="Workouts" meta="Each plate is a block. Taller means harder.">
        <button className="primary" onClick={() => setAdding(true)}><PlusIcon weight="bold" aria-hidden="true" />Add workout</button>
      </PageHeader>

      {workouts.length === 0 && <p className="empty">No workouts yet. Add one, or <a href="#/splits">pick a weekly split</a>.</p>}

      {groups.map((group) => (
        <section key={group.id} className="rack-group">
          <div className="section-header">
            <h2>{group.title}</h2>
            {group.href && <a href={group.href}>Open the week</a>}
          </div>
          <ul className="rack">
            {group.items.map((workout) => (
              <li key={workout._id} style={{ viewTransitionName: `workout-${workout._id}` }}>
                <a href={`#/workouts/${workout._id}`}>
                  <span className="rack-name">{workout.name}</span>
                  <span className="muted">{workout.day && `Day ${workout.day}, `}{totalMinutes(workout.blocks)} min</span>
                  <WorkoutBarbell blocks={workout.blocks} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {adding && (
        <Dialog title="Add workout" onClose={() => setAdding(false)}>
          <WorkoutForm workout={null} onSubmit={addWorkout} />
        </Dialog>
      )}
    </section>
  );
}

import { useState } from 'react';
import { CopyIcon, MusicNotesPlusIcon, PencilSimpleIcon, PlaylistIcon } from '@phosphor-icons/react';
import { workoutsApi } from '../api.js';
import { BLOCK_ENERGY, BLOCK_TYPES, totalMinutes } from '../format.js';
import { navigate } from '../route.js';
import BlockIcon from './BlockIcon.jsx';
import DaySongs from './DaySongs.jsx';
import DeleteButton from './DeleteButton.jsx';
import Dialog from './Dialog.jsx';
import PageHeader from './PageHeader.jsx';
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
export default function WorkoutPage({ workout, split, songs, reload, runAction, onGenerate }) {
  const [editing, setEditing] = useState(false);
  const [choosingSongs, setChoosingSongs] = useState(false);
  const back = split ? { href: `#/splits/${split.id}`, label: `${split.name} week` } : { href: '#/workouts', label: 'All workouts' };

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
    navigate(split ? `splits/${split.id}` : 'workouts'); // leave first, because this page is about to have nothing to show
    runAction(() => workoutsApi.remove(workout._id));
  }

  return (
    <article>
      <PageHeader
        title={workout.name}
        meta={`${totalMinutes(workout.blocks)} min in total. ${hypeNote(workout.blocks, songs)}`}
        back={back}
      >
        <button className="primary" onClick={() => onGenerate(workout._id)}>
          <PlaylistIcon weight="fill" aria-hidden="true" />Build playlist
        </button>
        <button onClick={() => setChoosingSongs(true)}>
          <MusicNotesPlusIcon weight="fill" aria-hidden="true" />{workout.songs.length === 0 ? 'Add songs' : `Songs (${workout.songs.length})`}
        </button>
        <button onClick={() => setEditing(true)}><PencilSimpleIcon weight="bold" aria-hidden="true" />Edit</button>
        <button onClick={copyWorkout}><CopyIcon weight="bold" aria-hidden="true" />Copy</button>
        <DeleteButton name={workout.name} note="Playlists you already made will stay." onDelete={removeWorkout} />
      </PageHeader>

      <div className="stage"><WorkoutBarbell blocks={workout.blocks} /></div>

      <ol className="block-cards">
        {workout.blocks.map((block, index) => (
          <li key={index} className={`tint-${BLOCK_ENERGY[block.type]}`}>
            <BlockIcon type={block.type} />
            <strong className="block-minutes">{block.minutes}<small> min</small></strong>
            <div>
              <h2>{block.label}</h2>
              <p className="muted">{block.detail ?? BLOCK_TYPES[block.type]}</p>
            </div>
          </li>
        ))}
      </ol>

      {choosingSongs && (
        <DaySongs workout={workout} songs={songs} reload={reload} onClose={() => setChoosingSongs(false)} />
      )}
      {editing && (
        <Dialog title="Edit workout" onClose={() => setEditing(false)}>
          <WorkoutForm workout={workout} onSubmit={saveWorkout} />
        </Dialog>
      )}
    </article>
  );
}

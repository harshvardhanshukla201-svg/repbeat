import { ArrowRightIcon, CalendarDotsIcon, MusicNotesPlusIcon, PlayIcon } from '@phosphor-icons/react';
import Dialog from './Dialog.jsx';
import WorkoutBarbell from './WorkoutBarbell.jsx';

const EXAMPLE = [
  { label: 'Warm-up', type: 'warmup', minutes: 8 },
  { label: 'Bench press', type: 'heavy', minutes: 12 },
  { label: 'Shoulder press', type: 'heavy', minutes: 9 },
  { label: 'Lateral raise', type: 'light', minutes: 8 },
  { label: 'Stretching', type: 'cooldown', minutes: 6 },
];

const STEPS = [
  { Icon: CalendarDotsIcon, energy: 2, title: 'Pick your week', text: 'Choose a split, such as Push Pull Legs, or add your own workout.' },
  { Icon: MusicNotesPlusIcon, energy: 4, title: 'Add your songs', text: 'Rate each one from soft to maximum hype.' },
  { Icon: PlayIcon, energy: 5, title: 'Start lifting', text: 'RepBeat builds the playlist and follows your workout.' },
];

/** The first thing a new visitor sees: what RepBeat does, in one screen. */
export default function Intro({ onDone }) {
  return (
    <Dialog title="Welcome to RepBeat" onClose={onDone}>
      <p>Playlists that know where you are in your workout. Soft songs while you warm up, and your hardest tracks on your heaviest sets.</p>
      <div className="intro-bar"><WorkoutBarbell blocks={EXAMPLE} /></div>
      <ol className="intro-steps">
        {STEPS.map(({ Icon, energy, title, text }) => (
          <li key={title}>
            <span className={`tile energy-${energy}`}><Icon weight="fill" aria-hidden="true" /></span>
            <div>
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="actions dialog-actions">
        <button className="primary" onClick={onDone}>Get started<ArrowRightIcon weight="bold" aria-hidden="true" /></button>
      </div>
    </Dialog>
  );
}

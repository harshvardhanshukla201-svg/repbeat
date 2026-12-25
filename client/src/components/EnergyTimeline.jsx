import { formatTime } from '../format.js';
import Barbell from './Barbell.jsx';

/** A playlist as a barbell with one plate per song, above its workout blocks. */
export default function EnergyTimeline({ playlist, currentIndex, onSelect }) {
  const { entries, blocks } = playlist;
  const last = entries.at(-1);
  const plannedSec = blocks.reduce((sum, block) => sum + block.minutes * 60, 0);
  const totalSec = Math.max(plannedSec, last.startSec + last.durationSec);

  const plates = entries.map((entry) => ({
    start: entry.startSec,
    length: entry.durationSec,
    energy: entry.energy,
    label: `${formatTime(entry.startSec)} ${entry.title}, energy ${entry.energy}`,
  }));

  return (
    <div className="timeline">
      <Barbell plates={plates} total={totalSec} currentIndex={currentIndex} onSelect={onSelect} />
      <div className="timeline-blocks">
        {blocks.map((block, index) => (
          <span
            key={index}
            style={{ width: `${((block.minutes * 60) / totalSec) * 100}%` }}
            title={`${block.label}, ${block.minutes} min`}
          >
            {block.label}
          </span>
        ))}
      </div>
    </div>
  );
}

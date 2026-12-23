import { formatTime } from '../format.js';

/**
 * The whole session at a glance: one bar per song, as wide as the song is long
 * and as tall as its energy, above the workout blocks on the same time scale.
 */
export default function EnergyTimeline({ playlist, currentIndex, onSelect }) {
  const { entries, blocks } = playlist;
  const last = entries.at(-1);
  const plannedSec = blocks.reduce((sum, block) => sum + block.minutes * 60, 0);
  const totalSec = Math.max(plannedSec, last.startSec + last.durationSec);
  const percent = (seconds) => `${(seconds / totalSec) * 100}%`;

  return (
    <div className="timeline">
      <div className="timeline-songs">
        {entries.map((entry, index) => {
          const label = `${formatTime(entry.startSec)} ${entry.title}, energy ${entry.energy}`;
          const props = {
            className: `bar energy-${entry.energy}`,
            style: {
              left: percent(entry.startSec),
              width: percent(entry.durationSec),
              height: `${entry.energy * 20}%`,
            },
            title: label,
          };
          return onSelect ? (
            <button
              key={entry.startSec}
              {...props}
              aria-label={`Play ${label}`}
              aria-current={index === currentIndex ? 'true' : undefined}
              onClick={() => onSelect(index)}
            />
          ) : (
            <span key={entry.startSec} {...props} />
          );
        })}
      </div>
      <div className="timeline-blocks">
        {blocks.map((block, index) => (
          <span key={index} style={{ width: percent(block.minutes * 60) }} title={`${block.label}, ${block.minutes} min`}>
            {block.label}
          </span>
        ))}
      </div>
    </div>
  );
}

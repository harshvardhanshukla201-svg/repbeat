/**
 * A loaded barbell, seen from the side. It also reads as a waveform: each plate
 * is as wide as its block or song is long, and as tall as its energy.
 * `plates` is a list of { start, length, energy, label, text }.
 */
export default function Barbell({ plates, total, currentIndex, onSelect }) {
  const percent = (amount) => `${(amount / total) * 100}%`;

  return (
    <div className="barbell">
      <div className="barbell-sleeve">
        {plates.map((plate, index) => {
          const props = {
            className: `barbell-plate energy-${plate.energy} ${index < currentIndex ? 'is-played' : ''}`,
            style: {
              left: percent(plate.start),
              '--length': percent(plate.length),
              '--order': index, // each plate slides on just after the one before
            },
            title: plate.label,
          };
          return onSelect ? (
            <button
              key={plate.start}
              {...props}
              aria-label={`Play ${plate.label}`}
              aria-current={index === currentIndex ? 'true' : undefined}
              onClick={() => onSelect(index)}
            />
          ) : (
            <span key={plate.start} {...props} aria-hidden="true">{plate.text}</span>
          );
        })}
      </div>
    </div>
  );
}

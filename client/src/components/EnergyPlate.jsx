/** Energy as a weight plate with record grooves, in competition plate colours. */
export default function EnergyPlate({ energy, className = '' }) {
  return (
    <span
      className={`plate energy-${energy} ${className}`}
      data-energy={energy}
      role="img"
      aria-label={`Energy ${energy} of 5`}
    />
  );
}

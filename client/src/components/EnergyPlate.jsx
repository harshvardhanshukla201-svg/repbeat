/** Energy shown as a weight plate, using competition plate colours. */
export default function EnergyPlate({ energy }) {
  return (
    <span className={`plate energy-${energy}`} role="img" aria-label={`Energy ${energy} of 5`}>
      {energy}
    </span>
  );
}

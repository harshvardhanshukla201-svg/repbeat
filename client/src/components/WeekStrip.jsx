/** Seven squares for a week. Training days are filled in, and rest days are empty. */
export default function WeekStrip({ days }) {
  return (
    <ol className="week" aria-label={`Training on days ${days.map(({ day }) => day).join(', ')}`}>
      {[1, 2, 3, 4, 5, 6, 7].map((number) => {
        const training = days.find(({ day }) => day === number);
        return (
          <li key={number} className={training ? 'is-training' : undefined} title={training?.name ?? 'Rest'}>
            {number}
          </li>
        );
      })}
    </ol>
  );
}

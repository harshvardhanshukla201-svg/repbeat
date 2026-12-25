import { useState } from 'react';
import { ArrowRightIcon, PlusIcon } from '@phosphor-icons/react';
import { splitsApi } from '../api.js';
import { navigate } from '../route.js';
import { daysOf } from '../week.js';
import PageHeader from './PageHeader.jsx';
import WeekStrip from './WeekStrip.jsx';

/** Ready-made training weeks. Choosing one saves its days as workouts. */
export default function SplitsView({ splits, workouts, runAction }) {
  const [adding, setAdding] = useState(false);

  async function addSplit(split) {
    setAdding(true);
    const days = await runAction(() => splitsApi.add(split.id));
    setAdding(false);
    if (days) navigate(`splits/${split.id}`);
  }

  return (
    <section>
      <PageHeader title="Weekly splits" meta="Real training plans. Pick one and get every training day of the week." />
      <ul className="split-cards">
        {splits.map((split) => {
          const added = daysOf(workouts, split.id).length > 0;
          return (
            <li key={split.id}>
              <div>
                <h2>{split.name}</h2>
                <p className="muted">{split.days.length} days a week. {split.level}.</p>
              </div>
              <WeekStrip days={split.days} />
              <p>{split.summary}</p>
              <p className="muted">{[...new Set(split.days.map((day) => day.name))].join(', ')}</p>
              <div className="split-footer">
                {added ? (
                  <a className="button" href={`#/splits/${split.id}`}>Open my week<ArrowRightIcon weight="bold" aria-hidden="true" /></a>
                ) : (
                  <button className="primary" disabled={adding} onClick={() => addSplit(split)}>
                    <PlusIcon weight="bold" aria-hidden="true" />Use this split
                  </button>
                )}
                <a className="muted" href={split.source.url} target="_blank" rel="noreferrer">Plan from {split.source.name}</a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

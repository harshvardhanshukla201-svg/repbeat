import { ArrowUpIcon, PlusIcon, XIcon } from '@phosphor-icons/react';
import { BLOCK_TYPES, totalMinutes } from '../format.js';
import { useForm } from '../useForm.js';
import Field from './Field.jsx';

const STARTER_BLOCKS = [
  { label: 'Warm-up', type: 'warmup', minutes: 10 },
  { label: 'Heavy sets', type: 'heavy', minutes: 25 },
  { label: 'Cool-down', type: 'cooldown', minutes: 5 },
];

export default function WorkoutForm({ workout, onSubmit }) {
  const { values, error, saving, setValue, handleSubmit } = useForm(
    { name: workout?.name ?? '', blocks: workout?.blocks ?? STARTER_BLOCKS },
    onSubmit,
  );
  const { blocks } = values;

  const updateBlock = (index, changes) =>
    setValue('blocks', blocks.map((block, i) => (i === index ? { ...block, ...changes } : block)));

  const removeBlock = (index) => setValue('blocks', blocks.filter((_, i) => i !== index));

  const moveUp = (index) => {
    const reordered = [...blocks];
    [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]];
    setValue('blocks', reordered);
  };

  const addBlock = () => setValue('blocks', [...blocks, { label: '', type: 'light', minutes: 10 }]);

  return (
    <form onSubmit={handleSubmit}>
      <Field label="Name" error={error?.fields?.name}>
        <input
          value={values.name}
          onChange={(e) => setValue('name', e.target.value)}
          placeholder="Push day"
          required
          maxLength={80}
        />
      </Field>

      <fieldset className="field">
        <legend className="field-label">Blocks, {totalMinutes(blocks)} min in total</legend>
        <ol className="block-list">
          {blocks.map((block, index) => (
            <li key={index}>
              <input
                aria-label={`Block ${index + 1} name`}
                value={block.label}
                onChange={(e) => updateBlock(index, { label: e.target.value })}
                placeholder="Bench press"
                required
                maxLength={60}
              />
              <select
                aria-label={`Block ${index + 1} type`}
                value={block.type}
                onChange={(e) => updateBlock(index, { type: e.target.value })}
              >
                {Object.entries(BLOCK_TYPES).map(([type, label]) => (
                  <option key={type} value={type}>{label}</option>
                ))}
              </select>
              <input
                aria-label={`Block ${index + 1} minutes`}
                type="number"
                min="1"
                max="120"
                value={block.minutes || ''}
                onChange={(e) => updateBlock(index, { minutes: Number(e.target.value) })}
                required
              />
              <button type="button" className="icon-button" title="Move up" aria-label={`Move block ${index + 1} up`} disabled={index === 0} onClick={() => moveUp(index)}>
                <ArrowUpIcon weight="bold" aria-hidden="true" />
              </button>
              <button type="button" className="icon-button" title="Remove" aria-label={`Remove block ${index + 1}`} disabled={blocks.length === 1} onClick={() => removeBlock(index)}>
                <XIcon weight="bold" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
        <button type="button" onClick={addBlock} disabled={blocks.length >= 12}><PlusIcon weight="bold" aria-hidden="true" />Add block</button>
      </fieldset>

      {error && !error.fields?.name && <p className="field-error" role="alert">{error.message}</p>}
      <button className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save workout'}</button>
    </form>
  );
}

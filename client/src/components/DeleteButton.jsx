import { useState } from 'react';
import { TrashIcon } from '@phosphor-icons/react';
import Dialog from './Dialog.jsx';

/** A delete button that asks first. `compact` shows only the icon. */
export default function DeleteButton({ name, note, onDelete, compact = false }) {
  const [asking, setAsking] = useState(false);

  function confirm() {
    setAsking(false);
    onDelete();
  }

  return (
    <>
      <button
        className={compact ? 'icon-button' : undefined}
        aria-label={compact ? `Delete ${name}` : undefined}
        title={compact ? 'Delete' : undefined}
        onClick={() => setAsking(true)}
      >
        <TrashIcon weight="bold" aria-hidden="true" />{!compact && 'Delete'}
      </button>
      {asking && (
        <Dialog title={`Delete ${name}?`} onClose={() => setAsking(false)}>
          <p>{note}</p>
          <div className="actions dialog-actions">
            <button onClick={() => setAsking(false)}>Keep it</button>
            <button className="danger" onClick={confirm}>Delete</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

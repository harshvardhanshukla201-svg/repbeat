import { useEffect, useRef } from 'react';
import { XIcon } from '@phosphor-icons/react';

/** The browser's own <dialog>, which handles focus trapping and the Escape key. */
export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    element.showModal();
    // showModal() focuses the Close button, so move to the first text field.
    element.querySelector('form input:not([type="file"])')?.focus();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault(); // let React remove the dialog instead
        onClose();
      }}
    >
      <div className="dialog-header">
        <h2 id="dialog-title">{title}</h2>
        <button type="button" className="icon-button" aria-label="Close" onClick={onClose}><XIcon weight="bold" aria-hidden="true" /></button>
      </div>
      {children}
    </dialog>
  );
}

import { useState } from 'react';

/** Shared form state: values, errors, and whether a save is running. */
export function useForm(initialValues, onSubmit) {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const setValue = (name, value) => setValues((current) => ({ ...current, [name]: value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return { values, error, saving, setValue, handleSubmit };
}

import { useId } from 'react';

/** Label + input wrapper that shows a validation message under the control. */
export default function FormField({ label, error, hint, children, required = false }) {
  const id = useId();
  const errorId = `${id}-error`;
  const control = children({
    id,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? errorId : undefined,
  });

  return (
    <div className={error ? 'field has-error' : 'field'}>
      <label htmlFor={id}>
        {label}
        {required && <span className="required"> *</span>}
      </label>
      {control}
      {hint && !error && <small className="muted">{hint}</small>}
      {error && (
        <small id={errorId} className="field-error">
          {error}
        </small>
      )}
    </div>
  );
}

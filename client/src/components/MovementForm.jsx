import { useState } from 'react';
import { MOVEMENT_TYPES } from '../utils/constants.js';
import { formatNumber } from '../utils/format.js';
import FormField from './FormField.jsx';

const EMPTY = { type: 'OUT', quantity: '', note: '', reference: '' };

/** Returns the stock level after the movement, or null if the quantity is not valid yet. */
export function projectedBalance(type, quantity, current) {
  if (!/^\d+$/.test(String(quantity).trim())) return null;
  const amount = Number(quantity);
  if (type === 'IN') return current + amount;
  if (type === 'OUT') return current - amount;
  return amount;
}

export function validateMovement(values, currentQuantity, unit = 'pcs') {
  const errors = {};
  const raw = String(values.quantity).trim();
  const minimum = values.type === 'ADJUST' ? 0 : 1;

  if (!/^\d+$/.test(raw) || Number(raw) < minimum) {
    errors.quantity = values.type === 'ADJUST' ? 'Enter the counted quantity (0 or more)' : 'Enter a whole number of at least 1';
  } else if (values.type === 'OUT' && Number(raw) > currentQuantity) {
    errors.quantity = `Only ${formatNumber(currentQuantity)} ${unit} in stock`;
  }
  if (values.type === 'ADJUST' && !values.note.trim()) {
    errors.note = 'Add a reason for the adjustment';
  }
  return errors;
}

export default function MovementForm({ product, onSubmit, serverErrors = {} }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const allErrors = { ...serverErrors, ...errors };
  const balance = projectedBalance(values.type, values.quantity, product.quantity);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = validateMovement(values, product.quantity, product.unit);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      const succeeded = await onSubmit({ ...values, quantity: Number(values.quantity) });
      if (succeeded) setValues((prev) => ({ ...EMPTY, type: prev.type }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="stack" onSubmit={handleSubmit} noValidate>
      <div className="segmented" role="radiogroup" aria-label="Movement type">
        {Object.entries(MOVEMENT_TYPES).map(([type, { label }]) => (
          <label key={type} className={values.type === type ? 'active' : undefined}>
            <input type="radio" name="type" value={type} checked={values.type === type} onChange={handleChange} />
            {label}
          </label>
        ))}
      </div>

      <FormField
        label={values.type === 'ADJUST' ? `Counted quantity (${product.unit})` : `Quantity (${product.unit})`}
        error={allErrors.quantity}
        hint={balance !== null && balance >= 0 ? `New balance: ${formatNumber(balance)} ${product.unit}` : undefined}
      >
        {(a11y) => <input {...a11y} name="quantity" inputMode="numeric" value={values.quantity} onChange={handleChange} />}
      </FormField>

      <FormField label={values.type === 'ADJUST' ? 'Reason' : 'Note'} error={allErrors.note} required={values.type === 'ADJUST'}>
        {(a11y) => (
          <input
            {...a11y}
            name="note"
            value={values.note}
            onChange={handleChange}
            maxLength={200}
            placeholder={values.type === 'ADJUST' ? 'e.g. Monthly count, 2 damaged' : 'e.g. Counter sale'}
          />
        )}
      </FormField>

      <FormField label="Reference" error={allErrors.reference} hint="Invoice or purchase order number (optional)">
        {(a11y) => <input {...a11y} name="reference" value={values.reference} onChange={handleChange} maxLength={50} className="mono" />}
      </FormField>

      <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
        {submitting ? 'Recording…' : `Record ${MOVEMENT_TYPES[values.type].label.toLowerCase()}`}
      </button>
    </form>
  );
}

import { useState } from 'react';
import { UNITS } from '../utils/constants.js';
import { formatCurrency, marginPercent } from '../utils/format.js';
import FormField from './FormField.jsx';

const EMPTY = {
  name: '',
  sku: '',
  category: '',
  unit: 'pcs',
  costPrice: '',
  sellingPrice: '',
  reorderLevel: '5',
  openingStock: '0',
  supplier: '',
  description: '',
};

const NUMBER_FIELDS = ['costPrice', 'sellingPrice', 'reorderLevel', 'openingStock'];

const toFormValues = (product) => {
  if (!product) return EMPTY;
  return Object.fromEntries(Object.keys(EMPTY).map((key) => [key, String(product[key] ?? EMPTY[key])]));
};

const isWholeNumber = (value) => /^\d+$/.test(String(value).trim());
const isMoney = (value) => /^\d+(\.\d{1,2})?$/.test(String(value).trim());

/** Client-side checks mirror the API rules so users get instant feedback. */
export function validateProduct(values, { isNew }) {
  const errors = {};
  if (values.name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!/^[A-Za-z0-9-]{3,20}$/.test(values.sku.trim())) errors.sku = 'SKU must be 3-20 letters, numbers or dashes';
  if (!values.category.trim()) errors.category = 'Category is required';
  if (!isMoney(values.costPrice)) errors.costPrice = 'Enter a price like 120 or 99.50';
  if (!isMoney(values.sellingPrice)) errors.sellingPrice = 'Enter a price like 120 or 99.50';
  if (!isWholeNumber(values.reorderLevel)) errors.reorderLevel = 'Enter a whole number (0 or more)';
  if (isNew && !isWholeNumber(values.openingStock)) errors.openingStock = 'Enter a whole number (0 or more)';
  return errors;
}

export default function ProductForm({ initialValues, categories = [], onSubmit, submitLabel = 'Save', serverErrors = {} }) {
  const isNew = !initialValues;
  const [values, setValues] = useState(() => toFormValues(initialValues));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const allErrors = { ...serverErrors, ...errors };
  const showMargin = isMoney(values.costPrice) && isMoney(values.sellingPrice) && Number(values.sellingPrice) > 0;
  const sellingBelowCost = showMargin && Number(values.sellingPrice) < Number(values.costPrice);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = validateProduct(values, { isNew });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const payload = { ...values };
    for (const key of NUMBER_FIELDS) payload[key] = Number(values[key]);
    if (!isNew) delete payload.openingStock;

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  };

  const inputProps = (name) => ({ name, value: values[name], onChange: handleChange });

  return (
    <form className="card form-grid" onSubmit={handleSubmit} noValidate>
      <div className="span-2">
        <FormField label="Product name" error={allErrors.name} required>
          {(a11y) => <input {...a11y} {...inputProps('name')} placeholder="e.g. Basmati Rice 5kg" maxLength={120} />}
        </FormField>
      </div>

      <FormField label="SKU" error={allErrors.sku} hint="Unique code, e.g. GRO-RICE-5" required>
        {(a11y) => <input {...a11y} {...inputProps('sku')} className="mono" maxLength={20} />}
      </FormField>
      <FormField label="Category" error={allErrors.category} required>
        {(a11y) => (
          <>
            <input {...a11y} {...inputProps('category')} list="category-options" placeholder="e.g. Groceries" maxLength={50} />
            <datalist id="category-options">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </>
        )}
      </FormField>

      <FormField label="Cost price (₹)" error={allErrors.costPrice} required>
        {(a11y) => <input {...a11y} {...inputProps('costPrice')} inputMode="decimal" placeholder="0.00" />}
      </FormField>
      <FormField
        label="Selling price (₹)"
        error={allErrors.sellingPrice}
        hint={
          showMargin
            ? `Margin ${marginPercent(Number(values.costPrice), Number(values.sellingPrice))}% · profit ${formatCurrency(Number(values.sellingPrice) - Number(values.costPrice))} per unit`
            : undefined
        }
        required
      >
        {(a11y) => <input {...a11y} {...inputProps('sellingPrice')} inputMode="decimal" placeholder="0.00" />}
      </FormField>
      {sellingBelowCost && (
        <p className="span-2 warning-text" role="status">
          Heads up: the selling price is lower than the cost price.
        </p>
      )}

      <FormField label="Unit" error={allErrors.unit}>
        {(a11y) => (
          <select {...a11y} {...inputProps('unit')}>
            {UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </select>
        )}
      </FormField>
      <FormField label="Reorder level" error={allErrors.reorderLevel} hint="Flag as low stock at or below this quantity">
        {(a11y) => <input {...a11y} {...inputProps('reorderLevel')} inputMode="numeric" />}
      </FormField>

      {isNew && (
        <FormField label="Opening stock" error={allErrors.openingStock} hint="Recorded as the first stock-in entry">
          {(a11y) => <input {...a11y} {...inputProps('openingStock')} inputMode="numeric" />}
        </FormField>
      )}
      <FormField label="Supplier" error={allErrors.supplier}>
        {(a11y) => <input {...a11y} {...inputProps('supplier')} placeholder="e.g. Sharma Wholesale" maxLength={100} />}
      </FormField>

      <div className="span-2">
        <FormField label="Description" error={allErrors.description} hint={`${values.description.length}/500`}>
          {(a11y) => <textarea {...a11y} {...inputProps('description')} rows={3} maxLength={500} />}
        </FormField>
      </div>

      <div className="span-2 form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}

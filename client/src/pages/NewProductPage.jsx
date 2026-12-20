import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage, getFieldErrors } from '../api/http.js';
import { createProduct } from '../api/inventory.js';
import Alert from '../components/Alert.jsx';
import ProductForm from '../components/ProductForm.jsx';
import useCategories from '../hooks/useCategories.js';

export default function NewProductPage() {
  const navigate = useNavigate();
  const categories = useCategories();
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (values) => {
    setError('');
    setFieldErrors({});
    try {
      const created = await createProduct(values);
      navigate(`/products/${created._id}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    }
  };

  return (
    <div className="stack-lg narrow">
      <Link to="/products" className="back-link">
        ← All products
      </Link>
      <h1>New product</h1>
      <Alert>{error}</Alert>
      <ProductForm categories={categories} onSubmit={handleSubmit} submitLabel="Create product" serverErrors={fieldErrors} />
    </div>
  );
}

import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getErrorMessage, getFieldErrors } from '../api/http.js';
import { updateProduct } from '../api/inventory.js';
import Alert from '../components/Alert.jsx';
import ProductForm from '../components/ProductForm.jsx';
import Spinner from '../components/Spinner.jsx';
import useCategories from '../hooks/useCategories.js';
import useProduct from '../hooks/useProduct.js';

export default function EditProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const categories = useCategories();
  const { product, error: loadError, notFound, reload } = useProduct(id);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  if (notFound) {
    return (
      <div className="empty-state card">
        <h2>Product not found</h2>
        <Link to="/products" className="btn btn-primary">
          Back to products
        </Link>
      </div>
    );
  }
  if (loadError) return <Alert onRetry={reload}>{loadError}</Alert>;
  if (!product) return <Spinner />;

  const handleSubmit = async (values) => {
    setError('');
    setFieldErrors({});
    try {
      await updateProduct(id, values);
      navigate(`/products/${id}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    }
  };

  return (
    <div className="stack-lg narrow">
      <Link to={`/products/${id}`} className="back-link">
        ← Back to {product.name}
      </Link>
      <h1>Edit product</h1>
      <p className="muted">To change the quantity in stock, record a stock movement on the product page.</p>
      <Alert>{error}</Alert>
      <ProductForm
        initialValues={product}
        categories={categories}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
        serverErrors={fieldErrors}
      />
    </div>
  );
}

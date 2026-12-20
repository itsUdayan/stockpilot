import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="empty-state card">
      <h1>404</h1>
      <p className="muted">We couldn&apos;t find that page.</p>
      <Link to="/dashboard" className="btn btn-primary">
        Go to dashboard
      </Link>
    </div>
  );
}

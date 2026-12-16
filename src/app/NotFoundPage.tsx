import { Link } from 'react-router-dom';
import { EmptyState } from '../shared/components/EmptyState';

export function NotFoundPage() {
  return (
    <div className="page">
      <EmptyState title="This page doesn't exist.">
        <Link to="/" className="btn">
          Go to people
        </Link>
      </EmptyState>
    </div>
  );
}

import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="empty">
      <h3>Page not found</h3>
      <p>The page you are looking for does not exist.</p>
      <Link className="btn" to="/">Back to projects</Link>
    </div>
  );
}

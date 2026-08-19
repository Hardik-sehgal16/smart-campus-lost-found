import { Link } from 'react-router-dom';
import { AlertIcon } from '../components/Icons';

export default function NotFound() {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <AlertIcon width={30} height={30} />
      </div>
      <h1 style={{ margin: '0.2rem 0' }}>404</h1>
      <p className="muted">That page doesn't exist.</p>
      <Link className="btn btn-primary" to="/">
        Back to Browse
      </Link>
    </div>
  );
}

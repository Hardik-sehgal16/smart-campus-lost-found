import { Link } from 'react-router-dom';
import { CompassIcon } from './Icons';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <div className="footer-brand">
            <span className="brand-mark">
              <CompassIcon />
            </span>
            Reclaim
          </div>
          <p className="muted small" style={{ maxWidth: '34ch' }}>
            AI-assisted lost &amp; found for the whole campus. Report it, get matched, verify, done.
          </p>
          <div className="footer-stack">
            <span className="stack-label">Built with</span>
            <div className="stack-badges">
              {['React', 'Express', 'MongoDB', 'FastAPI', 'Socket.IO'].map((t) => (
                <span className="stack-badge" key={t}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="footer-col">
          <h4>Product</h4>
          <Link to="/browse">Browse reports</Link>
          <Link to="/report">Report an item</Link>
          <a href="/#how">How it works</a>
          <a href="/#ai">The matching engine</a>
        </div>

        <div className="footer-col">
          <h4>Account</h4>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/my-claims">My claims</Link>
          <Link to="/my-matches">My matches</Link>
          <Link to="/login">Sign in</Link>
        </div>
      </div>
      <div className="footer-bottom">
        Reclaim · Smart Campus Initiative · {new Date().getFullYear()}
      </div>
    </footer>
  );
}

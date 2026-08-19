export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <div className="footer-brand">🎒 Campus Lost &amp; Found</div>
          <p className="muted small">AI-assisted lost &amp; found for the whole campus community.</p>
        </div>
        <div className="footer-stack">
          <span className="stack-label">Built with</span>
          <div className="stack-badges">
            <span className="stack-badge">React</span>
            <span className="stack-badge">Express</span>
            <span className="stack-badge">MongoDB</span>
            <span className="stack-badge">FastAPI</span>
            <span className="stack-badge">Socket.IO</span>
          </div>
        </div>
      </div>
      <div className="footer-bottom muted small">
        Smart Campus Initiative &middot; Final Year Project &middot; {new Date().getFullYear()}
      </div>
    </footer>
  );
}

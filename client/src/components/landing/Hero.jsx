import { Link } from 'react-router-dom';
import useMagnetic from '../../hooks/useMagnetic';
import useCountUp from '../../hooks/useCountUp';
import AiMatchFlow from './AiMatchFlow';
import { PlusIcon, SearchIcon, ArrowRightIcon } from '../Icons';

function Stat({ value, label, suffix = '' }) {
  const n = useCountUp(value);
  return (
    <div className="hero-stat">
      <strong>
        {Math.round(n)}
        {suffix}
      </strong>
      <span>{label}</span>
    </div>
  );
}

export default function Hero({ user, stats }) {
  const cta = useMagnetic(5);

  return (
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow">
          <span className="pip">AI</span> Campus lost &amp; found, reinvented
        </span>
        <h1>
          Lost something?
          <span className="line-2">Let AI find it.</span>
        </h1>
        <p className="hero-sub">
          Report a lost or found item in under a minute. Our matching engine scores every report on
          category, description, location, colour and time — and surfaces the reunion before you
          even go looking.
        </p>
        <div className="hero-actions">
          <Link ref={cta} className="btn btn-primary btn-lg" to={user ? '/report' : '/register'}>
            <PlusIcon width={17} height={17} /> Report lost item
          </Link>
          <Link className="btn btn-ghost btn-lg" to={user ? '/report' : '/register'}>
            Report found item
          </Link>
          <Link className="btn btn-ghost btn-lg" to="/browse">
            <SearchIcon width={16} height={16} /> Browse
          </Link>
        </div>
        {stats && (
          <div className="hero-stats">
            <Stat value={stats.total} label="reports on campus" />
            <Stat value={stats.lost} label="currently lost" />
            <Stat value={stats.found} label="currently found" />
            <Stat value={stats.reunitedRate} suffix="%" label="reunited rate" />
          </div>
        )}
        {!stats && (
          <div className="hero-stats">
            <div className="hero-stat">
              <strong>AI</strong>
              <span>weighted matching</span>
            </div>
            <div className="hero-stat">
              <strong>Live</strong>
              <span>real-time alerts</span>
            </div>
            <div className="hero-stat">
              <strong>Verified</strong>
              <span>security-checked claims</span>
            </div>
          </div>
        )}
        <a
          href="#how"
          className="link-button"
          style={{ marginTop: '1.4rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
        >
          See how it works <ArrowRightIcon width={14} height={14} />
        </a>
      </div>

      <div className="hero-visual" aria-hidden="false">
        <AiMatchFlow />
      </div>
    </section>
  );
}

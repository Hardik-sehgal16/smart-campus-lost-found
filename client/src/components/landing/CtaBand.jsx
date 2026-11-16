import { Link } from 'react-router-dom';
import useInView from '../../hooks/useInView';
import useMagnetic from '../../hooks/useMagnetic';
import { PlusIcon, SearchIcon } from '../Icons';

export default function CtaBand({ user }) {
  const [ref, inView] = useInView();
  const cta = useMagnetic(6);

  return (
    <section ref={ref} className={`section section-anchor reveal ${inView ? 'in' : ''}`}>
      <div className="cta-band">
        <h2>Your lost item is probably already found.</h2>
        <p>Report it now and let the matching engine do the searching. It takes under a minute.</p>
        <div className="btn-row">
          <Link ref={cta} className="btn btn-primary btn-lg" to={user ? '/report' : '/register'}>
            <PlusIcon width={17} height={17} /> {user ? 'Report an item' : 'Create your account'}
          </Link>
          <Link className="btn btn-ghost btn-lg" to="/browse">
            <SearchIcon width={16} height={16} /> Browse reports
          </Link>
        </div>
      </div>
    </section>
  );
}

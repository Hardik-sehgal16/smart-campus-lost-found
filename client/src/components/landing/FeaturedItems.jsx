import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import Section from './Section';
import ItemCard from '../ItemCard';
import { ItemGridSkeleton } from '../Skeleton';
import { ArrowRightIcon } from '../Icons';

export default function FeaturedItems() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    api
      .get('/items', { params: { limit: 8 } })
      .then((r) => setItems(r.data.data.items || []))
      .catch(() => setItems([]));
  }, []);

  return (
    <Section
      id="featured"
      kicker="Discovery"
      title="Featured reports"
      subtitle="A live window into what’s lost and found around campus right now."
    >
      {items === null ? (
        <ItemGridSkeleton count={8} />
      ) : items.length === 0 ? (
        <p className="center muted">No reports yet — be the first.</p>
      ) : (
        <>
          <div className="item-grid featured">
            {items.map((it) => (
              <ItemCard key={it._id} item={it} />
            ))}
          </div>
          <div className="center" style={{ marginTop: '2rem' }}>
            <Link className="btn btn-ghost btn-lg" to="/browse">
              Browse all items <ArrowRightIcon width={16} height={16} />
            </Link>
          </div>
        </>
      )}
    </Section>
  );
}

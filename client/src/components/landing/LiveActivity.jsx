import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import Section from './Section';
import { CategoryIcon, MapPinIcon } from '../Icons';

const timeAgo = (iso) => {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export default function LiveActivity() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api
      .get('/items', { params: { limit: 10 } })
      .then((r) => setItems(r.data.data.items || []))
      .catch(() => {});
  }, []);

  if (items.length === 0) return null;

  return (
    <Section
      id="activity"
      kicker="Live on campus"
      title="Recently reported"
      subtitle="New lost and found reports land here the moment students submit them."
    >
      <div className="activity-rail">
        {items.map((it) => (
          <Link key={it._id} to={`/items/${it._id}`} className="activity-card">
            <div className="row">
              <span className={`badge-inline badge-${it.reportType}`}>{it.reportType}</span>
              <span className="when">{timeAgo(it.createdAt)}</span>
            </div>
            <strong>{it.title}</strong>
            <span className="sub">
              <CategoryIcon category={it.category} width={13} height={13} /> {it.category}
              <span className="dot-sep">·</span>
              <MapPinIcon width={12} height={12} /> {it.location}
            </span>
            <span className="sub" style={{ marginTop: 'auto' }}>
              <span className="pulse-dot" /> {it.status}
            </span>
          </Link>
        ))}
      </div>
    </Section>
  );
}

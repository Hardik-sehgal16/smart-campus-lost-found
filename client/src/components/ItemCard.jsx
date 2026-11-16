import { Link } from 'react-router-dom';
import { fileUrl } from '../api/client';
import { CategoryIcon, MapPinIcon, SparklesIcon } from './Icons';
import useTilt from '../hooks/useTilt';

export default function ItemCard({ item, matchPercent }) {
  const cover = item.images && item.images.length > 0 ? fileUrl(item.images[0]) : null;
  const tiltRef = useTilt({ max: 6, lift: 10 });

  return (
    <Link to={`/items/${item._id}`} ref={tiltRef} className="item-card tilt">
      <div className="tilt-inner">
        <div className="item-card-image">
          {cover ? (
            <img src={cover} alt={item.title} loading="lazy" />
          ) : (
            <div className="item-card-placeholder">
              <CategoryIcon category={item.category} width={30} height={30} />
            </div>
          )}
          <span className={`badge badge-${item.reportType}`}>{item.reportType}</span>
          <span className={`status status-${item.status} floating-status`}>{item.status}</span>
        </div>
        <div className="item-card-body">
          <h3>{item.title}</h3>
          <p className="item-card-tags">
            <span className="chip">
              <CategoryIcon category={item.category} width={13} height={13} /> {item.category}
            </span>
            <span className="chip">
              <MapPinIcon width={13} height={13} /> {item.location}
            </span>
            {item.color ? <span className="chip">{item.color}</span> : null}
          </p>
          <p className="item-card-desc">{item.description}</p>
          <div className="item-card-meta">
            <span>
              {new Date(item.timestamp).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            {matchPercent != null && (
              <span className="match-tag">
                <SparklesIcon width={11} height={11} /> {Math.round(matchPercent)}%
              </span>
            )}
          </div>
        </div>
        <span className="tilt-glare" aria-hidden="true" />
      </div>
    </Link>
  );
}

import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api, { fileUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CategoryIcon, MapPinIcon, SparklesIcon, ChevronLeftIcon } from '../components/Icons';

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [claimText, setClaimText] = useState('');
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimSubmitted, setClaimSubmitted] = useState(false);

  const [matches, setMatches] = useState(null);
  const [matching, setMatching] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/items/${id}`);
      setItem(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Item not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const isOwner = user && item && item.reportedBy?._id === user.id;

  const handleDelete = async () => {
    if (!window.confirm('Delete this item permanently?')) return;
    try {
      await api.delete(`/items/${id}`);
      toast.success('Item deleted');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete item');
    }
  };

  const handleClaim = async (e) => {
    e.preventDefault();
    setClaimSubmitting(true);
    try {
      await api.post('/claims', { item: id, proofDescription: claimText });
      toast.success('Claim submitted — security will review it soon.');
      setClaimSubmitted(true);
      setClaimText('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit claim');
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleFindMatches = async () => {
    setMatching(true);
    setMatches(null);
    try {
      const res = await api.post('/matches/find', { itemId: id, threshold: 0.5 });
      setMatches(res.data.data.matches || []);
      toast.success(`Found ${res.data.data.totalMatches} potential match(es).`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Matching failed');
    } finally {
      setMatching(false);
    }
  };

  if (loading)
    return (
      <div className="page">
        <div className="skeleton skeleton-line" style={{ width: 140, marginBottom: '1.5rem' }} />
        <div className="item-detail-grid">
          <div className="skeleton" style={{ height: 380, borderRadius: 16 }} />
          <div className="card skeleton-card">
            <div className="skeleton skeleton-line" style={{ width: '60%' }} />
            <div className="skeleton skeleton-line" style={{ width: '40%' }} />
            <div className="skeleton skeleton-line" style={{ width: '90%' }} />
            <div className="skeleton skeleton-line" style={{ width: '80%' }} />
          </div>
        </div>
      </div>
    );
  if (error && !item) return <div className="alert alert-error">{error}</div>;
  if (!item) return null;

  return (
    <div className="page item-detail">
      <Link to="/" className="back-link">
        <ChevronLeftIcon width={15} height={15} /> Back to Browse
      </Link>

      <div className="item-detail-grid">
        <div className="item-detail-media">
          {item.images && item.images.length > 0 ? (
            <img src={fileUrl(item.images[0])} alt={item.title} />
          ) : (
            <div className="item-card-placeholder large">
              <CategoryIcon category={item.category} width={44} height={44} />
            </div>
          )}
        </div>

        <div className="item-detail-info card">
          <div className="item-detail-header">
            <span className={`badge-inline badge-${item.reportType}`}>{item.reportType}</span>
            <span className={`status status-${item.status}`}>{item.status}</span>
          </div>
          <h1>{item.title}</h1>
          <p className="item-card-tags">
            <span className="chip">
              <CategoryIcon category={item.category} width={13} height={13} /> {item.category}
            </span>
            <span className="chip">
              <MapPinIcon width={13} height={13} /> {item.location}
            </span>
            <span className="chip">{new Date(item.timestamp).toLocaleString()}</span>
          </p>
          <p className="item-detail-desc">{item.description}</p>
          <p className="muted small">
            Reported by {item.reportedBy?.name || 'someone'} ({item.reportedBy?.role})
          </p>

          {isOwner && (
            <div className="btn-row">
              <button className="btn btn-ghost" onClick={handleFindMatches} disabled={matching}>
                <SparklesIcon width={15} height={15} /> {matching ? 'Searching…' : 'Find matches'}
              </button>
              <button className="btn btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          )}

          {matches && (
            <div className="match-results">
              {matches.length === 0 ? (
                <p className="muted small">No matches above the threshold yet — check back later.</p>
              ) : (
                <ul className="match-list">
                  {matches.map((m, i) => (
                    <li key={i}>
                      <span className="match-score">{(m.score * 100).toFixed(0)}%</span>
                      {m.reason || 'partial match'}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {user && !isOwner && item.reportType === 'found' && item.status === 'open' && !claimSubmitted && (
            <form className="claim-form" onSubmit={handleClaim}>
              <h3>Claim this item</h3>
              <textarea
                placeholder="Describe something only the owner would know (e.g. a scratch, contents, serial number)…"
                value={claimText}
                onChange={(e) => setClaimText(e.target.value)}
                required
                rows={3}
              />
              <button className="btn btn-primary" type="submit" disabled={claimSubmitting}>
                {claimSubmitting ? 'Submitting…' : 'Submit claim'}
              </button>
            </form>
          )}

          {claimSubmitted && (
            <div className="alert alert-info">Your claim was submitted and is pending review.</div>
          )}

          {!user && (
            <div className="alert alert-info">
              <Link to="/login">Log in</Link> to claim this item.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

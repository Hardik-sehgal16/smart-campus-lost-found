import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api, { fileUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ScoreBreakdown from '../components/ScoreBreakdown';
import {
  CategoryIcon,
  MapPinIcon,
  SparklesIcon,
  ChevronLeftIcon,
  EditIcon,
  ClockIcon,
} from '../components/Icons';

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

  const load = useCallback(async () => {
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
  }, [id]);

  const loadMatches = useCallback(async () => {
    try {
      const res = await api.get('/matches/my-matches');
      const related = (res.data.data || []).filter(
        (m) => m.lostItem?._id === id || m.foundItem?._id === id
      );
      setMatches(related);
    } catch {
      /* matches are best-effort on this screen */
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const isOwner = user && item && item.reportedBy?._id === user.id;

  useEffect(() => {
    if (isOwner) loadMatches();
  }, [isOwner, loadMatches]);

  const handleDelete = async () => {
    if (!window.confirm('Delete this item permanently? Any claims and matches on it are removed too.')) return;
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
    try {
      const res = await api.post('/matches/find', { itemId: id, threshold: 0.4 });
      const { totalMatches, source } = res.data.data;
      toast.success(
        `Found ${totalMatches} potential match${totalMatches === 1 ? '' : 'es'}` +
          (source === 'local' ? ' (local engine).' : '.')
      );
      await Promise.all([load(), loadMatches()]);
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

  const canClaim =
    user &&
    !isOwner &&
    item.reportType === 'found' &&
    ['open', 'matched'].includes(item.status) &&
    !claimSubmitted;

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
            {item.color && <span className="chip">{item.color}</span>}
            {item.brand && <span className="chip">{item.brand}</span>}
            <span className="chip">
              <MapPinIcon width={13} height={13} /> {item.location}
            </span>
            <span className="chip">
              <ClockIcon width={13} height={13} /> {new Date(item.timestamp).toLocaleString()}
            </span>
          </p>
          <p className="item-detail-desc">{item.description}</p>
          <p className="muted small">
            Reported by {item.reportedBy?.name || 'someone'} ({item.reportedBy?.role})
          </p>

          {isOwner && (
            <div className="btn-row">
              <button className="btn btn-primary" onClick={handleFindMatches} disabled={matching}>
                <SparklesIcon width={15} height={15} /> {matching ? 'Searching…' : 'Find matches'}
              </button>
              <Link className="btn btn-ghost" to={`/items/${id}/edit`}>
                <EditIcon width={15} height={15} /> Edit
              </Link>
              <button className="btn btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          )}

          {canClaim && (
            <form className="claim-form" onSubmit={handleClaim}>
              <h3>Claim this item</h3>
              <textarea
                placeholder="Describe something only the owner would know (a scratch, the contents, a serial number)…"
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
            <div className="alert alert-info">
              Claim submitted — campus security will review your proof. Track it and see your next
              step in <Link to="/my-claims">My Claims</Link>.
            </div>
          )}

          {!user && (
            <div className="alert alert-info">
              <Link to="/login" state={{ from: `/items/${id}` }}>
                Log in
              </Link>{' '}
              to claim this item.
            </div>
          )}
        </div>
      </div>

      {isOwner && (
        <section className="detail-matches">
          <div className="page-header">
            <h2>
              <SparklesIcon width={18} height={18} /> Potential matches
            </h2>
            <p className="muted">
              How the engine scored the opposite-type reports against this one. Security confirms the real pairing.
            </p>
          </div>

          {matches === null ? (
            <p className="muted small">Loading…</p>
          ) : matches.length === 0 ? (
            <div className="card center muted">
              No matches yet. Click <strong>Find matches</strong> above to run the engine.
            </div>
          ) : (
            <div className="match-card-grid">
              {matches.map((m) => {
                const other = m.lostItem?._id === id ? m.foundItem : m.lostItem;
                return (
                  <div className="card match-card" key={m._id}>
                    <div className="match-card-head">
                      <span className="match-score-lg">{Math.round((m.finalScore || 0) * 100)}%</span>
                      <span className={`status status-claim-${
                        m.status === 'confirmed' ? 'approved' : m.status === 'dismissed' ? 'rejected' : 'pending'
                      }`}>
                        {m.status}
                      </span>
                    </div>
                    {other ? (
                      <Link to={`/items/${other._id}`} className="match-card-item">
                        <div className="match-card-thumb">
                          {other.images?.[0] ? (
                            <img src={fileUrl(other.images[0])} alt={other.title} />
                          ) : (
                            <CategoryIcon category={other.category} width={22} height={22} />
                          )}
                        </div>
                        <div>
                          <strong>{other.title}</strong>
                          <span className="muted small">
                            {other.category} · {other.location}
                          </span>
                        </div>
                      </Link>
                    ) : (
                      <p className="muted small">The other item was removed.</p>
                    )}
                    {m.reason && <p className="match-reason muted small">{m.reason}</p>}
                    <ScoreBreakdown scores={m.componentScores} compact />
                    {m.source && <p className="match-source muted small">engine: {m.source}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

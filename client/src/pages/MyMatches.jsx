import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RowSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { SparklesIcon } from '../components/Icons';

export default function MyMatches() {
  const { user } = useAuth();
  const toast = useToast();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const canModerate = user && (user.role === 'security' || user.role === 'admin');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/matches/my-matches');
      setMatches(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load matches');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (matchId, action) => {
    try {
      await api.put(`/matches/${matchId}/${action}`);
      toast.success(`Match ${action === 'confirm' ? 'confirmed' : 'dismissed'}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} match`);
    }
  };

  const statusClass = (s) => (s === 'confirmed' ? 'approved' : s === 'dismissed' ? 'rejected' : 'pending');

  return (
    <div className="page">
      <div className="page-header">
        <h1>My matches</h1>
        <p className="muted">Potential pairings the AI matching engine found for your items.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <RowSkeleton />
      ) : matches.length === 0 ? (
        <EmptyState
          icon={SparklesIcon}
          title="No matches yet"
          subtitle="Report an item and click “Find matches” on its detail page to search."
        />
      ) : (
        <div className="claim-list">
          {matches.map((match) => (
            <div className="card claim-item" key={match._id}>
              <div className="claim-item-header">
                <span className="match-score-lg">{(match.finalScore * 100).toFixed(0)}% match</span>
                <span className={`status status-claim-${statusClass(match.status)}`}>{match.status}</span>
              </div>
              <div className="match-pair">
                <div>
                  <strong>Lost:</strong>{' '}
                  {match.lostItem ? (
                    <Link to={`/items/${match.lostItem._id}`}>
                      {match.lostItem.category} · {match.lostItem.location}
                    </Link>
                  ) : (
                    'removed'
                  )}
                </div>
                <div>
                  <strong>Found:</strong>{' '}
                  {match.foundItem ? (
                    <Link to={`/items/${match.foundItem._id}`}>
                      {match.foundItem.category} · {match.foundItem.location}
                    </Link>
                  ) : (
                    'removed'
                  )}
                </div>
              </div>
              {canModerate && match.status === 'pending' && (
                <div className="btn-row">
                  <button className="btn btn-primary" onClick={() => act(match._id, 'confirm')}>
                    Confirm
                  </button>
                  <button className="btn btn-danger" onClick={() => act(match._id, 'dismiss')}>
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

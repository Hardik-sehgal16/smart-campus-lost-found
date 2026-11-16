import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { fileUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSocket } from '../context/SocketContext';
import { RowSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import ScoreBreakdown from '../components/ScoreBreakdown';
import { SparklesIcon, CategoryIcon } from '../components/Icons';

const statusClass = (s) =>
  s === 'confirmed' ? 'approved' : s === 'dismissed' ? 'rejected' : 'pending';

function MatchItem({ label, item }) {
  return (
    <div className="match-side">
      <span className="match-side-label">{label}</span>
      {item ? (
        <Link to={`/items/${item._id}`} className="match-side-item">
          <div className="match-card-thumb">
            {item.images?.[0] ? (
              <img src={fileUrl(item.images[0])} alt={item.title} />
            ) : (
              <CategoryIcon category={item.category} width={20} height={20} />
            )}
          </div>
          <div>
            <strong>{item.title}</strong>
            <span className="muted small">
              {item.category} · {item.location}
            </span>
          </div>
        </Link>
      ) : (
        <span className="muted small">removed</span>
      )}
    </div>
  );
}

export default function MyMatches() {
  const { user } = useAuth();
  const toast = useToast();
  const { socket } = useSocket();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const canModerate = user && (user.role === 'security' || user.role === 'admin');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/matches/my-matches');
      setMatches(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load matches');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Live-refresh when the server pushes a match event.
  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => load();
    socket.on('match:new', refresh);
    socket.on('match:confirmed', refresh);
    return () => {
      socket.off('match:new', refresh);
      socket.off('match:confirmed', refresh);
    };
  }, [socket, load]);

  const act = async (matchId, action) => {
    try {
      await api.put(`/matches/${matchId}/${action}`);
      toast.success(`Match ${action === 'confirm' ? 'confirmed' : 'dismissed'}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} match`);
    }
  };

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
          subtitle="Report an item and hit “Find matches” on its detail page to run the engine."
        />
      ) : (
        <div className="match-card-grid">
          {matches.map((match) => (
            <div className="card match-card" key={match._id}>
              <div className="match-card-head">
                <span className="match-score-lg">{Math.round((match.finalScore || 0) * 100)}% match</span>
                <span className={`status status-claim-${statusClass(match.status)}`}>{match.status}</span>
              </div>

              <div className="match-sides">
                <MatchItem label="Lost" item={match.lostItem} />
                <MatchItem label="Found" item={match.foundItem} />
              </div>

              {match.reason && <p className="match-reason muted small">{match.reason}</p>}
              <ScoreBreakdown scores={match.componentScores} compact />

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

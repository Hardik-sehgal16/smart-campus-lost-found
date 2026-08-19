import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RowSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { ClipboardIcon } from '../components/Icons';

export default function MyClaims() {
  const { user } = useAuth();
  const toast = useToast();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const canModerate = user && (user.role === 'security' || user.role === 'admin');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/claims');
      setClaims(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load claims');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (claimId, action) => {
    try {
      await api.put(`/claims/${claimId}/${action}`);
      toast.success(`Claim ${action}d`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} claim`);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>{canModerate ? 'All claims' : 'My claims'}</h1>
        <p className="muted">
          {canModerate ? 'Review and verify ownership claims.' : 'Track the status of items you claimed.'}
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <RowSkeleton />
      ) : claims.length === 0 ? (
        <EmptyState
          icon={ClipboardIcon}
          title="No claims yet"
          subtitle={canModerate ? 'Claims will appear here once students submit them.' : 'Claim a found item and it will show up here.'}
        />
      ) : (
        <div className="claim-list">
          {claims.map((claim) => (
            <div className="card claim-item" key={claim._id}>
              <div className="claim-item-header">
                <Link to={`/items/${claim.item?._id}`}>{claim.item?.title || 'Item removed'}</Link>
                <span className={`status status-claim-${claim.status}`}>{claim.status}</span>
              </div>
              <p>{claim.proofDescription}</p>
              <p className="muted small">
                Claimed by {claim.claimedBy?.name} on {new Date(claim.createdAt).toLocaleString()}
                {claim.verifiedBy ? ` · reviewed by ${claim.verifiedBy.name}` : ''}
              </p>
              {canModerate && claim.status === 'pending' && (
                <div className="btn-row">
                  <button className="btn btn-primary" onClick={() => act(claim._id, 'approve')}>
                    Approve
                  </button>
                  <button className="btn btn-danger" onClick={() => act(claim._id, 'reject')}>
                    Reject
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

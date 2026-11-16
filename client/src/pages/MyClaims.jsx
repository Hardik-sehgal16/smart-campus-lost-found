import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSocket } from '../context/SocketContext';
import { RowSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import {
  ClipboardIcon,
  ClockIcon,
  CheckIcon,
  XCircleIcon,
  HandoverIcon,
  ArrowRightIcon,
} from '../components/Icons';

const NEXT_STEPS = {
  pending: {
    icon: ClockIcon,
    tone: 'wait',
    title: 'Under review',
    body: 'Campus security is verifying your proof of ownership. You’ll get a notification the moment there’s a decision — usually within a day. Keep a photo ID handy for collection.',
  },
  approved: {
    icon: CheckIcon,
    tone: 'go',
    title: 'Verified — ready to collect',
    body: (claim) =>
      `Take a photo ID to the campus security desk${
        claim.item?.location ? ` (near ${claim.item.location})` : ''
      } to pick up “${claim.item?.title || 'your item'}”. Once it’s in your hands, mark it collected below.`,
  },
  rejected: {
    icon: XCircleIcon,
    tone: 'stop',
    title: 'Not verified this time',
    body: 'This claim couldn’t be confirmed. If the item is genuinely yours, open it again and submit a new claim with a more specific detail — a serial number, the exact contents, or a unique mark.',
  },
  collected: {
    icon: HandoverIcon,
    tone: 'done',
    title: 'Back with you',
    body: (claim) =>
      `Collected on ${
        claim.collectedAt ? new Date(claim.collectedAt).toLocaleDateString() : 'record'
      }. This claim is closed — glad it found its way home.`,
  },
};

export default function MyClaims() {
  const { user } = useAuth();
  const toast = useToast();
  const { socket } = useSocket();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const canModerate = user && (user.role === 'security' || user.role === 'admin');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/claims');
      setClaims(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load claims');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => load();
    socket.on('claim:new', refresh);
    socket.on('claim:update', refresh);
    return () => {
      socket.off('claim:new', refresh);
      socket.off('claim:update', refresh);
    };
  }, [socket, load]);

  const moderate = async (claimId, action) => {
    try {
      await api.put(`/claims/${claimId}/${action}`);
      toast.success(`Claim ${action}d`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} claim`);
    }
  };

  const collect = async (claimId) => {
    setBusy(claimId);
    try {
      await api.put(`/claims/${claimId}/collect`);
      toast.success('Nice — marked as collected. Case closed.');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update the claim');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>{canModerate ? 'All claims' : 'My claims'}</h1>
        <p className="muted">
          {canModerate
            ? 'Review and verify ownership claims.'
            : 'Track each claim and see what to do next.'}
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <RowSkeleton />
      ) : claims.length === 0 ? (
        <EmptyState
          icon={ClipboardIcon}
          title="No claims yet"
          subtitle={
            canModerate
              ? 'Claims will appear here once students submit them.'
              : 'Claim a found item and it will show up here.'
          }
        />
      ) : (
        <div className="claim-list">
          {claims.map((claim) => {
            const isClaimant = claim.claimedBy?._id === user.id;
            const step = NEXT_STEPS[claim.status];
            const body = typeof step?.body === 'function' ? step.body(claim) : step?.body;
            const StepIcon = step?.icon;
            return (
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
                    <button className="btn btn-primary" onClick={() => moderate(claim._id, 'approve')}>
                      Approve
                    </button>
                    <button className="btn btn-danger" onClick={() => moderate(claim._id, 'reject')}>
                      Reject
                    </button>
                  </div>
                )}

                {step && (
                  <div className={`claim-next tone-${step.tone}`}>
                    <span className="claim-next-ico">
                      {StepIcon && <StepIcon width={16} height={16} />}
                    </span>
                    <div>
                      <strong>{step.title}</strong>
                      <p>{body}</p>
                      {claim.status === 'approved' && isClaimant && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => collect(claim._id)}
                          disabled={busy === claim._id}
                        >
                          {busy === claim._id ? 'Saving…' : 'I’ve collected it'}
                        </button>
                      )}
                      {claim.status === 'rejected' && claim.item?._id && (
                        <Link className="btn btn-ghost btn-sm" to={`/items/${claim.item._id}`}>
                          View item <ArrowRightIcon width={14} height={14} />
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

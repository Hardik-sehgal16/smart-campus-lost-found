import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSocket } from '../context/SocketContext';
import { RowSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import {
  SparklesIcon,
  TrendingUpIcon,
  InboxIcon,
  HandoverIcon,
  ClockIcon,
  CategoryIcon,
  ClipboardIcon,
} from '../components/Icons';

function StatCard({ icon: Icon, value, label, accent }) {
  return (
    <div className={`stat-card card${accent ? ` stat-${accent}` : ''}`}>
      <Icon width={20} height={20} />
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

function CategoryChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <div className="bar-chart">
      {data.map((d) => (
        <div className="bar-row" key={d.category}>
          <span className="bar-label">
            <CategoryIcon category={d.category} width={13} height={13} /> {d.category}
          </span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${(d.count / max) * 100}%` }} />
          </span>
          <span className="bar-value">{d.count}</span>
        </div>
      ))}
      {data.length === 0 && <p className="muted small">No items reported yet.</p>}
    </div>
  );
}

export default function Security() {
  const { user } = useAuth();
  const toast = useToast();
  const { socket } = useSocket();

  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [matches, setMatches] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [s, m, c] = await Promise.all([
        api.get('/items/stats'),
        api.get('/matches'),
        api.get('/claims'),
      ]);
      setStats(s.data.data);
      setMatches(m.data.data);
      setClaims(c.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load security data');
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
    socket.on('match:new', refresh);
    socket.on('claim:new', refresh);
    socket.on('claim:update', refresh);
    return () => {
      socket.off('match:new', refresh);
      socket.off('claim:new', refresh);
      socket.off('claim:update', refresh);
    };
  }, [socket, load]);

  const moderateMatch = async (id, action) => {
    try {
      await api.put(`/matches/${id}/${action}`);
      toast.success(`Match ${action === 'confirm' ? 'confirmed' : 'dismissed'}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} match`);
    }
  };

  const moderateClaim = async (id, action) => {
    setBusy(id);
    try {
      await api.put(`/claims/${id}/${action}`);
      toast.success(`Claim ${action}d`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} claim`);
    } finally {
      setBusy('');
    }
  };

  const pendingMatches = matches.filter((m) => m.status === 'pending');
  // Collection is confirmed by the claimant themselves (My Claims), not by
  // security — but the record stays here as history once it's done. Only the
  // underlying item listing disappears from the public site (see itemController).
  const pendingClaims = claims.filter((c) => c.status === 'pending');

  return (
    <div className="page">
      <div className="page-header">
        <h1>Security desk</h1>
        <p className="muted">
          Welcome, {user.name.split(' ')[0]} — verify claims and review the AI match queue.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="tab-bar">
        {[
          ['overview', 'Overview'],
          ['matches', `Match queue${pendingMatches.length ? ` (${pendingMatches.length})` : ''}`],
          ['claims', `Claims${pendingClaims.length ? ` (${pendingClaims.length})` : ''}`],
        ].map(([key, label]) => (
          <button
            key={key}
            className={`tab${tab === key ? ' active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <RowSkeleton />
      ) : (
        <>
          {tab === 'overview' && stats && (
            <>
              <div className="stat-grid">
                <StatCard icon={InboxIcon} value={stats.totals.items} label="items reported" />
                <StatCard icon={ClockIcon} value={stats.totals.open} label="still open" accent="warn" />
                <StatCard icon={SparklesIcon} value={stats.matches.pending} label="matches to review" accent="info" />
                <StatCard icon={HandoverIcon} value={stats.totals.claimed} label="items reunited" accent="ok" />
                <StatCard icon={TrendingUpIcon} value={`${stats.reunitedRate}%`} label="reunited rate" accent="ok" />
              </div>

              <div className="card">
                <h3>Items by category</h3>
                <CategoryChart data={stats.byCategory} />
              </div>

              <div className="card">
                <h3>Recently reported</h3>
                <ul className="recent-list">
                  {stats.recent.map((r) => (
                    <li key={r._id}>
                      <span className={`badge-inline badge-${r.reportType}`}>{r.reportType}</span>
                      <Link to={`/items/${r._id}`}>{r.title}</Link>
                      <span className="muted small">
                        {r.category} · {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                  {stats.recent.length === 0 && <li className="muted small">Nothing yet.</li>}
                </ul>
              </div>
            </>
          )}

          {tab === 'matches' && (
            <div className="card table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Score</th>
                    <th>Lost</th>
                    <th>Found</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {matches.map((m) => (
                    <tr key={m._id}>
                      <td>
                        <span className="match-score">{Math.round((m.finalScore || 0) * 100)}%</span>
                      </td>
                      <td>
                        {m.lostItem ? (
                          <Link to={`/items/${m.lostItem._id}`}>{m.lostItem.title}</Link>
                        ) : (
                          <span className="muted">removed</span>
                        )}
                      </td>
                      <td>
                        {m.foundItem ? (
                          <Link to={`/items/${m.foundItem._id}`}>{m.foundItem.title}</Link>
                        ) : (
                          <span className="muted">removed</span>
                        )}
                      </td>
                      <td className="muted small">{m.reason || '—'}</td>
                      <td>
                        <span
                          className={`status status-claim-${
                            m.status === 'confirmed' ? 'approved' : m.status === 'dismissed' ? 'rejected' : 'pending'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td>
                        {m.status === 'pending' ? (
                          <div className="btn-row" style={{ margin: 0 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => moderateMatch(m._id, 'confirm')}>
                              Confirm
                            </button>
                            <button className="btn btn-ghost btn-sm" onClick={() => moderateMatch(m._id, 'dismiss')}>
                              Dismiss
                            </button>
                          </div>
                        ) : (
                          <span className="muted small">{m.reviewedBy?.name || 'reviewed'}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {matches.length === 0 && (
                    <tr>
                      <td colSpan={6} className="muted small center">
                        No matches generated yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'claims' &&
            (claims.length === 0 ? (
              <EmptyState
                icon={ClipboardIcon}
                title="No claims yet"
                subtitle="Claims will appear here once students submit them."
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

                    {claim.status === 'pending' && (
                      <div className="btn-row">
                        <button
                          className="btn btn-primary"
                          disabled={busy === claim._id}
                          onClick={() => moderateClaim(claim._id, 'approve')}
                        >
                          Approve
                        </button>
                        <button
                          className="btn btn-danger"
                          disabled={busy === claim._id}
                          onClick={() => moderateClaim(claim._id, 'reject')}
                        >
                          Reject
                        </button>
                      </div>
                    )}

                    {claim.status === 'approved' && (
                      <p className="muted small" style={{ margin: 0 }}>
                        Approved — waiting for the claimant to confirm pickup.
                      </p>
                    )}
                    {claim.status === 'collected' && (
                      <p className="muted small" style={{ margin: 0 }}>
                        Collected
                        {claim.collectedAt ? ` on ${new Date(claim.collectedAt).toLocaleDateString()}` : ''} —
                        case closed.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ))}
        </>
      )}
    </div>
  );
}

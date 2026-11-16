import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSocket } from '../context/SocketContext';
import { RowSkeleton } from '../components/Skeleton';
import {
  UsersIcon,
  SparklesIcon,
  TrendingUpIcon,
  InboxIcon,
  HandoverIcon,
  ClockIcon,
  CategoryIcon,
} from '../components/Icons';

const ROLES = ['student', 'security', 'admin'];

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

export default function Admin() {
  const { user } = useAuth();
  const toast = useToast();
  const { socket } = useSocket();

  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [triggering, setTriggering] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [s, u, m] = await Promise.all([
        api.get('/items/stats'),
        api.get('/admin/users'),
        api.get('/matches'),
      ]);
      setStats(s.data.data);
      setUsers(u.data.data);
      setMatches(m.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin data');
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
    return () => {
      socket.off('match:new', refresh);
      socket.off('claim:new', refresh);
    };
  }, [socket, load]);

  const changeRole = async (id, role) => {
    try {
      await api.put(`/admin/users/${id}/role`, { role });
      toast.success('Role updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    }
  };

  const moderateMatch = async (id, action) => {
    try {
      await api.put(`/matches/${id}/${action}`);
      toast.success(`Match ${action === 'confirm' ? 'confirmed' : 'dismissed'}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} match`);
    }
  };

  const triggerGlobalMatching = async () => {
    setTriggering(true);
    try {
      const res = await api.post('/matches/trigger/global');
      const { itemsProcessed, matchesGenerated, engine } = res.data.data;
      toast.success(
        `Processed ${itemsProcessed} items · ${matchesGenerated} new match(es) · engine: ${engine}`
      );
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Global matching failed');
    } finally {
      setTriggering(false);
    }
  };

  const roleCounts = ROLES.reduce((acc, r) => {
    acc[r] = users.filter((u) => u.role === r).length;
    return acc;
  }, {});
  const pendingMatches = matches.filter((m) => m.status === 'pending');

  return (
    <div className="page">
      <div className="page-header">
        <h1>Admin dashboard</h1>
        <p className="muted">Campus-wide overview, moderation queue and user management.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="tab-bar">
        {[
          ['overview', 'Overview'],
          ['matches', `Match queue${pendingMatches.length ? ` (${pendingMatches.length})` : ''}`],
          ['users', `Users (${users.length})`],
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

              <div className="admin-columns">
                <div className="card">
                  <h3>Items by category</h3>
                  <CategoryChart data={stats.byCategory} />
                </div>
                <div className="card">
                  <h3>
                    <SparklesIcon width={16} height={16} /> AI matching
                  </h3>
                  <p className="muted small">
                    Run the engine against every open lost item. Falls back to the built-in
                    local scorer when the Python service is offline.
                  </p>
                  <button className="btn btn-primary" onClick={triggerGlobalMatching} disabled={triggering}>
                    {triggering ? 'Running…' : 'Trigger global matching'}
                  </button>

                  <div className="mini-stats">
                    <div>
                      <strong>{stats.matches.confirmed}</strong>
                      <span className="muted small">confirmed</span>
                    </div>
                    <div>
                      <strong>{stats.matches.pending}</strong>
                      <span className="muted small">pending</span>
                    </div>
                    <div>
                      <strong>{stats.matches.dismissed}</strong>
                      <span className="muted small">dismissed</span>
                    </div>
                  </div>
                </div>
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

          {tab === 'users' && (
            <>
              <div className="stat-grid">
                <StatCard icon={UsersIcon} value={users.length} label="total users" />
                {ROLES.map((r) => (
                  <StatCard key={r} icon={UsersIcon} value={roleCounts[r]} label={`${r}s`} />
                ))}
              </div>
              <div className="card table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Change role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td>{u.name}</td>
                        <td>{u.email}</td>
                        <td>
                          <span className={`role-badge role-${u.role}`}>{u.role}</span>
                        </td>
                        <td>
                          <select
                            value={u.role}
                            disabled={u._id === user.id}
                            onChange={(e) => changeRole(u._id, e.target.value)}
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

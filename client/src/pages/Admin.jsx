import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RowSkeleton } from '../components/Skeleton';
import { UsersIcon, SparklesIcon } from '../components/Icons';

const ROLES = ['student', 'security', 'admin'];

export default function Admin() {
  const { user } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [triggering, setTriggering] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/users');
      setUsers(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const changeRole = async (id, role) => {
    try {
      await api.put(`/admin/users/${id}/role`, { role });
      toast.success('Role updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    }
  };

  const triggerGlobalMatching = async () => {
    setTriggering(true);
    try {
      const res = await api.post('/matches/trigger/global');
      toast.success(
        `Processed ${res.data.data.itemsProcessed} items, generated ${res.data.data.matchesGenerated} new match(es).`
      );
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

  return (
    <div className="page">
      <div className="page-header">
        <h1>Admin</h1>
        <p className="muted">Manage users and run global matching.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {!loading && (
        <div className="admin-stats">
          <div className="admin-stat card">
            <UsersIcon width={18} height={18} />
            <div>
              <strong>{users.length}</strong>
              <span>total users</span>
            </div>
          </div>
          {ROLES.map((r) => (
            <div className="admin-stat card" key={r}>
              <span className={`role-badge role-${r}`}>{r}</span>
              <div>
                <strong>{roleCounts[r]}</strong>
                <span>{r}s</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {user?.role === 'admin' && (
        <div className="card admin-action-card">
          <div>
            <h3>
              <SparklesIcon width={17} height={17} /> AI matching
            </h3>
            <p className="muted">Run the matching engine against every open lost item.</p>
          </div>
          <button className="btn btn-primary" onClick={triggerGlobalMatching} disabled={triggering}>
            {triggering ? 'Running…' : 'Trigger global matching'}
          </button>
        </div>
      )}

      <div className="card">
        <h3>Users</h3>
        {loading ? (
          <RowSkeleton />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  {user?.role === 'admin' && <th>Change role</th>}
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
                    {user?.role === 'admin' && (
                      <td>
                        <select value={u.role} onChange={(e) => changeRole(u._id, e.target.value)}>
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

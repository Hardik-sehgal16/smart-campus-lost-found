import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { fileUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { RowSkeleton } from '../components/Skeleton';
import ScoreBreakdown from '../components/ScoreBreakdown';
import useCountUp from '../hooks/useCountUp';
import {
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  ClipboardIcon,
  InboxIcon,
  ClockIcon,
  CategoryIcon,
  ArrowRightIcon,
} from '../components/Icons';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};

function StatTile({ n, k, icon: Icon }) {
  const v = useCountUp(n);
  return (
    <div className="dash-stat">
      <div className="n">{Math.round(v)}</div>
      <div className="k">{k}</div>
      <Icon className="spark" width={64} height={64} />
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [itemsRes, matchesRes, claimsRes, statsRes] = await Promise.all([
          api.get('/items', { params: { limit: 50 } }),
          api.get('/matches/my-matches'),
          api.get('/claims'),
          api.get('/items/stats'),
        ]);
        setData({
          items: itemsRes.data.data.items || [],
          matches: matchesRes.data.data || [],
          claims: claimsRes.data.data || [],
          stats: statsRes.data.data,
        });
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load your dashboard');
      }
    };
    load();
  }, []);

  const derived = useMemo(() => {
    if (!data) return null;
    const mine = data.items.filter((i) => i.reportedBy?._id === user.id);
    const lostOpen = mine.filter((i) => i.reportType === 'lost' && i.status !== 'claimed' && i.status !== 'closed');
    const pendingMatches = data.matches.filter((m) => m.status === 'pending');
    const pendingClaims = data.claims.filter((c) => c.status === 'pending' && c.claimedBy?._id === user.id);
    const strongest = [...pendingMatches].sort((a, b) => (b.finalScore || 0) - (a.finalScore || 0))[0];
    return {
      lostOpen: lostOpen.length,
      foundNearby: data.stats?.totals.found || 0,
      potentialMatches: pendingMatches.length,
      pendingClaims: pendingClaims.length,
      strongest,
      recent: mine.slice(0, 4),
    };
  }, [data, user.id]);

  return (
    <div className="page">
      <h1 className="dash-hello">
        {greeting()}, {user.name.split(' ')[0]}.
      </h1>
      <p className="dash-sub">Here’s where things stand with your lost &amp; found activity.</p>

      {error && <div className="alert alert-error">{error}</div>}

      {!derived ? (
        <RowSkeleton count={4} />
      ) : (
        <>
          <div className="dash-stats">
            <StatTile n={derived.lostOpen} k="Currently lost" icon={InboxIcon} />
            <StatTile n={derived.foundNearby} k="Found nearby" icon={SearchIcon} />
            <StatTile n={derived.potentialMatches} k="Potential matches" icon={SparklesIcon} />
            <StatTile n={derived.pendingClaims} k="Claims pending" icon={ClipboardIcon} />
          </div>

          {derived.strongest ? (
            <div className="dash-feature">
              <div className="dash-feature-media">
                {(() => {
                  const m = derived.strongest;
                  const it = m.foundItem || m.lostItem;
                  return it?.images?.[0] ? (
                    <img src={fileUrl(it.images[0])} alt={it.title} />
                  ) : (
                    <CategoryIcon category={it?.category || 'other'} width={40} height={40} />
                  );
                })()}
              </div>
              <div>
                <span className="kicker" style={{ color: 'var(--primary-strong)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  Your strongest match
                </span>
                <h3>{Math.round((derived.strongest.finalScore || 0) * 100)}% match found</h3>
                <p className="muted" style={{ marginBottom: '0.8rem' }}>
                  {derived.strongest.lostItem?.title || 'Lost item'} ↔ {derived.strongest.foundItem?.title || 'Found item'}
                </p>
                <ScoreBreakdown scores={derived.strongest.componentScores} compact />
                <div className="btn-row" style={{ marginBottom: 0 }}>
                  <Link className="btn btn-primary" to="/my-matches">
                    View match <ArrowRightIcon width={15} height={15} />
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="card" style={{ marginBottom: 'var(--s-6)', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ marginBottom: '0.3rem' }}>No matches yet</h3>
                <p className="muted">Report an item and run “Find matches” on its page to get started.</p>
              </div>
              <Link className="btn btn-primary" to="/report">
                <PlusIcon width={16} height={16} /> Report an item
              </Link>
            </div>
          )}

          <div className="dash-grid">
            <div className="card">
              <h3 style={{ marginBottom: '0.8rem' }}>Your recent reports</h3>
              {derived.recent.length === 0 ? (
                <p className="muted small">You haven’t reported anything yet.</p>
              ) : (
                <ul className="recent-list">
                  {derived.recent.map((it) => (
                    <li key={it._id}>
                      <span className={`badge-inline badge-${it.reportType}`}>{it.reportType}</span>
                      <Link to={`/items/${it._id}`}>{it.title}</Link>
                      <span className="muted small" style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <ClockIcon width={12} height={12} /> {new Date(it.createdAt).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="card">
              <h3 style={{ marginBottom: '0.8rem' }}>Quick actions</h3>
              <div style={{ display: 'grid', gap: '0.6rem' }}>
                <Link className="btn btn-ghost btn-block" to="/report">
                  <PlusIcon width={16} height={16} /> Report a lost or found item
                </Link>
                <Link className="btn btn-ghost btn-block" to="/browse">
                  <SearchIcon width={16} height={16} /> Browse all reports
                </Link>
                <Link className="btn btn-ghost btn-block" to="/my-claims">
                  <ClipboardIcon width={16} height={16} /> Track my claims
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

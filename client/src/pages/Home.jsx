import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import ItemCard from '../components/ItemCard';
import EmptyState from '../components/EmptyState';
import { ItemGridSkeleton } from '../components/Skeleton';
import { SearchIcon, PlusIcon, ChevronLeftIcon, ChevronRightIcon, SparklesIcon, ShieldIcon, ZapIcon, InboxIcon } from '../components/Icons';
import { CATEGORIES, LOCATIONS } from '../constants';

export default function Home() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ type: '', category: '', location: '', keyword: '' });
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);
      setError('');
      try {
        const params = { page, limit: 9 };
        Object.entries(filters).forEach(([key, value]) => {
          if (value) params[key] = value;
        });
        const res = await api.get('/items', { params });
        setItems(res.data.data.items);
        setPagination(res.data.data.pagination);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load items');
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, [filters, page]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [all, lost, found] = await Promise.all([
          api.get('/items', { params: { limit: 1 } }),
          api.get('/items', { params: { type: 'lost', limit: 1 } }),
          api.get('/items', { params: { type: 'found', limit: 1 } }),
        ]);
        setStats({
          total: all.data.data.pagination.total,
          lost: lost.data.data.pagination.total,
          found: found.data.data.pagination.total,
        });
      } catch {
        // stats are a nice-to-have; ignore failures silently
      }
    };
    fetchStats();
  }, []);

  const handleFilterChange = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const hasActiveFilters = filters.type || filters.category || filters.location || filters.keyword;

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <ZapIcon width={13} height={13} /> AI-powered matching, live on campus
          </span>
          <h1>
            Lost something? <span className="text-gradient">Find it faster.</span>
          </h1>
          <p className="hero-sub">
            Report lost or found items in seconds. Our matching engine scores every found item
            against open reports on category, description, location and time — so the right
            match reaches you first.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-lg" to={user ? '/report' : '/register'}>
              <PlusIcon width={17} height={17} /> Report an item
            </Link>
            <a className="btn btn-ghost btn-lg" href="#browse">
              <SearchIcon width={17} height={17} /> Browse listings
            </a>
          </div>
          {stats && (
            <div className="hero-stats">
              <div className="hero-stat">
                <strong>{stats.total}</strong>
                <span>reports on campus</span>
              </div>
              <div className="hero-stat">
                <strong>{stats.lost}</strong>
                <span>currently lost</span>
              </div>
              <div className="hero-stat">
                <strong>{stats.found}</strong>
                <span>currently found</span>
              </div>
            </div>
          )}
        </div>
        <div className="hero-panel" aria-hidden="true">
          <div className="hero-panel-card float-1">
            <ShieldIcon width={18} height={18} />
            <div>
              <strong>Verified claims</strong>
              <span>Security reviews every hand-off</span>
            </div>
          </div>
          <div className="hero-panel-card float-2">
            <SparklesIcon width={18} height={18} />
            <div>
              <strong>79% match found</strong>
              <span>Blue backpack · Library</span>
            </div>
          </div>
          <div className="hero-panel-glow" />
        </div>
      </section>

      <div id="browse" className="section-anchor" />
      <div className="page-header">
        <h2>Browse reports</h2>
        <p className="muted">Search everything reported on campus right now.</p>
      </div>

      <div className="filter-bar card">
        <div className="filter-search">
          <SearchIcon width={16} height={16} />
          <input
            type="text"
            name="keyword"
            placeholder="Search by title or description…"
            value={filters.keyword}
            onChange={handleFilterChange}
          />
        </div>
        <select name="type" value={filters.type} onChange={handleFilterChange}>
          <option value="">Any type</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
        <select name="category" value={filters.category} onChange={handleFilterChange}>
          <option value="">Any category</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select name="location" value={filters.location} onChange={handleFilterChange}>
          <option value="">Any location</option>
          {LOCATIONS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <ItemGridSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={InboxIcon}
          title={hasActiveFilters ? 'No items match your filters' : 'No reports yet'}
          subtitle={
            hasActiveFilters
              ? 'Try widening your search or clearing a filter.'
              : 'Be the first to report a lost or found item on campus.'
          }
          action={
            user && !hasActiveFilters ? (
              <Link className="btn btn-primary" to="/report">
                Report an item
              </Link>
            ) : null
          }
        />
      ) : (
        <>
          <div className="item-grid">
            {items.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
          {pagination.pages > 1 && (
            <div className="pagination">
              <button
                className="btn btn-ghost btn-icon"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeftIcon width={16} height={16} />
              </button>
              <span>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                className="btn btn-ghost btn-icon"
                aria-label="Next page"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
              >
                <ChevronRightIcon width={16} height={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

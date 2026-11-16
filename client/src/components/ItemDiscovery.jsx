import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import ItemCard from './ItemCard';
import EmptyState from './EmptyState';
import { ItemGridSkeleton } from './Skeleton';
import { SearchIcon, ChevronLeftIcon, ChevronRightIcon, InboxIcon, CategoryIcon } from './Icons';
import { CATEGORIES, LOCATIONS } from '../constants';

export default function ItemDiscovery() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ type: '', category: '', location: '', keyword: '' });
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);
      setError('');
      try {
        const params = { page, limit: 12 };
        Object.entries(filters).forEach(([k, v]) => v && (params[k] = v));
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

  const onFilter = (e) => {
    setPage(1);
    setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));
  };
  const setCategory = (category) => {
    setPage(1);
    setFilters((f) => ({ ...f, category: f.category === category ? '' : category }));
  };
  const clearFilters = () => {
    setPage(1);
    setFilters({ type: '', category: '', location: '', keyword: '' });
  };
  const hasActive = filters.type || filters.category || filters.location || filters.keyword;

  return (
    <div>
      <div className="filter-bar">
        <div className="filter-search">
          <SearchIcon width={16} height={16} />
          <input
            type="text"
            name="keyword"
            placeholder="Search by title or description…"
            value={filters.keyword}
            onChange={onFilter}
          />
        </div>
        <select name="type" value={filters.type} onChange={onFilter}>
          <option value="">Any type</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
        <select name="location" value={filters.location} onChange={onFilter}>
          <option value="">Any location</option>
          {LOCATIONS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>

      <div className="category-chips">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            className={`filter-chip${filters.category === c ? ' active' : ''}`}
            onClick={() => setCategory(c)}
          >
            <CategoryIcon category={c} width={13} height={13} /> {c}
          </button>
        ))}
        {hasActive && (
          <button className="filter-chip clear" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <ItemGridSkeleton count={9} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={InboxIcon}
          title={hasActive ? 'No items match your filters' : 'No reports yet'}
          subtitle={
            hasActive
              ? 'Try widening your search or clearing a filter.'
              : 'Be the first to report a lost or found item on campus.'
          }
          action={
            user && !hasActive ? (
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

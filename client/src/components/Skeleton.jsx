export function ItemCardSkeleton() {
  return (
    <div className="item-card skeleton-card">
      <div className="skeleton skeleton-image" />
      <div className="item-card-body">
        <div className="skeleton skeleton-line" style={{ width: '70%' }} />
        <div className="skeleton skeleton-line" style={{ width: '45%' }} />
        <div className="skeleton skeleton-line" style={{ width: '90%' }} />
      </div>
    </div>
  );
}

export function ItemGridSkeleton({ count = 6 }) {
  return (
    <div className="item-grid">
      {Array.from({ length: count }).map((_, i) => (
        <ItemCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function RowSkeleton({ count = 3 }) {
  return (
    <div className="claim-list">
      {Array.from({ length: count }).map((_, i) => (
        <div className="card skeleton-card" key={i}>
          <div className="skeleton skeleton-line" style={{ width: '40%' }} />
          <div className="skeleton skeleton-line" style={{ width: '85%' }} />
          <div className="skeleton skeleton-line" style={{ width: '60%' }} />
        </div>
      ))}
    </div>
  );
}

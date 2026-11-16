const LABELS = {
  category: 'Category',
  description: 'Description',
  location: 'Location',
  color: 'Colour',
  date: 'Date proximity',
  brand: 'Brand',
};

// Mirrors the weights in ai-service/matching.py and server/src/utils/matcher.js.
const WEIGHTS = { category: 0.3, description: 0.25, location: 0.2, color: 0.1, date: 0.1, brand: 0.05 };

const ORDER = ['category', 'description', 'location', 'color', 'date', 'brand'];

export default function ScoreBreakdown({ scores, compact = false }) {
  if (!scores) return null;
  const rows = ORDER.filter((k) => scores[k] !== undefined);
  if (rows.length === 0) return null;

  return (
    <div className={`score-breakdown${compact ? ' compact' : ''}`}>
      {rows.map((key) => {
        const value = Math.max(0, Math.min(1, scores[key] || 0));
        const pct = Math.round(value * 100);
        const strong = value >= 0.6;
        return (
          <div className="score-row" key={key}>
            <span className="score-label">
              {LABELS[key]}
              {!compact && <span className="score-weight muted"> · {Math.round(WEIGHTS[key] * 100)}%</span>}
            </span>
            <span className="score-track" aria-hidden="true">
              <span
                className={`score-fill${strong ? ' strong' : ''}`}
                style={{ width: `${pct}%` }}
              />
            </span>
            <span className="score-value">{pct}%</span>
          </div>
        );
      })}
    </div>
  );
}

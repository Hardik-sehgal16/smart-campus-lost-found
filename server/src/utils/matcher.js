/**
 * Local matching engine — a pure-JS port of the FastAPI scoring algorithm.
 *
 * The Express layer calls the Python `ai-service` first (it owns the canonical
 * algorithm). When that service is unreachable — which is the common case in
 * local dev and demos — we fall back to this implementation so the "Find
 * matches" feature keeps working. Weights are kept identical to
 * `ai-service/matching.py` so scores line up whichever path runs.
 */

const WEIGHTS = {
  category: 0.3,
  description: 0.25,
  location: 0.2,
  color: 0.1,
  date: 0.1,
  brand: 0.05,
};

const normalize = (text) =>
  (text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s]/g, '');

/** Longest-common-subsequence ratio, mirroring Python's difflib.SequenceMatcher. */
const sequenceRatio = (a, b) => {
  if (!a.length && !b.length) return 1;
  if (!a.length || !b.length) return 0;
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1] + 1
          : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return (2 * dp[a.length][b.length]) / (a.length + b.length);
};

const textSimilarity = (t1, t2) => {
  const a = normalize(t1);
  const b = normalize(t2);
  if (!a || !b) return a === b ? 1 : 0;
  return sequenceRatio(a, b);
};

const jaccard = (setA, setB) => {
  if (!setA.size || !setB.size) return 0;
  let inter = 0;
  setA.forEach((v) => setB.has(v) && (inter += 1));
  return inter / (setA.size + setB.size - inter);
};

const colorSimilarity = (c1, c2) => {
  if (!c1 || !c2) return 0;
  if (normalize(c1) === normalize(c2)) return 1;
  const parts1 = new Set(normalize(c1).split(/\s+/).filter(Boolean));
  const parts2 = new Set(normalize(c2).split(/\s+/).filter(Boolean));
  return Math.max(textSimilarity(c1, c2), jaccard(parts1, parts2));
};

const brandSimilarity = (b1, b2) => (!b1 || !b2 ? 0 : textSimilarity(b1, b2));

const descriptionSimilarity = (d1, d2) => {
  if (!d1 || !d2) return 0;
  const kw1 = new Set(normalize(d1).split(/\s+/).filter((w) => w.length > 3));
  const kw2 = new Set(normalize(d2).split(/\s+/).filter((w) => w.length > 3));
  if (!kw1.size || !kw2.size) return textSimilarity(d1, d2);
  return jaccard(kw1, kw2) * 0.7 + textSimilarity(d1, d2) * 0.3;
};

const locationProximity = (l1, l2) => {
  const a = normalize(l1);
  const b = normalize(l2);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const first = a.split(/\s+/)[0];
  if (first && b.includes(first)) return 0.7;
  return 0;
};

const dateProximity = (d1, d2) => {
  const t1 = new Date(d1).getTime();
  const t2 = new Date(d2).getTime();
  if (Number.isNaN(t1) || Number.isNaN(t2)) return 0.5;
  const days = Math.abs(t1 - t2) / 86400000;
  if (days <= 0.5) return 1;
  if (days <= 1) return 0.95;
  if (days <= 3) return 0.8;
  if (days <= 7) return 0.5;
  return 0.1;
};

const buildReason = (s, item, cand) => {
  const bits = [];
  if (s.category_match >= 0.8) bits.push(`same category (${item.category})`);
  if (s.description_match >= 0.5) bits.push('similar description');
  if (s.location_proximity >= 0.7) bits.push(`near ${item.location}`);
  if (s.color_match >= 0.6) bits.push(`colour match (${item.color})`);
  if (s.brand_match >= 0.6) bits.push(`brand match (${item.brand})`);
  if (s.date_proximity >= 0.8) bits.push('reported close in time');
  return bits.length ? bits.join(' · ') : 'partial match on several attributes';
};

/**
 * @param {object} item        normalised item { id, category, color, brand, description, location, date, type }
 * @param {object[]} candidates same shape
 * @param {number} threshold    minimum final score (0-1)
 * @returns {object[]} MatchScore objects sorted by score desc
 */
const findMatches = (item, candidates, threshold = 0.5) => {
  const matches = [];

  for (const cand of candidates) {
    if (cand.id === item.id || cand.type === item.type) continue;

    let category = normalize(item.category) === normalize(cand.category) ? 1 : 0;
    if (!category) category = textSimilarity(item.category, cand.category) * 0.5;

    const score = {
      candidate_id: cand.id,
      category_match: category,
      description_match: descriptionSimilarity(item.description, cand.description),
      location_proximity: locationProximity(item.location, cand.location),
      color_match: colorSimilarity(item.color, cand.color),
      date_proximity: dateProximity(item.date, cand.date),
      brand_match: brandSimilarity(item.brand, cand.brand),
    };

    const total =
      score.category_match * WEIGHTS.category +
      score.description_match * WEIGHTS.description +
      score.location_proximity * WEIGHTS.location +
      score.color_match * WEIGHTS.color +
      score.date_proximity * WEIGHTS.date +
      score.brand_match * WEIGHTS.brand;

    if (total < threshold) continue;

    const round = (n) => Math.round(n * 100) / 100;
    matches.push({
      candidate_id: cand.id,
      score: Math.round(total * 1000) / 1000,
      category_match: round(score.category_match),
      description_match: round(score.description_match),
      location_proximity: round(score.location_proximity),
      color_match: round(score.color_match),
      date_proximity: round(score.date_proximity),
      brand_match: round(score.brand_match),
      reason: buildReason(
        {
          category_match: score.category_match,
          description_match: score.description_match,
          location_proximity: score.location_proximity,
          color_match: score.color_match,
          brand_match: score.brand_match,
          date_proximity: score.date_proximity,
        },
        item,
        cand
      ),
    });
  }

  return matches.sort((a, b) => b.score - a.score);
};

module.exports = { findMatches, WEIGHTS };

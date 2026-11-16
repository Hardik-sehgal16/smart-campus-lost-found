const fs = require('fs');
const path = require('path');

// Seeded items use real photos committed under server/seed-photos/ (uploads/
// is gitignored), copied into uploads/seed on first boot. If a photo is
// missing we fall back to a flat, category-coloured SVG so `images` is never empty.
const SEED_DIR = path.join(__dirname, '..', '..', 'uploads', 'seed');
const PHOTO_DIR = path.join(__dirname, '..', '..', 'seed-photos');

const ensureSeedPhoto = (photo, category) => {
  const src = path.join(PHOTO_DIR, photo);
  if (!fs.existsSync(src)) return ensureSeedImage(category);

  const dest = path.join(SEED_DIR, photo);
  if (!fs.existsSync(SEED_DIR)) fs.mkdirSync(SEED_DIR, { recursive: true });
  if (!fs.existsSync(dest)) fs.copyFileSync(src, dest);

  return `/uploads/seed/${photo}`;
};

const CATEGORY_COLORS = {
  electronics: '#6366f1',
  bags: '#f59e0b',
  documents: '#0ea5e9',
  accessories: '#ec4899',
  keys: '#ef4444',
  clothing: '#10b981',
  other: '#8b5cf6',
};

const ensureSeedImage = (category) => {
  const color = CATEGORY_COLORS[category] || '#64748b';
  const label = category.charAt(0).toUpperCase() + category.slice(1);
  const file = path.join(SEED_DIR, `${category}.svg`);

  if (!fs.existsSync(SEED_DIR)) fs.mkdirSync(SEED_DIR, { recursive: true });
  if (!fs.existsSync(file)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">
  <rect width="640" height="480" fill="${color}"/>
  <text x="50%" y="50%" font-family="system-ui, sans-serif" font-size="44" font-weight="600" fill="#fff" fill-opacity="0.92" text-anchor="middle" dominant-baseline="middle">${label}</text>
</svg>`;
    fs.writeFileSync(file, svg);
  }

  return `/uploads/seed/${category}.svg`;
};

module.exports = { ensureSeedImage, ensureSeedPhoto };

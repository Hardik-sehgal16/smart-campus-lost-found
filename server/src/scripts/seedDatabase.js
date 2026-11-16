const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const Match = require('../models/Match');
const { ensureSeedPhoto } = require('./seedImages');

const daysAgo = (n) => new Date(Date.now() - n * 86400000);

/**
 * Populate the database with a small, coherent demo dataset:
 * four accounts (one per role, plus a second student) and six items that
 * include two obvious lost/found pairs so the matcher has something to find.
 *
 * @param {{ reset?: boolean }} options  reset:true wipes existing data first
 */
const seedDatabase = async ({ reset = false } = {}) => {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Item.deleteMany({}),
      Claim.deleteMany({}),
      Match.deleteMany({}),
    ]);
  }

  const passwordHash = await bcrypt.hash('123456', 12);

  const [, security, alice, bob] = await User.create([
    { name: 'Ada Admin', email: 'admin@test.com', passwordHash, role: 'admin' },
    { name: 'Sam Security', email: 'security@test.com', passwordHash, role: 'security' },
    { name: 'Alice Student', email: 'alice@test.com', passwordHash, role: 'student' },
    { name: 'Bob Student', email: 'bob@test.com', passwordHash, role: 'student' },
  ]);

  await Item.create([
    {
      reportType: 'lost',
      title: 'Black leather wallet',
      description: 'Black leather bi-fold wallet with a university ID card and a few loyalty cards inside.',
      category: 'accessories',
      color: 'black',
      brand: 'Wildhorn',
      location: 'Library',
      timestamp: daysAgo(2),
      reportedBy: alice._id,
      images: [ensureSeedPhoto('wallet-black.jpg', 'accessories')],
    },
    {
      reportType: 'found',
      title: 'Wallet found near library steps',
      description: 'Found a dark leather wallet on the steps outside the main library.',
      category: 'accessories',
      color: 'black',
      brand: '',
      location: 'Library',
      timestamp: daysAgo(1),
      reportedBy: security._id,
      images: [ensureSeedPhoto('wallet-library.jpg', 'accessories')],
    },
    {
      reportType: 'lost',
      title: 'Blue Hydro Flask bottle',
      description: 'Navy blue 32oz insulated bottle with a dent on the base and a climbing-club sticker.',
      category: 'other',
      color: 'blue',
      brand: 'Hydro Flask',
      location: 'Sports Complex',
      timestamp: daysAgo(3),
      reportedBy: bob._id,
      images: [ensureSeedPhoto('bottle-hydroflask.jpg', 'other')],
    },
    {
      reportType: 'found',
      title: 'Insulated water bottle',
      description: 'Blue metal water bottle left in the gym locker room. Has a sticker on it.',
      category: 'other',
      color: 'blue',
      brand: 'Hydro Flask',
      location: 'Sports Complex',
      timestamp: daysAgo(2),
      reportedBy: security._id,
      images: [ensureSeedPhoto('bottle-metal.jpg', 'other')],
    },
    {
      reportType: 'found',
      title: 'Set of keys with red tag',
      description: 'Three keys on a ring with a bright red plastic tag. Found in Block B corridor.',
      category: 'keys',
      color: 'red',
      brand: '',
      location: 'Block B',
      timestamp: daysAgo(1),
      reportedBy: alice._id,
      images: [ensureSeedPhoto('keys.jpg', 'keys')],
    },
    {
      reportType: 'lost',
      title: 'Grey hoodie, size M',
      description: 'Plain grey pullover hoodie left in the cafeteria around lunchtime.',
      category: 'clothing',
      color: 'grey',
      brand: 'Uniqlo',
      location: 'Cafeteria',
      timestamp: daysAgo(4),
      reportedBy: bob._id,
      images: [ensureSeedPhoto('hoodie.jpg', 'clothing')],
    },
  ]);
};

module.exports = seedDatabase;

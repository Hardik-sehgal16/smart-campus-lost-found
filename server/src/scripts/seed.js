const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/database');
const User = require('../models/User');
const Item = require('../models/Item');

const seedData = async () => {
  try {
    await connectDB();

    await User.deleteMany({});
    await Item.deleteMany({});

    const passwordHash = await bcrypt.hash('123456', 12);

    const student = await User.create({
      name: 'Alice Student',
      email: 'alice@test.com',
      passwordHash,
      role: 'student',
    });

    const security = await User.create({
      name: 'Sam Security',
      email: 'security@test.com',
      passwordHash,
      role: 'security',
    });

    await Item.create({
      reportType: 'lost',
      title: 'Black Wallet',
      description: 'Black leather wallet with university ID',
      category: 'accessories',
      location: 'Library',
      timestamp: new Date('2026-08-12T10:00:00Z'),
      images: ['/uploads/sample-wallet.png'],
      reportedBy: student._id,
      status: 'open',
    });

    await Item.create({
      reportType: 'found',
      title: 'Found Wallet',
      description: 'Found near the library entrance',
      category: 'accessories',
      location: 'Library',
      timestamp: new Date('2026-08-13T08:30:00Z'),
      images: ['/uploads/sample-wallet-found.png'],
      reportedBy: security._id,
      status: 'open',
    });

    console.log('Seed data inserted successfully');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exit(1);
  }
};

seedData();

const request = require('supertest');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const connectDB = require('../config/database');

describe('Milestone 3 checks', () => {
  let token;
  let itemId;
  let claimId;

  beforeAll(async () => {
    await connectDB();
    await User.deleteMany({});
    await Item.deleteMany({});
    await Claim.deleteMany({});

    const passwordHash = await bcrypt.hash('123456', 12);
    await User.create({
      name: 'Alice Student',
      email: 'alice@test.com',
      passwordHash,
      role: 'student',
    });

    const item = await Item.create({
      reportType: 'lost',
      title: 'Wallet',
      description: 'Black wallet',
      category: 'accessories',
      location: 'Library',
      timestamp: new Date(),
      images: [],
      reportedBy: (await User.findOne({ email: 'alice@test.com' }))._id,
    });

    itemId = item._id.toString();

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@test.com', password: '123456' });

    token = loginRes.body.data.token;
  });

  afterAll(async () => {
    await Claim.deleteMany({});
    await Item.deleteMany({});
    await User.deleteMany({});
    await mongoose.disconnect();
  });

  it('creates a claim', async () => {
    const res = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${token}`)
      .send({ item: itemId, proofDescription: 'My student ID is inside' });

    expect(res.statusCode).toBe(201);
    claimId = res.body.data._id;
  });

  it('fetches claims for the current user', async () => {
    const res = await request(app)
      .get('/api/claims')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('handles a role-protected admin route', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(403);
  });
});

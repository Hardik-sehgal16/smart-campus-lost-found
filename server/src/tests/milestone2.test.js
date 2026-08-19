const request = require('supertest');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const connectDB = require('../config/database');
const User = require('../models/User');
const Item = require('../models/Item');
const app = require('../server');

const createApp = () => app;

describe('Milestone 2 API checks', () => {
  let token;

  beforeAll(async () => {
    await connectDB();
    await User.deleteMany({});
    await Item.deleteMany({});

    const passwordHash = await bcrypt.hash('123456', 12);

    const user = await User.create({
      name: 'Alice Student',
      email: 'alice@test.com',
      passwordHash,
      role: 'student',
    });

    const loginRes = await request(createApp())
      .post('/api/auth/login')
      .send({ email: 'alice@test.com', password: '123456' });

    token = loginRes.body.data.token;

    await Item.create({
      reportType: 'lost',
      title: 'Wallet',
      description: 'Black wallet',
      category: 'accessories',
      location: 'Library',
      timestamp: new Date(),
      images: [],
      reportedBy: user._id,
    });
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Item.deleteMany({});
    await mongoose.disconnect();
  });

  it('registers a user', async () => {
    const res = await request(createApp())
      .post('/api/auth/register')
      .send({
        name: 'Bob',
        email: 'bob@test.com',
        password: '123456',
        role: 'student',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('logs in and returns a JWT', async () => {
    const res = await request(createApp())
      .post('/api/auth/login')
      .send({ email: 'alice@test.com', password: '123456' });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.token).toBeTruthy();
  });

  it('gets the current authenticated user', async () => {
    const res = await request(createApp())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.email).toBe('alice@test.com');
  });

  it('lists filtered items', async () => {
    const res = await request(createApp())
      .get('/api/items?type=lost&category=accessories&location=Library&page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('uploads a valid image file', async () => {
    const uploadDir = path.join(__dirname, '..', '..', 'uploads');
    fs.mkdirSync(uploadDir, { recursive: true });

    const uploadPath = path.join(uploadDir, 'demo-test.png');
    fs.writeFileSync(uploadPath, Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1,0,0,0,1,8,6,0,0,0,31,21,196,137,0,0,0,13,73,68,65,84,120,156,99,248,255,255,63,0,5,0,1,13,10,96,0,0,0,0,73,69,78,68,174,66,96,130]));

    const res = await request(createApp())
      .post('/api/items/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('image', uploadPath);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);

    fs.unlinkSync(uploadPath);
  });
});

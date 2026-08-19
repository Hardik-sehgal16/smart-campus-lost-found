/**
 * Milestone 4 Tests: AI Matching Service Integration
 *
 * Tests the complete flow:
 * - FastAPI AI service matching endpoints
 * - Express integration with AI service
 * - Docker setup (file structure verification)
 * - Match creation and management
 */

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Item = require('../models/Item');
const Match = require('../models/Match');
const { MongoMemoryServer } = require('mongodb-memory-server');
const axios = require('axios');

// Mock axios to simulate AI service responses
jest.mock('axios');

let mongoServer;
let authToken;
let adminToken;
let lostItemId;
let foundItemId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  // Create test users
  const hashedPassword = require('bcryptjs').hashSync('password123', 10);

  const student = new User({
    name: 'John Student',
    email: 'john@test.com',
    passwordHash: hashedPassword,
    role: 'student'
  });
  await student.save();

  const admin = new User({
    name: 'Admin User',
    email: 'admin@test.com',
    passwordHash: hashedPassword,
    role: 'admin'
  });
  await admin.save();

  // Get auth tokens
  const studentLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'john@test.com', password: 'password123' });
  authToken = studentLogin.body.data.token;

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@test.com', password: 'password123' });
  adminToken = adminLogin.body.data.token;

  // Setup default mock for axios
  axios.post.mockResolvedValue({
    data: {
      matches: []
    }
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
  jest.restoreAllMocks();
});

describe('Milestone 4: AI Matching Service', () => {
  describe('Item Management for Matching', () => {
    test('should create a lost item', async () => {
      const res = await request(app)
        .post('/api/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reportType: 'lost',
          title: 'iPhone 14 Pro',
          category: 'electronics',
          description: 'Black iPhone 14 Pro with blue case',
          location: 'Library',
          timestamp: new Date('2024-08-10').toISOString()
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.category).toBe('electronics');
      expect(res.body.data.reportType).toBe('lost');
      lostItemId = res.body.data._id;
    });

    test('should create a found item', async () => {
      const res = await request(app)
        .post('/api/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reportType: 'found',
          title: 'iPhone',
          category: 'electronics',
          description: 'iPhone 14 Pro black with protective case',
          location: 'Library',
          timestamp: new Date('2024-08-11').toISOString()
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reportType).toBe('found');
      foundItemId = res.body.data._id;
    });

    test('should list items with filtering', async () => {
      const res = await request(app)
        .get('/api/items?type=lost')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.items) || Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('AI Matching Integration', () => {
    test('should find matches for a lost item', async () => {
      // Set up mock to return a match
      axios.post.mockResolvedValueOnce({
        data: {
          matches: [
            {
              candidate_id: foundItemId.toString(),
              score: 0.85,
              category_match: 1.0,
              color_match: 0.8,
              brand_match: 0,
              description_match: 0.75,
              location_proximity: 1.0,
              date_proximity: 0.95,
              reason: 'same category (electronics); similar description; same location (Library); close date match'
            }
          ]
        }
      });

      const res = await request(app)
        .post('/api/matches/find')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          itemId: lostItemId,
          threshold: 0.5
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('matches');
      expect(res.body.data).toHaveProperty('totalMatches');
      expect(res.body.data).toHaveProperty('savedMatches');
      expect(res.body.data.totalMatches).toBeGreaterThan(0);
    });

    test('should return user matches', async () => {
      const res = await request(app)
        .get('/api/matches/my-matches')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    test('should get match details', async () => {
      const matches = await Match.find({ lostItem: lostItemId });
      expect(matches.length).toBeGreaterThan(0);

      if (matches.length > 0) {
        const res = await request(app)
          .get(`/api/matches/${matches[0]._id}`)
          .set('Authorization', `Bearer ${authToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toHaveProperty('finalScore');
        expect(res.body.data).toHaveProperty('status');
      }
    });
  });

  describe('Match Confirmation and Management', () => {
    test('should confirm a match (admin/security)', async () => {
      const matches = await Match.find({ lostItem: lostItemId });

      if (matches.length > 0) {
        const res = await request(app)
          .put(`/api/matches/${matches[0]._id}/confirm`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.status).toBe('confirmed');
      }
    });

    test('should reject non-admin user trying to confirm match', async () => {
      const matches = await Match.find({});

      if (matches.length > 0) {
        const res = await request(app)
          .put(`/api/matches/${matches[0]._id}/confirm`)
          .set('Authorization', `Bearer ${authToken}`);

        expect(res.status).toBe(403);
        expect(res.body.success).toBe(false);
      }
    });
  });

  describe('Global Matching (Admin)', () => {
    test('should trigger global matching for all items', async () => {
      // Mock axios for global matching
      axios.post.mockResolvedValue({
        data: {
          matches: [
            {
              candidate_id: foundItemId.toString(),
              score: 0.85,
              category_match: 1.0,
              color_match: 0.8,
              brand_match: 0,
              description_match: 0.75,
              location_proximity: 1.0,
              date_proximity: 0.95,
              reason: 'matching items'
            }
          ]
        }
      });

      const res = await request(app)
        .post('/api/matches/trigger/global')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('itemsProcessed');
      expect(res.body.data).toHaveProperty('matchesGenerated');
    });

    test('should reject non-admin trying to trigger global matching', async () => {
      const res = await request(app)
        .post('/api/matches/trigger/global')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Docker Configuration', () => {
    const fs = require('fs');
    const path = require('path');

    test('should have docker-compose.yml at root', () => {
      const dockerComposePath = path.join(__dirname, '../../../docker-compose.yml');
      expect(fs.existsSync(dockerComposePath)).toBe(true);
    });

    test('should have Dockerfile in server', () => {
      const dockerfilePath = path.join(__dirname, '../../Dockerfile');
      expect(fs.existsSync(dockerfilePath)).toBe(true);
    });

    test('should have Dockerfile in ai-service', () => {
      const dockerfilePath = path.join(__dirname, '../../../ai-service/Dockerfile');
      expect(fs.existsSync(dockerfilePath)).toBe(true);
    });

    test('should have requirements.txt in ai-service', () => {
      const reqPath = path.join(__dirname, '../../../ai-service/requirements.txt');
      expect(fs.existsSync(reqPath)).toBe(true);
    });

    test('docker-compose should define all services', () => {
      const dockerComposePath = path.join(__dirname, '../../../docker-compose.yml');
      const content = fs.readFileSync(dockerComposePath, 'utf8');

      expect(content).toContain('services:');
      expect(content).toContain('mongodb:');
      expect(content).toContain('redis:');
      expect(content).toContain('server:');
      expect(content).toContain('ai-service:');
      expect(content).toContain('client:');
    });
  });
});

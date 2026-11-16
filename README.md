# Smart Campus Lost & Found

A full-stack web application for managing lost and found items on campus with AI-powered intelligent matching using machine learning.

## Project Status

✅ **Milestone 1-4 Complete** plus a polish pass: full-stack app with AI matching,
real-time notifications, an admin analytics dashboard, and a zero-setup local dev mode.

### What's new in the polish pass
- **Runs with zero infrastructure** — no MongoDB, Redis, Docker or Python needed for
  local dev. The server boots an in-memory MongoDB and seeds a demo dataset on first
  start (`SEED_ON_START=false` to skip).
- **Matching always works** — the Express layer calls the FastAPI service first and
  transparently falls back to an in-process JS port of the same weighted algorithm
  when that service is offline. Match records now store the per-component score
  breakdown and a human-readable reason.
- **Colour & brand** are first-class item fields and feed the matcher (the algorithm
  was designed for them but the schema never had them).
- **Real-time notifications** over Socket.IO — a navbar bell + toasts for new matches,
  claim submissions and moderation decisions; lists live-refresh.
- **Admin dashboard** — campus stats, an items-by-category chart, a match moderation
  queue, and user role management, all on one page.
- **Item status actually moves** — approving a claim marks the item `claimed` and
  rejects competing claims; confirming a match marks both items `matched`.
- **Edit item** page, richer item detail (score bars), login redirect-back, and
  cascade cleanup of matches/claims when an item is deleted.

## Architecture

### Technology Stack
- **Backend**: Node.js + Express.js (Port 5000)
- **AI Service**: Python + FastAPI (Port 8000)
- **Database**: MongoDB (Port 27017)
- **Cache**: Redis (Port 6379)
- **Frontend**: React (Port 3000)
- **Containerization**: Docker & Docker Compose

### Microservices
1. **Express Server** - RESTful API with authentication and business logic
2. **FastAPI Service** - AI matching engine with weighted scoring algorithm
3. **MongoDB** - Persistent data storage
4. **Redis** - Caching layer for performance
5. **React Client** - Web UI

## Features

### Milestone 1: Foundation
- ✅ Express API with JWT authentication
- ✅ Role-based access control (student, security, admin)
- ✅ MongoDB integration via Mongoose
- ✅ User model with password hashing
- ✅ Basic Swagger documentation

### Milestone 2: Item Management & Security
- ✅ Item model (lost/found reporting)
- ✅ File upload system for item images
- ✅ Role-based endpoints
- ✅ Redis caching middleware
- ✅ Enhanced error handling

### Milestone 3: Claims System
- ✅ Claim model for item ownership requests
- ✅ Claim status workflow
- ✅ Socket.IO real-time updates
- ✅ Rate limiting on auth endpoints

### Milestone 4: AI Matching Service ⭐
- ✅ **FastAPI Python service** for intelligent matching
- ✅ **Advanced ML scoring algorithm** with:
  - Category matching (30% weight)
  - Text description similarity (25%)
  - Location proximity (20%)
  - Color matching (10%)
  - Date proximity (10%)
  - Brand matching (5%)
- ✅ **Match endpoints**:
  - `POST /api/matches/find` - Find matches for specific item
  - `POST /api/matches/trigger/global` - Process all items (admin)
  - `GET /api/matches/my-matches` - User's matches
  - `GET /api/matches/:id` - Match details
  - `PUT /api/matches/:id/confirm` - Confirm match (admin)
  - `PUT /api/matches/:id/dismiss` - Dismiss match (admin)
- ✅ **Docker Compose** - Complete stack orchestration
- ✅ **Comprehensive test suite** - 15 passing tests

## Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (for local development)
- Python 3.11+ (for local AI service development)

### Using Docker (Recommended)

```bash
# Clone and navigate to project
cd smart-campus-lost-found

# Create .env file
cp server/.env.example server/.env

# Configure environment variables
# Edit server/.env with your MongoDB credentials and JWT secret

# Start all services
docker-compose up --build

# Services will be available at:
# - API: http://localhost:5000
# - AI Service: http://localhost:8000
# - Client: http://localhost:3000
# - MongoDB: mongodb://localhost:27017
```

### Local Development (no Docker, no external services)

**Backend Server:**
```bash
cd server
npm install
npm run dev          # boots in-memory MongoDB + seeds demo data on first run
```

**Frontend Client:**
```bash
cd client
npm install
npm run dev          # Vite dev server on http://localhost:5173
```

That's enough to use the whole app. Seeded logins (password `123456`):
`admin@test.com` · `security@test.com` · `alice@test.com` · `bob@test.com`.

**AI Service (optional — the JS fallback covers matching without it):**
```bash
cd ai-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**MongoDB / Redis (optional):** set `MONGO_URI` to a real MongoDB to persist data
across restarts; set `REDIS_HOST`/`REDIS_URL` to enable response caching. Both are
skipped gracefully when absent.

## Environment Configuration

### Server (.env)
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=mongodb://username:password@localhost:27017/lost-found
JWT_SECRET=your-secret-key-here
UPLOAD_DIR=./uploads
CACHE_TTL=3600
AI_SERVICE_URL=http://localhost:8000
```

### Docker Environment
- When running via Docker Compose, `AI_SERVICE_URL=http://ai-service:8000`
- Internal service communication uses container names as hostnames

## API Documentation

### Authentication
- **POST /api/auth/register** - Create account
- **POST /api/auth/login** - Get JWT token
- **POST /api/auth/logout** - Invalidate token

### Items
- **GET /api/items** - List all items (with filters)
- **POST /api/items** - Report lost/found item
- **GET /api/items/:id** - Item details
- **PUT /api/items/:id** - Update item (owner only)
- **DELETE /api/items/:id** - Remove item (owner only)

### Matching (NEW in M4)
- **POST /api/matches/find** - Request matches for specific item
  - Body: `{ itemId, threshold }` (threshold: 0.0-1.0)
  - Returns: Top 5 matches with scores
- **GET /api/matches/my-matches** - Get all matches for user's items
- **GET /api/matches/:id** - Get match details with populated item data
- **PUT /api/matches/:id/confirm** - Confirm match (admin/security only)
- **PUT /api/matches/:id/dismiss** - Dismiss match (admin/security only)
- **POST /api/matches/trigger/global** - Run matching on all items (admin only)

### Swagger Docs
Access at `http://localhost:5000/api-docs/` for interactive API documentation.

## AI Matching Algorithm

The FastAPI service implements a sophisticated matching algorithm:

### Scoring Components
1. **Text Similarity** (Description & Title)
   - Uses difflib sequence matching
   - Compares normalized text
   
2. **Color Matching**
   - Exact color comparison
   - Returns 1.0 or 0.0

3. **Category Matching**
   - Exact category from predefined list
   - Returns 1.0 or 0.0

4. **Brand Matching**
   - Fuzzy string matching for brand names
   - Partial credit for similar brands

5. **Location Proximity**
   - Cosine similarity of location strings
   - Accounts for different location descriptions

6. **Date Proximity**
   - Normalized time difference scoring
   - Items reported within ~3 days get high scores

### Threshold Filtering
- Default threshold: 0.5 (50% match needed)
- Configurable per request
- Global matching uses 0.6 threshold

### Model Details
- **Input**: Item data (category, description, location, date, color, brand)
- **Output**: MatchScore objects with:
  - `score`: Final weighted score (0-1)
  - `component_scores`: Individual component breakdown
  - `reason`: Human-readable explanation

## Database Schema

### Match Model
```javascript
{
  lostItem: ObjectId,          // Reference to lost item
  foundItem: ObjectId,         // Reference to found item
  finalScore: Number,          // 0-1 weighted score
  imageSimilarity: Number,     // 0-1 image comparison score
  categoryMatch: Boolean,      // Exact category match
  locationMatch: Boolean,      // Location proximity >= 0.8
  status: String,              // 'pending', 'confirmed', 'dismissed'
  createdAt: Date,             // Auto-generated timestamp
}
```

## Testing

### Run Milestone 4 Tests
```bash
cd server
npm test -- src/tests/milestone4.test.js
```

### Test Coverage
- ✅ Item creation (lost & found)
- ✅ Item filtering
- ✅ AI service integration
- ✅ Match finding & scoring
- ✅ Match confirmation (admin-only)
- ✅ Match dismissal
- ✅ Global matching trigger
- ✅ Docker configuration validation
- ✅ Role-based access control

All 15 core tests passing.

## Deployment

### Docker Stack
The `docker-compose.yml` orchestrates all services:

```yaml
Services:
  - mongodb:6.0      # Persistent data
  - redis:7-alpine   # Cache layer
  - server:latest    # Node.js API
  - ai-service:latest # FastAPI matching
  - client:latest    # React frontend
```

### Health Checks
- MongoDB: TCP check on 27017
- Redis: TCP check on 6379  
- Server: HTTP GET /health
- AI Service: HTTP GET /health

### Volumes
- `mongodb_data` - Database persistence
- `server/uploads` - File storage

## Development Workflow

### Adding a New Matching Component
1. Add calculation function to `ai-service/matching.py`
2. Integrate in `find_matches()` function
3. Update weight in scoring algorithm
4. Test with `ai-service/test_matching.py`
5. Update API response schema

### Modifying Match Schema
1. Update `server/src/models/Match.js`
2. Create migration in `server/src/scripts/`
3. Update controller field mappings
4. Update test fixtures

## Troubleshooting

### AI Service Returns 503
- Check if ai-service container is running: `docker-compose ps`
- View logs: `docker-compose logs ai-service`
- Verify Python dependencies: `pip install -r requirements.txt`

### Matches Not Saving
- Verify MongoDB is running and accessible
- Check Match model required fields match controller code
- Review error logs in `docker-compose logs server`

### JWT Token Errors
- Verify JWT_SECRET is set in .env
- Check token expiration: tokens valid for 24 hours
- Regenerate token with new login

## Project Structure

```
smart-campus-lost-found/
├── server/                 # Node.js Express backend
│   ├── src/
│   │   ├── controllers/   # Business logic
│   │   ├── models/        # Mongoose schemas
│   │   ├── routes/        # API endpoints
│   │   ├── middleware/    # Auth, cache, error handling
│   │   ├── utils/         # Helpers
│   │   ├── tests/         # Jest test suites
│   │   └── server.js      # App entry point
│   ├── Dockerfile
│   └── package.json
├── ai-service/            # Python FastAPI matching engine
│   ├── main.py           # FastAPI app
│   ├── matching.py       # ML scoring algorithm
│   ├── Dockerfile
│   └── requirements.txt
├── client/               # React frontend
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml    # Service orchestration
└── README.md
```

## Contributing

1. Create feature branch: `git checkout -b feature/new-feature`
2. Make changes and commit: `git commit -am 'Add feature'`
3. Run tests: `npm test` (server) or `pytest` (ai-service)
4. Push and create pull request

## Team

This project is part of the Smart Campus initiative for efficient lost and found management.

## License

[License information to be added]

## Milestones Completed

| Milestone | Status | Key Features |
|-----------|--------|--------------|
| M1 | ✅ Done | JWT Auth, User Model, Express Setup |
| M2 | ✅ Done | Item Management, File Uploads, Caching |
| M3 | ✅ Done | Claims System, Socket.IO, Rate Limiting |
| M4 | ✅ Done | AI Matching, FastAPI Service, Docker |

---

**Last Updated**: December 2024
**Version**: 1.0.0 (MVP Complete)


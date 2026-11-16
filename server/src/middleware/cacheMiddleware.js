const redis = require('redis');

const client = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  // Don't keep retrying a Redis that isn't there — the app runs fine without it.
  socket: { reconnectStrategy: false },
});

let redisReady = false;
client.on('ready', () => {
  redisReady = true;
});
client.on('error', (err) => {
  if (redisReady) console.error('Redis error:', err.message);
});

const connectRedis = async () => {
  if (!process.env.REDIS_URL && !process.env.REDIS_HOST) {
    console.log('Redis not configured - continuing without cache');
    return;
  }

  try {
    // Set a timeout for Redis connection attempt
    const connectionPromise = client.connect();
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Redis connection timeout')), 3000)
    );
    
    await Promise.race([connectionPromise, timeoutPromise]);
    console.log('Redis connected');
  } catch (error) {
    console.warn('Redis connection failed:', error.message, '- Continuing without cache');
    // Don't throw - server should work without Redis
  }
};

const cacheMiddleware = async (req, res, next) => {
  if (!redisReady || req.method !== 'GET' || !req.originalUrl.startsWith('/api/items')) {
    return next();
  }

  try {
    const cached = await client.get(req.originalUrl);
    if (cached) {
      return res.json(JSON.parse(cached));
    }
  } catch (error) {
    console.error('Redis cache read failed:', error.message);
  }

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    client.set(req.originalUrl, JSON.stringify(body), { EX: 300 }).catch(() => {});
    return originalJson(body);
  };

  next();
};

module.exports = { connectRedis, cacheMiddleware };

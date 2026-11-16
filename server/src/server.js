const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/database');
const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/itemRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const claimRoutes = require('./routes/claimRoutes');
const matchRoutes = require('./routes/matchRoutes');
const adminRoutes = require('./routes/adminRoutes');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');
const { connectRedis, cacheMiddleware } = require('./middleware/cacheMiddleware');
const attachSocketServer = require('./sockets/socketServer');
const swaggerSpec = require('./swagger');
const { CLIENT_URL, PORT, NODE_ENV } = require('./config/env');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [CLIENT_URL, 'http://localhost:5173'],
    credentials: true,
  },
});

app.use(helmet());
app.use(
  cors({
    origin: [CLIENT_URL, 'http://localhost:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(
  '/uploads',
  (req, res, next) => {
    // Helmet's default same-origin CORP header blocks <img> tags from a
    // different origin (client on :5173/Vercel, API on :5000/Render) from
    // loading these files, even though CORS otherwise allows the request.
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(path.join(__dirname, '..', 'uploads'))
);
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many authentication attempts. Please try again later.',
});

const uploadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many upload requests. Please try again later.',
});

app.use('/api/auth', authRateLimiter);
app.use('/api/items/upload', uploadRateLimiter);

app.use('/api/auth', authRoutes);
app.use('/api', uploadRoutes);
app.use('/api', itemRoutes);
app.use('/api', claimRoutes);
app.use('/api', matchRoutes);
app.use('/api', adminRoutes);
app.use(cacheMiddleware);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Server is healthy' });
});

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();
  await connectRedis();
  attachSocketServer(io);

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;

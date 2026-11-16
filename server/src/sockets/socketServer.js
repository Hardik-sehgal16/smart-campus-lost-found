const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');
const { setIO } = require('./notify');

const attachSocketServer = (io) => {
  setIO(io);

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization;

    if (!token) {
      return next(new Error('Authentication error'));
    }

    try {
      const cleanToken = token.startsWith('Bearer ') ? token.split(' ')[1] : token;
      const decoded = jwt.verify(cleanToken, JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { id, role } = socket.user || {};

    if (id) socket.join(`user:${id}`);
    if (role === 'security' || role === 'admin') socket.join('security');

    socket.on('security:join', () => {
      if (socket.user?.role === 'security' || socket.user?.role === 'admin') {
        socket.join('security');
      }
    });
  });
};

module.exports = attachSocketServer;

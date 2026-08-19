const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');

const attachSocketServer = (io) => {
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
    socket.join('security');

    socket.on('security:join', () => {
      socket.join('security');
    });
  });
};

module.exports = attachSocketServer;

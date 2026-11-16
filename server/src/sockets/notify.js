/**
 * Thin wrapper around the Socket.IO server instance so controllers can push
 * real-time events without importing the HTTP server directly.
 *
 * Rooms used:
 *   - `user:<id>`  every authenticated socket joins its own room
 *   - `security`   security + admin sockets (claim / match moderation queue)
 */

let io = null;

const setIO = (instance) => {
  io = instance;
};

const emitToUser = (userId, event, payload) => {
  if (!io || !userId) return;
  io.to(`user:${userId.toString()}`).emit(event, payload);
};

const emitToSecurity = (event, payload) => {
  if (!io) return;
  io.to('security').emit(event, payload);
};

module.exports = { setIO, emitToUser, emitToSecurity };

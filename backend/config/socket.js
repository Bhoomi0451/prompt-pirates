const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const Battle = require('../models/Battle');

let io = null;

/**
 * Initializes Socket.IO on the HTTP server.
 * Enforces JWT authentication and participant-only access for battle rooms.
 */
const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication error: missing token'));
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = { id: decoded.id };
      return next();
    } catch {
      return next(new Error('Authentication error: invalid socket token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id.toString();
    socket.join(`user:${userId}`);
    socket.activeBattleIds = new Set();

    socket.on('battle:join', async ({ battleId }, cb) => {
      try {
        if (!battleId) {
          if (typeof cb === 'function') cb({ success: false, message: 'battleId is required' });
          return;
        }

        const battle = await Battle.findById(battleId);
        if (!battle) {
          if (typeof cb === 'function') cb({ success: false, message: 'Battle not found' });
          return;
        }

        const participant = battle.participants.find((p) => p.userId.toString() === userId);
        if (!participant) {
          if (typeof cb === 'function') cb({ success: false, message: 'Forbidden: not a battle participant' });
          return;
        }

        const room = `battle:${battleId}`;
        socket.join(room);
        socket.activeBattleIds.add(battleId.toString());

        participant.connected = true;
        participant.lastSeenAt = new Date();
        await battle.save();

        io.to(room).emit('battle:connection_update', {
          battleId,
          userId,
          connected: true,
          lastSeenAt: participant.lastSeenAt,
        });

        if (typeof cb === 'function') {
          cb({
            success: true,
            serverTime: new Date().toISOString(),
            status: battle.status,
            startedAt: battle.startedAt,
            expiresAt: battle.expiresAt,
            countdownStartsAt: battle.countdownStartsAt,
          });
        }
      } catch (err) {
        if (typeof cb === 'function') cb({ success: false, message: err.message });
      }
    });

    socket.on('battle:leave_room', ({ battleId }) => {
      if (battleId) {
        socket.leave(`battle:${battleId}`);
        socket.activeBattleIds.delete(battleId.toString());
      }
    });

    socket.on('battle:ping', (cb) => {
      if (typeof cb === 'function') {
        cb({ status: 'ok', phase: 2, serverTime: new Date().toISOString() });
      }
    });

    socket.on('disconnect', async () => {
      // Remove from matchmaking queue if waiting
      try {
        const { leaveQueue } = require('../services/matchmakingService');
        leaveQueue(userId);
      } catch {
        // Ignore if not loaded
      }

      // Mark disconnected in any active battle rooms this socket was tracking
      for (const battleId of socket.activeBattleIds) {
        try {
          const battle = await Battle.findById(battleId);
          if (!battle) continue;
          const participant = battle.participants.find((p) => p.userId.toString() === userId);
          if (participant) {
            participant.connected = false;
            participant.lastSeenAt = new Date();
            await battle.save();

            io.to(`battle:${battleId}`).emit('battle:connection_update', {
              battleId,
              userId,
              connected: false,
              lastSeenAt: participant.lastSeenAt,
            });
          }
        } catch {
          // Ignore cleanup errors
        }
      }
    });
  });

  return io;
};

const getIO = () => io;

module.exports = { initSocket, getIO };

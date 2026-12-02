const Battle = require('../models/Battle');
const Problem = require('../models/Problem');
const { getIO } = require('../config/socket');
const { startCountdownAndActivate } = require('./battleLifecycleService');

// In-memory FIFO matchmaking queue: [{ userId, username, rating, joinedAt }]
const queue = [];

async function findUserActiveBattle(userId) {
  return Battle.findOne({
    'participants.userId': userId,
    status: { $in: ['WAITING', 'MATCHED', 'COUNTDOWN', 'ACTIVE', 'SUBMITTED'] },
  });
}

async function joinQueue(user) {
  const userIdStr = user._id.toString();

  // Prevent user from joining multiple active battles
  const activeBattle = await findUserActiveBattle(user._id);
  if (activeBattle) {
    return {
      alreadyInBattle: true,
      battleId: activeBattle._id.toString(),
      status: activeBattle.status,
    };
  }

  // Prevent duplicate queue entries
  if (!queue.some((entry) => entry.userId === userIdStr)) {
    queue.push({
      userId: userIdStr,
      username: user.username,
      rating: user.rating || 1200,
      joinedAt: Date.now(),
    });
  }

  // Match two available users
  if (queue.length >= 2) {
    const p1 = queue.shift();
    const p2 = queue.shift();

    // Pick a random DSA problem from the database
    const count = await Problem.countDocuments();
    const randomSkip = count > 0 ? Math.floor(Math.random() * count) : 0;
    const problem = await Problem.findOne().skip(randomSkip);

    if (!problem) {
      throw new Error('No problems available in database for matchmaking');
    }

    const battle = await Battle.create({
      participants: [
        { userId: p1.userId, role: 'creator', connected: true },
        { userId: p2.userId, role: 'challenger', connected: true },
      ],
      problemId: problem._id,
      battleType: 'random',
      duration: 1800, // 30 minutes default
      status: 'MATCHED',
    });

    const io = getIO();
    const payload = {
      battleId: battle._id.toString(),
      battleType: 'random',
      problemId: problem._id.toString(),
      problemTitle: problem.title,
    };

    if (io) {
      io.to(`user:${p1.userId}`).emit('battle:matched', payload);
      io.to(`user:${p2.userId}`).emit('battle:matched', payload);
    }

    // Start 5s synchronized countdown -> ACTIVE
    await startCountdownAndActivate(battle._id);

    return {
      matched: true,
      battleId: battle._id.toString(),
    };
  }

  return {
    matched: false,
    queued: true,
    position: queue.findIndex((q) => q.userId === userIdStr) + 1,
    queueSize: queue.length,
  };
}

function leaveQueue(userId) {
  const userIdStr = userId.toString();
  const idx = queue.findIndex((entry) => entry.userId === userIdStr);
  if (idx !== -1) {
    queue.splice(idx, 1);
    return true;
  }
  return false;
}

function getQueueStatus(userId) {
  const userIdStr = userId.toString();
  const idx = queue.findIndex((entry) => entry.userId === userIdStr);
  return {
    inQueue: idx !== -1,
    position: idx !== -1 ? idx + 1 : 0,
    queueSize: queue.length,
  };
}

module.exports = {
  joinQueue,
  leaveQueue,
  getQueueStatus,
  findUserActiveBattle,
};

const Battle = require('../models/Battle');
const BattleViolation = require('../models/BattleViolation');
const { getIO } = require('../config/socket');
const { finalizeBattle } = require('./battleLifecycleService');

// Deduplication map: `${battleId}:${userId}` -> timestamp (ms)
const recentViolationEvents = new Map();
const DEDUP_WINDOW_MS = 1500;

const WARNING_MESSAGES = {
  1: 'Warning 1/3: Leaving the battle window is not allowed.',
  2: 'Warning 2/3: Another violation will terminate your battle.',
  3: 'Strike 3/3: Battle terminated due to repeated anti-cheat violations.',
};

async function recordViolation({ battleId, userId, violationType = 'visibility_change', details = '' }) {
  const bKey = battleId.toString();
  const uKey = userId.toString();
  const dedupKey = `${bKey}:${uKey}`;
  const nowMs = Date.now();

  const lastMs = recentViolationEvents.get(dedupKey);
  if (lastMs && nowMs - lastMs < DEDUP_WINDOW_MS) {
    return { deduplicated: true };
  }
  recentViolationEvents.set(dedupKey, nowMs);

  const battle = await Battle.findById(bKey);
  if (!battle) {
    return { ignored: true, reason: 'Battle not found' };
  }

  // Only count violations during ACTIVE or SUBMITTED battles where participant hasn't already forfeited
  if (!['ACTIVE', 'SUBMITTED'].includes(battle.status)) {
    return { ignored: true, reason: 'Battle is not active' };
  }

  const participant = battle.participants.find((p) => p.userId.toString() === uKey);
  if (!participant || participant.forfeited) {
    return { ignored: true, reason: 'Participant not eligible' };
  }

  const existingCount = await BattleViolation.countDocuments({
    battleId: battle._id,
    userId: participant.userId,
  });

  const nextCount = existingCount + 1;
  const timestamp = new Date(nowMs);

  const violation = await BattleViolation.create({
    battleId: battle._id,
    userId: participant.userId,
    violationType,
    violationCount: nextCount,
    timestamp,
    details,
  });

  const warningMessage = WARNING_MESSAGES[Math.min(3, nextCount)];
  const io = getIO();

  if (io) {
    io.to(`user:${uKey}`).emit('battle:violation', {
      battleId: bKey,
      userId: uKey,
      violationCount: nextCount,
      violationType,
      timestamp: timestamp.toISOString(),
      message: warningMessage,
    });
  }

  if (nextCount >= 3) {
    participant.forfeited = true;
    await battle.save();

    if (io) {
      io.to(`battle:${bKey}`).emit('battle:terminated', {
        battleId: bKey,
        violatorId: uKey,
        reason: 'forfeit_violation',
        timestamp: timestamp.toISOString(),
        message: 'A participant was disqualified on their 3rd anti-cheat violation.',
      });
    }

    await finalizeBattle(bKey, 'forfeit_violation');
  }

  return {
    deduplicated: false,
    violation,
    violationCount: nextCount,
    message: warningMessage,
    terminated: nextCount >= 3,
  };
}

module.exports = {
  recordViolation,
  WARNING_MESSAGES,
};

const Battle = require('../models/Battle');
const BattleSubmission = require('../models/BattleSubmission');
const { getIO } = require('../config/socket');
const { evaluateBattle } = require('./battleEvaluationService');
const { computeOrFinalizeBattleResult } = require('./finalScoringService');

const activeTimers = new Map(); // battleId -> { countdownTimer, expiryTimer }

function clearBattleTimers(battleId) {
  const key = battleId.toString();
  const entry = activeTimers.get(key);
  if (entry) {
    if (entry.countdownTimer) clearTimeout(entry.countdownTimer);
    if (entry.expiryTimer) clearTimeout(entry.expiryTimer);
    activeTimers.delete(key);
  }
}

async function finalizeBattle(battleId, terminationReason = 'both_submitted') {
  const key = battleId.toString();
  clearBattleTimers(key);

  const battle = await Battle.findById(key);
  if (!battle || battle.status === 'COMPLETED' || battle.status === 'CANCELLED') {
    return battle;
  }

  const submissions = await BattleSubmission.find({ battleId: battle._id });
  const evalResult = evaluateBattle(battle, submissions, terminationReason);

  battle.status = 'COMPLETED';
  battle.endedAt = new Date();
  battle.terminationReason = terminationReason;
  battle.winnerId = evalResult.preliminaryWinnerId;
  battle.isDraw = evalResult.isDraw;
  battle.result = evalResult;
  await battle.save();

  // If terminated by forfeit, immediately finalize BattleResult & Scorecards;
  // otherwise ratings/final winner are confirmed once AI interviews complete.
  if (terminationReason === 'forfeit_violation') {
    await computeOrFinalizeBattleResult(battle._id, { forceFinalize: true });
  }

  const io = getIO();
  if (io) {
    io.to(`battle:${key}`).emit('battle:completed', {
      battleId: key,
      status: 'COMPLETED',
      terminationReason,
      result: evalResult,
      endedAt: battle.endedAt,
    });
  }

  return battle;
}

async function startCountdownAndActivate(battleId) {
  const key = battleId.toString();
  clearBattleTimers(key);

  const battle = await Battle.findById(key);
  if (!battle) return null;

  const countdownMs = 5000;
  const now = new Date();
  battle.status = 'COUNTDOWN';
  battle.countdownStartsAt = now;
  await battle.save();

  const io = getIO();
  if (io) {
    io.to(`battle:${key}`).emit('battle:countdown', {
      battleId: key,
      status: 'COUNTDOWN',
      countdownSeconds: 5,
      serverTime: now.toISOString(),
    });
  }

  const countdownTimer = setTimeout(async () => {
    try {
      const current = await Battle.findById(key);
      if (!current || current.status !== 'COUNTDOWN') return;

      const startedAt = new Date();
      const expiresAt = new Date(startedAt.getTime() + current.duration * 1000);
      current.status = 'ACTIVE';
      current.startedAt = startedAt;
      current.expiresAt = expiresAt;
      await current.save();

      const socketIO = getIO();
      if (socketIO) {
        socketIO.to(`battle:${key}`).emit('battle:started', {
          battleId: key,
          status: 'ACTIVE',
          startedAt: startedAt.toISOString(),
          expiresAt: expiresAt.toISOString(),
          serverTime: startedAt.toISOString(),
        });
      }

      const expiryTimer = setTimeout(async () => {
        try {
          const b = await Battle.findById(key);
          if (!b || b.status === 'COMPLETED' || b.status === 'CANCELLED') return;
          b.status = 'TIME_EXPIRED';
          await b.save();
          if (socketIO) {
            socketIO.to(`battle:${key}`).emit('battle:time_expired', {
              battleId: key,
              status: 'TIME_EXPIRED',
            });
          }
          await finalizeBattle(key, 'time_expired');
        } catch (err) {
          console.error('[BattleLifecycle] Expiry error:', err);
        }
      }, current.duration * 1000);

      activeTimers.set(key, { countdownTimer: null, expiryTimer });
    } catch (err) {
      console.error('[BattleLifecycle] Activation error:', err);
    }
  }, countdownMs);

  activeTimers.set(key, { countdownTimer, expiryTimer: null });
  return battle;
}

module.exports = {
  startCountdownAndActivate,
  finalizeBattle,
  clearBattleTimers,
};

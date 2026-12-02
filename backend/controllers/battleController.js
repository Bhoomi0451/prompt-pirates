const crypto = require('crypto');
const mongoose = require('mongoose');
const Battle = require('../models/Battle');
const BattleSubmission = require('../models/BattleSubmission');
const BattleViolation = require('../models/BattleViolation');
const BattleResult = require('../models/BattleResult');
const Scorecard = require('../models/Scorecard');
const AIInterview = require('../models/AIInterview');
const CodeAnalysis = require('../models/CodeAnalysis');
const Problem = require('../models/Problem');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getIO } = require('../config/socket');
const {
  joinQueue,
  leaveQueue,
  getQueueStatus,
  findUserActiveBattle,
} = require('../services/matchmakingService');
const { executeBattleCode, executeCustomInput } = require('../services/executionService');
const { startCountdownAndActivate, finalizeBattle } = require('../services/battleLifecycleService');
const { recordViolation } = require('../services/violationService');
const { computeOrFinalizeBattleResult } = require('../services/finalScoringService');

const SUPPORTED_LANGUAGES = ['javascript', 'python', 'cpp', 'java'];

function generateInviteCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

function assertParticipant(battle, userId) {
  const uid = userId.toString();
  const participant = battle.participants.find(
    (p) => (p.userId._id || p.userId).toString() === uid
  );
  if (!participant) {
    throw new ApiError(403, 'Forbidden: you are not a participant in this battle');
  }
  return participant;
}

// @desc    Join random matchmaking queue
// @route   POST /api/battles/matchmaking/join
// @access  Private
const joinMatchmaking = asyncHandler(async (req, res) => {
  const result = await joinQueue(req.user);
  res.status(200).json({
    success: true,
    ...result,
  });
});

// @desc    Leave random matchmaking queue
// @route   POST /api/battles/matchmaking/leave
// @access  Private
const leaveMatchmaking = asyncHandler(async (req, res) => {
  const removed = leaveQueue(req.user._id);
  res.status(200).json({
    success: true,
    removed,
  });
});

// @desc    Get current matchmaking queue status
// @route   GET /api/battles/matchmaking/status
// @access  Private
const matchmakingStatus = asyncHandler(async (req, res) => {
  const active = await findUserActiveBattle(req.user._id);
  const queueInfo = getQueueStatus(req.user._id);
  res.status(200).json({
    success: true,
    ...queueInfo,
    activeBattleId: active ? active._id.toString() : null,
  });
});

// @desc    Create a private battle room
// @route   POST /api/battles/private
// @access  Private
const createPrivateBattle = asyncHandler(async (req, res) => {
  const active = await findUserActiveBattle(req.user._id);
  if (active) {
    throw new ApiError(409, 'You already have an active battle', {
      battleId: active._id.toString(),
    });
  }

  const { problemId, difficulty, duration = 1800 } = req.body;
  const parsedDuration = Math.min(7200, Math.max(60, parseInt(duration, 10) || 1800));

  let problem = null;
  if (problemId && mongoose.Types.ObjectId.isValid(problemId)) {
    problem = await Problem.findById(problemId);
  } else {
    const query = {};
    if (difficulty && ['Easy', 'Medium', 'Hard'].includes(difficulty)) {
      query.difficulty = difficulty;
    }
    const count = await Problem.countDocuments(query);
    if (count > 0) {
      problem = await Problem.findOne(query).skip(Math.floor(Math.random() * count));
    }
  }

  if (!problem) {
    throw new ApiError(404, 'No matching problem found for private battle');
  }

  let inviteCode = generateInviteCode();
  while (await Battle.exists({ inviteCode })) {
    inviteCode = generateInviteCode();
  }

  const battle = await Battle.create({
    participants: [{ userId: req.user._id, role: 'creator', connected: true }],
    problemId: problem._id,
    battleType: 'private',
    inviteCode,
    duration: parsedDuration,
    status: 'WAITING',
  });

  res.status(201).json({
    success: true,
    battle: {
      id: battle._id,
      inviteCode: battle.inviteCode,
      battleType: battle.battleType,
      duration: battle.duration,
      status: battle.status,
      problemTitle: problem.title,
      difficulty: problem.difficulty,
    },
  });
});

// @desc    Join a private battle room via invite code
// @route   POST /api/battles/join/:inviteCode
// @access  Private
const joinPrivateBattle = asyncHandler(async (req, res) => {
  const active = await findUserActiveBattle(req.user._id);
  const code = String(req.params.inviteCode || '').trim().toUpperCase();

  const battle = await Battle.findOne({ inviteCode: code });
  if (!battle) {
    throw new ApiError(404, 'Invalid or expired battle invite code');
  }

  const alreadyParticipant = battle.participants.some(
    (p) => p.userId.toString() === req.user._id.toString()
  );

  if (alreadyParticipant) {
    return res.status(200).json({
      success: true,
      battleId: battle._id.toString(),
      status: battle.status,
    });
  }

  if (active) {
    throw new ApiError(409, 'You already have an active battle', {
      battleId: active._id.toString(),
    });
  }

  if (battle.status !== 'WAITING' || battle.participants.length >= 2) {
    throw new ApiError(400, 'This battle room is already full or has ended');
  }

  battle.participants.push({
    userId: req.user._id,
    role: 'challenger',
    connected: true,
  });
  battle.status = 'MATCHED';
  await battle.save();

  const io = getIO();
  if (io) {
    const creator = battle.participants[0];
    io.to(`user:${creator.userId.toString()}`).emit('battle:matched', {
      battleId: battle._id.toString(),
      battleType: 'private',
    });
  }

  await startCountdownAndActivate(battle._id);

  res.status(200).json({
    success: true,
    battleId: battle._id.toString(),
    status: 'COUNTDOWN',
  });
});

// @desc    Get current user's active battle (for reconnection)
// @route   GET /api/battles/active
// @access  Private
const getActiveBattle = asyncHandler(async (req, res) => {
  const battle = await findUserActiveBattle(req.user._id);
  res.status(200).json({
    success: true,
    activeBattle: battle ? { id: battle._id, status: battle.status, battleType: battle.battleType } : null,
  });
});

// @desc    Get user's battle history with filters & scorecard summary
// @route   GET /api/battles/history
// @access  Private
const getBattleHistory = asyncHandler(async (req, res) => {
  const { result = 'all', difficulty, startDate, endDate } = req.query;

  const query = {
    'participants.userId': req.user._id,
    status: 'COMPLETED',
  };

  if (startDate || endDate) {
    query.endedAt = {};
    if (startDate) query.endedAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.endedAt.$lte = end;
    }
  }

  const battles = await Battle.find(query)
    .populate('problemId', 'title slug difficulty topic')
    .populate('participants.userId', 'username profileImage rating')
    .sort({ endedAt: -1 })
    .limit(100)
    .lean();

  const battleIds = battles.map((b) => b._id);
  const [scorecards, battleResults] = await Promise.all([
    Scorecard.find({ battleId: { $in: battleIds }, userId: req.user._id }).lean(),
    BattleResult.find({ battleId: { $in: battleIds } }).lean(),
  ]);

  const scMap = new Map(scorecards.map((s) => [s.battleId.toString(), s]));
  const brMap = new Map(battleResults.map((r) => [r.battleId.toString(), r]));

  const uid = req.user._id.toString();
  let enriched = battles.map((b) => {
    const sc = scMap.get(b._id.toString());
    const br = brMap.get(b._id.toString());
    const me = b.participants.find((p) => (p.userId?._id || p.userId).toString() === uid);
    const opp = b.participants.find((p) => (p.userId?._id || p.userId).toString() !== uid);

    let outcome = 'loss';
    if (me?.forfeited || b.terminationReason === 'forfeit_violation') {
      if (me?.forfeited) outcome = 'forfeit';
      else if (b.winnerId && b.winnerId.toString() === uid) outcome = 'win';
      else outcome = 'forfeit';
    } else if (sc?.resultType) {
      outcome = sc.resultType;
    } else if (b.isDraw) {
      outcome = 'draw';
    } else if (b.winnerId && b.winnerId.toString() === uid) {
      outcome = 'win';
    }

    return {
      _id: b._id,
      battleType: b.battleType,
      problem: b.problemId,
      opponent: opp?.userId || { username: 'Opponent' },
      endedAt: b.endedAt,
      duration: b.duration,
      terminationReason: b.terminationReason,
      codingScore: sc?.codingScore ?? null,
      interviewScore: sc?.interviewScore ?? null,
      totalScore: sc?.totalScore ?? null,
      confirmedByAI: Boolean(br && br.resultType !== 'pending_interviews'),
      outcome,
    };
  });

  if (difficulty && ['Easy', 'Medium', 'Hard'].includes(difficulty)) {
    enriched = enriched.filter((item) => item.problem?.difficulty === difficulty);
  }

  if (result && result !== 'all') {
    const mapFilter = {
      wins: 'win',
      win: 'win',
      losses: 'loss',
      loss: 'loss',
      draws: 'draw',
      draw: 'draw',
      forfeits: 'forfeit',
      forfeit: 'forfeit',
    };
    const target = mapFilter[result.toLowerCase()];
    if (target) {
      enriched = enriched.filter((item) => item.outcome === target);
    }
  }

  res.status(200).json({
    success: true,
    count: enriched.length,
    battles: enriched,
  });
});

// @desc    Get detailed final scorecard, code analysis & user's own interview feedback
// @route   GET /api/battles/:id/scorecard
// @access  Private
const getBattleScorecard = asyncHandler(async (req, res) => {
  const battle = await Battle.findById(req.params.id)
    .populate('problemId', '-hiddenTestCases')
    .populate('participants.userId', 'username profileImage rating');

  if (!battle) throw new ApiError(404, 'Battle not found');
  assertParticipant(battle, req.user._id);

  if (battle.status !== 'COMPLETED') {
    throw new ApiError(400, 'Scorecard is available after the battle completes');
  }

  const battleResult = await computeOrFinalizeBattleResult(battle._id);
  const [scorecards, myAnalysis, allAnalyses, myInterview, mySubmission, violations] = await Promise.all([
    Scorecard.find({ battleId: battle._id }).populate('userId', 'username profileImage rating'),
    CodeAnalysis.findOne({ battleId: battle._id, userId: req.user._id }),
    CodeAnalysis.find({ battleId: battle._id }),
    AIInterview.findOne({ battleId: battle._id, userId: req.user._id }),
    BattleSubmission.findOne({ battleId: battle._id, userId: req.user._id }),
    BattleViolation.find({ battleId: battle._id }).sort({ timestamp: 1 }),
  ]);

  res.status(200).json({
    success: true,
    battle,
    battleResult,
    scorecards,
    myAnalysis,
    analyses: allAnalyses,
    myInterview,
    mySubmission,
    violations,
  });
});

// @desc    Get full battle state (participant-only)
// @route   GET /api/battles/:id
// @access  Private
const getBattleById = asyncHandler(async (req, res) => {
  const battle = await Battle.findById(req.params.id)
    .populate('problemId', '-hiddenTestCases')
    .populate('participants.userId', 'username profileImage rating wins losses totalBattles');

  if (!battle) {
    throw new ApiError(404, 'Battle not found');
  }

  assertParticipant(battle, req.user._id);

  const [mySubmission, allSubmissions, myViolations, allViolations] = await Promise.all([
    BattleSubmission.findOne({ battleId: battle._id, userId: req.user._id }),
    battle.status === 'COMPLETED'
      ? BattleSubmission.find({ battleId: battle._id }).populate('userId', 'username')
      : Promise.resolve([]),
    BattleViolation.find({ battleId: battle._id, userId: req.user._id }).sort({ timestamp: 1 }),
    battle.status === 'COMPLETED'
      ? BattleViolation.find({ battleId: battle._id }).sort({ timestamp: 1 })
      : Promise.resolve([]),
  ]);

  res.status(200).json({
    success: true,
    serverTime: new Date().toISOString(),
    battle,
    mySubmission,
    submissions: battle.status === 'COMPLETED' ? allSubmissions : [],
    myViolations,
    violations: battle.status === 'COMPLETED' ? allViolations : myViolations,
  });
});

// @desc    Cancel a waiting private battle
// @route   POST /api/battles/:id/cancel
// @access  Private
const cancelBattle = asyncHandler(async (req, res) => {
  const battle = await Battle.findById(req.params.id);
  if (!battle) throw new ApiError(404, 'Battle not found');

  const participant = assertParticipant(battle, req.user._id);
  if (battle.status !== 'WAITING' || participant.role !== 'creator') {
    throw new ApiError(400, 'Only the creator can cancel a waiting battle');
  }

  battle.status = 'CANCELLED';
  battle.endedAt = new Date();
  battle.terminationReason = 'cancelled';
  await battle.save();

  res.status(200).json({ success: true, message: 'Battle cancelled' });
});

// @desc    Run code inside isolated worker (visible test cases or custom input)
// @route   POST /api/battles/:id/run
// @access  Private
const runBattleCode = asyncHandler(async (req, res) => {
  const { language, sourceCode, customInput } = req.body;
  if (!language || !sourceCode) {
    throw new ApiError(400, 'language and sourceCode are required');
  }
  if (!SUPPORTED_LANGUAGES.includes(language)) {
    throw new ApiError(400, `Unsupported language: ${language}`);
  }

  const battle = await Battle.findById(req.params.id);
  if (!battle) throw new ApiError(404, 'Battle not found');

  const participant = assertParticipant(battle, req.user._id);
  if (participant.forfeited) {
    throw new ApiError(403, 'Your battle was terminated due to violations');
  }
  if (!['ACTIVE', 'SUBMITTED'].includes(battle.status)) {
    throw new ApiError(400, 'Battle is not currently active');
  }

  const problem = await Problem.findById(battle.problemId);
  if (!problem) throw new ApiError(404, 'Problem not found');

  if (customInput !== undefined && String(customInput).trim() !== '') {
    const customResult = await executeCustomInput({
      language,
      sourceCode,
      problem,
      customInput,
    });
    return res.status(200).json({ success: true, mode: 'custom', result: customResult });
  }

  const result = await executeBattleCode({
    language,
    sourceCode,
    problem,
    includeHidden: false,
  });

  res.status(200).json({ success: true, mode: 'testcases', result });
});

// @desc    Submit final battle code (duplicate-protected, server-evaluated)
// @route   POST /api/battles/:id/submit
// @access  Private
const submitBattleCode = asyncHandler(async (req, res) => {
  const { language, sourceCode } = req.body;
  if (!language || !sourceCode) {
    throw new ApiError(400, 'language and sourceCode are required');
  }
  if (!SUPPORTED_LANGUAGES.includes(language)) {
    throw new ApiError(400, `Unsupported language: ${language}`);
  }

  const battle = await Battle.findById(req.params.id);
  if (!battle) throw new ApiError(404, 'Battle not found');

  const participant = assertParticipant(battle, req.user._id);
  if (participant.forfeited) {
    throw new ApiError(403, 'Cannot submit: your battle was forfeited due to violations');
  }
  if (!['ACTIVE', 'SUBMITTED'].includes(battle.status)) {
    throw new ApiError(400, 'Battle is not accepting submissions');
  }
  if (battle.expiresAt && Date.now() > new Date(battle.expiresAt).getTime()) {
    throw new ApiError(400, 'Battle time has expired');
  }

  // Prevent duplicate submission
  const existing = await BattleSubmission.findOne({ battleId: battle._id, userId: req.user._id });
  if (existing || participant.submitted) {
    throw new ApiError(409, 'You have already submitted your solution for this battle');
  }

  const problem = await Problem.findById(battle.problemId).select('+hiddenTestCases');
  if (!problem) throw new ApiError(404, 'Problem not found');

  const evaluation = await executeBattleCode({
    language,
    sourceCode,
    problem,
    includeHidden: true,
  });

  const submission = await BattleSubmission.create({
    battleId: battle._id,
    userId: req.user._id,
    sourceCode,
    language,
    testCaseResults: evaluation.testCaseResults,
    passedTestCases: evaluation.passedTestCases,
    totalTestCases: evaluation.totalTestCases,
    executionTime: evaluation.executionTime,
    memoryUsed: evaluation.memoryUsed,
    submissionStatus: evaluation.status,
    submittedAt: new Date(),
  });

  participant.submitted = true;

  const bothSubmitted =
    battle.participants.length === 2 &&
    battle.participants.every((p) => p.submitted || p.forfeited);

  if (!bothSubmitted) {
    battle.status = 'SUBMITTED';
  }
  await battle.save();

  const io = getIO();
  if (io) {
    io.to(`battle:${battle._id.toString()}`).emit('battle:submission_update', {
      battleId: battle._id.toString(),
      userId: req.user._id.toString(),
      submitted: true,
      submissionStatus: submission.submissionStatus,
      passedTestCases: submission.passedTestCases,
      totalTestCases: submission.totalTestCases,
    });
  }

  if (bothSubmitted) {
    await finalizeBattle(battle._id, 'both_submitted');
  }

  res.status(201).json({
    success: true,
    submission,
    bothSubmitted,
  });
});

// @desc    Record anti-cheat violation (server-authoritative 3-strike system)
// @route   POST /api/battles/:id/violation
// @access  Private
const reportViolation = asyncHandler(async (req, res) => {
  const { violationType = 'visibility_change', details = '' } = req.body;
  const battle = await Battle.findById(req.params.id);
  if (!battle) throw new ApiError(404, 'Battle not found');

  assertParticipant(battle, req.user._id);

  const validTypes = ['tab_hidden', 'window_blur', 'visibility_change'];
  const safeType = validTypes.includes(violationType) ? violationType : 'visibility_change';

  const result = await recordViolation({
    battleId: battle._id,
    userId: req.user._id,
    violationType: safeType,
    details: String(details).slice(0, 200),
  });

  res.status(200).json({
    success: true,
    ...result,
  });
});

module.exports = {
  joinMatchmaking,
  leaveMatchmaking,
  matchmakingStatus,
  createPrivateBattle,
  joinPrivateBattle,
  getActiveBattle,
  getBattleHistory,
  getBattleById,
  getBattleScorecard,
  cancelBattle,
  runBattleCode,
  submitBattleCode,
  reportViolation,
};

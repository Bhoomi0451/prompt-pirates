const User = require('../models/User');
const PracticeSubmission = require('../models/PracticeSubmission');
const Battle = require('../models/Battle');
const BattleResult = require('../models/BattleResult');
const Scorecard = require('../models/Scorecard');
const AIInterview = require('../models/AIInterview');
const RatingHistory = require('../models/RatingHistory');
const { getRatingTier } = require('../services/eloService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sanitizeUser } = require('./authController');

// @desc    Get authenticated user profile
// @route   GET /api/users/profile
// @access  Private
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  res.status(200).json({
    success: true,
    user: sanitizeUser(user),
  });
});

// @desc    Update authenticated user profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
  const { username, bio, profileImage, preferredLanguages, skills } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (username !== undefined && username.trim() !== user.username) {
    const trimmed = username.trim();
    if (trimmed.length < 3 || trimmed.length > 24) {
      throw new ApiError(400, 'Username must be between 3 and 24 characters');
    }
    const existing = await User.findOne({ username: trimmed, _id: { $ne: user._id } });
    if (existing) {
      throw new ApiError(409, 'Username is already taken');
    }
    user.username = trimmed;
  }

  if (bio !== undefined) {
    user.bio = String(bio).trim().slice(0, 300);
  }

  if (profileImage !== undefined) {
    user.profileImage = String(profileImage).trim();
  }

  if (Array.isArray(preferredLanguages)) {
    const valid = ['javascript', 'python', 'cpp', 'java'];
    const filtered = preferredLanguages.filter((l) => valid.includes(l));
    user.preferredLanguages = filtered.length > 0 ? filtered : user.preferredLanguages;
  }

  if (Array.isArray(skills)) {
    user.skills = skills
      .map((s) => String(s).trim())
      .filter((s) => s.length > 0 && s.length <= 30)
      .slice(0, 20);
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user: sanitizeUser(user),
  });
});

// @desc    Get dashboard statistics aggregated from real user & submission records
// @route   GET /api/users/dashboard
// @access  Private
const getDashboardStats = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const submissions = await PracticeSubmission.find({ userId: req.user._id })
    .populate('problemId', 'title slug difficulty topic')
    .sort({ submittedAt: -1 })
    .limit(50)
    .lean();

  const totalSubmissions = await PracticeSubmission.countDocuments({ userId: req.user._id });
  const solvedProblemIds = await PracticeSubmission.distinct('problemId', {
    userId: req.user._id,
    status: 'Accepted',
  });

  // Compute average coding score across real practice submissions (null if none yet)
  let averageCodingScore = null;
  if (totalSubmissions > 0) {
    const scoreAgg = await PracticeSubmission.aggregate([
      { $match: { userId: req.user._id } },
      { $group: { _id: null, avgScore: { $avg: '$score' } } },
    ]);
    averageCodingScore = scoreAgg[0] ? Number(scoreAgg[0].avgScore.toFixed(1)) : 0;
  }

  const winRate =
    user.totalBattles > 0
      ? Number(((user.wins / user.totalBattles) * 100).toFixed(1))
      : 0;

  const recentActivity = submissions.slice(0, 8).map((sub) => ({
    id: sub._id,
    type: 'practice',
    problemTitle: sub.problemId?.title || 'Unknown Problem',
    problemSlug: sub.problemId?.slug || '',
    difficulty: sub.problemId?.difficulty || 'Easy',
    topic: sub.problemId?.topic || '',
    language: sub.language,
    status: sub.status,
    score: sub.score,
    passedTestCases: sub.passedTestCases,
    totalTestCases: sub.totalTestCases,
    submittedAt: sub.submittedAt,
  }));

  res.status(200).json({
    success: true,
    stats: {
      rating: user.rating,
      highestRating: user.highestRating ?? user.rating,
      previousRating: user.previousRating ?? user.rating,
      lastRatingDelta: user.lastRatingDelta ?? 0,
      tier: getRatingTier(user.rating),
      totalBattles: user.totalBattles,
      wins: user.wins,
      losses: user.losses,
      draws: user.draws,
      winRate,
      averageCodingScore,
      totalPracticeSubmissions: totalSubmissions,
      solvedProblemsCount: solvedProblemIds.length,
    },
    recentActivity,
  });
});

// @desc    Get comprehensive practice & battle analytics from real MongoDB records
// @route   GET /api/users/analytics
// @access  Private
const getAnalytics = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [user, submissions, scorecards, interviews, battleResults] = await Promise.all([
    User.findById(userId).lean(),
    PracticeSubmission.find({ userId })
      .populate('problemId', 'title slug difficulty topic')
      .sort({ submittedAt: 1 })
      .lean(),
    Scorecard.find({ userId })
      .populate('battleId', 'endedAt problemId')
      .sort({ createdAt: 1 })
      .lean(),
    AIInterview.find({ userId, status: 'completed' }).sort({ completedAt: 1 }).lean(),
    BattleResult.find({ 'participantResults.userId': userId, ratingsApplied: true })
      .sort({ finalizedAt: 1 })
      .lean(),
  ]);

  if (!user) throw new ApiError(404, 'User not found');

  const attemptedSet = new Set(submissions.map((s) => s.problemId?._id?.toString()).filter(Boolean));
  const solvedSet = new Set(
    submissions.filter((s) => s.status === 'Accepted').map((s) => s.problemId?._id?.toString()).filter(Boolean)
  );

  const totalSubmissions = submissions.length;
  const acceptedSubmissions = submissions.filter((s) => s.status === 'Accepted').length;
  const accuracy = totalSubmissions > 0 ? Number(((acceptedSubmissions / totalSubmissions) * 100).toFixed(1)) : 0;

  // Topic-wise & Difficulty-wise performance
  const topicStatsMap = new Map();
  const diffStatsMap = new Map([
    ['Easy', { difficulty: 'Easy', attempted: 0, solved: 0 }],
    ['Medium', { difficulty: 'Medium', attempted: 0, solved: 0 }],
    ['Hard', { difficulty: 'Hard', attempted: 0, solved: 0 }],
  ]);

  const seenPerProblem = new Map();
  for (const s of submissions) {
    if (!s.problemId) continue;
    const pid = s.problemId._id.toString();
    const prev = seenPerProblem.get(pid) || {
      topic: s.problemId.topic,
      difficulty: s.problemId.difficulty,
      solved: false,
    };
    if (s.status === 'Accepted') prev.solved = true;
    seenPerProblem.set(pid, prev);
  }

  for (const info of seenPerProblem.values()) {
    if (info.topic) {
      const t = topicStatsMap.get(info.topic) || { topic: info.topic, attempted: 0, solved: 0 };
      t.attempted += 1;
      if (info.solved) t.solved += 1;
      topicStatsMap.set(info.topic, t);
    }
    if (info.difficulty && diffStatsMap.has(info.difficulty)) {
      const d = diffStatsMap.get(info.difficulty);
      d.attempted += 1;
      if (info.solved) d.solved += 1;
    }
  }

  const avgPracticeScore =
    totalSubmissions > 0
      ? Number((submissions.reduce((acc, s) => acc + (s.score || 0), 0) / totalSubmissions).toFixed(1))
      : null;

  const avgInterviewScore =
    interviews.length > 0
      ? Number(
          (interviews.reduce((acc, iv) => acc + (iv.totalInterviewScore || 0), 0) / interviews.length).toFixed(1)
        )
      : null;

  // Charts data
  const codingTrend = submissions.slice(-15).map((s, idx) => ({
    label: `#${idx + 1}`,
    title: s.problemId?.title || 'Problem',
    score: s.score,
    date: s.submittedAt,
  }));

  const interviewTrend = interviews.slice(-10).map((iv, idx) => ({
    label: `Battle ${idx + 1}`,
    score: iv.totalInterviewScore,
    max: 40,
    date: iv.completedAt,
  }));

  const ratingRecords = await RatingHistory.find({ userId })
    .populate('opponentId', 'username')
    .sort({ recordedAt: 1 })
    .lean();

  const ratingProgression = [{ label: 'Start', rating: 1000, delta: 0 }];
  for (let i = 0; i < ratingRecords.length; i += 1) {
    const r = ratingRecords[i];
    ratingProgression.push({
      label: `B${i + 1}`,
      rating: r.newRating,
      delta: r.delta,
      outcome: r.outcome,
      opponent: r.opponentId?.username || 'Opponent',
      date: r.recordedAt,
    });
  }

  const winRate =
    user.totalBattles > 0 ? Number(((user.wins / user.totalBattles) * 100).toFixed(1)) : 0;

  res.status(200).json({
    success: true,
    summary: {
      totalAttempted: attemptedSet.size,
      totalSolved: solvedSet.size,
      accuracy,
      averageCodingScore: avgPracticeScore,
      averageInterviewScore: avgInterviewScore,
      battleWinRate: winRate,
      rating: user.rating,
      winLossDistribution: {
        wins: user.wins || 0,
        losses: user.losses || 0,
        draws: user.draws || 0,
      },
    },
    topicPerformance: Array.from(topicStatsMap.values()),
    difficultyPerformance: Array.from(diffStatsMap.values()),
    charts: {
      codingTrend,
      interviewTrend,
      ratingProgression,
    },
    recentScorecards: scorecards.slice(-5).reverse(),
  });
});

// @desc    Change user password
// @route   PUT /api/users/password
// @access  Private
const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Current password and new password are required');
  }
  if (newPassword.length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters long');
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user) throw new ApiError(404, 'User not found');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
  });
});

module.exports = {
  getProfile,
  updateProfile,
  getDashboardStats,
  getAnalytics,
  updatePassword,
};

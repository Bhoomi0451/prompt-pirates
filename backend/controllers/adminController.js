const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Problem = require('../models/Problem');
const Battle = require('../models/Battle');
const PracticeSubmission = require('../models/PracticeSubmission');
const BattleSubmission = require('../models/BattleSubmission');
const BattleViolation = require('../models/BattleViolation');
const AIInterview = require('../models/AIInterview');
const BattleResult = require('../models/BattleResult');
const RatingHistory = require('../models/RatingHistory');
const PlatformSettings = require('../models/PlatformSettings');
const AdminAuditLog = require('../models/AdminAuditLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sanitizeUser } = require('./authController');

const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

async function logAdminAction(adminId, action, targetType, targetId = '', details = {}) {
  await AdminAuditLog.create({
    adminId,
    action,
    targetType,
    targetId: String(targetId || ''),
    details,
    timestamp: new Date(),
  });
}

// @desc    Admin login (role === 'admin' required)
// @route   POST /api/admin/login
// @access  Public
const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid admin credentials');
  }
  if (user.role !== 'admin') {
    throw new ApiError(403, 'Access denied: administrator privileges required');
  }
  if (user.status === 'suspended') {
    throw new ApiError(403, 'Administrator account is suspended');
  }

  const token = generateToken(user._id);
  res.status(200).json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

// @desc    Get admin dashboard stats & analytics from real MongoDB data
// @route   GET /api/admin/dashboard
// @access  Admin
const getAdminDashboard = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    activeUsers,
    totalBattles,
    ongoingBattles,
    completedBattles,
    totalQuestions,
    practiceSubCount,
    battleSubCount,
    totalInterviews,
    totalViolations,
    avgEloAgg,
    recentUsers,
    recentBattles,
    topicAgg,
    winLossAgg,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'user', status: 'active' }),
    Battle.countDocuments(),
    Battle.countDocuments({ status: { $in: ['WAITING', 'MATCHED', 'COUNTDOWN', 'ACTIVE', 'SUBMITTED'] } }),
    Battle.countDocuments({ status: 'COMPLETED' }),
    Problem.countDocuments({ isArchived: { $ne: true } }),
    PracticeSubmission.countDocuments(),
    BattleSubmission.countDocuments(),
    AIInterview.countDocuments(),
    BattleViolation.countDocuments(),
    User.aggregate([
      { $match: { role: 'user' } },
      { $group: { _id: null, avgRating: { $avg: '$rating' } } },
    ]),
    User.find({ role: 'user' })
      .select('username email rating status createdAt')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Battle.find({ status: 'COMPLETED' })
      .populate('problemId', 'title difficulty')
      .populate('participants.userId', 'username')
      .sort({ endedAt: -1 })
      .limit(6)
      .lean(),
    PracticeSubmission.aggregate([
      { $lookup: { from: 'problems', localField: 'problemId', foreignField: '_id', as: 'prob' } },
      { $unwind: '$prob' },
      { $group: { _id: '$prob.topic', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    BattleResult.aggregate([
      { $group: { _id: '$resultType', count: { $sum: 1 } } },
    ]),
  ]);

  // User growth by day (last 7 days)
  const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [userGrowthAgg, battleActivityAgg] = await Promise.all([
    User.aggregate([
      { $match: { role: 'user', createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Battle.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      activeUsers,
      totalBattles,
      ongoingBattles,
      completedBattles,
      totalQuestions,
      totalSubmissions: practiceSubCount + battleSubCount,
      totalInterviews,
      recordedViolations: totalViolations,
      averageEloRating: avgEloAgg[0] ? Math.round(avgEloAgg[0].avgRating) : 1000,
    },
    charts: {
      userGrowth: userGrowthAgg.map((d) => ({ date: d._id, count: d.count })),
      battleActivity: battleActivityAgg.map((d) => ({ date: d._id, count: d.count })),
      popularTopics: topicAgg.map((t) => ({ topic: t._id, count: t.count })),
      battleOutcomes: winLossAgg.map((w) => ({ type: w._id, count: w.count })),
    },
    recentUsers,
    recentBattles,
  });
});

// @desc    List users with search and filters
// @route   GET /api/admin/users
// @access  Admin
const getAdminUsers = asyncHandler(async (req, res) => {
  const { search, status, minRating, maxRating } = req.query;
  const query = { role: 'user' };

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { username: { $regex: escaped, $options: 'i' } },
      { email: { $regex: escaped, $options: 'i' } },
    ];
  }
  if (status && ['active', 'suspended'].includes(status)) {
    query.status = status;
  }
  if (minRating || maxRating) {
    query.rating = {};
    if (minRating) query.rating.$gte = Number(minRating);
    if (maxRating) query.rating.$lte = Number(maxRating);
  }

  const users = await User.find(query)
    .select('-password')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.status(200).json({ success: true, count: users.length, users });
});

// @desc    Inspect individual user details
// @route   GET /api/admin/users/:id
// @access  Admin
const getAdminUserDetail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password').lean();
  if (!user) throw new ApiError(404, 'User not found');

  const [battles, practiceSubs, interviews, ratingHistory] = await Promise.all([
    Battle.find({ 'participants.userId': user._id })
      .populate('problemId', 'title difficulty')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    PracticeSubmission.find({ userId: user._id })
      .populate('problemId', 'title difficulty')
      .sort({ submittedAt: -1 })
      .limit(20)
      .lean(),
    AIInterview.find({ userId: user._id })
      .populate('problemId', 'title')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    RatingHistory.find({ userId: user._id }).sort({ recordedAt: -1 }).limit(20).lean(),
  ]);

  res.status(200).json({
    success: true,
    user,
    battles,
    practiceSubmissions: practiceSubs,
    interviews,
    ratingHistory,
  });
});

// @desc    Suspend or reactivate user account
// @route   PATCH /api/admin/users/:id/status
// @access  Admin
const updateUserStatus = asyncHandler(async (req, res) => {
  const { status, reason = '' } = req.body;
  if (!['active', 'suspended'].includes(status)) {
    throw new ApiError(400, 'Status must be active or suspended');
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') {
    throw new ApiError(400, 'Cannot suspend an administrator account');
  }

  user.status = status;
  await user.save();

  await logAdminAction(req.user._id, `USER_${status.toUpperCase()}`, 'user', user._id, {
    username: user.username,
    reason,
  });

  res.status(200).json({
    success: true,
    message: `User ${user.username} is now ${status}`,
    user: sanitizeUser(user),
  });
});

// @desc    List all questions (including unpublished & hidden test cases)
// @route   GET /api/admin/questions
// @access  Admin
const getAdminQuestions = asyncHandler(async (req, res) => {
  const questions = await Problem.find({ isArchived: { $ne: true } })
    .select('+hiddenTestCases')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, count: questions.length, questions });
});

// @desc    Create question (Admin)
// @route   POST /api/admin/questions
// @access  Admin
const createAdminQuestion = asyncHandler(async (req, res) => {
  const { title, description, difficulty, topic, functionName } = req.body;
  if (!title || !description || !difficulty || !topic || !functionName) {
    throw new ApiError(400, 'Title, description, difficulty, topic, and functionName are required');
  }

  const slug =
    req.body.slug ||
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const question = await Problem.create({ ...req.body, slug });
  await logAdminAction(req.user._id, 'CREATE_QUESTION', 'question', question._id, { title: question.title });

  res.status(201).json({ success: true, question });
});

// @desc    Update question (Admin)
// @route   PUT /api/admin/questions/:id
// @access  Admin
const updateAdminQuestion = asyncHandler(async (req, res) => {
  const question = await Problem.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).select('+hiddenTestCases');

  if (!question) throw new ApiError(404, 'Question not found');
  await logAdminAction(req.user._id, 'UPDATE_QUESTION', 'question', question._id, { title: question.title });

  res.status(200).json({ success: true, question });
});

// @desc    Publish or unpublish question
// @route   PATCH /api/admin/questions/:id/publish
// @access  Admin
const togglePublishQuestion = asyncHandler(async (req, res) => {
  const question = await Problem.findById(req.params.id);
  if (!question) throw new ApiError(404, 'Question not found');

  question.isPublished = typeof req.body.isPublished === 'boolean' ? req.body.isPublished : !question.isPublished;
  await question.save();

  await logAdminAction(
    req.user._id,
    question.isPublished ? 'PUBLISH_QUESTION' : 'UNPUBLISH_QUESTION',
    'question',
    question._id,
    { title: question.title }
  );

  res.status(200).json({ success: true, question });
});

// @desc    Archive or delete question
// @route   DELETE /api/admin/questions/:id
// @access  Admin
const deleteAdminQuestion = asyncHandler(async (req, res) => {
  const question = await Problem.findById(req.params.id);
  if (!question) throw new ApiError(404, 'Question not found');

  if (req.query.hard === 'true') {
    await question.deleteOne();
  } else {
    question.isArchived = true;
    question.isPublished = false;
    await question.save();
  }

  await logAdminAction(
    req.user._id,
    req.query.hard === 'true' ? 'DELETE_QUESTION' : 'ARCHIVE_QUESTION',
    'question',
    question._id,
    { title: question.title }
  );

  res.status(200).json({ success: true, message: 'Question removed/archived' });
});

// @desc    Battle monitoring list
// @route   GET /api/admin/battles
// @access  Admin
const getAdminBattles = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const query = status ? { status } : {};

  const battles = await Battle.find(query)
    .populate('problemId', 'title difficulty topic')
    .populate('participants.userId', 'username rating')
    .populate('winnerId', 'username')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.status(200).json({ success: true, count: battles.length, battles });
});

// @desc    Submission management (Practice + Battle)
// @route   GET /api/admin/submissions
// @access  Admin
const getAdminSubmissions = asyncHandler(async (req, res) => {
  const [practice, battle] = await Promise.all([
    PracticeSubmission.find()
      .populate('userId', 'username')
      .populate('problemId', 'title difficulty')
      .sort({ submittedAt: -1 })
      .limit(50)
      .lean(),
    BattleSubmission.find()
      .populate('userId', 'username')
      .populate('battleId', 'problemId status')
      .sort({ submittedAt: -1 })
      .limit(50)
      .lean(),
  ]);

  res.status(200).json({ success: true, practiceSubmissions: practice, battleSubmissions: battle });
});

// @desc    Cheating & violation reports
// @route   GET /api/admin/violations
// @access  Admin
const getAdminViolations = asyncHandler(async (req, res) => {
  const violations = await BattleViolation.find()
    .populate('userId', 'username email status')
    .populate('battleId', 'status terminationReason endedAt')
    .populate('reviewedBy', 'username')
    .sort({ timestamp: -1 })
    .limit(100)
    .lean();

  res.status(200).json({ success: true, count: violations.length, violations });
});

// @desc    Review / resolve a violation report
// @route   PATCH /api/admin/violations/:id
// @access  Admin
const reviewViolation = asyncHandler(async (req, res) => {
  const { reviewStatus, reviewNotes = '' } = req.body;
  if (!['reviewed', 'dismissed', 'confirmed'].includes(reviewStatus)) {
    throw new ApiError(400, 'Invalid reviewStatus');
  }

  const violation = await BattleViolation.findById(req.params.id);
  if (!violation) throw new ApiError(404, 'Violation not found');

  violation.reviewStatus = reviewStatus;
  violation.reviewNotes = String(reviewNotes).slice(0, 300);
  violation.reviewedBy = req.user._id;
  violation.reviewedAt = new Date();
  await violation.save();

  await logAdminAction(req.user._id, `VIOLATION_${reviewStatus.toUpperCase()}`, 'violation', violation._id, {
    battleId: violation.battleId,
    reviewNotes,
  });

  res.status(200).json({ success: true, violation });
});

// @desc    AI interview reports for admin inspection
// @route   GET /api/admin/interviews
// @access  Admin
const getAdminInterviews = asyncHandler(async (req, res) => {
  const interviews = await AIInterview.find()
    .populate('userId', 'username email')
    .populate('problemId', 'title difficulty')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.status(200).json({ success: true, count: interviews.length, interviews });
});

// @desc    Get admin audit logs
// @route   GET /api/admin/audit-logs
// @access  Admin
const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AdminAuditLog.find()
    .populate('adminId', 'username email')
    .sort({ timestamp: -1 })
    .limit(100)
    .lean();

  res.status(200).json({ success: true, logs });
});

// @desc    Get platform settings
// @route   GET /api/admin/settings
// @access  Admin
const getPlatformSettings = asyncHandler(async (req, res) => {
  const settings = await PlatformSettings.getGlobal();
  res.status(200).json({ success: true, settings });
});

// @desc    Update platform settings
// @route   PUT /api/admin/settings
// @access  Admin
const updatePlatformSettings = asyncHandler(async (req, res) => {
  const settings = await PlatformSettings.getGlobal();
  const allowedFields = [
    'defaultBattleDuration',
    'maxTabViolations',
    'codingScoreWeight',
    'interviewScoreWeight',
    'eloKFactor',
    'eloForfeitPolicy',
    'supportedLanguages',
    'difficultySettings',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      settings[field] = req.body[field];
    }
  }
  await settings.save();

  await logAdminAction(req.user._id, 'UPDATE_SETTINGS', 'settings', settings._id, req.body);

  res.status(200).json({ success: true, settings });
});

module.exports = {
  adminLogin,
  getAdminDashboard,
  getAdminUsers,
  getAdminUserDetail,
  updateUserStatus,
  getAdminQuestions,
  createAdminQuestion,
  updateAdminQuestion,
  togglePublishQuestion,
  deleteAdminQuestion,
  getAdminBattles,
  getAdminSubmissions,
  getAdminViolations,
  reviewViolation,
  getAdminInterviews,
  getAuditLogs,
  getPlatformSettings,
  updatePlatformSettings,
};

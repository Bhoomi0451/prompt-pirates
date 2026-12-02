const CodeReview = require('../models/CodeReview');
const PracticeSubmission = require('../models/PracticeSubmission');
const BattleSubmission = require('../models/BattleSubmission');
const Problem = require('../models/Problem');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateAICodeReview } = require('../services/codeReviewService');

// @desc    Generate AI code review for a submission or submitted editor code
// @route   POST /api/code-reviews
// @access  Private
const createCodeReview = asyncHandler(async (req, res) => {
  const { practiceSubmissionId, battleSubmissionId, problemId, sourceCode, language, passedTestCases, totalTestCases, executionStatus } = req.body;

  let problem = null;
  let code = sourceCode;
  let lang = language;
  let passed = Number(passedTestCases) || 0;
  let total = Number(totalTestCases) || 0;
  let status = executionStatus || 'Submitted';

  if (practiceSubmissionId) {
    const sub = await PracticeSubmission.findOne({ _id: practiceSubmissionId, userId: req.user._id });
    if (!sub) throw new ApiError(404, 'Practice submission not found');
    problem = await Problem.findById(sub.problemId);
    code = sub.sourceCode;
    lang = sub.language;
    passed = sub.passedTestCases;
    total = sub.totalTestCases;
    status = sub.status;
  } else if (battleSubmissionId) {
    const sub = await BattleSubmission.findOne({ _id: battleSubmissionId, userId: req.user._id });
    if (!sub) throw new ApiError(404, 'Battle submission not found');
    const Battle = require('../models/Battle');
    const b = await Battle.findById(sub.battleId);
    problem = await Problem.findById(b.problemId);
    code = sub.sourceCode;
    lang = sub.language;
    passed = sub.passedTestCases;
    total = sub.totalTestCases;
    status = sub.submissionStatus;
  } else if (problemId && code && lang) {
    problem = await Problem.findById(problemId);
  } else {
    throw new ApiError(400, 'Provide practiceSubmissionId, battleSubmissionId, or problemId + sourceCode + language');
  }

  if (!problem) throw new ApiError(404, 'Problem not found');

  const review = await generateAICodeReview({
    userId: req.user._id,
    problem,
    sourceCode: code,
    language: lang,
    passedTestCases: passed,
    totalTestCases: total,
    executionStatus: status,
    practiceSubmissionId: practiceSubmissionId || null,
    battleSubmissionId: battleSubmissionId || null,
  });

  const populated = await CodeReview.findById(review._id).populate('problemId', 'title slug difficulty topic');
  res.status(201).json({ success: true, review: populated });
});

// @desc    Get user's code review history
// @route   GET /api/code-reviews
// @access  Private
const getMyCodeReviews = asyncHandler(async (req, res) => {
  const reviews = await CodeReview.find({ userId: req.user._id })
    .populate('problemId', 'title slug difficulty topic')
    .sort({ createdAt: -1 })
    .limit(50);

  res.status(200).json({ success: true, count: reviews.length, reviews });
});

// @desc    Get single code review (owner-only)
// @route   GET /api/code-reviews/:id
// @access  Private
const getCodeReviewById = asyncHandler(async (req, res) => {
  const review = await CodeReview.findOne({ _id: req.params.id, userId: req.user._id }).populate(
    'problemId',
    'title slug difficulty topic'
  );
  if (!review) throw new ApiError(404, 'Code review not found');
  res.status(200).json({ success: true, review });
});

// @desc    Re-run AI code review on an existing review's submission
// @route   POST /api/code-reviews/:id/rerun
// @access  Private
const rerunCodeReview = asyncHandler(async (req, res) => {
  const prev = await CodeReview.findOne({ _id: req.params.id, userId: req.user._id });
  if (!prev) throw new ApiError(404, 'Code review not found');

  const problem = await Problem.findById(prev.problemId);
  if (!problem) throw new ApiError(404, 'Problem not found');

  let passed = 0;
  let total = 0;
  let status = 'Re-evaluated';
  if (prev.practiceSubmissionId) {
    const sub = await PracticeSubmission.findById(prev.practiceSubmissionId);
    if (sub) {
      passed = sub.passedTestCases;
      total = sub.totalTestCases;
      status = sub.status;
    }
  } else if (prev.battleSubmissionId) {
    const sub = await BattleSubmission.findById(prev.battleSubmissionId);
    if (sub) {
      passed = sub.passedTestCases;
      total = sub.totalTestCases;
      status = sub.submissionStatus;
    }
  }

  const review = await generateAICodeReview({
    userId: req.user._id,
    problem,
    sourceCode: prev.sourceCode,
    language: prev.language,
    passedTestCases: passed,
    totalTestCases: total,
    executionStatus: status,
    practiceSubmissionId: prev.practiceSubmissionId,
    battleSubmissionId: prev.battleSubmissionId,
  });

  const populated = await CodeReview.findById(review._id).populate('problemId', 'title slug difficulty topic');
  res.status(201).json({ success: true, review: populated });
});

module.exports = {
  createCodeReview,
  getMyCodeReviews,
  getCodeReviewById,
  rerunCodeReview,
};

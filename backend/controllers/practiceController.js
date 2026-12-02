const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const PracticeSubmission = require('../models/PracticeSubmission');
const { executeBattleCode } = require('../services/executionService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const SUPPORTED_LANGUAGES = ['javascript', 'python', 'cpp', 'java'];

// @desc    Run code against visible test cases only (no DB persistence)
// @route   POST /api/practice/run
// @access  Private
const runCode = asyncHandler(async (req, res) => {
  const { problemId, language, sourceCode } = req.body;

  if (!problemId || !language || !sourceCode) {
    throw new ApiError(400, 'problemId, language, and sourceCode are required');
  }

  if (!SUPPORTED_LANGUAGES.includes(language)) {
    throw new ApiError(400, `Unsupported language. Must be one of: ${SUPPORTED_LANGUAGES.join(', ')}`);
  }

  const filter = mongoose.Types.ObjectId.isValid(problemId)
    ? { _id: problemId }
    : { slug: problemId };

  const problem = await Problem.findOne(filter);
  if (!problem) {
    throw new ApiError(404, 'Problem not found');
  }

  const evaluation = await executeBattleCode({
    language,
    sourceCode,
    problem,
    includeHidden: false,
  });

  res.status(200).json({
    success: true,
    result: evaluation,
  });
});

// @desc    Submit code against all visible + hidden test cases and save to DB
// @route   POST /api/practice/submit
// @access  Private
const submitCode = asyncHandler(async (req, res) => {
  const { problemId, language, sourceCode } = req.body;

  if (!problemId || !language || !sourceCode) {
    throw new ApiError(400, 'problemId, language, and sourceCode are required');
  }

  if (!SUPPORTED_LANGUAGES.includes(language)) {
    throw new ApiError(400, `Unsupported language. Must be one of: ${SUPPORTED_LANGUAGES.join(', ')}`);
  }

  const filter = mongoose.Types.ObjectId.isValid(problemId)
    ? { _id: problemId }
    : { slug: problemId };

  const problem = await Problem.findOne(filter).select('+hiddenTestCases');
  if (!problem) {
    throw new ApiError(404, 'Problem not found');
  }

  const evaluation = await executeBattleCode({
    language,
    sourceCode,
    problem,
    includeHidden: true,
  });

  const score =
    evaluation.totalTestCases > 0
      ? Math.round((evaluation.passedTestCases / evaluation.totalTestCases) * 100)
      : 0;

  const submission = await PracticeSubmission.create({
    userId: req.user._id,
    problemId: problem._id,
    language,
    sourceCode,
    testCaseResults: evaluation.testCaseResults,
    passedTestCases: evaluation.passedTestCases,
    totalTestCases: evaluation.totalTestCases,
    executionTime: evaluation.executionTime,
    memoryUsed: evaluation.memoryUsed,
    status: evaluation.status,
    score,
    submittedAt: new Date(),
  });

  // Update problem submission statistics atomically
  await Problem.findByIdAndUpdate(problem._id, {
    $inc: {
      totalSubmissions: 1,
      acceptedSubmissions: evaluation.status === 'Accepted' ? 1 : 0,
    },
  });

  res.status(201).json({
    success: true,
    submission,
  });
});

// @desc    Get practice submission history for current user
// @route   GET /api/practice/history
// @access  Private
const getPracticeHistory = asyncHandler(async (req, res) => {
  const { problemId, limit = 30 } = req.query;

  const query = { userId: req.user._id };
  if (problemId && mongoose.Types.ObjectId.isValid(problemId)) {
    query.problemId = problemId;
  }

  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));

  const submissions = await PracticeSubmission.find(query)
    .populate('problemId', 'title slug difficulty topic')
    .sort({ submittedAt: -1 })
    .limit(limitNum);

  res.status(200).json({
    success: true,
    count: submissions.length,
    submissions,
  });
});

module.exports = {
  runCode,
  submitCode,
  getPracticeHistory,
};

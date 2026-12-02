const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const PracticeSubmission = require('../models/PracticeSubmission');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get all problems with search, difficulty, topic filters and pagination
// @route   GET /api/problems
// @access  Public (optionalAuth enriches with solved status)
const getProblems = asyncHandler(async (req, res) => {
  const { search, difficulty, topic, page = 1, limit = 50 } = req.query;

  const query = {
    isPublished: { $ne: false },
    isArchived: { $ne: true },
  };

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { tags: { $regex: escaped, $options: 'i' } },
    ];
  }

  if (difficulty && ['Easy', 'Medium', 'Hard'].includes(difficulty)) {
    query.difficulty = difficulty;
  }

  if (topic && Problem.TOPICS.includes(topic)) {
    query.topic = topic;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [problems, total] = await Promise.all([
    Problem.find(query)
      .select('-hiddenTestCases -starterCode')
      .sort({ difficulty: 1, title: 1 })
      .skip(skip)
      .limit(limitNum),
    Problem.countDocuments(query),
  ]);

  let solvedSet = new Set();
  if (req.user) {
    const solvedIds = await PracticeSubmission.distinct('problemId', {
      userId: req.user._id,
      status: 'Accepted',
    });
    solvedSet = new Set(solvedIds.map((id) => id.toString()));
  }

  const formatted = problems.map((p) => {
    const obj = p.toJSON();
    obj.isSolved = solvedSet.has(p._id.toString());
    return obj;
  });

  res.status(200).json({
    success: true,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    topics: Problem.TOPICS,
    problems: formatted,
  });
});

// @desc    Get single problem by ID or slug
// @route   GET /api/problems/:id
// @access  Public
const getProblemById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const filter = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };
  const problem = await Problem.findOne(filter).select('-hiddenTestCases');

  if (!problem) {
    throw new ApiError(404, 'Problem not found');
  }

  const obj = problem.toJSON();
  if (req.user) {
    const accepted = await PracticeSubmission.exists({
      userId: req.user._id,
      problemId: problem._id,
      status: 'Accepted',
    });
    obj.isSolved = Boolean(accepted);
  }

  res.status(200).json({
    success: true,
    problem: obj,
  });
});

// @desc    Create a new problem (Admin-ready architecture)
// @route   POST /api/problems
// @access  Private/Admin
const createProblem = asyncHandler(async (req, res) => {
  const {
    title,
    slug,
    description,
    difficulty,
    topic,
    constraints,
    examples,
    visibleTestCases,
    hiddenTestCases,
    supportedLanguages,
    functionName,
    starterCode,
    timeLimit,
    memoryLimit,
    tags,
  } = req.body;

  if (!title || !description || !difficulty || !topic || !functionName) {
    throw new ApiError(400, 'Title, description, difficulty, topic, and functionName are required');
  }

  const computedSlug =
    slug ||
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const problem = await Problem.create({
    title,
    slug: computedSlug,
    description,
    difficulty,
    topic,
    constraints,
    examples,
    visibleTestCases,
    hiddenTestCases,
    supportedLanguages,
    functionName,
    starterCode,
    timeLimit,
    memoryLimit,
    tags,
  });

  res.status(201).json({
    success: true,
    message: 'Problem created successfully',
    problem,
  });
});

// @desc    Update an existing problem (Admin-ready architecture)
// @route   PUT /api/problems/:id
// @access  Private/Admin
const updateProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!problem) {
    throw new ApiError(404, 'Problem not found');
  }

  res.status(200).json({
    success: true,
    message: 'Problem updated successfully',
    problem,
  });
});

// @desc    Delete a problem (Admin-ready architecture)
// @route   DELETE /api/problems/:id
// @access  Private/Admin
const deleteProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.findByIdAndDelete(req.params.id);
  if (!problem) {
    throw new ApiError(404, 'Problem not found');
  }

  res.status(200).json({
    success: true,
    message: 'Problem deleted successfully',
  });
});

// @desc    Get full problem including hidden test cases (Admin only)
// @route   GET /api/problems/:id/admin
// @access  Private/Admin
const getProblemAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const filter = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };
  const problem = await Problem.findOne(filter).select('+hiddenTestCases');
  if (!problem) throw new ApiError(404, 'Problem not found');
  res.status(200).json({ success: true, problem });
});

module.exports = {
  getProblems,
  getProblemById,
  getProblemAdmin,
  createProblem,
  updateProblem,
  deleteProblem,
};

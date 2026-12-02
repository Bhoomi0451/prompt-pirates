const SkillRecommendation = require('../models/SkillRecommendation');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { computeSkillAnalysis, generateOrRefreshRoadmap } = require('../services/skillAnalysisService');

// @desc    Get user's full personal skill analysis and learning roadmap
// @route   GET /api/skills/analysis
// @access  Private
const getSkillAnalysis = asyncHandler(async (req, res) => {
  const analysis = await computeSkillAnalysis(req.user._id);
  let roadmap = await SkillRecommendation.find({ userId: req.user._id })
    .populate('recommendedProblemIds', 'title slug difficulty topic')
    .sort({ completed: 1, createdAt: -1 });

  if (roadmap.length === 0) {
    roadmap = await generateOrRefreshRoadmap(req.user._id, { useAI: false });
  }

  res.status(200).json({
    success: true,
    analysis,
    roadmap,
  });
});

// @desc    Refresh personalized recommendations (with optional AI enrichment)
// @route   POST /api/skills/roadmap/refresh
// @access  Private
const refreshRoadmap = asyncHandler(async (req, res) => {
  const useAI = req.body?.useAI !== false;
  const roadmap = await generateOrRefreshRoadmap(req.user._id, { useAI });
  res.status(200).json({ success: true, roadmap });
});

// @desc    Toggle completion state of a roadmap recommendation
// @route   PATCH /api/skills/roadmap/:id
// @access  Private
const toggleRecommendation = asyncHandler(async (req, res) => {
  const rec = await SkillRecommendation.findOne({ _id: req.params.id, userId: req.user._id });
  if (!rec) throw new ApiError(404, 'Recommendation not found');

  rec.completed = typeof req.body.completed === 'boolean' ? req.body.completed : !rec.completed;
  rec.completedAt = rec.completed ? new Date() : null;
  await rec.save();

  res.status(200).json({ success: true, recommendation: rec });
});

module.exports = {
  getSkillAnalysis,
  refreshRoadmap,
  toggleRecommendation,
};

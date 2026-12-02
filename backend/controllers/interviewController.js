const Battle = require('../models/Battle');
const BattleSubmission = require('../models/BattleSubmission');
const AIInterview = require('../models/AIInterview');
const CodeAnalysis = require('../models/CodeAnalysis');
const Problem = require('../models/Problem');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  startOrResumeInterview,
  evaluateSingleAnswer,
  computeInterviewBreakdown,
} = require('../services/aiInterviewService');
const { computeOrFinalizeBattleResult } = require('../services/finalScoringService');

async function loadBattleAndAssertParticipant(battleId, userId) {
  const battle = await Battle.findById(battleId);
  if (!battle) throw new ApiError(404, 'Battle not found');

  const participant = battle.participants.find(
    (p) => p.userId.toString() === userId.toString()
  );
  if (!participant) {
    throw new ApiError(403, 'Forbidden: you are not a participant in this battle');
  }
  if (battle.status !== 'COMPLETED') {
    throw new ApiError(400, 'AI Interview starts after the coding battle completes');
  }
  return { battle, participant };
}

// @desc    Start or resume personalized AI technical interview for a completed battle
// @route   POST /api/interviews/battle/:battleId/start
// @access  Private
const startInterview = asyncHandler(async (req, res) => {
  const { battle, participant } = await loadBattleAndAssertParticipant(req.params.battleId, req.user._id);
  if (participant.forfeited) {
    throw new ApiError(403, 'Battle was forfeited due to violations; interview is not available.');
  }

  const [problem, submission] = await Promise.all([
    Problem.findById(battle.problemId),
    BattleSubmission.findOne({ battleId: battle._id, userId: req.user._id }),
  ]);

  if (!problem) throw new ApiError(404, 'Problem not found');

  const { interview, analysis } = await startOrResumeInterview({
    battle,
    userId: req.user._id,
    problem,
    submission,
  });

  res.status(200).json({
    success: true,
    interview,
    analysis,
  });
});

// @desc    Get participant's AI interview & code analysis
// @route   GET /api/interviews/battle/:battleId
// @access  Private
const getInterview = asyncHandler(async (req, res) => {
  await loadBattleAndAssertParticipant(req.params.battleId, req.user._id);

  const [interview, analysis] = await Promise.all([
    AIInterview.findOne({ battleId: req.params.battleId, userId: req.user._id }),
    CodeAnalysis.findOne({ battleId: req.params.battleId, userId: req.user._id }),
  ]);

  res.status(200).json({
    success: true,
    interview,
    analysis,
  });
});

// @desc    Submit an answer for a question (preserves answer first, evaluates via LLM)
// @route   POST /api/interviews/battle/:battleId/answer
// @access  Private
const submitAnswer = asyncHandler(async (req, res) => {
  const { questionId, answerText, inputMode = 'typed', timeSpentSeconds = 0 } = req.body;

  if (!questionId || !answerText || !String(answerText).trim()) {
    throw new ApiError(400, 'questionId and non-empty answerText are required');
  }

  const { battle } = await loadBattleAndAssertParticipant(req.params.battleId, req.user._id);
  const interview = await AIInterview.findOne({ battleId: battle._id, userId: req.user._id });

  if (!interview) throw new ApiError(404, 'Interview not initialized');
  if (interview.status === 'completed') {
    throw new ApiError(409, 'Interview has already been completed');
  }

  const question = interview.generatedQuestions.find((q) => q.questionId === questionId);
  if (!question) throw new ApiError(404, 'Question not found in this interview');

  const alreadySubmitted = interview.submittedAnswers.some((a) => a.questionId === questionId);
  if (alreadySubmitted) {
    throw new ApiError(409, 'Answer for this question was already submitted');
  }

  // Preserve submitted answer in MongoDB BEFORE calling AI provider
  interview.submittedAnswers.push({
    questionId,
    answerText: String(answerText).trim(),
    inputMode: inputMode === 'voice' ? 'voice' : 'typed',
    timeSpentSeconds: Math.max(0, Number(timeSpentSeconds) || 0),
    submittedAt: new Date(),
  });
  await interview.save();

  const problem = await Problem.findById(battle.problemId);

  try {
    const evaluation = await evaluateSingleAnswer({
      interview,
      question,
      answerText: String(answerText).trim(),
      problem,
    });

    interview.individualEvaluations.push(evaluation);
    interview.status = 'in_progress';
    interview.lastError = '';
    await interview.save();

    res.status(200).json({
      success: true,
      evaluation,
      interview,
    });
  } catch (err) {
    interview.status = 'awaiting_ai_retry';
    interview.lastError = err.message;
    await interview.save();
    throw err;
  }
});

// @desc    Retry AI evaluation for preserved answers if AI service was unavailable
// @route   POST /api/interviews/battle/:battleId/retry
// @access  Private
const retryEvaluation = asyncHandler(async (req, res) => {
  const { battle } = await loadBattleAndAssertParticipant(req.params.battleId, req.user._id);
  const interview = await AIInterview.findOne({ battleId: battle._id, userId: req.user._id });
  if (!interview) throw new ApiError(404, 'Interview not found');

  const problem = await Problem.findById(battle.problemId);
  const evaluatedSet = new Set(interview.individualEvaluations.map((e) => e.questionId));

  for (const ans of interview.submittedAnswers) {
    if (evaluatedSet.has(ans.questionId)) continue;
    const question = interview.generatedQuestions.find((q) => q.questionId === ans.questionId);
    if (!question) continue;

    try {
      const evaluation = await evaluateSingleAnswer({
        interview,
        question,
        answerText: ans.answerText,
        problem,
      });
      interview.individualEvaluations.push(evaluation);
    } catch (err) {
      interview.status = 'awaiting_ai_retry';
      interview.lastError = err.message;
      await interview.save();
      throw err;
    }
  }

  interview.status = 'in_progress';
  interview.lastError = '';
  await interview.save();

  res.status(200).json({
    success: true,
    interview,
  });
});

// @desc    Complete AI interview & trigger final battle scoring if ready
// @route   POST /api/interviews/battle/:battleId/complete
// @access  Private
const completeInterview = asyncHandler(async (req, res) => {
  const { battle } = await loadBattleAndAssertParticipant(req.params.battleId, req.user._id);
  const interview = await AIInterview.findOne({ battleId: battle._id, userId: req.user._id });
  if (!interview) throw new ApiError(404, 'Interview not found');

  if (interview.status === 'completed') {
    const battleResult = await computeOrFinalizeBattleResult(battle._id);
    return res.status(200).json({
      success: true,
      interview,
      battleResult,
    });
  }

  if (interview.submittedAnswers.length === 0) {
    throw new ApiError(400, 'Please submit at least one interview answer before completing');
  }

  if (interview.individualEvaluations.length < interview.submittedAnswers.length) {
    throw new ApiError(
      409,
      'Some submitted answers have not been evaluated by AI yet. Please retry evaluation first.'
    );
  }

  const { categoryScores, totalInterviewScore, overallScore } = computeInterviewBreakdown(interview);
  interview.categoryScores = categoryScores;
  interview.totalInterviewScore = totalInterviewScore;
  interview.overallScore = overallScore;
  interview.status = 'completed';
  interview.completedAt = new Date();
  await interview.save();

  const battleResult = await computeOrFinalizeBattleResult(battle._id);

  res.status(200).json({
    success: true,
    interview,
    battleResult,
  });
});

module.exports = {
  startInterview,
  getInterview,
  submitAnswer,
  retryEvaluation,
  completeInterview,
};

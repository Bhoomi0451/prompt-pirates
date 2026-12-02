const Battle = require('../models/Battle');
const BattleSubmission = require('../models/BattleSubmission');
const BattleViolation = require('../models/BattleViolation');
const AIInterview = require('../models/AIInterview');
const CodeAnalysis = require('../models/CodeAnalysis');
const BattleResult = require('../models/BattleResult');
const Scorecard = require('../models/Scorecard');
const { getScoringConfig } = require('../config/scoringConfig');
const { buildStaticAnalysis } = require('./codeAnalysisService');
const { applyBattleEloUpdates } = require('./eloService');

function computeCodingBreakdown(submission, analysis, cfg) {
  if (!submission || submission.totalTestCases === 0) {
    return {
      codingScore: 0,
      codingBreakdown: { correctness: 0, timeEfficiency: 0, spaceEfficiency: 0, codeQuality: 0 },
    };
  }

  const ratio = submission.passedTestCases / submission.totalTestCases;
  const correctness = Number((ratio * cfg.coding.correctness).toFixed(2));

  // If 0 test cases passed, cap total coding score so it cannot be high
  if (submission.passedTestCases === 0) {
    const quality = submission.submissionStatus === 'Compilation Error' ? 1 : 3;
    return {
      codingScore: quality,
      codingBreakdown: {
        correctness: 0,
        timeEfficiency: 0,
        spaceEfficiency: 0,
        codeQuality: quality,
      },
    };
  }

  const timePenalty = Math.min(1, (submission.executionTime || 0) / 1000);
  const isQuadratic = /n\^2|n\^3/.test(analysis?.estimatedTimeComplexity || '');
  const timeEfficiencyRaw = cfg.coding.timeEfficiency * (isQuadratic ? 0.65 : 1) * (1 - timePenalty * 0.3);
  const timeEfficiency = Number((timeEfficiencyRaw * (0.4 + 0.6 * ratio)).toFixed(2));

  const memPenalty = Math.min(1, (submission.memoryUsed || 0) / 128);
  const spaceEfficiency = Number(
    (cfg.coding.spaceEfficiency * (1 - memPenalty * 0.3) * (0.4 + 0.6 * ratio)).toFixed(2)
  );

  const lineCount = (submission.sourceCode || '').split('\n').filter((l) => l.trim()).length;
  const qualityFactor = lineCount >= 3 && lineCount <= 90 ? 0.9 : 0.7;
  const codeQuality = Number(
    (cfg.coding.codeQuality * qualityFactor * (submission.submissionStatus === 'Accepted' ? 1 : 0.7)).toFixed(2)
  );

  const codingScore = Number((correctness + timeEfficiency + spaceEfficiency + codeQuality).toFixed(2));
  return {
    codingScore,
    codingBreakdown: { correctness, timeEfficiency, spaceEfficiency, codeQuality },
  };
}

async function computeOrFinalizeBattleResult(battleId, { forceFinalize = false } = {}) {
  const battle = await Battle.findById(battleId).populate('problemId');
  if (!battle) return null;

  const existingResult = await BattleResult.findOne({ battleId: battle._id });
  if (existingResult && existingResult.resultType !== 'pending_interviews') {
    return existingResult;
  }

  const cfg = getScoringConfig();
  const [submissions, interviews, analyses, violations] = await Promise.all([
    BattleSubmission.find({ battleId: battle._id }),
    AIInterview.find({ battleId: battle._id }),
    CodeAnalysis.find({ battleId: battle._id }),
    BattleViolation.find({ battleId: battle._id }),
  ]);

  const subMap = new Map(submissions.map((s) => [s.userId.toString(), s]));
  const intMap = new Map(interviews.map((i) => [i.userId.toString(), i]));
  const anaMap = new Map(analyses.map((a) => [a.userId.toString(), a]));

  const isForfeitBattle =
    battle.terminationReason === 'forfeit_violation' ||
    battle.participants.some((p) => p.forfeited);

  const bothInterviewsDone =
    battle.participants.length === 2 &&
    battle.participants.every((p) => {
      const uid = p.userId.toString();
      const iv = intMap.get(uid);
      return p.forfeited || (iv && iv.status === 'completed');
    });

  const canFinalize = isForfeitBattle || bothInterviewsDone || forceFinalize;

  const participantResults = [];
  const totalScores = {};

  for (const p of battle.participants) {
    const uid = p.userId.toString();
    const sub = subMap.get(uid);
    const iv = intMap.get(uid);
    let ana = anaMap.get(uid);
    if (!ana && sub) {
      ana = buildStaticAnalysis({ sourceCode: sub.sourceCode, problem: battle.problemId, submission: sub });
    }
    const vCount = violations.filter((v) => v.userId.toString() === uid).length;

    const { codingScore, codingBreakdown } = p.forfeited
      ? { codingScore: 0, codingBreakdown: { correctness: 0, timeEfficiency: 0, spaceEfficiency: 0, codeQuality: 0 } }
      : computeCodingBreakdown(sub, ana, cfg);

    // Missing or incomplete interviews receive 0 interview points
    const interviewCompleted = !p.forfeited && iv && iv.status === 'completed';
    const interviewScore = interviewCompleted ? Number((iv.totalInterviewScore || 0).toFixed(2)) : 0;
    const interviewBreakdown = interviewCompleted
      ? iv.categoryScores
      : {
          algorithmUnderstanding: 0,
          dataStructureUnderstanding: 0,
          complexityUnderstanding: 0,
          edgeCasesReasoning: 0,
          explanationClarity: 0,
        };

    const totalScore = p.forfeited ? 0 : Number((codingScore + interviewScore).toFixed(2));
    totalScores[uid] = totalScore;

    participantResults.push({
      userId: p.userId,
      codingScore,
      codingBreakdown,
      interviewScore,
      interviewBreakdown,
      totalScore,
      passedTestCases: sub?.passedTestCases || 0,
      totalTestCases: sub?.totalTestCases || 0,
      executionTime: sub?.executionTime || 0,
      memoryUsed: sub?.memoryUsed || 0,
      submissionStatus: p.forfeited ? 'Forfeited (Violation)' : sub?.submissionStatus || 'Not Submitted',
      interviewStatus: iv?.status || 'pending',
      forfeited: Boolean(p.forfeited),
      violationCount: vCount,
    });
  }

  let finalWinnerId = null;
  let resultType = 'pending_interviews';
  let summary = 'Waiting for both participants to complete their AI Technical Interviews.';

  if (canFinalize && participantResults.length === 2) {
    const [r1, r2] = participantResults;
    if (r1.forfeited && !r2.forfeited) {
      finalWinnerId = r2.userId;
      resultType = 'forfeit';
      summary = 'Winner declared by opponent anti-cheat forfeit.';
    } else if (r2.forfeited && !r1.forfeited) {
      finalWinnerId = r1.userId;
      resultType = 'forfeit';
      summary = 'Winner declared by opponent anti-cheat forfeit.';
    } else if (r1.forfeited && r2.forfeited) {
      finalWinnerId = null;
      resultType = 'draw';
      summary = 'Both participants forfeited due to violations.';
    } else if (Math.abs(r1.totalScore - r2.totalScore) < 0.25) {
      // Explicit tie-breaker: higher test-case pass count, else Draw
      if (r1.passedTestCases !== r2.passedTestCases) {
        finalWinnerId = r1.passedTestCases > r2.passedTestCases ? r1.userId : r2.userId;
        resultType = 'win';
        summary = 'Tie on total score broken by test-case correctness.';
      } else {
        finalWinnerId = null;
        resultType = 'draw';
        summary = 'Both participants achieved equivalent total scores and correctness.';
      }
    } else {
      const winner = r1.totalScore > r2.totalScore ? r1 : r2;
      finalWinnerId = winner.userId;
      resultType = 'win';
      summary = `Final winner declared with ${winner.totalScore}/100 total score (Coding + AI Interview).`;
    }
  } else if (canFinalize && participantResults.length === 1) {
    finalWinnerId = participantResults[0].forfeited ? null : participantResults[0].userId;
    resultType = participantResults[0].forfeited ? 'forfeit' : 'win';
    summary = 'Single-participant battle finalized.';
  }

  let battleResult = await BattleResult.findOneAndUpdate(
    { battleId: battle._id },
    {
      $set: {
        participantResults,
        finalWinnerId,
        scoringBreakdown: cfg,
        totalScores,
        resultType,
        summary,
        ...(canFinalize ? { finalizedAt: new Date() } : {}),
      },
    },
    { upsert: true, new: true }
  );

  // Apply user rating & battle stats ONCE when finalized
  if (canFinalize && !battleResult.ratingsApplied) {
    const claimed = await BattleResult.findOneAndUpdate(
      { _id: battleResult._id, ratingsApplied: false },
      { $set: { ratingsApplied: true } },
      { new: true }
    );

    if (claimed) {
      const ratingUpdates = await applyBattleEloUpdates({
        battle,
        battleResult,
        participantResults,
        finalWinnerId,
        resultType,
      });

      battleResult = await BattleResult.findByIdAndUpdate(
        battleResult._id,
        { $set: { ratingUpdates } },
        { new: true }
      );

      // Update Battle document with final winner & AI-confirmed flag
      battle.winnerId = finalWinnerId;
      battle.isDraw = resultType === 'draw';
      battle.result.confirmedByAI = true;
      await battle.save();
    }
  }

  // Create/upsert per-participant Scorecards (idempotent via unique { battleId, userId })
  if (canFinalize) {
    const sorted = [...participantResults].sort((a, b) => b.totalScore - a.totalScore);
    for (const pr of participantResults) {
      const uid = pr.userId.toString();
      const iv = intMap.get(uid);
      const ana = anaMap.get(uid);
      const isWinner = finalWinnerId && finalWinnerId.toString() === uid;
      const rank = sorted.findIndex((x) => x.userId.toString() === uid) + 1;

      const userResultType = pr.forfeited
        ? 'forfeit'
        : resultType === 'draw'
        ? 'draw'
        : isWinner
        ? 'win'
        : 'loss';

      await Scorecard.findOneAndUpdate(
        { battleId: battle._id, userId: pr.userId },
        {
          $set: {
            battleResultId: battleResult._id,
            interviewId: iv?._id || null,
            analysisId: ana?._id || null,
            codingScore: pr.codingScore,
            interviewScore: pr.interviewScore,
            totalScore: pr.totalScore,
            correctnessScore: pr.totalTestCases > 0 ? Math.round((pr.passedTestCases / pr.totalTestCases) * 100) : 0,
            complexityScore: Math.round((pr.codingBreakdown.timeEfficiency / Math.max(1, cfg.coding.timeEfficiency)) * 100),
            codeQualityScore: Math.round((pr.codingBreakdown.codeQuality / Math.max(1, cfg.coding.codeQuality)) * 100),
            overallScore: pr.totalScore,
            rank,
            isWinner: Boolean(isWinner),
            resultType: userResultType,
            codingBreakdown: pr.codingBreakdown,
            interviewBreakdown: pr.interviewBreakdown,
            strengths: ana?.strengths || [],
            improvements: [
              ...(ana?.optimizations || []),
              ...(iv?.individualEvaluations || []).map((e) => e.suggestedImprovement).filter(Boolean),
            ].slice(0, 6),
          },
        },
        { upsert: true, new: true }
      );
    }
  }

  return battleResult;
}

module.exports = {
  computeOrFinalizeBattleResult,
  computeCodingBreakdown,
};

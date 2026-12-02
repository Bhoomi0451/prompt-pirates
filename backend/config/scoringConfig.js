/**
 * Configurable scoring weights for Phase 3 Final Evaluation (Total = 100 points).
 */
function numEnv(key, fallback) {
  const val = Number(process.env[key]);
  return Number.isFinite(val) && val >= 0 ? val : fallback;
}

function getScoringConfig() {
  const coding = {
    correctness: numEnv('SCORE_CODING_CORRECTNESS', 35),
    timeEfficiency: numEnv('SCORE_CODING_TIME', 10),
    spaceEfficiency: numEnv('SCORE_CODING_SPACE', 5),
    codeQuality: numEnv('SCORE_CODING_QUALITY', 10),
  };
  coding.maxTotal = coding.correctness + coding.timeEfficiency + coding.spaceEfficiency + coding.codeQuality;

  const interview = {
    algorithmUnderstanding: numEnv('SCORE_INTERVIEW_ALGO', 10),
    dataStructureUnderstanding: numEnv('SCORE_INTERVIEW_DS', 8),
    complexityUnderstanding: numEnv('SCORE_INTERVIEW_COMPLEXITY', 8),
    edgeCasesReasoning: numEnv('SCORE_INTERVIEW_EDGE', 8),
    explanationClarity: numEnv('SCORE_INTERVIEW_CLARITY', 6),
  };
  interview.maxTotal =
    interview.algorithmUnderstanding +
    interview.dataStructureUnderstanding +
    interview.complexityUnderstanding +
    interview.edgeCasesReasoning +
    interview.explanationClarity;

  return {
    coding,
    interview,
    grandTotal: coding.maxTotal + interview.maxTotal,
  };
}

module.exports = { getScoringConfig };

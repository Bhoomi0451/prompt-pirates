/**
 * Battle Evaluation Service
 * Evaluates both participants' submissions across correctness, test cases passed,
 * execution time, memory usage, estimated time/space complexity, and code quality.
 * Preserves detailed evaluation metrics for Phase 3 AI Interview & Scorecard.
 */

function estimateComplexities(sourceCode = '', functionName = '') {
  const code = String(sourceCode);
  const lines = code.split('\n');

  // Heuristic loop nesting depth detection
  let currentLoopDepth = 0;
  let maxLoopDepth = 0;
  let braceBalance = 0;
  const loopBraceLevels = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (/^(for|while)\s*\(/.test(line) || /\.(forEach|map|filter|reduce)\s*\(/.test(line)) {
      currentLoopDepth += 1;
      if (currentLoopDepth > maxLoopDepth) maxLoopDepth = currentLoopDepth;
      loopBraceLevels.push(braceBalance);
    }
    for (const ch of line) {
      if (ch === '{') braceBalance += 1;
      if (ch === '}') {
        braceBalance = Math.max(0, braceBalance - 1);
        while (loopBraceLevels.length > 0 && braceBalance <= loopBraceLevels[loopBraceLevels.length - 1]) {
          loopBraceLevels.pop();
          currentLoopDepth = Math.max(0, currentLoopDepth - 1);
        }
      }
    }
  }

  const hasSort = /\.sort\s*\(|Arrays\.sort|std::sort|sorted\s*\(/.test(code);
  const hasRecursion = functionName ? new RegExp(`\\b${functionName}\\s*\\(`).test(code.replace(new RegExp(`function\\s+${functionName}`), '')) : false;
  const usesAuxStructure = /new\s+(Map|Set|Array|Object|Int32Array)|\{\s*\}|\[\s*\]|vector<|unordered_map|HashMap|dict\(|set\(/.test(code);

  let timeComplexity = 'O(1)';
  if (maxLoopDepth >= 3) timeComplexity = 'O(n^3)';
  else if (maxLoopDepth === 2) timeComplexity = 'O(n^2)';
  else if (hasSort) timeComplexity = 'O(n log n)';
  else if (maxLoopDepth === 1 || hasRecursion) timeComplexity = 'O(n)';

  let spaceComplexity = 'O(1)';
  if (hasRecursion && usesAuxStructure) spaceComplexity = 'O(n)';
  else if (usesAuxStructure || hasRecursion) spaceComplexity = 'O(n)';

  return { timeComplexity, spaceComplexity, maxLoopDepth };
}

function computeCodeQualityScore(submission) {
  if (!submission || !submission.sourceCode) return 0;
  const code = submission.sourceCode.trim();
  const lines = code.split('\n').filter((l) => l.trim().length > 0);

  let score = 65;
  if (lines.length >= 4 && lines.length <= 80) score += 15;
  if (/const\s+|let\s+|def\s+|int\s+|public\s+/.test(code)) score += 10;
  if (submission.submissionStatus === 'Accepted') score += 10;
  if (submission.submissionStatus === 'Compilation Error') score -= 35;

  return Math.max(0, Math.min(100, score));
}

function scoreParticipant(participant, submission) {
  const userId = participant.userId._id || participant.userId;

  if (participant.forfeited) {
    return {
      userId,
      correctnessScore: 0,
      passedTestCases: submission?.passedTestCases || 0,
      totalTestCases: submission?.totalTestCases || 0,
      executionTime: submission?.executionTime || 0,
      memoryUsed: submission?.memoryUsed || 0,
      estimatedTimeComplexity: 'Forfeited',
      estimatedSpaceComplexity: 'Forfeited',
      codeQualityScore: 0,
      compositeScore: 0,
      forfeited: true,
      submissionStatus: 'Forfeited (Violation)',
    };
  }

  if (!submission) {
    return {
      userId,
      correctnessScore: 0,
      passedTestCases: 0,
      totalTestCases: 0,
      executionTime: 0,
      memoryUsed: 0,
      estimatedTimeComplexity: 'N/A',
      estimatedSpaceComplexity: 'N/A',
      codeQualityScore: 0,
      compositeScore: 0,
      forfeited: false,
      submissionStatus: 'Not Submitted',
    };
  }

  const ratio =
    submission.totalTestCases > 0
      ? submission.passedTestCases / submission.totalTestCases
      : 0;
  const correctnessScore = Math.round(ratio * 100);

  const { timeComplexity, spaceComplexity, maxLoopDepth } = estimateComplexities(submission.sourceCode);
  const complexityScore =
    maxLoopDepth <= 1 ? 95 : maxLoopDepth === 2 ? 70 : 45;

  // Lower execution time & memory yield higher efficiency score (capped 0-100)
  const timeScore = Math.max(20, Math.min(100, 100 - Math.round((submission.executionTime || 0) / 10)));
  const memScore = Math.max(20, Math.min(100, 100 - Math.round((submission.memoryUsed || 0) * 2)));
  const efficiencyScore = Math.round((timeScore + memScore) / 2);

  const codeQualityScore = computeCodeQualityScore(submission);

  // Weighted composite score (correctness dominates; efficiency & quality break ties)
  const compositeScore = Number(
    (
      correctnessScore * 0.55 +
      complexityScore * 0.15 +
      efficiencyScore * 0.15 +
      codeQualityScore * 0.15
    ).toFixed(2)
  );

  return {
    userId,
    correctnessScore,
    passedTestCases: submission.passedTestCases,
    totalTestCases: submission.totalTestCases,
    executionTime: submission.executionTime,
    memoryUsed: submission.memoryUsed,
    estimatedTimeComplexity: timeComplexity,
    estimatedSpaceComplexity: spaceComplexity,
    codeQualityScore,
    compositeScore,
    forfeited: false,
    submissionStatus: submission.submissionStatus,
  };
}

function evaluateBattle(battle, submissions, terminationReason = 'both_submitted') {
  const subMap = new Map();
  for (const sub of submissions) {
    subMap.set(sub.userId.toString(), sub);
  }

  const evaluations = battle.participants.map((p) => {
    const uid = (p.userId._id || p.userId).toString();
    return scoreParticipant(p, subMap.get(uid));
  });

  if (evaluations.length < 2) {
    const solo = evaluations[0];
    return {
      preliminaryWinnerId: solo && !solo.forfeited && solo.passedTestCases > 0 ? solo.userId : null,
      isDraw: false,
      reason: terminationReason,
      summary: 'Battle ended before two participants completed.',
      evaluations,
      confirmedByAI: false,
    };
  }

  const [e1, e2] = evaluations;

  // 1. Handle forfeits first
  if (e1.forfeited && !e2.forfeited) {
    return {
      preliminaryWinnerId: e2.userId,
      isDraw: false,
      reason: 'forfeit_violation',
      summary: 'Opponent forfeited due to anti-cheat violations.',
      evaluations,
      confirmedByAI: false,
    };
  }
  if (e2.forfeited && !e1.forfeited) {
    return {
      preliminaryWinnerId: e1.userId,
      isDraw: false,
      reason: 'forfeit_violation',
      summary: 'Opponent forfeited due to anti-cheat violations.',
      evaluations,
      confirmedByAI: false,
    };
  }
  if (e1.forfeited && e2.forfeited) {
    return {
      preliminaryWinnerId: null,
      isDraw: true,
      reason: 'forfeit_violation',
      summary: 'Both participants forfeited due to violations.',
      evaluations,
      confirmedByAI: false,
    };
  }

  // 2. Correctness gate: a failing solution CANNOT beat a fully Accepted solution
  const e1Accepted = e1.submissionStatus === 'Accepted';
  const e2Accepted = e2.submissionStatus === 'Accepted';

  if (e1Accepted && !e2Accepted) {
    return {
      preliminaryWinnerId: e1.userId,
      isDraw: false,
      reason: terminationReason,
      summary: 'Preliminary winner achieved full test-case acceptance.',
      evaluations,
      confirmedByAI: false,
    };
  }
  if (e2Accepted && !e1Accepted) {
    return {
      preliminaryWinnerId: e2.userId,
      isDraw: false,
      reason: terminationReason,
      summary: 'Preliminary winner achieved full test-case acceptance.',
      evaluations,
      confirmedByAI: false,
    };
  }

  // 3. Compare test cases passed first, then composite score (correctness + complexity + runtime/memory + quality)
  if (e1.passedTestCases !== e2.passedTestCases) {
    const winner = e1.passedTestCases > e2.passedTestCases ? e1 : e2;
    return {
      preliminaryWinnerId: winner.userId,
      isDraw: false,
      reason: terminationReason,
      summary: `Preliminary winner passed more test cases (${winner.passedTestCases}/${winner.totalTestCases}).`,
      evaluations,
      confirmedByAI: false,
    };
  }

  if (Math.abs(e1.compositeScore - e2.compositeScore) >= 0.5) {
    const winner = e1.compositeScore > e2.compositeScore ? e1 : e2;
    return {
      preliminaryWinnerId: winner.userId,
      isDraw: false,
      reason: terminationReason,
      summary: `Preliminary winner scored higher (${winner.compositeScore}) across complexity, efficiency, and code quality.`,
      evaluations,
      confirmedByAI: false,
    };
  }

  return {
    preliminaryWinnerId: null,
    isDraw: true,
    reason: terminationReason,
    summary: 'Both participants achieved equivalent correctness and evaluation scores.',
    evaluations,
    confirmedByAI: false,
  };
}

module.exports = {
  evaluateBattle,
  estimateComplexities,
};

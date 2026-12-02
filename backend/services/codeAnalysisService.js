const CodeAnalysis = require('../models/CodeAnalysis');
const { estimateComplexities } = require('./battleEvaluationService');
const { generateJSON, isGroqConfigured } = require('./llmProviderService');

function detectDataStructures(code) {
  const ds = [];
  if (/new\s+Map|HashMap|unordered_map|dict\(|\{\s*\}/.test(code)) ds.push('Hash Map');
  if (/new\s+Set|HashSet|unordered_set|set\(/.test(code)) ds.push('Hash Set');
  if (/\.push\s*\(.*\.pop\s*\(|stack/i.test(code)) ds.push('Stack');
  if (/\.shift\s*\(|deque|queue/i.test(code)) ds.push('Queue / Deque');
  if (/\[\s*\]|new\s+Array|vector<|ArrayList/.test(code)) ds.push('Array / List');
  if (/dp\s*\[|memo/i.test(code)) ds.push('DP Table / Memoization');
  if (ds.length === 0) ds.push('Primitive Variables');
  return [...new Set(ds)];
}

function detectAlgorithm(code, functionName, maxLoopDepth) {
  if (/dp\s*\[|memo/i.test(code)) return 'Dynamic Programming';
  if (/mid\s*=.*>>|Math\.floor\(\s*\(?\s*left\s*\+\s*right/.test(code)) return 'Binary Search';
  if (/left\s*<=\s*right|left\s*<\s*right|two.*pointer/i.test(code)) return 'Two Pointers / Sliding Window';
  if (/\.sort\s*\(|Arrays\.sort|std::sort|sorted\s*\(/.test(code)) return 'Sorting + Greedy / Scan';
  if (functionName && new RegExp(`\\b${functionName}\\s*\\(`).test(code.replace(new RegExp(`function\\s+${functionName}`), ''))) {
    return 'Recursion / Backtracking / DFS';
  }
  if (/new\s+Map|new\s+Set|HashMap|unordered_map/.test(code) && maxLoopDepth <= 1) {
    return 'Hash-based Linear Lookup';
  }
  if (maxLoopDepth >= 2) return 'Nested Iteration (Brute Force / Matrix)';
  if (maxLoopDepth === 1) return 'Single-Pass Linear Scan';
  return 'Direct Constant-Time Computation';
}

function buildStaticAnalysis({ sourceCode, problem, submission }) {
  const code = String(sourceCode || '');
  const { timeComplexity, spaceComplexity, maxLoopDepth } = estimateComplexities(
    code,
    problem?.functionName || ''
  );
  const dataStructures = detectDataStructures(code);
  const algorithm = detectAlgorithm(code, problem?.functionName || '', maxLoopDepth);

  const hasRecursion =
    problem?.functionName &&
    new RegExp(`\\b${problem.functionName}\\s*\\(`).test(
      code.replace(new RegExp(`function\\s+${problem.functionName}`), '')
    );

  const confidence = hasRecursion ? 'estimate' : maxLoopDepth <= 2 ? 'medium' : 'estimate';
  const complexityNote =
    confidence === 'estimate'
      ? 'Complexity is marked as an estimate because recursive branching or dynamic bounds cannot be proven solely from static AST loop depth.'
      : 'Derived from static loop-nesting depth, auxiliary container usage, and observed test execution.';

  const strengths = [];
  const weaknesses = [];
  const edgeCaseRisks = [];
  const optimizations = [];
  const codeQualityObservations = [];

  if (submission?.submissionStatus === 'Accepted') {
    strengths.push(`Passed all ${submission.totalTestCases} visible and hidden test cases.`);
  } else if (submission) {
    weaknesses.push(
      `Passed ${submission.passedTestCases}/${submission.totalTestCases} test cases (status: ${submission.submissionStatus}).`
    );
  } else {
    weaknesses.push('No valid battle submission was recorded.');
  }

  if (maxLoopDepth <= 1) {
    strengths.push('Avoids nested quadratic loops.');
  } else {
    weaknesses.push(`Contains ${maxLoopDepth}-level nested loops (${timeComplexity}).`);
    optimizations.push('Consider using hashing, two pointers, or prefix structures to reduce nested iteration.');
  }

  if (!/length\s*===?\s*0|!\w+\.length|if\s*\(\s*!/.test(code)) {
    edgeCaseRisks.push('Verify empty input, single-element, or null/boundary handling.');
  }

  const lineCount = code.split('\n').filter((l) => l.trim()).length;
  codeQualityObservations.push(`Solution length: ${lineCount} non-empty lines.`);
  if (lineCount > 60) {
    codeQualityObservations.push('Consider extracting helper functions for readability.');
  }

  return {
    algorithm,
    dataStructures,
    estimatedTimeComplexity: confidence === 'estimate' ? `${timeComplexity} (estimate)` : timeComplexity,
    estimatedSpaceComplexity: confidence === 'estimate' ? `${spaceComplexity} (estimate)` : spaceComplexity,
    complexityConfidence: confidence,
    complexityNote,
    implementationExplanation: `Implements ${algorithm} using ${dataStructures.join(', ')}.`,
    strengths,
    weaknesses,
    edgeCaseRisks,
    optimizations,
    codeQualityObservations,
    source: 'static',
  };
}

async function analyzeAndSaveSubmission({ battleId, userId, problem, submission }) {
  const existing = await CodeAnalysis.findOne({ battleId, userId });
  if (existing) return existing;

  const sourceCode = submission?.sourceCode || '';
  const language = submission?.language || 'javascript';

  const staticResult = buildStaticAnalysis({ sourceCode, problem, submission });

  if (sourceCode.trim() && isGroqConfigured()) {
    try {
      const aiData = await generateJSON({
        systemPrompt:
          'You are a senior algorithms engineer performing static + semantic code analysis. Return strict JSON only.',
        userPrompt: `Analyze this ${language} solution for "${problem.title}".
Static baseline: algorithm="${staticResult.algorithm}", time="${staticResult.estimatedTimeComplexity}", space="${staticResult.estimatedSpaceComplexity}", passed=${submission?.passedTestCases || 0}/${submission?.totalTestCases || 0}.
Code:
\`\`\`${language}
${sourceCode.slice(0, 4000)}
\`\`\`
Return JSON with keys:
{
  "algorithm": "string",
  "dataStructures": ["string"],
  "implementationExplanation": "concise 2-3 sentence explanation",
  "strengths": ["string"],
  "weaknesses": ["string"],
  "edgeCaseRisks": ["string"],
  "optimizations": ["string"],
  "codeQualityObservations": ["string"]
}`,
      });

      staticResult.algorithm = aiData.algorithm || staticResult.algorithm;
      if (Array.isArray(aiData.dataStructures) && aiData.dataStructures.length > 0) {
        staticResult.dataStructures = aiData.dataStructures;
      }
      staticResult.implementationExplanation =
        aiData.implementationExplanation || staticResult.implementationExplanation;
      if (Array.isArray(aiData.strengths) && aiData.strengths.length > 0) staticResult.strengths = aiData.strengths;
      if (Array.isArray(aiData.weaknesses) && aiData.weaknesses.length > 0) staticResult.weaknesses = aiData.weaknesses;
      if (Array.isArray(aiData.edgeCaseRisks) && aiData.edgeCaseRisks.length > 0) {
        staticResult.edgeCaseRisks = aiData.edgeCaseRisks;
      }
      if (Array.isArray(aiData.optimizations) && aiData.optimizations.length > 0) {
        staticResult.optimizations = aiData.optimizations;
      }
      if (Array.isArray(aiData.codeQualityObservations) && aiData.codeQualityObservations.length > 0) {
        staticResult.codeQualityObservations = aiData.codeQualityObservations;
      }
      staticResult.source = 'static+ai';
    } catch {
      // Keep genuine static analysis if AI enrichment fails
    }
  }

  return CodeAnalysis.create({
    battleId,
    userId,
    problemId: problem._id,
    language,
    ...staticResult,
  });
}

module.exports = {
  analyzeAndSaveSubmission,
  buildStaticAnalysis,
};

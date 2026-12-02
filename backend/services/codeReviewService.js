const CodeReview = require('../models/CodeReview');
const { generateJSON } = require('./llmProviderService');

async function generateAICodeReview({ userId, problem, sourceCode, language, passedTestCases = 0, totalTestCases = 0, executionStatus = 'Unknown', practiceSubmissionId = null, battleSubmissionId = null }) {
  const testRatio = totalTestCases > 0 ? passedTestCases / totalTestCases : 0;
  const maxAllowedCorrectness = totalTestCases > 0 ? Math.round(testRatio * 30) : 15;

  const aiJson = await generateJSON({
    systemPrompt: `You are a senior algorithms code reviewer. Analyze the submitted code honestly against the problem statement, constraints, and ACTUAL test-case execution results.
Scoring rubric (Total = 100):
- correctness (0-30): MUST reflect actual test-case results. Maximum allowed correctness for ${passedTestCases}/${totalTestCases} passed tests is ${maxAllowedCorrectness}/30.
- algorithmSelection (0-20)
- timeComplexity (0-15)
- spaceComplexity (0-10)
- codeQuality (0-15)
- edgeCaseHandling (0-10)
Return strict JSON only.`,
    userPrompt: `Problem: ${problem.title} (${problem.difficulty}, Topic: ${problem.topic})
Description: ${problem.description}
Constraints: ${(problem.constraints || []).join('; ')}
Execution Result: ${executionStatus} (${passedTestCases}/${totalTestCases} test cases passed)
Language: ${language}

Submitted Code:
\`\`\`${language}
${String(sourceCode).slice(0, 4500)}
\`\`\`

Return JSON:
{
  "categoryScores": {
    "correctness": 0,
    "algorithmSelection": 0,
    "timeComplexity": 0,
    "spaceComplexity": 0,
    "codeQuality": 0,
    "edgeCaseHandling": 0
  },
  "algorithmIdentified": "string",
  "timeComplexity": "O(...) with brief explanation",
  "spaceComplexity": "O(...) with brief explanation",
  "strengths": ["string"],
  "weaknesses": ["string"],
  "detectedIssues": ["string"],
  "optimizations": ["string"],
  "edgeCases": ["string"],
  "aiFeedback": "2-3 sentence overall review"
}`,
    temperature: 0.2,
  });

  const cs = aiJson.categoryScores || {};
  const clamp = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));

  // Enforce test-case evidence gate on correctness
  const correctness = Math.min(maxAllowedCorrectness, clamp(cs.correctness, 30));
  const algorithmSelection = clamp(cs.algorithmSelection, 20);
  const timeComplexityScore = clamp(cs.timeComplexity, 15);
  const spaceComplexityScore = clamp(cs.spaceComplexity, 10);
  const codeQuality = clamp(cs.codeQuality, 15);
  const edgeCaseHandling = clamp(cs.edgeCaseHandling, 10);

  const overallScore =
    correctness +
    algorithmSelection +
    timeComplexityScore +
    spaceComplexityScore +
    codeQuality +
    edgeCaseHandling;

  const review = await CodeReview.create({
    userId,
    problemId: problem._id,
    practiceSubmissionId,
    battleSubmissionId,
    sourceCode,
    language,
    overallScore,
    categoryScores: {
      correctness,
      algorithmSelection,
      timeComplexity: timeComplexityScore,
      spaceComplexity: spaceComplexityScore,
      codeQuality,
      edgeCaseHandling,
    },
    algorithmIdentified: String(aiJson.algorithmIdentified || 'Unidentified'),
    timeComplexity: String(aiJson.timeComplexity || 'Not determined'),
    spaceComplexity: String(aiJson.spaceComplexity || 'Not determined'),
    strengths: Array.isArray(aiJson.strengths) ? aiJson.strengths.map(String) : [],
    weaknesses: Array.isArray(aiJson.weaknesses) ? aiJson.weaknesses.map(String) : [],
    detectedIssues: Array.isArray(aiJson.detectedIssues) ? aiJson.detectedIssues.map(String) : [],
    optimizations: Array.isArray(aiJson.optimizations) ? aiJson.optimizations.map(String) : [],
    edgeCases: Array.isArray(aiJson.edgeCases) ? aiJson.edgeCases.map(String) : [],
    aiFeedback: String(aiJson.aiFeedback || ''),
    modelUsed: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
  });

  return review;
}

module.exports = {
  generateAICodeReview,
};

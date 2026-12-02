const AIInterview = require('../models/AIInterview');
const { generateJSON, AIServiceUnavailableError } = require('./llmProviderService');
const { analyzeAndSaveSubmission } = require('./codeAnalysisService');
const { getScoringConfig } = require('../config/scoringConfig');

const ALLOWED_CATEGORIES = [
  'Algorithm Understanding',
  'Data Structure Understanding',
  'Time Complexity',
  'Space Complexity',
  'Edge Cases and Logic',
  'Optimization',
  'Code-specific Cross Questions',
];

async function startOrResumeInterview({ battle, userId, problem, submission }) {
  let interview = await AIInterview.findOne({ battleId: battle._id, userId });
  const analysis = await analyzeAndSaveSubmission({
    battleId: battle._id,
    userId,
    problem,
    submission,
  });

  // Return existing interview if questions were already generated
  if (interview && interview.generatedQuestions.length > 0) {
    return { interview, analysis };
  }

  const submittedCode = submission?.sourceCode || '// No code submitted';
  const language = submission?.language || 'javascript';

  let aiResponse;
  try {
    aiResponse = await generateJSON({
      systemPrompt: `You are a strict, fair senior technical interviewer. Generate exactly 5 personalized interview questions based ONLY on the candidate's actual submitted code, problem statement, test performance, and code analysis. Reference specific variable names, loops, conditions, or data structures from the submitted code. Return strict JSON.`,
      userPrompt: `Problem: ${problem.title} (${problem.difficulty}, Topic: ${problem.topic})
Description: ${problem.description}
Constraints: ${(problem.constraints || []).join('; ')}
Test Performance: ${submission?.passedTestCases || 0}/${submission?.totalTestCases || 0} passed (${submission?.submissionStatus || 'Not Submitted'}), Runtime: ${submission?.executionTime || 0}ms
Code Analysis: Algorithm=${analysis.algorithm}, DS=${analysis.dataStructures.join(', ')}, Time=${analysis.estimatedTimeComplexity}, Space=${analysis.estimatedSpaceComplexity}

Candidate's ${language} Code:
\`\`\`${language}
${submittedCode.slice(0, 4000)}
\`\`\`

Return JSON in this exact structure:
{
  "questions": [
    {
      "questionId": "q1",
      "category": "One of: Algorithm Understanding | Data Structure Understanding | Time Complexity | Space Complexity | Edge Cases and Logic | Optimization | Code-specific Cross Questions",
      "questionText": "Specific question referencing their actual code",
      "targetFocus": "What concept or line is being probed",
      "timeLimitSeconds": 120
    }
  ]
}`,
    });
  } catch (err) {
    // Save pending interview shell so user can retry without losing state
    if (!interview) {
      interview = await AIInterview.create({
        battleId: battle._id,
        userId,
        problemId: problem._id,
        submissionId: submission?._id || null,
        submittedCode,
        language,
        status: 'awaiting_ai_retry',
        lastError: err.message,
      });
    } else {
      interview.status = 'awaiting_ai_retry';
      interview.lastError = err.message;
      await interview.save();
    }
    throw err;
  }

  const rawQuestions = Array.isArray(aiResponse?.questions) ? aiResponse.questions.slice(0, 5) : [];
  if (rawQuestions.length === 0) {
    throw new AIServiceUnavailableError('AI provider returned no interview questions. Please retry.');
  }

  const normalizedQuestions = rawQuestions.map((q, idx) => ({
    questionId: q.questionId || `q${idx + 1}`,
    category: ALLOWED_CATEGORIES.includes(q.category) ? q.category : ALLOWED_CATEGORIES[idx % ALLOWED_CATEGORIES.length],
    questionText: String(q.questionText || '').trim(),
    targetFocus: String(q.targetFocus || ''),
    timeLimitSeconds: Math.min(300, Math.max(60, Number(q.timeLimitSeconds) || 120)),
  }));

  if (!interview) {
    interview = await AIInterview.create({
      battleId: battle._id,
      userId,
      problemId: problem._id,
      submissionId: submission?._id || null,
      submittedCode,
      language,
      generatedQuestions: normalizedQuestions,
      status: 'in_progress',
      lastError: '',
    });
  } else {
    interview.generatedQuestions = normalizedQuestions;
    interview.status = 'in_progress';
    interview.lastError = '';
    await interview.save();
  }

  return { interview, analysis };
}

async function evaluateSingleAnswer({ interview, question, answerText, problem }) {
  const evalJson = await generateJSON({
    systemPrompt: `You are a strict technical interview evaluator using a fixed 0-10 rubric.
Rubric:
- 9-10 (correct): Accurate, clear, references actual code logic/complexity correctly.
- 6-8 (partially_correct): Core idea right but misses edge cases, complexity detail, or clarity.
- 3-5 (vague): Superficial, hand-wavy, or merely restates the problem statement without explaining how the code works.
- 1-2 (incorrect): Factually wrong about the algorithm, complexity, or code behavior.
- 0 (no_understanding): Blank, off-topic, or demonstrates no understanding of the submitted code.
NEVER give full marks for repeating the problem statement. Return strict JSON.`,
    userPrompt: `Problem: ${problem.title}
Submitted ${interview.language} Code:
\`\`\`${interview.language}
${interview.submittedCode.slice(0, 3500)}
\`\`\`
Question (${question.category}): ${question.questionText}
Candidate's Answer: "${answerText}"

Return JSON:
{
  "score": 0,
  "correctness": "correct | partially_correct | vague | incorrect | no_understanding",
  "missingConcepts": ["string"],
  "explanation": "1-2 sentences explaining the grade",
  "suggestedImprovement": "1 sentence on what would make the answer stronger",
  "followUpFeedback": "brief constructive feedback"
}`,
    temperature: 0.15,
  });

  const validCorrectness = ['correct', 'partially_correct', 'vague', 'incorrect', 'no_understanding'];
  const score = Math.max(0, Math.min(10, Number(evalJson.score) || 0));

  return {
    questionId: question.questionId,
    score,
    correctness: validCorrectness.includes(evalJson.correctness) ? evalJson.correctness : 'vague',
    missingConcepts: Array.isArray(evalJson.missingConcepts) ? evalJson.missingConcepts.map(String) : [],
    explanation: String(evalJson.explanation || ''),
    suggestedImprovement: String(evalJson.suggestedImprovement || ''),
    followUpFeedback: String(evalJson.followUpFeedback || ''),
    evaluatedAt: new Date(),
  };
}

function computeInterviewBreakdown(interview) {
  const cfg = getScoringConfig().interview;
  const evalMap = new Map(interview.individualEvaluations.map((e) => [e.questionId, e]));
  const totalQ = interview.generatedQuestions.length || 1;

  let algoScores = [];
  let dsScores = [];
  let compScores = [];
  let edgeScores = [];
  let allScores = [];

  for (const q of interview.generatedQuestions) {
    const ev = evalMap.get(q.questionId);
    const s = ev ? ev.score / 10 : 0; // normalized 0..1
    allScores.push(s);

    if (q.category === 'Algorithm Understanding' || q.category === 'Optimization') algoScores.push(s);
    else if (q.category === 'Data Structure Understanding') dsScores.push(s);
    else if (q.category === 'Time Complexity' || q.category === 'Space Complexity') compScores.push(s);
    else edgeScores.push(s);
  }

  const avg = (arr, fallbackArr) => {
    const src = arr.length > 0 ? arr : fallbackArr;
    return src.reduce((a, b) => a + b, 0) / Math.max(1, src.length);
  };

  const categoryScores = {
    algorithmUnderstanding: Number((avg(algoScores, allScores) * cfg.algorithmUnderstanding).toFixed(2)),
    dataStructureUnderstanding: Number((avg(dsScores, allScores) * cfg.dataStructureUnderstanding).toFixed(2)),
    complexityUnderstanding: Number((avg(compScores, allScores) * cfg.complexityUnderstanding).toFixed(2)),
    edgeCasesReasoning: Number((avg(edgeScores, allScores) * cfg.edgeCasesReasoning).toFixed(2)),
    explanationClarity: Number((avg(allScores, allScores) * cfg.explanationClarity).toFixed(2)),
  };

  const totalInterviewScore = Number(
    (
      categoryScores.algorithmUnderstanding +
      categoryScores.dataStructureUnderstanding +
      categoryScores.complexityUnderstanding +
      categoryScores.edgeCasesReasoning +
      categoryScores.explanationClarity
    ).toFixed(2)
  );

  const overallScore = Number(((totalInterviewScore / Math.max(1, cfg.maxTotal)) * 100).toFixed(1));

  return { categoryScores, totalInterviewScore, overallScore };
}

module.exports = {
  startOrResumeInterview,
  evaluateSingleAnswer,
  computeInterviewBreakdown,
};

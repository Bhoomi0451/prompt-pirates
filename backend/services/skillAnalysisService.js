const PracticeSubmission = require('../models/PracticeSubmission');
const Battle = require('../models/Battle');
const BattleSubmission = require('../models/BattleSubmission');
const AIInterview = require('../models/AIInterview');
const Scorecard = require('../models/Scorecard');
const Problem = require('../models/Problem');
const User = require('../models/User');
const UserSkill = require('../models/UserSkill');
const SkillRecommendation = require('../models/SkillRecommendation');
const { generateJSON, isGroqConfigured } = require('./llmProviderService');

const SKILL_TOPICS = [
  'Arrays',
  'Strings',
  'Linked Lists',
  'Trees',
  'Binary Search',
  'Graphs',
  'Dynamic Programming',
  'Greedy Algorithms',
  'Recursion and Backtracking',
  'Stack and Queue',
  'Hashing',
  'Sliding Window',
  'Two Pointers',
  'Heaps and Priority Queues',
];

function mapProblemToSkillTopics(problem) {
  if (!problem) return [];
  const topics = new Set();
  const t = problem.topic;
  if (t === 'Greedy') topics.add('Greedy Algorithms');
  else if (t === 'Recursion' || t === 'Backtracking') topics.add('Recursion and Backtracking');
  else if (t === 'Stack' || t === 'Queue') topics.add('Stack and Queue');
  else if (SKILL_TOPICS.includes(t)) topics.add(t);

  for (const tag of problem.tags || []) {
    const lower = tag.toLowerCase();
    if (lower.includes('sliding window')) topics.add('Sliding Window');
    if (lower.includes('two pointer')) topics.add('Two Pointers');
    if (lower.includes('heap') || lower.includes('priority queue')) topics.add('Heaps and Priority Queues');
  }
  return Array.from(topics);
}

async function computeSkillAnalysis(userId) {
  const [user, practiceSubs, battleSubs, interviews, scorecards, battles] = await Promise.all([
    User.findById(userId).lean(),
    PracticeSubmission.find({ userId }).populate('problemId', 'title slug difficulty topic tags').sort({ submittedAt: 1 }).lean(),
    BattleSubmission.find({ userId }).populate('battleId', 'problemId winnerId status').sort({ submittedAt: 1 }).lean(),
    AIInterview.find({ userId, status: 'completed' }).populate('problemId', 'topic tags').sort({ completedAt: 1 }).lean(),
    Scorecard.find({ userId }).sort({ createdAt: 1 }).lean(),
    Battle.find({ 'participants.userId': userId, status: 'COMPLETED' }).populate('problemId', 'topic tags difficulty').lean(),
  ]);

  const bucket = new Map();
  for (const topic of SKILL_TOPICS) {
    bucket.set(topic, {
      topic,
      attemptedProblems: new Set(),
      solvedProblems: new Set(),
      codingScores: [],
      interviewScores: [],
      battlesPlayed: 0,
      battlesWon: 0,
    });
  }

  for (const sub of practiceSubs) {
    if (!sub.problemId) continue;
    const mapped = mapProblemToSkillTopics(sub.problemId);
    for (const topic of mapped) {
      const b = bucket.get(topic);
      if (!b) continue;
      b.attemptedProblems.add(sub.problemId._id.toString());
      if (sub.status === 'Accepted') b.solvedProblems.add(sub.problemId._id.toString());
      b.codingScores.push(sub.score || 0);
    }
  }

  const battleProblemMap = new Map(battles.map((b) => [b._id.toString(), b]));
  for (const bSub of battleSubs) {
    const b = battleProblemMap.get(bSub.battleId?._id?.toString() || bSub.battleId?.toString());
    if (!b?.problemId) continue;
    const mapped = mapProblemToSkillTopics(b.problemId);
    const pct = bSub.totalTestCases > 0 ? Math.round((bSub.passedTestCases / bSub.totalTestCases) * 100) : 0;
    for (const topic of mapped) {
      const bk = bucket.get(topic);
      if (!bk) continue;
      bk.attemptedProblems.add(b.problemId._id.toString());
      if (bSub.submissionStatus === 'Accepted') bk.solvedProblems.add(b.problemId._id.toString());
      bk.codingScores.push(pct);
    }
  }

  for (const b of battles) {
    if (!b.problemId) continue;
    const mapped = mapProblemToSkillTopics(b.problemId);
    const won = b.winnerId && b.winnerId.toString() === userId.toString();
    for (const topic of mapped) {
      const bk = bucket.get(topic);
      if (!bk) continue;
      bk.battlesPlayed += 1;
      if (won) bk.battlesWon += 1;
    }
  }

  for (const iv of interviews) {
    if (!iv.problemId) continue;
    const mapped = mapProblemToSkillTopics(iv.problemId);
    const pct = Math.round(((iv.totalInterviewScore || 0) / 40) * 100);
    for (const topic of mapped) {
      const bk = bucket.get(topic);
      if (!bk) continue;
      bk.interviewScores.push(pct);
    }
  }

  const topicStats = [];
  for (const b of bucket.values()) {
    const attempted = b.attemptedProblems.size;
    const solved = b.solvedProblems.size;
    const accuracy = attempted > 0 ? Number(((solved / attempted) * 100).toFixed(1)) : 0;
    const avgCodingScore =
      b.codingScores.length > 0
        ? Number((b.codingScores.reduce((a, c) => a + c, 0) / b.codingScores.length).toFixed(1))
        : 0;
    const avgInterviewScore =
      b.interviewScores.length > 0
        ? Number((b.interviewScores.reduce((a, c) => a + c, 0) / b.interviewScores.length).toFixed(1))
        : 0;
    const battleWinRate =
      b.battlesPlayed > 0 ? Number(((b.battlesWon / b.battlesPlayed) * 100).toFixed(1)) : 0;

    topicStats.push({
      topic: b.topic,
      attempted,
      solved,
      accuracy,
      avgCodingScore,
      avgInterviewScore,
      battleWinRate,
      battlesPlayed: b.battlesPlayed,
      sufficientData: attempted >= 2 || b.battlesPlayed >= 1,
    });

    await UserSkill.findOneAndUpdate(
      { userId, topic: b.topic },
      {
        $set: {
          attempted,
          solved,
          accuracy,
          avgCodingScore,
          avgInterviewScore,
          battleWinRate,
          battlesPlayed: b.battlesPlayed,
        },
      },
      { upsert: true }
    );
  }

  // Conceptual understanding aggregated from completed AIInterviews
  const conceptual = {
    algorithmUnderstanding: 0,
    dataStructureUnderstanding: 0,
    timeComplexity: 0,
    spaceComplexity: 0,
    logicalReasoning: 0,
  };

  if (interviews.length > 0) {
    const n = interviews.length;
    for (const iv of interviews) {
      const cs = iv.categoryScores || {};
      conceptual.algorithmUnderstanding += ((cs.algorithmUnderstanding || 0) / 10) * 100;
      conceptual.dataStructureUnderstanding += ((cs.dataStructureUnderstanding || 0) / 8) * 100;
      conceptual.timeComplexity += ((cs.complexityUnderstanding || 0) / 8) * 100;
      conceptual.spaceComplexity += ((cs.complexityUnderstanding || 0) / 8) * 100;
      conceptual.logicalReasoning += ((cs.edgeCasesReasoning || 0) / 8) * 100;
    }
    for (const k of Object.keys(conceptual)) {
      conceptual[k] = Number((conceptual[k] / n).toFixed(1));
    }
  }

  // Difficulty-wise performance
  const diffMap = { Easy: { attempted: 0, solved: 0 }, Medium: { attempted: 0, solved: 0 }, Hard: { attempted: 0, solved: 0 } };
  const probSeen = new Map();
  for (const s of practiceSubs) {
    if (!s.problemId) continue;
    const pid = s.problemId._id.toString();
    const cur = probSeen.get(pid) || { diff: s.problemId.difficulty, solved: false };
    if (s.status === 'Accepted') cur.solved = true;
    probSeen.set(pid, cur);
  }
  for (const p of probSeen.values()) {
    if (diffMap[p.diff]) {
      diffMap[p.diff].attempted += 1;
      if (p.solved) diffMap[p.diff].solved += 1;
    }
  }

  // Only identify strongest/weakest from topics with >= 2 attempts (do not infer skill from single submission)
  const reliableTopics = topicStats.filter((t) => t.sufficientData);
  const sortedByAcc = [...reliableTopics].sort((a, b) => b.accuracy - a.accuracy);
  const strongestTopics = sortedByAcc.slice(0, 3).filter((t) => t.accuracy >= 50);
  const weakestTopics = [...reliableTopics]
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3)
    .filter((t) => t.accuracy < 75);

  const totalAttempted = probSeen.size;
  const totalSolved = Array.from(probSeen.values()).filter((p) => p.solved).length;
  const overallAccuracy = totalAttempted > 0 ? Number(((totalSolved / totalAttempted) * 100).toFixed(1)) : 0;
  const avgCodingScore =
    practiceSubs.length > 0
      ? Number((practiceSubs.reduce((a, s) => a + (s.score || 0), 0) / practiceSubs.length).toFixed(1))
      : 0;
  const avgInterviewScore =
    interviews.length > 0
      ? Number((interviews.reduce((a, iv) => a + (iv.totalInterviewScore || 0), 0) / interviews.length).toFixed(1))
      : 0;

  return {
    overall: {
      totalAttempted,
      totalSolved,
      overallAccuracy,
      totalBattles: user?.totalBattles || 0,
      avgCodingScore,
      avgInterviewScore,
    },
    topicStats,
    strongestTopics,
    weakestTopics,
    conceptualUnderstanding: conceptual,
    difficultyPerformance: Object.entries(diffMap).map(([difficulty, v]) => ({ difficulty, ...v })),
    trends: {
      codingProgression: practiceSubs.slice(-12).map((s, i) => ({
        label: `#${i + 1}`,
        score: s.score || 0,
        title: s.problemId?.title || 'Problem',
      })),
      interviewProgression: interviews.slice(-10).map((iv, i) => ({
        label: `B${i + 1}`,
        score: iv.totalInterviewScore || 0,
        max: 40,
      })),
    },
    scorecardsCount: scorecards.length,
  };
}

async function generateOrRefreshRoadmap(userId, { useAI = false } = {}) {
  const analysis = await computeSkillAnalysis(userId);
  const allProblems = await Problem.find({ isPublished: true, isArchived: { $ne: true } })
    .select('_id title slug difficulty topic tags')
    .lean();

  const recommendations = [];

  // 1. Weak topics from real attempts (or unattempted core topics if user is new)
  const targetTopics =
    analysis.weakestTopics.length > 0
      ? analysis.weakestTopics
      : analysis.topicStats.filter((t) => t.attempted === 0).slice(0, 3);

  for (const t of targetTopics) {
    const matchingProblems = allProblems
      .filter((p) => mapProblemToSkillTopics(p).includes(t.topic))
      .sort((a, b) => {
        const order = { Easy: 1, Medium: 2, Hard: 3 };
        return (order[a.difficulty] || 2) - (order[b.difficulty] || 2);
      })
      .slice(0, 3);

    recommendations.push({
      userId,
      topic: t.topic,
      title: t.attempted > 0 ? `Strengthen ${t.topic} (${t.accuracy}% accuracy)` : `Build Foundation in ${t.topic}`,
      description:
        t.attempted > 0
          ? `Your current accuracy in ${t.topic} is ${t.accuracy}% across ${t.attempted} attempted problems. Start with Easy/Medium core patterns and gradually increase difficulty.`
          : `You have not practiced ${t.topic} yet. Complete foundational problems to build balanced coverage.`,
      concepts: [`${t.topic} Core Patterns`, 'Edge-Case Verification', 'Time & Space Tradeoffs'],
      recommendedProblemIds: matchingProblems.map((p) => p._id),
      difficulty: t.accuracy < 40 ? 'Easy' : 'Medium',
      weeklyGoal: `Solve ${Math.max(2, matchingProblems.length)} ${t.topic} problems with >= 80% test pass rate`,
      priority: t.attempted > 0 && t.accuracy < 50 ? 'high' : 'medium',
      source: 'data_driven',
    });
  }

  // 2. Coding vs Interview gap recommendation
  if (analysis.overall.avgCodingScore >= 60 && analysis.overall.avgInterviewScore > 0 && analysis.overall.avgInterviewScore < 24) {
    recommendations.push({
      userId,
      topic: 'Interview Communication',
      title: 'Bridge Coding vs. Technical Interview Gap',
      description: `Your coding score averages ${analysis.overall.avgCodingScore}%, while your AI interview average is ${analysis.overall.avgInterviewScore}/40. Practice articulating why you chose specific data structures and Big-O bounds.`,
      concepts: ['Algorithm Justification', 'Big-O Time & Space Proofs', 'Edge-Case Walkthroughs'],
      recommendedProblemIds: allProblems.filter((p) => p.difficulty === 'Medium').slice(0, 2).map((p) => p._id),
      difficulty: 'Medium',
      weeklyGoal: 'Complete 2 AI technical interviews explaining loop invariants and tradeoffs',
      priority: 'high',
      source: 'data_driven',
    });
  }

  // Optional AI enrichment via Groq when requested and configured
  if (useAI && isGroqConfigured() && recommendations.length > 0) {
    try {
      const aiPlan = await generateJSON({
        systemPrompt: 'You are an expert DSA mentor. Refine study recommendations based strictly on the provided user metrics. Return JSON.',
        userPrompt: `User stats: overallAccuracy=${analysis.overall.overallAccuracy}%, avgCoding=${analysis.overall.avgCodingScore}%, avgInterview=${analysis.overall.avgInterviewScore}/40.
Weakest topics: ${JSON.stringify(analysis.weakestTopics)}
Current draft items: ${JSON.stringify(recommendations.map((r) => ({ topic: r.topic, title: r.title })))}
Return JSON: { "tips": [{ "topic": "string", "description": "personalized 2-sentence advice", "concepts": ["string"], "weeklyGoal": "string" }] }`,
      });

      if (Array.isArray(aiPlan?.tips)) {
        for (const tip of aiPlan.tips) {
          const match = recommendations.find((r) => r.topic === tip.topic);
          if (match) {
            if (tip.description) match.description = String(tip.description);
            if (Array.isArray(tip.concepts) && tip.concepts.length > 0) match.concepts = tip.concepts.map(String);
            if (tip.weeklyGoal) match.weeklyGoal = String(tip.weeklyGoal);
            match.source = 'ai';
          }
        }
      }
    } catch {
      // Keep data-driven recommendations if AI enrichment fails
    }
  }

  // Preserve completion state for matching topics and replace uncompleted roadmap
  const existing = await SkillRecommendation.find({ userId }).lean();
  const completedTopics = new Set(existing.filter((e) => e.completed).map((e) => e.topic));

  await SkillRecommendation.deleteMany({ userId, completed: false });
  const toInsert = recommendations.filter((r) => !completedTopics.has(r.topic));
  if (toInsert.length > 0) {
    await SkillRecommendation.insertMany(toInsert);
  }

  return SkillRecommendation.find({ userId })
    .populate('recommendedProblemIds', 'title slug difficulty topic')
    .sort({ completed: 1, priority: 1, createdAt: -1 });
}

module.exports = {
  SKILL_TOPICS,
  computeSkillAnalysis,
  generateOrRefreshRoadmap,
};

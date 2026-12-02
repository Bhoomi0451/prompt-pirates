const mongoose = require('mongoose');

const generatedQuestionSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    category: {
      type: String,
      enum: [
        'Algorithm Understanding',
        'Data Structure Understanding',
        'Time Complexity',
        'Space Complexity',
        'Edge Cases and Logic',
        'Optimization',
        'Code-specific Cross Questions',
      ],
      required: true,
    },
    questionText: { type: String, required: true },
    targetFocus: { type: String, default: '' },
    timeLimitSeconds: { type: Number, default: 120 },
  },
  { _id: false }
);

const submittedAnswerSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    answerText: { type: String, required: true },
    inputMode: { type: String, enum: ['typed', 'voice'], default: 'typed' },
    timeSpentSeconds: { type: Number, default: 0 },
    submittedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const individualEvaluationSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    score: { type: Number, min: 0, max: 10, required: true },
    correctness: {
      type: String,
      enum: ['correct', 'partially_correct', 'vague', 'incorrect', 'no_understanding'],
      required: true,
    },
    missingConcepts: { type: [String], default: [] },
    explanation: { type: String, default: '' },
    suggestedImprovement: { type: String, default: '' },
    followUpFeedback: { type: String, default: '' },
    evaluatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const aiInterviewSchema = new mongoose.Schema(
  {
    battleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Battle',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      required: true,
    },
    submissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BattleSubmission',
      default: null,
    },
    submittedCode: {
      type: String,
      required: true,
    },
    language: {
      type: String,
      enum: ['javascript', 'python', 'cpp', 'java'],
      required: true,
    },
    generatedQuestions: {
      type: [generatedQuestionSchema],
      default: [],
    },
    submittedAnswers: {
      type: [submittedAnswerSchema],
      default: [],
    },
    individualEvaluations: {
      type: [individualEvaluationSchema],
      default: [],
    },
    categoryScores: {
      algorithmUnderstanding: { type: Number, default: 0 },
      dataStructureUnderstanding: { type: Number, default: 0 },
      complexityUnderstanding: { type: Number, default: 0 },
      edgeCasesReasoning: { type: Number, default: 0 },
      explanationClarity: { type: Number, default: 0 },
    },
    totalInterviewScore: {
      type: Number,
      min: 0,
      max: 40,
      default: 0,
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'awaiting_ai_retry', 'completed'],
      default: 'pending',
    },
    lastError: {
      type: String,
      default: '',
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

aiInterviewSchema.index({ battleId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('AIInterview', aiInterviewSchema);

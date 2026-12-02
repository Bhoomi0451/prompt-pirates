const mongoose = require('mongoose');

const codeReviewSchema = new mongoose.Schema(
  {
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
      index: true,
    },
    practiceSubmissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PracticeSubmission',
      default: null,
    },
    battleSubmissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BattleSubmission',
      default: null,
    },
    sourceCode: {
      type: String,
      required: true,
    },
    language: {
      type: String,
      enum: ['javascript', 'python', 'cpp', 'java'],
      required: true,
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    categoryScores: {
      correctness: { type: Number, min: 0, max: 30, required: true },
      algorithmSelection: { type: Number, min: 0, max: 20, required: true },
      timeComplexity: { type: Number, min: 0, max: 15, required: true },
      spaceComplexity: { type: Number, min: 0, max: 10, required: true },
      codeQuality: { type: Number, min: 0, max: 15, required: true },
      edgeCaseHandling: { type: Number, min: 0, max: 10, required: true },
    },
    algorithmIdentified: { type: String, default: '' },
    timeComplexity: { type: String, default: '' },
    spaceComplexity: { type: String, default: '' },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    detectedIssues: { type: [String], default: [] },
    optimizations: { type: [String], default: [] },
    edgeCases: { type: [String], default: [] },
    aiFeedback: { type: String, default: '' },
    isSaved: { type: Boolean, default: true },
    modelUsed: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

codeReviewSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('CodeReview', codeReviewSchema);

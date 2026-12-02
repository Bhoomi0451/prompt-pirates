const mongoose = require('mongoose');

const codeAnalysisSchema = new mongoose.Schema(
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
    language: {
      type: String,
      enum: ['javascript', 'python', 'cpp', 'java'],
      required: true,
    },
    algorithm: { type: String, default: 'Unidentified' },
    dataStructures: { type: [String], default: [] },
    estimatedTimeComplexity: { type: String, default: 'O(n) (estimate)' },
    estimatedSpaceComplexity: { type: String, default: 'O(1) (estimate)' },
    complexityConfidence: {
      type: String,
      enum: ['high', 'medium', 'estimate'],
      default: 'estimate',
    },
    complexityNote: { type: String, default: '' },
    implementationExplanation: { type: String, default: '' },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    edgeCaseRisks: { type: [String], default: [] },
    optimizations: { type: [String], default: [] },
    codeQualityObservations: { type: [String], default: [] },
    source: {
      type: String,
      enum: ['static', 'static+ai'],
      default: 'static',
    },
  },
  {
    timestamps: true,
  }
);

codeAnalysisSchema.index({ battleId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('CodeAnalysis', codeAnalysisSchema);

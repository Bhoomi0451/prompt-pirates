const mongoose = require('mongoose');

const scorecardSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    battleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Battle',
      required: true,
      index: true,
    },
    battleResultId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BattleResult',
      default: null,
    },
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AIInterview',
      default: null,
    },
    analysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CodeAnalysis',
      default: null,
    },
    codingScore: { type: Number, min: 0, max: 60, default: 0 },
    interviewScore: { type: Number, min: 0, max: 40, default: 0 },
    totalScore: { type: Number, min: 0, max: 100, default: 0 },
    correctnessScore: { type: Number, min: 0, max: 100, default: 0 },
    complexityScore: { type: Number, min: 0, max: 100, default: 0 },
    codeQualityScore: { type: Number, min: 0, max: 100, default: 0 },
    overallScore: { type: Number, min: 0, max: 100, default: 0 },
    rank: { type: Number, min: 1, default: 1 },
    isWinner: { type: Boolean, default: false },
    resultType: {
      type: String,
      enum: ['win', 'loss', 'draw', 'forfeit'],
      default: 'draw',
    },
    codingBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
    interviewBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
    strengths: { type: [String], default: [] },
    improvements: { type: [String], default: [] },
  },
  {
    timestamps: true,
  }
);

scorecardSchema.index({ battleId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('Scorecard', scorecardSchema);

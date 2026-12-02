const mongoose = require('mongoose');

const participantResultSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    codingScore: { type: Number, default: 0 }, // out of 60
    codingBreakdown: {
      correctness: { type: Number, default: 0 },
      timeEfficiency: { type: Number, default: 0 },
      spaceEfficiency: { type: Number, default: 0 },
      codeQuality: { type: Number, default: 0 },
    },
    interviewScore: { type: Number, default: 0 }, // out of 40
    interviewBreakdown: {
      algorithmUnderstanding: { type: Number, default: 0 },
      dataStructureUnderstanding: { type: Number, default: 0 },
      complexityUnderstanding: { type: Number, default: 0 },
      edgeCasesReasoning: { type: Number, default: 0 },
      explanationClarity: { type: Number, default: 0 },
    },
    totalScore: { type: Number, default: 0 }, // out of 100
    passedTestCases: { type: Number, default: 0 },
    totalTestCases: { type: Number, default: 0 },
    executionTime: { type: Number, default: 0 },
    memoryUsed: { type: Number, default: 0 },
    submissionStatus: { type: String, default: 'Not Submitted' },
    interviewStatus: { type: String, default: 'pending' },
    forfeited: { type: Boolean, default: false },
    violationCount: { type: Number, default: 0 },
  },
  { _id: false }
);

const ratingUpdateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    previousRating: { type: Number, required: true },
    newRating: { type: Number, required: true },
    delta: { type: Number, required: true },
  },
  { _id: false }
);

const battleResultSchema = new mongoose.Schema(
  {
    battleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Battle',
      required: true,
      unique: true,
    },
    participantResults: {
      type: [participantResultSchema],
      default: [],
    },
    finalWinnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    scoringBreakdown: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    totalScores: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    resultType: {
      type: String,
      enum: ['win', 'draw', 'forfeit', 'pending_interviews'],
      default: 'pending_interviews',
    },
    summary: {
      type: String,
      default: '',
    },
    ratingUpdates: {
      type: [ratingUpdateSchema],
      default: [],
    },
    ratingsApplied: {
      type: Boolean,
      default: false,
    },
    finalizedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('BattleResult', battleResultSchema);

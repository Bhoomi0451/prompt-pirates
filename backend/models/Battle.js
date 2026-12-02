const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['creator', 'challenger'],
      default: 'challenger',
    },
    connected: {
      type: Boolean,
      default: false,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
    submitted: {
      type: Boolean,
      default: false,
    },
    forfeited: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const evaluationSummarySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    correctnessScore: { type: Number, default: 0 },
    passedTestCases: { type: Number, default: 0 },
    totalTestCases: { type: Number, default: 0 },
    executionTime: { type: Number, default: 0 },
    memoryUsed: { type: Number, default: 0 },
    estimatedTimeComplexity: { type: String, default: 'O(n)' },
    estimatedSpaceComplexity: { type: String, default: 'O(1)' },
    codeQualityScore: { type: Number, default: 0 },
    compositeScore: { type: Number, default: 0 },
    forfeited: { type: Boolean, default: false },
    submissionStatus: { type: String, default: 'Not Submitted' },
  },
  { _id: false }
);

const battleSchema = new mongoose.Schema(
  {
    participants: {
      type: [participantSchema],
      default: [],
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      required: true,
    },
    battleType: {
      type: String,
      enum: ['random', 'private'],
      required: true,
      default: 'random',
    },
    inviteCode: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
    },
    duration: {
      type: Number,
      default: 1800, // 30 minutes in seconds
      min: 60,
      max: 7200,
    },
    countdownStartsAt: {
      type: Date,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: [
        'WAITING',
        'MATCHED',
        'COUNTDOWN',
        'ACTIVE',
        'SUBMITTED',
        'TIME_EXPIRED',
        'COMPLETED',
        'CANCELLED',
      ],
      default: 'WAITING',
      index: true,
    },
    winnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isDraw: {
      type: Boolean,
      default: false,
    },
    terminationReason: {
      type: String,
      default: '',
    },
    result: {
      preliminaryWinnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      isDraw: { type: Boolean, default: false },
      reason: { type: String, default: '' },
      summary: { type: String, default: '' },
      evaluations: { type: [evaluationSummarySchema], default: [] },
      confirmedByAI: { type: Boolean, default: false }, // Confirmed in Phase 3
    },
  },
  {
    timestamps: true,
  }
);

battleSchema.index({ 'participants.userId': 1, status: 1 });

module.exports = mongoose.model('Battle', battleSchema);
